// 歐洲共用引擎的單元測試。執行：node europe/test/engine.test.js [ww1|ww2|napoleon，預設全部]
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { load } = require('../tools/load.js');
const games = process.argv[2] ? [process.argv[2]] : ['ww1', 'ww2', 'napoleon'].filter((g) => fs.existsSync(path.join(__dirname, '..', g, 'theme.js')));
let failed = 0, count = 0;
for (const game of games) {
  const TK = load(game), E = TK.Engine, W = TK.TUNING.war;
  const start = (fid, sc, mode) => { TK.SCENARIO = sc ? TK.scenarioById(sc) : TK.SCENARIOS[0]; return E.newGame(fid || TK.SCENARIO.factions.find((f) => f.side).id, 7, mode || 'historical', 'normal'); };
  const test = (name, fn) => { count++; try { fn(); console.log(`  ✓ [${game}] ${name}`); } catch (e) { failed++; console.log(`  ✗ [${game}] ${name}\n    ${e.message}`); } };
  // 找一組「我方城 → 相鄰敵城（陸路）」
  const front = (s, fid) => { for (const c of E.citiesOf(s, fid)) for (const [t, via] of Object.entries(E.reach(s, c.id))) if (!E.isSea(s, via, t) && E.officers(s, c.id).length) return [c, s.cities[t], via]; return []; };
  const anyFront = () => { for (const sc of TK.SCENARIOS) for (const f of sc.factions.filter((x) => x.side)) { const s = start(f.id, sc.id), r = front(s, f.id); if (r[0]) return [s, ...r]; } throw new Error('找不到前線'); };

  test('劇本：城市、道路、人物、小傳與事件都完整', () => {
    for (const sc of TK.SCENARIOS) {
      const s = start(null, sc.id), seen = new Set(), q = [Object.keys(s.cities)[0]];
      while (q.length) { const id = q.pop(); if (!seen.has(id)) { seen.add(id); q.push(...E.neighbors(s, id)); } }
      assert.strictEqual(seen.size, Object.keys(s.cities).length, `${sc.title} 有城走不到`);
      for (const side of ['A', 'B']) assert(sc.factions.some((f) => f.side === side && f.major), `${sc.title} ${side} 沒有主要國家`);
      for (const f of sc.factions) { assert(f.color && TK.THEME.flags[f.id], `${f.name} 缺顏色或旗幟`); for (const c of f.core) assert.strictEqual(s.cities[c].owner, f.id, `${sc.title}：${f.name} 開局沒有核心城市 ${c}`); }
      for (const [, , f, list] of sc.plan) { assert(sc.factions.some((x) => x.id === f), `攻勢計畫沒有 ${f}`); for (const c of list.split(/\s+/)) assert(s.cities[c], `攻勢計畫沒有城 ${c}`); }
    }
    for (const n of Object.keys(TK.PEOPLE.STATS)) { assert(TK.BIOS[n] && TK.BIOS[n].bio.length > 15 && TK.PEOPLE.title[n], `${n} 缺小傳或頭銜`); assert(TK.SCENARIOS.some((sc) => sc.generals.some((g) => g.name === n)), `${n} 沒有在任何劇本登場`); }
  });
  test('事件：說話者、人物、勢力、城市都存在，效果都能執行', () => {
    const names = TK.PEOPLE.STATS, fids = new Set(TK.SCENARIOS.flatMap((s) => s.factions.map((f) => f.id))), city = new Set(TK.WORLD.cities.map((c) => c.id));
    for (const sc of TK.SCENARIOS) for (const ev of sc.events) {
      const sets = [ev].concat(ev.choices || []);
      for (const x of sets) for (const [who] of x.lines) assert(!who || names[who], `${ev.id} 說話者 ${who}`);
      for (const e of sets.flatMap((x) => x.effects || [])) {
        for (const k of ['heir', 'general']) assert(!e[k] || names[e[k]], `${ev.id} 人物 ${e[k]}`);
        assert(!e.faction || fids.has(e.faction), `${ev.id} 勢力 ${e.faction}`);
        for (const c of [e.city].concat(e.cities || []).filter(Boolean)) assert(city.has(c), `${ev.id} 城市 ${c}`);
      }
      for (const [k, v] of Object.entries(ev.cond)) {
        if (['fighting', 'neutral'].includes(k)) for (const f of v) assert(fids.has(f), `${ev.id} 條件 ${f}`);
        if (k === 'owner') for (const [c, f] of Object.entries(v)) assert(city.has(c) && fids.has(f), `${ev.id} 條件 ${c}`);
        if (k === 'active') for (const n of v) assert(names[n], `${ev.id} 條件 ${n}`);
        assert(['from', 'until', 'month', 'fighting', 'neutral', 'owner', 'active', 'after', 'player', 'not_player', 'flags', 'not_flags', 'losing', 'chance'].includes(k), `${ev.id} 未知條件 ${k}`);
      }
      const s = start(null, sc.id);
      s.mode = 'historical'; s.player = null;
      const one = Object.assign({}, ev, { cond: {} }), keep = sc.events;
      sc.events = [one];
      try { TK.Events.run(s); if (ev.choices) for (let i = 0; i < ev.choices.length; i++) TK.Events.choose(start(null, sc.id), ev.id, i); } finally { sc.events = keep; }
    }
  });
  test('陣營：同盟不能互打，中立國不能打，敵對可以', () => {
    const [s, c, t] = anyFront(), fs_ = Object.values(s.factions), me = c.owner;
    assert(E.enemies(s, me, t.owner));
    const ally = fs_.find((f) => f.id !== me && f.side === s.factions[me].side);
    if (ally) { assert(E.allied(s, me, ally.id)); assert(!E.enemies(s, me, ally.id)); }
    for (const x of Object.values(s.cities).filter((y) => E.citiesOf(s, me).some((m) => E.reach(s, m.id)[y.id]))) assert(E.enemies(s, me, x.owner));
    const n = Object.values(s.cities).find((x) => !E.sideOf(s, x.owner));
    if (n) assert(/中立/.test(E.attackBlock(s, c.id, n, { inf: 5000 })));
  });
  test('戰壕：越深守方越強，砲兵可以抵消，陷落後歸零', () => {
    const [s, c, t] = anyFront(), art = { inf: 0.4, tank: 0, art: 0.6, air: 0, navy: 0, cav: 0 }, inf = { inf: 1, tank: 0, art: 0, air: 0, navy: 0, cav: 0 };
    t.trench = 3;
    if (W.trenchDef) { assert(E.trenchMult(t, inf) > 1.3); assert(E.trenchMult(t, art) < E.trenchMult(t, inf)); }
    c.troops = 200000; c.mix = null; c.train = 100; c.food = 1e5; t.troops = 2000; t.mix = null; E.mixOf(c); E.mixOf(t);
    const g = E.officers(s, c.id)[0], owner = c.owner;
    const r = E.exec(s, owner, { type: 'attack', city: c.id, general: g.id, target: t.id, units: { inf: Math.min(c.mix.inf, 60000), art: Math.min(c.mix.art, 20000) } });
    assert(r.ok, r.msg); assert.strictEqual(r.battle.result, 'win'); assert(E.sideOf(s, t.owner) === s.factions[owner].side); assert.strictEqual(t.trench, 0);
    for (const x of Object.values(s.cities)) assert.strictEqual(E.unitsTotal(E.mixOf(x)), x.troops);
  });
  test('登陸：渡海要帶足海軍', () => {
    for (const sc of TK.SCENARIOS) for (const f of sc.factions.filter((x) => x.side)) { const s = start(f.id, sc.id);
      for (const c of E.citiesOf(s, f.id)) for (const [t, via] of Object.entries(E.reach(s, c.id))) if (E.isSea(s, via, t)) {
        assert(/海軍/.test(E.attackBlock(s, c.id, s.cities[t], { inf: 9000, navy: 100 })));
        assert.strictEqual(E.attackBlock(s, c.id, s.cities[t], { inf: 7000, navy: 3000 }), ''); return; } }
    throw new Error('沒有海路目標');
  });
  test('投降：核心城市淪陷滿期就退出戰爭，將領投奔盟友', () => {
    for (const sc of TK.SCENARIOS) { const s0 = start(null, sc.id), small = Object.values(s0.factions).find((f) => f.side && !f.major && E.citiesOf(s0, f.id).length === 1 && s0.start.A && Object.values(s0.factions).some((x) => x.side === f.side && x.id !== f.id));
      if (!small) continue;
      const s = start(Object.values(s0.factions).find((f) => f.side === small.side && f.id !== small.id).id, sc.id), foe = Object.values(s.factions).find((f) => f.side && f.side !== small.side);
      const cap = s.cities[small.core[0]], n = Object.values(s.generals).filter((g) => g.faction === small.id && !g.ruler).length;
      cap.owner = foe.id;
      for (let i = 0; i <= W.capitulate; i++) E.warTick(s);
      assert(!s.factions[small.id].alive, `${small.name} 應該退出戰爭`);
      assert(Object.values(s.generals).every((g) => g.faction !== small.id || g.status !== 'active'));
      assert(n === 0 || Object.values(s.generals).some((g) => g.status === 'active')); return; }
  });
  test('勝負：敵方主要國家全部投降就獲勝；時間到會停戰評等', () => {
    const s = start(), me = s.factions[s.player];
    for (const f of Object.values(s.factions).filter((x) => x.major && x.side !== me.side && x.side)) E.leaveWar(s, f.id);
    E.checkEnd(s); assert.strictEqual(s.over.result, 'win'); assert(s.over.rank);
    const s2 = start(); [s2.year, s2.month] = s2.limit; E.checkEnd(s2); assert.strictEqual(s2.over.result, 'end');
    const s3 = start(); E.leaveWar(s3, s3.player); E.checkEnd(s3); assert.strictEqual(s3.over.result, 'lose');
  });
  test('外交：援助提高友好度，邀請成功就加入我方', () => {
    for (const sc of TK.SCENARIOS) { const s = start(null, sc.id), n = Object.values(s.factions).find((f) => TK.Diplomacy.neutral(f)); if (!n) continue;
      const g = Object.values(s.generals).filter((x) => x.faction === s.player && x.status === 'active').sort((a, b) => b.cha - a.cha)[0], c = s.cities[g.city]; c.gold = 9000;
      const r = E.exec(s, s.player, { type: 'diplo', action: 'gift', target: n.id, general: g.id, gold: 3000 }); assert(r.ok && r.gain > 0, r.msg);
      const side = s.factions[s.player].side; TK.Diplomacy.addRel(s, side, n.id, 100);
      for (let i = 0; i < 40 && n.dormant; i++) { g.acted = false; c.gold = 9000; TK.Diplomacy.addRel(s, side, n.id, 20); E.exec(s, s.player, { type: 'diplo', action: 'invite', target: n.id, general: g.id }); }
      assert.strictEqual(n.side, side); assert(E.citiesOf(s, n.id).every((x) => !x.locked)); return; }
  });
  test('支援與移動：數量守恆，只能送給盟友', () => {
    for (const sc of TK.SCENARIOS) for (const f of sc.factions.filter((x) => x.side)) { const s = start(f.id, sc.id);
      const c = E.citiesOf(s, f.id).find((x) => E.officers(s, x.id).length && E.aidTo(s, x.id).length && x.troops > 5000); if (!c) continue;
      const t = s.cities[E.aidTo(s, c.id)[0]], sum = c.troops + t.troops, g = E.officers(s, c.id)[0];
      const r = E.exec(s, f.id, { type: 'aid', city: c.id, general: g.id, dest: t.id, units: { inf: 1000 }, gold: 10, food: 10 }); assert(r.ok, r.msg);
      assert.strictEqual(c.troops + t.troops, sum); assert.strictEqual(g.city, c.id); assert(!E.exec(s, f.id, { type: 'aid', city: c.id, general: g.id, dest: c.id, units: {}, gold: 5 }).ok); return; }
  });
  test('兵種：時代未到或沒有設施不能徵', () => {
    const s = start();
    for (const [k, u] of Object.entries(E.UNITS)) {
      if (u.from) { const c = Object.values(s.cities).find((x) => !u.needs || x[u.needs]); const [y, m] = u.from; Object.assign(s, { year: y, month: m }); assert(E.canDraft(c, k, s)); if (y * 12 + m > TK.SCENARIOS[0].year * 12 + TK.SCENARIOS[0].month) { s.year = y - 1; assert(!E.canDraft(c, k, s)); } }
      if (u.needs) { const c = Object.values(s.cities).find((x) => !x[u.needs]); assert(!E.canDraft(c, k, s)); }
    }
  });
  test('存檔：轉成 JSON 再讀回，結果相同', () => {
    const a = start(null, null, 'free'), b = JSON.parse(JSON.stringify(a));
    for (let i = 0; i < 6; i++) { E.endTurn(a); E.endTurn(b); }
    assert.strictEqual(JSON.stringify(a.cities), JSON.stringify(b.cities));
  });
  if (game === 'ww1') {
    test('一戰：封鎖逐年壓低同盟國收入，潛艇戰壓低英國收入', () => {
      const s = start('germany'); assert.strictEqual(E.incomeMult(s, 'germany'), 1); s.year = 1917; assert(E.incomeMult(s, 'germany') < 0.85);
      assert.strictEqual(E.incomeMult(s, 'britain'), 1); s.flags.uboat = true; assert(E.incomeMult(s, 'britain') < 1);
    });
    test('一戰：不打無限制潛艇戰，美國就不會參戰', () => {
      const s = start('germany', '1916'); s.year = 1917; s.month = 2;
      TK.Events.run(s); assert(s.choices.includes('uboat')); TK.Events.choose(s, 'uboat', 1);
      s.month = 4; TK.Events.run(s); assert(!s.flags.usa);
      const t = start('germany', '1916'); t.year = 1917; t.month = 2; TK.Events.run(t); TK.Events.choose(t, 'uboat', 0); t.month = 4; TK.Events.run(t); assert(t.flags.usa); assert.strictEqual(t.generals['潘興'].status, 'active');
    });
  }
}
console.log(failed ? `${failed}／${count} 項失敗` : `全部通過（${count} 項）`);
process.exitCode = failed ? 1 : 0;
