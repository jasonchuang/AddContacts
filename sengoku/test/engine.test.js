// 日本戰國：規則與劇本測試。執行：node sengoku/test/engine.test.js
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

test('劇本：桶狹間能開局，每個勢力有當主與城，AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['1560']);
  for (const sc of TK.SCENARIOS) {
    TK.SCENARIO = sc;
    const s = E.newGame(null, 7);
    for (const f of Object.values(s.factions)) {
      assert(E.citiesOf(s, f.id).length > 0, `${sc.title} ${f.name}`);
      assert(s.generals[f.ruler].ruler);
    }
    for (let i = 0; i < 60 && !s.over; i++) E.endTurn(s);
    for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && c.troops >= 0);
  }
});

test('地圖：每座城都走得到；海路都是已登記的道路；城池不重疊；人物、適性、特技、稱號都對得上', () => {
  const W = TK.WORLD, ids = W.cities.map((c) => c.id), key = (r) => r.join('|');
  const seen = new Set([ids[0]]), q = [ids[0]];
  while (q.length) { const a = q.pop(); for (const r of W.roads) if (r.includes(a)) for (const n of r) if (!seen.has(n)) { seen.add(n); q.push(n); } }
  assert.strictEqual(seen.size, ids.length, `走不到：${ids.filter((x) => !seen.has(x))}`);
  for (const r of W.roads) for (const c of r) assert(ids.includes(c), `道路連到不存在的城 ${c}`);
  const roads = new Set(W.roads.map(key));
  assert.strictEqual(roads.size, W.roads.length, '道路重複');
  for (const r of W.SEA) assert(roads.has(key(r)), `海路沒有登記：${r}`);
  for (const a of W.cities) for (const b of W.cities) if (a !== b) assert(Math.hypot(a.x - b.x, a.y - b.y) > 45, `${a.id}與${b.id}太近`);
  for (const k of ['aptitude', 'skills', 'looks']) for (const n of Object.keys(W[k])) assert(W.STATS[n], `${k} 有不存在的人物 ${n}`);
  for (const v of Object.values(W.skills)) assert(E.SKILLS[v], `沒有定義的特技 ${v}`);
});

test('桶狹間：電腦的織田冒雨奇襲，今川義元戰死、氏真繼位，今川軍大減', () => {
  use('1560');
  const s = E.newGame('takeda', 500);
  EV.run(s);
  assert(!s.choices || !s.choices.length, '武田不必替今川或織田決定');
  jump(s, 1560, 5);
  const before = s.cities['濱松'].troops;
  EV.run(s);
  assert.strictEqual(s.generals['今川義元'].status, 'dead');
  assert.strictEqual(s.factions.imagawa.ruler, '今川氏真');
  assert(s.cities['濱松'].troops < before);
});

test('桶狹間：玩家的織田可以改為死守清洲，今川義元活著', () => {
  use('1560');
  const s = E.newGame('oda', 501);
  EV.run(s); jump(s, 1560, 5); EV.run(s);
  assert.deepStrictEqual(s.choices, ['okehazama']);
  const d = s.cities['清洲'].defense;
  EV.choose(s, 'okehazama', 1);
  assert.strictEqual(s.generals['今川義元'].status, 'active');
  assert(s.cities['清洲'].defense > d);
});

test('桶狹間：玩家的今川選擇分兵警戒，奇襲撲空、義元不死', () => {
  use('1560');
  const s = E.newGame('imagawa', 502);
  EV.run(s);
  assert.deepStrictEqual(s.choices, ['yoshimoto']);
  EV.choose(s, 'yoshimoto', 1);
  jump(s, 1560, 5);
  const oda = s.cities['清洲'].troops;
  const fired = EV.run(s).map((e) => e.id);
  assert(fired.includes('okehazama_miss') && !fired.includes('okehazama'), fired.join());
  assert.strictEqual(s.generals['今川義元'].status, 'active');
  assert(s.cities['清洲'].troops < oda);
});

