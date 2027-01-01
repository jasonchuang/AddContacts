// 西洋四款的畫面（E2E）測試：用 Chromium 實際打開打包好的網頁，模擬玩家操作（桌機與手機）。
// 執行：node europe/test/e2e.test.js <ww1|ww2|napoleon|usa|mongol|russia> [網址路徑，預設預覽版]；SHARD=1/3 分組、ONLY=名稱片段。截圖在 europe/test/e2e-shots/（不進版控）
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const game = process.argv[2] || 'ww1', repo = path.join(__dirname, '../..'), PAGE = process.argv[3] || `/docs/${game}/preview/`;
const TK = require('../tools/load.js').load(game);
const SHOTS = path.join(__dirname, 'e2e-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => { const srv = http.createServer((q, r) => {
  let f = path.join(repo, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(repo) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}); srv.listen(0, () => ok(srv)); });
const assert = (c, m) => { if (!c) throw new Error(m); };
const shot = (p, n) => p.screenshot({ path: path.join(SHOTS, `${game}-${n}.png`) });
const state = (p) => p.evaluate(() => JSON.parse(JSON.stringify(TK.UI.state())));
async function open(browser, base, mobile) {
  const ctx = await browser.newContext(mobile ? { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
  p.errors = [];
  await p.addInitScript((g) => { try { localStorage.setItem(g + '.battleMode', 'orders'); } catch { /* 測逐段下令；走動戰場由 games/field.test.cjs 測 */ } }, game);
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('response', (r) => { if (r.status() >= 400) p.errors.push(`${r.status()} ${r.url()}`); });
  await p.goto(base + PAGE); await p.waitForSelector('.title-menu li');
  return p;
}
const ready = async (p) => !(await p.$('.scene, .choice, .battle, .warroom')) && !!(await p.$('#status .endturn:not([disabled])'));
// 略過事件、戰報與抉擇（選第一項），直到可以下指令；遇到結局就停
async function settle(p) {
  for (let i = 0; i < 200; i++) {
    if (await p.$('.over-text') || await ready(p)) return;
    const c = await p.$('.choice li'); if (c) await c.click().catch(() => {}); else await p.keyboard.press('Escape');
    await p.waitForTimeout(120);
  }
  throw new Error('一直回不到可以下指令的狀態');
}
async function newGame(p, o = {}) {
  await p.click('.title-menu li:has-text("新遊戲")');
  await p.click(`.scard >> nth=${o.scenario === undefined ? WAR : o.scenario}`);
  await p.click(`.fcard:has-text("${o.nation}")`);
  if (o.mode) await p.click(`.seg button:has-text("${o.mode}")`);
  await p.click('.setup-win .start'); await p.waitForTimeout(1600);
  if (!o.keep) await settle(p);
}
async function endMonth(p) { const m = (await state(p)).month; await p.click('#status .endturn'); await p.waitForFunction((x) => TK.UI.state().month !== x || TK.UI.state().over, m); await settle(p); }
const cmd = (p, name) => p.click(`#cmd-win li:has-text("${name}")`);
const row = (p, n) => p.click(`#layer .win:last-child table tr:has(td) >> nth=${n || 0}`);
// 選一座城（直接用遊戲提供的測試入口，不依賴地圖座標）
const pickCity = (p, id) => p.evaluate((x) => TK.UI.select(x), id);

// WAR：第一個開局就在交戰的劇本（二戰的 1938 劇本開局是和平時期），一般功能都用它測
const SC = TK.SCENARIOS, WAR = SC.findIndex((s) => !s.factions.some((f) => f.calm)), main = SC[WAR].factions.find((f) => f.side && f.major), tests = [];
const only = (process.env.ONLY || '').split(',').filter(Boolean), [shard, shards] = (process.env.SHARD || '1/1').split('/').map(Number);
let order = 0;
const test = (name, fn) => { if ((!only.length || only.some((k) => name.includes(k))) && order++ % shards === shard - 1) tests.push([name, fn]); };

for (const mobile of [false, true]) {
  const who = mobile ? '手機' : '桌機';
  test(`${who}：從標題開局，事件演出後可以下指令`, async (b, base) => {
    const p = await open(b, base, mobile); await shot(p, who + '-標題');
    await newGame(p, { scenario: 0, nation: SC[0].factions.find((f) => f.side && f.major).name, keep: true });
    assert(await p.$('.scene'), '開局沒有演出事件'); await p.waitForTimeout(1200); await shot(p, who + '-事件');
    await settle(p); await shot(p, who + '-主畫面');
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(over <= 0, `橫向超出 ${over}px`);
    assert(await p.$$eval('#city-win img.face', (a) => a.length > 0 && a.every((i) => i.complete && i.naturalWidth)), '將領頭像沒有顯示');
    return p;
  });
  test(`${who}：內政、任命、徵兵、移動都能完成`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { nation: main.name, mode: '自由模式' });
    const s0 = await state(p), cap = Object.values(s0.generals).filter((g) => g.faction === main.id && g.status === 'active').reduce((m, g) => ((m[g.city] = (m[g.city] || 0) + 1), m), {}), id = Object.keys(cap).sort((a, c) => cap[c] - cap[a])[0];
    await pickCity(p, id);
    await cmd(p, await p.evaluate(() => TK.Engine.DEV.commerce.label)); await row(p); assert((await state(p)).cities[id].commerce > s0.cities[id].commerce, '工商業沒有上升');
    await cmd(p, '任命'); await p.click('#layer li >> text=/總督|鎮守/'); await row(p); assert((await state(p)).cities[id].governor, '總督沒有任命');
    await cmd(p, '徵兵'); await row(p); await p.click('#layer li:has-text("步兵") >> nth=0'); await p.click('#layer .btns >> text=決定'); await p.waitForTimeout(200);
    assert((await state(p)).cities[id].troops > s0.cities[id].troops, '兵力沒有增加');
    await cmd(p, '情報'); await p.click('#layer li >> text=/各[國方]一覽/'); await p.waitForTimeout(150); await shot(p, who + '-各國');
    return p;
  });
  test(`${who}：進攻並手動指揮一場戰鬥`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { nation: main.name, mode: '自由模式' });
    const from = await p.evaluate(() => { const S = TK.UI.state(), E = TK.Engine; const c = E.citiesOf(S, S.player).find((x) => E.officers(S, x.id).length && Object.entries(E.reach(S, x.id)).some(([t, v]) => !E.isSea(S, v, t))); c.troops = 90000; c.food = 99999; E.mixOf(c); for (const t of Object.keys(E.reach(S, c.id))) { S.cities[t].troops = Math.max(S.cities[t].troops, 15000); E.mixOf(S.cities[t]); } return c.id; }); // 守軍太少會一回合就結束，看不到演出
    await pickCity(p, from); await cmd(p, '進攻'); await p.waitForTimeout(150); await shot(p, who + '-選目標');
    const land = await p.evaluate(() => [...document.querySelectorAll('#layer table tr')].filter((r) => r.querySelector('td')).findIndex((r) => !r.textContent.includes('登陸')));
    await row(p, land); await p.click('#layer button:has-text("決定（已選") >> nth=-1'); await p.waitForTimeout(200); await shot(p, who + '-派兵');
    await p.click('#layer button:has-text("決定") >> nth=-1');
    await p.waitForSelector('.orders:not(.hidden) .obtn', { timeout: 15000 }); await shot(p, who + '-下令');
    await p.click('.obtn.o-assault'); await p.waitForTimeout(1800); await shot(p, who + '-戰鬥');
    // 演到一半點一下略過；如果剛好演完一段在等命令（機器慢時會遇到），就交給前線指揮官打完
    for (let i = 0; i < 40 && !(await p.$('.stamp:not(.hidden)')); i++) { const auto = await p.$('.orders:not(.hidden) .oauto'); await (auto || await p.$('.battle')).click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(100); }
    await p.waitForSelector('.stamp:not(.hidden)', { timeout: 5000 }); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await settle(p);
    return p;
  });
}
SC.forEach((sc, i) => test(`劇本「${sc.title}」：換月三次不出錯`, async (b, base) => {
  const p = await open(b, base); await newGame(p, { scenario: i, nation: sc.factions.filter((f) => f.side && f.major).pop().name });
  for (let k = 0; k < 3 && !(await p.$('.over-text')); k++) await endMonth(p);
  await shot(p, `劇本${sc.id}`); return p;
}));
if (game === 'ww2') for (const mobile of [false, true]) test(`${mobile ? '手機' : '桌機'}：和平時期不能進攻；慕尼黑拒絕割讓後開戰，亡國顯示評等`, async (b, base) => {
  const p = await open(b, base, mobile), who = mobile ? '手機' : '桌機'; await newGame(p, { scenario: 0, nation: '捷克', keep: true });
  for (let i = 0; i < 80 && !(await p.$('.choice li')); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
  await p.waitForTimeout(300); await shot(p, who + '-慕尼黑'); assert((await state(p)).factions.czech.calm, '開局應該還沒參戰');
  await p.click('.choice li:has-text("拒絕割讓")'); await settle(p); const s = await state(p);
  assert(!s.factions.czech.calm && !s.factions.germany.calm && s.factions.france.calm, '拒絕後應該只有捷克與德國開戰'); await shot(p, who + '-捷克開戰');
  await p.evaluate(() => { const S = TK.UI.state(); S.year = 1939; S.month = 8; TK.Engine.leaveWar(S, 'czech'); S.over = null; S.factions.czech.out = false; S.cities['布拉格'].owner = 'germany'; S.factions.czech.lost = 9; });
  await p.click('#status .endturn'); for (let i = 0; i < 150 && !(await p.$('.over-text')); i++) { if (await p.$('.battle, .scene')) await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  assert(/撐了 \d+ 個月/.test(await p.textContent('#layer')), '沒有顯示撐過的月數'); assert(/敵國城市/.test(await p.textContent('#cmd-win')), '亡國後，被佔的首都應標示為敵國城市'); await shot(p, who + '-亡國'); return p;
});
if (game === 'ww2') for (const mobile of [false, true]) test(`${mobile ? '手機' : '桌機'}：指揮室看局勢、聽參謀、回頭再看，選完才結束`, async (b, base) => {
  const p = await open(b, base, mobile), who = mobile ? '手機' : '桌機'; await newGame(p, { scenario: SC.findIndex((s) => s.id === '1940'), nation: '英國' });
  await p.evaluate(() => { const S = TK.UI.state(); for (const [id, o] of [['布魯塞爾', 'germany'], ['里爾', 'britain']]) { const c = S.cities[id]; Object.assign(c, { owner: o, troops: 300000, defense: 900, food: 1e6, gold: 1e6 }); c.mix = TK.Engine.scaleMix({ inf: 1 }, 300000); } S.flags.dunkirk = false; delete S.events_done.dunkirk; delete S.events_done.sickle; });
  await p.click('#status .endturn');
  for (let i = 0; i < 200 && !(await p.$('.warroom')); i++) { if (await p.$('.battle, .scene')) await p.keyboard.press('Escape'); else { const c = await p.$('.choice li'); if (c) await c.click().catch(() => {}); } await p.waitForTimeout(120); }
  assert(await p.$('.warroom'), '沒有進入指揮室'); await p.waitForTimeout(1500);
  assert(await p.$('.wr-intel .sure') && await p.$('.wr-intel .doubt'), '情報沒有標明可靠或未證實');
  const men = await p.$$('.wr-man'), says = new Set(); assert(men.length >= 3, '參謀太少');
  for (const m of men) { await m.click(); says.add(await p.textContent('.wr-pick b')); } assert(says.size > 1, '參謀的主張都一樣'); await p.waitForTimeout(900); if (mobile) await p.$eval('.warroom', (e) => e.scrollTo(0, 0)); await p.waitForTimeout(200); await shot(p, who + '-指揮室');
  if (mobile) assert(await p.evaluate(() => document.querySelector('.wr-pick').getBoundingClientRect().bottom <= document.querySelector('.wr-go').getBoundingClientRect().top), '手機上地圖和參謀的主張應該在同一個畫面');
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector('.warroom').scrollWidth - document.querySelector('.warroom').clientWidth)); assert(over <= 0, `橫向超出 ${over}px`);
  assert(await p.$$eval('.wr-face', (a) => a.every((i) => i.complete && i.naturalWidth)), '參謀頭像沒有顯示');
  await p.click('.wr-go'); await p.waitForTimeout(200); await shot(p, who + '-指揮室抉擇'); await p.click('.choice li:has-text("回指揮室")'); await p.waitForTimeout(150); assert(!(await p.$('.choice')) && await p.$('.warroom'), '沒有回到指揮室');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.keyboard.press('Escape'); await p.waitForTimeout(150); assert(!(await p.$('.choice')), '在選項按 Esc 應該回到指揮室'); await p.keyboard.press('Escape'); await p.click('.choice li:has-text("全員撤回英國")'); await settle(p); const s = await state(p);
  assert(!(await p.$('.warroom')) && s.flags.dynamo && s.cities['里爾'].owner === 'france', '抉擇沒有生效'); return p;
});
if (game === 'ww2') for (const mobile of [false, true]) test(`${mobile ? '手機' : '桌機'}：戰後檢討依時間看經過、三頁內容、可以重看`, async (b, base) => {
  const p = await open(b, base, mobile), who = mobile ? '手機' : '桌機'; await newGame(p, { scenario: SC.findIndex((s) => s.id === '1940'), nation: '英國' });
  await p.evaluate(() => { const S = TK.UI.state(), E = TK.Engine; S.events_done.dunkirk = E.ymOf(S); S.flags.dunkirk = true; S.choices = ['dunkirk']; TK.Events.choose(S, 'dunkirk', 1); });
  await p.click('#status .endturn');
  for (let i = 0; i < 200 && !(await p.$('.review')); i++) { if (await p.$('.battle, .scene')) await p.keyboard.press('Escape'); else { const c = await p.$('.choice li'); if (c) await c.click().catch(() => {}); } await p.waitForTimeout(120); }
  assert(await p.$('.review'), '戰役打完沒有檢討'); await p.waitForTimeout(1600); await shot(p, who + '-檢討決定');
  assert(/往南突圍[\s\S]*發電機行動/.test(await p.textContent('.rv-vs')) && await p.$('.rv-card em.diff'), '沒有對照你的選擇與史實');
  const steps = await p.$$('.rv-dot'), first = await p.textContent('.rv-text'); for (let i = 1; i < steps.length; i++) await p.click('.rv-next'); await p.waitForTimeout(300);
  assert(await p.textContent('.rv-text') !== first && await p.$('.rv-next.off'), '沒有走完史實經過');
  await p.click('.rv-tab:has-text("不知道")'); assert(await p.$('.rv-doubt') && await p.$('.rv-card.secret'), '沒有公布當時不知道的事'); await p.waitForTimeout(200); await shot(p, who + '-檢討不知道');
  await p.click('.rv-tab:has-text("如果")'); await p.click('.rv-if'); await p.waitForTimeout(1300); assert(await p.$('.rv-if.on') && /你選了這條路/.test(await p.textContent('.rv-page')), '沒有標出你選的路'); await shot(p, who + '-檢討如果');
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector('.review').scrollWidth - document.querySelector('.review').clientWidth)); assert(over <= 0, `橫向超出 ${over}px`);
  await p.click('.review .wr-go'); await settle(p); assert(!(await p.$('.review')) && (await state(p)).reviewed.dunkirk, '檢討沒有結束');
  await cmd(p, '情報'); await p.click('#layer li:has-text("戰後檢討")'); await p.waitForTimeout(300); assert(await p.$('.review'), '不能重看'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); assert(await ready(p), '重看之後回不去'); return p;
});
if (game === 'ww2') test('指揮室：阿登的戰線沒推到比利時就只有抉擇視窗；推到了才進指揮室', async (b, base) => {
  const p = await open(b, base, false), go = async (allied) => {
    await newGame(p, { scenario: SC.findIndex((s) => s.id === '1944'), nation: '德國' });
    await p.evaluate((allied) => { const S = TK.UI.state(); Object.assign(S, { year: 1944, month: 11, choices: [] }); delete S.events_done.bulge; for (const c of Object.values(S.cities)) { c.troops = 90000; c.mix = TK.Engine.scaleMix({ inf: 1 }, 90000); c.food = 1e6; c.gold = 1e6; c.defense = 900; } for (const id of TK.BRIEFINGS.bulge.when[1]) S.cities[id].owner = allied ? 'britain' : 'germany'; }, allied);
    await p.click('#status .endturn');
    const seen = () => p.evaluate(() => !!document.querySelector('.warroom') || /孤注一擲/.test((document.querySelector('.choice') || {}).textContent || ''));
    for (let i = 0; i < 250 && !(await seen()); i++) { if (await p.$('.battle, .scene')) await p.keyboard.press('Escape'); else { const c = await p.$('.choice li'); if (c) await c.click().catch(() => {}); } await p.waitForTimeout(100); }
    await p.waitForTimeout(300); return p.evaluate(() => { const w = document.querySelector('.warroom'); return w ? w.querySelector('h2').textContent : document.querySelector('.choice') ? '只有抉擇' : '什麼都沒有'; });
  };
  let r = await go(false); assert(r === '只有抉擇', `戰線還沒到：${r}`); await p.reload(); await p.waitForSelector('.title-menu li'); r = await go(true); assert(r === '阿登的大霧', `戰線到了：${r}`); await shot(p, '桌機-阿登指揮室'); return p;
});
if (game === 'ww2') for (const mobile of [false, true]) test(`${mobile ? '手機' : '桌機'}：有任務的劇本，狀態列看得到任務，結局照任務評等 #72`, async (b, base) => {
  const p = await open(b, base, mobile), who = mobile ? '手機' : '桌機'; await newGame(p, { scenario: SC.findIndex((s) => s.id === 'leyte'), nation: '澳洲' });
  await p.click(mobile ? '#status .goal' : '#status .chip-s:has-text("任務 0／2")'); await p.waitForSelector('#layer li:has-text("馬尼拉・還沒拿下")'); await p.waitForTimeout(200); await shot(p, who + '-任務');
  await p.click('#layer li:has-text("馬尼拉")'); await p.waitForTimeout(200); assert(!await p.$('#layer .win') && (await p.textContent('#app, body')).includes('馬尼拉'), '選了目標沒有關閉');
  await p.evaluate(() => { const s = TK.UI.state(); s.cities['馬尼拉'].owner = 'australia'; [s.year, s.month] = s.limit; if (--s.month < 1) { s.month = 12; s.year--; } });
  await p.click('#status .endturn'); for (let i = 0; i < 60 && !await p.$('.over-text'); i++) { await settle(p); await p.waitForTimeout(150); }
  const t = await p.textContent('.over-text'); assert(/馬尼拉拿下了、峇里巴板沒有拿下。評等：乙等/.test(t), '結局沒有照任務評等：' + t); await shot(p, who + '-任務結局'); assert(!p.errors.length, p.errors.join()); await p.context().close();
});
test('外交：援助中立國', async (b, base) => {
  const i = SC.findIndex((s) => s.factions.some((f) => !f.side)); if (i < 0) return null;
  const p = await open(b, base); await newGame(p, { scenario: i, nation: SC[i].factions.find((f) => f.side && f.major).name, mode: '自由模式' });
  await cmd(p, '外交'); await p.waitForTimeout(150); await shot(p, '外交'); await row(p); await p.click('#layer li:has-text("援助")'); await row(p);
  await p.click('#layer button:has-text("決定") >> nth=-1'); await p.waitForTimeout(200);
  assert(Object.keys((await state(p)).relations).length > 0, '友好度沒有變化'); return p;
});
if (game === 'usa') for (const mobile of [false, true]) { const who = mobile ? '手機' : '桌機', at = (id) => SC.findIndex((x) => x.id === id);
  test(`${who}：拓荒開墾、建州事件多一顆星、購地選單`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { scenario: at('1803'), nation: '美國' }); const n = await p.evaluate(() => TK.USA.stars(TK.UI.state()));
    await pickCity(p, '底特律'); await p.evaluate(() => { const S = TK.UI.state(), c = S.cities['底特律']; c.gold = 3000; TK.Engine.officers(S, '華盛頓')[1].city = c.id; TK.UI.select(c.id); });
    await p.waitForTimeout(200); await shot(p, who + '-準州'); await cmd(p, '拓荒'); await p.waitForTimeout(200); await shot(p, who + '-拓荒'); const m0 = (await state(p)).cities['底特律'].settle;
    if (await p.$('#layer li:has-text("開墾")')) await p.click('#layer li:has-text("開墾")'); await row(p); await p.click('#layer button:has-text("決定") >> nth=-1', { timeout: 1500 }).catch(() => {}); await p.waitForTimeout(400);
    assert((await state(p)).cities['底特律'].settle > m0, '建州進度沒有上升'); await settle(p);
    await p.evaluate(() => { const c = TK.UI.state().cities['底特律']; c.settle = 100; c.order = 90; }); await p.click('#status .endturn');
    for (let i = 0; i < 200 && !(await p.$('.scene:has-text("加入")')); i++) { if (await p.$('.choice li')) await p.click('.choice li'); else if (await p.$('.scene, .battle')) await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
    await p.waitForTimeout(600); await shot(p, who + '-建州'); await settle(p); assert(await p.evaluate(() => TK.USA.stars(TK.UI.state())) === n + 1, '國旗沒有多一顆星');
    await cmd(p, '外交'); await p.waitForTimeout(150); await p.click('#layer tr:has-text("西班牙")'); await p.waitForTimeout(200); await shot(p, who + '-購地'); assert(await p.$('#layer li:has-text("購")'), '外交選單沒有購地'); return p;
  });
  test(`${who}：原住民勢力可以舉行大會，1866 地圖顯示小圖`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { scenario: at('1866'), nation: '拉科塔' }); await pickCity(p, '黑山'); await p.waitForTimeout(200); await shot(p, who + '-拉科塔');
    await p.evaluate(() => { const S = TK.UI.state(); S.cities['黑山'].gold = 900; TK.UI.select('黑山'); }); await cmd(p, '各部大會'); await p.waitForTimeout(200); await row(p); await p.waitForTimeout(400);
    if (await p.$('#layer button:has-text("決定")')) await p.click('#layer button:has-text("決定") >> nth=-1'); await p.waitForTimeout(300); assert((await state(p)).meter.lakota > 0, '團結度沒有上升'); return p;
  });
}
if (game === 'mongol') for (const mobile of [false, true]) { const who = mobile ? '手機' : '桌機';
  test(`${who}：攻金可以設驛站，補給標示恢復`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { scenario: 1, nation: '蒙古', mode: '自由模式' });
    await p.evaluate(() => { const S = TK.UI.state(); for (const id of ['桓州', '撫州', '宣德州', '居庸關', '中都', '河間府', '大名府']) { S.cities[id].owner = 'mongol'; S.cities[id].governor = null; } for (const g of Object.values(S.generals)) if (S.cities[g.city] && g.faction === 'jin' && S.cities[g.city].owner === 'mongol') g.city = '開封府'; const c = S.cities['大名府']; c.gold = 1000; Object.values(S.generals).find((g) => g.name === '木華黎').city = c.id; TK.UI.select(c.id); });
    await p.waitForTimeout(200); assert(/補給 \d+%/.test(await p.textContent('body')), '沒有標出補給'); await shot(p, who + '-補給'); await cmd(p, '驛站'); await p.waitForTimeout(200); await row(p); await p.waitForTimeout(300);
    if (await p.$('#layer button:has-text("決定")')) await p.click('#layer button:has-text("決定") >> nth=-1'); await p.waitForTimeout(300); assert((await state(p)).cities['大名府'].yam, '驛站沒有設好'); return p;
  });
  test(`${who}：大宴提高眾望，勸降選單說明原因`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { scenario: 0, nation: '蒙古', mode: '自由模式' }); await pickCity(p, '桑沽兒河'); const v = (await state(p)).renown.mongol;
    await cmd(p, '大宴'); await p.waitForTimeout(200); await row(p); await p.waitForTimeout(300); if (await p.$('#layer button:has-text("決定")')) await p.click('#layer button:has-text("決定") >> nth=-1'); await p.waitForTimeout(300);
    assert((await state(p)).renown.mongol > v, '眾望沒有上升'); await settle(p);
    await p.evaluate(() => { const S = TK.UI.state(), E = TK.Engine, t = S.cities['迭里溫'], c = S.cities['桑沽兒河']; c.troops = 40000; c.mix = null; t.troops = 5000; t.mix = null; t.order = 20; TK.UI.select(c.id); });
    await cmd(p, '勸降'); await p.waitForTimeout(250); await shot(p, who + '-勸降'); await p.click('#layer li:has-text("勸降迭里溫")'); await p.waitForTimeout(200); await shot(p, who + '-勸降使者'); assert(/成功率|附近我軍/.test(await p.textContent('#layer')), '沒有說明'); return p;
  });
}
if (game === 'russia') for (const mobile of [false, true]) { const who = mobile ? '手機' : '桌機';
  test(`${who}：改革選單說明沒有出海口的原因，推行後戰力上升；襲擾看得到成功率`, async (b, base) => {
    const p = await open(b, base, mobile); await newGame(p, { scenario: 2, nation: '俄羅斯', mode: '自由模式' }); await p.evaluate(() => { TK.UI.state().cities['莫斯科'].gold = 9000; TK.UI.select('莫斯科'); });
    await cmd(p, '改革'); await p.waitForTimeout(250); await shot(p, who + '-改革'); await p.click('#layer li:has-text("新式陸軍")'); await p.waitForTimeout(200); await row(p); await p.waitForTimeout(300); if (await p.$('#layer button:has-text("決定")')) await p.click('#layer button:has-text("決定") >> nth=-1'); await p.waitForTimeout(300);
    assert((await state(p)).reform.russia.army === 1, '改革沒有推行'); await settle(p); await p.evaluate(() => TK.UI.select('諾夫哥羅德'));
    await cmd(p, '襲擾'); await p.waitForTimeout(250); await p.click('#layer li:has-text("襲擾納爾瓦")'); await p.waitForTimeout(250); await shot(p, who + '-襲擾'); assert(/成功率|補給線/.test(await p.textContent('#layer')), '沒有說明'); return p;
  });
}
test('讀檔續玩：抉擇做到一半重新整理，讀檔後補問；做完就存檔，不再重問 #67', async (b, base) => {
  const p = await open(b, base); await newGame(p, { nation: main.name }); await endMonth(p);
  const id = await p.evaluate((g) => {
    const S = TK.UI.state(), now = TK.Engine.ymOf(S), evs = (TK.scenarioById(S.scenario).events || []).filter((e) => e.choices), ev = evs.find((e) => e.chooser === S.player) || evs[0], old = evs.find((e) => e !== ev);
    const d = JSON.parse(JSON.stringify(S)); d.choices = [old && old.id, ev.id].filter(Boolean); d.events_done[ev.id] = now; if (old) d.events_done[old.id] = now - 30;
    localStorage.setItem(g + '.auto.v1', JSON.stringify(d)); return ev.id;
  }, game);
  const go = async () => { await p.reload(); await p.waitForSelector('.title-menu li'); await p.click('.title-menu li:has-text("繼續遊戲")'); };
  const until = async (sel) => { for (let i = 0; i < 120 && !(await p.$(sel)); i++) { if (await p.$('.scene')) await p.keyboard.press('Escape'); else if (await p.$('.warroom .wr-go')) await p.click('.warroom .wr-go').catch(() => {}); await p.waitForTimeout(150); } assert(await p.$(sel), `讀檔後沒有接上抉擇 ${id}`); };
  await go(); await until('#layer .choice li'); await p.click('#layer .choice li >> nth=0'); await until('#status .endturn:not([disabled])');
  assert(await p.evaluate((g) => JSON.parse(localStorage.getItem(g + '.auto.v1')).choices.length === 0, game), '抉擇做完沒有存檔');
  await go(); await p.waitForSelector('#status .endturn:not([disabled])'); await p.waitForTimeout(400); assert(!(await p.$('#layer .choice')), '做過的抉擇又問一次'); return p;
});
test('結局：主要敵國全部退出就顯示勝利；讀檔可以接續', async (b, base) => {
  const p = await open(b, base); await newGame(p, { nation: main.name, mode: '自由模式' }); await endMonth(p);
  const before = await state(p); await p.reload(); await p.waitForSelector('.title-menu li'); await p.click('.title-menu li:has-text("繼續遊戲")'); await p.waitForTimeout(300);
  const after = await state(p); assert(before.year === after.year && before.month === after.month, '自動存檔沒有接上');
  await p.evaluate(() => { const S = TK.UI.state(), E = TK.Engine; for (const f of Object.values(S.factions)) if (f.major && E.enemies(S, f.id, S.player)) E.leaveWar(S, f.id); });
  await p.click('#status .endturn'); await p.waitForTimeout(300);
  // 只在戰鬥或演出開著時按 Esc，免得把剛跳出的勝利視窗也關掉
  for (let i = 0; i < 150 && !(await p.$('.over-text')); i++) { if (await p.$('.battle, .scene')) await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  assert(await p.evaluate(() => TK.UI.state().over.result === "win"), "沒有獲勝"); assert(/勝利|甲等/.test(await p.textContent('#layer')), '沒有顯示勝利'); await shot(p, '勝利'); return p;
});

(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}`, browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of tests) {
    const t = Date.now(); let p;
    try { p = await fn(browser, base); if (p) assert(!p.errors.length, '網頁錯誤：' + p.errors.slice(0, 3).join('｜')); console.log(`  ✓ ${name}（${((Date.now() - t) / 1000).toFixed(0)} 秒）`); }
    catch (e) { failed++; console.log(`  ✗ ${name}\n    ${e.message.split('\n').slice(0, 4).join(' ')}`); const pages = browser.contexts().flatMap((c) => c.pages()); if (pages.length) await pages[pages.length - 1].screenshot({ path: path.join(SHOTS, `${game}-失敗-${name.replace(/[^\p{L}\d]+/gu, '')}.png`) }).catch(() => {}); }
    for (const c of browser.contexts()) await c.close();
  }
  console.log(failed ? `${failed}／${tests.length} 項失敗` : `畫面測試全部通過（${tests.length} 項）`);
  await browser.close(); srv.close(); process.exitCode = failed ? 1 : 0;
})();
