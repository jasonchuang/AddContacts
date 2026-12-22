// 台灣 風雲：規則與劇本測試。執行：node taiwan/test/engine.test.js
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

test('劇本：四個劇本都能開局，每個勢力有首領與城，AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['1626', '1661', '1683', '1786', '1874', '1884', '1895', '1930']);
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

test('兵種：刀牌兵剋砲兵、砲兵剋鳥銃兵、鳥銃兵剋刀牌兵；水師不參加相剋；沒有城能徵 air', () => {
  assert.deepStrictEqual(['inf', 'tank', 'art', 'navy'].map((k) => E.UNITS[k].name), ['刀牌兵', '鳥銃兵', '砲兵', '水師']);
  const C = TK.TUNING.units.counter;
  assert.strictEqual(E.matchup('inf', 'art'), C);
  assert.strictEqual(E.matchup('art', 'tank'), C);
  assert.strictEqual(E.matchup('tank', 'inf'), C);
  assert(E.matchup('inf', 'tank') < 1);
  for (const k of E.UNIT_KEYS) assert.strictEqual(E.matchup(k, 'navy'), 1);
  for (const sc of TK.SCENARIOS) for (const c of sc.cities) assert(!c.airfield, c.id);
});

test('地圖：21 城全部連通；台灣與澎湖、廈門之間有海路；海路兩端都是港口或島上的城', () => {
  const W = TK.WORLD;
  assert.strictEqual(W.cities.length, 21);
  const adj = {};
  for (const [a, b] of W.roads) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
  const seen = new Set(['福州']); const q = ['福州'];
  while (q.length) for (const n of adj[q.shift()] || []) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.strictEqual(seen.size, 21, '有城不連通');
  const has = (a, b) => W.SEA.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  assert(has('廈門', '澎湖') && has('澎湖', '台南') && has('福州', '淡水'));
  for (const [a, b] of W.SEA) for (const c of [a, b]) assert(W.cities.find((x) => x.id === c).port, `${c} 是海路端點卻不是港口`);
  for (const c of W.cities) for (const d of W.cities) if (c !== d) assert(Math.hypot(c.x - d.x, c.y - d.y) >= 38, `${c.id}、${d.id} 太近`);
});

test('徵兵：鳥銃兵要火藥局、水師要港口', () => {
  TK.SCENARIO = TK.scenarioById('1661');
  const s = E.newGame('zheng', 3);
  const xm = s.cities['廈門'], ts = s.cities['銅山'];
  xm.gold = ts.gold = 9000;
  for (const c of [xm, ts]) { c.troops = 2000; c.mix = null; }
  const g1 = s.generals['鄭經'], g2 = s.generals['鄭泰'];
  assert(E.maxDraft(s, xm, g1, 'tank') > 0, '廈門有火藥局');
  assert.strictEqual(E.maxDraft(s, ts, g2, 'tank'), 0, '銅山沒有火藥局');
  assert(E.maxDraft(s, ts, g2, 'navy') > 0, '銅山是港口');
  const r = E.exec(s, 'zheng', { type: 'draft', city: '銅山', general: '鄭泰', unit: 'tank', amount: 1000 });
  assert(!r.ok && /火藥局/.test(r.msg), JSON.stringify(r));
});

test('水師在港口城才有用', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame('qing', 3);
  const gens = [s.generals['柴大紀']];
  const atk = (units) => ({ faction: 'qing', from: '諸羅', generals: gens, troops: E.unitsTotal(units), train: 50, units });
  const navy = Object.assign(E.emptyUnits(), { navy: 10000 });
  const port = E.battleStart(s, atk(navy), '打狗');
  const inland = E.battleStart(s, atk(navy), '彰化');
  assert(port.bonusA > inland.bonusA * 3, `港口 ${port.bonusA} 內陸 ${inland.bonusA}`);
});

const at = (s, y, m) => { s.year = y; s.month = m; return EV.run(s); };

