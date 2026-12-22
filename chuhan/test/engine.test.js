// 楚漢相爭：規則與劇本測試。執行：node chuhan/test/engine.test.js
'use strict';
const assert = require('assert');
const path = require('path');
for (const f of ['tuning.js', 'data.js', 'scenarios.js', 'engine.js', 'treasures.js', 'ai.js', 'diplomacy.js', 'events.js', 'bios.js']) require(path.join(__dirname, '..', 'js', f));
const E = TK.Engine, D = TK.Diplomacy, EV = TK.Events;
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('ok  -', name); } catch (e) { console.error('FAIL-', name); throw e; } }
const use = (id) => { TK.SCENARIO = TK.scenarioById(id); };
const jump = (s, y, m) => { s.year = y; s.month = m; };

test('被俘的君主：不能登用；斬首後由繼承人接任，釋放則回到本國；月底一定會被處置', () => {
  use('-206');
  const s = E.newGame(null, 31);
  const fids = Object.keys(s.factions).filter((id) => { const f = s.factions[id]; return f.alive && !f.npc && !f.dormant && f.side !== 'axis' && E.citiesOf(s, id).length; });
  const [a, b] = fids;
  s.player = a;
  const ruler = s.generals[s.factions[b].ruler];
  const capture = () => {
    const city = E.citiesOf(s, a)[0];
    Object.assign(ruler, { status: 'prisoner', formerFaction: b, faction: null, city: city.id });
    return city;
  };
  let city = capture();
  assert.deepStrictEqual(E.capturedRulers(s, a).map((g) => g.name), [ruler.name]);
  const rec = E.generalsIn(s, city.id, (g) => g.status === 'active' && g.faction === a)[0];
  if (rec) assert(!E.exec(s, a, { type: 'recruit', city: city.id, general: rec.id, target: ruler.id }).ok, '君主不能登用');
  assert(E.exec(s, a, { type: 'release', city: city.id, target: ruler.id }).ok);
  assert.strictEqual(ruler.status, 'active');
  assert.strictEqual(ruler.faction, b);
  assert.strictEqual(s.cities[ruler.city].owner, b, '釋放後回到本國的城');
  city = capture();
  assert(E.exec(s, a, { type: 'execute', city: city.id, target: ruler.id }).ok);
  assert.strictEqual(ruler.status, 'dead');
  assert.notStrictEqual(s.factions[b].ruler, ruler.name, '斬首後換人');
  const s2 = E.newGame(null, 32);
  const r2 = s2.generals[s2.factions[b].ruler];
  Object.assign(r2, { status: 'prisoner', formerFaction: b, faction: null, city: E.citiesOf(s2, a)[0].id });
  E.monthEnd(s2);
  assert.strictEqual(E.capturedRulers(s2, a).length, 0, '月底一定會被處置');
});

test('劇本：兩個劇本都能開局，每個勢力有君主與城，AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['-210', '-207', '-206', '-205', '-202']);
  for (const sc of TK.SCENARIOS) {
    TK.SCENARIO = sc;
    const s = E.newGame(null, 7);
    for (const f of Object.values(s.factions)) {
      if (f.dormant) { assert(s.generals[f.ruler].status === 'reserve', `${f.name} 未起兵`); continue; }
      assert(E.citiesOf(s, f.id).length > 0, `${sc.title} ${f.name}`);
      assert(s.generals[f.ruler].ruler);
    }
    for (let i = 0; i < 60 && !s.over; i++) E.endTurn(s);
    for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && c.troops >= 0);
  }
});

