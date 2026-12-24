// 畫面（E2E）測試：用 Playwright 的 Chromium 實際打開打包好的網頁，模擬玩家操作。
// 執行：node sengoku/test/e2e.test.js [網址路徑，預設 /docs/sengoku/preview/]
// 需要先 node sengoku/build.js。截圖存在 sengoku/test/e2e-shots/（不進版控），方便人工看畫面。
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const repo = path.join(__dirname, '..', '..');
const PAGE = process.argv[2] || '/docs/sengoku/preview/';
const SHOTS = path.join(__dirname, 'e2e-shots');
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- 靜態檔案伺服器（模擬 GitHub Pages） ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(repo, p);
      if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, () => resolve(srv));
  });
}

// ---------- 操作輔助 ----------
async function open(browser, base, mobile) {
  const ctx = await browser.newContext(mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  p.errors = [];
  p.portraitRequests = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.audioRequests = [];
  p.on('response', (r) => { if (r.url().includes('/audio/')) p.audioRequests.push(r.url().replace(/^.*\/audio\//, '').replace(/\?.*$/, '')); });
  p.on('response', (r) => { if (r.url().includes('/portraits/')) p.portraitRequests.push(r.status()); });
  // 計算接到喇叭（AudioDestinationNode）的聲音節點數，用來確認真的有發聲
  await p.addInitScript(() => {
    window.__sounds = 0;
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode) window.__sounds++; return orig.call(this, d, ...r); };
  });
  await p.goto(base + PAGE);
  await p.waitForSelector('.title-menu li');
  return { ctx, p };
}
// 新遊戲：第一個劇本（190）、指定勢力、自由模式、中等難度，按到可以下指令為止
async function newGame(p, faction, nth = 0) {
  await ui.setup(p, faction, '自由模式', nth);
  for (let i = 0; i < 60; i++) {
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) return;
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
  }
  throw new Error('開局後一直無法下指令');
}
async function openGeneral(p, name) {
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("我方武將")');
  await p.click(`#layer tr:has-text("${name}")`);
  await p.waitForSelector('.detail');
}
// 主畫面的操作（改版面時只要改這幾個函式）
const ui = {
  // 標題 → 第一個劇本 → 勢力卡片 → 模式與難易度 → 出陣
  async setup(p, faction, mode, nth = 0) {
    await p.click('.title-menu li:has-text("新遊戲")');
    await p.click(`.scard >> nth=${nth}`);
    await p.click(`.fcard:has-text("${faction}")`);
    await p.click(`.seg button:has-text("${mode}")`);
    await p.click('.seg button:has-text("中等")');
    await p.click('.setup-win .start');
  },
  state: (p) => p.evaluate(() => { const S = TK.UI.state(); return S && JSON.parse(JSON.stringify(S)); }),
  async cmd(p, ...path) { // 例：cmd(p, '內政', '開墾')
    await p.click(`#cmd-win li:has-text("${path[0]}")`);
    for (const x of path.slice(1)) await p.click(`#layer li:has-text("${x}")`);
  },
  async pickLast(p) { await p.click('#layer .win:last-child table tr:has(td):not(.off) >> nth=0'); },
  async pickFirstRow(p) { await p.click('#layer table tr:has(td) >> nth=0'); },
  async endMonth(p) {
    const before = await p.evaluate(() => TK.UI.state().month);
    await p.click('#status .endturn');
    // 按到可以下指令為止（略過戰報、事件、提議）
    for (let i = 0; i < 120; i++) {
      const ok = await p.evaluate((m) => TK.UI.state().month !== m, before);
      if (ok && await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) return;
      await p.keyboard.press(i % 3 === 2 ? 'Escape' : 'Enter');
      await p.waitForTimeout(150);
    }
    throw new Error('結束本月後一直回不到可下指令的狀態');
  },
  sounds: (p) => p.evaluate(() => window.__sounds),
};
const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, name + '.png') });
async function imagesOk(p, sel) {
  return p.$$eval(sel, (a) => a.map((i) => ({ alt: i.alt, ok: i.complete && i.naturalWidth > 0, src: i.getAttribute('src') || '' })));
}
function assert(c, msg) { if (!c) throw new Error(msg); }

// ---------- 測試 ----------
const tests = [];
const only = (process.env.ONLY || '').split(',').filter(Boolean); // 逗號分隔：只跑名稱含其中一個的
const [shard, shards] = (process.env.SHARD || '1/1').split('/').map(Number); // SHARD=1/3：分三組同時跑
let order = 0;
const test = (name, fn) => { if ((!only.length || only.some((k) => name.includes(k))) && order++ % shards === shard - 1) tests.push({ name, fn }); };