test('1661 鄭成功攻台：鹿耳門取得澎湖並與荷蘭開戰，熱蘭遮城締約開城，鄭成功病逝由鄭經繼位', () => {
  TK.SCENARIO = TK.scenarioById('1661');
  const s = E.newGame('qing', 5);
  at(s, 1661, 4);
  assert.strictEqual(s.cities['澎湖'].owner, 'zheng');
  assert.strictEqual(s.generals['鄭成功'].city, '澎湖');
  assert.strictEqual(D.stateOf(s, 'zheng', 'voc'), 'war');
  at(s, 1661, 5);
  assert.strictEqual(s.generals['拔鬼仔'].status, 'dead');
  at(s, 1661, 8);
  assert(s.choices.includes('qianjie'), '玩家清廷要選遷界');
  const c0 = s.cities['泉州'].commerce;
  EV.choose(s, 'qianjie', 0);
  assert(s.cities['泉州'].commerce < c0);
  assert.strictEqual(s.generals['卡烏'].faction, 'voc');
  at(s, 1661, 12);
  assert.strictEqual(s.generals['卡烏'].status, 'free');
  at(s, 1662, 1);
  assert.strictEqual(s.cities['台南'].owner, 'zheng', '電腦荷蘭依史實開城');
  at(s, 1662, 3); at(s, 1662, 6);
  assert.strictEqual(s.generals['鄭成功'].status, 'dead');
  assert.strictEqual(s.factions.zheng.ruler, '鄭經');
});

test('1661：玩家荷蘭可以拒絕開城', () => {
  TK.SCENARIO = TK.scenarioById('1661');
  const s = E.newGame('voc', 5);
  at(s, 1661, 4); at(s, 1661, 5); at(s, 1661, 8); at(s, 1661, 12); at(s, 1662, 1);
  assert(s.choices.includes('zeelandia'));
  EV.choose(s, 'zeelandia', 1);
  assert.strictEqual(s.cities['台南'].owner, 'voc');
});

test('1683 澎湖海戰：施琅專征；澎湖陷落後東寧降清，寧靖王殉國；清廷留台設府', () => {
  TK.SCENARIO = TK.scenarioById('1683');
  const s = E.newGame('qing', 5);
  at(s, 1683, 6);
  assert(s.choices.includes('zhuanzheng'));
  EV.choose(s, 'zhuanzheng', 0);
  assert.strictEqual(s.generals['施琅'].loyalty, 100);
  at(s, 1683, 7);
  assert(s.events_done.set_sail !== undefined);
  s.cities['澎湖'].owner = 'qing';
  at(s, 1683, 7);
  assert.strictEqual(s.generals['邱輝'].status, 'dead');
  at(s, 1683, 8);
  assert(!s.factions.dongning.alive, '電腦東寧依史實降清');
  assert.strictEqual(s.generals['朱術桂'].status, 'dead');
  assert.strictEqual(s.cities['台南'].owner, 'qing');
  at(s, 1684, 1);
  assert(s.choices.includes('qiliu'));
});

test('1786 林爽文事件：竹塹義民、諸羅死守、福康安渡海接任統帥、嘉義賜名、莊錫舍歸降', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame('lin', 5);
  at(s, 1786, 12); at(s, 1787, 1);
  assert.strictEqual(s.generals['黃仕簡'].city, '台南');
  at(s, 1787, 2);
  assert.strictEqual(s.cities['新竹'].owner, 'qing');
  at(s, 1787, 5); at(s, 1787, 8);
  assert.strictEqual(s.generals['柴大紀'].loyalty, 100, '電腦清廷依史實死守');
  at(s, 1787, 11);
  assert.strictEqual(s.factions.qing.ruler, '福康安');
  assert.strictEqual(s.generals['海蘭察'].faction, 'qing');
  at(s, 1787, 12);
  assert(s.events_done.jiayi !== undefined);
  at(s, 1788, 1);
  assert.strictEqual(s.generals['莊錫舍'].faction, 'qing');
  at(s, 1788, 7);
  assert.strictEqual(s.generals['柴大紀'].status, 'dead');
});

