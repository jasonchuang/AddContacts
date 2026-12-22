// 一騎討場畫面測試：node duel3d/test/duel.test.cjs [網址路徑，預設 /duel3d/]
// 需要支援 WebGL 2 的 Chromium（無頭模式用 SwiftShader）。截圖存在 duel3d/test/shots/（不進版控）。
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const repo = path.join(__dirname, '..', '..');
const PAGE = process.argv[2] || '/duel3d/';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(repo, p);
  if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const assert = (c, m) => { if (!c) throw new Error(m); };
let passed = 0, failed = 0;
async function test(name, fn) {
  const t = Date.now();
  try { await fn(); passed++; console.log(`ok  - ${name}（${((Date.now() - t) / 1000).toFixed(1)}s）`); }
  catch (e) { failed++; console.log(`FAIL- ${name}\n      ${e.message}`); }
}

(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}${PAGE}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  async function open(query, width = 1280, height = 800) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.errors = []; p.missing = [];
    p.on('pageerror', (e) => p.errors.push(e.message));
    p.on('response', (r) => { if (r.status() >= 400) p.missing.push(r.url()); });
    await p.goto(base + query);
    await p.waitForSelector('#overlay:not([hidden]) #options button', { timeout: 30000 });
    return p;
  }

  await test('開場：網址指定雙方武將，顯示對陣與「開戰」；材質用獨立 WebP，沒有缺檔', async () => {
    const p = await open('?a=呂布&b=關羽');
    assert((await p.textContent('#headline')).includes('呂布') && (await p.textContent('#headline')).includes('關羽'), '標題沒有雙方姓名');
    assert(await p.isHidden('#home'), '選將畫面不該出現');
    await p.screenshot({ path: path.join(SHOTS, '01-開場.png') });
    assert(!p.missing.length, '缺檔：' + p.missing.join(', '));
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('對峙：只有兩位武將；對手關羽用十四將模型；不會在本陣回血', async () => {
    const p = await open('?a=呂布&b=關羽');
    await p.click('#options button');
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => ({ units: s.units.length, foe: s.boss && s.boss.name, look: s.boss && s.boss.look, me: s.p.name, hero: s.hero, duel: s.duel }));
    assert(st.duel && st.units === 1 && st.foe === '關羽' && st.look === 1 && st.me === '呂布' && st.hero === 10, JSON.stringify(st));
    await p.screenshot({ path: path.join(SHOTS, '02-對峙.png') });
    // 拉近看對手正面
    await p.evaluate(() => { s.boss.cool = 99; s.boss.yaw = 0; s.p.x = s.boss.x - 3.2; s.p.z = s.boss.z + 6; s.p.yaw = bearing(s.p, s.boss); view.yaw = s.p.yaw + 0.42; view.zoom = 4.4; });
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(SHOTS, '03-對手.png') });
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('分出勝負：擊倒對手後送出結果（winner a），畫面顯示勝利與「再戰」', async () => {
    const p = await open('?a=張飛&b=呂布&ride=0');
    await p.click('#options button');
    await p.waitForTimeout(800);
    // 走到對手面前連續重擊（測試用：先把對手體力調低）
    await p.evaluate(() => { s.boss.hp = 60; s.p.x = s.boss.x; s.p.z = s.boss.z + 2.4; s.p.yaw = 0; view.yaw = 0; });
    for (let i = 0; i < 40 && !(await p.evaluate(() => s.win || s.lost)); i++) { await p.keyboard.press('KeyK'); await p.waitForTimeout(250); }
    await p.waitForSelector('#overlay:not([hidden])', { timeout: 10000 });
    const msgs = await p.evaluate(() => window.__duelMessages || []);
    const r = msgs.find((m) => m.type === 'duel3d-result');
    assert(r && r.winner === 'a' && r.a === '張飛' && r.b === '呂布' && r.hpB === 0, JSON.stringify(msgs));
    assert((await p.textContent('#headline')).includes('張飛 勝'), await p.textContent('#headline'));
    assert(await p.$('#options button:has-text("再戰")'), '沒有再戰');
    await p.screenshot({ path: path.join(SHOTS, '04-勝利.png') });
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('落敗與離開：體力歸零送出 winner b；暫停選「離開」送出 duel3d-quit', async () => {
    const p = await open('?a=諸葛亮&b=董卓');
    await p.click('#options button');
    await p.waitForTimeout(500);
    await p.evaluate(() => { s.p.hp = 1; s.p.x = s.boss.x; s.p.z = s.boss.z + 2; s.boss.cool = 0; window.__t0 = [s.time, performance.now()]; });
    // 無頭模式用軟體繪圖，遊戲時間走得比較慢，等久一點
    await p.waitForFunction(() => s.lost, null, { timeout: 90000 }).catch(async (e) => {
      throw new Error(e.message + ' ' + JSON.stringify(await p.evaluate(() => ({ sim: s.time - __t0[0], real: (performance.now() - __t0[1]) / 1000, hp: s.p.hp, foe: [s.boss.x, s.boss.z, s.boss.wind, s.boss.cool, s.boss.target === s.p], me: [s.p.x, s.p.z], mode }))));
    });
    await p.waitForSelector('#overlay:not([hidden])');
    let msgs = await p.evaluate(() => window.__duelMessages);
    assert(msgs.some((m) => m.type === 'duel3d-result' && m.winner === 'b'), JSON.stringify(msgs));
    await p.click('#options button:has-text("再戰")');
    await p.waitForTimeout(500);
    await p.keyboard.press('Escape');
    await p.click('#options button:has-text("離開")');
    msgs = await p.evaluate(() => window.__duelMessages);
    assert(msgs.some((m) => m.type === 'duel3d-quit'), JSON.stringify(msgs));
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('不在十四將名單的武將也能上場（暫用通用造型）', async () => {
    const p = await open('?a=許褚&b=張繡');
    await p.click('#options button');
    await p.waitForTimeout(800);
    const st = await p.evaluate(() => ({ me: s.p.name, cfg: s.config.name, foe: s.boss.name, look: s.boss.look }));
    assert(st.me === '許褚' && st.cfg === '許褚' && st.foe === '張繡' && st.look === -1, JSON.stringify(st));
    await p.screenshot({ path: path.join(SHOTS, '05-名單外.png') });
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await browser.close(); srv.close();
  console.log(`\n${passed}/${passed + failed} 一騎討測試通過（截圖：duel3d/test/shots/）`);
  process.exit(failed ? 1 : 0);
})();