test('沙丘之變：始皇駕崩改立胡亥；各路義軍依史實時間起兵，義軍彼此休戰；選未起兵的勢力開局即起兵', () => {
  use('-210');
  const s = E.newGame(null, 11);
  assert(!s.factions.han.alive && s.factions.han.dormant && s.generals.劉邦.status === 'reserve');
  assert(Object.values(s.cities).every((c) => c.owner === 'qin'));
  const seen = {};
  for (let i = 0; i < 20 && !s.over; i++) {
    for (const ev of E.endTurn(s)) seen[ev.id] = `${s.year}/${s.month}`;
    if (s.year === -209 && s.month === 10) {
      for (const f of ['zhangchu', 'han', 'chu', 'zhao', 'qi', 'yan']) assert(!s.factions[f].dormant, `${f} 應已起兵`);
      assert.strictEqual(s.generals.劉邦.faction, 'han');
      assert(['truce', 'alliance'].includes(TK.Diplomacy.stateOf(s, 'han', 'chu')), '義軍休戰');
      assert.strictEqual(TK.Diplomacy.stateOf(s, 'han', 'qin'), 'war');
    }
  }
  assert(seen.shaqiu && seen.dazexiang && seen.peigong && seen.kuaiji, JSON.stringify(seen));
  assert.strictEqual(s.factions.qin.ruler, '胡亥');
  assert.strictEqual(s.generals.扶蘇.status, 'dead');
  // 玩家選沛公：開局即在沛起兵
  const p = E.newGame('han', 3);
  assert(p.factions.han.alive && !p.factions.han.dormant && p.cities.沛.owner === 'han' && !p.over);
  assert.strictEqual(p.generals.樊噲.city, '沛');
  E.endTurn(p);
  assert(!p.over);
  // 秦由玩家操作時，沙丘之變可選迎立扶蘇
  const q = E.newGame('qin', 3);
  TK.Events.run(q);
  assert.deepStrictEqual(q.choices, ['shaqiu']);
  TK.Events.choose(q, 'shaqiu', 1);
  assert.strictEqual(q.factions.qin.ruler, '扶蘇');
  assert.strictEqual(q.generals.趙高.status, 'dead');
  assert.strictEqual(q.generals.蒙恬.status, 'active');
});

test('鉅鹿之戰：破釜沉舟、章邯降楚；沛公入咸陽後鴻門宴（玩家扮演楚可選誅殺沛公）；放走則分封、改稱漢', () => {
  use('-207');
  const s = E.newGame('han', 5);
  for (let i = 0; i < 3; i++) E.endTurn(s);
  assert.strictEqual(s.generals.王離.status, 'dead');
  assert(s.events_done.polu !== undefined);
  // 沛公入咸陽 → 鴻門宴（電腦楚照史實放走）→ 分封
  Object.assign(s, { year: -207, month: 10 });
  s.cities.咸陽.owner = 'han';
  TK.Events.run(s);
  assert(s.events_done.hongmen !== undefined);
  assert.strictEqual(s.cities.咸陽.owner, 'chu');
  assert.strictEqual(s.generals.劉邦.status, 'active');
  E.endTurn(s);
  assert.strictEqual(s.factions.han.name, '漢');
  assert.strictEqual(s.factions.chu.name, '西楚');
  // 玩家扮演楚：可以在宴上除掉劉邦
  const c = E.newGame('chu', 5);
  Object.assign(c, { year: -207, month: 10 });
  c.cities.咸陽.owner = 'han';
  TK.Events.run(c);
  assert(c.choices.includes('hongmen'));
  TK.Events.choose(c, 'hongmen', 1);
  assert.strictEqual(c.generals.劉邦.status, 'dead');
  assert(c.factions.han.alive && c.factions.han.ruler !== '劉邦');
  assert.strictEqual(TK.Diplomacy.stateOf(c, 'han', 'chu'), 'war');
});

test('年份：西元前以「前」顯示，跨年遞減', () => {
  use('-206');
  const s = E.newGame('han', 1);
  assert.strictEqual(E.dateStr(s), '前206年4月');
  for (let i = 0; i < 9; i++) E.monthEnd(s);
  assert.strictEqual(E.dateStr(s), '前205年1月');
});

test('韓信：能力與特技「兵仙」，兵力劣勢時觸發背水一戰', () => {
  use('-205');
  const s = E.newGame('han', 2);
  const x = s.generals['韓信'];
  assert.strictEqual(x.lead, 100);
  assert.strictEqual(x.skill, '兵仙');
  s.cities['櫟陽'].troops = 40000;
  s.cities['安邑'].troops = 45000;
  const r = E.exec(s, 'han', { type: 'attack', city: '櫟陽', general: '韓信', generals: ['韓信', '曹參', '灌嬰'], target: '安邑', troops: 30000 });
  assert(r.ok);
  assert(r.battle.lines.some((l) => l.includes('背水一戰')));
});