test('1895 乙未戰爭：澳底登陸、唐景崧內渡由劉永福接任、新竹義勇、八卦山、劉永福內渡；廖添丁', () => {
  TK.SCENARIO = TK.scenarioById('1895');
  const s = E.newGame(null, 5);
  assert(s.cities['廈門'].locked && !s.cities['廈門'].owner, '閩南不在爭霸範圍內');
  at(s, 1895, 5);
  at(s, 1895, 6);
  assert.strictEqual(s.cities['雞籠'].owner, 'japan');
  assert.strictEqual(s.cities['艋舺'].owner, 'japan');
  assert.strictEqual(s.factions.minzhu.ruler, '劉永福');
  assert.strictEqual(s.generals['唐景崧'].status, 'free');
  assert(s.generals['唐景崧'].hidden && s.generals['唐景崧'].city === '廈門');
  assert.strictEqual(s.generals['吳湯興'].faction, 'minzhu');
  at(s, 1895, 7);
  assert.strictEqual(s.generals['姜紹祖'].status, 'dead');
  s.cities['新竹'].owner = 'japan';
  at(s, 1895, 8);
  assert.strictEqual(s.generals['吳湯興'].status, 'dead');
  s.cities['諸羅'].owner = 'japan';
  at(s, 1895, 10);
  assert(!s.factions.minzhu.alive, '電腦民主國依史實結束');
  assert.strictEqual(s.generals['乃木希典'].faction, 'japan');
  at(s, 1895, 11);
  assert.strictEqual(s.generals['北白川宮能久'].status, 'dead');
  assert(s.events_done.luhaodong !== undefined, '陸皓東');
  at(s, 1907, 3);
  assert(s.events_done.liao_tianding !== undefined);
  at(s, 1909, 11);
  assert.strictEqual(s.generals['廖添丁'].status, 'dead');
});

test('1895：玩家民主國可以選擇死戰到底', () => {
  TK.SCENARIO = TK.scenarioById('1895');
  const s = E.newGame('minzhu', 5);
  at(s, 1895, 5); at(s, 1895, 6);
  s.cities['諸羅'].owner = 'japan';
  at(s, 1895, 10);
  assert(s.choices.includes('yongfu'));
  EV.choose(s, 'yongfu', 1);
  assert(s.factions.minzhu.alive);
});

test('1874 牡丹社事件：石門之役、沈葆楨來台、瘴癘、北京專約後日軍撤兵、開山撫番', () => {
  TK.SCENARIO = TK.scenarioById('1874');
  const s = E.newGame(null, 5);
  assert(!s.events_done || s.events_done.mudan === undefined);
  at(s, 1874, 5);
  assert.strictEqual(s.generals['阿祿古'].status, 'dead');
  assert.strictEqual(s.factions.paiwan.ruler, '朱雷');
  at(s, 1874, 6);
  assert(s.events_done.shen_arrives !== undefined);
  s.cities['恆春'].owner = 'japan';
  at(s, 1874, 8);
  assert(s.events_done.malaria !== undefined);
  at(s, 1874, 10);
  assert(!s.factions.japan.alive, '電腦日本依史實撤兵');
  assert.strictEqual(s.cities['恆春'].owner, 'qing');
  assert.strictEqual(s.generals['西鄉從道'].status, 'free');
  at(s, 1875, 1);
  assert.strictEqual(D.stateOf(s, 'qing', 'paiwan'), 'war');
  assert(!s.events_done.mudan, '牡丹社的地方事件不在這個劇本重複出現');
});

test('1930 霧社事件：起事、軍警動員、味方蕃、莫那魯道的抉擇', () => {
  TK.SCENARIO = TK.scenarioById('1930');
  const s = E.newGame(null, 5);
  assert(s.cities['艋舺'].locked && s.cities['艋舺'].owner === 'japan');
  at(s, 1930, 10);
  assert(s.events_done.wushe_rise !== undefined);
  s.cities['埔里'].owner = 'seediq';
  at(s, 1930, 11);
  assert.strictEqual(s.generals['鐵木瓦力斯'].faction, 'japan');
  assert.strictEqual(s.generals['巴索莫那'].status, 'dead');
  at(s, 1930, 12);
  assert.strictEqual(s.generals['莫那魯道'].status, 'dead');
  // 玩家可以選擇繼續抵抗
  const p = E.newGame('seediq', 5);
  at(p, 1930, 10); p.cities['埔里'].owner = 'seediq'; at(p, 1930, 11); p.cities['埔里'].owner = 'seediq'; at(p, 1930, 12);
  assert(p.choices.includes('mona_end'));
  EV.choose(p, 'mona_end', 1);
  assert.strictEqual(p.generals['莫那魯道'].status, 'active');
});

