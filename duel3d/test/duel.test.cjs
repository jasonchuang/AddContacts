// 一騎討場畫面測試：node duel3d/test/duel.test.cjs [網址路徑，預設 /duel3d/]
// 需要支援 WebGL 2 的 Chromium（無頭模式用 SwiftShader）。截圖存在 duel3d/test/shots/（不進版控）。
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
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
  async function open(query, width = 960, height = 600) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.setDefaultTimeout(120000);
    p.errors = []; p.missing = [];
    p.on('pageerror', (e) => p.errors.push(e.message));
    p.on('response', (r) => { if (r.status() >= 400) p.missing.push(r.url()); });
    await p.goto(base + query);
    if (!query.includes('watch=')) await p.waitForSelector('#overlay:not([hidden]) #options button', { timeout: 60000 });
    return p;
  }
  // 開戰後先停止繪圖，只跑遊戲邏輯（軟體繪圖很慢，尤其在 GitHub 的機器上）
  async function fight(p) {
    await p.evaluate(() => { window.__noRender = true; });
    await p.click('#options button');
    await p.waitForFunction(() => typeof s !== 'undefined' && s && s.duel && mode === 'play');
  }
  // 快轉遊戲時間（不等畫格）；觀戰時由劇本操作，否則不按任何鍵；回傳是否分出勝負
  async function ff(p, seconds, prep) {
    return p.evaluate(([sec, prepSrc]) => {
      const prepFn = prepSrc ? new Function('return ' + prepSrc)() : null;
      for (let t = 0; t < sec && !(s.win || s.lost); t += 1 / 90) {
        if (prepFn) prepFn();
        const input = s.script ? duelDirect(s, 1 / 90) : { action: '', light: false, follow: 0, dir: s.p.yaw, mag: 0 };
        s.tick(1 / 90, input);
      }
      return s.win || s.lost;
    }, [seconds, prep ? prep.toString() : null]);
  }
  // 截圖：暫時恢復繪圖
  async function snap(p, name) {
    await p.evaluate(() => { window.__noRender = false; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 120000 });
    await p.evaluate(() => { window.__noRender = true; });
  }

  await test('其他遊戲的武將（#46）：楚漢、戰國的名將有自己的絕技名、勢力色與地名，沒有 JS 錯誤', async () => {
    for (const [q, me, foe, place] of [
      ['theme=chuhan&a=項羽&b=樊噲&place=垓下&ca=e8382c&cb=2b7a78', '力拔山兮', '鴻門護主', '垓下'],
      ['theme=zhanguo&a=白起&b=廉頗&place=長平&ca=2f3540&cb=b0703a', '武安破陣', '老當益壯', '長平'],
    ]) {
      const p = await open('?play=1&wa=98&wb=98&' + q);
      await fight(p);
      // 地名畫在畫布上，讀不到文字：攔截畫字的呼叫，畫一格確認真的有寫出來
      const r = await p.evaluate(async () => {
        const P = CanvasRenderingContext2D.prototype, o = P.fillText, words = [];
        P.fillText = function (t, ...a) { words.push(String(t)); return o.call(this, t, ...a); };
        window.__noRender = false;
        await new Promise((done) => { const t0 = Date.now(); const id = setInterval(() => { if (words.length > 5 || Date.now() - t0 > 20000) { clearInterval(id); done(); } }, 50); });
        window.__noRender = true; P.fillText = o;
        return { me: s.config.skill, foe: s.boss.cfg.skill, text: words.join(' ') + document.body.innerText };
      });
      assert(r.me === me && r.foe === foe, '絕技名不對：' + JSON.stringify([r.me, r.foe]));
      assert(r.text.includes(place), '畫面上沒有地名 ' + place);
      assert(!p.errors.length && !p.missing.length, [...p.errors, ...p.missing].join('\n'));
      await p.close();
    }
  });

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
    await fight(p);
    await ff(p, 1);
    const st = await p.evaluate(() => ({ units: s.units.length, foe: s.boss && s.boss.name, look: s.boss && s.boss.look, me: s.p.name, hero: s.hero, duel: s.duel }));
    assert(st.duel && st.units === 1 && st.foe === '關羽' && st.look === 1 && st.me === '呂布' && st.hero === 10, JSON.stringify(st));
    await snap(p, '02-對峙');
    // 拉近看對手正面
    await p.evaluate(() => { s.boss.cool = 99; s.boss.yaw = 0; s.p.x = s.boss.x - 3.2; s.p.z = s.boss.z + 6; s.p.yaw = bearing(s.p, s.boss); view.yaw = s.p.yaw + 0.42; view.zoom = 4.4; });
    await snap(p, '03-對手');
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('分出勝負：擊倒對手後送出結果（winner a），畫面顯示勝利與「再戰」', async () => {
    const p = await open('?a=張飛&b=呂布&ride=0');
    await fight(p);
    // 走到對手面前連續重擊（測試用：先把對手體力調低、不讓他出手）
    await p.evaluate(() => { s.boss.hp = 60; s.boss.cool = 99; s.p.x = s.boss.x; s.p.z = s.boss.z + 2.4; s.p.yaw = 0; });
    const won = await p.evaluate(() => {
      for (let t = 0; t < 20 && !s.win; t += 1 / 90) s.tick(1 / 90, { action: s.p.move ? '' : 'heavy', light: false, follow: 0, dir: Math.PI, mag: 0 });
      return s.win;
    });
    assert(won, '重擊打不倒對手');
    await p.evaluate(() => { window.__noRender = false; });
    await p.waitForSelector('#overlay:not([hidden])');
    const msgs = await p.evaluate(() => window.__duelMessages || []);
    const r = msgs.find((m) => m.type === 'duel3d-result');
    assert(r && r.winner === 'a' && r.a === '張飛' && r.b === '呂布' && r.hpB === 0, JSON.stringify(msgs));
    assert((await p.textContent('#headline')).includes('張飛 勝'), await p.textContent('#headline'));
    assert(await p.$('#options button:has-text("再戰")'), '沒有再戰');
    await p.screenshot({ path: path.join(SHOTS, '04-勝利.png'), timeout: 120000 });
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('落敗與離開：體力歸零送出 winner b；暫停選「離開」送出 duel3d-quit', async () => {
    const p = await open('?a=諸葛亮&b=董卓');
    await fight(p);
    await p.evaluate(() => { s.p.hp = 1; s.p.x = s.boss.x; s.p.z = s.boss.z + 2; s.boss.cool = 0; });
    assert(await ff(p, 15) && await p.evaluate(() => s.lost), '對手沒有打倒玩家');
    await p.evaluate(() => { window.__noRender = false; });
    await p.waitForSelector('#overlay:not([hidden])');
    let msgs = await p.evaluate(() => window.__duelMessages);
    assert(msgs.some((m) => m.type === 'duel3d-result' && m.winner === 'b'), JSON.stringify(msgs));
    await p.evaluate(() => { window.__noRender = true; });
    await p.click('#options button:has-text("再戰")');
    await p.waitForFunction(() => mode === 'play');
    await p.keyboard.press('Escape');
    await p.click('#options button:has-text("離開")');
    msgs = await p.evaluate(() => window.__duelMessages);
    assert(msgs.some((m) => m.type === 'duel3d-quit'), JSON.stringify(msgs));
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('不在十四將名單的武將也能上場（暫用通用造型）', async () => {
    const p = await open('?a=許褚&b=張繡');
    await fight(p);
    const st = await p.evaluate(() => ({ me: s.p.name, cfg: s.config.name, foe: s.boss.name, look: s.boss.look }));
    assert(st.me === '許褚' && st.cfg === '許褚' && st.foe === '張繡' && st.look === -1, JSON.stringify(st));
    await snap(p, '05-名單外');
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('親自出戰：對手 AI 會連擊、重擊、衝鋒、閃避、放絕技；對手武力越高越強', async () => {
    const seen = {};
    const stats = [];
    for (const [wa, wb] of [[90, 60], [90, 110]]) {
      const p = await open(`?a=關羽&b=張飛&ride=0&wa=${wa}&wb=${wb}`);
      await fight(p);
      const r = await p.evaluate(() => {
        const f = s.boss, kinds = {};
        const hp = f.max;
        // 雙方體力加大，打滿 90 秒才看得到所有招式
        s.p.hp = s.p.max = 1e6; f.hp = f.max = 1e7;
        let evades = 0, last = null;
        // 新手機器人：靠近就連擊，不閃避
        for (let t = 0; t < 90 && !(s.win || s.lost); t += 1 / 60) {
          const d = Math.hypot(f.x - s.p.x, f.z - s.p.z), face = Math.atan2(f.x - s.p.x, -(f.z - s.p.z));
          const near = d < (s.config.reach + (s.p.mounted ? 1.08 : 0)) * .85;
          // 偶爾後退拉開距離，讓對手有機會衝鋒
          const back = Math.floor(t / 6) % 3 === 2;
          s.tick(1 / 60, { action: '', light: near && !back, follow: 0, dir: back ? face + Math.PI : face, mag: back || !near ? 1 : 0 });
          const m = f.ai && f.ai.move;
          if (m && m !== last) { kinds[m.type] = 1; last = m; }
          if (f.evade > 0.3) evades++;
        }
        return { kinds, evades, hp, mult: s.duelAI.mult, react: s.duelAI.react };
      });
      Object.assign(seen, r.kinds);
      if (r.evades) seen.evade = 1;
      stats.push(r);
      await p.close();
    }
    for (const m of ['light', 'heavy', 'charge', 'evade', 'skill']) assert(seen[m], `對手沒有用過 ${m}：` + JSON.stringify(seen));
    const [weak, strong] = stats;
    assert(strong.hp > weak.hp && strong.mult > weak.mult && strong.react > weak.react, '武力高的對手應更強：' + JSON.stringify(stats));
  });

  await test('親自出戰（嵌在三國裡）：開場就通知外層；結束畫面只有「返回戰場」，不能重打', async () => {
    const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
    p.setDefaultTimeout(120000);
    p.errors = [];
    p.on('pageerror', (e) => p.errors.push(e.message));
    // 用外層頁面嵌入，模擬三國的戰場畫面
    await p.setContent(`<iframe id="f" src="${base}?a=關羽&b=張飛&play=1&wa=90&wb=80" style="width:900px;height:560px"></iframe>`);
    const fr = await (await p.waitForSelector('#f')).contentFrame();
    await fr.waitForSelector('#overlay:not([hidden]) #options button', { timeout: 60000 });
    assert(await fr.evaluate(() => window.__duelMessages.some((m) => m.type === 'duel3d-ready')), '開場沒有送出 duel3d-ready');
    await fr.evaluate(() => { window.__noRender = true; });
    await fr.click('#options button');
    await fr.waitForFunction(() => typeof s !== 'undefined' && s && s.duel && mode === 'play');
    await fr.evaluate(() => { s.boss.hp = 1; s.boss.evade = 0; s.p.x = s.boss.x; s.p.z = s.boss.z + 2.4; s.boss.duelist = false; s.boss.cool = 99;
      for (let t = 0; t < 20 && !s.win; t += 1 / 90) s.tick(1 / 90, { action: s.p.move ? '' : 'heavy', light: false, follow: 0, dir: Math.PI, mag: 0 }); });
    await fr.evaluate(() => { window.__noRender = false; });
    await fr.waitForSelector('#overlay:not([hidden]) #options button');
    const btns = await fr.$$eval('#options button', (b) => b.map((x) => x.textContent));
    assert(btns.length === 1 && /返回戰場/.test(btns[0]), '結束畫面的按鈕不對：' + btns.join('、'));
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('觀戰：照劇本輪流出手，體力與三國算好的結果完全一致；擊倒時送出結果（勝方 a）', async () => {
    // 我方 40＋35（會心）＋30＝105 → 第五回合擊倒；對方 10＋20 → 我方剩 70
    const p = await open('?a=許褚&b=張繡&watch=a40.d10.a35!.d20.a30&w=a');
    // 觀戰不顯示開場說明，直接開演
    await p.waitForFunction(() => window.__duelMessages && window.__duelMessages.some((m) => m.type === 'duel3d-ready') && mode === 'play', null, { timeout: 60000 });
    await p.evaluate(() => { window.__noRender = true; });
    await ff(p, 2.5);
    await snap(p, '06-觀戰');
    assert(await ff(p, 60), '劇本演不完');
    await p.evaluate(() => { window.__noRender = false; });
    await p.waitForFunction(() => (window.__duelMessages || []).some((m) => m.type === 'duel3d-result'));
    const st = await p.evaluate(() => ({ r: window.__duelMessages.find((m) => m.type === 'duel3d-result'), hpA: s.p.hp, hpB: s.boss.hp, bouts: s.script.i }));
    assert(st.r.winner === 'a' && st.hpA === 70 && st.hpB === 0, JSON.stringify(st));
    await p.screenshot({ path: path.join(SHOTS, '07-觀戰結束.png'), timeout: 120000 });
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  await test('觀戰：沒人倒下時照三國判定體力多的一方勝（勝方 d）；按 Esc 跳過送出 duel3d-close', async () => {
    const p = await open('?a=關羽&b=呂布&watch=a10.d30.a0.d30&w=d');
    await p.waitForFunction(() => typeof s !== 'undefined' && s && s.script && mode === 'play', null, { timeout: 60000 });
    await p.evaluate(() => { window.__noRender = true; });
    assert(await ff(p, 60), '劇本演不完');
    await p.waitForFunction(() => (window.__duelMessages || []).some((m) => m.type === 'duel3d-result'));
    const st = await p.evaluate(() => ({ r: window.__duelMessages.find((m) => m.type === 'duel3d-result'), hpA: s.p.hp, hpB: s.boss.hp }));
    assert(st.r.winner === 'b' && st.hpA === 40 && st.hpB === 90, JSON.stringify(st));
    await p.keyboard.press('Escape');
    assert(await p.evaluate(() => window.__duelMessages.some((m) => m.type === 'duel3d-close')), '跳過沒有送出 duel3d-close');
    assert(!p.errors.length, p.errors.join('\n'));
    await p.close();
  });

  // 線上對戰：同一個瀏覽器的兩個分頁（共用 localStorage＝本機測試模式的連線後端）
  async function duo(code) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
    await ctx.addInitScript(() => { window.__noRender = true; window.__netLocal = true; }); // 本機測試模式，不連正式資料庫
    const pages = [];
    for (const [side, a, b, w] of [['a', '呂布', '關羽', 100], ['b', '關羽', '呂布', 97]]) {
      const p = await ctx.newPage();
      p.setDefaultTimeout(60000);
      p.errors = [];
      p.on('pageerror', (e) => p.errors.push(e.message));
      await p.goto(base + `?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&wa=${w}&wb=${197 - w}&online=${code}&side=${side}&round=1&uid=u${side}`);
      // 第一位進場時應顯示「等待對手」
      if (side === 'a') { await p.waitForSelector('#overlay:not([hidden]) #options button'); p.waitText = await p.textContent('#overlay'); }
      pages.push(p);
    }
    return { ctx, A: pages[0], B: pages[1] };
  }
  const playing = (p) => p.waitForFunction(() => typeof s !== 'undefined' && s && s.duel && mode === 'play', null, { timeout: 30000 });

  await test('線上對戰：兩人都進場才開戰；位置同步；打中對手由對方扣血；體力歸零兩邊同時分出勝負', async () => {
    if (PAGE === '/duel3d/') { console.log('      （原始碼版沒有連線模組，略過；請測打包後的 /docs/duel3d/preview/）'); return; }
    const { ctx, A, B } = await duo('T' + Date.now().toString(36).toUpperCase());
    assert(/等待對手/.test(A.waitText), '沒有顯示等待對手：' + A.waitText);
    await Promise.all([playing(A), playing(B)]);
    // 雙方各在一邊、面對面
    const pa = await A.evaluate(() => [s.p.z, s.boss.z, s.boss.remote]);
    const pb = await B.evaluate(() => [s.p.z, s.boss.z]);
    assert(pa[0] > 0 && pa[1] < 0 && pa[2] && pb[0] < 0 && pb[1] > 0, '開場位置不對：' + JSON.stringify([pa, pb]));
    // 甲移動：乙畫面上的對手跟著移動
    await A.evaluate(() => { s.p.x = 4; });
    await B.waitForFunction(() => Math.abs(s.boss.x - 4) < .5, null, { timeout: 5000 });
    // 甲打中乙：乙扣血、甲畫面上的對手體力同步下降
    const hp0 = await B.evaluate(() => s.p.hp);
    await A.evaluate(() => { s.safe = 0; duelNetHit(s, s.boss, 120, true); });
    await B.waitForFunction((h) => s.p.hp < h, hp0, { timeout: 5000 });
    await A.waitForFunction(() => s.boss.hp < s.boss.max, null, { timeout: 5000 });
    // 乙體力見底再中一擊：乙輸、甲贏
    await B.evaluate(() => { s.p.hp = 1; s.safe = 0; });
    await A.evaluate(() => { duelNetHit(s, s.boss, 120, true); });
    await B.waitForFunction(() => (window.__duelMessages || []).some((m) => m.type === 'duel3d-result'), null, { timeout: 8000 });
    await A.waitForFunction(() => (window.__duelMessages || []).some((m) => m.type === 'duel3d-result'), null, { timeout: 8000 });
    const ra = await A.evaluate(() => window.__duelMessages.find((m) => m.type === 'duel3d-result'));
    const rb = await B.evaluate(() => window.__duelMessages.find((m) => m.type === 'duel3d-result'));
    assert(ra.winner === 'a' && rb.winner === 'b', '勝負不一致：' + JSON.stringify([ra, rb]));
    assert(/勝/.test(await A.textContent('#overlay')) && !/再戰/.test(await A.textContent('#overlay')), '結果畫面不對');
    assert(!A.errors.length && !B.errors.length, A.errors.concat(B.errors).join('\n'));
    await ctx.close();
  });

  await test('線上對戰：對手關掉分頁 7 秒後判勝；認輸離開時對手獲勝', async () => {
    if (PAGE === '/duel3d/') return;
    let { ctx, A, B } = await duo('U' + Date.now().toString(36).toUpperCase());
    await Promise.all([playing(A), playing(B)]);
    await B.close();
    await A.waitForFunction(() => s.win, null, { timeout: 15000 });
    assert((await A.evaluate(() => s.reason)) === '對手離線', '判勝原因不對');
    await ctx.close();
    ({ ctx, A, B } = await duo('V' + Date.now().toString(36).toUpperCase()));
    await Promise.all([playing(A), playing(B)]);
    await B.evaluate(() => duelQuit());
    await A.waitForFunction(() => s.win, null, { timeout: 8000 });
    const q = await B.evaluate(() => window.__duelMessages.map((m) => m.type));
    assert(q.includes('duel3d-quit'), '認輸沒有送出 duel3d-quit');
    await ctx.close();
  });

  await test('手機觸控（#45）：搖桿移動、鏡頭自動對準對手、各按鈕有作用、直式橫式按鈕不重疊、太慢時降低解析度', async () => {
    for (const dev of ['iPhone 13', 'iPhone 13 landscape']) {
      const ctx = await browser.newContext({ ...devices[dev], deviceScaleFactor: 1 });
      const p = await ctx.newPage(); p.setDefaultTimeout(120000);
      p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
      await p.goto(base + '?a=許褚&b=張繡&play=1&wa=102&wb=82');
      await p.waitForSelector('#overlay:not([hidden]) #options button', { timeout: 60000 });
      assert(!/滑鼠|空白鍵|按 E/.test(await p.innerText('#overlay')), '手機說明還在講鍵盤滑鼠');
      await p.evaluate(() => { window.__noRender = true; });
      await p.tap('#options button');
      await p.waitForSelector('#touch:not([hidden])');
      // 對手不動也不出手；體力加高避免打完
      await p.evaluate(() => { s.boss.hp = s.boss.max = 1e6; s.p.hp = s.p.max = 1e6; s.boss.stun = 1e6; s.boss.x = 6; s.boss.z = -4; });
      const box = async (c) => p.$eval(c, (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2, l: r.left, t: r.top, R: r.right, B: r.bottom }; });
      const names = ['.t-light', '.t-heavy', '.t-roll', '.t-ult', '.t-ride', '.t-pause'], pos = {};
      for (const n of names) pos[n] = await box(n);
      const vp = p.viewportSize();
      for (const n of names) {
        assert(pos[n].l >= 0 && pos[n].t >= 0 && pos[n].R <= vp.width && pos[n].B <= vp.height, `${dev}：${n} 超出畫面`);
        for (const m of names) if (m !== n) assert(Math.hypot(pos[n].x - pos[m].x, pos[n].y - pos[m].y) >= pos[n].r + pos[m].r - 1, `${dev}：${n} 和 ${m} 重疊`);
      }
      // 真的多點觸控：左手搖桿往上推，右手同時按輕擊
      const cdp = await ctx.newCDPSession(p);
      const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
      const L = [90, vp.height - 120, 1], up = [90, vp.height - 190, 1];
      const d0 = await p.evaluate(() => distance(s.p, s.boss));
      await touch('touchStart', [L]);
      await touch('touchMove', [up]);
      await p.waitForFunction((d) => distance(s.p, s.boss) < d - 3, d0, { timeout: 20000 });
      const aim = await p.evaluate(() => Math.abs(wrap(bearing(s.p, s.boss) + TOUCH.off - view.yaw)));
      assert(aim < 0.6, `${dev}：鏡頭沒有對準對手（差 ${aim.toFixed(2)}）`);
      // 靠近後鏡頭偏到側後方，對手不會被自己的背影擋住
      await p.waitForFunction(() => TOUCH.off > 0.3, null, { timeout: 10000 });
      const apart = await p.evaluate(() => { s.p.x = 0; s.p.z = 0; s.boss.x = 0; s.boss.z = -3.5; view.yaw = TOUCH.off; const side = Math.sin(TOUCH.off) * 3.5; return { side, pitch: view.pitch }; });
      assert(apart.side > 1 && apart.pitch > 0.3, '鏡頭會被自己擋住：' + JSON.stringify(apart));
      await touch('touchStart', [up, [pos['.t-light'].x, pos['.t-light'].y, 2]]);
      await p.waitForFunction(() => TOUCH.light && TOUCH.z > 0.9 && s.p.move, null, { timeout: 10000 });
      await touch('touchEnd', []);
      await p.waitForFunction(() => !TOUCH.light && !TOUCH.x && !TOUCH.z, null, { timeout: 5000 });
      // 上下馬、閃避、重擊、絕技
      await p.waitForFunction(() => !s.p.move && !s.mountCD);
      await p.tap('.t-ride'); await p.waitForFunction(() => !s.p.mounted, null, { timeout: 8000 });
      await p.waitForFunction(() => document.querySelector('.t-roll').textContent === '閃避');
      await p.tap('.t-roll'); await p.waitForFunction(() => s.dodge > 0, null, { timeout: 8000 });
      await p.waitForFunction(() => !s.dodge && !s.p.move);
      await p.tap('.t-heavy'); await p.waitForFunction(() => s.p.move && s.p.move.type === 'heavy', null, { timeout: 8000 });
      await p.waitForFunction(() => !s.p.move);
      await p.evaluate(() => { s.rage = 100; });
      await p.tap('.t-ult'); await p.waitForFunction(() => s.p.move && s.p.move.type === 'ult', null, { timeout: 8000 });
      // 暫停會收起按鈕，繼續後再出現
      await p.tap('.t-pause'); await p.waitForSelector('#touch', { state: 'hidden' });
      assert(await p.isVisible('#options button:has-text("繼續單挑")'), '暫停選單沒有出現');
      await p.tap('#options button:has-text("繼續單挑")'); await p.waitForSelector('#touch:not([hidden])');
      // 太慢時降低解析度（不低於一半）
      const q = await p.evaluate(() => { const w = canvas.width; for (let i = 0; i < 600; i++) touchTick(0.05, 0.05); return { w, now: canvas.width, q: TOUCH.q }; });
      assert(q.now < q.w && q.q === 0.5, '沒有降低解析度：' + JSON.stringify(q));
      await p.evaluate(() => { TOUCH.q = resize.q = 1; resize(); s.boss.x = s.p.x + 1; s.boss.z = s.p.z - 5; });
      await snap(p, dev.includes('land') ? '21-手機橫式' : '20-手機直式');
      assert(!p.errors.length, p.errors.join('\n'));
      await ctx.close();
    }
  });

  await browser.close(); srv.close();
  console.log(`\n${passed}/${passed + failed} 一騎討測試通過（截圖：duel3d/test/shots/）`);
  process.exit(failed ? 1 : 0);
})();