test('韓信的勝率明顯高於一般將領', () => {
  use('-205');
  let win = 0, base = 0;
  for (let i = 0; i < 40; i++) {
    for (const [cmd, gens] of [['韓信', ['韓信']], ['盧綰', ['盧綰']]]) {
      const s = E.newGame('han', 100 + i);
      const home = s.cities['櫟陽'];
      s.generals[cmd].city = '櫟陽';
      home.troops = 40000; s.cities['安邑'].troops = 30000;
      const r = E.exec(s, 'han', { type: 'attack', city: '櫟陽', general: cmd, generals: gens, target: '安邑', troops: 30000 });
      if (r.battle.result === 'win') { if (cmd === '韓信') win++; else base++; }
    }
  }
  assert(win > base + 10, `韓信 ${win}/40，盧綰 ${base}/40`);
});

test('韓信北伐：木罌渡河 → 背水一戰 → 廣武君 → 燕國歸降 → 濰水之戰', () => {
  use('-205');
  const s = E.newGame('han', 3);
  jump(s, -205, 9);
  assert(EV.run(s).some((e) => e.id === 'mufou'));
  s.cities['安邑'].owner = 'han'; s.cities['晉陽'].owner = 'han';
  for (const g of Object.values(s.generals)) if (g.faction === 'wei' || g.faction === 'dai') { g.status = 'free'; g.faction = null; }
  s.factions.wei.alive = false; s.factions.dai.alive = false;
  jump(s, -204, 10);
  assert(EV.run(s).some((e) => e.id === 'beishui'));
  assert.strictEqual(s.generals['陳餘'].status, 'dead');
  s.cities['邯鄲'].owner = 'han';
  jump(s, -204, 12);
  const ids = EV.run(s).map((e) => e.id);
  assert(ids.includes('guangwu') && ids.includes('yan_surrender'), ids.join(','));
  assert.strictEqual(s.generals['李左車'].faction, 'han');
  assert(!s.factions.yan.alive);
  assert.strictEqual(s.cities['薊'].owner, 'han');
  s.cities['鉅鹿'].owner = 'han';
  jump(s, -203, 10);
  assert(EV.run(s).some((e) => e.id === 'weishui'));
  assert.strictEqual(s.generals['龍且'].status, 'dead');
});

test('漢王之國：鴻門宴、拜將開場，八月暗渡陳倉', () => {
  use('-206');
  const s = E.newGame('han', 4);
  const ids = EV.run(s).map((e) => e.id);
  assert(ids.includes('hongmen') && ids.includes('baijiang'));
  jump(s, -206, 8);
  const before = s.cities['廢丘'].troops;
  assert(EV.run(s).some((e) => e.id === 'chencang'));
  assert(s.cities['廢丘'].troops < before);
  assert.strictEqual(D.stateOf(s, 'han', 'yong'), 'war');
});

test('三國的歷史事件不會出現在楚漢劇本', () => {
  use('-206');
  const s = E.newGame('han', 5);
  for (let i = 0; i < 24; i++) { const f = E.endTurn(s); assert(!f.some((e) => ['coalition', 'oath', 'three_visits'].includes(e.id))); }
});

test('截斷糧道：燒掉敵城軍糧；彭越（游擊）燒得更多、更不容易被抓', () => {
  use('-205');
  let burnP = 0, burnX = 0, caughtP = 0, caughtX = 0;
  for (let i = 0; i < 40; i++) {
    for (const who of ['彭越', '盧綰']) {
      const s = E.newGame('han', 200 + i);
      const g = s.generals[who];
      Object.assign(g, { faction: 'han', status: 'active', city: '滎陽', hidden: false, acted: false });
      s.cities['定陶'].food = 50000;
      const r = E.exec(s, 'han', { type: 'raid', city: '滎陽', general: who, target: '定陶' });
      assert(r.ok, r.msg);
      const burned = 50000 - s.cities['定陶'].food;
      if (who === '彭越') { burnP += burned; if (g.status === 'prisoner') caughtP++; } else { burnX += burned; if (g.status === 'prisoner') caughtX++; }
    }
  }
  assert(burnP > burnX * 1.3, `彭越燒 ${burnP}，盧綰燒 ${burnX}`);
  assert(caughtP < caughtX, `被擒 彭越 ${caughtP}／盧綰 ${caughtX}`);
});

