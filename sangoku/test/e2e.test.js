// 畫面（E2E）測試：用 Playwright 的 Chromium 實際打開打包好的網頁，模擬玩家操作。
// 執行：node sangoku/test/e2e.test.js [網址路徑，預設 /docs/preview/]
// 需要先 node sangoku/build.js。截圖存在 sangoku/test/e2e-shots/（不進版控），方便人工看畫面。
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const repo = path.join(__dirname, '..', '..');
const PAGE = process.argv[2] || '/docs/preview/';
const SHOTS = path.join(__dirname, 'e2e-shots');
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- 靜態檔案伺服器（模擬 GitHub Pages） ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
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
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

// ---------- 操作輔助 ----------
async function open(browser, base, mobile, battle) {
  const ctx = await browser.newContext(mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  p.errors = [];
  p.portraitRequests = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('response', (r) => { if (r.url().includes('/portraits/')) p.portraitRequests.push(r.status()); });
  p.audioRequests = [];
  p.on('response', (r) => { if (r.url().includes('/audio/')) p.audioRequests.push(r.url().replace(/^.*\/audio\//, '').replace(/\?.*$/, '')); });
  // 計算接到喇叭（AudioDestinationNode）的聲音節點數，用來確認真的有發聲
  await p.addInitScript(() => {
    window.__sounds = 0;
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode) window.__sounds++; return orig.call(this, d, ...r); };
  });
  // 出征打法：舊的測試都用「逐段下令」；走動戰場的測試傳 'field'
  await p.addInitScript((m) => { if (!localStorage.getItem('qunxiong.battleMode')) localStorage.setItem('qunxiong.battleMode', m); }, battle || 'orders');
  await p.goto(base + PAGE);
  await p.waitForSelector('.title-menu li');
  return { ctx, p };
}
// 新遊戲：第一個劇本（190）、指定勢力、自由模式、中等難度，按到可以下指令為止
// 連按 Enter 看完劇情，直到條件成立；以時間為上限（GitHub 的機器較慢，按固定次數可能還沒演完）
async function pressUntil(p, done, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end && !(await done())) { await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
}

// 按 Enter 直到出現抉擇視窗。檢查與按鍵在頁面裡一次做完：分開做的話，機器一卡，多出來的 Enter 會把抉擇選走
async function pressToChoice(p, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end && !(await p.evaluate(() => { if (document.querySelector('.win.choice')) return true; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return false; }))) await p.waitForTimeout(150);
}

async function newGame(p, faction, scenario) {
  await ui.setup(p, faction, '自由模式', scenario);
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
  async setup(p, faction, mode, scenario) {
    await p.click('.title-menu li:has-text("新遊戲")');
    await p.click(`.scard:has-text("${scenario || '群雄割據'}")`);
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
    // 很少發生、不好重現：把卡住當下的畫面內容一起印出來
    const at = await p.evaluate(() => ['layer', 'msg-win', 'cmd-win'].map((id) => `${id}：${(document.getElementById(id).innerText || '').replace(/\s+/g, ' ').slice(0, 160)}`).join('｜'));
    await shot(p, '99-結束本月卡住');
    throw new Error(`結束本月後一直回不到可下指令的狀態（${at}）`);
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
const [shard, shards] = (process.env.SHARD || '1/1').split('/').map(Number); // SHARD=2/4：分四組同時跑時的第二組
let seen = 0;
const test = (name, fn) => {
  if (only.length && !only.some((x) => name.includes(x))) return;
  if (seen++ % shards === shard - 1) tests.push({ name, fn });
};

test('開新局：標題畫面不下載頭像，開局後可以下指令，沒有 JS 錯誤', async (b, base) => {
  const { ctx, p } = await open(b, base);
  assert(p.portraitRequests.length === 0, `標題畫面就下載了 ${p.portraitRequests.length} 張頭像`);
  await newGame(p, '劉備軍');
  await shot(p, '01-開局');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('大地圖：桌機與手機都能點選城樓和名牌，切換配樂後重開仍記住選擇', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    await newGame(p, '劉備軍');
    assert(await p.evaluate(() => document.body.classList.contains('mobile')) === mobile, '版面不符');
    if (mobile) await shot(p, '01m-大地圖');
    const misses = await p.evaluate(() => {
      const map = document.querySelector('#map'), state = TK.UI.state();
      return Object.values(state.cities).filter(c => [0, 35].some(dy => {
        const pos = TK.MapView.toScreen(map, c.x, c.y + dy);
        return TK.MapView.cityAt(state, map, ...pos) !== c.id;
      })).map(c => c.id);
    });
    assert(!misses.length, '城樓或名牌無法點選：' + misses.join('、'));
    for (const name of ['北海', '平原']) {
      const point = await p.evaluate(n => {
        const c = TK.UI.state().cities[n];
        return TK.MapView.toScreen(document.querySelector('#map'), c.x, c.y + 30);
      }, name);
      if (mobile) await p.touchscreen.tap(...point);
      else await p.mouse.click(...point);
      assert(await p.textContent('#city-win .city-head .name') === name, '選城失敗：' + name);
    }
    await ui.cmd(p, '系統');
    await p.click('#layer li:has-text("地圖配樂：江山入畫")', { timeout: 3000 });
    await p.waitForSelector('#layer li:has-text("地圖配樂：原版")', { timeout: 3000 });
    await p.reload();
    assert(await p.evaluate(() => TK.Music.mapTheme()) === '原版', '未記住配樂');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

test('城市風貌（#75）：選城後面板有背景圖與特色，點一下看大圖，Esc 或點一下關閉；圖載不到也能操作', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    await newGame(p, '劉備軍');
    for (const name of ['平原', '成都', '虎牢關']) {
      await p.evaluate((n) => TK.UI.selectCity(n), name);
      const r = await p.evaluate(async () => {
        const head = document.querySelector('#city-win .city-head'), img = new Image();
        img.src = head.style.getPropertyValue('--cv-img').replace(/^url\("|"\)$/g, '');
        await img.decode();
        const hb = head.getBoundingClientRect(), wb = document.querySelector('#city-win').getBoundingClientRect();
        return { w: img.naturalWidth, text: head.textContent, inside: hb.left >= wb.left && hb.right <= wb.right + 1, tall: hb.height };
      });
      assert(r.w > 600 && r.inside && r.tall > 80, `${name} 的背景圖不對：${JSON.stringify(r)}`);
      assert(r.text.includes(await p.evaluate((n) => TK.CITY_TRAITS[n][0], name)), `${name} 沒有特色文字`);
    }
    if (!mobile) {
      await p.evaluate(() => TK.UI.selectCity('平原'));
      const cut = await p.evaluate(() => { const b = document.querySelector('#city-win .city-body'); return b.scrollHeight - b.clientHeight; });
      assert(cut <= 1, `桌機的武將名字被切掉 ${cut}px`);
    }
    await shot(p, mobile ? '75m-城市風貌' : '75-城市風貌');
    await p.click('#city-win .city-head');
    await p.waitForSelector('.cv-big');
    await p.waitForTimeout(300);
    await shot(p, mobile ? '75m-城市大圖' : '75-城市大圖');
    const month = await p.evaluate(() => TK.UI.state().month);
    await p.keyboard.press('Escape');
    assert(await p.locator('.cv-big').count() === 0, 'Esc 關不掉大圖');
    await p.click('#city-win .city-head');
    await p.click('.cv-big button');
    assert(await p.locator('.cv-big').count() === 0, '按「返回」關不掉大圖');
    assert(await p.evaluate(() => TK.UI.state().month) === month, '關大圖不該動到遊戲');
    // 圖載不到：面板照常
    await p.evaluate(() => { TK.SCENE_FILES = {}; TK.UI.selectCity('平原'); });
    assert((await p.textContent('#city-win .city-head .name')) === '平原', '沒有圖時面板壞了');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

test('城市管理：切換畫面、搜尋未行動武將、勾選多城委任及收回', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    try {
      await newGame(p, '曹操軍', '宛城之戰');
      await p.click('.road-toggle');
      assert(await p.textContent('.road-toggle') === '顯示道路', '道路未隱藏');
      if (mobile) {
        await p.click('button[data-view=map]');
        assert(!await p.isVisible('#cmd-win'), '地圖模式仍顯示指令');
        await p.click('button[data-view=cmd]');
        assert(!await p.isVisible('#map-win'), '指令模式仍顯示地圖');
      }
      await p.click('.city-tabs button:has-text("武將")');
      assert(await p.isVisible('.gcard'), '沒有切換到武將卡片');
      await ui.cmd(p, '情報', '我方武將');
      await p.fill('.roster-tools input', '不存在');
      assert(await p.isVisible('.empty-list'), '無結果時缺少提示');
      await p.fill('.roster-tools input', '許昌');
      await p.selectOption('.roster-tools select', { label: '未行動' });
      await p.click('.roster th:nth-child(3)');
      const rows = await p.$$eval('.roster tr:has(td)', trs => trs.map(tr => [...tr.cells].map(td => td.textContent)));
      assert(rows.length > 1 && rows.every((r, i) => r[7] === '許昌' && r[11] === '未行動' && (!i || +r[2] <= +rows[i-1][2])), '武將篩選或排序錯誤');
      await p.fill('.roster-tools input', '曹操');
      await p.keyboard.press('Enter');
      await p.waitForSelector('.detail');
      for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
      for (const label of ['批次委任', '批次收回']) {
        await p.click('.delegate-link');
        await p.click(`.win.pop li:has-text("${label}")`);
        await p.click('.win.pop:last-child tr:nth-child(2)');
        await p.click('.win.pop:last-child tr:nth-child(3)');
        await p.click('.win-foot .act.primary');
        const n = await p.evaluate(() => Object.values(TK.UI.state().cities).filter(c => c.delegate).length);
        assert(n === (label === '批次委任' ? 2 : 0), label + '城數錯誤');
      }
      assert(!p.errors.length, p.errors.join('\n'));
    } finally { await ctx.close(); }
  }
});

test('太史慈列傳：宛城之戰能從孫策軍的武將情報看到生平與演義', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '孫策軍', '宛城之戰');
  await openGeneral(p, '太史慈');
  const bio = await p.textContent('.detail .bio', { timeout: 3000 });
  assert(['字子義', '東萊郡黃縣', '都昌', '演義'].every(t => bio.includes(t)), '太史慈列傳不完整');
  await p.waitForFunction(() => document.querySelector('.detail img.face')?.naturalWidth > 0, null, { timeout: 3000 });
  assert(await p.$eval('.detail .bio', el => el.getBoundingClientRect().bottom <= innerHeight), '列傳超出視窗');
  await shot(p, '02b-太史慈列傳');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('武將畫冊：桌機與手機能比對肖像、切換版本，重開後沿用選擇', async (b, base) => {
  const names = Object.keys(require('../art/fenghuo.json'));
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    try {
      const album = p.locator('.title-menu li:has-text("畫冊")');
      await album.click();
      const tabs = p.locator('.book-list button');
      assert(await tabs.count() === names.length, '畫冊名單不完整');
      for (const name of ['周瑜', ...names.filter(n => n !== '周瑜')]) {
        await tabs.filter({ hasText: name }).click();
        const valid = await p.locator('.book').evaluate(async (el, who) => {
          const imgs = [...el.querySelectorAll('.book-choice img')];
          await Promise.all(imgs.map(i => i.decode()));
          const box = el.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1 &&
            el.querySelector('strong').textContent === who && imgs.length === 4 &&
            imgs[2].naturalWidth === 480 && imgs[2].naturalHeight === 600 &&
            imgs[3].naturalWidth === 256 && imgs[3].naturalHeight === 256 &&
            imgs[2].src !== imgs[0].src && imgs[3].src !== imgs[1].src;
        }, name);
        assert(valid, name + ' 的畫冊排版或圖檔有誤');
        if (name === '周瑜') await shot(p, mobile ? 'book-mobile' : 'book');
      }
      await p.keyboard.press('Escape');
      assert(await p.locator('.book').count() === 0, '無法退出畫冊');
      for (const style of ['原版', '烽火版']) {
        await album.click();
        await p.locator('.book-choice').filter({ hasText: style }).click();
        await p.reload();
        assert((await album.innerText()).includes(style), '未記住' + style);
        await p.click('.title-menu li:has-text("新遊戲")');
        await p.click('.scard:has-text("群雄割據")');
        const src = await p.locator('.fcard:has-text("劉備軍") img.fc-face').evaluate(async img => {
          await img.decode();
          return decodeURIComponent(img.getAttribute('src')).split('?')[0];
        });
        assert(src.endsWith(style === '原版' ? '/劉備_head.jpg' : '/烽火_劉備_head.webp'), '選將圖未切換');
        await p.reload();
      }
      assert(!p.errors.length, p.errors.join('\n'));
    } finally { await ctx.close(); }
  }
});

test('武將列傳：關羽的詳細畫面有列傳與立繪', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  await openGeneral(p, '關羽');
  const text = await p.textContent('.detail .bio');
  assert(text && text.includes('雲長') && text.includes('演義'), '列傳內容不對：' + text);
  await p.waitForTimeout(500);
  const imgs = await imagesOk(p, '.detail img.face');
  assert(imgs.length && imgs.every((x) => x.ok), '立繪沒有載入');
  await shot(p, '02-列傳');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('徵兵：金不足的兵種變灰並說明 #54', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  await p.evaluate(() => { const S = TK.UI.state(); for (const c of Object.values(S.cities)) if (c.owner === S.player) c.gold = 0; TK.UI.render(); });
  await ui.cmd(p, '徵兵'); await ui.pickFirstRow(p);
  await p.waitForSelector('#layer li.off:has-text("槍兵"):has-text("金不足")', { timeout: 3000 });
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('寶物（#31）：關羽詳細畫面有青龍偃月刀；劉備可以把的盧賞給部下；寶物圖鑑列出每件寶物的下落', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  await openGeneral(p, '關羽');
  const items = await p.textContent('.detail .items');
  assert(items && items.includes('青龍偃月刀') && items.includes('單挑武力'), '關羽的寶物欄不對：' + items);
  await shot(p, '22-寶物欄');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  // 賞賜寶物：君主劉備持有的盧
  const lordCity = await p.evaluate(() => { const S = TK.UI.state(); const c = S.generals[S.factions[S.player].ruler].city; TK.UI.selectCity(c); return c; });
  await ui.cmd(p, '賞賜');
  await p.click('#layer li:has-text("賞賜的盧")');
  await p.waitForSelector('#layer table tr:has(td)');
  await shot(p, '23-賞賜寶物');
  const who = await p.$eval('#layer table tr:has(td) .gname', (e) => e.textContent.replace('★', '').trim());
  await ui.pickFirstRow(p);
  await p.waitForTimeout(400);
  const holder = await p.evaluate(() => TK.Treasures.holderOf(TK.UI.state(), '的盧').name);
  assert(holder === who, `的盧應該給了${who}，實際在${holder}`);
  assert(lordCity, '找不到君主所在城');
  // 寶物圖鑑
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("寶物圖鑑")');
  await p.waitForSelector('#layer table tr:has(td)');
  const rows = await p.$$eval('#layer table tr:has(td)', (a) => a.map((r) => r.textContent));
  assert(rows.length === await p.evaluate(() => TK.Treasures.LIST.length), '圖鑑列數不對');
  assert(rows.some((r) => r.includes('傳國玉璽') && r.includes('傳聞在洛陽')), '傳國玉璽的下落不對');
  await shot(p, '24-寶物圖鑑');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('獻寶：外交同盟時可以附上寶物，成功率提高；成功後寶物歸對方君主', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  // 找一個非交戰、非同盟的勢力，讓使者所在城有錢
  const target = await p.evaluate(() => {
    const S = TK.UI.state(), D = TK.Diplomacy;
    const f = Object.values(S.factions).find((x) => x.alive && x.id !== S.player && !['war', 'alliance'].includes(D.stateOf(S, S.player, x.id)));
    for (const c of Object.values(S.cities)) if (c.owner === S.player) c.gold = 9999;
    TK.TUNING.treasure.offerBonus = 1; // 測試用：獻寶必定成功
    return f.name;
  });
  await ui.cmd(p, '外交');
  await p.click(`#layer table tr:has-text("${target}")`);
  await p.click('#layer li:has-text("同盟")');
  // 選使者：最上層的視窗（底下還有勢力表）
  await p.waitForFunction(() => document.querySelectorAll('#layer .win table').length >= 2);
  await p.locator('#layer .win').last().locator('table tr:has(td)').first().click();
  await p.waitForSelector('#layer li:has-text("獻上的盧")');
  await shot(p, '25-獻寶');
  // 成功率上限 85%：先挑一個下一次擲骰很小的亂數種子，測試才不會偶爾失敗
  await p.evaluate(() => { const S = TK.UI.state(), t = { seed: 1 }; for (let i = 1; i < 999; i++) { t.seed = i; if (TK.Engine.rand(t) < 0.1) { S.seed = i; break; } } });
  await p.click('#layer li:has-text("獻上的盧")');
  await p.waitForTimeout(400);
  const r = await p.evaluate((t) => { const S = TK.UI.state(); const f = Object.values(S.factions).find((x) => x.name === t);
    return { holder: TK.Treasures.holderOf(S, '的盧').name, ruler: f.ruler, st: TK.Diplomacy.stateOf(S, S.player, f.id) }; }, target);
  assert(r.st === 'alliance' && r.holder === r.ruler, `獻寶結盟後的盧應歸${r.ruler}：${JSON.stringify(r)}`);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('通用頭像：袁術軍的袁術用通用君主、閻象用通用文官、紀靈用通用武將，頭像都載入成功', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '袁術軍');
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("我方武將")');
  await p.waitForTimeout(800);
  const imgs = await imagesOk(p, '#layer img.face');
  const src = (n) => decodeURIComponent((imgs.find((x) => x.alt === n) || {}).src || '');
  assert(imgs.length >= 3 && imgs.every((x) => x.ok), '有頭像沒有載入：' + imgs.filter((x) => !x.ok).map((x) => x.alt).join('、'));
  for (const [n, kind] of [['袁術', '通用君主'], ['閻象', '通用文官'], ['紀靈', '通用武將']]) assert(src(n).includes(kind), `${n}沒有用${kind}頭像：${src(n).slice(0, 60)}`);
  assert(p.portraitRequests.every((s) => s === 200 || s === 304), '頭像下載失敗');
  await shot(p, '03-通用頭像');
  await ctx.close();
});

test('手動戰鬥：出征北海，出現良機（火攻或伏兵）並發動、播放計略動畫，交給部將打完，出現勝敗印章', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  // 讓良機必定出現（只改這一頁的數值）
  await p.evaluate(() => { TK.TUNING.tactics.fireBase = 1; TK.TUNING.tactics.chanceMax = 1; });
  await ui.cmd(p, '出征');
  await p.click('#layer tr:has-text("北海")');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
  // 勝算偏低或戰後空虛時會再確認一次
  await p.waitForTimeout(300);
  if (await p.$('.win.pop li:has-text("是")')) await p.click('.win.pop li:has-text("是")');
  await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
  await shot(p, '04-戰鬥下令');
  assert(await p.$('.obtn.o-chance'), '沒有出現良機（火攻或伏兵）按鈕');
  await p.click('.obtn.o-chance');
  // 點戰場不會快轉（#20）：演出中點一下，結果印章不應馬上出現
  await p.click('.battlefield', { timeout: 2000 }).catch(() => {});
  await p.waitForTimeout(150);
  assert(!(await p.$('.stamp:not(.hidden)')), '點戰場就快轉到結果了');
  assert(await p.$('.win.battle .btn-ff'), '沒有快轉按鈕');
  // 計略動畫：火計／伏兵／識破的印與粒子
  await p.waitForSelector('.sfx .sfx-stamp', { state: 'attached', timeout: 8000 });
  await shot(p, '04b-計略動畫');
  await p.waitForSelector('.orders:not(.hidden), .stamp:not(.hidden)', { timeout: 20000 });
  if (await p.$('.orders:not(.hidden)')) await p.click('.oauto');
  await p.waitForSelector('.stamp:not(.hidden)', { timeout: 20000 });
  await shot(p, '05-戰鬥結果');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

// ---------- 走動戰場（#76） ----------
const fieldOf = (p, fn, arg) => p.evaluate(`(${fn})(TK.FieldView.open.current, TK.Field, ${JSON.stringify(arg === undefined ? null : arg)})`);
const cellAt = (p, x, y) => p.click(`.fcell[data-x="${x}"][data-y="${y}"]`);
async function fieldStart(p, to, names) {
  await p.evaluate(([t, n]) => { window.__fieldDone = false; TK.UI.testBattle('許昌', t, n, 15600).then(() => { window.__fieldDone = true; }); }, [to, names]);
  await p.waitForSelector('.fieldwin .fboard');
}
// 桌機滑鼠停在目標上再點就出手；手機要再按一次「攻擊」
const strike = async (p) => { await p.waitForTimeout(150); if (!(await p.evaluate(() => TK.FieldView.open.current.state().busy))) await p.click('.facts button.main'); };
const fieldIdle = (p) => p.waitForFunction(() => { const s = TK.FieldView.open.current.state(); return !s.busy || s.over || document.querySelector('.fask'); }, null, { timeout: 30000 });
test('走動戰場：出征進入格子戰場，桌機與手機都能點選、移動、退回、攻城、結束回合、快速結算，打完回到地圖', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile, 'field');
    await newGame(p, '劉備軍');
    await ui.cmd(p, '出征');
    await p.click('#layer tr:has-text("北海")');
    await p.click('.win-foot .act.primary');
    await p.click('.win-foot .act.primary >> nth=-1');
    await p.waitForTimeout(300);
    if (await p.$('.win.pop li:has-text("是")')) await p.click('.win.pop li:has-text("是")');
    await p.waitForSelector('.fieldwin .fboard', { timeout: 15000 });
    const fit = await p.evaluate(() => { const r = document.querySelector('.fboard').getBoundingClientRect(), a = document.querySelector('.facts').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && a.bottom <= innerHeight + 1 && r.top >= 0; });
    assert(fit, `${mobile ? '手機' : '桌機'}戰場超出畫面`);
    await shot(p, `70-走動戰場${mobile ? '-手機' : ''}`);
    // 全軍推進（#82）：只有碰不到敵軍的部隊往前走；先記下位置，驗完放回原位繼續測其他操作
    const was = await fieldOf(p, (c) => c.F.squads.map((z) => [z.x, z.y]));
    await fieldOf(p, (c, F) => { const z = F.alive(c.F, 'a')[0]; z.x = 5; z.y = 3; c.put(z); const r = F.alive(c.F, 'a')[1]; r.was = r.role; r.role = 'foot'; r.x = 0; r.y = 0; c.put(r); }); // 一隊在城門前（打得到，要留給玩家），一隊步兵在最後面（碰不到，要往前走）
    await p.click('.facts button:has-text("全軍推進")'); await fieldIdle(p);
    const went = await fieldOf(p, (c, F) => ({ turn: c.F.turn, phase: c.F.phase, front: F.alive(c.F, 'a')[0].acted, gone: F.alive(c.F, 'a').filter((z) => z.acted).length }));
    assert(went.phase === 'a' && !went.front && went.gone > 0, '全軍推進不對：' + JSON.stringify(went));
    await fieldOf(p, (c, F, at) => { c.F.squads.forEach((z, n) => { [z.x, z.y] = at[n]; z.acted = false; z.moved = 0; if (z.was) z.role = z.was; c.put(z); }); }, was);
    const q = await fieldOf(p, (c, F) => { const z = F.alive(c.F, 'a')[0]; const to = [...F.reach(c.F, z).values()].find((n) => !n.pass && (n.x !== z.x || n.y !== z.y) && !F.targets(c.F, z, n.x, n.y).length); return { id: z.id, x: z.x, y: z.y, to: { x: to.x, y: to.y } }; });
    await cellAt(p, q.x, q.y);
    assert(await p.$('.fcell.go'), '選了部隊卻沒有顯示可以走的格子');
    await cellAt(p, q.to.x, q.to.y); await fieldIdle(p);
    let now = await fieldOf(p, (c, F, id) => { const z = c.F.squads[id]; return [z.x, z.y]; }, q.id);
    assert(now[0] === q.to.x && now[1] === q.to.y, '部隊沒有走到點的格子');
    await p.click('.facts button:has-text("退回原位")');
    now = await fieldOf(p, (c, F, id) => { const z = c.F.squads[id]; return [z.x, z.y]; }, q.id);
    assert(now[0] === q.x && now[1] === q.y, '沒有退回原位');
    await p.click('.facts button:has-text("待命")');
    // 把一隊放到城門前攻城
    const g = await fieldOf(p, (c, F) => { const z = F.alive(c.F, 'a').find((o) => !o.acted); z.x = 5; z.y = 3; return { hp: F.cell(c.F, 6, 3).hp }; });
    await cellAt(p, 5, 3); await cellAt(p, 6, 3);
    assert(/攻打城門/.test(await p.textContent('.finfo')), '沒有顯示攻城預估');
    if (await p.$('.facts button:has-text("攻城")')) await p.click('.facts button:has-text("攻城")');
    await fieldIdle(p);
    assert((await fieldOf(p, (c, F) => F.cell(c.F, 6, 3).hp)) < g.hp, '城門耐久沒有下降');
    if (await p.$('.facts button:has-text("結束回合")')) await p.click('.facts button:has-text("結束回合")');
    if (await p.$('.facts button:has-text("快轉")')) await p.click('.facts button:has-text("快轉")').catch(() => {});
    for (let i = 0; i < 20; i++) { await fieldIdle(p); if (!(await p.$('.fask'))) break; await p.click('.fask button >> nth=1'); await p.waitForTimeout(200); }
    if (!(await p.$('.fgo'))) { assert((await fieldOf(p, (c) => c.F.turn)) === 2, '敵軍走完沒有換到第 2 回合'); await p.click('.facts button:has-text("快速結算")'); }
    await p.waitForSelector('.fstamp');
    await shot(p, `71-走動戰場結果${mobile ? '-手機' : ''}`);
    await p.click('.fgo');
    await p.waitForFunction(() => !document.querySelector('.fieldwin'));
    for (let i = 0; i < 30 && !(await p.$('#cmd-win li:has-text("開墾"):not(.off)')); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
    assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '打完不能繼續下指令');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});
test('走動戰場：小兵群隨兵力減少、武將會喊話、頭像卡與擊破印章（#77）；減少動態效果時也能打', async (b, base) => {
  for (const [mobile, still] of [[false, false], [true, false], [false, true]]) {
    const { ctx, p } = await open(b, base, mobile, 'field');
    if (still) await p.emulateMedia({ reducedMotion: 'reduce' });
    await newGame(p, '曹操軍');
    await fieldStart(p, '汝南', ['曹操', '夏侯惇', '許褚']);
    await p.waitForTimeout(600);
    const look = await p.evaluate(() => {
      const { F, crowd } = TK.FieldView.open.current, cards = [...document.querySelectorAll('.fcard')], cv = document.querySelector('.fcrowd');
      const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 60) ink++;
      return { squads: F.squads.length, cards: cards.length, faces: document.querySelectorAll('.fcard img.face').length, gens: F.squads.filter((q) => q.gen).length, broken: [...document.querySelectorAll('.fcard img')].filter((i) => !i.complete || !i.naturalWidth).length,
        out: cards.filter((c) => { const r = c.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.bottom > innerHeight; }).length, few: F.squads.filter((q) => crowd.count(q) < 2).length, ink: ink / (cv.width * cv.height) };
    });
    assert(look.cards === look.squads && look.faces === look.gens, `頭像卡數量不對：${JSON.stringify(look)}`);
    assert(!look.broken && !look.out, `頭像卡沒載到圖或超出畫面：${JSON.stringify(look)}`);
    assert(!look.few && look.ink > 0.02, `畫面上沒有小兵群：${JSON.stringify(look)}`);
    // 一隊快被打光的敵軍放到夏侯惇面前，打一下就擊破
    const id = await fieldOf(p, (c, F) => {
      const q = F.alive(c.F, 'a').find((z) => z.gen === '夏侯惇'), o = F.alive(c.F, 'd').find((z) => z.gen);
      for (const z of c.F.cells) if (!z.hp && z.t !== 'hq') z.t = 'plain';
      for (const z of F.alive(c.F, 'a')) if (z !== q) z.acted = true;
      Object.assign(q, { x: 3, y: 5, troops: q.max * 0.5 }); Object.assign(o, { x: 4, y: 5, troops: 1 }); c.put(q); c.put(o); c.crowd.sync(q); return [q.id, o.id];
    });
    await p.waitForTimeout(200);
    const half = await p.evaluate((i) => { const { F, crowd } = TK.FieldView.open.current; return [crowd.count(F.squads[i]), crowd.want(Object.assign({}, F.squads[i], { troops: F.squads[i].max }))]; }, id[0]);
    assert(half[0] < half[1], `兵力剩一半，小兵卻沒有變少：${half}`);
    await cellAt(p, 3, 5); await cellAt(p, 4, 5);
    const seen = await p.evaluate(() => { const e = document.querySelector('.finfo .est').getBoundingClientRect(), f = document.querySelector('.finfo').getBoundingClientRect(); return e.bottom <= f.bottom + 1 && e.right <= f.right + 1; });
    assert(seen, '預估殺傷被切掉，看不到');
    await strike(p);
    if (!still) { // 交戰特寫：我軍出手一定播；兩邊頭像、喊話、略過鈕都在畫面內，畫布上有東西
      await p.waitForSelector('.fclose', { timeout: 3000 });
      await p.waitForTimeout(1100);
      const c = await p.evaluate(() => {
        const r = document.querySelector('.fclose'), cv = r.querySelector('canvas'), b = [...r.querySelectorAll('.cp, button, .cl')].map((e) => e.getBoundingClientRect());
        return { text: r.querySelector('.cl').textContent, faces: r.querySelectorAll('.cp img.face').length, out: b.filter((z) => z.left < 0 || z.right > innerWidth + 1 || z.bottom > innerHeight + 1).length, wide: cv.width };
      });
      assert(c.faces === 2 && !c.out && c.wide > 300 && /夏侯惇/.test(c.text), `特寫畫面不對：${JSON.stringify(c)}`);
      await shot(p, `76-交戰特寫${mobile ? '-手機' : ''}`);
      await p.click('.fclose .skip');
      await p.waitForSelector('.fclose', { state: 'detached', timeout: 1500 });
    } else {
      await p.waitForSelector('.fsay', { timeout: 3000 });
      assert((await p.textContent('.fsay')).length > 1, '武將沒有喊話');
      assert(!(await p.$('.fclose')), '減少動態效果時不該播特寫');
    }
    await p.waitForSelector(`.fcard[data-id="${id[1]}"] .fout`, { timeout: 5000 });
    await p.waitForFunction((i) => { const { F, crowd } = TK.FieldView.open.current; return crowd.count(F.squads[i]) === 0 && !crowd.leader(F.squads[i]); }, id[1], { timeout: 5000 });
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});
test('走動戰場：交戰特寫可以關掉，關掉後改在棋盤上混戰；出征可以全選武將（#77、#79）', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile, 'field');
    await newGame(p, '曹操軍');
    await ui.cmd(p, '出征');
    await p.click('#layer tr:has-text("許昌")');
    await p.waitForSelector('.win-foot .all');
    const n = await p.evaluate(() => TK.UI.state()).then((S) => Object.values(S.generals).filter((g) => g.city === '陳留' && g.status === 'active' && g.faction === S.player).length);
    await p.click('.win-foot .all');
    assert((await p.textContent('.win-foot .act.primary >> nth=-1')).includes(`已選 ${n}`) && n > 3, '全選沒有選到全部武將');
    await shot(p, `77-出征全選${mobile ? '-手機' : ''}`);
    await p.click('.win-foot .all');
    assert((await p.textContent('.win-foot .act.primary >> nth=-1')).includes('已選 0'), '再按一次應該全部取消');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    const names = await p.evaluate(() => { const S = TK.UI.state(); return Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active').slice(0, 10).map((g) => g.name); });
    await fieldStart(p, '汝南', names);
    await p.waitForTimeout(500);
    const look = await p.evaluate(() => ({ a: TK.FieldView.open.current.F.squads.filter((q) => q.side === 'a').length, out: [...document.querySelectorAll('.fcard, .facts, .fboard')].filter((c) => { const r = c.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length,
      cut: [...document.querySelectorAll('.fcard')].filter((c) => c.scrollHeight > c.clientHeight + 2).length, cover: [...document.querySelectorAll('.fcard')].filter((c) => { const r = c.getBoundingClientRect(), z = document.querySelector('.fboard').getBoundingClientRect(); return r.bottom > z.top + 1 && r.right > z.left + 1 && r.left < z.right - 1 && r.top < z.bottom - 1; }).length }));
    await shot(p, `78-走動戰場八隊${mobile ? '-手機' : ''}`);
    assert(look.a > 5 && !look.out && !look.cut && !look.cover, `八隊的版面不對：${JSON.stringify(look)}`);
    // 在特寫上切成「關閉」，之後就不再播
    const hit = async () => { await fieldOf(p, (c, F) => {
      const q = F.alive(c.F, 'a').find((z) => z.gen), o = F.alive(c.F, 'd').find((z) => z.gen);
      for (const z of c.F.squads) z.duelled = z.called = true; // 敵將隨機叫陣會跳出對話框，這裡不測
      for (const z of c.F.cells) if (!z.hp && z.t !== 'hq') z.t = 'plain';
      for (const z of F.alive(c.F, 'a')) if (z !== q) { z.acted = true; if (z.x === 3 || z.x === 4) z.x = 0; }
      q.acted = false; q.moved = 0; q.type = 'spear'; q.role = 'foot'; o.troops = o.max; q.troops = q.max; Object.assign(q, { x: 3, y: 5 }); Object.assign(o, { x: 4, y: 5 });
    }); await cellAt(p, 3, 5); await cellAt(p, 4, 5); await strike(p); };
    await hit();
    await p.waitForSelector('.fclose');
    await p.click('.fclose button:has-text("特寫：適中")'); await p.click('.fclose button:has-text("特寫：每次")');
    assert(await p.$('.fclose button:has-text("特寫：關閉")'), '特寫鈕沒有切到關閉');
    await p.keyboard.press('Enter');
    await p.waitForSelector('.fclose', { state: 'detached', timeout: 1500 });
    await fieldIdle(p);
    await hit();
    await p.waitForSelector('.fsay', { timeout: 3000 });
    assert(!(await p.$('.fclose')), '關閉後還在播特寫');
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});
test('走動戰場：火攻燒掉樹林裡的敵軍，兩將相鄰可以單挑，敵將叫陣可以應戰', async (b, base) => {
  const { ctx, p } = await open(b, base, false, 'field');
  await newGame(p, '曹操軍');
  await fieldStart(p, '汝南', ['曹操', '許褚']);
  await fieldOf(p, (c, F) => {
    const q = F.alive(c.F, 'a').find((z) => z.gen === '許褚'), o = F.alive(c.F, 'd').find((z) => z.gen);
    for (const z of c.F.cells) if (!z.hp) z.t = 'plain';
    Object.assign(q, { x: 2, y: 1, int: 200 }); Object.assign(o, { x: 3, y: 1 }); F.cell(c.F, 3, 1).t = 'wood';
    TK.TUNING.tactics.hitMax = 1; TK.TUNING.field.duelDare = 99; // 測試用：必定成功、必定應戰
  });
  await cellAt(p, 2, 1);
  await p.click('.facts button.scheme');
  await shot(p, '72a-走動戰場計略清單');
  await p.click('.fopt.fire');
  await p.waitForTimeout(500);
  await shot(p, '72-走動戰場火攻');
  await fieldIdle(p);
  assert(await fieldOf(p, (c, F) => F.cell(c.F, 3, 1).t === 'plain' && c.F.log.some((l) => l.includes('趁風縱火'))), '火攻沒有燒掉樹林');
  await fieldOf(p, (c, F) => { const q = c.F.squads.find((z) => z.gen === '許褚'); q.acted = false; q.moved = 0; });
  await cellAt(p, 2, 1);
  await p.click('.facts button.duel');
  assert(/勝算約 \d+%/.test(await p.textContent('.fopt')), '單挑清單沒有勝算');
  await p.click('.fopt:not([disabled])');
  await p.waitForTimeout(300);
  if (await p.$('.fask')) { await shot(p, '73-走動戰場單挑詢問'); await p.click('.fask button:has-text("讓武將自己打")'); }
  await p.waitForSelector('.fduel .duel');
  await p.waitForTimeout(1200);
  await shot(p, '74-走動戰場單挑');
  await p.click('.fduel');
  await p.waitForFunction(() => TK.FieldView.open.current.F.log.some((l) => l.includes('單挑！')));
  await fieldIdle(p);
  await p.click('.facts button:has-text("撤退")');
  await p.click('.fask button:has-text("撤退")');
  await p.waitForSelector('.fstamp');
  assert((await p.textContent('.fstamp')) === '撤退', '撤退後印章不對');
  await p.click('.fgo');
  await p.waitForFunction(() => window.__fieldDone);
  // 系統選單可以改打法
  await ui.cmd(p, '系統');
  await p.click('#layer li:has-text("戰鬥指揮：走動戰場")');
  await p.click('#layer li:has-text("逐段下令")');
  assert(await p.$('#layer li:has-text("戰鬥指揮：逐段下令")') && await p.evaluate(() => localStorage.getItem('qunxiong.battleMode')) === 'orders', '打法沒有改成逐段下令');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('打下城後不卡死；下令面板沒有 null、快轉按得到；停戰中的城不能選且會說原因', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  await p.evaluate(() => {
    const S = TK.UI.state(); const c = Object.values(S.cities).find((x) => x.owner === S.player);
    c.troops = 80000; c.mix = null; c.food = 99999; c.train = 100;
    const t = S.cities['北海']; t.troops = 3000; t.mix = null; TK.UI.render();
  });
  await ui.cmd(p, '出征');
  await p.click('#layer tr:has-text("北海")');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
  await p.waitForTimeout(300);
  if (await p.$('.win.pop li:has-text("是")')) await p.click('.win.pop li:has-text("是")');
  await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
  const txt = await p.evaluate(() => document.querySelector('.orders').textContent);
  assert(!/null|undefined/.test(txt), '下令面板出現 null：' + txt);
  const ffOk = await p.evaluate(() => { const b = document.querySelector('.btn-ff'); const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b === t || b.contains(t); });
  assert(ffOk, '下令面板蓋住了快轉按鈕');
  await p.click('.btn-ff');
  await p.waitForSelector('.stamp:not(.hidden)', { timeout: 20000 });
  await p.keyboard.press('Enter');
  await p.waitForSelector('.win.battle', { state: 'detached', timeout: 10000 });
  await p.waitForTimeout(2500);
  assert((await p.evaluate(() => TK.UI.state().cities['北海'].owner)) === 'liu', '應該攻下北海');
  assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '打下城後指令全部變灰（卡死）');
  // 停戰中的城：列在出征清單但不能選，點了會說原因
  await p.evaluate(() => {
    const S = TK.UI.state();
    const mine = Object.values(S.cities).filter((x) => x.owner === S.player);
    for (const c of mine) for (const id of TK.Engine.neighbors(S, c.id)) {
      const t = S.cities[id];
      if (t.owner && t.owner !== S.player) { TK.Diplomacy.setState(S, S.player, t.owner, 'truce', 12); for (const g of Object.values(S.generals)) if (g.faction === S.player) g.acted = false; window.__truceFrom = c.id; window.__truceTo = id; return; }
    }
  });
  const pair = await p.evaluate(() => [window.__truceFrom, window.__truceTo]);
  if (pair[0]) {
    await p.evaluate((id) => { TK.UI.selectCity ? TK.UI.selectCity(id) : null; }, pair[0]);
    if (await p.$('#cmd-win li:has-text("出征"):not(.off)')) {
      await ui.cmd(p, '出征');
      await p.click(`#layer tr:has-text("${pair[1]}")`);
      await p.waitForTimeout(300);
      const toastTxt = await p.evaluate(() => document.body.textContent);
      assert(/停戰中/.test(toastTxt), '停戰中的城沒有說明原因');
      assert(!(await p.$('.alloc')), '停戰中的城不應該能進入配兵');
    }
  }
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('操作一致（#20）：「全」連按兩次仍是全數；點下層視窗只會回到那一層；不能執行的指令會說原因', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  await ui.cmd(p, '出征');
  await p.click('#layer tr:has-text("北海")');
  await p.click('.win-foot .act.primary');
  await p.waitForSelector('.alloc .row');
  // 出征面板（#20）：守軍含援軍預估、建議兵力、戰後留守
  const info = await p.$eval('.win.pop:has(.alloc) .info', (e) => e.textContent);
  assert(/援軍/.test(info) && /戰後留守/.test(info), '出征面板沒有援軍或戰後留守資訊：' + info);
  await shot(p, '19-出征面板');
  const allBtn = '.alloc .row >> nth=0 >> .btn:has-text("全")';
  await p.click(allBtn); await p.click(allBtn);
  const v = await p.evaluate(() => { const r = document.querySelector('.alloc .row'); return [r.querySelector('.val').textContent, r.querySelector('.have').textContent.replace(/[^0-9,萬.]/g, '')]; });
  assert(v[0] === v[1], `「全」按兩次後不是全數：${v}`);
  await p.click('.alloc .row >> nth=0 >> .btn:has-text("零")');
  assert((await p.$eval('.alloc .row .val', (e) => e.textContent)) === '0', '「零」沒有歸零');
  // 視窗疊了好幾層：點最下層的視窗，上層關掉，不會出征
  const depth = await p.evaluate(() => document.querySelectorAll('#layer > .win.pop').length);
  assert(depth >= 2, '出征流程應該疊了兩層以上的視窗');
  await p.click('#layer > .win.pop >> nth=0', { position: { x: 8, y: 8 } });
  const after = await p.evaluate(() => document.querySelectorAll('#layer > .win.pop').length);
  assert(after === 1, `點下層後應只剩一層，實際 ${after}`);
  await p.keyboard.press('Escape');
  // 把武將都設為已行動，按「開墾」要說原因
  await p.evaluate(() => { const S = TK.UI.state(); for (const g of Object.values(S.generals)) if (g.faction === S.player) g.acted = true; TK.UI.render(); });
  await p.click('#cmd-win li:has-text("開墾")');
  await p.waitForTimeout(300);
  const mt = await p.$eval('#toast.show', (e) => e.textContent).catch(() => '(無)');
  assert(/已行動|稍候/.test(mt), '不能執行時沒有說原因：' + mt);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('其他勢力的劇情（#20）：與我軍無關的事件只留摘要，有關的、天下共討、天子動向照常演出', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
  const r = await p.evaluate(() => {
    const f = (id) => TK.UI.concernsPlayer(TK.Events.findEvent(TK.UI.state(), id));
    return { coalition: f('coalition'), oath: f('oath'), sanying: f('sanying'), capital: f('capital_move'), seal: f('seal'), sunce: f('sun_ce') };
  });
  assert(r.coalition && r.oath && r.sanying && r.capital, '有關的事件被當成無關：' + JSON.stringify(r));
  assert(!r.seal && !r.sunce, '無關的事件（傳國玉璽、孫策渡江）應只留摘要：' + JSON.stringify(r));
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('手機版：主畫面與武將詳細畫面沒有超出螢幕寬度', async (b, base) => {
  const { ctx, p } = await open(b, base, true);
  await newGame(p, '劉備軍');
  const over = () => p.evaluate(() => {
    const w = innerWidth;
    return [...document.querySelectorAll('.win, #cmd-win, #layer > *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > w + 2).map((e) => e.className || e.id);
  });
  let o = await over();
  assert(!o.length, '主畫面超出寬度：' + o.join(', '));
  await openGeneral(p, '關羽');
  await shot(p, '06-手機列傳');
  o = await p.evaluate(() => [...document.querySelectorAll('.detail *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 2).length);
  assert(!o, `武將畫面有 ${o} 個元素超出寬度`);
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
  await newGame(p, '劉備軍');
  assert((await st()).music === 'domestic', '進入遊戲後沒有換成內政音樂：' + (await st()).music);
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('內政：開墾後農業上升、金減少、該武將本月已行動', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '劉備軍');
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
  await newGame(p, '劉備軍');
  // 開場訊息停在「▼」等點擊時也能下指令
  assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '開場訊息沒點掉時指令被鎖住');
  // 安排一個外交提議，結束本月後只處理戰鬥畫面，不去點下方訊息
  await p.evaluate(() => { const s = TK.UI.state(); const other = Object.keys(s.factions).find((f) => f !== s.player && s.factions[f].alive); s.pending = [{ type: 'proposal', from: other, kind: 'truce' }]; });
  await p.click('#status .endturn');
  let found = false;
  for (let i = 0; i < 80 && !found; i++) {
    if (await p.$('.win.pop:has-text("派使者前來")')) { found = true; break; }
    // 畫面可能在點之前就自己關掉了，點不到就略過
    // 戰場本身點了不會快轉，要按「快轉」；打完後點畫面關閉
    if (await p.$('.win.battle .btn-ff')) await p.click('.win.battle .btn-ff', { timeout: 1000 }).catch(() => {});
    if (await p.$('.win.battle')) await p.click('.win.battle', { timeout: 1000 }).catch(() => {});
    if (await p.$('.scene')) await p.click('.scene', { timeout: 1000 }).catch(() => {});
    await p.waitForTimeout(250);
  }
  assert(found, '外交提議的視窗沒有出現（卡住）');
  await shot(p, '11-外交提議');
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
  await newGame(p, '劉備軍');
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

test('新指令與地圖動畫：委任（在任命裡）、挖角、犒賞、霸業可用；行軍動畫播放後地圖換上新歸屬', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '曹操軍');
  for (const label of ['任命', '犒賞', '挖角', '霸業']) assert(await p.$(`#cmd-win li:has-text("${label}")`), '沒有指令：' + label);
  // 犒賞：花金、訓練上升
  const cur = (await p.textContent('#cmd-win h3')).split('・')[0];
  const before = await p.evaluate((id) => { const c = TK.UI.state().cities[id]; c.gold = 5000; c.train = 50; TK.UI.render(); return { train: c.train, gold: c.gold, id: c.id }; }, cur);
  await p.click('#cmd-win li:has-text("犒賞")');
  const after = await p.evaluate((id) => { const c = TK.UI.state().cities[id]; return { train: c.train, gold: c.gold }; }, before.id);
  assert(after.gold < before.gold && (after.train > before.train || before.train === 100), '犒賞沒有生效：' + JSON.stringify([before, after]));
  // 委任：切換後城市標示委任中
  await p.click('#cmd-win li:has-text("任命")');
  await p.click('.win.pop li:has-text("委任")');
  await p.click('.win.pop li:has-text("委任給太守")');
  assert(await p.evaluate((id) => TK.UI.state().cities[id].delegate, before.id), '委任沒有生效');
  // 行軍動畫：在地圖上出現行軍與插旗元素，結束後移除
  const done = p.evaluate(() => {
    const S = TK.UI.state(), mine = TK.Engine.citiesOf(S, S.player)[0];
    const to = TK.Engine.neighbors(S, mine.id)[0];
    return TK.UI.animMarch([{ from: mine.id, to, color: '#c0392b', won: true, newColor: '#c0392b' }]).then(() => true);
  });
  await p.waitForSelector('.march-layer .march', { state: 'attached' });
  assert(await done, '動畫沒有結束');
  assert(!(await p.$('.march-layer')), '動畫元素沒有清除');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('漢獻帝：地圖上天子所在城有標記；擁天子時霸業有停戰詔、討逆詔，發詔後播演出', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '曹操軍');
  // 把天子放到曹操目前所在的城（玩家擁天子）
  const cur = (await p.textContent('#cmd-win h3')).split('・')[0];
  await p.evaluate((id) => { const S = TK.UI.state(); S.emperor.city = id; TK.UI.render(); }, cur);
  await p.click('#cmd-win li:has-text("霸業")');
  await p.waitForSelector('.hege-emp');
  assert(/我方/.test(await p.textContent('.hege-emp')), '要說明天子在我方');
  for (const label of ['停戰詔', '討逆詔']) assert(await p.$(`.win.pop li:has-text("${label}")`), '沒有勅命：' + label);
  await shot(p, '16-天子勅命');
  await p.click('.win.pop li:has-text("討逆詔")');
  await p.waitForSelector('.win.pop li:has-text("董卓")');
  await p.click('.win.pop li:has-text("董卓")');
  await p.waitForSelector('.scene');
  const st = await p.evaluate(() => TK.Diplomacy.stateOf(TK.UI.state(), 'cao', 'dong'));
  assert(st === 'war', '討逆後應與對方交戰');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('結束本月：月份前進、自動存檔、武將行動次數重置', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '曹操軍');
  const s0 = await ui.state(p);
  await ui.endMonth(p);
  const s1 = await ui.state(p);
  assert(s1.month === s0.month + 1 || (s0.month === 12 && s1.month === 1), `月份沒有前進：${s0.month} → ${s1.month}`);
  assert(await p.evaluate(() => !!localStorage.getItem('qunxiong.auto.v1')), '沒有自動存檔');
  assert(Object.values(s1.generals).every((g) => !g.acted), '新的月份武將行動沒有重置');
  await shot(p, '07-結束本月');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('存檔與讀檔：存到存檔 1，回到標題後讀回同一個進度', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await newGame(p, '孫堅軍');
  await ui.endMonth(p);
  const s0 = await ui.state(p);
  await p.click('#status .tb:has-text("存檔")');
  await p.click('#layer li:has-text("存檔 1")');
  await p.waitForTimeout(300);
  await p.evaluate(() => location.reload());
  await p.waitForSelector('.title-menu li');
  await p.click('.title-menu li:has-text("讀取存檔")');
  // #69：背景載入或恢復登入完成時只更新選單，不能把剛打開的視窗關掉
  await p.evaluate(() => TK.UI.kit.refreshTitle()); assert(await p.$('#layer li:has-text("存檔 1")') && await p.$('.title-menu li:has-text("登入")'), '背景更新把讀檔視窗關掉了');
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
  await ui.setup(p, '曹操軍', '歷史劇本');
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

test('呂布奪兗州：可選 194 劇本扮演曹操；俘虜呂布時演出白門樓並抉擇，斬首後張遼歸順', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await ui.setup(p, '曹操軍', '歷史劇本', '呂布奪兗州');
  for (let i = 0; i < 200; i++) {
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
    await p.keyboard.press('Enter');
    await p.waitForTimeout(120);
  }
  assert(await p.evaluate(() => TK.UI.state().scenario === '194'), '沒有開 194 劇本');
  // 曹操攻下濮陽，俘虜呂布、陳宮、張遼
  await p.evaluate(() => {
    const S = TK.UI.state();
    S.cities['濮陽'].owner = 'cao';
    for (const n of ['呂布', '陳宮', '張遼']) Object.assign(S.generals[n], { status: 'prisoner', city: '濮陽', formerFaction: 'lubu' });
    window.__done = false;
    TK.UI.rulerCaptiveFlow(() => { window.__done = true; });
  });
  await p.waitForSelector('.scene');
  await shot(p, '17-白門樓');
  await p.evaluate(() => { window.__quick = 0; new MutationObserver((_, o) => { if (!document.querySelector('.win.choice')) return; o.disconnect(); window.__quick = 1; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }).observe(document.body, { childList: true, subtree: true }); });
  await pressToChoice(p);
  assert(await p.$('.win.choice li:has-text("斬呂布")'), '沒有白門樓抉擇');
  // #68：視窗一出現就按下的 Enter 不算；過了一會兒按 Enter 照常選取
  assert(await p.evaluate(() => window.__quick) === 1, '沒有測到剛跳出來就按 Enter');
  await p.waitForTimeout(700); assert(await p.$('.win.choice'), '抉擇被連按的 Enter 選走了');
  await p.keyboard.press('Enter'); await p.waitForTimeout(100); assert(!(await p.$('.win.choice')), '過了 0.6 秒按 Enter 應該要有效');
  await pressUntil(p, () => p.evaluate(() => window.__done));
  const r = await p.evaluate(() => { const S = TK.UI.state(); return { lubu: S.generals['呂布'].status, zl: S.generals['張遼'].faction, done: window.__done }; });
  assert(r.done && r.lubu === 'dead' && r.zl === 'cao', JSON.stringify(r));
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('高平陵之變：可選 248 劇本扮演司馬氏；249 年正月由玩家抉擇發動政變，奪下洛陽與天子', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await ui.setup(p, '司馬氏', '歷史劇本', '高平陵之變');
  for (let i = 0; i < 200; i++) {
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
    await p.keyboard.press('Enter');
    await p.waitForTimeout(120);
  }
  assert(await p.evaluate(() => TK.UI.state().scenario === '248'), '沒有開 248 劇本');
  // 直接跳到李勝探病之後、政變前夕
  await p.evaluate(() => {
    const S = TK.UI.state();
    Object.assign(S, { year: 248, month: 12 });
    S.events_done.caoshuang = S.events_done.caoshuang || 0;
    S.events_done.lisheng = 0; S.event_choice = { lisheng: 0 };
  });
  await p.click('#status .endturn');
  await pressToChoice(p);
  assert(await p.$('.win.choice li:has-text("發動政變")'), '沒有高平陵之變抉擇');
  await shot(p, '18-高平陵之變');
  await p.click('.win.choice li:has-text("發動政變")');
  await pressUntil(p, async () => !(await p.$('.scene')));
  const r = await p.evaluate(() => { const S = TK.UI.state(); return { ly: S.cities['洛陽'].owner, holder: TK.Emperor.holder(S) }; });
  assert(r.ly === 'sima' && r.holder === 'sima', JSON.stringify(r));
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('新手上手：劇本與勢力有新手推薦；劇情可全部略過；勝算低時出征要確認；統一後顯示戰績', async (b, base) => {
  const { ctx, p } = await open(b, base);
  await p.click('.title-menu li:has-text("新遊戲")');
  assert((await p.$$('.scard .rookie')).length >= 1, '劇本沒有新手推薦');
  await p.click('.scard >> nth=0');
  assert(await p.$('.fcard .rookie'), '勢力沒有新手推薦');
  await p.click('.fcard:has-text("曹操軍")');
  await p.click('.seg button:has-text("歷史劇本")');
  await p.click('.seg button:has-text("中等")');
  await p.click('.setup-win .start');
  // 劇情：按「全部略過」或「略過」，幾下就能下指令
  let clicks = 0;
  for (let i = 0; i < 30; i++) {
    if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
    const all = await p.$('.scene .sc-btn:has-text("全部略過")');
    const one = await p.$('.scene .sc-btn');
    if (all || one) { if (clicks === 0) await shot(p, '13-略過按鈕'); await (all || one).click(); clicks++; }
    else await p.keyboard.press('Enter');
    await p.waitForTimeout(250);
  }
  assert(await p.$('#cmd-win li:has-text("開墾"):not(.off)'), '略過後無法下指令');
  assert(clicks <= 4, `略過按了 ${clicks} 次`);
  // 開局就有軍師
  assert(await p.evaluate(() => !!TK.Engine.strategistOf(TK.UI.state(), TK.UI.state().player)), '開局沒有軍師');
  // 勝算低：出陣前要確認
  await p.evaluate(() => { const S = TK.UI.state(); for (const c of Object.values(S.cities)) if (c.owner !== S.player) c.troops = 90000; TK.UI.render(); });
  await ui.cmd(p, '出征');
  await p.click('#layer tr >> nth=1');
  await p.click('.win-foot .act.primary');
  await p.click('.win-foot .act.primary >> nth=-1');
  await p.waitForSelector('.win.pop h3:has-text("仍要出陣嗎")', { timeout: 5000 });
  await shot(p, '14-出征警告');
  await p.click('.win.pop li:has-text("否")');
  for (let i = 0; i < 4; i++) await p.keyboard.press('Escape');
  // 統一：戰績畫面
  await p.evaluate(() => { const S = TK.UI.state(); for (const c of Object.values(S.cities)) c.owner = S.player; TK.UI.render(); });
  await p.click('#status .endturn');
  for (let i = 0; i < 150 && !(await p.$('.report')); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
  await p.waitForSelector('.report', { timeout: 5000 });
  const txt = await p.innerText('.report');
  assert(/最多城數/.test(txt) && /勝仗/.test(txt) && /新紀錄/.test(txt), '戰績內容不對：' + txt);
  await shot(p, '15-戰績');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

// 多人連線：同一個瀏覽器的兩個分頁（本機測試模式，資料放 localStorage）
async function mpLogin(p, name) {
  await p.click('.title-menu li:has-text("多人連線")');
  await p.click('#layer li:has-text("輸入名字登入")');
  await p.fill('.mp-input', name);
  await p.click('.mp-ask button:has-text("確定")');
  await p.waitForSelector('#layer h3:has-text("多人連線")');
}
async function mpPage(ctx, base) {
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(base + PAGE);
  await p.waitForSelector('.title-menu li');
  return p;
}
test('多人連線（#37 #38 #39）：建房、輸入房號加入、各選勢力、開始；非房主的指令由房主執行；所有人結束才換月', async (b, base) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const A = await mpPage(ctx, base), B = await mpPage(ctx, base);
  await mpLogin(A, '甲');
  await A.click('#layer li:has-text("建立房間")');
  await A.click('#layer li:has-text("群雄割據")');
  await A.waitForSelector('.mp-code b');
  const code = await A.innerText('.mp-code b');
  assert(/^[2-9A-HJ-NP-Z]{6}$/.test(code), '房號格式不對：' + code);
  await mpLogin(B, '乙');
  await B.click('#layer li:has-text("輸入房號加入")');
  await B.fill('.mp-input', code);
  await B.click('.mp-ask button:has-text("確定")');
  await B.waitForSelector('.mp-code b');
  // 雙方都看到彼此
  await A.waitForFunction(() => document.querySelectorAll('.mp-players li').length === 2);
  await A.click('.mp-choice:has-text("曹操軍")');
  await B.waitForSelector('.mp-choice:has-text("曹操軍")[disabled]');
  await B.click('.mp-choice:has-text("劉備軍")');
  await A.waitForSelector('.mp-start:not([disabled])');
  await shot(A, '34-多人等候室');
  await A.click('.mp-start');
  const dump = async () => JSON.stringify(await Promise.all([A, B].map((p) => p.evaluate(() => { const r = TK.Online.room(); return { game: !document.getElementById('game').classList.contains('hidden'), r: r && { playing: r.playing, status: r.info && r.info.status, host: r.isHost, rev: r.rev, entered: r.entered }, S: !!TK.UI.state() }; }))));
  await A.waitForSelector('#cmd-win li', { timeout: 10000 }).catch(async (e) => { throw new Error(e.message.split('\n')[0] + ' ' + (await dump())); });
  await B.waitForSelector('#cmd-win li', { timeout: 10000 }).catch(async (e) => { throw new Error(e.message.split('\n')[0] + ' ' + (await dump())); });
  const sa = await A.evaluate(() => ({ p: TK.UI.state().player, humans: TK.UI.state().humans, m: TK.UI.state().month }));
  const sb = await B.evaluate(() => ({ p: TK.UI.state().player, m: TK.UI.state().month }));
  assert(sa.p !== sb.p && sa.humans.includes(sb.p) && sa.m === sb.m, '雙方的局面不對：' + JSON.stringify([sa, sb]));
  for (const p of [A, B]) await pressUntil(p, async () => !!(await p.$('#cmd-win li:has-text("開墾"):not(.off)')) && !(await p.$('.scene')), 15000);
  // 乙下指令：由房主執行，乙的城市內政上升
  const before = await B.evaluate(() => { const S = TK.UI.state(); return Object.values(S.cities).filter((c) => c.owner === S.player).reduce((a, c) => a + c.farm, 0); });
  await B.click('#cmd-win li:has-text("開墾")');
  await B.waitForTimeout(300);
  if (await B.$('#layer table tr:has(td)')) await B.click('#layer table tr:has(td) >> nth=0');
  await B.waitForFunction((v) => { const S = TK.UI.state(); return Object.values(S.cities).filter((c) => c.owner === S.player).reduce((a, c) => a + c.farm, 0) > v; }, before, { timeout: 10000 });
  await shot(B, '35-多人非房主');
  // 只有甲結束：不換月；乙也結束：雙方都換月
  await A.click('#status .endturn');
  await A.waitForTimeout(800);
  assert((await A.evaluate(() => TK.UI.state().month)) === sa.m, '乙還沒結束就換月了');
  assert(/乙/.test(await A.innerText('.mp-bar')), '狀態列沒有顯示房間成員');
  await B.click('#status .endturn');
  for (const p of [A, B]) {
    const end = Date.now() + 30000;
    while (Date.now() < end && (await p.evaluate((m) => TK.UI.state().month === m, sa.m))) { await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
  }
  const ma = await A.evaluate(() => TK.UI.state().month), mb = await B.evaluate(() => TK.UI.state().month);
  assert(ma !== sa.m && ma === mb, `換月不同步：${sa.m} → 甲 ${ma}、乙 ${mb}`);
  assert(!A.errors.length && !B.errors.length, A.errors.concat(B.errors).join('\n'));
  await ctx.close();
});

test('多人連線（#43）：對方同意才結盟；非房主派使者不會先顯示結果；回標題後離開房間，單機照常換月，也能再回房間', async (b, base) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const A = await mpPage(ctx, base), B = await mpPage(ctx, base);
  await mpLogin(A, '甲');
  await A.click('#layer li:has-text("建立房間")');
  await A.click('#layer li:has-text("群雄割據")');
  await A.waitForSelector('.mp-code b');
  const code = await A.innerText('.mp-code b');
  await mpLogin(B, '乙');
  await B.click('#layer li:has-text("輸入房號加入")');
  await B.fill('.mp-input', code);
  await B.click('.mp-ask button:has-text("確定")');
  await A.waitForFunction(() => document.querySelectorAll('.mp-players li').length === 2);
  await A.click('.mp-choice:has-text("曹操軍")');
  await B.waitForSelector('.mp-choice:has-text("曹操軍")[disabled]');
  await B.click('.mp-choice:has-text("劉備軍")');
  await A.click('.mp-start:not([disabled])');
  const ready = async (p) => { await p.waitForSelector('#cmd-win li', { timeout: 10000 }); await pressUntil(p, async () => !!(await p.$('#cmd-win li:has-text("開墾"):not(.off)')) && !(await p.$('.scene')), 15000); };
  await Promise.all([ready(A), ready(B)]);
  const box = await B.evaluate(() => { const r = document.querySelector('.mp-bar').getBoundingClientRect(); return [r.top, r.left, r.right]; });
  assert(box[0] > 100 && box[2] < 866, '房間狀態列蓋到圖例或面板：' + box);
  // 乙向甲提議同盟：先只說已送出，甲下個月初同意後才成立
  const state = (p) => p.evaluate(() => TK.Diplomacy.stateOf(TK.UI.state(), 'liu', 'cao'));
  const sentMsg = await B.evaluate(() => { const S = TK.UI.state(); const g = Object.values(S.generals).find((x) => x.faction === 'liu' && x.status === 'active'); return TK.UI.hooks.exec('liu', { type: 'diplo', action: 'alliance', target: 'cao', general: g.id }); });
  assert(sentMsg.pending, '非房主的指令應該等房主回覆');
  await A.waitForFunction(() => (TK.UI.state().pending || []).some((x) => x.from === 'liu' && x.to === 'cao'), null, { timeout: 8000 });
  assert((await state(A)) !== 'alliance', '還沒答覆就結盟了');
  await A.click('#status .endturn');
  await B.click('#status .endturn');
  const envoy = '#layer h3:has-text("劉備軍派使者前來")'; // 前面可能有劇情，先按過去
  for (let i = 0; i < 150 && !(await A.$(envoy)); i++) { if (await A.$('.scene')) await A.keyboard.press('Enter'); await A.waitForTimeout(150); }
  await A.waitForSelector(envoy, { timeout: 5000 });
  await A.click('#layer li:has-text("接受")');
  await B.waitForFunction(() => TK.Diplomacy.stateOf(TK.UI.state(), 'liu', 'cao') === 'alliance', null, { timeout: 15000 });
  // 乙回標題 → 開單機：離開房間、照常換月、不蓋掉房間
  await ready(B);
  await B.click('#status button:has-text("標題")');
  await B.click('#layer li:has-text("是")');
  await B.waitForSelector('.title-menu li:has-text("新遊戲")');
  assert(!(await B.evaluate(() => TK.Online.room())) && !(await B.$('.mp-bar')), '回標題後還在房間裡');
  await newGame(B, '孫堅軍');
  const m0 = await B.evaluate(() => TK.UI.state().month);
  await B.click('#status .endturn');
  await B.waitForFunction((m) => TK.UI.state().month !== m, m0, { timeout: 10000 });
  // 再從標題回到房間
  await B.reload();
  await B.waitForSelector('.title-menu li:has-text("乙")');
  await B.click('.title-menu li:has-text("多人連線")');
  await B.click('#layer li:has-text("回到房間")');
  await B.waitForFunction(() => TK.UI.state() && TK.UI.state().mp && TK.UI.state().player === 'liu', null, { timeout: 10000 });
  assert(!A.errors.length && !B.errors.length, A.errors.concat(B.errors).join('\n'));
  await ctx.close();
});

test('線上單挑（#40）：建立單挑房間、兩人各選武將、開始後雙方都開啟 3D 場（帶房號與 a／b 方）；打完回到等候室', async (b, base) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { window.__duel3dForce = true; });
  const asked = [];
  // 3D 場用替身：a 方回報勝利、b 方回報落敗
  await ctx.route('**/duel3d/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('duel.js')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    asked.push(Object.fromEntries(url.searchParams));
    const w = url.searchParams.get('side') === 'a' ? 'a' : 'b';
    return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body>替身<script>parent.postMessage({type:'duel3d-ready'},'*');setTimeout(()=>{parent.postMessage({type:'duel3d-result',winner:'${w}'},'*');parent.postMessage({type:'duel3d-close'},'*')},600)</script>` });
  });
  const A = await mpPage(ctx, base), B = await mpPage(ctx, base);
  await mpLogin(A, '甲');
  await A.click('#layer li:has-text("建立單挑房間")');
  await A.waitForSelector('.mp-code b');
  const code = await A.innerText('.mp-code b');
  await mpLogin(B, '乙');
  await B.click('#layer li:has-text("輸入房號加入")');
  await B.fill('.mp-input', code);
  await B.click('.mp-ask button:has-text("確定")');
  await B.waitForSelector('.mp-choice');
  await A.click('.mp-choice:has-text("呂布")');
  await B.waitForSelector('.mp-choice:has-text("呂布")[disabled]');
  await B.click('.mp-choice:has-text("關羽")');
  await A.waitForSelector('.mp-start:not([disabled])');
  await A.click('.mp-start');
  await A.waitForFunction(() => /你贏了/.test(document.body.innerText), null, { timeout: 15000 });
  await B.waitForFunction(() => /你輸了/.test(document.body.innerText), null, { timeout: 15000 });
  const qa = asked.find((q) => q.side === 'a'), qb = asked.find((q) => q.side === 'b');
  assert(qa && qb && qa.online === code && qb.online === code && qa.round === qb.round, '雙方的 3D 場參數不對：' + JSON.stringify(asked));
  assert(qa.a === '呂布' && qa.b === '關羽' && qb.a === '關羽' && qb.b === '呂布', '雙方武將不對：' + JSON.stringify(asked));
  await A.waitForSelector('.mp-start', { timeout: 8000 });
  await B.waitForSelector('.mp-code b', { timeout: 8000 });
  assert(!A.errors.length && !B.errors.length, A.errors.concat(B.errors).join('\n'));
  await ctx.close();
});

test('帳號（#37）：登入後雲端存檔可在另一個分頁讀回；統一天下登上排行榜', async (b, base) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await mpPage(ctx, base);
  await newGame(p, '曹操軍');
  await p.evaluate(() => { const S = TK.UI.state(); S.cities[Object.keys(S.cities)[0]].gold = 12345; });
  await p.click('#status button:has-text("存檔")');
  await p.click('#layer li:has-text("雲端存檔")');
  await p.click('#layer li:has-text("輸入名字登入")');
  await p.fill('.mp-input', '丙');
  await p.click('.mp-ask button:has-text("確定")');
  await p.waitForFunction(async () => TK.Online.me() && !!(await TK.Net.get('users/' + TK.Online.me().uid + '/save')), null, { timeout: 8000, polling: 300 });
  // 另一個分頁用同一個名字登入讀回
  const q = await mpPage(ctx, base);
  await q.click('.title-menu li:has-text("讀取存檔")');
  await q.click('#layer li:has-text("雲端存檔")');
  await q.click('#layer li:has-text("輸入名字登入")');
  await q.fill('.mp-input', '丙');
  await q.click('.mp-ask button:has-text("確定")');
  await q.waitForSelector('#cmd-win li', { timeout: 8000 });
  assert((await q.evaluate(() => { const S = TK.UI.state(); return S.cities[Object.keys(S.cities)[0]].gold; })) === 12345, '雲端讀回的進度不對');
  // 排行榜：統一天下
  await q.evaluate(() => { const S = TK.UI.state(); for (const c of Object.values(S.cities)) c.owner = S.player; });
  await q.click('#status .endturn');
  await q.waitForFunction(() => /天下統一/.test(document.body.innerText), null, { timeout: 30000 }).catch(async () => { for (let i = 0; i < 40 && !(await q.evaluate(() => /天下統一/.test(document.body.innerText))); i++) { await q.keyboard.press('Enter'); await q.waitForTimeout(200); } });
  await q.waitForTimeout(500);
  const board = await q.evaluate(async () => Object.values((await TK.Net.get('boards/' + (TK.UI.state().scenario || '190'))) || {}));
  assert(board.some((r) => r.name === '丙' && r.months >= 0), '排行榜沒有紀錄：' + JSON.stringify(board));
  await q.click('#layer li:has-text("回到標題")');
  await q.click('.title-menu li:has-text("排行榜")');
  await q.click('#layer li:has-text("群雄割據")');
  await q.waitForSelector('.mp-board tr.me');
  await shot(q, '36-排行榜');
  assert(!p.errors.length && !q.errors.length, p.errors.concat(q.errors).join('\n'));
  await ctx.close();
});

test('手機單挑（#45）：手機按「單挑」也進 3D 親自操作（帶觸控參數）；場景開好後不擋按鈕；「交給電腦」用平面演出', async (b, base) => {
  const { ctx, p } = await open(b, base, true);
  await ctx.addInitScript(() => { window.__duel3dForce = true; });
  const asked = [];
  await ctx.route('**/duel3d/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('duel.js')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    asked.push(url.searchParams);
    return route.fulfill({ status: 200, contentType: 'text/html', body: "<!doctype html><meta charset=\"utf-8\"><body>替身<script>parent.postMessage({type:'duel3d-ready'},'*');window.finish=()=>{parent.postMessage({type:'duel3d-result',winner:'a'},'*');parent.postMessage({type:'duel3d-close'},'*')}</script>" });
  });
  const battle = async () => {
    await p.reload();
    await p.waitForSelector('.title-menu li');
    await ui.setup(p, '曹操軍', '歷史劇本', '宛城之戰');
    for (let i = 0; i < 80; i++) {
      if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
      await p.keyboard.press('Enter');
      await p.waitForTimeout(150);
    }
    await p.evaluate(() => { const S = TK.UI.state(); S.relations = {}; TK.Diplomacy.setState(S, 'cao', 'zhangxiu', 'war'); TK.UI.render(); });
    p.evaluate(() => { TK.UI.testBattle('許昌', '宛', ['曹操', '許褚'], 15600); });
    await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
  };
  await battle();
  // 3D 開關：關掉後指令列馬上改回一般單挑，再打開又變回 3D
  await p.tap('.orders .btn-3d');
  assert(await p.$('.obtn.o-duel') && !(await p.$('.obtn.o-duel3d')), '關掉 3D 後單挑按鈕沒有更新');
  await p.tap('.orders .btn-3d');
  await shot(p, '45-手機單挑按鈕');
  await p.tap('.obtn.o-duel.o-duel3d');
  await p.waitForSelector('.duel3d.phone.ready iframe', { timeout: 8000 });
  assert(await p.isHidden('.duel3d-skip'), '「交給電腦決定」擋在 3D 場上');
  const q = asked[0];
  assert(q.get('touch') === '1' && q.get('play') === '1', '沒有帶觸控參數：' + q);
  await p.frames().find((f) => f.url().includes('duel3d')).evaluate(() => window.finish());
  await p.waitForSelector('.duel3d', { state: 'detached', timeout: 8000 });
  await p.waitForFunction((me) => document.querySelector('.win.battle').innerText.includes(me + '勝'), q.get('a'), { timeout: 8000 });
  // 交給電腦：手機用平面演出，不開 3D
  asked.length = 0;
  await battle();
  await p.tap('.obtn.o-duel-auto');
  await p.waitForSelector('.duel:not(.hidden)', { timeout: 8000 });
  assert(!asked.length, '手機觀戰不該載入 3D');
  assert(!p.errors.length, p.errors.join('\n'));
  await ctx.close();
});

test('3D 單挑（#36）：「單挑」直接進 3D 親自操作，「交給電腦」改為 3D 觀戰；觀戰劇本與三國一致；親自打的勝負算進戰局；載入失敗改回平面單挑', async (b, base) => {
  for (const mode of ['ok', 'error', 'play']) {
    const { ctx, p } = await open(b, base, false);
    // 無頭瀏覽器沒有 WebGL 2：強制開啟，3D 場景用替身頁面（真正的 3D 由 duel3d/test 測）
    await ctx.addInitScript(() => { window.__duel3dForce = true; });
    const asked = [];
    await ctx.route('**/duel3d/**', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('duel.js')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
      asked.push(url.searchParams);
      // 親自出戰的替身：送出「對方（b）獲勝」再關閉
      const reply = mode === 'ok'
        ? "parent.postMessage({type:'duel3d-ready'},'*');setTimeout(()=>parent.postMessage({type:'duel3d-close'},'*'),400)"
        : mode === 'play'
          ? "parent.postMessage({type:'duel3d-ready'},'*');setTimeout(()=>{parent.postMessage({type:'duel3d-result',winner:'b'},'*');parent.postMessage({type:'duel3d-close'},'*')},400)"
          : "parent.postMessage({type:'duel3d-error',message:'test'},'*')";
      return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body style="background:#123">替身<script>${reply}</script>` });
    });
    await p.reload();
    await p.waitForSelector('.title-menu li');
    await ui.setup(p, '曹操軍', '歷史劇本', '宛城之戰');
    for (let i = 0; i < 80; i++) {
      if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
      await p.keyboard.press('Enter');
      await p.waitForTimeout(150);
    }
    await p.evaluate(() => { const S = TK.UI.state(); S.relations = {}; TK.Diplomacy.setState(S, 'cao', 'zhangxiu', 'war'); TK.UI.render(); });
    p.evaluate(() => { TK.UI.testBattle('許昌', '宛', ['曹操', '許褚'], 15600); });
    await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
    assert(/3D 單挑：開/.test(await p.innerText('.btn-3d')), '戰鬥畫面沒有 3D 單挑開關');
    if (mode === 'play') {
      // 單挑按鈕直接進 3D 親自操作（可以跑來跑去）；另有「單挑交給電腦」
      assert(await p.$('.obtn.o-duel.o-duel3d'), '「單挑」沒有改成 3D 親自操作');
      assert(await p.$('.obtn.o-duel-auto'), '沒有「單挑交給電腦」按鈕');
      await shot(p, '33-親自出戰按鈕');
      await p.click('.obtn.o-duel');
      await p.waitForSelector('.duel3d iframe', { timeout: 5000 });
      await p.waitForSelector('.duel3d', { state: 'detached', timeout: 10000 });
      const q = asked[0];
      assert(q.get('play') === '1' && +q.get('wa') > 0 && +q.get('wb') > 0, '親自出戰參數不對：' + q.toString());
      // 玩家在 3D 輸了：戰報寫對方勝，不再播平面單挑
      await p.waitForFunction((foe) => document.querySelector('.win.battle').innerText.includes(foe + '勝'), q.get('b'), { timeout: 8000 });
      assert(!(await p.$('.duel:not(.hidden)')), '親自出戰後不該再播平面單挑');
    } else await p.click('.obtn.o-duel-auto');
    if (mode === 'ok') {
      await p.waitForSelector('.duel3d iframe', { timeout: 5000 });
      await shot(p, '32-3D觀戰');
      await p.waitForSelector('.duel3d', { state: 'detached', timeout: 10000 });
      const q = asked[0];
      assert(q && ['許褚', '曹操'].includes(q.get('a')) && q.get('b'), '3D 觀戰的我方武將不對：' + (q && q.toString()));
      assert(/^[ad]\d+!?(\.[ad]\d+!?)*$/.test(q.get('watch')) && /^[ad]$/.test(q.get('w')), '3D 觀戰劇本格式不對：' + q.toString());
      assert(!(await p.$('.duel:not(.hidden)')), '3D 演完不該再播平面單挑');
    } else if (mode === 'error') {
      // 載入失敗：改回平面單挑
      await p.waitForSelector('.duel:not(.hidden)', { timeout: 8000 });
      assert(!(await p.$('.duel3d')), '載入失敗後 3D 畫面沒有關掉');
    }
    await p.waitForSelector('.orders:not(.hidden), .stamp:not(.hidden)', { timeout: 30000 });
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

test('試玩回報（#27）：197 曹操攻宛，單挑後仍可下令、兵種數合計等於總兵數、戰後有「繼續」按鈕、沒有橫向捲軸', async (b, base) => {
  for (const mobile of [false, true]) {
    const { ctx, p } = await open(b, base, mobile);
    await ui.setup(p, '曹操軍', '歷史劇本', '宛城之戰');
    for (let i = 0; i < 80; i++) {
      if (await p.$('#cmd-win li:has-text("開墾"):not(.off)') && !(await p.$('.scene'))) break;
      await p.keyboard.press('Enter');
      await p.waitForTimeout(150);
    }
    // 這個測試看的是平面單挑：關掉 3D 觀戰（3D 另有測試）
    await p.evaluate(() => localStorage.setItem('sangoku.duel3d', '0'));
    // 直接從許昌出征宛：曹操＋許褚（單挑一定能選）
    await p.evaluate(() => { const S = TK.UI.state(); S.relations = {}; TK.Diplomacy.setState(S, 'cao', 'zhangxiu', 'war'); TK.UI.render(); });
    p.evaluate(() => { TK.UI.testBattle('許昌', '宛', ['曹操', '許褚'], 15600); });
    await p.waitForSelector('.orders:not(.hidden)', { timeout: 15000 });
    // 兵種數合計＝總兵數
    await shot(p, mobile ? '20m-軍令' : '20-軍令');
    assert(await p.evaluate(() => document.querySelector('.orders').getBoundingClientRect().top >= document.querySelector('.battlefield').getBoundingClientRect().bottom), '軍令遮住戰場');
    const sums = await p.evaluate(() => [...document.querySelectorAll('.win.battle .side')].map((sd) => {
      const n = (t) => { const m = t.replace(/,/g, '').match(/([\d.]+)(萬)?/); return m ? Math.round(parseFloat(m[1]) * (m[2] ? 10000 : 1)) : 0; };
      const parts = [...sd.querySelectorAll('.mixline .chip')].reduce((a, c) => a + n(c.textContent), 0);
      return [parts, n(sd.querySelector('.troops').textContent)];
    }));
    for (const [parts, tot] of sums) assert(Math.abs(parts - tot) <= 200 + tot * 0.01, `兵種合計 ${parts} 與總兵數 ${tot} 不符`);
    assert(await p.$('.obtn.o-duel'), '沒有單挑按鈕');
    await p.click('.obtn.o-duel');
    await p.waitForSelector('.duel:not(.hidden)', { timeout: 5000 });
    await shot(p, mobile ? '20m-單挑' : '20-單挑');
    // 單挑標題不被血條擋住
    const capOk = await p.evaluate(() => {
      const cap = document.querySelector('.duel .dcap').getBoundingClientRect();
      return [...document.querySelectorAll('.duel .dhp')].every((hp) => { const r = hp.getBoundingClientRect(); return r.right <= cap.left || r.left >= cap.right || r.bottom <= cap.top || r.top >= cap.bottom; });
    });
    assert(capOk, '一騎討標題被血條擋住');
    await p.waitForSelector('.orders:not(.hidden), .stamp:not(.hidden)', { timeout: 30000 });
    const after = await p.evaluate(() => ({ orders: !!document.querySelector('.orders:not(.hidden)'), result: !!document.querySelector('.stamp:not(.hidden)'), troops: TK.UI.state() && 1 }));
    assert(after.orders || after.result, '單挑後沒有回到下令或結果');
    if (after.orders) await p.click('.oauto');
    await p.waitForSelector('.stamp:not(.hidden)', { timeout: 20000 });
    await p.waitForTimeout(700); // 等印章的放大動畫結束
    const scrollX = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1
      || [...document.querySelectorAll('.win.battle')].some((w) => w.scrollWidth > w.clientWidth + 1 && getComputedStyle(w).overflowX !== 'hidden'));
    assert(!scrollX, '戰鬥畫面出現橫向捲軸');
    await shot(p, mobile ? '21m-戰後' : '21-戰後');
    const btn = await p.$('.win.battle .btn-ff');
    assert(btn && /繼續/.test(await btn.innerText()), '戰鬥結束後沒有「繼續」按鈕');
    await btn.click();
    await p.waitForSelector('.win.battle', { state: 'detached', timeout: 3000 });
    assert(!p.errors.length, p.errors.join('\n'));
    await ctx.close();
  }
});

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  if (!fs.existsSync(path.join(repo, PAGE.replace(/^\//, ''), PAGE.endsWith('/') ? 'index.html' : ''))) {
    console.error(`找不到 ${PAGE}，請先執行 node sangoku/build.js`);
    process.exit(1);
  }
  const browser = await chromium.launch(fs.existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' });
  // 多人連線一律用本機測試模式（不連正式的 Firebase 資料庫）
  const newCtx = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const c = await newCtx(o); await c.addInitScript(() => { window.__netLocal = true; }); return c; };
  let failed = 0;
  for (const t of tests) {
    const t0 = Date.now();
    try { await t.fn(browser, base); console.log(`ok  - ${t.name}（${((Date.now() - t0) / 1000).toFixed(1)}s）`); }
    catch (e) { failed++; console.log(`FAIL- ${t.name}\n      ${e.message.split('\n').join('\n      ')}`); }
  }
  await browser.close();
  srv.close();
  console.log(`\n${tests.length - failed}/${tests.length} E2E tests passed（截圖：sangoku/test/e2e-shots/）`);
  process.exit(failed ? 1 : 0);
})();
