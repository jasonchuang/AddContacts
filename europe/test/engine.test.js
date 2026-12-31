// 歐洲共用引擎的單元測試。執行：node europe/test/engine.test.js [ww1|ww2|napoleon|usa|mongol|russia，預設全部]
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { load } = require('../tools/load.js');
const games = process.argv[2] ? [process.argv[2]] : ['ww1', 'ww2', 'napoleon', 'usa', 'mongol', 'russia'].filter((g) => fs.existsSync(path.join(__dirname, '..', g, 'theme.js')));
let failed = 0, count = 0;
for (const game of games) {
  const TK = load(game), E = TK.Engine, W = TK.TUNING.war;
  const start = (fid, sc, mode) => { TK.SCENARIO = sc ? TK.scenarioById(sc) : TK.SCENARIOS[0]; const s = E.newGame(fid || TK.SCENARIO.factions.find((f) => f.side).id, 7, mode || 'historical', 'normal'); if (!mode || mode !== 'calm') for (const f of Object.values(s.factions)) f.calm = false; return s; }; // 一般規則都在交戰狀態下測；mode 寫 'calm' 保留「尚未參戰」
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
  test('頭像：西洋人物不用東亞臉的通用圖，日本將領不用西洋臉', () => {
    const files = {}, dirs = ['core', game].map((d) => path.join(__dirname, '..', d, 'portraits'));
    for (const d of dirs) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.jpg')) files[f.slice(0, -4)] = f.slice(0, -4);
    TK.PORTRAIT_FILES = files;
    const p = path.join(__dirname, '../core/js/portraits.js'); delete require.cache[p]; require(p);
    const japan = new Set(TK.SCENARIOS.flatMap((sc) => sc.generals.filter((g) => g.faction === 'japan').map((g) => g.name)).concat(['小磯國昭', '鈴木貫太郎', '豐田副武', '八原博通', '島田叡'], TK.THEME.JAPAN || []));
    for (const sc of TK.SCENARIOS) for (const g of sc.generals) for (const mode of ['full', 'head']) {
      const a = TK.Portrait.art(g, mode); assert(a, `${g.name} 沒有頭像`);
      if (japan.has(g.name)) assert(!a.startsWith('通用_'), `${g.name} 用了西洋臉 ${a}`); else assert(!a.startsWith('_通用') || (TK.THEME.HAN || []).includes(g.name), `${g.name} 還在用東亞臉 ${a}`);
    }
    for (const k of new Set(TK.SCENARIOS.flatMap((sc) => sc.generals.map((g) => TK.THEME.genericOf && TK.THEME.genericOf(g.name)).filter(Boolean)))) assert(files[k], `缺通用圖 ${k}`);
  });
  test('事件：說話者、人物、勢力、城市都存在，效果都能執行', () => {
    const names = TK.PEOPLE.STATS, fids = new Set(TK.SCENARIOS.flatMap((s) => s.factions.map((f) => f.id))), city = new Set(Object.values(TK.MAPS).flatMap((m) => m.cities.map((c) => c.id)));
    for (const sc of TK.SCENARIOS) for (const ev of sc.events) {
      const sets = [ev].concat(ev.choices || []);
      for (const x of sets) for (const [who] of x.lines) assert(!who || names[who], `${ev.id} 說話者 ${who}`);
      for (const e of sets.flatMap((x) => x.effects || [])) {
        for (const k of ['heir', 'general']) assert(!e[k] || names[e[k]], `${ev.id} 人物 ${e[k]}`);
        assert(!e.faction || fids.has(e.faction), `${ev.id} 勢力 ${e.faction}`);
        for (const c of [e.city].concat(e.cities || []).filter(Boolean)) assert(city.has(c), `${ev.id} 城市 ${c}`);
      }
      for (const [k, v] of Object.entries(ev.cond)) {
        if (['fighting', 'neutral', 'calm'].includes(k)) for (const f of v) assert(fids.has(f), `${ev.id} 條件 ${f}`);
        if (k === 'owner') for (const [c, f] of Object.entries(v)) assert(city.has(c) && fids.has(f), `${ev.id} 條件 ${c}`);
        if (k === 'hold') assert(['A', 'B'].includes(v[0]) && v[1].length && v[1].every((c) => city.has(c)), `${ev.id} 條件 hold`);
        if (k === 'active') for (const n of v) assert(names[n], `${ev.id} 條件 ${n}`);
        assert(['from', 'until', 'month', 'fighting', 'neutral', 'calm', 'owner', 'hold', 'later', 'active', 'after', 'player', 'not_player', 'flags', 'not_flags', 'losing', 'chance', 'gone', 'size'].includes(k), `${ev.id} 未知條件 ${k}`);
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
    if (W.trenchDef) { assert(E.trenchMult(t, inf) > 1 + W.trenchDef * 2); assert(E.trenchMult(t, art) < E.trenchMult(t, inf)); }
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
    assert(TK.SCENARIOS.every((x) => !(TK.MAPS[x.map] || { sea: [1] }).sea.length), '沒有海路目標'); // 整款都沒有海路的遊戲（例：草原）不用測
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
  if (game === 'ww2') {
    test('指揮室：每份簡報都對得上抉擇、參謀、城市；意見互相矛盾，情報有可靠也有未證實', () => {
      for (const [id, b] of Object.entries(TK.BRIEFINGS)) {
        const scs = TK.SCENARIOS.filter((x) => (x.events || []).some((e) => e.id === id && e.choices)); assert(scs.length, `${id} 沒有對應的抉擇`);
        for (const sc of scs) {
          const ev = sc.events.find((e) => e.id === id), s = start(ev.chooser, sc.id), has = (c) => Array.isArray(c) || !!s.cities[c];
          assert([...b.focus, ...(b.view || []), ...b.arrows.flatMap((a) => [a.f, a.t])].every(has), `${sc.id} ${id} 有不存在的城`);
          for (const x of b.staff) { assert(s.generals[x.who], `${id} 沒有 ${x.who}`); assert(ev.choices[x.pick], `${id} ${x.who} 主張的選項不存在`); }
        }
        assert(new Set(b.staff.map((x) => x.pick)).size > 1, `${id} 參謀意見都一樣`); assert(new Set(b.intel.map((x) => x[0])).size === 2, `${id} 情報沒有分可靠與未證實`);
        for (const x of b.staff) assert(b.arrows.some((a) => a.plan === x.pick) || /死守|守住/.test(x.say + scs[0].events.find((e) => e.id === id).choices[x.pick].label), `${id} ${x.who} 的主張沒有畫在地圖上`);
      }
    });
    test('戰後檢討：資料對得上抉擇、簡報與城市；未證實的情報都有答案，沒走的路都有推測', () => {
      const seen = new Set();
      for (const [k, r] of Object.entries(TK.REVIEWS)) {
        const can = (x) => (e) => r.decisions[e.id] && (e.cond.fighting || []).concat(e.chooser).every((f) => x.factions.some((y) => y.id === f)), scs = TK.SCENARIOS.filter((x) => (x.events || []).some(can(x))); // 只看抉擇真的會出現的劇本（交戰國都在場）
        assert(scs.length, `${k} 在每個劇本都不會出現`); for (const sc of scs) { const s = start(null, sc.id), has = (c) => Array.isArray(c) || !!s.cities[c];
        assert([...r.focus, ...r.key, ...r.view, ...Object.keys(r.own), ...r.steps.flatMap((x) => [...(x.view || []), ...Object.keys(x.own || {}), ...x.arrows.flatMap((a) => [a.f, a.t])])].every(has), `${k} 有不存在的城`);
        assert([r.own, ...r.steps.map((x) => x.own || {})].every((o) => Object.values(o).every((f) => s.factions[f])), `${k} 有不存在的國家`);
        assert(r.end.done.every((id) => TK.Events.findEvent(s, id)), `${k} 的結束條件對不上事件`); assert(r.steps.length >= 4);
        for (const [id, d] of Object.entries(r.decisions)) { seen.add(id);
          const ev = TK.Events.findEvent(s, id), b = TK.BRIEFINGS[id]; assert(ev && b, `${id} 沒有抉擇或簡報`); assert(ev.choices[d.pick] && r.steps[d.at], `${id} 史實的選項或時刻不存在`);
          assert.strictEqual(d.truth.length, b.intel.filter((x) => !x[0]).length, `${id} 未證實的情報沒有全部公布`); assert(d.truth.every((x) => ['屬實', '大致屬實', '有誤'].includes(x[0])) && d.unknown.length);
          assert.deepStrictEqual(Object.keys(d.what).map(Number).sort(), ev.choices.map((_, i) => i).filter((i) => i !== d.pick), `${id} 沒走的路沒有寫齊`); } }
      }
      assert.deepStrictEqual([...seen].sort(), Object.keys(TK.BRIEFINGS).sort());
    });
    test('戰後檢討：玩家做過決定、戰役打完才輪到，只演一次；電腦的決定與舊存檔不會觸發', () => {
      const A = TK.Aftermath, s = start('germany', '1940'); s.choices = ['halt_order']; s.events_done.halt_order = E.ymOf(s);
      const foe = A.forces(s, TK.REVIEWS.dunkirk.focus).foe.total; assert.deepStrictEqual(A.due(s), []);
      TK.Events.choose(s, 'halt_order', 1); assert.strictEqual(s.picks.halt_order.pick, 1); assert.strictEqual(s.picks.halt_order.foe, foe, '要記下效果發生之前的兵力'); assert.deepStrictEqual(A.due(s), []);
      s.month += 1; assert.deepStrictEqual(A.due(s), ['dunkirk']); assert.deepStrictEqual(A.list(s), []); A.mark(s, 'dunkirk'); assert.deepStrictEqual(A.due(s), []); assert.deepStrictEqual(A.list(s), ['dunkirk']);
      const t = start('britain', '1940'); t.events_done.halt_order = 0; TK.Events.choose(t, 'halt_order', 0, true); assert(!t.picks); assert.deepStrictEqual(A.due(t), []);
      Object.assign(s, { choices: ['blue_choice'], year: 1942, month: 7 }); TK.Events.choose(s, 'blue_choice', 0); Object.assign(s, { choices: ['winter_storm'], year: 1943, month: 4 });
      assert.deepStrictEqual(A.due(s), [], '還有抉擇沒做完'); TK.Events.choose(s, 'winter_storm', 1); assert.deepStrictEqual(A.due(s), ['stalingrad']); assert.deepStrictEqual(A.made(s, 'stalingrad'), ['blue_choice', 'winter_storm']);
      assert.deepStrictEqual(JSON.parse(JSON.stringify(s)).picks, s.picks);
    });
    test('戰線還沒推到那裡：不進指揮室也不檢討；新的抉擇只給玩家，電腦不受影響', () => {
      const A = TK.Aftermath, s = start('germany', '1944'), when = TK.BRIEFINGS.bulge.when; Object.assign(s, { year: 1944, month: 12, choices: ['bulge'] });
      assert(!TK.Events.holds(s, when)); TK.Events.choose(s, 'bulge', 0); assert(!(s.picks || {}).bulge);
      s.cities['布魯塞爾'].owner = 'britain'; assert(TK.Events.holds(s, when)); s.choices = ['bulge']; TK.Events.choose(s, 'bulge', 0); assert.strictEqual(s.picks.bulge.pick, 0);
      assert.deepStrictEqual(A.due(s), []); Object.assign(s, { year: 1945, month: 4 }); assert.deepStrictEqual(A.due(s), ['ardennes']);
      for (const id of ['typhoon', 'moscow_def', 'kursk_su', 'bulge_us', 'desert_tanks', 'fortress']) { const ev = TK.SCENARIOS.flatMap((x) => x.events).find((e) => e.id === id); assert(ev && ev.cond.player === ev.chooser, id); }
      const b = start('germany', '1940'), f = TK.REVIEWS.moscow.focus; assert.strictEqual(A.forces(b, f).foe.total, 0, '還沒開戰，蘇聯是中立'); assert(A.forces(b, f, TK.REVIEWS.moscow.foes).foe.total > 0);
    });
    const run = (s, y, m, pick) => { TK.Events.run(s); while (!s.over && s.year * 12 + s.month < y * 12 + m) { for (const id of (s.choices || []).slice()) TK.Events.choose(s, id, (pick || {})[id] || 0); if (!s.over) E.endTurn(s); } return s; };
    test('二戰：攻蘇時電腦的德國把將領與主力分到三個出發地，玩家的德國不動（#70）', () => {
      const go = (fid) => {
        const s = start(fid, '1940'); s.year = 1941; s.month = 6; s.choices = [];
        for (const c of ['柯尼斯堡', '華沙', '克拉科夫']) s.cities[c].owner = 'germany';
        const where = JSON.stringify(Object.values(s.generals).filter((g) => g.faction === 'germany').map((g) => g.city));
        TK.Events.run(s); if (s.choices.includes('barbarossa')) TK.Events.choose(s, 'barbarossa', 0); assert(s.flags.invaded, '沒有攻蘇');
        return [s, where === JSON.stringify(Object.values(s.generals).filter((g) => g.faction === 'germany').map((g) => g.city))];
      };
      const [ai, same] = go('soviet'); assert(!same);
      for (const c of ['柯尼斯堡', '華沙', '克拉科夫']) assert(E.officers(ai, c).length >= 2 && ai.cities[c].troops > 30000, c);
      assert(go('germany')[1], '玩家的將領被搬走了');
    });
    test('二戰 1944：巴黎交還法國時，美軍退到鄰近的城不會消失；之後英軍進到里爾（#71）', () => {
      const s = start('soviet', '1944'); Object.assign(s, { year: 1944, month: 8, choices: [] }); s.mode = 'historical';
      for (const c of ['康城', '巴黎']) s.cities[c].owner = 'usa'; Object.assign(s.cities['巴黎'], { troops: 100000, mix: null }); E.mixOf(s.cities['巴黎']); E.addUnits(s.factions.france.alive ? s.cities['阿爾及爾'] : s.cities['巴黎'], E.emptyUnits(), 60);
      const n = () => E.citiesOf(s, 'usa').reduce((a, c) => a + c.troops, 0), before = n(); TK.Events.run(s);
      assert.strictEqual(s.cities['巴黎'].owner, 'france'); assert.strictEqual(s.cities['巴黎'].troops, 30000); assert(Math.abs(before - 30000 - n()) < 10, `美軍 ${before} → ${n()}`);
      assert.strictEqual(s.cities['里爾'].owner, 'britain'); assert(E.officers(s, '里爾').some((g) => g.id === '蒙哥馬利' || g.name === '蒙哥馬利')); assert.strictEqual(E.unitsTotal(E.mixOf(s.cities['里爾'])), s.cities['里爾'].troops);
      const g = start('germany', '1944'); Object.assign(g, { year: 1944, month: 8, choices: [] }); g.mode = 'historical'; g.cities['巴黎'].owner = 'usa'; TK.Events.run(g); assert.strictEqual(g.cities['里爾'].owner, 'germany', '玩家的城不能直接被拿走');
    });
    test('二戰 1944：玩家的德國先決定守或退，蘇軍的攻勢等到下個月（later）', () => {
      const s = start('germany', '1944'); s.mode = 'historical'; s.choices = []; TK.Events.run(s); assert(s.choices.includes('fortress')); assert.strictEqual(s.events_done.bagration, undefined);
      TK.Events.choose(s, 'fortress', 1); s.month = 7; TK.Events.run(s); assert(s.events_done.bagration !== undefined);
      const r = start('soviet', '1944'); r.mode = 'historical'; r.choices = []; TK.Events.run(r); assert(r.choices.includes('bagration'));
    });
    test('二戰 1938：參戰前可以發展內政但不能進攻，也不會提早分勝負', () => {
      const s = start('germany', '1938', 'calm'); s.mode = 'historical';
      const c = s.cities['萊比錫'], g = E.officers(s, c.id)[0], gold = c.gold;
      assert(/還沒有參戰/.test(E.attackBlock(s, c.id, s.cities['布拉格'], { inf: 9000 }))); assert.deepStrictEqual(E.reach(s, c.id), {});
      assert(!E.enemies(s, 'germany', 'czech') && !E.allied(s, 'france', 'britain'));
      assert(E.exec(s, 'germany', { type: 'draft', city: c.id, general: g.id, unit: 'inf', amount: 1000 }).ok); assert(c.gold < gold);
      run(s, 1939, 8); assert(!s.over); assert.strictEqual(s.cities['布拉格'].owner, 'germany'); assert(E.calm(s, 'poland'));
    });
    test('二戰 1938：1939 年 9 月開戰，波蘭東部歸蘇聯，1940 年 5 月低地國參戰', () => {
      const s = start('britain', '1938', 'calm'); s.mode = 'historical'; run(s, 1939, 9);
      assert(E.enemies(s, 'germany', 'poland') && E.enemies(s, 'britain', 'germany') && E.enemies(s, 'france', 'germany')); assert.strictEqual(s.cities['但澤'].owner, 'germany');
      run(s, 1939, 10); assert.strictEqual(s.cities['倫貝格'].owner, 'soviet'); assert(s.cities['倫貝格'].locked); assert.strictEqual(s.cities['里爾'].owner, 'britain');
      run(s, 1940, 5); assert(E.enemies(s, 'belgium', 'germany')); assert.strictEqual(s.factions.britain.ruler, '邱吉爾'); assert(s.events_done.sickle !== undefined);
      for (const x of Object.values(s.cities)) assert.strictEqual(E.unitsTotal(E.mixOf(x)), x.troops);
    });
    test('二戰 1938：捷克拒絕割讓就立刻開戰；亡國依撐過的月數評等', () => {
      const s = start('czech', '1938', 'calm'); s.mode = 'historical'; TK.Events.run(s); TK.Events.choose(s, 'munich', 1);
      assert(E.enemies(s, 'czech', 'germany') && E.calm(s, 'france'));
      s.year = 1939; s.month = 12; E.leaveWar(s, 'czech'); assert.strictEqual(s.over.rank, '甲等'); assert.strictEqual(s.over.months, 15);
    });
    test('二戰 1938：不作保證則英國到 1940 年 5 月才參戰；自由模式到期自動開戰', () => {
      const s = start('britain', '1938', 'calm'); s.mode = 'historical'; run(s, 1939, 10, { guarantee: 1 }); assert(E.calm(s, 'britain') && !E.calm(s, 'france'));
      run(s, 1940, 5); assert(!E.calm(s, 'britain'));
      const f = start('poland', '1938', 'calm'); f.mode = 'free'; run(f, 1939, 9); assert(E.calm(f, 'poland')); run(f, 1939, 11); assert(!E.calm(f, 'poland') || f.over);
    });
  }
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
  if (TK.MAPS.pacific && TK.scenarioById('midway')) {
    const isle = (k) => TK.MAPS.pacific.cities.find((c) => c.id === k);
    test('太平洋：地圖、海路與歐洲分開，城市點落在畫面內且不重疊', () => {
      const cs = TK.MAPS.pacific.cities, s = start('japan', 'midway'), eu = TK.SCENARIOS.find((x) => !x.map);
      for (const a of cs) { assert(a.x > 0 && a.y > 0, a.id); for (const b of cs) assert(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 40, `${a.id} 與 ${b.id} 太近`); }
      assert.strictEqual(s.map, 'pacific'); assert(!s.cities['倫敦'] && s.cities['中途島']); assert(isle('中途島').isle);
      assert(E.isSea(s, '珍珠港', '中途島') || E.isSea(s, '中途島', '珍珠港')); assert(E.neighbors(s, '東京').includes('吳'));
      if (eu) { const t = start(null, eu.id); assert(!t.cities['中途島'], '歐洲劇本不該有太平洋的島'); }
      for (const ev of TK.SCENARIOS.filter((x) => !x.map).flatMap((x) => x.events)) assert(!ev.id.startsWith('pac_'), `${ev.id} 不該在歐洲發生`);
    });
    test('太平洋：台灣是日本的據點，夾在沖繩與馬尼拉之間；台灣沖航空戰的抉擇有不同後果', () => {
      const s = start('japan', 'midway'); assert.strictEqual(s.cities['台灣'].owner, 'japan'); assert.deepStrictEqual(E.neighbors(s, '台灣').sort(), ['沖繩', '馬尼拉'].sort()); assert(E.isSea(s, '台灣', '沖繩'));
      const play = (i) => { const j = start('japan', 'midway'); j.year = 1944; j.month = 10; for (const ev of TK.SCENARIO.events) if (ev.id !== 'pac_formosa') j.events_done[ev.id] = 0; const a = j.cities['台灣'].troops, m = j.cities['馬尼拉'].troops; TK.Events.run(j); assert(j.choices.includes('pac_formosa'), '沒有發生'); TK.Events.choose(j, 'pac_formosa', i); return [j.cities['台灣'].troops / a, j.cities['馬尼拉'].troops / m]; };
      const [a, b] = [play(0), play(1)]; assert(a[0] < 0.8 && b[0] < 0.8); assert(a[1] < 0.9 && b[1] === 1);
      // 還沒有台灣的舊存檔：讀進來之後能一路玩到結局
      const old = start('usa', 'midway'); delete old.cities['台灣']; for (const k of ['roads', 'sea']) old[k] = old[k].filter((r) => !r.includes('台灣'));
      for (let i = 0; i < 45 && !old.over; i++) { for (const id of (old.choices || []).slice()) TK.Events.choose(old, id, id === 'pac_return' ? 2 : 0); E.endTurn(old); TK.Events.run(old); }
      assert(old.year >= 1945 || old.over, '舊存檔沒有走到最後'); assert(old.events_done.pac_formosa === undefined);
    });
    test('太平洋：海軍與飛機在島嶼較強，坦克較弱', () => {
      const s = start('usa', 'midway'), i = s.cities['中途島'], land = Object.assign({}, i, { isle: false });
      for (const k of ['navy', 'air']) assert(E.unitWeight(k, s, i) > E.unitWeight(k, s, land), k);
      assert(E.unitWeight('tank', s, i) < E.unitWeight('tank', s, land));
    });
    test('太平洋：油源與潛艇壓低日本收入，美國逐年增產並有援軍', () => {
      const s = start('japan', 'midway'); assert.strictEqual(E.incomeMult(s, 'japan'), 1); assert.strictEqual(E.incomeMult(s, 'usa'), 1);
      s.cities['峇里巴板'].owner = 'australia'; const oil = E.incomeMult(s, 'japan'); assert(oil < 1);
      s.year = 1944; assert(E.incomeMult(s, 'japan') < oil); assert(E.incomeMult(s, 'usa') > 1.1);
      const n = s.cities['珍珠港'].troops; E.warTick(s); assert(s.cities['珍珠港'].troops > n); assert(E.rulesOf(s).status(s).length >= 2);
    });
    test('太平洋：防衛圈或據點全部失守才會停戰，只丟一座不算', () => {
      const fall = (fid, foe, ids) => { const s = start(fid, 'midway'); for (const c of ids) { s.cities[c].owner = foe; } for (let i = 0; i <= W.capitulate; i++) E.warTick(s); return s; };
      assert(!fall('japan', 'usa', ['塞班']).factions.japan.out); assert(!fall('usa', 'japan', ['中途島', '珍珠港']).factions.usa.out);
      const a = fall('japan', 'usa', ['塞班', '硫磺島', '沖繩']); assert(a.factions.japan.out || !a.factions.japan.alive); E.checkEnd(a); assert.strictEqual(a.over.result, 'lose');
      const b = fall('japan', 'usa', []); for (const c of ['珍珠港', '中途島', '荷蘭港', '努美亞']) b.cities[c].owner = 'japan'; for (let i = 0; i <= W.capitulate; i++) E.warTick(b); E.checkEnd(b); assert.strictEqual(b.over.result, 'win');
    });
    test('太平洋：破譯密碼與換彈抉擇各有不同後果', () => {
      const s = start('usa', 'midway'), n = s.cities['中途島'].troops; TK.Events.run(s); assert(s.choices.includes('pac_af')); TK.Events.choose(s, 'pac_af', 0); assert(s.cities['中途島'].troops > n && s.flags.ambush);
      const play = (i) => { const j = start('japan', 'midway'); TK.Events.run(j); for (const id of j.choices.slice()) TK.Events.choose(j, id, 0); j.month = 6; TK.Events.run(j); assert(j.choices.includes('pac_nagumo'), '沒有換彈抉擇'); const k = j.cities['吳'].troops; TK.Events.choose(j, 'pac_nagumo', i); return [j, j.cities['吳'].troops / k]; };
      const [a, ra] = play(0), [b, rb] = play(2); assert(ra < 0.7 && rb > 0.85); assert(a.flags.midway_lost && !b.flags.midway_lost);
      a.month = 7; TK.Events.run(a); assert.strictEqual(a.generals['山口多聞'].status, 'dead'); assert.strictEqual(b.generals['山口多聞'].status, 'active');
    });
  }
  if (game === 'ww2') {
    test('太平洋後期：日美兩方都會遇到三場戰役的抉擇，指揮室成立；澳洲玩家看到史實事件（#72）', () => {
      const meet = (fid, seen) => { const s = start(fid, 'leyte'); s.mode = 'historical'; s.choices = []; for (let i = 0; i < 9 && !s.over; i++) { TK.Events.run(s); for (const id of s.choices.slice()) { const w = (TK.BRIEFINGS[id] || {}).when; if (!w || TK.Events.holds(s, w)) seen.add(id); TK.Events.choose(s, id, 0); } s.month++; if (s.month > 12) { s.month = 1; s.year++; } } return s; };
      const u = new Set(), j = new Set(), a = new Set(); meet('usa', u); meet('japan', j); const s = meet('australia', a);
      for (const id of ['pac_halsey', 'pac_iwo_us', 'pac_shuri']) { assert(u.has(id), id); assert(!j.has(id) && !a.has(id), id); }
      for (const id of ['pac_kurita', 'pac_iwo_jp', 'pac_shuri_jp']) { assert(j.has(id), id); assert(!u.has(id) && !a.has(id), id); }
      for (const id of ['pac_leyte', 'pac_iwo', 'pac_okinawa']) assert(s.events_done[id] !== undefined, id);
    });
    test('太平洋後期：電腦照跳島計畫打，被繞過的島不打；美國至少要再拿下一座，日本才會投降（#72）', () => {
      const s = start('japan', 'leyte'), w = E.rulesOf(s).aiWants, c = s.cities; assert(!w(s, 'usa', c['特魯克']) && !w(s, 'usa', c['台灣']) && !w(s, 'usa', c['硫磺島']) && w(s, 'australia', c['馬尼拉']));
      Object.assign(s, { year: 1945, month: 2 }); assert(w(s, 'usa', c['硫磺島']) && !w(s, 'usa', c['沖繩'])); c['塞班'].owner = 'japan'; assert(w(s, 'usa', c['塞班']), '丟掉的城可以奪回');
      const mid = start('japan', 'midway'); assert(E.rulesOf(mid).aiWants(mid, 'usa', mid.cities['特魯克']), '中途島劇本不受限');
      const end = (iwo) => { const t = start('usa', 'leyte'); Object.assign(t, { year: 1945, month: 8, choices: [] }); t.mode = 'historical'; if (iwo) t.cities['硫磺島'].owner = 'usa'; TK.Events.run(t); return t.events_done.pac_end !== undefined; };
      assert(!end(false)); assert(end(true));
    });
    test('太平洋後期：打贏也要看任務，兩座都拿下才是甲等；沒有任務的劇本照舊（#72）', () => {
      const rank = (fid, own, kind) => { const s = start(fid, 'leyte'); for (const c of own) s.cities[c].owner = 'usa'; return E.settle(s, kind || 'win').rank; };
      assert.deepStrictEqual([rank('usa', ['硫磺島', '沖繩']), rank('usa', ['硫磺島']), rank('usa', [], 'limit')], ['甲等', '乙等', '丙等']);
      assert.strictEqual(rank('australia', ['馬尼拉']), '乙等', '盟友拿下的也算'); assert.strictEqual(E.goalsOf(start('japan', 'leyte')), null);
      const m = start('usa', 'midway'); assert.strictEqual(E.settle(m, 'win').rank, '甲等');
    });
  }
  if (game === 'usa') {
    const U = TK.USA, F = TK.TUNING.frontier, at = (fid, id, y, m) => { const s = start(fid, id, 'calm'); s.mode = 'historical'; if (y) { s.year = y; s.month = m; } return s; };
    test('美國：各劇本開局的星數正確，一季制的回合推進三個月', () => {
      for (const [id, n] of [['1775', 13], ['1803', 17], ['1846', 28], ['1861', 34], ['1866', 36]]) assert.strictEqual(U.stars(at(null, id)), n, id);
      const s = at('usa', '1803'); s.mode = 'free'; E.endTurn(s); assert.deepStrictEqual([s.year, s.month], [1803, 7]);
      const t = at('usa', '1775'); t.mode = 'free'; E.endTurn(t); assert.deepStrictEqual([t.year, t.month], [1775, 5]);
    });
    test('美國：準州達到條件就成為州，國旗多一顆星；民心不足就不行', () => {
      const s = at('usa', '1803'), c = s.cities['底特律'], n = U.stars(s); assert(U.territory(s, c));
      Object.assign(c, { settle: 100, order: F.stateOrder - 20 }); TK.THEME.scenarioRules['1803'].tick(s); assert(!c.state); assert.strictEqual(U.stars(s), n);
      c.order = 90; TK.THEME.scenarioRules['1803'].tick(s); assert(c.state); assert.strictEqual(U.stars(s), n + 1); assert(s.news.some((x) => /密西根/.test(x.title) && x.flag === 'usa'));
    });
    test('美國：路易斯安那購地不經戰鬥移轉，兩種抉擇結果不同；取得主權的空地可以設領地', () => {
      const buy = (i) => { const s = at('usa', '1803'); TK.Events.run(s); assert(s.choices.includes('louisiana')); TK.Events.choose(s, 'louisiana', i); return s; };
      const a = buy(0), b = buy(1); assert.strictEqual(a.cities['聖路易'].owner, 'usa'); assert(a.cities['小岩城'].claim); assert(!a.factions.france.alive || a.factions.france.out);
      assert.strictEqual(b.cities['紐奧良'].owner, 'usa'); assert.notStrictEqual(b.cities['聖路易'].owner, 'usa');
      const c = a.cities['聖路易'], g = E.officers(a, '路易斯維爾')[0]; g.city = c.id; Object.assign(c, { gold: 5000, food: 20000, troops: 12000, mix: null }); E.mixOf(c);
      const r = E.exec(a, 'usa', { type: 'settle', city: c.id, general: g.id, act: 'found', target: '小岩城' }); assert(r.ok, r.msg); assert.strictEqual(a.cities['小岩城'].owner, 'usa'); assert.strictEqual(g.city, '小岩城'); assert.strictEqual(c.troops, 12000 - F.foundTroops);
    });
    test('美國：外交購地成功就移轉並付款，錢不夠不能買', () => {
      const s = at('usa', '1866'), g = E.officers(s, '華盛頓')[0], c = s.cities['華盛頓']; TK.Diplomacy.addRel(s, 'A', 'russia', 100);
      for (const x of E.citiesOf(s, 'usa')) x.gold = 0; assert(!E.exec(s, 'usa', { type: 'buy', city: c.id, general: g.id, target: '錫特卡' }).ok);
      c.gold = 90000; let r; for (let i = 0; i < 60 && s.cities['錫特卡'].owner !== 'usa'; i++) { g.acted = false; r = E.exec(s, 'usa', { type: 'buy', city: c.id, general: g.id, target: '錫特卡' }); }
      assert.strictEqual(s.cities['錫特卡'].owner, 'usa'); assert(c.gold < 90000 && r.success);
    });
    test('美國：原住民依守住的家園與時間評等，團結度會下降，電腦只在家園一帶作戰', () => {
      const s = at('lakota', '1866'), early = U.homeScore(s, 'lakota'); s.year = 1885; assert(U.homeScore(s, 'lakota') > early); const full = U.homeScore(s, 'lakota'); s.cities['拉勒米堡'].owner = 'usa'; assert(U.homeScore(s, 'lakota') < full);
      const t = at('lakota', '1866'), c = t.cities['黑山'], g = E.officers(t, c.id)[0]; c.gold = 500; assert(E.exec(t, 'lakota', { type: 'council', city: c.id, general: g.id }).ok); const m = t.meter.lakota; assert(m > 0 && E.powerMult(t, 'lakota') > E.powerMult(at('lakota', '1866'), 'lakota')); TK.THEME.scenarioRules['1866'].tick(t); assert(t.meter.lakota < m);
      const W2 = TK.THEME.scenarioRules['1866'].aiWants; assert(!W2(t, 'lakota', t.cities['芝加哥']) && W2(t, 'lakota', t.cities['曼丹村']) && W2(t, 'usa', t.cities['黑山']));
    });
    test('美國：切羅基自治夠高就能留在家鄉，否則 1838 年面對淚之路', () => {
      const play = (m) => { const s = at('cherokee', '1803', 1834, 1), c = s.cities['新埃科塔']; s.flags.removal = true; s.meter.cherokee = m; c.order = 95; TK.Events.run(s); s.year = 1838; s.month = 4; TK.Events.run(s); return s; };
      const a = play(95), b = play(20); assert(a.flags.saved && !(a.choices || []).includes('trail_own')); assert(!b.flags.saved && b.choices.includes('trail_own'));
      TK.Events.choose(b, 'trail_own', 0); E.checkEnd(b); assert.strictEqual(b.over.result, 'lose'); assert.notStrictEqual(b.over.rank, '甲等');
    });
    test('美國：戰意歸零就談和；根特和約恢復原來的邊界', () => {
      const s = at('usa', '1775'); s.will = { britain: 0.1 }; TK.THEME.scenarioRules['1775'].tick(s); E.checkEnd(s); assert.strictEqual(s.over.result, 'win');
      const t = at('usa', '1803', 1815, 1); for (const f of ['britain', 'shawnee']) t.factions[f].calm = false; t.cities['底特律'].owner = 'britain'; t.cities['多倫多'].owner = 'usa'; t.events_done = {};
      const ev = TK.scenarioById('1803').events.find((x) => x.id === 'ghent'); for (const e of ev.effects) TK.Events.apply(t, e);
      assert(E.calm(t, 'britain') && !E.enemies(t, 'usa', 'britain')); assert.strictEqual(t.cities['底特律'].owner, 'usa'); assert.strictEqual(t.cities['多倫多'].owner, 'britain');
    });
    test('美國：封鎖壓低邦聯收入，解放宣言後黑人志願兵加入北軍', () => {
      const s = at('usa', '1861'), a = E.incomeMult(s, 'csa'); s.year = 1864; const b = E.incomeMult(s, 'csa'); s.cities['紐奧良'].owner = 'usa'; const c = E.incomeMult(s, 'csa'); assert(a > b && b > c);
      const n = () => E.citiesOf(s, 'usa').reduce((x, y) => x + y.troops, 0), n0 = n(); s.flags.emancipation = true; TK.THEME.scenarioRules['1861'].tick(s); assert.strictEqual(n() - n0, TK.TUNING.blockade.volunteers);
    });
    test('美國：橫貫鐵路要一路接到舊金山才算通車；邦聯旗用中性圖樣', () => {
      const s = at('usa', '1866'); for (const id of ['得梅因', '萊文沃思堡', '舊金山']) U.layRail(s, s.cities[id]); assert(!s.flags.transcon); U.layRail(s, s.cities['鹽湖城']); assert(s.flags.transcon);
      assert.strictEqual(TK.THEME.flags.csa[0], 'h2');
    });
  }
  if (game === 'mongol') {
    const K = TK.KHAN, R = TK.TUNING.renown, W3 = TK.TUNING.submit, hist = (fid, id) => { const s = start(fid, id); s.mode = 'historical'; return s; };
    test('蒙古：大宴提高眾望，眾望高的一方每季有鄰營來投，人數守恆', () => {
      const s = start('mongol', '1189'), c = s.cities['桑沽兒河'], g = E.officers(s, c.id)[0], v = s.renown.mongol; c.gold = 1000;
      assert(E.exec(s, 'mongol', { type: 'feast', city: c.id, general: g.id }).ok); assert(s.renown.mongol > v); assert.strictEqual(c.gold, 1000 - R.cost);
      for (const f of Object.keys(s.renown)) s.renown[f] = 20; s.renown.mongol = 90; const sum = () => Object.values(s.cities).reduce((a, x) => a + x.troops, 0), mine = () => E.citiesOf(s, 'mongol').reduce((a, x) => a + x.troops, 0), a = sum(), b = mine();
      TK.THEME.scenarioRules['1189'].tick(s); assert.strictEqual(sum(), a); assert(mine() > b);
    });
    test('蒙古：兵力壓不過對方不能勸降；條件夠時成功，守軍六成編入', () => {
      const s = start('mongol', '1189'), t = s.cities['迭里溫'], c = s.cities['桑沽兒河'], g = E.officers(s, c.id)[0]; t.troops = 90000; assert.strictEqual(K.submitChance(s, 'mongol', t, g), 0);
      for (const id of E.neighbors(s, t.id)) if (E.sideOf(s, s.cities[id].owner) === 'B') s.cities[id].troops = 500;
      Object.assign(t, { troops: 3000, order: 20, mix: null }); E.mixOf(t); for (const x of E.officers(s, t.id)) x.city = '斡難河曲'; c.gold = 90000; const p = K.submitChance(s, 'mongol', t, g); assert(p > 0.4 && p <= W3.max, String(p));
      let r; for (let i = 0; i < 60 && t.owner !== 'mongol'; i++) { g.acted = false; r = E.exec(s, 'mongol', { type: 'submit', city: c.id, general: g.id, target: t.id }); assert(r.ok, r.msg); }
      assert.strictEqual(t.owner, 'mongol'); assert.strictEqual(t.troops, 3000 * W3.keep);
    });
    test('蒙古：王罕的抉擇決定克烈站在哪一邊；大營失守的部族，營地歸給攻下的人', () => {
      const pick = (i) => { const s = hist('kereit', '1189'); s.year = 1203; s.month = 4; for (const e of TK.scenarioById('1189').events) if (e.id !== 'break') s.events_done[e.id] = 1; TK.Events.run(s); assert(s.choices.includes('break')); TK.Events.choose(s, 'break', i); return s; };
      assert.strictEqual(E.sideOf(pick(0), 'kereit'), 'B'); assert.strictEqual(E.sideOf(pick(1), 'kereit'), 'A');
      const s = start('mongol', '1189'); s.cities['斡難河曲'].owner = 'mongol'; E.leaveWar(s, 'tayichiud', '測試'); assert(E.citiesOf(s, 'tayichiud').length === 0); assert.strictEqual(s.cities['迭里溫'].owner, 'mongol');
    });
    test('蒙古：沒有投石機時城牆很難打，投石機夠多就擋不住；營地守備低', () => {
      const s = start('mongol', '1189'), c = s.cities['桓州']; assert(E.wallMult(c, { cav: 1 }) > E.wallMult(c, { cav: 0.7, art: 0.3 })); assert(E.wallMult(s.cities['迭里溫'], { cav: 1 }) < E.wallMult(c, { cav: 1 }));
    });
    test('蒙古：離根據地越遠戰力越低，設了驛站就恢復；敵方不受影響', () => {
      const s = start('mongol', '1211'), Y = TK.TUNING.yam; for (const id of ['桓州', '撫州', '宣德州', '居庸關', '中都', '河間府', '大名府']) s.cities[id].owner = 'mongol';
      const c = s.cities['大名府'], g = Object.values(s.generals).find((x) => x.name === '木華黎'), p = K.supply(s, 'mongol', c.id);
      assert(p < 1 && p >= Y.floor, String(p)); assert.strictEqual(K.supply(s, 'jin', '開封府'), 1); g.city = c.id; g.acted = false; c.gold = 1000;
      assert(E.exec(s, 'mongol', { type: 'yam', city: c.id, general: g.id }).ok); assert.strictEqual(K.supply(s, 'mongol', c.id), 1); assert.strictEqual(c.gold, 1000 - Y.cost); g.acted = false; assert(!E.exec(s, 'mongol', { type: 'yam', city: c.id, general: g.id }).ok, '不能重複設');
    });
    test('蒙古：攻下有工匠營的城，才能把工匠遷到別處造投石機', () => {
      const s = start('mongol', '1211'), c = s.cities['中都'], t = s.cities['居庸關'], g = Object.values(s.generals).find((x) => x.name === '木華黎'); assert(c.arsenal && !t.arsenal);
      c.owner = t.owner = 'mongol'; g.city = c.id; c.gold = 1000; assert(E.exec(s, 'mongol', { type: 'artisan', city: c.id, general: g.id, target: t.id }).ok); assert(t.arsenal && c.arsenal); assert.strictEqual(c.gold, 1000 - TK.TUNING.artisan.cost);
    });
    const choose = (fid, id, ev, i, y, m) => { const s = hist(fid, id); s.year = y; s.month = m; TK.Events.choose(s, ev, i); return s; };
    test('蒙古：關鍵抉擇照史實走，城池與君主都對得上', () => {
      const a = choose('ismaili', '1256', 'tusi', 0, 1256, 11); assert.strictEqual(a.cities['阿剌模忒'].owner, 'mongol'); assert(!E.active(a.factions.ismaili)); assert.strictEqual(Object.values(a.generals).find((g) => g.name === '納速剌丁').faction, 'mongol');
      const b = choose('song', '1268', 'fancheng', 0, 1273, 3); assert.strictEqual(b.cities['襄陽'].owner, 'mongol'); assert.strictEqual(Object.values(b.generals).find((g) => g.name === '呂文煥').faction, 'mongol');
      TK.Events.choose(b, 'linan', 0); assert.strictEqual(b.cities['臨安'].owner, 'mongol'); assert(b.factions.song.core.includes('崖山')); assert(E.active(b.factions.song), '臨安投降後宋朝還要能繼續'); assert(E.officers(b, E.citiesOf(b, 'song')[0].id)); assert(Object.values(b.generals).find((g) => g.name === '陸秀夫').ruler);
      const h = start('mongol', '1236', 'calm'); assert(!E.enemies(h, 'mongol', 'hungary')); const west = TK.scenarioById('1236').events.find((e) => e.id === 'west'); for (const e of west.effects) TK.Events.apply(h, e); assert(E.enemies(h, 'mongol', 'hungary') && !E.calm(h, 'hungary'));
    });
  }
  if (game === 'russia') {
    const Z = TK.TSAR, RT = TK.TUNING, who = (s, n) => Object.values(s.generals).find((g) => g.name === n);
    test('俄羅斯：改革花錢、降民心、提高戰力；沒有出海口不能造艦隊', () => {
      const s = start('russia', '1700'), c = s.cities['莫斯科'], g = who(s, '戈洛溫'), p = E.powerMult(s, 'russia'); c.gold = 9000; const o = c.order;
      assert(E.exec(s, 'russia', { type: 'reform', city: c.id, general: g.id, plan: 'army' }).ok); assert(E.powerMult(s, 'russia') > p); assert.strictEqual(c.order, o - RT.reform[1700].army.order); assert.strictEqual(c.gold, 9000 - RT.reform[1700].army.cost[0]);
      g.acted = false; assert(!E.exec(s, 'russia', { type: 'reform', city: c.id, general: g.id, plan: 'fleet' }).ok, '沒有港口卻能造艦隊');
      const inc = E.incomeMult(s, 'russia'); s.cities['納爾瓦'].owner = 'russia'; assert(E.incomeMult(s, 'russia') > inc, '出海口沒有增加收入'); g.acted = false; assert(E.exec(s, 'russia', { type: 'reform', city: c.id, general: g.id, plan: 'fleet' }).ok); assert(E.mixOf(s.cities['納爾瓦']).navy >= RT.reform[1700].fleet.navy);
      assert(!E.exec(s, 'sweden', { type: 'reform', city: '里加', general: who(s, '萊文豪普特').id, plan: 'army' }).ok, '瑞典不能用俄國的改革');
    });
    test('俄羅斯：襲擾只減敵軍的糧與兵，帶回一半；騎兵不足不能去', () => {
      const s = start('russia', '1700'), c = s.cities['諾夫哥羅德'], t = s.cities['納爾瓦'], g = who(s, '緬什科夫'); let r;
      const pop = t.pop; for (let i = 0; i < 40; i++) { g.acted = false; c.food = 20000; t.food = 10000; t.raided = undefined; const n = t.troops; r = E.exec(s, 'russia', { type: 'raid', city: c.id, general: g.id, target: t.id }); assert(r.ok, r.msg); if (r.success) { assert.strictEqual(t.food, 10000 - Math.round(10000 * RT.raid.food)); assert(t.troops < n); assert.strictEqual(E.unitsTotal(E.mixOf(t)), t.troops); break; } }
      assert(r.success); assert.strictEqual(t.pop, pop); c.mix = E.scaleMix({ inf: 1 }, c.troops); g.acted = false; assert(!E.exec(s, 'russia', { type: 'raid', city: c.id, general: g.id, target: t.id }).ok);
    });
    test('俄羅斯：建城改名、嚴冬、馬澤帕轉向、波爾塔瓦後瑞典變弱', () => {
      const s = start('russia', '1700'), R7 = TK.THEME.scenarioRules['1700']; s.mode = 'historical'; s.cities['尼恩尚茨'].owner = 'russia'; TK.Events.choose(s, 'petersburg', 0); assert.strictEqual(s.cities['尼恩尚茨'].name, '聖彼得堡'); assert(s.factions.russia.core.includes('尼恩尚茨'));
      const c = s.cities['斯摩棱斯克']; c.owner = 'sweden'; s.month = 12; assert(E.coldMult(s, 'sweden', c, '莫吉廖夫') < 1 && E.coldMult(s, 'russia', c, '莫斯科') === 1); const n = c.troops; R7.frost(s); assert(c.troops < n);
      TK.Events.choose(s, 'mazepa', 0); assert.strictEqual(E.sideOf(s, 'hetman'), 'B'); assert(E.enemies(s, 'russia', 'hetman')); assert.strictEqual(who(s, '帕利').faction, 'russia');
      const p = E.powerMult(s, 'sweden'); TK.Events.choose(s, 'poltava', 0); assert(E.powerMult(s, 'sweden') < p); s.will = { sweden: 0.1 }; R7.tick(s); assert(!E.active(s.factions.sweden));
    });
  }
  const RT2 = TK.TUNING.war;
  if (game === 'russia') {
    const go = (fid, id) => { const s = start(fid, id, 'calm'); s.mode = 'historical'; return s; }, who = (s, n) => Object.values(s.generals).find((g) => g.name === n);
    test('俄羅斯：都城陷落後庫楚姆轉往草原；沙皇接到捷報才參戰', () => {
      const s = go('ermak', '1581'); assert(E.calm(s, 'russia')); TK.Events.choose(s, 'chuvash', 0); s.year = 1583; s.month = 3; TK.Events.run(s); assert(!E.calm(s, 'russia'), '沙皇沒有參戰');
      s.cities['伊斯克爾'].owner = 'ermak'; TK.Events.run(s); assert.deepStrictEqual(s.factions.sibir.core, ['巴拉賓']); assert(E.mixOf(s.cities['巴拉賓']).cav > 0);
    });
    test('俄羅斯：各方只看得到自己的經營項目；木堡加工事', () => {
      const s = go('qing', '1685'), menu = TK.THEME.commands.reform.menu, c = s.cities['北京']; assert(menu(s, c).every((x) => ['relay', 'cannon'].includes(x.cmd.plan)));
      const r = go('russia', '1685'), k = r.cities['尼布楚'], d = r.cities['雅克薩'].defense; k.gold = 5000; assert(E.exec(r, 'russia', { type: 'reform', city: k.id, general: who(r, '弗拉索夫').id, plan: 'ostrog' }).ok); assert(r.cities['雅克薩'].defense > d); assert(!E.exec(r, 'russia', { type: 'reform', city: k.id, general: who(r, '根特木爾').id, plan: 'cannon' }).ok);
    });
    test('俄羅斯：雅克薩開城、尼布楚條約當場結算；瓜分波蘭；華沙起義', () => {
      const s = go('russia', '1685'); TK.Events.choose(s, 'siege1', 0); assert.strictEqual(s.cities['雅克薩'].owner, 'qing'); assert.strictEqual(who(s, '托爾布津').city, '尼布楚'); TK.Events.choose(s, 'nerchinsk', 0); assert(s.over);
      const p = go('russia', '1768'); TK.Events.choose(p, 'partition', 0); assert.strictEqual(p.cities['莫吉廖夫'].owner, 'russia'); assert.strictEqual(p.cities['利沃夫'].owner, 'austria');
      const w = go('poland', '1794'); w.month = 4; TK.Events.run(w); assert.strictEqual(w.cities['華沙'].owner, 'poland'); assert.deepStrictEqual(w.factions.poland.core, ['華沙']); assert(E.active(w.factions.poland));
    });
  }
  if (game === 'russia') {
    const go = (fid, id) => { const s = start(fid, id, 'calm'); s.mode = 'historical'; return s; }, who = (s, n) => Object.values(s.generals).find((g) => g.name === n);
    test('俄羅斯：克里米亞——登陸、沉船封港、馬拉科夫撤退；談判當場結算', () => {
      const s = go('russia', '1853'); s.year = 1854; s.month = 3; TK.Events.run(s); assert(!E.calm(s, 'france') && !E.calm(s, 'britain')); s.month = 9; TK.Events.run(s); assert.strictEqual(s.cities['葉夫帕托里亞'].owner, 'france'); assert.strictEqual(s.cities['巴拉克拉瓦'].owner, 'britain');
      const c = s.cities['塞瓦斯托波爾'], n = c.troops; TK.Events.choose(s, 'scuttle', 0); assert(!c.port && c.troops === n + 16000); const m = s.cities['辛菲羅波爾'].troops, k = c.troops;
      TK.Events.choose(s, 'malakoff', 0); assert.strictEqual(c.owner, 'france'); assert.strictEqual(s.cities['辛菲羅波爾'].troops, m + Math.round(k * 0.7)); assert(E.officers(s, '塞瓦斯托波爾').every((g) => g.faction === 'france')); assert.strictEqual(E.unitsTotal(E.mixOf(c)), c.troops);
      TK.Events.choose(s, 'paris', 0); assert(s.over);
    });
    test('俄羅斯：日俄戰爭——朝鮮、奉天撤退、國力耗盡；壕溝只在 1854 年以後', () => {
      const s = go('japan', '1904'); TK.Events.run(s); assert.strictEqual(s.cities['漢城'].owner, 'japan'); assert(!s.cities['旅順'].locked); TK.Events.choose(s, 'mukden', 0); assert.strictEqual(s.cities['奉天'].owner, 'japan'); assert.strictEqual(who(s, '庫羅帕特金').city !== '奉天', true);
      s.will = { japan: 0.5 }; TK.THEME.scenarioRules['1904'].tick(s); assert(!E.active(s.factions.japan)); assert(RT2.trenchFrom[0] >= 1854 && RT2.trenchTank === 0);
    });
  }
  if (game === 'napoleon') {
    test('拿破崙：大陸封鎖依控制的港口壓低英國收入，盟國領英國補助金', () => {
      const s = start('france'); assert.strictEqual(E.incomeMult(s, 'britain'), 1); s.flags.blockade = true;
      const a = E.incomeMult(s, 'britain'); assert(a < 1); s.cities['但澤'].owner = 'france'; s.cities['里斯本'].owner = 'france'; assert(E.incomeMult(s, 'britain') < a);
      const g = s.cities['維也納'].gold; TK.THEME.rules.tick(s); assert.strictEqual(s.cities['維也納'].gold, g + W.subsidy);
    });
    test('拿破崙：英國登陸需要的艦隊較少，特拉法加後法國更難渡海', () => {
      const s = start('france'), before = E.seaNeed(s, 'france'); assert(E.seaNeed(s, 'britain') < before);
      s.year = 1805; s.month = 10; TK.Events.run(s); assert(s.choices.includes('trafalgar')); TK.Events.choose(s, 'trafalgar', 0);
      assert.strictEqual(s.generals['納爾遜'].status, 'dead'); assert(E.seaNeed(s, 'france') > before);
    });
    test('拿破崙：外國軍隊深入俄國，冬天折損遠多於夏天，俄軍不受影響', () => {
      // 補給充足、四周沒有敵人，只剩嚴寒與補給線的損失
      const lost = (month, owner) => {
        const s = start('france', '1812', 'free'), c = s.cities['斯摩棱斯克']; s.month = month;
        for (const x of Object.values(s.cities)) if (x.owner === 'russia' || x.id === c.id) Object.assign(x, { owner, order: 100, food: 1e6, gold: 1e6 });
        Object.assign(c, { troops: 100000, mix: null }); E.mixOf(c); E.endTurn(s);
        return 100000 - s.cities['斯摩棱斯克'].troops;
      };
      const near = (n, k) => Math.abs(n - 100000 * k) < 1500, w = lost(12, 'france'), m = lost(6, 'france'), r = lost(12, 'russia');
      assert(near(w, W.coldLoss), `冬 ${w}`); assert(near(m, W.supplyLoss), `夏 ${m}`); assert(r <= 0, `俄 ${r}`); assert(w > m * 2);
    });
    test('拿破崙：騎兵衝鋒撞上方陣會失敗；沒有戰壕', () => {
      const [s, c, t] = anyFront(); s.month = 6; t.troops = 30000; t.mix = Object.assign(E.scaleMix({ inf: 1 }, 30000)); c.troops = 60000; c.mix = E.scaleMix({ inf: 0.6, cav: 0.4 }, 60000); c.food = 1e5;
      const r = E.exec(s, c.owner, { type: 'attack', city: c.id, general: E.officers(s, c.id)[0].id, target: t.id, units: { inf: 24000, cav: 16000 } }); assert(r.ok, r.msg);
      assert(r.battle.frames.some((f) => f.kind === 'charge-fail')); for (let i = 0; i < 4; i++) E.endTurn(s); assert(Object.values(s.cities).every((x) => !x.trench));
    });
    test('拿破崙：1813 年普魯士轉入同盟；接受調停則奧地利維持中立', () => {
      const s = start('france', '1812'); s.events_done.tauroggen = 1; s.year = 1813; s.month = 3; const A0 = s.start.A; TK.Events.run(s); assert.strictEqual(s.factions.prussia.side, 'A'); assert(s.start.A > A0);
      s.month = 6; TK.Events.run(s); assert(s.choices.includes('dresden_meeting')); TK.Events.choose(s, 'dresden_meeting', 0); s.month = 8; TK.Events.run(s); assert(!s.factions.austria.side);
    });
  }
}
console.log(failed ? `${failed}／${count} 項失敗` : `全部通過（${count} 項）`);
process.exitCode = failed ? 1 : 0;