test('封王：忠誠全滿並兼任太守；野心大的王忠誠會下降，太低時可能自立', () => {
  use('-205');
  const s = E.newGame('han', 300);
  const r = E.exec(s, 'han', { type: 'enfeoff', city: '櫟陽', target: '韓信' });
  assert(r.ok, r.msg);
  const x = s.generals['韓信'];
  assert.strictEqual(x.king, '櫟陽');
  assert.strictEqual(x.loyalty, 100);
  assert.strictEqual(E.governorOf(s, s.cities['櫟陽']), x);
  assert(!E.exec(s, 'han', { type: 'enfeoff', city: '櫟陽', target: '曹參' }).ok, '一城只能封一王');
  E.monthEnd(s);
  assert.strictEqual(x.loyalty, 99, '韓信野心大，忠誠每月 -1');
  x.loyalty = 10;
  for (let i = 0; i < 24 && x.faction === 'han'; i++) E.monthEnd(s);
  assert.notStrictEqual(x.faction, 'han', '忠誠過低應會自立');
  assert(x.ruler && s.cities['櫟陽'].owner === x.faction && x.city === '櫟陽');
  assert.strictEqual(D.stateOf(s, 'han', x.faction), 'war');
  // 不跟隨的武將不能留在已自立的城
  for (const g of Object.values(s.generals)) if (g.status === 'active' && g.city === '櫟陽') assert.strictEqual(g.faction, x.faction, g.name);
});

test('反間計：陳平離間范增，成功時罷去軍師、忠誠過低就離開（范增背疽發作）', () => {
  use('-205');
  let success = 0;
  for (let i = 0; i < 30; i++) {
    const s = E.newGame('han', 400 + i);
    s.cities['滎陽'].gold = 5000;
    const fz = s.generals['范增'];
    fz.loyalty = 70;
    const r = E.exec(s, 'han', { type: 'discord', city: '滎陽', general: '陳平', target: '范增' });
    assert(r.ok, r.msg);
    if (fz.loyalty < 70) {
      success++;
      assert.strictEqual(E.strategistOf(s, 'chu'), null, '范增應被罷去軍師');
      assert.strictEqual(fz.status, 'dead', '忠誠 35 以下，范增離去而死');
    }
  }
  assert(success >= 15, `陳平成功 ${success}/30`);
});

test('垓下之戰：四面楚歌；楚由電腦控制時項羽烏江自刎、楚地歸漢', () => {
  use('-202');
  const s = E.newGame('han', 500);
  assert(EV.run(s).some((e) => e.id === 'simian'));
  s.cities['垓下'].owner = 'han';
  s.generals['項羽'].city = '烏江';
  const fired = EV.run(s).map((e) => e.id);
  assert(fired.includes('wujiang'));
  assert.strictEqual(s.generals['項羽'].status, 'dead');
  assert(!s.factions.chu.alive);
  assert.strictEqual(s.cities['吳'].owner, 'han');
});

test('垓下之戰：玩家扮演楚時由玩家抉擇；選渡江則退到江東', () => {
  use('-202');
  const s = E.newGame('chu', 501);
  EV.run(s);
  s.cities['垓下'].owner = 'han';
  s.generals['項羽'].city = '烏江';
  EV.run(s);
  assert.deepStrictEqual(s.choices, ['wujiang']);
  assert.strictEqual(s.generals['項羽'].status, 'active', '還沒選之前不會死');
  const c = EV.choose(s, 'wujiang', 0);
  assert.strictEqual(c.label, '渡江・捲土重來');
  assert.strictEqual(s.generals['項羽'].city, '吳');
  assert(s.factions.chu.alive);
  assert.deepStrictEqual(s.choices, []);
});

test('難易度：容易時玩家收入較多、電腦較少；困難時電腦收入較高', () => {
  use('-205');
  const inc = (d) => {
    const s = E.newGame('han', 90, 'free', d);
    const p0 = s.cities['櫟陽'].gold, a0 = s.cities['彭城'].gold;
    E.monthEnd(s);
    return { p: s.cities['櫟陽'].gold - p0, a: s.cities['彭城'].gold - a0 };
  };
  const e = inc('easy'), n = inc('normal'), h = inc('hard');
  assert(e.p > n.p && n.p === h.p, `玩家 ${e.p}/${n.p}/${h.p}`);
  assert(e.a < n.a && n.a < h.a, `電腦 ${e.a}/${n.a}/${h.a}`);
});

test('列傳：每一篇都對應到劇本中的武將，且欄位完整', () => {
  const names = new Set();
  for (const sc of TK.SCENARIOS) for (const g of sc.generals || []) names.add(g.name);
  for (const [n, b] of Object.entries(TK.BIOS)) {
    assert(names.has(n), `列傳 ${n} 不在任何劇本`);
    assert(b.bio && b.bio.length > 20 && b.life !== undefined && b.home, `列傳 ${n} 欄位不完整`);
  }
});

