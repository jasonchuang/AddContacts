// 走動戰場（#76）、小兵群與交戰特寫（#77）、出征不限人數（#79）與城市風貌（#75）畫面測試：十三款各看一座城的大圖、各打一場，桌機與手機都測。三國自己的在 sangoku/test/e2e.test.js
// 用法：node games/field.test.cjs [遊戲…]；OFFICIAL=1 測正式版；WIDTH=390|1280 只測一種寬度；SCENARIO=0 改用第一個劇本（預設最後一個）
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
    await (process.env.SCENARIO ? p.locator('.scard').nth(+process.env.SCENARIO) : p.locator('.scard').last()).click(); await p.locator('.fcard').first().click(); await p.click('.setup-win .start');
    await p.waitForFunction(() => TK.UI.state()); await p.waitForTimeout(300);
    // 略過開場事件與抉擇
    for (let i = 0; i < 150 && !(await p.$('#status .endturn:not([disabled])') && !(await p.$('.scene, .choice, .warroom, #layer .win'))); i++) { const c = await p.$('.choice li'); if (c) await c.click({ timeout: 500 }).catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
    // 城市風貌：每座城都有特色文字；點面板上方會開大圖，按 Esc 關閉
    assert.equal(await p.evaluate(() => Object.values(TK.UI.state().cities).filter((c) => !TK.CityView.trait(c.name)).map((c) => c.name).join('、')), '', '有城市沒有特色');
    assert.ok((await p.textContent('#city-win .cv-trait')).length > 6, '城市面板沒有特色文字');
    await p.evaluate(() => document.querySelector('#city-win .city-head').click()); await p.waitForSelector('.cv-big figcaption p'); await shot('城市');
    await p.keyboard.press('Escape'); assert.equal(await p.$('.cv-big'), null, '大圖關不掉');
    // 出征：武將人數不限，「全選」一次選完（#79）
    const from = await p.evaluate(() => { const S = TK.UI.state(), E = TK.Engine; const c = Object.values(S.cities).filter((z) => z.owner === S.player && !z.sea && !z.locked && E.neighbors(S, z.id).some((id) => S.cities[id].owner !== S.player && !S.cities[id].sea)).map((z) => [z.id, E.officers(S, z.id).filter((g) => !g.busy && !g.acted).length]).sort((a, b) => b[1] - a[1])[0]; return c && c[1] ? c : null; });
    if (from) await p.evaluate((id) => TK.UI.pickCity(id), from[0]);
    const cmd = '#cmd-win li:has-text("出征"):not(.off), #cmd-win li:has-text("進攻"):not(.off)', open = !!(from && await p.$(cmd));
    if (open) await p.click(cmd);
    let picked = '沒有可出征的城';
    if (open) {
      await p.waitForSelector('#layer .win tr'); await p.click('#layer table tr:has(td):not(.off) >> nth=0');
      await p.waitForSelector('.win-foot .all'); await p.click('.win-foot .all');
      const n = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#layer table')].pop().querySelectorAll('tr:not(.off) td:first-child').length, text: document.querySelector('.win-foot').textContent, title: document.querySelector('#layer .win').textContent }));
      assert.ok(n.text.includes(`已選 ${n.rows}`), `全選沒有選到全部武將：${n.text}`); assert.ok(!n.title.includes('最多 3'), '還寫著最多 3 名'); await shot('全選'); picked = `全選 ${n.rows} 名`;
      for (let i = 0; i < 4 && await p.$('#layer .win'); i++) await p.keyboard.press('Escape');
    }
    // 用目前這局的城與將領組一場攻城戰，走遊戲真正的開戰與結算
    const begin = (seed) => p.evaluate((n) => {
      const S = TK.UI.state(), E = TK.Engine, fighter = (c) => E.officers(S, c.id).length;
      const size = (z) => fighter(z[0]) * 9 + fighter(z[1]), pair = Object.values(S.cities).filter((c) => c.owner && !c.sea && fighter(c)).flatMap((c) => E.neighbors(S, c.id).map((id) => [c, S.cities[id]])).filter(([c, t]) => t.owner && t.owner !== c.owner && !t.sea);
      if (!pair.length) throw Error('找不到可以打的城');
      pair.sort((x, y) => size(y) - size(x)); // 挑雙方人最多的一場，才測得到多隊的版面
      const [c, t] = pair[n % pair.length], troops = 30000, units = E.scaleMix(E.mixOf(c), troops);
      const gens = E.officers(S, c.id).map((g) => g.id || g);
      const b = E.battleStart(S, { faction: c.owner, generals: gens.map((id) => S.generals[id]), troops, units, train: 80, from: c.id }, t.id, { interactive: true });
      globalThis.__b = { b, t: t.id, a: c.owner, old: t.owner, from: c.id, done: false };
      TK.UI.playField(b).then(() => { globalThis.__b.done = true; });
      return gens.length;
    }, seed);
    const sent = await begin(1);
    await p.waitForFunction(() => TK.FieldView.open.current && document.querySelector('.fieldwin'));
    await p.waitForTimeout(500); await shot('開始');
    const size = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, F: TK.FieldView.open.current.F.squads.length, blank: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /undefined|NaN/.test(e.textContent) && e.tagName !== 'SCRIPT' && e.tagName !== 'STYLE').length }));
    assert.ok(size.over <= 0, '橫向超出'); assert.ok(size.F >= 2);
    // 每位武將都上場（最多 squadsMax 隊），小兵群畫得出來，每種兵都有圖
    const look = await p.evaluate(async () => { const F = TK.FieldView.open.current.F, A = F.squads.filter((q) => q.side === 'a'), c = document.querySelector('.fcrowd'), px = c && c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 3; px && i < px.length; i += 64) if (px[i]) ink++; const none = []; for (const q of F.squads) { const k = TK.FieldArt.look(q); if (!(await TK.FieldArt.image(k.art, 'idle', '#336699'))) none.push(q.type); if (q.gen && k.lead && !(await TK.FieldArt.image(k.lead, 'idle', '#336699'))) none.push(k.lead); } return { lead: A.filter((q) => q.gen).length, max: TK.TUNING.field.squadsMax, ink, none }; });
    assert.ok(look.lead >= Math.min(sent, look.max), `派了 ${sent} 名武將，只有 ${look.lead} 名帶隊`); assert.ok(look.ink > 50, '小兵群沒有畫出來'); assert.deepEqual(look.none, [], '有兵種沒有圖'); assert.equal(size.blank, 0, '出現 undefined 或 NaN');
    // 全軍推進（#82）：貼著敵軍的留下，最後面的步兵往前走；驗完放回原位
    const march = await p.evaluate(() => {
      const c = TK.FieldView.open.current, F = c.F, Fd = TK.Field, A = Fd.alive(F, 'a').filter((z) => !['air', 'navy'].includes(z.role)), o = Fd.alive(F, 'd').find((z) => !['air', 'navy'].includes(z.role));
      if (A.length < 2 || !o) return null;
      globalThis.__was = F.squads.map((z) => [z.x, z.y, z.role, z.acted, z.moved]); globalThis.__cells = F.cells.map((z) => z.t);
      for (const z of F.cells) if (!z.hp && !['hq', 'sea'].includes(z.t)) z.t = 'plain';
      const near = A[0], far = A[1], put = (z, x, y) => { const k = Fd.at(F, x, y); if (k && k !== z) { k.x = z.x; k.y = z.y; c.put(k); } z.x = x; z.y = y; c.put(z); };
      put(near, 2, 3); put(o, 3, 3); put(far, 0, 0); far.role = 'foot';
      return { near: F.squads.indexOf(near), far: F.squads.indexOf(far) };
    });
    if (march) {
      await p.click('.facts button:has-text("全軍推進")'); await p.waitForFunction(() => !TK.FieldView.open.current.state().busy); await shot('推進');
      const went = await p.evaluate((m) => { const c = TK.FieldView.open.current, F = c.F, r = { near: F.squads[m.near].acted, far: F.squads[m.far].acted, moved: F.squads[m.far].x + F.squads[m.far].y, turn: F.turn };
        F.squads.forEach((z, n) => { [z.x, z.y, z.role, z.acted, z.moved] = globalThis.__was[n]; c.put(z); }); F.cells.forEach((z, n) => { z.t = globalThis.__cells[n]; }); return r; }, march);
      assert.ok(!went.near && went.far && went.moved > 0 && went.turn === 1, `全軍推進不對：${JSON.stringify(went)}`);
    }
    // 走一步：真的點部隊、再點要去的格子
    const go = await p.evaluate(() => { const F = TK.FieldView.open.current.F, Fd = TK.Field; for (const q of Fd.alive(F, 'a')) { const to = [...Fd.reach(F, q).values()].filter((n) => !n.pass && !Fd.at(F, n.x, n.y)).sort((x, y) => y.x - x.x)[0]; if (to) return { i: F.squads.indexOf(q), from: [q.x, q.y], to: [to.x, to.y] }; } return null; });
    assert.ok(go, '沒有部隊能移動');
    const tap = ([x, y]) => p.click(`.fcell[data-x="${x}"][data-y="${y}"]`);
    await tap(go.from); await tap(go.to); await p.waitForFunction(() => !TK.FieldView.open.current.state().busy); await p.waitForTimeout(400);
    assert.deepEqual(await p.evaluate((i) => { const q = TK.FieldView.open.current.F.squads[i]; return [q.x, q.y]; }, go.i), go.to, '部隊沒有走到點的格子'); await shot('走一步');
    const wait = await p.$('.facts button:has-text("待命")'); if (wait) await wait.click();
    // 指令列（#81）：固定有攻擊、計略、待命；這場開放單挑才有單挑。擾亂不看地形，選了就自動走過去用
    const lead = await p.evaluate(() => {
      const c = TK.FieldView.open.current, F = c.F, Fd = TK.Field, q = Fd.alive(F, 'a').find((z) => z.gen && !z.acted && z.role !== 'navy') || Fd.alive(F, 'a').find((z) => z.gen), o = Fd.alive(F, 'd').find((z) => z.role !== 'navy' && z.role !== 'air');
      for (const z of F.cells) if (!z.hp && !['hq', 'sea', 'water'].includes(z.t)) z.t = 'plain';
      const free = (x, y) => { const was = Fd.at(F, x, y); if (was) { const i = F.cells.findIndex((n, k) => n.t === 'plain' && k % F.W > 4 && !Fd.at(F, k % F.W, Math.floor(k / F.W))); was.x = i % F.W; was.y = Math.floor(i / F.W); c.put(was); } };
      for (const [z, x, y] of [[q, 0, 3], [o, 3, 3]]) { free(x, y); z.x = x; z.y = y; c.put(z); }
      q.acted = q.schemed = false; q.moved = 0; return { i: F.squads.indexOf(q), duels: F.duels };
    });
    await tap([0, 3]); await p.waitForSelector('.facts button.scheme');
    const bar = await p.evaluate(() => [...document.querySelectorAll('.facts button')].map((b) => b.textContent));
    assert.ok(/^攻擊/.test(bar[0]) && /^(計略|戰術)\d/.test(bar[1]) && bar.some((b) => b === '待命'), '指令列不完整：' + bar.join('、'));
    const canDuel = bar.some((b) => /^單挑/.test(b)); if (['kangzhan', 'ww1', 'ww2', 'napoleon', 'usa', 'mongol', 'russia'].includes(game)) { if (!lead.duels) assert.ok(!canDuel, '不開放單挑的戰鬥出現單挑'); } else assert.ok(canDuel, '沒有單挑指令'); await shot('指令列');
    await p.click('.facts button.scheme'); await p.waitForSelector('.fopt'); await shot('計略清單');
    const fits = await p.evaluate(() => { const a = document.querySelector('.fopt').getBoundingClientRect(); return a.bottom <= innerHeight && a.right <= innerWidth && a.height >= 36; }); assert.ok(fits, '計略清單超出畫面或太小');
    await p.click('.fopt.confuse'); await p.waitForFunction((i) => { const c = TK.FieldView.open.current; return c.F.squads[i].schemed && !c.state().busy; }, lead.i);
    await shot('計略後');
    // 交戰特寫：把一支部隊放到敵軍旁邊，點敵軍就播；可以略過，也可以切成關閉
    const at = await p.evaluate(() => {
      const c = TK.FieldView.open.current, F = c.F, Fd = TK.Field, q = Fd.alive(F, 'a').find((z) => !z.acted && z.role !== 'navy'), o = Fd.alive(F, 'd').find((z) => z.role !== 'navy');
      for (const z of F.squads) z.duelled = z.called = true;
      for (const z of F.cells) if (!z.hp && !['hq', 'sea', 'water'].includes(z.t)) z.t = 'plain';
      for (const [z, x, y] of [[q, 2, 3], [o, 3, 3]]) { const was = Fd.at(F, x, y); if (was && was !== z) { const i = F.cells.findIndex((n, k) => n.t === 'plain' && k % F.W !== 2 && k % F.W !== 3 && !Fd.at(F, k % F.W, Math.floor(k / F.W))); was.x = i % F.W; was.y = Math.floor(i / F.W); c.put(was); } z.x = x; z.y = y; c.put(z); }
      q.acted = false; q.moved = 0; q.troops = q.max; o.troops = o.max; return [[2, 3], [3, 3]];
    });
    await tap(at[0]); await tap(at[1]); 
    // 有的兵種點了就打，有的要再按一次攻擊
    if (!(await p.waitForSelector('.fclose canvas', { timeout: 1000 }).catch(() => null))) await p.evaluate(() => { const b = document.querySelector('.facts button.main'); if (b) b.click(); });
    // 特寫一出現就在頁面裡一次按完再截圖：特寫只有兩秒多，電腦忙時先截圖會等到它自己播完
    const mode = await (await p.waitForFunction(() => { const b = document.querySelector('.fclose canvas') && [...document.querySelectorAll('.fclose button')].find((x) => /^特寫：/.test(x.textContent)); if (!b) return null; const t = [b.textContent]; b.click(); t.push(b.textContent); b.click(); t.push(b.textContent); return t.join(' '); })).jsonValue();
    await p.waitForTimeout(700); await shot('特寫'); await p.evaluate(() => { const k = document.querySelector('.fclose .skip'); if (k) k.click(); });
    assert.equal(mode, '特寫：適中 特寫：每次 特寫：關閉', '特寫鈕沒有切換');
 await p.waitForSelector('.fclose', { state: 'detached' });
    await p.waitForFunction(() => !TK.FieldView.open.current.state().busy);
    await p.click('.facts button:has-text("快速結算")'); await p.waitForSelector('.fstamp'); await p.waitForTimeout(500); await shot('結果');
    await p.click('.fgo'); await p.waitForFunction(() => globalThis.__b.done);
    const r = await p.evaluate(() => { const { b, t, a, old, done } = globalThis.__b, S = TK.UI.state(); return { done, result: b.result, owner: S.cities[t].owner, a, old, home: S.cities[t].home, bad: Object.values(S.cities).some((c) => !(c.troops >= 0)) }; });
    assert.ok(r.done, '打完沒有回到地圖'); assert.ok(!r.bad, '兵力異常');
    assert.ok(r.result === 'win' ? r.owner === r.a || (r.home && r.owner === r.home) : r.owner === r.old, `勝負與城的歸屬不一致：${JSON.stringify(r)}`); // 西洋各款：電腦盟友收復的城會還給原主
    assert.deepEqual(errors, []); console.log('通過', game, width, r.result, picked, `${look.lead} 隊`);
  } catch (e) { await shot('錯誤'); console.error('失敗', game, width, errors, e.message.slice(0, 1500), (e.stack.match(/field\.test\.cjs:\d+/) || [''])[0]); process.exitCode = 1; } finally { await ctx.close(); }
}
server.listen(0, async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch({ args: ['--mute-audio'] }), base = 'http://127.0.0.1:' + server.address().port;
  const jobs = games.flatMap((g) => [1280, 390].filter((w) => !process.env.WIDTH || w === +process.env.WIDTH).map((w) => [g, w]));
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await run(browser, j[0], j[1], base); }));
  await browser.close(); server.close();
});
