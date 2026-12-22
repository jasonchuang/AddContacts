// 明末 天下：規則與劇本測試。執行：node mingmo/test/engine.test.js
'use strict';
const assert = require('assert');
const path = require('path');
for (const f of ['tuning.js', 'data.js', 'scenarios.js', 'engine.js', 'treasures.js', 'ai.js', 'diplomacy.js', 'events.js', 'bios.js', 'mod.js']) require(path.join(__dirname, '..', 'js', f));
const { Engine: E } = globalThis.TK;

let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('ok  -', name); } catch (e) { console.error('FAIL-', name); throw e; } }
const D = TK.Diplomacy, EV = TK.Events;

test('被俘的君主：不能登用；斬首後由繼承人接任，釋放則回到本國；月底一定會被處置', () => {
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

test('劇本：八個劇本都能開局，每個勢力有首領與城（未起兵的除外），AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['1592', '1616', '1619', '1626', '1629', '1641', '1644', '1673']);
  for (const sc of TK.SCENARIOS) {
    TK.SCENARIO = sc;
    const s = E.newGame(null, 7);
    for (const f of Object.values(s.factions)) {
      if (f.dormant) { assert(!f.alive && E.citiesOf(s, f.id).length === 0, `${sc.title} ${f.name} 未起兵卻有城`); continue; }
      assert(E.citiesOf(s, f.id).length > 0, `${sc.title} ${f.name}`);
      assert(s.generals[f.ruler].ruler);
    }
    for (let i = 0; i < 60 && !s.over; i++) E.endTurn(s);
    for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && c.troops >= 0);
  }
});

test('兵種：步兵剋火器、火器剋騎兵、騎兵剋步兵；水師不參加相剋；沒有城能徵 air', () => {
  assert.deepStrictEqual(['inf', 'tank', 'art', 'navy'].map((k) => E.UNITS[k].name), ['步兵', '騎兵', '火器', '水師']);
  const C = TK.TUNING.units.counter;
  assert.strictEqual(E.matchup('inf', 'art'), C);
  assert.strictEqual(E.matchup('art', 'tank'), C);
  assert.strictEqual(E.matchup('tank', 'inf'), C);
  assert(E.matchup('inf', 'tank') < 1);
  for (const k of E.UNIT_KEYS) assert.strictEqual(E.matchup(k, 'navy'), 1);
  for (const sc of TK.SCENARIOS) for (const c of sc.cities) assert(!c.airfield, c.id);
});

test('地圖：46 城全部連通；海路兩端都是港口；城與城不重疊', () => {
  const W = TK.WORLD;
  assert.strictEqual(W.cities.length, 46);
  const adj = {};
  for (const [a, b] of W.roads) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
  const seen = new Set(['北京']); const q = ['北京'];
  while (q.length) for (const n of adj[q.shift()] || []) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.strictEqual(seen.size, 46, '有城不連通：' + W.cities.filter((c) => !seen.has(c.id)).map((c) => c.id).join('、'));
  const has = (a, b) => W.SEA.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  assert(has('對馬', '釜山') && has('登州', '皮島') && has('泉州', '台灣'));
  for (const [a, b] of W.SEA) for (const c of [a, b]) assert(W.cities.find((x) => x.id === c).port, `${c} 是海路端點卻不是港口`);
  for (const c of W.cities) for (const d of W.cities) if (c !== d) assert(Math.hypot(c.x - d.x, c.y - d.y) >= 26, `${c.id}、${d.id} 太近`);
});

test('徵兵：騎兵要馬場、水師要港口', () => {
  TK.SCENARIO = TK.scenarioById('1626');
  const s = E.newGame('ming', 3);
  const ny = s.cities['寧遠'], bj = s.cities['北京'];
  ny.gold = bj.gold = 9000;
  for (const c of [ny, bj]) { c.troops = 2000; c.mix = null; }
  const g1 = s.generals['袁崇煥'], g2 = s.generals['孫承宗'];
  assert(E.maxDraft(s, ny, g1, 'tank') > 0, '寧遠有馬場');
  assert(E.maxDraft(s, ny, g1, 'navy') > 0, '寧遠是港口');
  assert.strictEqual(E.maxDraft(s, bj, g2, 'tank'), 0, '北京沒有馬場');
  const r = E.exec(s, 'ming', { type: 'draft', city: '北京', general: '孫承宗', unit: 'tank', amount: 1000 });
  assert(!r.ok && /馬場/.test(r.msg), JSON.stringify(r));
});