test('寶物：每件寶物至少在一個劇本登場；持有人在世；被俘歸對方君主；去世傳給君主；搜索找得到；效果算進單挑與戰力', () => {
  const TR = TK.Treasures;
  const seen = new Set();
  for (const sc of TK.SCENARIOS) {
    TK.SCENARIO = sc;
    const s = E.newGame(null, 11);
    for (const t of TR.LIST) {
      const g = TR.holderOf(s, t.name), at = TR.placeOf(s, t.name);
      if (g) { assert(g.status !== 'dead', `${sc.title}：${t.name}的持有人${g.name}已去世`); seen.add(t.name); }
      if (at) { assert(s.cities[at], `${t.name}放在不存在的城 ${at}`); seen.add(t.name); }
      assert(!(g && at), `${t.name}同時有人持有又在城中`);
    }
  }
  const miss = TR.LIST.filter((t) => !seen.has(t.name)).map((t) => t.name);
  assert(!miss.length, `沒有在任何劇本登場的寶物：${miss}`);
  // 找一個有人持有寶物的劇本來測流轉
  let s, g, item;
  for (const sc of TK.SCENARIOS.slice().reverse()) { // 後期劇本的勢力都已起兵
    TK.SCENARIO = sc; s = E.newGame(null, 12);
    g = Object.values(s.generals).find((x) => x.status === 'active' && !x.ruler && (x.items || []).length);
    if (g) { item = g.items[0]; break; }
  }
  assert(g, '找不到持有寶物的非君主武將');
  assert(TR.desc(item).length > 0, '寶物要有效果說明');
  const k = TR.bonusOf(item);
  if (k.duel) assert(TR.duelBonus(g) >= k.duel);
  if (k.atk) assert(TR.sideMult([g], 'atk') >= k.atk);
  // 被俘：歸俘虜方君主
  const foe = Object.values(s.factions).find((f) => f.alive && f.id !== g.faction && E.citiesOf(s, f.id).length && s.generals[f.ruler] && s.generals[f.ruler].status === 'active');
  TR.seize(s, g, foe.id, g.city, []);
  assert(TR.holderOf(s, item).name === foe.ruler, '被俘後寶物應歸對方君主');
  // 去世：傳給原勢力君主
  const lord = s.generals[foe.ruler];
  const other = Object.values(s.generals).find((x) => x.status === 'active' && x.faction === foe.id && !x.ruler);
  if (other) {
    TR.give(s, item, other);
    other.status = 'dead';
    TR.tidy(s);
    assert(TR.holderOf(s, item) === lord, '去世後寶物應傳給君主');
  }
  // 搜索：城中無主寶物必定找到（機率調成 1）
  const city = Object.values(s.cities).find((c) => c.owner === lord.faction);
  TR.drop(s, item, city.id);
  const b0 = TK.TUNING.treasure.searchBase; TK.TUNING.treasure.searchBase = 1;
  assert(TR.search(s, lord, city) === item && TR.holderOf(s, item) === lord, '搜索應找到寶物');
  TK.TUNING.treasure.searchBase = b0;
  // 舊存檔：沒有 itemsSet 時補上
  delete s.itemsSet; for (const x of Object.values(s.generals)) delete x.items; s.lostItems = {};
  E.ensure(s);
  assert(s.itemsSet && Object.values(s.generals).some((x) => (x.items || []).length) || Object.keys(s.lostItems).length, '舊存檔應補上寶物');
});

test('SPEC.md 的數值表與 tuning.js 一致，且每個數值都有說明', () => {
  const r = require('../tools/spec_tables.js').run(true);
  assert(!r.missing.length, `沒有說明的數值：${r.missing.join('、')}`);
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node sangoku/tools/spec_tables.js');
});

test('君主去世：國號（漢、西楚）保留，只有「某某軍」跟著繼任者改名', () => {
  const s = E.newGame('han', 7);
  const f = s.factions.chu, old = f.name;
  E.rulerDies(s, 'chu');
  if (f.alive) assert.strictEqual(f.name, old, '西楚不應改成「某某軍」');
  f.name = '測試軍';
  const live = Object.values(s.factions).find((x) => x.alive && x === f);
  if (live) { E.rulerDies(s, 'chu'); if (f.alive) assert(/軍$/.test(f.name) && f.name !== '測試軍', '某某軍要跟著改名'); }
});

console.log(`\n${passed} tests passed`);