test('開新局：標題畫面不下載頭像，開局後可以下指令，沒有 JS 錯誤', async (b, base) => {
  const { ctx, p } = await open(b, base);
  assert(p.portraitRequests.length === 0, `標題畫面就下載了 ${p.portraitRequests.length} 張頭像`);
  await newGame(p, '織田');
  await shot(p, '01-開局');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('武將列傳：柴田勝家的詳細畫面有列傳與頭像', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  await openGeneral(p, '柴田勝家');
  const text = await p.textContent('.detail .bio');
  assert(text && text.includes('尾張') && text.includes('典故'), '列傳內容不對：' + text);
  await p.waitForTimeout(500);
  const imgs = await imagesOk(p, '.detail img.face');
  assert(imgs.length && imgs.every((x) => x.ok), '立繪沒有載入');
  await shot(p, '02-列傳');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('頭像：每位武將都有專屬肖像，且都載入成功', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("我方武將")');
  await p.waitForTimeout(800);
  const imgs = await imagesOk(p, '#layer img.face');
  const src = (n) => decodeURIComponent((imgs.find((x) => x.alt === n) || {}).src || '');
  assert(imgs.length >= 3 && imgs.every((x) => x.ok), '有頭像沒有載入：' + imgs.filter((x) => !x.ok).map((x) => x.alt).join('、'));
  // 有插畫（portraits/<人名>_head.jpg）就用插畫，其餘畫成各自的向量肖像（portraits/looks.js）
  for (const n of ['織田信長', '柴田勝家', '羽柴秀吉']) {
    const want = fs.existsSync(path.join(__dirname, '../portraits', `${n}_head.jpg`)) ? `${n}_head.jpg` : 'data:image/svg+xml';
    assert(src(n).includes(want), `${n}沒有用專屬肖像：${src(n).slice(0, 60)}`);
  }
  assert(!imgs.some((x) => decodeURIComponent(x.src).includes('_通用')), '還有武將用通用頭像');
  assert(p.portraitRequests.every((s) => s === 200 || s === 304), '頭像下載失敗');
  await shot(p, '03-頭像');
  await ctx.close();
});

test('手動戰鬥：出征鄰近敵城，下令突擊，交給部將打完，出現勝敗印章', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  await ui.cmd(p, '出征');
  await p.click('#layer table tr:has(td):has-text("稻葉山")');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
  // 開局兵力不夠，會先被提醒勝算低，確認後才出陣
  await p.click('#layer .win:has-text("仍要出陣嗎") li:has-text("是")');
  await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
  await shot(p, '04-戰鬥下令');
  await p.click('.obtn.o-assault');
  await p.waitForSelector('.orders:not(.hidden), .stamp:not(.hidden)', { timeout: 20000 });
  if (await p.$('.orders:not(.hidden)')) await p.click('.oauto');
  await p.waitForSelector('.stamp:not(.hidden)', { timeout: 20000 });
  await shot(p, '05-戰鬥結果');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('手機版：主畫面與武將詳細畫面沒有超出螢幕寬度', async (b, base) => {
  const { ctx, p } = await open(b, base, true);
  await newGame(p, '織田');
  const over = () => p.evaluate(() => {
    const w = innerWidth;
    return [...document.querySelectorAll('.win, #cmd-win, #layer > *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > w + 2).map((e) => e.className || e.id);
  });
  let o = await over();
  assert(!o.length, '主畫面超出寬度：' + o.join(', '));
  await openGeneral(p, '柴田勝家');
  await shot(p, '06-手機列傳');
  o = await p.evaluate(() => [...document.querySelectorAll('.detail *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 2).length);
  assert(!o, `武將畫面有 ${o} 個元素超出寬度`);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('事件語音：預設和三國選同一個聲音，不依人物變聲，可換語音並記住', async (b, base) => {
  const { ctx, p } = await open(b, base);
  // 三國的 voice.js 放在發行分支；這裡把規則寫成期望值：清單中第一個 zh-TW，音高與語速和三國旁白相同
  const r = await p.evaluate(() => {
    const v = (name, lang) => ({ name, lang, voiceURI: name });
    const list = [v('Kyoko', 'ja-JP'), v('善怡', 'zh-HK'), v('婷婷', 'zh-CN'), v('美佳', 'zh-TW'), v('雅婷', 'zh-TW')];
    window.said = [];
    window.SpeechSynthesisUtterance = function (t) { this.text = t; }; // 真的朗讀物件不收假語音
    speechSynthesis.getVoices = () => list;
    speechSynthesis.speak = (u) => window.said.push({ text: u.text, pitch: u.pitch, rate: u.rate, voice: u.voice && u.voice.name });
    const first = TK.Voice.name(), n = TK.Voice.count();
    TK.Voice.speak('敵在本能寺！（拔刀）');
    const said = window.said.slice();
    TK.Voice.next();
    return { first, n, said, second: TK.Voice.name(), saved: localStorage.getItem('sengoku.voicePick') };
  });
  assert(r.first === '美佳' && r.n === 4, '預設的聲音和三國不同：' + JSON.stringify(r));
  assert(r.said.length === 1 && r.said[0].text === '敵在本能寺！' && r.said[0].voice === '美佳', '朗讀內容不對：' + JSON.stringify(r.said));
  assert(r.second === '雅婷' && r.saved === '雅婷', '換語音沒有生效或沒記住：' + JSON.stringify(r));
  // 實際演出事件：旁白與每個人物的聲音、音高、語速都一樣
  await p.evaluate(() => { window.said = []; });
  await ui.setup(p, '織田', '歷史劇本');
  for (let i = 0; i < 60 && !(await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
  const kinds = await p.evaluate(() => [window.said.length, [...new Set(window.said.map((x) => `${x.voice}/${x.pitch}/${x.rate}`))]]);
  assert(kinds[0] >= 1 && kinds[1].length === 1 && kinds[1][0] === '雅婷/1/0.95', '事件台詞的聲音不一致：' + JSON.stringify(kinds));
  // 系統選單：按「換語音」會換下一個
  for (const [w, h, n] of [[1280, 800, '20-換語音-桌機'], [390, 844, '20-換語音-手機']]) {
    await p.setViewportSize({ width: w, height: h });
    await p.click('.btn-sys, #btn-sys, #cmd-win li:has-text("系統")');
    const before = await p.innerText('#layer li:has-text("換語音")');
    await p.click('#layer li:has-text("換語音")');
    assert(await p.innerText('#layer li:has-text("換語音")') !== before, '按了換語音沒有換');
    await shot(p, n);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('聲音：點擊前不啟動、點擊後音訊運作並播放標題音樂，選單有音效，關掉音效就不發聲', async (b, base) => {
  const { ctx, p } = await open(b, base);
  const st = () => p.evaluate(() => ({ audio: TK.Audio.info().state, music: TK.Music.current(), on: TK.Music.isOn(), muted: TK.Sound.isMuted() }));
  let s0 = await st();
  assert(s0.audio === 'none', '還沒點畫面就啟動了音訊：' + s0.audio);
  await p.mouse.click(5, 5);
  await p.waitForTimeout(600);
  s0 = await st();
  assert(s0.audio === 'running', '點擊後音訊沒有運作：' + s0.audio);
  assert(s0.music === 'title' && s0.on, '標題音樂沒有播放');
  // 標題音樂用音檔播放；閒置時預先下載內政與戰鬥曲（只下載不解碼）
  for (let i = 0; i < 30 && (await p.evaluate(() => TK.Music.mode())) !== 'file'; i++) await p.waitForTimeout(200);
  assert((await p.evaluate(() => TK.Music.mode())) === 'file', '標題音樂沒有用音檔播放：' + (await p.evaluate(() => TK.Music.mode())));
  for (let i = 0; i < 30 && !['domestic.m4a', 'battle.m4a'].every((f) => p.audioRequests.includes(f)); i++) await p.waitForTimeout(200);
  assert(['title.m4a', 'domestic.m4a', 'battle.m4a'].every((f) => p.audioRequests.includes(f)), '沒有預先下載內政與戰鬥曲：' + p.audioRequests.join('、'));
  let n = await ui.sounds(p);
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(200);
  assert(await ui.sounds(p) > n, '移動選單沒有音效');
  // 關掉音效：選單操作不再產生音效節點（音樂另外計算，所以先關音樂）
  await p.evaluate(() => { if (TK.Music.isOn()) TK.Music.toggle(); if (!TK.Sound.isMuted()) TK.Sound.toggle(); });
  await p.waitForTimeout(300);
  n = await ui.sounds(p);
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(200);
  assert(await ui.sounds(p) === n, '音效關掉後還在發聲');
  await p.evaluate(() => { TK.Music.toggle(); TK.Sound.toggle(); });
  // 聲音診斷的測試音
  n = await ui.sounds(p);
  await p.evaluate(() => TK.Audio.testTone());
  assert(await ui.sounds(p) > n, '測試音沒有發聲');
  // 進入遊戲後換成內政音樂
  await newGame(p, '織田');
  assert((await st()).music === 'domestic', '進入遊戲後沒有換成內政音樂：' + (await st()).music);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('內政：開墾後農業上升、金減少、該武將本月已行動', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  const s0 = await ui.state(p);
  const cityId = Object.values(s0.cities).find((c) => c.owner === s0.player).id;
  await ui.cmd(p, '開墾');
  await ui.pickFirstRow(p);
  await p.waitForTimeout(400);
  const s1 = await ui.state(p);
  assert(s1.cities[cityId].farm > s0.cities[cityId].farm, `農業沒有上升（${s0.cities[cityId].farm} → ${s1.cities[cityId].farm}）`);
  assert(s1.cities[cityId].gold < s0.cities[cityId].gold, '金沒有減少');
  assert(Object.values(s1.generals).some((g) => g.acted), '沒有武將標記為已行動');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('外交提議：不用先點下方訊息，接受／拒絕視窗會直接出現，選完可以繼續下指令', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '開場訊息沒點掉時指令被鎖住');
  await p.evaluate(() => { const s = TK.UI.state(); const other = Object.keys(s.factions).find((f) => f !== s.player && s.factions[f].alive && !s.factions[f].npc); s.pending = [{ type: 'proposal', from: other, kind: 'truce' }]; });
  await p.click('#status .endturn');
  let found = false;
  for (let i = 0; i < 80 && !found; i++) {
    if (await p.$('.win.pop:has-text("派使者前來")')) { found = true; break; }
    if (await p.$('.win.battle')) await p.click('.win.battle');
    if (await p.$('.scene')) await p.click('.scene');
    await p.waitForTimeout(250);
  }
  assert(found, '外交提議的視窗沒有出現（卡住）');
  // 按 Esc 關掉提議視窗（視同拒絕）也不能卡住；同一個月可能有好幾個勢力來提議，逐一關掉
  for (let i = 0; i < 12 && await p.$('.win.pop:has-text("派使者前來")'); i++) {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  }
  assert(await p.evaluate(() => !document.querySelector('#status .endturn').disabled), '關掉提議視窗之後遊戲還鎖著（不能結束本月）');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('被俘的當主：只能斬首或釋放（Esc 關不掉），斬首後對方換當主', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  const ruler0 = await p.evaluate(() => {
    const S = TK.UI.state(), E = TK.Engine;
    const fid = Object.keys(S.factions).find((id) => id !== S.player && S.factions[id].alive);
    const g = S.generals[S.factions[fid].ruler];
    Object.assign(g, { status: 'prisoner', formerFaction: fid, faction: null, city: E.citiesOf(S, S.player)[0].id });
    TK.UI.rulerCaptiveFlow(() => { window.__captiveDone = true; });
    return { fid, name: g.name };
  });
  await p.waitForSelector('.win.pop li');
  await p.keyboard.press('Escape');
  const labels = await p.$$eval('.win.pop li', (els) => els.map((e) => e.textContent.trim()));
  assert(labels.join() === '斬首,釋放', '選項應只有斬首與釋放：' + labels);
  await shot(p, '12-被俘君主');
  await p.click('.win.pop li:first-child');
  const after = await p.evaluate((fid) => ({ ruler: TK.UI.state().factions[fid].ruler, done: !!window.__captiveDone }), ruler0.fid);
  assert(after.done, '處置完要繼續流程');
  assert(after.ruler !== ruler0.name, '斬首後對方要換君主');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('演出出錯不卡死：月底結算丟出錯誤時，「結束本月」仍可再按，遊戲繼續 #32', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '武田');
  const m0 = await p.evaluate(() => TK.UI.state().month);
  // 讓下一次月底結算在推進月份後丟出錯誤（模擬演出或事件出錯）
  await p.evaluate(() => {
    const E = TK.Engine, orig = E.endTurn;
    E.endTurn = function (...a) { E.endTurn = orig; orig.apply(this, a); throw new Error('測試用：月底演出出錯'); };
  });
  await p.click('#status .endturn');
  await p.waitForFunction(() => !document.querySelector('#status .endturn').disabled, null, { timeout: 5000 });
  assert(await p.evaluate((m) => TK.UI.state().month !== m, m0), '出錯的那個月份沒有前進');
  await ui.endMonth(p); // 之後照常結束本月
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('寶物：持有人的詳細畫面有寶物欄；情報的寶物圖鑑列出每件寶物的下落與效果', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '武田');
  const who = await p.evaluate(() => {
    const S = TK.UI.state();
    const g = Object.values(S.generals).find((x) => x.faction === S.player && x.status === 'active' && (x.items || []).length);
    return g ? { name: g.name, item: g.items[0] } : null;
  });
  if (who) {
    await openGeneral(p, who.name);
    const items = await p.textContent('.detail .items');
    assert(items && items.includes(who.item), `${who.name}的寶物欄不對：${items}`);
    await shot(p, '30-寶物欄');
    for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  }
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("寶物圖鑑")');
  await p.waitForSelector('#layer table tr:has(td)');
  const rows = await p.$$eval('#layer table tr:has(td)', (a) => a.map((r) => r.textContent));
  assert(rows.length === await p.evaluate(() => TK.Treasures.LIST.length), '圖鑑列數不對');
  assert(rows.every((r) => /戰力|單挑|突圍/.test(r)), '每件寶物都要有效果說明');
  await shot(p, '31-寶物圖鑑');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('3D 單挑（#46）：「單挑」進 3D 親自操作並算進戰局；開關與「交給電腦」有作用；載入失敗改回平面單挑；手機帶觸控參數', async (b, base) => {
  for (const mode of ['play', 'error', 'mobile']) {
    const { ctx, p } = await open(b, base, mode === 'mobile');
    // 3D 場用替身頁面（真正的 3D 由發行分支的 duel3d/test 測）
    await ctx.addInitScript(() => { window.__duel3dForce = true; });
    const asked = [];
    await ctx.route('**/duel3d/**', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('duel.js')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
      asked.push(url.searchParams);
      const reply = mode === 'error' ? "parent.postMessage({type:'duel3d-error'},'*')"
        : "parent.postMessage({type:'duel3d-ready'},'*');setTimeout(()=>{parent.postMessage({type:'duel3d-result',winner:'b'},'*');parent.postMessage({type:'duel3d-close'},'*')},500)";
      return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body>替身<script>${reply}</script>` });
    });
    await p.reload();
    await p.waitForSelector('.title-menu li');
    await newGame(p, '織田');
    // 直接擺一場我方進攻的戰鬥，雙方各一位武將
    const battle = () => p.evaluate(() => {
      const S = TK.UI.state(), E = TK.Engine, of = (f) => Object.values(S.generals).filter((g) => g.faction === f && g.status === 'active').sort((x, y) => y.war - x.war)[0];
      const foe = Object.values(S.cities).find((c) => c.owner && c.owner !== S.player && of(c.owner)), mine = Object.values(S.cities).find((c) => c.owner === S.player);
      const a = of(S.player), d = of(foe.owner); d.city = foe.id; foe.troops = 9000;
      const live = E.battleStart(S, { faction: S.player, from: mine.name, generals: [a], troops: 9000, units: { ...foe.units } }, foe.id, { interactive: true });
      window.__live = live;
      const side = (f, g, t) => ({ faction: f, name: S.factions[f].name, commander: g.name, generals: [g.name], troops: t, units: { ...foe.units } });
      TK.UI.playBattle({ city: foe.name, atk: side(S.player, a, live.A0), def: side(foe.owner, live.dhero, live.D0), lines: live.lines, frames: live.frames }, live);
      return { me: live.ahero.name, foe: live.dhero.name, city: foe.name, wa: E.duelPower(live.ahero) };
    });
    const info = await battle();
    await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
    if (mode === 'play') {
      await p.click('.orders .btn-3d');
      assert(await p.$('.obtn.o-duel') && !(await p.$('.obtn.o-duel3d')) && !(await p.$('.o-duel-auto')), '關掉 3D 後按鈕沒有更新');
      await p.click('.orders .btn-3d');
    }
    await shot(p, '40-3D單挑按鈕' + (mode === 'mobile' ? '-手機' : ''));
    await p.click('.obtn.o-duel3d');
    if (mode === 'error') {
      await p.waitForSelector('.duel:not(.hidden)', { timeout: 8000 });
      assert(!(await p.$('.duel3d')), '載入失敗後 3D 畫面沒有關掉');
    } else {
      await p.waitForSelector('.duel3d.ready iframe', { timeout: 8000 });
      if (mode === 'mobile') assert(await p.isHidden('.duel3d-skip'), '「交給電腦決定」擋在 3D 場上');
      await p.waitForSelector('.duel3d', { state: 'detached', timeout: 8000 });
      const q = asked[0];
      assert(q.get('a') === info.me && q.get('b') === info.foe && q.get('place') === info.city && +q.get('wa') === info.wa && q.get('theme') === 'sengoku' && /^[0-9a-f]{6}$/i.test(q.get('ca')), '3D 參數不對：' + q);
      assert((q.get('touch') === '1') === (mode === 'mobile'), '觸控參數不對：' + q);
      const f = await p.waitForFunction(() => __live.frames.find((x) => x.kind === 'duel'), null, { timeout: 5000 }).then((x) => x.jsonValue());
      assert(f.manual && f.winner === 'd', '3D 打輸沒有算進戰局：' + JSON.stringify(f));
      assert(!(await p.$('.duel:not(.hidden)')), '親自出戰後不該再播平面單挑');
      if (mode === 'mobile') {
        const n = asked.length;
        await p.reload(); await p.waitForSelector('.title-menu li'); await newGame(p, '織田'); await battle();
        await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
        await p.click('.o-duel-auto');
        await p.waitForSelector('.duel:not(.hidden)', { timeout: 8000 });
        assert(asked.length === n, '手機交給電腦時不該載入 3D');
      }
    }
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

test('結束本月：月份前進、自動存檔、武將行動次數重置', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '武田');
  const s0 = await ui.state(p);
  await ui.endMonth(p);
  const s1 = await ui.state(p);
  assert(s1.month === s0.month + 1 || (s0.month === 12 && s1.month === 1), `月份沒有前進：${s0.month} → ${s1.month}`);
  assert(await p.evaluate(() => !!localStorage.getItem('sengoku.auto.v1')), '沒有自動存檔');
  assert(Object.values(s1.generals).every((g) => !g.acted), '新的月份武將行動沒有重置');
  await shot(p, '07-結束本月');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('存檔與讀檔：存到存檔 1，回到標題後讀回同一個進度', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '毛利');
  await ui.endMonth(p);
  const s0 = await ui.state(p);
  await p.click('#status .tb:has-text("存檔")');
  await p.click('#layer li:has-text("存檔 1")');
  await p.waitForTimeout(300);
  await p.evaluate(() => location.reload());
  await p.waitForSelector('.title-menu li');
  await p.click('.title-menu li:has-text("讀取存檔")');
  await p.click('#layer li:has-text("存檔 1")');
  await p.waitForTimeout(500);
  const s1 = await ui.state(p);
  assert(s1 && s1.player === s0.player && s1.year === s0.year && s1.month === s0.month, '讀回的進度不同');
  assert(JSON.stringify(s1.cities) === JSON.stringify(s0.cities), '讀回的城市資料不同');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('桶狹間：玩家扮演織田，五月出現抉擇，選「冒雨突擊」後今川義元戰死；地圖點得到九州與奧州的城', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await ui.setup(p, '織田', '歷史劇本');
  const settle = async (pick) => {
    for (let i = 0; i < 200; i++) {
      const c = await p.$('#layer li:has-text("冒雨突擊桶狹間")');
      if (c && pick) { await shot(p, '09-桶狹間抉擇'); await c.click(); pick = false; continue; }
      if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene')) && !pick) return;
      await p.keyboard.press('Enter');
      await p.waitForTimeout(120);
    }
    throw new Error('桶狹間的抉擇沒有出現或演不完');
  };
  await settle(false);
  await p.click('#status .endturn');
  await settle(true);
  assert((await ui.state(p)).generals['今川義元'].status === 'dead', '選了突擊，今川義元卻沒有戰死');
  const hit = await p.evaluate(() => {
    const cv = document.getElementById('map'), S = TK.UI.state(), r = cv.getBoundingClientRect(), s = Math.min(cv.width / 1000, cv.height / 720);
    const at = (n) => { const c = S.cities[n]; return TK.MapView.cityAt(S, cv, r.left + ((cv.width - 1000 * s) / 2 + c.x * s) * r.width / cv.width, r.top + ((cv.height - 720 * s) / 2 + c.y * s) * r.height / cv.height); };
    return Object.keys(S.cities).filter((n) => at(n) !== n);
  });
  assert(!hit.length, '點不到的城：' + hit);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('歷史劇本：開局事件以場景演出，可以一路按完並開始下指令', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await ui.setup(p, '武田', '歷史劇本');
  let sawScene = false;
  for (let i = 0; i < 200; i++) {
    if (await p.$('.scene')) { if (!sawScene) await shot(p, '08-歷史事件'); sawScene = true; }
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
    await p.keyboard.press('Enter');
    await p.waitForTimeout(120);
  }
  assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '事件演完後無法下指令');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
  return sawScene;
});

test('手機版：事件可以點「略過」，地圖開局已放大、可拖動與縮放，近畿的城點得到', async (b, base) => {
  const { ctx, p } = await open(b, base, true);
  await ui.setup(p, '織田', '歷史劇本');
  await p.waitForSelector('.scene .sc-btn');
  const box = await (await p.$('.scene .sc-btn')).boundingBox();
  assert(box.height >= 38 && box.x >= 0 && box.x + box.width <= 390, '略過按鈕太小或超出畫面');
  for (let i = 0; i < 12 && await p.$('.scene'); i++) { const btn = await p.$('.scene .sc-btn'); if (btn) await btn.tap().catch(() => {}); await p.waitForTimeout(300); }
  assert(!(await p.$('.scene')), '點略過後事件沒有結束');
  await p.waitForSelector('#cmd-win li:has-text("開墾"):not(.off)');
  const cam = () => p.evaluate(() => ({ ...TK.MapView.cam }));
  const c0 = await cam();
  assert(c0.z > 2, '手機開局沒有放大');
  const m = await (await p.$('#map')).boundingBox();
  // 觸控拖動
  const cdp = await ctx.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const cx = m.x + m.width / 2, cy = m.y + m.height / 2;
  await touch('touchStart', [[cx, cy]]); for (let i = 1; i <= 5; i++) await touch('touchMove', [[cx + i * 12, cy]]); await touch('touchEnd', []);
  await p.waitForTimeout(200);
  const c1 = await cam();
  assert(c1.x < c0.x - 20, `拖動沒有移動地圖 ${c0.x} → ${c1.x}`);
  // 雙指放大
  await touch('touchStart', [[cx - 30, cy], [cx + 30, cy]]); for (let i = 1; i <= 5; i++) await touch('touchMove', [[cx - 30 - i * 6, cy], [cx + 30 + i * 6, cy]]); await touch('touchEnd', []);
  await p.waitForTimeout(200);
  assert((await cam()).z > c1.z * 1.3, '雙指放大沒有作用');
  await p.tap('.map-zoom button >> nth=2');
  assert((await cam()).z === 1, '「全」沒有回到全圖');
  await p.evaluate(() => { const c = TK.UI.state().cities['觀音寺']; TK.MapView.look(c.x, c.y, 3); });
  await p.waitForTimeout(600);
  await p.tap('#map', { position: { x: m.width / 2, y: m.height / 2 } });
  assert((await p.textContent('.city-head .name')).includes('觀音寺'), '放大後點不到觀音寺');
  await shot(p, '11-手機地圖');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('桌機：滾輪放大地圖、交易、犒賞、委任、挖角、送禮都走得完', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '織田');
  await p.mouse.move(400, 350); await p.mouse.wheel(0, -200); await p.waitForTimeout(100);
  assert(await p.evaluate(() => TK.MapView.cam.z) > 1.2, '滾輪沒有放大');
  await p.click('.map-zoom button >> nth=2');
  await p.evaluate(() => { const c = TK.UI.state().cities['清洲']; c.gold = 6000; c.food = 9000; });
  const food = (await ui.state(p)).cities['清洲'].food;
  await ui.cmd(p, '交易'); await ui.pickFirstRow(p); await p.click('#layer li:has-text("買糧")'); await shot(p, '12-交易'); await p.click('#layer .win:last-child .btn:has-text("決定")');
  assert((await ui.state(p)).cities['清洲'].food > food, '沒有買到糧');
  await ui.cmd(p, '賞賜', '犒賞三軍');
  assert((await ui.state(p)).cities['清洲'].feasted, '沒有犒賞');
  await ui.cmd(p, '任命', '委任城代', '委任清洲');
  assert((await ui.state(p)).cities['清洲'].delegate, '沒有委任');
  assert((await p.textContent('.city-head .gov')).includes('委任中'), '城市資訊沒有顯示委任中');
  await ui.cmd(p, '挖角'); await ui.pickFirstRow(p); await p.waitForTimeout(150); await shot(p, '12-挖角');
  assert((await p.textContent('#layer .win:last-child .info')).includes('成功率'), '沒有顯示成功率');
  const gold = (await ui.state(p)).cities['清洲'].gold;
  await p.click('#layer .win:last-child table tr:has(td) >> nth=0');
  assert((await ui.state(p)).cities['清洲'].gold < gold, '挖角沒有花錢');
  await ui.cmd(p, '外交'); await p.click('#layer tr:has-text("淺井")'); await p.click('#layer li:has-text("送禮")'); await ui.pickLast(p); await shot(p, '12-送禮');
  await p.click('#layer .win:last-child button.primary');
  assert(await p.evaluate(() => TK.Diplomacy.rel(TK.UI.state(), 'oda', 'azai').rel) > 0, '友好度沒有上升');
  await ui.endMonth(p);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('出征情報：有軍師時顯示勝算與建議兵力，勝算低會先警告；同盟的城選不了', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    await newGame(p, '織田');
    await p.evaluate(() => { const S = TK.UI.state(); TK.Engine.exec(S, 'oda', { type: 'appoint', city: '清洲', role: 'strategist', target: '羽柴秀吉' }); S.factions.oda.strategist = '羽柴秀吉'; Object.assign(TK.Diplomacy.rel(S, 'oda', 'tokugawa'), { state: 'alliance', months: 0 }); });
    await ui.cmd(p, '出征');
    assert(await p.$('#layer tr.off:has-text("岡崎")'), '同盟的岡崎沒有標成不能選');
    await p.click('#layer tr:has-text("稻葉山")');
    await p.waitForTimeout(150);
    if (mobile) {
      const cut = await p.$$eval('.war-pick tr:first-child th', (a) => a.filter((x) => x.offsetParent && x.getBoundingClientRect().right > innerWidth - 4).length);
      assert(!cut, `選武將的表格有 ${cut} 欄被切掉`);
      await shot(p, '13-手機選將');
    }
    await p.click('#layer .win:last-child button.primary');
    const info = await p.textContent('#layer .win:last-child .info');
    assert(/勝算|勝券/.test(info) && /建議出兵|難有八成/.test(info) && /戰後留守/.test(info), '缺出征情報：' + info);
    await shot(p, `13-出征情報${mobile ? '-手機' : ''}`);
    await p.click('#layer .win:last-child button.primary');
    assert(await p.$('#layer .win:has-text("仍要出陣嗎")'), '沒有出陣前的警告');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

for (const [nth, year, faction, city] of [[1, 1570, '織田', '岐阜'], [2, 1582, '羽柴', '安土'], [3, 1600, '德川', '佐和山']]) {
  test(`手機版 ${year} 劇本：開局事件演得完，城名是當年的名字，頭像都有，畫面不超出寬度`, async (b, base) => {
    const { ctx, p } = await open(b, base, true);
    await p.click('.title-menu li:has-text("新遊戲")');
    await p.waitForTimeout(300); await shot(p, `10-${year}-劇本`);
    await p.reload(); await p.waitForSelector('.title-menu li');
    await ui.setup(p, faction, '歷史劇本', nth);
    let seen = 0;
    for (let i = 0; i < 260; i++) {
      if (await p.$('.scene')) { if (!seen++) { await p.waitForTimeout(600); await shot(p, `10-${year}-開場`); } }
      else if (await p.$('#cmd-win li:has-text("開墾"):not(.off)')) break;
      await p.keyboard.press('Enter');
      await p.waitForTimeout(110);
    }
    assert(seen, '沒有開場事件');
    assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '事件演完後無法下指令');
    await p.waitForTimeout(500); await shot(p, `10-${year}-主畫面`);
    const s = await ui.state(p);
    assert(s.year === year && Object.values(s.cities).some((c) => c.name === city), `找不到 ${city}`);
    const miss = await p.evaluate(() => Object.keys(TK.UI.state().generals).filter((n) => !TK.PORTRAIT_FILES[n + '_head']));
    assert(!miss.length, '沒有頭像：' + miss);
    const over = await p.evaluate(() => [...document.querySelectorAll('.win, #cmd-win, #cmd-win *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 2).length);
    assert(!over, `有 ${over} 個元素超出寬度`);
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  });
}

(async () => {
  const srv = await serve();
  const base = `http://localhost:${srv.address().port}`;
  if (!fs.existsSync(path.join(repo, PAGE.replace(/^\//, ''), PAGE.endsWith('/') ? 'index.html' : ''))) {
    console.error(`找不到 ${PAGE}，請先執行 node sengoku/build.js`);
    process.exit(1);
  }
  const browser = await chromium.launch();
  let failed = 0;
  for (const t of tests) {
    const t0 = Date.now();
    try { await t.fn(browser, base); console.log(`ok  - ${t.name}（${((Date.now() - t0) / 1000).toFixed(1)}s）`); }
    catch (e) { failed++; console.log(`FAIL- ${t.name}\n      ${e.message.split('\n').join('\n      ')}`); }
  }
  await browser.close();
  srv.close();
  console.log(`\n${tests.length - failed}/${tests.length} E2E tests passed（截圖：sengoku/test/e2e-shots/）`);
  process.exit(failed ? 1 : 0);
})();
