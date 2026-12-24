// 日本戰國：規則與劇本測試。執行：node sengoku/test/engine.test.js
'use strict';
const assert = require('assert');
const path = require('path');
for (const f of ['tuning.js', 'data.js', 'scn1570.js', 'scn1582.js', 'scn1600.js', 'scenarios.js', 'engine.js', 'treasures.js', 'ai.js', 'diplomacy.js', 'events.js', 'bios.js']) require(path.join(__dirname, '..', 'js', f));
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

test('劇本：四個劇本都能開局，每個勢力有當主與城，AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['1560', '1570', '1582', '1600']);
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

test('鐵砲足輕：只有產鐵砲的城能徵；剋騎兵、被弓剋；開戰齊射，六月梅雨時威力大減', () => {
  use('1570');
  const s = E.newGame('honganji', 9, 'free');
  s.cities['石山'].gold = s.cities['金澤'].gold = 5000; s.cities['石山'].troops = 20000; s.cities['金澤'].troops = 10000;
  const g0 = E.mixOf(s.cities['石山']).gun;
  assert(E.exec(s, 'honganji', { type: 'draft', city: '石山', general: '下間賴廉', unit: 'gun', amount: 1000 }).ok);
  assert.strictEqual(E.mixOf(s.cities['石山']).gun, g0 + 1000);
  const no = E.exec(s, 'honganji', { type: 'draft', city: '金澤', general: '七里賴周', unit: 'gun', amount: 1000 });
  assert(!no.ok && /鐵砲/.test(no.msg), no.msg);
  assert(E.matchup('gun', 'cav') > 1 && E.matchup('cav', 'gun') < 1 && E.matchup('xbow', 'gun') > 1 && E.matchup('gun', 'spear') === 1);
  const loss = (month) => {
    let t = 0;
    for (let i = 0; i < 30; i++) {
      const x = E.newGame('oda', 60 + i, 'free'); x.month = month;
      const c = x.cities['小谷']; c.troops = 20000; c.mix = { spear: 5000, cav: 13000, xbow: 2000, gun: 0 };
      const gens = [x.generals['明智光秀']];
      const ctx = E.battleStart(x, { faction: 'oda', from: '觀音寺', generals: gens, troops: 20000, train: 60, units: { spear: 6000, cav: 0, xbow: 0, gun: 14000 } }, '小谷', { interactive: true });
      E.battleRound(x, ctx, 'normal'); t += ctx.D0 - ctx.D.troops;
    }
    return t / 30;
  };
  const dry = loss(5), wet = loss(6);
  assert(dry > wet * 1.4, `五月 ${dry}、六月 ${wet}`);
});

test('舊存檔：沒有鐵砲欄位也能讀，並補上產鐵砲的城', () => {
  use('1560');
  const s = E.newGame('oda', 9);
  for (const c of Object.values(s.cities)) { delete c.smith; delete c.mix.gun; const m = c.mix; c.troops = m.spear + m.cav + m.xbow; }
  E.ensure(s);
  assert(s.cities['石山'].smith && !s.cities['清洲'].smith);
  assert.strictEqual(E.mixOf(s.cities['清洲']).gun, 0);
  E.endTurn(s);
  for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && Number.isFinite(c.mix.gun));
});

test('事件：各劇本用到的勢力、人物、城都存在；台詞的說話者都是登場人物', () => {
  for (const sc of TK.SCENARIOS) {
    const F = new Set(sc.factions.map((f) => f.id)), C = new Set(sc.cities.map((c) => c.id)), G = new Set(sc.generals.map((g) => g.name));
    const ids = new Set();
    for (const ev of sc.events) {
      const at = `${sc.title}／${ev.title}`, c = ev.cond;
      assert(!ids.has(ev.id), `${at} id 重複`); ids.add(ev.id);
      const eff = [...ev.effects, ...(ev.choices || []).flatMap((x) => x.effects)];
      for (const f of [...(c.alive || []), ...Object.keys(c.owns || {}), ...Object.keys(c.ruler || {}), ...Object.values(c.general_faction || {}), ev.chooser, ...eff.flatMap((e) => [e.faction, e.a, e.b])].filter(Boolean)) assert(F.has(f), `${at}：沒有勢力 ${f}`);
      for (const n of [...Object.values(c.owns || {}).flat(), ...eff.map((e) => e.city)].filter(Boolean)) assert(C.has(n), `${at}：沒有城 ${n}`);
      for (const n of [...Object.values(c.ruler || {}), ...Object.keys(c.general_faction || {}), ...(c.general_dead || []), ...eff.flatMap((e) => [e.general, ...(e.generals || [])])].filter(Boolean)) assert(G.has(n), `${at}：沒有人物 ${n}`);
      for (const [n] of [...ev.lines, ...(ev.choices || []).flatMap((x) => x.lines)]) assert(!n || TK.WORLD.STATS[n], `${at}：沒有說話者 ${n}`);
      if (ev.choices) assert(ev.choices.every((x) => x.label && x.desc && x.lines.length), `${at} 選項不完整`);
    }
  }
});