const at = (s, y, m) => { s.year = y; s.month = m; return EV.run(s); };

test('1592 壬辰倭亂：釜山、閑山島、明軍東征、平壤大捷、議和、丁酉再亂、鳴梁、秀吉之死撤兵、露梁', () => {
  TK.SCENARIO = TK.scenarioById('1592');
  const s = E.newGame(null, 5);
  assert(s.cities['南京'].locked && !s.cities['南京'].owner, '江南不在這個劇本的爭霸範圍');
  at(s, 1592, 4);
  assert(s.events_done.busan !== undefined);
  s.cities['釜山'].owner = 'japan';
  at(s, 1592, 5);
  assert.strictEqual(s.generals['申砬'].status, 'dead');
  at(s, 1592, 7); at(s, 1592, 12);
  assert.strictEqual(D.stateOf(s, 'ming', 'joseon'), 'alliance');
  assert.strictEqual(D.stateOf(s, 'ming', 'japan'), 'war');
  s.cities['平壤'].owner = 'japan';
  at(s, 1593, 1);
  assert(s.events_done.pyongyang !== undefined);
  at(s, 1593, 6);
  assert.strictEqual(D.stateOf(s, 'ming', 'japan'), 'truce');
  at(s, 1593, 9);
  assert.strictEqual(s.generals['布寨'].status, 'dead');
  at(s, 1597, 1);
  assert.strictEqual(D.stateOf(s, 'joseon', 'japan'), 'war');
  at(s, 1597, 7); at(s, 1597, 9);
  assert.strictEqual(s.generals['元均'].status, 'dead');
  assert(s.events_done.myeongnyang !== undefined);
  at(s, 1598, 8);
  assert(!s.factions.japan.alive, '電腦豐臣依遺命撤兵');
  at(s, 1598, 11);
  assert.strictEqual(s.generals['李舜臣'].status, 'dead');
});

test('1592：玩家豐臣可以在秀吉死後繼續作戰', () => {
  TK.SCENARIO = TK.scenarioById('1592');
  const s = E.newGame('japan', 5);
  at(s, 1598, 8);
  assert(s.choices.includes('hideyoshi'));
  EV.choose(s, 'hideyoshi', 1);
  assert(s.factions.japan.alive);
  assert.strictEqual(s.factions.japan.ruler, '宇喜多秀家');
});

test('1616 後金建國：七大恨取撫順、薩爾滸四路分進、葉赫滅亡、萬曆駕崩、毛文龍據皮島', () => {
  TK.SCENARIO = TK.scenarioById('1616');
  const s = E.newGame(null, 5);
  at(s, 1616, 1);
  at(s, 1618, 4);
  assert.strictEqual(s.cities['撫順'].owner, 'houjin');
  assert.strictEqual(s.generals['李永芳'].faction, 'houjin');
  at(s, 1618, 7);
  assert.strictEqual(s.generals['楊鎬'].city, '瀋陽');
  at(s, 1619, 2);
  for (const n of ['杜松', '潘宗顏', '劉綎']) assert.strictEqual(s.generals[n].status, 'dead', n);
  assert.strictEqual(s.generals['姜弘立'].faction, 'houjin');
  at(s, 1619, 8);
  assert(!s.factions.yehe.alive, '葉赫被後金吞併');
  at(s, 1620, 7);
  assert.strictEqual(s.factions.ming.ruler, '天啟帝');
  at(s, 1621, 7);
  assert.strictEqual(s.cities['皮島'].owner, 'ming');
});

