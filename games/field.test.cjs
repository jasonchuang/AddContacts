// 走動戰場（#76）與城市風貌（#75）畫面測試：十三款各看一座城的大圖、各打一場，桌機與手機都測。三國自己的在 sangoku/test/e2e.test.js
// 用法：node games/field.test.cjs [遊戲…]；OFFICIAL=1 測正式版；WIDTH=390|1280 只測一種寬度
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const { GAMES } = require('./field.cjs');
const root = path.join(__dirname, '..'), shots = path.join(root, 'sangoku/test/e2e-shots/field'), OFFICIAL = !!process.env.OFFICIAL;
const games = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GAMES);
const TYPE = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

async function run(browser, game, width, base) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 }, hasTouch: width === 390 }), p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => p.screenshot({ path: path.join(shots, `${game}-${n}-${width}.png`) });
  try {
    await p.goto(`${base}/docs/${game}/${OFFICIAL ? '' : 'preview/'}index.html`);
    await p.click('.title-menu li:has-text("新遊戲")');
    await p.locator('.scard').last().click(); await p.locator('.fcard').first().click(); await p.click('.setup-win .start');
    await p.waitForFunction(() => TK.UI.state()); await p.waitForTimeout(300);
    // 略過開場事件與抉擇
    for (let i = 0; i < 150 && !(await p.$('#status .endturn:not([disabled])') && !(await p.$('.scene, .choice, .warroom, #layer .win'))); i++) { const c = await p.$('.choice li'); if (c) await c.click({ timeout: 500 }).catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
    // 城市風貌：每座城都有特色文字；點面板上方會開大圖，按 Esc 關閉
    assert.equal(await p.evaluate(() => Object.values(TK.UI.state().cities).filter((c) => !TK.CityView.trait(c.name)).map((c) => c.name).join('、')), '', '有城市沒有特色');
    assert.ok((await p.textContent('#city-win .cv-trait')).length > 6, '城市面板沒有特色文字');
    await p.evaluate(() => document.querySelector('#city-win .city-head').click()); await p.waitForSelector('.cv-big figcaption p'); await shot('城市');
    await p.keyboard.press('Escape'); assert.equal(await p.$('.cv-big'), null, '大圖關不掉');
    // 用目前這局的城與將領組一場攻城戰，走遊戲真正的開戰與結算
    const begin = (seed) => p.evaluate((n) => {
      const S = TK.UI.state(), E = TK.Engine, fighter = (c) => E.officers(S, c.id).length;
      const pair = Object.values(S.cities).filter((c) => c.owner && !c.sea && fighter(c)).flatMap((c) => E.neighbors(S, c.id).map((id) => [c, S.cities[id]])).filter(([c, t]) => t.owner && t.owner !== c.owner && !t.sea);
      if (!pair.length) throw Error('找不到可以打的城');
      const [c, t] = pair[n % pair.length], troops = 30000, units = E.scaleMix(E.mixOf(c), troops);
      const gens = E.officers(S, c.id).slice(0, 3).map((g) => g.id || g);
      const b = E.battleStart(S, { faction: c.owner, generals: gens.map((id) => S.generals[id]), troops, units, train: 80, from: c.id }, t.id, { interactive: true });
      globalThis.__b = { b, t: t.id, a: c.owner, from: c.id, done: false };
      TK.UI.playField(b).then(() => { globalThis.__b.done = true; });
    }, seed);
    await begin(1);
    await p.waitForFunction(() => TK.FieldView.open.current && document.querySelector('.fieldwin'));
    await p.waitForTimeout(500); await shot('開始');
    const size = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, F: TK.FieldView.open.current.F.squads.length, blank: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /undefined|NaN/.test(e.textContent) && e.tagName !== 'SCRIPT' && e.tagName !== 'STYLE').length }));
    assert.ok(size.over <= 0, '橫向超出'); assert.ok(size.F >= 2); assert.equal(size.blank, 0, '出現 undefined 或 NaN');
    // 走一步：真的點部隊、再點要去的格子
    const go = await p.evaluate(() => { const F = TK.FieldView.open.current.F, Fd = TK.Field; for (const q of Fd.alive(F, 'a')) { const to = [...Fd.reach(F, q).values()].filter((n) => !n.pass && !Fd.at(F, n.x, n.y)).sort((x, y) => y.x - x.x)[0]; if (to) return { i: F.squads.indexOf(q), from: [q.x, q.y], to: [to.x, to.y] }; } return null; });
    assert.ok(go, '沒有部隊能移動');
    const tap = ([x, y]) => p.click(`.fcell[data-x="${x}"][data-y="${y}"]`);
    await tap(go.from); await tap(go.to); await p.waitForFunction(() => !TK.FieldView.open.current.state().busy); await p.waitForTimeout(400);
    assert.deepEqual(await p.evaluate((i) => { const q = TK.FieldView.open.current.F.squads[i]; return [q.x, q.y]; }, go.i), go.to, '部隊沒有走到點的格子'); await shot('走一步');
    const wait = await p.$('.facts button:has-text("待命")'); if (wait) await wait.click();
    await p.click('.facts button:has-text("快速結算")'); await p.waitForSelector('.fstamp'); await p.waitForTimeout(500); await shot('結果');
    await p.click('.fgo'); await p.waitForFunction(() => globalThis.__b.done);
    const r = await p.evaluate(() => { const { b, t, a, done } = globalThis.__b, S = TK.UI.state(); return { done, result: b.result, owner: S.cities[t].owner, a, bad: Object.values(S.cities).some((c) => !(c.troops >= 0)) }; });
    assert.ok(r.done, '打完沒有回到地圖'); assert.ok(!r.bad, '兵力異常');
    assert.equal(r.result === 'win', r.owner === r.a, '勝負與城的歸屬不一致');
    assert.deepEqual(errors, []); console.log('通過', game, width, r.result);
  } catch (e) { await shot('錯誤'); console.error('失敗', game, width, errors, e.message.slice(0, 400)); process.exitCode = 1; } finally { await ctx.close(); }
}
server.listen(0, async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch({ args: ['--mute-audio'] }), base = 'http://127.0.0.1:' + server.address().port;
  const jobs = games.flatMap((g) => [1280, 390].filter((w) => !process.env.WIDTH || w === +process.env.WIDTH).map((w) => [g, w]));
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await run(browser, j[0], j[1], base); }));
  await browser.close(); server.close();
});