test('1570：淺井倒戈後織田四面受敵；玩家的淺井可以守住盟約，金崎殿後就不會發生', () => {
  use('1570');
  const s = E.newGame('mori', 700);
  const ids = EV.run(s).map((e) => e.id);
  assert(ids.includes('azuki') && ids.includes('kanegasaki'), ids.join());
  assert.strictEqual(D.stateOf(s, 'oda', 'azai'), 'war');
  const me = E.newGame('azai', 701);
  EV.run(me); EV.choose(me, 'azuki', 1);
  assert.strictEqual(D.stateOf(me, 'oda', 'azai'), 'alliance');
  jump(me, 1570, 6);
  assert(!EV.run(me).some((e) => ['kanegasaki', 'anegawa'].includes(e.id)));
});

test('1570：長篠之戰衝鋒則宿將盡失，退兵則都活著；信玄與謙信病逝後由指定的人繼位', () => {
  use('1570');
  const run = (idx) => {
    const s = E.newGame('takeda', 702);
    jump(s, 1573, 4); EV.run(s);
    assert.strictEqual(s.factions.takeda.ruler, '武田勝賴');
    s.choices = [];
    jump(s, 1575, 5); EV.run(s);
    assert(s.choices.includes('nagashino'), s.choices.join());
    EV.choose(s, 'nagashino', idx);
    return s.generals['山縣昌景'].status;
  };
  assert.strictEqual(run(0), 'dead'); assert.strictEqual(run(1), 'active');
  const u = E.newGame('uesugi', 703);
  jump(u, 1578, 3); EV.run(u); EV.choose(u, 'otate', 1);
  assert.strictEqual(u.factions.uesugi.ruler, '上杉景虎');
});

test('1582：信長輕裝入京則死於本能寺、明智占安土；玩家的織田多帶兵就能避開；京都與大坂在手，羽柴改姓豐臣', () => {
  use('1582');
  const s = E.newGame('shimazu', 710);
  EV.run(s); jump(s, 1582, 6); EV.run(s);
  for (const n of ['織田信長', '織田信忠', '清水宗治']) assert.strictEqual(s.generals[n].status, 'dead', n);
  assert.strictEqual(s.factions.oda.ruler, '織田信孝');
  assert.strictEqual(s.cities['觀音寺'].owner, 'akechi');
  assert.strictEqual(s.cities['觀音寺'].name, '安土');
  assert.strictEqual(D.stateOf(s, 'hashiba', 'mori'), 'truce');
  s.cities['京都'].owner = s.cities['石山'].owner = 'hashiba';
  jump(s, 1585, 7); EV.run(s);
  assert.strictEqual(s.factions.hashiba.name, '豐臣');
  assert.strictEqual(s.cities['石山'].name, '大坂');
  assert.strictEqual(s.factions.date.ruler, '伊達政宗');
  assert.strictEqual(s.generals['伊達輝宗'].status, 'active');
  const me = E.newGame('oda', 711);
  EV.run(me); EV.choose(me, 'guards', 1);
  jump(me, 1582, 6); EV.run(me);
  assert.strictEqual(me.generals['織田信長'].status, 'active');
});