test('義元死後：電腦的德川脫離今川獨立，兩年後與織田結成清洲同盟；玩家的德川可以繼續效忠今川', () => {
  use('1560');
  const s = E.newGame('takeda', 503);
  EV.run(s); jump(s, 1560, 5); EV.run(s); jump(s, 1560, 6); EV.run(s);
  assert.strictEqual(D.stateOf(s, 'tokugawa', 'imagawa'), 'war');
  jump(s, 1562, 1); EV.run(s);
  assert.strictEqual(D.stateOf(s, 'oda', 'tokugawa'), 'alliance');
  const me = E.newGame('tokugawa', 504);
  EV.run(me); jump(me, 1560, 5); EV.run(me); jump(me, 1560, 6); EV.run(me);
  assert.deepStrictEqual(me.choices, ['okazaki']);
  EV.choose(me, 'okazaki', 1);
  assert.strictEqual(D.stateOf(me, 'tokugawa', 'imagawa'), 'alliance');
});

test('川中島：武田採用啄木鳥戰法則兩敗俱傷、勘助戰死；堅守則勘助活著', () => {
  use('1560');
  const run = (idx) => {
    const s = E.newGame('takeda', 505);
    jump(s, 1561, 9); EV.run(s);
    assert(s.choices.includes('kawanakajima'));
    const t = s.cities['春日山'].troops;
    EV.choose(s, 'kawanakajima', idx);
    return { dead: s.generals['山本勘助'].status === 'dead', loss: 1 - s.cities['春日山'].troops / t };
  };
  const a = run(0), b = run(1);
  assert(a.dead && !b.dead && a.loss > b.loss + 0.1, JSON.stringify([a, b]));
});

test('自由模式：不會發生歷史事件', () => {
  use('1560');
  const s = E.newGame('oda', 5, 'free');
  for (const [y, m] of [[1560, 4], [1560, 5], [1561, 9]]) { jump(s, y, m); assert(!EV.run(s).some((e) => e.historical)); }
});

test('特技：上杉謙信「車懸」的攻城勝率高於一般將領；上泉信綱單挑加成', () => {
  use('1560');
  let win = 0, base = 0;
  for (let i = 0; i < 40; i++) {
    for (const cmd of ['上杉謙信', '長尾政景']) {
      const s = E.newGame('uesugi', 100 + i, 'free');
      s.cities['海津'].troops = 17000; delete s.cities['海津'].mix;
      const r = E.exec(s, 'uesugi', { type: 'attack', city: '春日山', general: cmd, generals: [cmd], target: '海津', troops: 28000 });
      assert(r.ok, r.msg);
      if (r.battle.result === 'win') { if (cmd === '上杉謙信') win++; else base++; }
    }
  }
  assert(win > base, `謙信 ${win}/40，政景 ${base}/40`);
  assert(E.SKILLS['劍聖'].duel > 0);
});

test('指令：截斷糧道、封城主、反間', () => {
  use('1560');
  let s = E.newGame('takeda', 200, 'free');
  const food = s.cities['春日山'].food;
  let r = E.exec(s, 'takeda', { type: 'raid', city: '海津', general: '高坂昌信', target: '春日山' });
  assert(r.ok, r.msg);
  assert(s.cities['春日山'].food <= food);
  s = E.newGame('miyoshi', 300, 'free');
  r = E.exec(s, 'miyoshi', { type: 'enfeoff', city: '多聞山', target: '松永久秀' });
  assert(r.ok, r.msg);
  assert.strictEqual(s.generals['松永久秀'].king, '多聞山');
  assert.strictEqual(s.generals['松永久秀'].loyalty, 100);
  let ok = 0;
  for (let i = 0; i < 40; i++) {
    s = E.newGame('takeda', 400 + i, 'free');
    s.cities['海津'].gold = 5000;
    r = E.exec(s, 'takeda', { type: 'discord', city: '海津', general: '真田幸隆', target: '柿崎景家' });
    assert(r.ok, r.msg);
    if (s.generals['柿崎景家'].loyalty < 88 || s.generals['柿崎景家'].faction !== 'uesugi') ok++;
  }
  assert(ok > 8, `反間成功 ${ok}/40`);
});

test('難易度：影響玩家與電腦的收入', () => {
  use('1560');
  const inc = (d) => {
    const s = E.newGame('oda', 90, 'free', d);
    const p0 = s.cities['清洲'].gold, a0 = s.cities['駿府'].gold;
    E.monthEnd(s);
    return { p: s.cities['清洲'].gold - p0, a: s.cities['駿府'].gold - a0 };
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

console.log(`\n${passed} tests passed`);
