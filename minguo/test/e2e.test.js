// 畫面（E2E）測試：用 Playwright 的 Chromium 實際打開打包好的網頁，模擬玩家操作。
// 執行：node sangoku/test/e2e.test.js [網址路徑，預設 /docs/preview/]
// 需要先 node sangoku/build.js。截圖存在 minguo/test/e2e-shots/（不進版控），方便人工看畫面。
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const repo = path.join(__dirname, '..', '..');
const PAGE = process.argv[2] || '/docs/minguo/preview/';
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
async function newGame(p, faction) {
  await ui.setup(p, faction, '自由模式');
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
  async setup(p, faction, mode) {
    await p.click('.title-menu li:has-text("新遊戲")');
    await p.click('.scard:has-text("府院之爭")');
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
const test = (name, fn) => tests.push({ name, fn });

test('開新局：標題畫面不下載頭像，開局後可以下指令，沒有 JS 錯誤', async (b, base) => {
  const { ctx, p } = await open(b, base);
  assert(p.portraitRequests.length === 0, `標題畫面就下載了 ${p.portraitRequests.length} 張頭像`);
  await newGame(p, '直系');
  await shot(p, '01-開局');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('人物詳細畫面：段祺瑞的能力值與頭像可以開啟', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '皖系');
  await openGeneral(p, '段祺瑞');
  const text = await p.evaluate(() => document.querySelector('.detail').closest('.win').textContent);
  assert(text && text.includes('統率') && text.includes('北洋之虎'), '詳細畫面內容不對：' + text);
  await shot(p, '02-人物');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('手動戰鬥：出征上海，下令突擊，交給部將打完，出現勝敗印章', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '直系');
  // 1917 年直皖停戰中，先改成交戰才能出兵
  await p.evaluate(() => { const s = TK.UI.state(); TK.Diplomacy.setState(s, 'zhi', 'duan', 'war'); });
  await ui.cmd(p, '出征');
  await p.click('#layer tr:has-text("上海")');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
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
  await newGame(p, '直系');
  const over = () => p.evaluate(() => {
    const w = innerWidth;
    return [...document.querySelectorAll('.win, #cmd-win, #layer > *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > w + 2).map((e) => e.className || e.id);
  });
  let o = await over();
  assert(!o.length, '主畫面超出寬度：' + o.join(', '));
  await openGeneral(p, '馮國璋');
  await shot(p, '06-手機列傳');
  o = await p.evaluate(() => [...document.querySelectorAll('.detail *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 2).length);
  assert(!o, `武將畫面有 ${o} 個元素超出寬度`);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('自訂劇本：安裝範例後出現在劇本清單，可以開局', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await p.click('.title-menu li:has-text("自訂劇本")');
  await p.click('#layer li:has-text("安裝範例")');
  await p.waitForSelector('.win.pop:has-text("安裝完成")');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await p.click('.title-menu li:has-text("新遊戲")');
  await p.click('.scard:has-text("假如蔡鍔沒有病逝")');
  await p.click('.fcard:has-text("滇系")');
  await p.click('.seg button:has-text("歷史劇本")');
  await p.click('.seg button:has-text("中等")');
  await p.click('.setup-win .start');
  for (let i = 0; i < 60; i++) {
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
  }
  assert(await p.evaluate(() => TK.UI.state().generals['蔡鍔'].faction === 'dian'), '蔡鍔不在滇系');
  await shot(p, '09-自訂劇本');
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
  await newGame(p, '直系');
  assert((await st()).music === 'domestic', '進入遊戲後沒有換成內政音樂：' + (await st()).music);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('內政：開墾後農業上升、金減少、該武將本月已行動', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '直系');
  const s0 = await ui.state(p);
  await ui.cmd(p, '開墾');
  await ui.pickFirstRow(p);
  await p.waitForTimeout(400);
  const s1 = await ui.state(p);
  // 直系有好幾座城，找出被開墾的那一城
  const cityId = Object.keys(s1.cities).find((id) => s1.cities[id].farm > s0.cities[id].farm);
  assert(cityId, '沒有任何城的農業上升');
  assert(s1.cities[cityId].gold < s0.cities[cityId].gold, '金沒有減少');
  assert(Object.values(s1.generals).some((g) => g.acted), '沒有武將標記為已行動');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('外交提議：不用先點下方訊息，接受／拒絕視窗會直接出現，選完可以繼續下指令', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '直系');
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

test('被俘的君主：只能斬首或釋放（Esc 關不掉），斬首後對方換君主', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '直系');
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
  await newGame(p, '皖系');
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

test('結束本月：月份前進、自動存檔、武將行動次數重置', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '皖系');
  const s0 = await ui.state(p);
  await ui.endMonth(p);
  const s1 = await ui.state(p);
  assert(s1.month === s0.month + 1 || (s0.month === 12 && s1.month === 1), `月份沒有前進：${s0.month} → ${s1.month}`);
  assert(await p.evaluate(() => !!localStorage.getItem('minguo.auto.v1')), '沒有自動存檔');
  assert(Object.values(s1.generals).every((g) => !g.acted), '新的月份武將行動沒有重置');
  await shot(p, '07-結束本月');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('存檔與讀檔：存到存檔 1，回到標題後讀回同一個進度', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '奉系');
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

test('歷史劇本：開局事件以場景演出，可以一路按完並開始下指令', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await ui.setup(p, '皖系', '歷史劇本');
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

// ---------- 清末劇本 ----------
async function openQing(p, title, faction) {
  await p.click('.title-menu li:has-text("新遊戲")');
  await p.click(`.scard:has(.sc-name:text-is("${title}"))`);
  await p.click(`.fcard:has(.fc-name:has-text("${faction}"))`);
  await p.click('.setup-win .start');
  for (let i = 0; i < 80; i++) {
    if (await p.$('#cmd-win li:has-text("訓練"):not(.off)') && !(await p.$('.scene')) && !(await p.$('.choice'))) return;
    await p.keyboard.press(i % 3 === 2 ? 'Escape' : 'Enter');
    await p.waitForTimeout(150);
  }
  throw new Error('開局後一直無法下指令');
}

test('清末：八國聯軍選義大利，借道盟軍進攻天津，艦隊沒有徵兵與內政', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await openQing(p, '八國聯軍', '義大利');
  const labels = await p.$$eval('#cmd-win li', (a) => a.map((x) => x.textContent));
  assert(!labels.some((t) => /徵兵|開墾/.test(t)), '艦隊不該有內政指令：' + labels);
  await p.click('#cmd-win li:has-text("目標")');
  assert((await p.textContent('.goal-win')).includes('大沽'), '目標視窗沒有關鍵城');
  await shot(p, '20-清末目標');
  await p.click('.goal-win .act.primary');
  await p.evaluate(() => {
    const s = TK.UI.state();
    TK.Diplomacy.setState(s, 'it', 'qing', 'war');
    s.cities['大沽'].owner = 'jp';
    Object.values(s.generals).filter((g) => g.city === '大沽').forEach((g) => { g.city = '北京'; });
    s.cities['天津'].troops = 800; s.cities['天津'].mix = null;
    s.cities['義國艦隊'].troops = 20000; s.cities['義國艦隊'].mix = null;
  });
  await ui.cmd(p, '出征');
  const rows = await p.textContent('#layer table');
  assert(rows.includes('天津') && !rows.includes('大沽'), '可進攻的城不對：' + rows);
  assert(/騎/.test(rows) && !/坦|空/.test(rows), '兵種欄應該是步騎砲水');
  await p.click('#layer tr:has-text("天津")');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
  await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
  await shot(p, '21-清末戰鬥');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('清末：拿下北京後顯示評等與尾聲，可以接續辛亥革命', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await openQing(p, '八國聯軍', '日本');
  await p.evaluate(() => {
    const s = TK.UI.state();
    for (const c of ['大沽', '天津', '北京']) { s.cities[c].owner = 'jp'; s.cities[c].troops = 30000; s.cities[c].mix = null; }
    for (const g of Object.values(s.generals)) if (['大沽', '天津', '北京'].includes(g.city) && g.faction === 'qing') g.city = '保定';
  });
  await p.click('#status .endturn');
  for (let i = 0; i < 120 && !(await p.$('.win:has-text("戰局終了")')); i++) { await p.keyboard.press(i % 3 === 2 ? 'Escape' : 'Enter'); await p.waitForTimeout(120); }
  const text = await p.textContent('.win:has-text("戰局終了")');
  assert(text.includes('甲等') && text.includes('辛丑'), '結局畫面不對：' + text);
  await shot(p, '22-清末結局');
  await p.click('.win:has-text("戰局終了") li:has-text("辛亥革命")');
  await p.waitForSelector('.fcard:has-text("湖北軍政府")');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('清末：太平天國開局有騎兵與水師，地圖有安慶與亳州；手機版也能開', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    await openQing(p, '太平天國', '太平天國');
    const mix = await p.textContent('.mixrow');
    assert(/騎/.test(mix) && /水/.test(mix) && !/空/.test(mix), '兵種列不對：' + mix);
    assert(await p.evaluate(() => !!TK.UI.state().cities['安慶'] && !!TK.UI.state().cities['亳州']), '缺少安慶或亳州');
    await shot(p, mobile ? '23-太平天國-手機' : '23-太平天國');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

(async () => {
  const srv = await serve();
  const base = `http://localhost:${srv.address().port}`;
  if (!fs.existsSync(path.join(repo, PAGE.replace(/^\//, ''), PAGE.endsWith('/') ? 'index.html' : ''))) {
    console.error(`找不到 ${PAGE}，請先執行 node sangoku/build.js`);
    process.exit(1);
  }
  const browser = await chromium.launch();
  let failed = 0;
  // SHARD=1/3 分組同時跑；ONLY=名稱片段（逗號分隔）只跑部分
  const [part, parts] = (process.env.SHARD || '1/1').split('/').map(Number);
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const picked = tests.filter((t) => !only.length || only.some((x) => t.name.includes(x))).filter((_, i) => i % parts === part - 1);
  for (const t of picked) {
    const t0 = Date.now();
    try { await t.fn(browser, base); console.log(`ok  - ${t.name}（${((Date.now() - t0) / 1000).toFixed(1)}s）`); }
    catch (e) { failed++; console.log(`FAIL- ${t.name}\n      ${e.message.split('\n').join('\n      ')}`); }
  }
  await browser.close();
  srv.close();
  console.log(`\n${picked.length - failed}/${picked.length} E2E tests passed（截圖：minguo/test/e2e-shots/）`);
  process.exit(failed ? 1 : 0);
})();