test('1600：東西兩軍的同盟與交戰關係；小早川的三個選擇左右關原的結果', () => {
  use('1600');
  const run = (idx) => {
    const s = E.newGame('kobayakawa', 720);
    assert.strictEqual(D.stateOf(s, 'tokugawa', 'fukushima'), 'alliance');
    assert.strictEqual(D.stateOf(s, 'ishida', 'mori'), 'alliance');
    assert.strictEqual(D.stateOf(s, 'ishida', 'tokugawa'), 'war');
    assert.strictEqual(D.stateOf(s, 'satake', 'tokugawa'), 'neutral');
    jump(s, 1600, 9);
    const w = s.cities['觀音寺'].troops, e = s.cities['江戶'].troops;
    EV.run(s);
    assert(s.choices.includes('sekigahara'));
    EV.choose(s, 'sekigahara', idx);
    return { west: s.cities['觀音寺'].troops / w, east: s.cities['江戶'].troops / e, otani: s.generals['大谷吉繼'].status, side: D.stateOf(s, 'kobayakawa', 'tokugawa') };
  };
  const a = run(0), b = run(1), c = run(2);
  assert(a.west < 0.5 && a.otani === 'dead' && a.side === 'alliance', JSON.stringify(a));
  assert(b.east < 0.8 && b.otani === 'active' && b.side === 'war', JSON.stringify(b));
  assert(c.west < 0.8 && c.otani === 'active', JSON.stringify(c));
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

test('交易、送禮、犒賞：金糧收支正確，每月一次與上限都守住', () => {
  use('1560');
  const s = E.newGame('oda', 500, 'free'), c = s.cities['清洲'];
  c.gold = 5000; c.food = 5000;
  const q = E.tradeQuote(s, c, s.generals['丹羽長秀']);
  assert(q.buy > q.sell, '買價要高於賣價');
  let r = E.exec(s, 'oda', { type: 'trade', city: c.id, general: '丹羽長秀', mode: 'buy', amount: 2000 });
  assert(r.ok && c.food === 7000 && c.gold === 5000 - Math.ceil(20 * q.buy), r.msg);
  assert(!E.exec(s, 'oda', { type: 'trade', city: c.id, general: '丹羽長秀', mode: 'sell', amount: 100 }).ok, '行動過的武將不能再交易');
  for (const bad of [-500, 0, q.max + 1, NaN]) assert(!E.exec(s, 'oda', { type: 'trade', city: c.id, general: '柴田勝家', mode: 'sell', amount: bad }).ok, '數量不合理：' + bad);
  const gold = c.gold, train = c.train, cost = E.feastCost(c);
  assert(E.exec(s, 'oda', { type: 'feast', city: c.id }).ok);
  assert(c.gold === gold - cost && c.train === Math.min(100, train + TK.TUNING.feast.train));
  assert(!E.exec(s, 'oda', { type: 'feast', city: c.id }).ok, '同一個月不能犒賞兩次');
  const rel = () => TK.Diplomacy.rel(s, 'oda', 'azai').rel;
  const r0 = rel(), g0 = c.gold;
  r = E.exec(s, 'oda', { type: 'diplo', action: 'gift', target: 'azai', general: '柴田勝家', gold: 500, food: 0 });
  assert(r.ok && rel() > r0 && c.gold === g0 - 500, r.msg);
  assert(!E.exec(s, 'oda', { type: 'diplo', action: 'gift', target: 'azai', general: '瀧川一益', gold: 1e6, food: 0 }).ok);
});

test('挖角：忠誠低的來投並清掉原職，當主與不相鄰的挖不動，失敗累積好感', () => {
  use('1560');
  let joined = 0;
  for (let i = 0; i < 30; i++) {
    const s = E.newGame('oda', 600 + i, 'free'), c = s.cities['清洲'];
    c.gold = 3000;
    const t = Object.values(s.generals).find((g) => g.city === '稻葉山' && g.status === 'active' && !g.ruler);
    t.loyalty = 30; s.cities['稻葉山'].governor = t.id;
    const p0 = E.poachChance(s, s.generals['羽柴秀吉'], t);
    const r = E.exec(s, 'oda', { type: 'poach', city: c.id, general: '羽柴秀吉', target: t.id });
    assert(r.ok, r.msg);
    if (t.faction === 'oda') { joined++; assert(t.city === '清洲' && s.cities['稻葉山'].governor !== t.id); }
    else assert.strictEqual(t.goodwill.oda, 1);
    assert(p0 > 0 && p0 <= TK.TUNING.recruit.poachMax);
    assert(!E.exec(s, 'oda', { type: 'poach', city: c.id, general: '柴田勝家', target: '齋藤義龍' }).ok, '當主不能挖');
    assert(!E.exec(s, 'oda', { type: 'poach', city: c.id, general: '柴田勝家', target: '直江兼續' }).ok, '不相鄰的不能挖');
  }
  assert(joined > 5 && joined < 25, `來投 ${joined}/30`);
});

test('委任：月底自動內政，不出征不調兵；收回後不再動作；城被攻下時解除', () => {
  use('1560');
  const s = E.newGame('oda', 700, 'free'), c = s.cities['清洲'];
  const before = c.farm + c.commerce + c.defense + c.order + c.train + c.troops;
  assert(E.exec(s, 'oda', { type: 'delegate', city: c.id, on: true }).ok && c.delegate);
  TK.AI.delegate(s, 'oda');
  assert(E.officers(s, c.id).every((g) => g.acted), '城裡的武將都該有事做');
  assert(c.farm + c.commerce + c.defense + c.order + c.train + c.troops !== before);
  assert.strictEqual(E.citiesOf(s, 'oda').length, 1);
  E.exec(s, 'oda', { type: 'delegate', city: c.id, on: false });
  for (const g of E.officers(s, c.id)) g.acted = false;
  TK.AI.delegate(s, 'oda');
  assert(E.officers(s, c.id).every((g) => !g.acted), '收回後不該再代管');
  // 委任中的城被攻下：新主人不該沿用委任
  const t = s.cities['稻葉山'];
  t.delegate = true; t.troops = 500; t.mix = E.scaleMix(E.mixOf(t), 500); c.food = 99999;
  E.exec(s, 'oda', { type: 'attack', city: c.id, general: '織田信長', generals: ['織田信長'], target: t.id, units: E.scaleMix(E.mixOf(c), 20000) });
  assert(t.owner === 'oda' && !t.delegate, '攻下後仍是委任中');
});

test('出征試算：不改動遊戲狀態、兵越多勝率越高、與實際戰果相符', () => {
  use('1560');
  const s = E.newGame('oda', 800, 'free'), c = s.cities['清洲'], t = s.cities['稻葉山'];
  const gens = [s.generals['織田信長'], s.generals['柴田勝家']];
  const snap = JSON.stringify(s), o = (n) => TK.AI.odds(s, c, E.scaleMix(E.mixOf(c), n), t, gens);
  const lo = o(3000), mid = o(20000);
  assert.strictEqual(JSON.stringify(s), snap, '試算動到了遊戲狀態');
  assert(lo <= mid && lo < 0.1, `${lo} / ${mid}`);
  t.mix = E.scaleMix(E.mixOf(t), 11000); t.troops = 11000; t.defense = 300;
  const n = 15000, p = o(n);
  let win = 0;
  for (let i = 0; i < 60; i++) {
    const x = JSON.parse(JSON.stringify(s)); x.seed = 31 * i + 5; x.cities['清洲'].food = 99999;
    E.exec(x, 'oda', { type: 'attack', city: '清洲', general: '織田信長', generals: ['織田信長', '柴田勝家'], target: '稻葉山', units: E.scaleMix(E.mixOf(c), n) });
    if (x.cities['稻葉山'].owner === 'oda') win++;
  }
  assert(Math.abs(win / 60 - p) < 0.25, `試算 ${p}、實際 ${win / 60}`);
  const sug = TK.AI.suggest(s, c, t, gens);
  assert(sug && o(sug) >= TK.TUNING.battle.goodOdds - 0.05, `建議 ${sug}`);
});

test('SPEC.md 的數值表與 tuning.js 一致，且每個數值都有說明', () => {
  const r = require('../tools/spec_tables.js').run(true);
  assert(!r.missing.length, `沒有說明的數值：${r.missing.join('、')}`);
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node sangoku/tools/spec_tables.js');
});

console.log(`\n${passed} tests passed`);