test('1626 荷西爭台：奴易茲接任、濱田彌兵衛事件、西班牙佔淡水、鄭芝龍受撫、料羅灣、雞籠易手', () => {
  TK.SCENARIO = TK.scenarioById('1626');
  const s = E.newGame(null, 5);
  assert(s.flags.ports, '荷西時期已有港口貿易');
  assert(s.factions.dadu.native, '大肚王國是原住民勢力');
  at(s, 1627, 6);
  assert.strictEqual(s.factions.voc.ruler, '奴易茲');
  at(s, 1628, 6);
  assert.strictEqual(s.factions.voc.ruler, '普特曼斯');
  assert.strictEqual(s.generals['濱田彌兵衛'].hidden, false);
  at(s, 1628, 8);
  assert.strictEqual(s.cities['淡水'].owner, 'spain');
  at(s, 1628, 9);
  assert.strictEqual(D.stateOf(s, 'zhilong', 'ming'), 'alliance', '電腦鄭芝龍依史實受撫');
  at(s, 1633, 10);
  assert(s.events_done.liaoluo !== undefined);
  at(s, 1642, 8); at(s, 1642, 9);
  assert(!s.factions.spain.alive, '電腦西班牙退出');
  assert.strictEqual(s.cities['雞籠'].owner, 'voc');
});

test('1884 清法戰爭：滬尾之役、封鎖使通商停擺、馬偕加入、孤拔病逝、天津和約法軍撤兵', () => {
  TK.SCENARIO = TK.scenarioById('1884');
  const s = E.newGame('qing', 5);
  assert.strictEqual(s.cities['雞籠'].owner, 'france');
  assert(E.canBuild(s, 'qing') && !E.canBuild(s, 'france'));
  const ts = s.cities['淡水'], g = s.generals['孫開華'];
  assert(E.exportQuote(s, ts, g).ok, '開戰前淡水可以通商');
  at(s, 1884, 10);
  assert.strictEqual(g.loyalty, 100);
  assert(s.flags.blockade, '滬尾之役後法軍封鎖');
  const q = E.exportQuote(s, ts, g);
  assert(!q.ok && /封鎖/.test(q.msg));
  at(s, 1884, 11);
  assert.strictEqual(s.generals['馬偕'].faction, 'qing');
  at(s, 1885, 6);
  assert.strictEqual(s.generals['孤拔'].status, 'dead');
  at(s, 1885, 7);
  assert(!s.factions.france.alive, '電腦法國依約撤兵');
  assert.strictEqual(s.cities['雞籠'].owner, 'qing');
  assert(!s.flags.blockade, '封鎖解除');
});

test('通商：要開港、港口城、每月一次；物產越多收入越多', () => {
  TK.SCENARIO = TK.scenarioById('1895');
  const s = E.newGame('japan', 3);
  const city = Object.values(s.cities).find((c) => c.port && c.owner === 'minzhu' && E.officers(s, c.id).length);
  const g = E.officers(s, city.id)[0];
  const q1 = E.exportQuote(s, city, g);
  assert(q1.ok && q1.gold > 0, JSON.stringify(q1));
  // 拿走一處物產城，收入下降
  const prod = Object.values(s.cities).find((c) => c.owner === 'minzhu' && E.productsOf(c.id).length);
  prod.owner = 'japan';
  assert(E.exportQuote(s, city, g).gold < q1.gold);
  prod.owner = 'minzhu';
  const gold0 = city.gold;
  const r = E.exec(s, 'minzhu', { type: 'export', city: city.id, general: g.id });
  assert(r.ok && city.gold > gold0, r.msg);
  const g2 = E.officers(s, city.id).find((x) => !x.acted);
  if (g2) assert(!E.exec(s, 'minzhu', { type: 'export', city: city.id, general: g2.id }).ok, '一個月只能通商一次');
  s.flags.ports = false;
  assert(!E.exportQuote(s, city, g).ok, '未開港不能通商');
  const inland = Object.values(s.cities).find((c) => !c.port);
  assert(!E.exportQuote(s, inland, g).ok, '內陸城不能通商');
});