test('1619：玩家明朝可以選擇合兵一路', () => {
  TK.SCENARIO = TK.scenarioById('1619');
  const s = E.newGame('ming', 5);
  at(s, 1619, 2);
  assert(s.choices.includes('sarhu'));
  EV.choose(s, 'sarhu', 1);
  assert.strictEqual(s.generals['杜松'].status, 'active');
});

test('1626 寧遠之戰：寧遠大捷、努爾哈赤病逝由皇太極繼位、崇禎即位、闖王與張獻忠依時起兵', () => {
  TK.SCENARIO = TK.scenarioById('1626');
  const s = E.newGame(null, 5);
  assert(s.factions.chuang.dormant && s.generals['李自成'].status === 'reserve');
  at(s, 1626, 1);
  assert(s.events_done.ningyuan !== undefined);
  at(s, 1626, 8);
  assert.strictEqual(s.factions.houjin.ruler, '皇太極');
  at(s, 1627, 8);
  assert.strictEqual(s.factions.ming.ruler, '崇禎帝');
  at(s, 1627, 11);
  assert.strictEqual(s.generals['魏忠賢'].status, 'dead');
  at(s, 1630, 1);
  assert(s.factions.chuang.alive && s.cities['延安'].owner === 'chuang', '闖王在延安起兵');
  assert.strictEqual(s.generals['李自成'].faction, 'chuang');
  assert.strictEqual(D.stateOf(s, 'chuang', 'ming'), 'war');
  at(s, 1633, 1);
  assert(s.factions.daxi.alive);
  assert.strictEqual(D.stateOf(s, 'chuang', 'daxi'), 'truce', '同樣反明的勢力先休戰');
});

test('未起兵的勢力：玩家選了就開局起兵；還有勢力沒起兵時不會判定統一', () => {
  TK.SCENARIO = TK.scenarioById('1626');
  const s = E.newGame('chuang', 5);
  assert(s.factions.chuang.alive && !s.factions.chuang.dormant);
  assert.strictEqual(s.cities['延安'].owner, 'chuang');
  const s2 = E.newGame('houjin', 5);
  for (const c of Object.values(s2.cities)) if (!c.locked) c.owner = 'houjin';
  for (const f of Object.values(s2.factions)) if (f.id !== 'houjin' && !f.dormant) f.alive = false;
  E.checkEnd(s2);
  assert(!s2.over || s2.over.win !== true, '大西還沒起兵，不能算統一');
});

test('1629 己巳之變：反間計（電腦依史實）袁崇煥被殺；玩家明朝可以識破', () => {
  TK.SCENARIO = TK.scenarioById('1629');
  const s = E.newGame(null, 5);
  at(s, 1629, 10); at(s, 1629, 12);
  assert.strictEqual(s.generals['袁崇煥'].status, 'dead');
  const p = E.newGame('ming', 5);
  at(p, 1629, 10); at(p, 1629, 12);
  assert(p.choices.includes('fanjian'));
  EV.choose(p, 'fanjian', 1);
  assert.strictEqual(p.generals['袁崇煥'].status, 'active');
  at(p, 1636, 4);
  assert.strictEqual(p.factions.houjin.name, '清');
});

test('1641 松錦之戰：松山之敗、洪承疇與祖大壽降清、皇太極駕崩由多爾袞主政', () => {
  TK.SCENARIO = TK.scenarioById('1641');
  const s = E.newGame(null, 5);
  at(s, 1641, 8);
  at(s, 1642, 3);
  assert.strictEqual(s.generals['洪承疇'].faction, 'qing');
  at(s, 1642, 4);
  assert.strictEqual(s.cities['錦州'].owner, 'qing');
  assert.strictEqual(s.generals['祖大壽'].faction, 'qing');
  at(s, 1643, 8);
  assert.strictEqual(s.factions.qing.ruler, '多爾袞');
});