test('建設：鐵路移動不耗行動、電報加守備、機器局可徵鳥銃兵且打折；只有獲准的勢力能建', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame('qing', 3);
  for (const c of Object.values(s.cities)) if (c.owner === 'qing') { c.gold = 99999; c.commerce = 600; }
  const zl = s.cities['諸羅'], g = s.generals['柴大紀'];
  assert(!E.exec(s, 'qing', { type: 'build', kind: 'telegraph', city: '諸羅', general: g.id }).ok, '清朝前期還不能建設');
  s.flags.build = ['qing'];
  const atk = () => ({ faction: 'lin', from: '彰化', generals: [s.generals['林爽文']], troops: 5000, train: 50, units: Object.assign(E.emptyUnits(), { inf: 5000 }) });
  const before = E.battleStart(s, atk(), '諸羅').bonusD;
  const r = E.exec(s, 'qing', { type: 'build', kind: 'telegraph', city: '諸羅', general: g.id });
  assert(r.ok && zl.telegraph && g.acted, r.msg);
  assert(!E.exec(s, 'qing', { type: 'build', kind: 'telegraph', city: '諸羅', general: g.id }).ok, '不能重複建');
  const after = E.battleStart(s, atk(), '諸羅').bonusD;
  assert(after > before, `電報 ${before} → ${after}`);
  // 機器局：沒有火藥局的泉州也能徵鳥銃兵，且砲兵比較便宜
  const qz = s.cities['泉州'], g2 = s.generals['黃仕簡'];
  qz.troops = 1000; qz.mix = null;
  assert.strictEqual(E.maxDraft(s, qz, g2, 'tank'), 0);
  const art0 = E.draftCost(qz, 'art');
  assert(E.exec(s, 'qing', { type: 'build', kind: 'machine', city: '泉州', general: g2.id }).ok);
  assert(qz.arsenal && E.draftCost(qz, 'art') < art0);
  // 鐵路：兩城都有鐵路時移動不耗行動
  assert(E.neighbors(s, '福州').includes('泉州'));
  s.cities['福州'].rail = qz.rail = true;
  const mover = s.generals['李侍堯'];
  const m = E.exec(s, 'qing', { type: 'move', city: '福州', general: mover.id, dest: '泉州', troops: 0 });
  assert(m.ok && !mover.acted && /火車/.test(m.msg), m.msg);
});

test('渡台禁令：清廷從閩南運兵到台灣有上限；取消後就沒有；台澎人口成長變慢', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame(null, 3);
  assert(s.flags.ban.includes('qing'));
  const lim = TK.TUNING.ban.maxTroops;
  assert.strictEqual(E.banLimit(s, 'qing', '廈門', '台南'), lim);
  assert.strictEqual(E.banLimit(s, 'qing', '台南', '諸羅'), Infinity);
  assert.strictEqual(E.banLimit(s, 'tiandihui', '廈門', '台南'), Infinity);
  s.flags.ban = [];
  assert.strictEqual(E.banLimit(s, 'qing', '廈門', '台南'), Infinity);
});

test('山區：原住民在山區守城戰力提高，原住民打原住民則沒有', () => {
  TK.SCENARIO = TK.scenarioById('1930');
  const s = E.newGame(null, 3);
  const city = Object.values(s.cities).find((c) => c.owner && s.factions[c.owner].native && TK.WORLD.MOUNTAIN.includes(c.id));
  assert(city, '霧社劇本有原住民的山區城');
  assert(E.isMountainDefense(s, city, 'japan'));
  assert(!E.isMountainDefense(s, city, city.owner));
});

test('全域旗標事件：開港、取消渡台禁令、建省後可建設；時代分期', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame(null, 3);
  assert(!s.flags.ports);
  at(s, 1860, 6);
  assert(s.flags.ports, '開港通商');
  at(s, 1875, 1);
  assert.deepStrictEqual(s.flags.ban, []);
  at(s, 1885, 10);
  assert(s.flags.build.includes('qing'));
  assert.strictEqual(E.era(1630), '荷西時期');
  assert.strictEqual(E.era(1670), '明鄭時期');
  assert.strictEqual(E.era(1786), '清朝前期');
  assert.strictEqual(E.era(1884), '清朝後期');
  assert.strictEqual(E.era(1930), '日治時期');
});

test('古蹟圖鑑：佔領城市或經歷事件解鎖', () => {
  TK.SCENARIO = TK.scenarioById('1661');
  const s = E.newGame('zheng', 3);
  const fresh = TK.Sites.check(s);
  assert(fresh.some((x) => x.id === 'penghu') || TK.Sites.unlocked().includes('penghu') || s.cities['澎湖'].owner !== 'zheng');
  s.events_done = { chenggong_dies: 1 };
  assert(TK.Sites.check(s).some((x) => x.id === 'yanping'));
  assert(TK.Sites.check(s).length === 0, '不重複解鎖');
  for (const x of TK.WORLD.SITES) assert(x.name && x.text.length > 20 && x.hint && ((x.cities || []).length || (x.events || []).length), x.id);
});

test('荷蘭人用紅髮的程式肖像，原住民頭目戴頭帶', () => {
  const lk = TK.WORLD.looks;
  assert(lk['揆一'].drawn && lk['揆一'].hair === 'red');
  assert(lk['莫那魯道'].drawn && lk['莫那魯道'].hat === 'headband');
});

test('地方事件：牡丹社事件只在 1874 年 5～7 月發生，其他劇本都有霧社事件', () => {
  TK.SCENARIO = TK.scenarioById('1786');
  const s = E.newGame('qing', 5);
  s.year = 1874; s.month = 5;
  assert(EV.run(s).some((e) => e.id === 'mudan'));
  TK.SCENARIO = TK.scenarioById('1895');
  const s2 = E.newGame('minzhu', 5);
  assert(!EV.run(s2).some((e) => e.id === 'mudan'));
  assert(TK.SCENARIOS.filter((sc) => sc.id !== '1930').every((sc) => sc.events.some((e) => e.id === 'wushe')));
});

test('自訂劇本：匯出再匯入可以開局；格式錯誤會用中文說明；範例劇本可以玩', () => {
  const M = TK.Mod;
  const d = JSON.parse(JSON.stringify(M.exportScenario(TK.scenarioById('1786'))));
  d.id = 'test'; d.title = '測試劇本';
  d.generals.find((g) => g.name === '林爽文').war = 99;
  const sc = M.register(M.importScenario(d));
  TK.SCENARIO = TK.scenarioById('mod:test');
  assert.strictEqual(TK.SCENARIO, sc);
  const s = E.newGame('lin', 3);
  assert.strictEqual(s.generals['林爽文'].war, 99);
  for (let i = 0; i < 24 && !s.over; i++) E.endTurn(s);
  const bad = JSON.parse(JSON.stringify(d));
  bad.generals[0].city = '火星';
  bad.factions[0].ruler = '無名氏';
  assert.throws(() => M.importScenario(bad), (e) => /火星/.test(e.message) && /無名氏/.test(e.message));
  const sample = M.register(M.importScenario(M.sample()));
  TK.SCENARIO = sample;
  const s2 = E.newGame('zheng', 4);
  for (let i = 0; i < 18 && !s2.over; i++) E.endTurn(s2);
  assert(!(s2.events_done || {}).chenggong_dies);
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

test('1626 時代結算：到 1662 年 2 月，擁有台南且城數最多者稱霸；擁有台南優先於城數', () => {
  TK.SCENARIO = TK.SCENARIOS.find((x) => x.id === '1626');
  const s = E.newGame('zhilong', 7);
  assert(E.deadlineInfo(s) && E.deadlineInfo(s).key === '台南');
  s.year = 1662; s.month = 1;
  assert(!E.checkEnd(s), '還沒到期就結束了');
  s.month = 2;
  // 鄭芝龍城數較多，但台南在荷蘭手上 → 荷蘭稱霸，玩家（鄭芝龍）落敗
  assert(s.cities.台南.owner === 'voc');
  let o = E.checkEnd(s);
  assert(o && o.result === 'lose' && o.deadline && o.faction === 'voc', JSON.stringify(o));
  // 拿下台南 → 稱霸
  s.over = null; s.cities.台南.owner = 'zhilong';
  o = E.checkEnd(s);
  assert(o && o.result === 'win' && o.faction === 'zhilong', JSON.stringify(o));
  // 其他劇本沒有時代結算
  TK.SCENARIO = TK.SCENARIOS.find((x) => x.id === '1661');
  const s2 = E.newGame('zheng', 7);
  assert(!E.deadlineInfo(s2));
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
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node taiwan/tools/spec_tables.js');
});

console.log(`\n${passed} tests passed`);