test('1644 甲申之變：崇禎自縊、吳三桂借清兵、一片石、平西王、南明、揚州、國姓爺起兵', () => {
  TK.SCENARIO = TK.scenarioById('1644');
  const s = E.newGame(null, 5);
  at(s, 1644, 3);
  assert.strictEqual(s.generals['崇禎帝'].status, 'dead');
  assert.strictEqual(s.cities['北京'].owner, 'chuang');
  at(s, 1644, 4);
  assert.strictEqual(D.stateOf(s, 'guanning', 'qing'), 'alliance');
  assert.strictEqual(s.cities['北京'].owner, 'qing');
  assert.strictEqual(s.generals['吳襄'].status, 'dead');
  at(s, 1644, 5);
  assert.strictEqual(s.factions.ming.name, '南明');
  assert.strictEqual(s.factions.ming.ruler, '朱由崧');
  at(s, 1644, 10);
  assert(!s.factions.guanning.alive);
  assert.strictEqual(s.generals['吳三桂'].faction, 'qing');
  at(s, 1646, 12);
  assert(s.factions.zheng.alive, '鄭成功起兵');
});

test('1644：玩家吳三桂可以投降大順或自立', () => {
  TK.SCENARIO = TK.scenarioById('1644');
  const s = E.newGame('guanning', 5);
  at(s, 1644, 3); at(s, 1644, 4);
  assert(s.choices.includes('wu_choice'));
  EV.choose(s, 'wu_choice', 2);
  assert.strictEqual(D.stateOf(s, 'guanning', 'qing'), 'war');
  assert.strictEqual(D.stateOf(s, 'guanning', 'chuang'), 'war');
});

test('1673 三藩之亂：四川響應、耿精忠與王輔臣起兵後歸降、吳三桂稱帝病逝', () => {
  TK.SCENARIO = TK.scenarioById('1673');
  const s = E.newGame(null, 5);
  at(s, 1673, 12); at(s, 1674, 1);
  assert.strictEqual(s.cities['成都'].owner, 'wu');
  at(s, 1674, 3);
  assert(s.factions.geng.alive && s.cities['福州'].owner === 'geng');
  at(s, 1674, 12);
  assert(s.factions.wangf.alive);
  at(s, 1676, 6);
  assert(!s.factions.wangf.alive && s.generals['王輔臣'].faction === 'qing');
  at(s, 1676, 10);
  assert(!s.factions.geng.alive);
  at(s, 1678, 3);
  assert.strictEqual(s.factions.wu.name, '周');
  at(s, 1678, 8);
  assert.strictEqual(s.factions.wu.ruler, '吳世璠');
});

test('日本武將用戴頭盔的程式肖像', () => {
  const lk = TK.WORLD.looks;
  assert(lk['加藤清正'].drawn && lk['加藤清正'].hat === 'helmet');
});

test('自訂劇本：匯出再匯入可以開局；格式錯誤會用中文說明；範例劇本可以玩', () => {
  const M = TK.Mod;
  const d = JSON.parse(JSON.stringify(M.exportScenario(TK.scenarioById('1626'))));
  d.id = 'test'; d.title = '測試劇本';
  d.generals.find((g) => g.name === '袁崇煥').war = 99;
  const sc = M.register(M.importScenario(d));
  TK.SCENARIO = TK.scenarioById('mod:test');
  assert.strictEqual(TK.SCENARIO, sc);
  const s = E.newGame('ming', 3);
  assert.strictEqual(s.generals['袁崇煥'].war, 99);
  for (let i = 0; i < 24 && !s.over; i++) E.endTurn(s);
  const bad = JSON.parse(JSON.stringify(d));
  bad.generals[0].city = '火星';
  bad.factions[0].ruler = '無名氏';
  assert.throws(() => M.importScenario(bad), (e) => /火星/.test(e.message) && /無名氏/.test(e.message));
  const sample = M.register(M.importScenario(M.sample()));
  TK.SCENARIO = sample;
  const s2 = E.newGame('ming', 4);
  for (let i = 0; i < 18 && !s2.over; i++) E.endTurn(s2);
  assert(!(s2.events_done || {}).fanjian);
  M.remove('mod:test'); M.remove(sample.id);
  assert(!TK.SCENARIOS.some((x) => x.mod));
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
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node mingmo/tools/spec_tables.js');
});

console.log(`\n${passed} tests passed`);
