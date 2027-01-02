// 執行：node sangoku/test/engine.test.js
'use strict';
const assert = require('assert');
const path = require('path');
for (const f of ['tuning.js', 'data.js', 'scenarios.js', 'engine.js', 'ai.js', 'diplomacy.js', 'events.js', 'hegemony.js', 'emperor.js', 'treasures.js', 'field.js', 'bios.js', 'netconfig.js', 'net.js']) require(path.join(__dirname, '..', 'js', f));
const { Engine: E } = globalThis.TK;

let passed = 0;
const pendingTests = []; // 非同步的測試（回傳 Promise）最後一起等
function test(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === 'function') {
      pendingTests.push(r.then(() => { passed++; console.log('ok  -', name); }, (e) => { console.error('FAIL-', name); console.error(e); process.exitCode = 1; }));
      return;
    }
    passed++; console.log('ok  -', name);
  } catch (e) { console.error('FAIL-', name); throw e; }
}

function invariants(s) {
  for (const c of Object.values(s.cities)) {
    for (const k of ['troops', 'gold', 'food', 'pop', 'farm', 'commerce', 'defense', 'order', 'train']) {
      assert(Number.isFinite(c[k]) && c[k] >= 0, `${c.id}.${k} = ${c[k]}`);
    }
    assert(c.order <= 100 && c.farm <= 999 && c.defense <= 999);
    const m = E.mixOf(c);
    for (const k of E.UNIT_KEYS) assert(Number.isInteger(m[k]) && m[k] >= 0, `${c.id}.mix.${k} = ${m[k]}`);
    assert.strictEqual(m.spear + m.cav + m.xbow, c.troops, `${c.id} 兵種總和不符`);
    if (c.owner) assert(s.factions[c.owner].alive, `${c.id} 屬於已滅亡勢力`);
  }
  for (const g of Object.values(s.generals)) {
    if (g.status === 'dead') continue;
    assert(s.cities[g.city], `${g.name} 所在城不存在`);
    if (g.status === 'active') {
      assert(g.faction && s.factions[g.faction].alive, `${g.name} 勢力無效`);
      assert.strictEqual(s.cities[g.city].owner, g.faction, `${g.name} 不在己方城`);
    } else {
      assert.strictEqual(g.faction, null);
    }
  }
}

test('建立新遊戲', () => {
  const s = E.newGame('cao', 1);
  assert.strictEqual(E.citiesOf(s, 'cao').length, 2);
  assert(s.generals['曹操'].ruler);
  invariants(s);
});

test('內政指令與重複行動', () => {
  const s = E.newGame('cao', 2);
  const before = s.cities['陳留'].farm;
  let r = E.exec(s, 'cao', { type: 'farm', city: '陳留', general: '荀彧' });
  assert(r.ok, r.msg);
  assert(s.cities['陳留'].farm > before);
  r = E.exec(s, 'cao', { type: 'commerce', city: '陳留', general: '荀彧' });
  assert(!r.ok);
  r = E.exec(s, 'cao', { type: 'farm', city: '鄴', general: '袁紹' });
  assert(!r.ok, '不能操作他國城市');
});

test('徵兵上限與花費', () => {
  const s = E.newGame('cao', 3);
  const c = s.cities['陳留'];
  const g = s.generals['典韋'];
  const max = E.maxDraft(s, c, g);
  assert(!E.exec(s, 'cao', { type: 'draft', city: '陳留', general: '典韋', amount: max + 1 }).ok);
  const gold = c.gold, troops = c.troops;
  assert(E.exec(s, 'cao', { type: 'draft', city: '陳留', general: '典韋', amount: 2000 }).ok);
  assert.strictEqual(c.troops, troops + 2000);
  assert.strictEqual(c.gold, gold - 200);
});

test('移動武將與兵力', () => {
  const s = E.newGame('cao', 4);
  const r = E.exec(s, 'cao', { type: 'move', city: '濮陽', general: '夏侯惇', generals: ['曹洪'], dest: '陳留', troops: 4000, gold: 100, food: 0 });
  assert(r.ok, r.msg);
  assert.strictEqual(s.generals['曹洪'].city, '陳留');
  assert.strictEqual(s.cities['濮陽'].troops, 10000);
  assert.strictEqual(s.cities['陳留'].troops, 22000);
  assert(!E.exec(s, 'cao', { type: 'move', city: '陳留', general: '荀彧', dest: '洛陽', troops: 0 }).ok);
  invariants(s);
});

test('進攻空城並佔領', () => {
  const s = E.newGame('cao', 5);
  s.cities['許昌'].troops = 500;
  const r = E.exec(s, 'cao', { type: 'attack', city: '陳留', general: '曹操', generals: ['典韋'], target: '許昌', troops: 12000 });
  assert(r.ok, r.msg);
  assert.strictEqual(s.cities['許昌'].owner, 'cao');
  assert.strictEqual(s.generals['典韋'].city, '許昌');
  invariants(s);
});

test('攻陷最後一城則勢力滅亡、守將被俘或流亡', () => {
  const s = E.newGame('cao', 6);
  s.cities['平原'].troops = 300;
  const r = E.exec(s, 'cao', { type: 'move', city: '濮陽', general: '夏侯惇', dest: '陳留', troops: 0 });
  assert(r.ok);
  const a = E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯淵', generals: ['曹仁'], target: '平原', troops: 10000 });
  assert(a.ok, a.msg);
  assert.strictEqual(s.cities['平原'].owner, 'cao');
  assert.strictEqual(s.factions.liu.alive, false);
  assert.strictEqual(s.generals['劉備'].status, 'prisoner');
  // 君主不可登用
  assert.strictEqual(E.recruitChance(s, s.generals['曹仁'], s.generals['劉備']), 0);
  invariants(s);
});

test('存檔可序列化並還原', () => {
  const s = E.newGame('sun', 7);
  E.endTurn(s);
  const t = JSON.parse(JSON.stringify(s));
  E.endTurn(t);
  invariants(t);
  assert.strictEqual(t.month, 3);
});

test('全 AI 模擬十年不出錯（多個亂數種子）', () => {
  for (const seed of [11, 22, 33, 44, 55]) {
    const s = E.newGame(null, seed);
    for (let i = 0; i < 120 && !s.over; i++) {
      E.endTurn(s);
      invariants(s);
    }
    const alive = Object.values(s.factions).filter((f) => f.alive);
    const owned = Object.values(s.cities).filter((c) => c.owner).length;
    console.log(`      seed ${seed}: ${E.dateStr(s)} 存活 ${alive.map((f) => `${f.name}(${E.citiesOf(s, f.id).length})`).join(' ')}，佔城 ${owned}/26`);
  }
});

test('玩家放置不動時 AI 仍正常運作', () => {
  const s = E.newGame('liu', 99);
  for (let i = 0; i < 60 && !s.over; i++) { E.endTurn(s); invariants(s); }
});

test('兵種：徵兵花費與組成', () => {
  const s = E.newGame('cao', 12);
  const c = s.cities['陳留'];
  const before = Object.assign({}, E.mixOf(c)), gold = c.gold;
  assert(E.exec(s, 'cao', { type: 'draft', city: '陳留', general: '典韋', unit: 'cav', amount: 2000 }).ok);
  assert.strictEqual(c.gold, gold - 400, '騎兵每千 200 金');
  assert.strictEqual(E.mixOf(c).cav, before.cav + 2000);
  assert(E.exec(s, 'cao', { type: 'draft', city: '陳留', general: '荀彧', unit: 'xbow', amount: 1000 }).ok);
  assert.strictEqual(E.mixOf(c).xbow, before.xbow + 1000);
});

test('兵種：分兵種移動與出征', () => {
  const s = E.newGame('cao', 13);
  const a = s.cities['濮陽'], b = s.cities['陳留'];
  const ma = Object.assign({}, E.mixOf(a)), mb = Object.assign({}, E.mixOf(b));
  assert(E.exec(s, 'cao', { type: 'move', city: '濮陽', general: '曹洪', dest: '陳留', units: { cav: 1000, spear: 500 } }).ok);
  assert.strictEqual(E.mixOf(a).cav, ma.cav - 1000);
  assert.strictEqual(E.mixOf(b).spear, mb.spear + 500);
  assert(!E.exec(s, 'cao', { type: 'move', city: '濮陽', general: '曹仁', dest: '陳留', units: { cav: 999999 } }).ok, '超過該兵種數量');
  s.cities['許昌'].troops = 300;
  const r = E.exec(s, 'cao', { type: 'attack', city: '陳留', general: '曹操', target: '許昌', units: { cav: 3000, xbow: 1000 } });
  assert(r.ok, r.msg);
  assert.strictEqual(s.cities['許昌'].owner, 'cao');
  const m = E.mixOf(s.cities['許昌']);
  assert.strictEqual(m.spear, 0, '佔領後只剩出征的兵種');
  assert(m.cav > 0);
});

test('兵種相剋：槍兵守城對騎兵比對弩兵更有利', () => {
  const trial = (defType) => {
    let atkLoss = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = E.newGame('cao', seed);
      const t = s.cities['許昌'];
      t.troops = 8000; t.mix = { spear: 0, cav: 0, xbow: 0 }; t.mix[defType] = 8000; t.defense = 300;
      const r = E.exec(s, 'cao', { type: 'attack', city: '陳留', general: '樂進', target: '許昌', units: { cav: 4000 } });
      assert(r.ok, r.msg);
      atkLoss += r.battle.atkLoss;
    }
    return atkLoss;
  };
  assert(trial('spear') > trial('xbow'), '騎兵攻打槍兵應損失較多');
});

test('武將適性：趙雲槍兵 S、黃忠弩兵 S，一般武將依能力推得', () => {
  const s = E.newGame('cao', 14);
  assert.strictEqual(E.aptitude(s.generals['趙雲'], 'spear'), 'S');
  assert.strictEqual(E.aptitude(s.generals['黃忠'], 'xbow'), 'S');
  assert(['A', 'B', 'C'].includes(E.aptitude(s.generals['簡雍'], 'cav')));
});

test('外交：同盟不能攻擊、宣戰、停戰期滿、攻擊中立自動開戰', () => {
  const D = globalThis.TK.Diplomacy;
  const s = E.newGame('cao', 21);
  D.setState(s, 'cao', 'yuans', 'alliance');
  assert(!E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯惇', target: '鄴', troops: 3000 }).ok, '同盟不能攻擊');
  const r = E.exec(s, 'cao', { type: 'diplo', action: 'war', target: 'yuans', general: '荀彧' });
  assert(r.ok && D.stateOf(s, 'cao', 'yuans') === 'war', '宣戰');
  D.setState(s, 'cao', 'liu', 'truce', 2);
  D.monthTick(s); D.monthTick(s);
  assert.strictEqual(D.stateOf(s, 'cao', 'liu'), 'neutral');
  assert(E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯淵', target: '平原', troops: 2000 }).ok);
  assert.strictEqual(D.stateOf(s, 'cao', 'liu'), 'war', '攻擊中立勢力自動開戰');
});

test('外交：勸降使整個勢力歸順', () => {
  const D = globalThis.TK.Diplomacy;
  const s = E.newGame('cao', 22);
  D.absorb(s, 'cao', 'liu');
  assert.strictEqual(s.cities['平原'].owner, 'cao');
  assert.strictEqual(s.generals['關羽'].faction, 'cao');
  assert(!s.factions.liu.alive);
});

test('歷史事件：開局聯盟與桃園之誓、自由模式不觸發', () => {
  const D = globalThis.TK.Diplomacy, EV = globalThis.TK.Events;
  const s = E.newGame('liu', 23);
  const ids = EV.run(s).map((e) => e.id);
  assert(ids.includes('coalition') && ids.includes('oath'));
  assert.strictEqual(D.stateOf(s, 'cao', 'dong'), 'war');
  assert(!EV.run(s).some((e) => e.id === 'coalition'), '不重複觸發');
  const f = E.newGame('liu', 23, 'free');
  assert(EV.run(f).every((e) => !e.historical));
});

test('歷史事件：三顧茅廬、君主繼承', () => {
  const EV = globalThis.TK.Events;
  const s = E.newGame('liu', 24);
  s.year = 196;
  s.cities['新野'].owner = 'liu';
  EV.run(s);
  assert(s.choices.includes('three_visits'), '玩家扮演劉備：三顧茅廬要抉擇');
  EV.choose(s, 'three_visits', 0);
  assert.strictEqual(s.generals['諸葛亮'].faction, 'liu');
  assert.strictEqual(s.cities[s.generals['諸葛亮'].city].owner, 'liu');
  E.rulerDies(s, 'sun');
  assert.strictEqual(s.factions.sun.ruler, '孫策');
  assert.strictEqual(s.generals['孫堅'].status, 'dead');
});

test('被俘的君主：不能登用；斬首後由繼承人接任，釋放則回到本國', () => {
  const s = E.newGame('liu', 31);
  const sun = s.generals['孫堅'];
  const capture = () => {
    const city = E.citiesOf(s, 'liu')[0];
    Object.assign(sun, { status: 'prisoner', formerFaction: 'sun', faction: null, city: city.id });
    return city;
  };
  let city = capture();
  assert.deepStrictEqual(E.capturedRulers(s, 'liu').map((g) => g.name), ['孫堅']);
  const rec = E.generalsIn(s, city.id, (g) => g.status === 'active' && g.faction === 'liu')[0];
  assert(!E.exec(s, 'liu', { type: 'recruit', city: city.id, general: rec.id, target: '孫堅' }).ok, '君主不能登用');
  assert(E.exec(s, 'liu', { type: 'release', city: city.id, target: '孫堅' }).ok);
  assert.strictEqual(sun.status, 'active');
  assert.strictEqual(sun.faction, 'sun');
  assert.strictEqual(s.cities[sun.city].owner, 'sun', '釋放後回到本國的城');
  assert.strictEqual(s.factions.sun.ruler, '孫堅');
  city = capture();
  assert(E.exec(s, 'liu', { type: 'execute', city: city.id, target: '孫堅' }).ok);
  assert.strictEqual(sun.status, 'dead');
  assert.notStrictEqual(s.factions.sun.ruler, '孫堅', '斬首後換人');
  assert.strictEqual(s.generals[s.factions.sun.ruler].ruler, true);
  // 電腦方或未處理的被俘君主，月底一定會被決定，不會一直關著
  const s2 = E.newGame('liu', 32);
  Object.assign(s2.generals['孫堅'], { status: 'prisoner', formerFaction: 'sun', faction: null, city: E.citiesOf(s2, 'cao')[0].id });
  E.monthEnd(s2);
  assert.strictEqual(E.capturedRulers(s2, 'cao').length, 0);
});

test('援軍與委任：被攻的城由鄰城派援軍；委任的城月底自動下內政指令', () => {
  const s = E.newGame('cao', 41);
  const mine = E.citiesOf(s, 'cao');
  // 找兩座相鄰的我方城
  let a, b;
  for (const c of mine) { const n = E.neighbors(s, c.id).find((id) => s.cities[id].owner === 'cao'); if (n) { a = c; b = s.cities[n]; break; } }
  if (!a) { const n = E.neighbors(s, mine[0].id)[0]; a = mine[0]; b = s.cities[n]; b.owner = 'cao'; }
  b.troops = 30000; b.mix = { spear: 30000, cav: 0, xbow: 0 };
  const enemyFrom = E.neighbors(s, a.id).find((id) => s.cities[id].owner !== 'cao') || E.neighbors(s, a.id).find((id) => id !== b.id);
  const before = a.troops;
  const ctx = E.battleStart(s, { faction: 'dong', from: enemyFrom, generals: [], troops: 1000, train: 50 }, a.id);
  assert(ctx.aid.length >= 1, '鄰城應派援軍');
  assert(a.troops > before && b.troops < 30000, '兵力移入被攻的城');
  // 委任
  const s2 = E.newGame('cao', 42);
  const c = E.citiesOf(s2, 'cao')[0];
  c.delegate = true;
  TK.AI.delegate(s2, 'cao');
  assert(E.officers(s2, c.id).some((g) => g.acted), '委任的城本月應有武將行動');
});

test('挖角與忠誠：低忠誠的鄰城武將較容易說動；成功後加入我方並移到本城；忠誠會隨時間下降', () => {
  const s = E.newGame('cao', 51);
  const c = E.citiesOf(s, 'cao').find((x) => E.neighbors(s, x.id).some((n) => s.cities[n].owner && s.cities[n].owner !== 'cao' && E.officers(s, n).some((g) => !g.ruler)));
  const n = E.neighbors(s, c.id).find((id) => s.cities[id].owner && s.cities[id].owner !== 'cao' && E.officers(s, id).some((g) => !g.ruler));
  const t = E.officers(s, n).find((g) => !g.ruler);
  const envoy = E.officers(s, c.id)[0];
  t.loyalty = 90; const hi = E.poachChance(s, envoy, t);
  t.loyalty = 30; const lo = E.poachChance(s, envoy, t);
  assert(lo > hi, '忠誠越低越容易');
  c.gold = 99999;
  let joined = false;
  for (let i = 0; i < 40 && !joined; i++) {
    envoy.acted = false; t.loyalty = 10;
    E.exec(s, 'cao', { type: 'poach', city: c.id, general: envoy.id, target: t.id });
    joined = t.faction === 'cao';
  }
  assert(joined && t.city === c.id, '挖角成功後加入並移到本城');
  // 忠誠自然下降
  // 野心（統武智平均）越高越容易下降：挑最有野心的武將，避免結果受亂數順序影響
  const amb = (x) => x.lead + x.war + x.int;
  const g = Object.values(s.generals).filter((x) => x.faction === 'cao' && x.status === 'active' && !x.ruler).sort((a, b) => amb(b) - amb(a))[0];
  g.loyalty = 100;
  for (let i = 0; i < 120; i++) E.monthEnd(s);
  assert(g.loyalty < 100 || g.status !== 'active', '十年內忠誠應有變動');
});

test('武將特技：每個特技都有說明；關羽威名讓敵軍開戰即減兵；同一效果取最強者', () => {
  const T = globalThis.TK;
  for (const [name, sk] of Object.entries(T.SKILL_OF)) {
    assert(T.TUNING.skills[sk], `${name} 的特技 ${sk} 未定義`);
    assert(E.skillDesc(sk).length > 0, `${sk} 沒有說明`);
  }
  const s = E.newGame('liu', 3);
  const guan = Object.values(s.generals).find((g) => g.name === '關羽');
  assert.strictEqual(guan.skill, '威震');
  const sk = E.sideSkills([guan]);
  assert(sk.awe > 0 && sk.who.awe === guan);
  const target = Object.values(s.cities).find((c) => c.owner && c.owner !== 'liu');
  const before = target.troops;
  const ctx = E.battleStart(s, { faction: 'liu', generals: [guan], troops: 5000, units: { spear: 5000, cav: 0, xbow: 0 }, train: 60, from: guan.city }, target.id, {});
  assert(ctx.frames.some((f) => f.kind === 'skill' && f.hero === '關羽'), '有特技演出');
  assert(ctx.D.troops < before + ctx.aid.reduce((a, x) => a + x.troops, 0), '敵軍膽寒減兵');
  const none = E.sideSkills([]);
  assert.strictEqual(none.atk, 1);
});

test('多人連線：本機測試後端可讀寫、監聽、推入；房號 6 碼不含易混淆字', async () => {
  const mem = {}; const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  const N = globalThis.TK.Net;
  const b = N._local(storage, null);
  await b.set('rooms/AB/info', { status: 'lobby' });
  await b.update('rooms/AB/players', { u1: { name: '甲' }, u2: { name: '乙' } });
  assert.deepStrictEqual(await b.get('rooms/AB/info'), { status: 'lobby' });
  assert.strictEqual(Object.keys(await b.get('rooms/AB/players')).length, 2);
  const seen = [];
  const off = b.on('rooms/AB/info', (v) => seen.push(v && v.status));
  await new Promise((r) => setTimeout(r, 5));
  await b.update('rooms/AB/info', { status: 'play' });
  await b.set('rooms/AB/players/u1/faction', 'cao'); // 別的路徑變了不會通知
  const k = await b.push('rooms/AB/cmds', { x: 1 });
  assert((await b.get('rooms/AB/cmds/' + k)).x === 1);
  await b.remove('rooms/AB/cmds/' + k);
  assert.strictEqual(await b.get('rooms/AB/cmds/' + k), null);
  off();
  await b.set('rooms/AB/info', { status: 'over' });
  assert.deepStrictEqual(seen, ['lobby', 'play']);
  // 整棵寫入後再改其中一個欄位：其他欄位不受影響
  await b.set('rooms/CD', { info: { status: 'lobby', host: 'u1' }, players: { u1: { name: '甲' } } });
  await b.set('rooms/CD/info/status', 'play');
  assert.deepStrictEqual(await b.get('rooms/CD/info'), { status: 'play', host: 'u1' });
  assert.deepStrictEqual(await b.get('rooms/CD/players/u1'), { name: '甲' });
  await b.remove('rooms/CD');
  assert.strictEqual(await b.get('rooms/CD'), null);
  for (let i = 0; i < 50; i++) assert(/^[2-9A-HJ-NP-Z]{6}$/.test(N.roomCode()));
});

test('多人連線：真人勢力不由電腦行動；有人統一才結束（覆滅的玩家留下觀戰）', () => {
  const s = E.newGame('liu', 4);
  const other = Object.keys(s.factions).find((f) => f !== 'liu' && s.factions[f].alive);
  s.mp = { code: 'TEST01', humans: ['liu', other] };
  s.humans = ['liu', other];
  assert(E.isHuman(s, other) && E.isHuman(s, 'liu'));
  const gold = Object.values(s.cities).filter((c) => c.owner === other).map((c) => c.gold);
  // 真人勢力沒有下指令時，電腦不會替他出兵或花錢（收入照算，所以只比「沒有出征」）
  const before = Object.values(s.generals).filter((g) => g.faction === other).map((g) => g.city).join();
  E.endTurn(s);
  const after = Object.values(s.generals).filter((g) => g.faction === other).map((g) => g.city).join();
  assert.strictEqual(before, after, '電腦不該移動真人勢力的武將');
  assert(gold.length);
  // 房主覆滅：遊戲不結束
  for (const c of Object.values(s.cities)) if (c.owner === 'liu') c.owner = other;
  s.factions.liu.alive = false;
  s.over = null;
  E.endTurn(s);
  assert(!s.over || s.over.faction === other, '房主覆滅不該結束遊戲（除非已統一）');
  // 有人統一
  for (const c of Object.values(s.cities)) c.owner = other;
  s.over = null;
  E.endTurn(s);
  assert(s.over && s.over.faction === other && s.over.result === 'lose');
});

test('多人連線（#43）：真人之間同盟要對方同意、不能勸降；電腦對非房主的提議由本人決定；過期作廢', () => {
  const s = E.newGame('liu', 9, 'free');
  const D = TK.Diplomacy;
  s.mp = { code: 'TEST02', humans: ['liu', 'cao'] }; s.humans = ['liu', 'cao'];
  const envoy = (fid) => { const g = Object.values(s.generals).find((x) => x.faction === fid && x.status === 'active' && !x.acted); s.cities[g.city].gold = 5000; return g.id; };
  const no = E.exec(s, 'liu', { type: 'diplo', action: 'surrender', target: 'cao', general: envoy('liu') });
  assert(!no.ok && s.factions.cao.alive, '不能勸降真人');
  const r = E.exec(s, 'liu', { type: 'diplo', action: 'alliance', target: 'cao', general: envoy('liu') });
  assert(r.ok && r.asked, r.msg);
  assert.notStrictEqual(D.stateOf(s, 'liu', 'cao'), 'alliance', '對方答覆前不能成立');
  assert(!E.exec(s, 'liu', { type: 'diplo', action: 'alliance', target: 'cao', general: envoy('liu') }).ok, '等待答覆時不能重複派使者');
  assert.strictEqual(D.proposalsFor(s, 'cao').length, 1);
  assert(!E.exec(s, 'liu', { type: 'respond', from: 'cao', accept: true }).ok, '不能替對方答覆');
  E.endTurn(s); // 下個月初仍在等答覆
  assert.strictEqual(D.proposalsFor(s, 'cao').filter((p) => p.from === 'liu').length, 1);
  assert(E.exec(s, 'cao', { type: 'respond', from: 'liu', accept: true }).ok);
  assert.strictEqual(D.stateOf(s, 'liu', 'cao'), 'alliance');
  // 沒答覆的提議：再過一個月作廢
  s.pending = [{ type: 'proposal', from: 'yuans', to: 'cao', kind: 'truce', at: s.year * 12 + s.month }];
  E.endTurn(s); D.dropStale(s);
  assert(!D.proposalsFor(s, 'cao').some((p) => p.at < s.year * 12 + s.month), '過期的提議要清掉');
});

test('多人連線（#43）：委任、戰績對每位真人都有效；包圍網針對最強的真人且不強迫其他真人加入', () => {
  const s = E.newGame('liu', 10, 'free');
  s.mp = { code: 'TEST03', humans: ['liu', 'cao'] }; s.humans = ['liu', 'cao'];
  const city = E.citiesOf(s, 'cao')[0];
  city.delegate = true; city.gold = 5000;
  let acted = false; const ex = E.exec;
  const before = JSON.stringify([city.farm, city.commerce, city.defense, city.order, city.train, city.troops]);
  E.endTurn(s);
  acted = JSON.stringify([city.farm, city.commerce, city.defense, city.order, city.train, city.troops]) !== before;
  assert(acted && ex, '非房主委任的城也要有太守代管');
  assert(s.mp.stats && s.mp.stats.cao && s.mp.stats.cao.peakCities >= 1, '非房主也要有戰績');
  // 包圍網：曹操（非房主）佔大多數的城
  for (const c of Object.values(s.cities)) if (c.owner !== 'liu' && c.owner !== 'yuans' && c.owner !== 'sun') c.owner = 'cao';
  for (const f of Object.values(s.factions)) f.alive = Object.values(s.cities).some((c) => c.owner === f.id);
  const W = TK.TUNING.world, old = W.coalitionChance; W.coalitionChance = 1; s.coalitionAt = undefined;
  try { TK.Events.run(s); } finally { W.coalitionChance = old; }
  assert.strictEqual(TK.Diplomacy.stateOf(s, 'yuans', 'cao'), 'war', '包圍網要針對最強的真人');
  assert.notStrictEqual(TK.Diplomacy.stateOf(s, 'yuans', 'liu'), 'alliance', '不能強迫其他真人加入同盟');
});

test('親自出戰（3D）：單挑勝負照玩家打出的結果（duelForce），不擲骰；結果寫入戰報並影響兵力', () => {
  for (const want of ['a', 'd']) {
    for (let seed = 1; seed <= 6; seed++) {
      const s = E.newGame('liu', seed);
      const guan = Object.values(s.generals).find((g) => g.name === '關羽');
      const target = Object.values(s.cities).find((c) => c.owner && c.owner !== 'liu' && Object.values(s.generals).some((g) => g.city === c.id && g.status === 'active' && g.faction === c.owner));
      const ctx = E.battleStart(s, { faction: 'liu', generals: [guan], troops: 5000, units: { spear: 5000, cav: 0, xbow: 0 }, train: 60, from: guan.city }, target.id, { interactive: true });
      assert(ctx.canDuel, '要能單挑');
      const before = { a: ctx.A.troops, d: ctx.D.troops };
      ctx.duelForce = { winner: want };
      E.battleRound(s, ctx, 'duel');
      const f = ctx.frames.find((x) => x.kind === 'duel');
      assert(f && f.manual && f.winner === want, `單挑結果應為 ${want}：${JSON.stringify(f && { w: f.winner, m: f.manual })}`);
      assert.strictEqual(ctx.duelForce, null, '用過就清掉');
      // 敗方兵力因單挑損失（之後的交戰也會扣，所以只比單挑那一格）
      const loss = want === 'a' ? f.d < before.d : f.a < before.a;
      assert(loss, '單挑敗方應損失兵力');
    }
  }
  const g = { war: 90, skill: null };
  assert.strictEqual(E.duelPower(g), 90);
});

test('戰中良機：沿江秋冬火攻機會較高；玩家下令火攻有良機才生效；成功時重創敵軍並寫入戰報', () => {
  const T = globalThis.TK.TUNING;
  const s = E.newGame('cao', 5);
  const zhou = Object.values(s.generals).find((g) => g.faction === 'cao' && g.status === 'active' && !g.skill);
  const river = Object.values(s.cities).find((c) => E.terrainOf(c.id) === 'river' && c.owner && c.owner !== 'cao');
  const plain = Object.values(s.cities).find((c) => E.terrainOf(c.id) === 'plain' && c.owner && c.owner !== 'cao');
  const mk = (city) => E.battleStart(s, { faction: 'cao', generals: [zhou], troops: 8000, units: { spear: 8000, cav: 0, xbow: 0 }, train: 70, from: zhou.city }, city.id, { interactive: true });
  s.month = 10;
  const pr = E.tacticChance(s, mk(river), 'a', 'fire'), pp = E.tacticChance(s, mk(plain), 'a', 'fire');
  assert(pr > pp && pr <= T.tactics.chanceMax, `沿江 ${pr} 應高於平原 ${pp}`);
  s.month = 6;
  assert(E.tacticChance(s, mk(plain), 'a', 'fire') < pp, '夏季多雨較低');
  // 水攻：沿江雨季最高、冬季很低、不沿江更低；關羽（威震）機會大增
  s.month = 8;
  const fr = E.tacticChance(s, mk(river), 'a', 'flood'), fp = E.tacticChance(s, mk(plain), 'a', 'flood');
  assert(fr > fp * 3, `沿江 ${fr} 應遠高於平原 ${fp}`);
  s.month = 1;
  assert(E.tacticChance(s, mk(river), 'a', 'flood') < fr / 3, '冬季水枯');
  s.month = 8;
  const guan = s.generals['關羽'];
  const withGuan = E.battleStart(s, { faction: 'cao', generals: [guan], troops: 8000, units: { spear: 8000, cav: 0, xbow: 0 }, train: 70, from: zhou.city }, river.id, { interactive: true });
  assert(E.tacticChance(s, withGuan, 'a', 'flood') > fr, '關羽水攻機會較高');
  assert(/水攻/.test(E.skillDesc('威震')));
  // 沒有良機時下令火攻＝一般
  const ctx = mk(river);
  ctx.offer = null;
  E.battleRound(s, ctx, 'fire');
  assert(!ctx.used.afire, '沒有良機不能火攻');
  // 有良機：多試幾次應有成功
  let hit = false;
  for (let i = 0; i < 20 && !hit; i++) {
    const c = mk(river);
    c.offer = 'fire';
    E.battleRound(s, c, 'fire');
    assert(c.used.afire);
    hit = c.frames.some((f) => f.kind === 'fire');
  }
  assert(hit, '火攻應能成功');
});

test('霸業：城數與金足夠才能晉爵；稱王招人忌；遷都移駕；都城陷落忠誠下降；里程碑發獎勵', () => {
  const T = globalThis.TK, H = T.Hegemony, HT = T.TUNING.hegemony;
  const s = E.newGame('cao', 9);
  const cap = H.capitalOf(s, 'cao');
  assert(cap && cap.owner === 'cao', '有都城');
  assert(!H.promoteInfo(s, 'cao').ok, '開局城數不夠');
  // 給足城與金
  const free = Object.values(s.cities).filter((c) => c.owner !== 'cao').slice(0, HT.rankCities[2]);
  for (const c of free) c.owner = 'cao';
  cap.gold = 99999;
  const other = Object.values(s.factions).find((f) => f.alive && f.id !== 'cao');
  const before = T.Diplomacy.rel(s, 'cao', other.id).rel;
  let r = E.exec(s, 'cao', { type: 'promote' });
  assert(r.ok && H.rankOf(s, 'cao') === 1, r.msg);
  r = E.exec(s, 'cao', { type: 'promote' });
  assert(r.ok && H.rankOf(s, 'cao') === 2 && /王/.test(r.msg), r.msg);
  assert(T.Diplomacy.rel(s, 'cao', other.id).rel < before, '稱王後他國友好度下降');
  // 遷都
  const to = E.citiesOf(s, 'cao').find((c) => c !== cap);
  r = E.exec(s, 'cao', { type: 'capital', city: to.id });
  assert(r.ok && H.capitalOf(s, 'cao') === to && s.generals[s.factions.cao.ruler].city === to.id, '遷都移駕');
  assert(!E.exec(s, 'cao', { type: 'capital', city: cap.id }).ok, '一個月只能遷一次');
  // 都城陷落
  const g = Object.values(s.generals).find((x) => x.faction === 'cao' && x.status === 'active' && !x.ruler);
  g.loyalty = 80;
  to.owner = other.id;
  H.capitalLost(s, 'cao', to.id, []);
  assert(g.loyalty === 80 - HT.capitalLoss && H.capitalOf(s, 'cao') !== to, '陷落後忠誠下降並另立都城');
  // 里程碑
  const nc = H.capitalOf(s, 'cao'), gold0 = nc.gold;
  const fired = H.monthTick(s);
  assert(fired.some((f) => f.id === 'rand_milestone') && nc.gold > gold0, '達成據有城數里程碑');
  assert(!H.monthTick(s).some((f) => f.id === 'rand_milestone'), '同一里程碑只發一次');
  assert(H.nextGoal(s, 'cao').length > 0);
});

test('霸業：後期劇本開局即有爵位；漢中王事件讓劉備稱王', () => {
  const T = globalThis.TK, keep = T.SCENARIO;
  try {
    T.SCENARIO = T.scenarioById('221');
    const s = E.newGame('liu', 1);
    assert.strictEqual(T.Hegemony.rankOf(s, 'cao'), 3);
    assert(/帝/.test(T.Hegemony.rankTitle(s, 'liu')));
    T.SCENARIO = T.scenarioById('218');
    const s2 = E.newGame('liu', 1);
    assert.strictEqual(T.Hegemony.rankOf(s2, 'liu'), 0);
    s2.year = 219; s2.month = 7; s2.cities['漢中'].owner = 'liu';
    const fired = T.Events.run(s2);
    assert(fired.some((f) => f.id === 'hanzhongwang') && T.Hegemony.rankOf(s2, 'liu') === 2, '漢中王後劉備稱王');
  } finally { T.SCENARIO = keep; }
});

test('漢獻帝：挾天子加成、勅命、城破歸攻下者、東歸流離與迎奉、受禪與僭號', () => {
  const T = globalThis.TK, Em = T.Emperor, X = T.TUNING.emperor, H = T.Hegemony;
  // 190：天子在洛陽，董卓擁立；遷都長安事件帶走天子
  let s = E.newGame('cao', 3);
  assert(Em.present(s) && s.emperor.city === '洛陽' && Em.holder(s) === 'dong', '190 開局天子在洛陽');
  assert(Em.recruitBonus(s, 'dong') === X.recruit && Em.recruitBonus(s, 'cao') === 0, '擁天子者登用加成');
  assert(Em.diploBonus(s, 'dong') === X.diplo && Em.diploBonus(s, 'cao') === 0, '外交加成');
  // 城破：天子歸攻下的一方
  s.cities['洛陽'].owner = 'cao';
  Em.onConquer(s, '洛陽', 'cao', []);
  assert(Em.holder(s) === 'cao', '城破天子歸攻下者');
  // 勅命：停戰詔、冷卻、討逆詔
  const foe = Object.values(s.factions).find((f) => f.alive && f.id !== 'cao' && f.id !== 'dong');
  T.Diplomacy.setState(s, 'cao', foe.id, 'war');
  s.seed = 1;
  let r = E.exec(s, 'cao', { type: 'edict', kind: 'truce', target: foe.id });
  assert(r.ok, r.msg);
  assert(r.obeyed ? T.Diplomacy.stateOf(s, 'cao', foe.id) === 'truce' : true, '奉詔則停戰');
  assert(!E.exec(s, 'cao', { type: 'edict', kind: 'rebel', target: foe.id }).ok, '勅命有冷卻');
  s.emperor.edictAt.cao -= X.edictCooldown;
  const third = Object.values(s.factions).find((f) => f.alive && !['cao', 'dong', foe.id].includes(f.id));
  const b = T.Diplomacy.rel(s, third.id, 'dong').rel;
  r = E.exec(s, 'cao', { type: 'edict', kind: 'rebel', target: 'dong' });
  assert(r.ok && T.Diplomacy.rel(s, third.id, 'dong').rel < b && T.Diplomacy.stateOf(s, 'cao', 'dong') === 'war', '討逆詔');
  assert(!E.exec(s, 'liu', { type: 'edict', kind: 'rebel', target: 'dong' }).ok, '不擁天子不能發勅命');
  // 晉爵打折；稱帝：擁天子者受禪、他人僭號
  assert(H.promoteInfo(s, 'cao').needGold === Math.round(T.TUNING.hegemony.rankGold[1] * X.promoteDiscount), '冊封打折');
  assert(Em.promoteKind(s, 'cao', 3) === 'abdicate' && Em.promoteKind(s, 'liu', 3) === 'usurp', '受禪與僭號');
  s.factions.cao.rank = 2;
  for (const c of Object.values(s.cities).slice(0, T.TUNING.hegemony.rankCities[3])) c.owner = 'cao';
  H.capitalOf(s, 'cao').gold = 99999;
  r = E.exec(s, 'cao', { type: 'promote' });
  assert(r.ok && r.kind === 'abdicate' && !Em.present(s) && s.emperor.abdicated, '受禪後漢朝結束');
  // 天子東歸：長安 → 洛陽；洛陽無主則流離，相鄰勢力可迎奉
  s = E.newGame('cao', 5);
  s.emperor.city = '長安';
  s.cities['洛陽'].owner = null;
  s.year = 195; s.month = 7;
  const ev = T.Events.EVENTS.find((e) => e.id === 'emperor_east');
  assert(T.Events.check(s, ev.cond), '東歸條件');
  for (const e of ev.effects) T.Events.apply(s, e);
  assert(Em.wandering(s) && s.emperor.city === '洛陽', '天子流離洛陽');
  const near = Em.welcomeCandidates(s);
  assert(near.length > 0, '有相鄰勢力可迎奉');
  const w = near[0], cap = H.capitalOf(s, w);
  cap.gold = X.welcomeGold;
  r = E.exec(s, w, { type: 'welcome' });
  assert(r.ok && Em.holder(s) === w && s.emperor.city === cap.id && cap.gold === 0, '迎奉到都城');
  // 221 漢朝已亡；許昌劇本天子在曹操手上
  const keep = T.SCENARIO;
  try {
    T.SCENARIO = T.scenarioById('221');
    assert(!Em.present(E.newGame('liu', 1)), '221 無天子');
    T.SCENARIO = T.scenarioById('208');
    const s3 = E.newGame('liu', 1);
    assert(Em.holder(s3) === 'cao' && s3.emperor.city === '許昌', '208 天子在許昌');
  } finally { T.SCENARIO = keep; }
});

test('單挑懸念：武力差 5 以內勝率約 50%～65%；差 20 以上 85% 以上', () => {
  const s = E.newGame('liu', 3);
  const mk = (war) => ({ name: 'w' + war, war, lead: 50, int: 50, pol: 50, cha: 50, skill: null });
  const rate = (a, d) => { let w = 0; const N = 2000; for (let i = 0; i < N; i++) if (E.duel(s, mk(a), mk(d)).winner === 'a') w++; return w / N; };
  const near = rate(95, 90), far = rate(90, 70);
  assert(near >= 0.5 && near <= 0.68, `差 5：${near}`);
  assert(far >= 0.85, `差 20：${far}`);
});

test('開局自動任命軍師；戰績記錄勝敗、單挑、登用；統一越快評價越高、困難加一級', () => {
  const T = globalThis.TK;
  const s = E.newGame('liu', 4);
  for (const f of Object.values(s.factions)) {
    const hasOfficer = Object.values(s.generals).some((g) => g.faction === f.id && !g.ruler);
    if (hasOfficer) assert(E.strategistOf(s, f.id), `${f.name} 沒有軍師`);
  }
  assert.strictEqual(E.strategistOf(s, 'liu').int, Math.max(...Object.values(s.generals).filter((g) => g.faction === 'liu' && !g.ruler).map((g) => g.int)));
  // 打一仗：戰績有紀錄
  const guan = Object.values(s.generals).find((g) => g.name === '關羽');
  const t = Object.values(s.cities).find((c) => !c.owner && E.neighbors(s, guan.city).includes(c.id)) || Object.values(s.cities).find((c) => c.owner !== 'liu');
  E.battle(s, { faction: 'liu', generals: [guan], troops: 6000, units: { spear: 6000, cav: 0, xbow: 0 }, train: 70, from: guan.city }, t.id);
  const r0 = E.report(s);
  assert.strictEqual(r0.battlesWon + r0.battlesLost, 1);
  // 評價
  s.over = { result: 'win' };
  s.year = s.stats.startYear + 7;
  assert.strictEqual(E.report(s).grade, 'S');
  s.year = s.stats.startYear + 15; s.difficulty = 'normal';
  assert.strictEqual(E.report(s).grade, 'B');
  s.difficulty = 'hard';
  assert.strictEqual(E.report(s).grade, 'A');
  s.over = { result: 'lose' }; s.difficulty = 'normal';
  assert.strictEqual(E.report(s).grade, 'D');
  // 舊存檔沒有戰績也不會出錯
  delete s.stats; s.over = null;
  E.exec(s, 'liu', { type: 'feast', city: guan.city });
  assert(E.report(s).partial);
});

// ---------- 劇本 ----------
const withScenario = (id, fn) => {
  const T = globalThis.TK, keep = T.SCENARIO;
  T.SCENARIO = T.scenarioById(id);
  try { return fn(); } finally { T.SCENARIO = keep; }
};
const jump = (s, y, m) => { s.year = y; s.month = m; };

test('劇本：六個劇本都能開局，每個勢力都有君主與城，AI 跑三年不出錯', () => {
  const T = globalThis.TK;
  assert.deepStrictEqual(T.SCENARIOS.map((x) => x.id), ['184', '190', '194', '197', '200', '200b', '201', '208', '211', '218', '219', '221', '228', '235', '248']);
  for (const sc of T.SCENARIOS) {
    withScenario(sc.id, () => {
      const s = E.newGame(null, 7);
      assert.strictEqual(s.scenario, sc.id);
      assert.strictEqual(s.year, sc.year);
      for (const f of Object.values(s.factions)) {
        assert(E.citiesOf(s, f.id).length > 0, `${sc.title} ${f.name} 無城`);
        const r = s.generals[f.ruler];
        assert(r && r.ruler && r.faction === f.id, `${sc.title} ${f.name} 君主`);
      }
      for (let i = 0; i < 36 && !s.over; i++) E.endTurn(s);
      for (const c of Object.values(s.cities)) assert(c.troops >= 0 && Number.isFinite(c.troops));
    });
  }
});

test('劇本：初始外交關係（赤壁孫劉同盟、夷陵蜀吳交戰）', () => {
  const D = globalThis.TK.Diplomacy;
  withScenario('208', () => { const s = E.newGame('liu', 1); assert.strictEqual(D.stateOf(s, 'sun', 'liu'), 'alliance'); assert.strictEqual(D.stateOf(s, 'cao', 'liu'), 'war'); });
  withScenario('221', () => { const s = E.newGame('liu', 1); assert.strictEqual(D.stateOf(s, 'sun', 'liu'), 'war'); });
});

test('劇本事件：宛城之變（典韋戰死、張繡反目）', () => {
  const D = globalThis.TK.Diplomacy, EV = globalThis.TK.Events;
  withScenario('197', () => {
    const s = E.newGame('cao', 3);
    EV.run(s);
    jump(s, 197, 2);
    const ids = EV.run(s).map((e) => e.id);
    assert(ids.includes('wancheng'));
    assert.strictEqual(s.generals['典韋'].status, 'dead');
    assert.strictEqual(D.stateOf(s, 'cao', 'zhangxiu'), 'war');
    assert(!ids.includes('coalition'), '190 年的事件不應出現');
  });
});

test('劇本事件：官渡（斬顏良、千里尋兄、烏巢）', () => {
  const EV = globalThis.TK.Events;
  withScenario('200', () => {
    const s = E.newGame('cao', 4);
    assert.strictEqual(s.generals['關羽'].faction, 'cao');
    jump(s, 200, 2); EV.run(s);
    assert.strictEqual(s.generals['顏良'].status, 'dead');
    jump(s, 200, 4); EV.run(s);
    assert.strictEqual(s.generals['關羽'].faction, 'liu');
    jump(s, 200, 9);
    const food = s.cities['鄴'].food;
    EV.run(s);
    assert.strictEqual(s.generals['許攸'].faction, 'cao');
    assert(s.cities['鄴'].food < food);
  });
});

test('劇本事件：赤壁火攻、水淹七軍與白衣渡江、夷陵', () => {
  const EV = globalThis.TK.Events;
  withScenario('208', () => {
    const s = E.newGame('sun', 5);
    s.rng = 1;
    const before = s.cities['江陵'].troops;
    for (let m = 10; m <= 12 && s.cities['江陵'].troops === before; m++) { jump(s, 208, m); EV.run(s); }
    for (let y = 209; y <= 210 && s.cities['江陵'].troops === before; y++) for (let m = 1; m <= 12; m++) { jump(s, y, m); EV.run(s); }
    assert(s.cities['江陵'].troops < before * 0.5, '火燒赤壁');
  });
  withScenario('219', () => {
    const s = E.newGame('liu', 6);
    jump(s, 219, 8); EV.run(s);
    assert.strictEqual(s.generals['龐德'].status, 'dead');
    assert.strictEqual(s.generals['于禁'].faction, 'liu');
    s.cities['江陵'].troops = 12000;
    for (let m = 10; m <= 12 && s.cities['江陵'].owner === 'liu'; m++) { jump(s, 219, m); EV.run(s); }
    for (let m = 1; m <= 12 && s.cities['江陵'].owner === 'liu'; m++) { jump(s, 220, m); EV.run(s); }
    assert.strictEqual(s.cities['江陵'].owner, 'sun', '白衣渡江');
    assert(s.generals['關羽'].city !== '江陵');
  });
  withScenario('221', () => {
    const s = E.newGame('sun', 8);
    const before = s.cities['成都'].troops;
    for (let m = 6; m <= 12 && s.generals['馮習'].status !== 'dead'; m++) { jump(s, 222, m); EV.run(s); }
    assert.strictEqual(s.generals['馮習'].status, 'dead');
    assert(s.cities['成都'].troops < before);
    jump(s, 223, 4); EV.run(s);
    assert.strictEqual(s.factions.liu.ruler, '劉禪');
  });
});

test('平衡：徵兵受人口上限、軍餉每月扣金、同盟三年期滿', () => {
  const D = globalThis.TK.Diplomacy;
  const s = E.newGame('liu', 31);
  const c = s.cities['平原'], g = s.generals['劉備'];
  c.gold = 999999;
  assert(E.maxDraft(s, c, g, 'spear') <= E.troopCap(c) - c.troops);
  const before = c.gold;
  E.monthEnd(s);
  assert(c.gold < before + E.goldIncome(c), '軍餉應扣金');
  D.setState(s, 'liu', 'cao', 'alliance');
  for (let i = 0; i < 36; i++) E.monthEnd(s);
  assert.strictEqual(D.stateOf(s, 'liu', 'cao'), 'neutral');
});

test('戰報順序：勢力滅亡記錄在攻城戰報之後', () => {
  const s = E.newGame('cao', 32);
  s.cities['平原'].troops = 500; s.cities['濮陽'].troops = 60000;
  globalThis.TK.Diplomacy.setState(s, 'cao', 'liu', 'war');
  const r = E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯惇', generals: ['夏侯惇', '夏侯淵'], target: '平原', troops: 50000 });
  assert(r.ok && r.battle.result === 'win');
  const texts = s.log.map((l) => l.text);
  assert(texts.indexOf('劉備軍滅亡了。') > texts.findIndex((t) => t.includes('攻陷了平原')));
});

test('自動試玩：電腦勢力會互相征戰，十年內城池易主、有勢力滅亡', () => {
  let fallen = 0, moved = 0;
  for (const seed of [33, 34, 35]) {
    const s = E.newGame(null, seed);
    const start = Object.values(s.cities).map((c) => c.owner);
    for (let i = 0; i < 120 && !s.over; i++) E.endTurn(s);
    moved += Object.values(s.cities).filter((c, i) => c.owner !== start[i]).length;
    fallen += Object.values(s.factions).filter((f) => !f.alive).length;
  }
  assert(moved >= 15, `三局共只有 ${moved} 城易主`);
  assert(fallen >= 1, '三局十年內都沒有勢力滅亡');
});
test('官職：任命軍師與太守、君主不能當軍師、太守增加收入、離開後職位空缺', () => {
  const s = E.newGame('liu', 41);
  assert(!E.exec(s, 'liu', { type: 'appoint', role: 'strategist', city: '平原', target: '劉備' }).ok);
  assert(E.exec(s, 'liu', { type: 'appoint', role: 'strategist', city: '平原', target: '簡雍' }).ok);
  assert.strictEqual(E.strategistOf(s, 'liu').name, '簡雍');
  const c = s.cities['平原'];
  assert.strictEqual(E.governorOf(s, c).name, '劉備', '開局君主所在城由君主兼任太守（#27）');
  c.governor = null;
  const base = E.goldIncome(c, s);
  assert(E.exec(s, 'liu', { type: 'appoint', role: 'governor', city: '平原', target: '簡雍' }).ok);
  assert(E.goldIncome(c, s) > base, '太守應增加收入');
  assert.strictEqual(s.generals['簡雍'].acted, false, '任命不消耗行動');
  s.generals['簡雍'].status = 'dead';
  assert.strictEqual(E.strategistOf(s, 'liu'), null);
  assert.strictEqual(E.governorOf(s, c), null);
});

test('霸業：開局就已達成的里程碑不再跳出（#27）', () => {
  TK.SCENARIO = TK.scenarioById('197');
  const s = E.newGame('cao', 5);
  const n = Object.values(s.generals).filter((g) => g.faction === 'cao' && g.status === 'active').length;
  assert(n >= 10 && s.hegemony.g10, '開局已有 10 人以上，g10 應先標記');
  E.endTurn(s);
  const fired = TK.Hegemony.monthTick(s);
  assert(!fired.some((e) => /麾下武將 10/.test(JSON.stringify(e))));
  TK.SCENARIO = TK.scenarioById('190');
});

test('事件順序：劇本自己的事件先於通用事件；煮酒論英雄要曹劉相鄰（#27）', () => {
  TK.SCENARIO = TK.scenarioById('197');
  const s = E.newGame('cao', 5);
  s.month = 2;
  s.events_done = {};
  const fired = TK.Events.run(s);
  assert(fired.length && fired[0].id === 'wancheng', fired.map((e) => e.id).join(','));
  const heroes = TK.Events.EVENTS.find((e) => e.id === 'heroes');
  assert.deepStrictEqual(heroes.cond.adjacent_factions, ['cao', 'liu']);
  TK.SCENARIO = TK.scenarioById('190');
});

test('官職：電腦勢力自動任命軍師與太守', () => {
  const s = E.newGame('liu', 42);
  E.endTurn(s);
  const st = E.strategistOf(s, 'cao');
  assert(st && !st.ruler, '曹操軍應有軍師');
  assert(E.governorOf(s, s.cities['陳留']), '陳留應有太守');
});

test('戰鬥指揮：手動出征回傳進行中的戰鬥，可逐回合下令、撤退會把兵帶回', () => {
  const D = globalThis.TK.Diplomacy;
  const s = E.newGame('cao', 51);
  D.setState(s, 'cao', 'liu', 'war');
  s.cities['濮陽'].troops = 30000; s.cities['平原'].troops = 20000;
  const r = E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯惇', generals: ['夏侯惇'], target: '平原', troops: 20000, interactive: true });
  assert(r.ok && r.live && !r.battle);
  const ctx = r.live;
  assert.strictEqual(ctx.round, 0);
  E.battleRound(s, ctx, 'hold');
  assert.strictEqual(ctx.round, 1);
  const left = ctx.A.troops;
  E.battleRound(s, ctx, 'retreat');
  assert.strictEqual(ctx.result, 'retreat');
  const home = s.cities['濮陽'].troops;
  const res = E.battleEnd(s, ctx);
  assert.strictEqual(res.result, 'lose');
  assert(res.retreated);
  assert(s.cities['濮陽'].troops > home && s.cities['濮陽'].troops <= home + left, '撤退的兵回到出發城');
  assert.strictEqual(s.cities['平原'].owner, 'liu');
});

test('戰鬥指揮：突擊打得比穩守兇、但自己損失也大；單挑只能在開戰時', () => {
  const D = globalThis.TK.Diplomacy;
  let dA = 0, dH = 0, lA = 0, lH = 0;
  for (let i = 0; i < 30; i++) {
    for (const order of ['assault', 'hold']) {
      const s = E.newGame('cao', 60 + i);
      D.setState(s, 'cao', 'liu', 'war');
      s.cities['濮陽'].troops = 30000; s.cities['平原'].troops = 20000;
      const ctx = E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯惇', generals: ['夏侯惇'], target: '平原', troops: 20000, interactive: true }).live;
      E.battleRound(s, ctx, order);
      if (order === 'assault') { dA += 20000 - ctx.D.troops; lA += 20000 - ctx.A.troops; } else { dH += 20000 - ctx.D.troops; lH += 20000 - ctx.A.troops; }
    }
  }
  assert(dA > dH * 1.4 && lA > lH * 1.5, `突擊傷害${dA}／${dH}，損失${lA}／${lH}`);
  const s = E.newGame('cao', 70);
  D.setState(s, 'cao', 'liu', 'war');
  const ctx = E.exec(s, 'cao', { type: 'attack', city: '濮陽', general: '夏侯惇', generals: ['夏侯惇', '夏侯淵'], target: '平原', troops: 10000, interactive: true }).live;
  assert(ctx.canDuel);
  const f = E.battleRound(s, ctx, 'duel');
  assert(f.some((x) => x.kind === 'duel'));
  const g = E.battleRound(s, ctx, 'duel');
  assert(!g.some((x) => x.kind === 'duel'), '第二次不能再單挑');
});

test('難易度：容易時玩家收入較多、電腦較少；困難時電腦收入與戰力較高；舊存檔視為中等', () => {
  const inc = (d) => {
    const s = E.newGame('liu', 80, 'free', d);
    const p0 = s.cities['平原'].gold, a0 = s.cities['陳留'].gold;
    E.monthEnd(s);
    return { p: s.cities['平原'].gold - p0, a: s.cities['陳留'].gold - a0, s };
  };
  const e = inc('easy'), n = inc('normal'), h = inc('hard');
  assert(e.p > n.p && n.p === h.p, `玩家 ${e.p}/${n.p}/${h.p}`);
  assert(e.a < n.a && n.a < h.a, `電腦 ${e.a}/${n.a}/${h.a}`);
  assert.strictEqual(e.s.difficulty, 'easy');
  const old = E.newGame('liu', 81); delete old.difficulty; E.ensure(old);
  assert.strictEqual(old.difficulty, 'normal');
  assert.strictEqual(E.newGame('liu', 82, 'free', 'nonsense').difficulty, 'normal');
});

test('宛城之變：曹昂讓馬、與曹安民一同戰死，典韋死守營門', () => {
  const EV = globalThis.TK.Events;
  withScenario('197', () => {
    const s = E.newGame('cao', 90);
    jump(s, 197, 2);
    const ev = EV.run(s).find((e) => e.id === 'wancheng');
    const text = ev.lines.map((l) => l[1]).join('');
    assert(text.includes('天下可以沒有曹昂') && text.includes('營門'));
    for (const n of ['典韋', '曹昂', '曹安民']) assert.strictEqual(s.generals[n].status, 'dead', n);
  });
});

test('烏巢之戰：袁紹（電腦）斥責許攸 → 曹操（玩家）抉擇夜襲 → 張郃高覽倒戈 → 田豐之死', () => {
  const EV = globalThis.TK.Events;
  withScenario('200b', () => {
    const s = E.newGame('cao', 91);
    EV.run(s);
    assert.strictEqual(s.generals['許攸'].faction, 'cao', '電腦袁紹照史實斥責許攸');
    assert.deepStrictEqual(s.choices, ['wuchao_raid'], '夜襲由玩家決定');
    const food = s.cities['濮陽'].food;
    assert.strictEqual(EV.choose(s, 'wuchao_raid', 0).label, '親率五千精兵夜襲烏巢（史實）');
    assert(s.cities['濮陽'].food < food * 0.2);
    assert.strictEqual(s.generals['淳于瓊'].status, 'dead');
    EV.run(s);
    assert.strictEqual(s.generals['張郃'].faction, 'cao');
    jump(s, 200, 11);
    EV.run(s);
    assert.strictEqual(s.generals['田豐'].status, 'dead');
  });
  withScenario('200b', () => {
    const s = E.newGame('yuans', 92);
    EV.run(s);
    assert.deepStrictEqual(s.choices, ['xuyou_defect'], '玩家扮演袁紹時可以留住許攸');
    EV.choose(s, 'xuyou_defect', 0);
    assert.strictEqual(s.generals['許攸'].faction, 'yuans');
    EV.run(s);
    assert(!(s.events_done || {}).wuchao_raid, '許攸沒走，就不會有烏巢之戰');
  });
});

test('呂布奪兗州：濮陽之戰 → 三讓徐州 → 呂布投劉備 → 轅門射戟 → 奪下邳 → 白門樓（斬或收）', () => {
  const EV = globalThis.TK.Events;
  withScenario('194', () => {
    const s = E.newGame('cao', 194);
    assert(globalThis.TK.Emperor.holder(s) === 'lijue', '天子在長安的李傕手上');
    jump(s, 194, 6);
    EV.run(s);
    assert(s.choices.includes('puyang'), '濮陽之戰由曹操（玩家）抉擇');
    const t0 = s.cities['許昌'].troops;
    EV.choose(s, 'puyang', 0);
    assert(s.cities['許昌'].troops < t0, '中計損兵');
    // 三讓徐州：電腦劉備照史實接受，陶謙併入劉備
    jump(s, 194, 11);
    EV.run(s);
    assert.strictEqual(s.cities['下邳'].owner, 'liu', '劉備得徐州');
    assert(!s.factions.tao.alive && s.generals['糜竺'].faction === 'liu');
    // 呂布失兗州 → 投劉備 → 轅門射戟 → 奪下邳
    s.cities['陳留'].owner = 'cao';
    jump(s, 195, 3);
    EV.run(s);
    assert.strictEqual(globalThis.TK.Diplomacy.stateOf(s, 'lubu', 'liu'), 'alliance', '呂布投劉備');
    jump(s, 196, 3);
    EV.run(s);
    assert(s.events_done.yuanmen !== undefined, '轅門射戟');
    jump(s, 196, 6);
    EV.run(s);
    assert.strictEqual(s.cities['下邳'].owner, 'lubu', '張飛醉酒，呂布奪下邳');
    // 白門樓：玩家（曹操）攻下下邳俘虜呂布
    for (const n of ['呂布', '陳宮', '張遼']) Object.assign(s.generals[n], { status: 'prisoner', city: '下邳', formerFaction: 'lubu' });
    s.cities['下邳'].owner = 'cao';
    const lubu = s.generals['呂布'];
    const ev = EV.captive(s, lubu);
    assert(ev && ev.id === 'baimen' && s.choices.includes('baimen'), '俘虜呂布演出白門樓');
    assert(!EV.captive(s, lubu), '只演一次');
    EV.choose(s, 'baimen', 0);
    assert.strictEqual(lubu.status, 'dead');
    assert.strictEqual(s.generals['陳宮'].status, 'dead');
    assert.strictEqual(s.generals['張遼'].faction, 'cao', '張遼歸順');
  });
  withScenario('194', () => {
    // 改寫歷史：收呂布為將，呂布軍由他人接任或滅亡
    const s = E.newGame('cao', 195);
    const lubu = s.generals['呂布'];
    Object.assign(lubu, { status: 'prisoner', city: '濮陽', formerFaction: 'lubu' });
    s.cities['濮陽'].owner = 'cao';
    EV.captive(s, lubu);
    EV.choose(s, 'baimen', 1);
    assert(lubu.status === 'active' && lubu.faction === 'cao' && !lubu.ruler && lubu.loyalty === 40, '呂布歸順，忠誠很低');
    assert(s.factions.lubu.ruler !== '呂布', '呂布軍另立新主');
    // 玩家扮演陶謙時，三讓徐州不會把玩家吞掉
    const s2 = E.newGame('tao', 196);
    jump(s2, 194, 11);
    EV.run(s2);
    assert(s2.factions.tao.alive && s2.events_done.sanrang === undefined);
  });
});

test('三顧茅廬（201）：髀肉之嘆 → 檀溪 → 單福來投 → 走馬薦諸葛 → 一顧、二顧（隔月）→ 三顧抉擇', () => {
  const EV = globalThis.TK.Events;
  withScenario('201', () => {
    const s = E.newGame('liu', 201);
    assert(globalThis.TK.Emperor.holder(s) === 'cao');
    jump(s, 202, 9);
    EV.run(s);
    for (const id of ['birou', 'tanxi', 'xushu']) assert(s.events_done[id] !== undefined, id);
    assert.strictEqual(s.generals['徐庶'].faction, 'liu');
    jump(s, 203, 3);
    EV.run(s);
    assert(s.choices.includes('xushu_leaves'));
    EV.choose(s, 'xushu_leaves', 0);
    assert.strictEqual(s.generals['徐庶'].faction, 'cao', '徐庶去許都');
    jump(s, 203, 4);
    EV.run(s);
    assert(s.events_done.visit1 !== undefined && s.events_done.visit2 === undefined, '一顧');
    jump(s, 203, 5);
    EV.run(s);
    assert(s.events_done.visit2 === undefined, '二顧要隔兩個月');
    jump(s, 203, 6);
    EV.run(s);
    assert(s.events_done.visit2 !== undefined, '二顧');
    jump(s, 203, 8);
    EV.run(s);
    assert(s.choices.includes('visit3'), '三顧由玩家抉擇');
    EV.choose(s, 'visit3', 1);
    assert.strictEqual(s.generals['諸葛亮'].status, 'free', '叫醒他就不出山');
  });
  withScenario('201', () => {
    // 電腦劉備照史實：諸葛亮出山，之後火燒博望坡
    const s = E.newGame('cao', 202);
    for (const [y, m] of [[202, 9], [203, 3], [203, 4], [203, 6], [203, 8], [203, 9]]) { jump(s, y, m); EV.run(s); }
    assert.strictEqual(s.generals['諸葛亮'].faction, 'liu');
    assert(s.events_done.bowang !== undefined, '博望坡');
  });
});

test('黃巾之亂（184）：蒼天已死 → 長社火攻 → 張角病死 → 靈帝駕崩 → 十常侍之亂 → 董卓進京（天子易主）', () => {
  const EV = globalThis.TK.Events, Em = globalThis.TK.Emperor;
  withScenario('184', () => {
    const s = E.newGame('cao', 184);
    assert(Em.holder(s) === 'han' && s.emperor.name === '漢靈帝', '靈帝在洛陽，漢朝擁立');
    EV.run(s);
    assert.strictEqual(globalThis.TK.Diplomacy.stateOf(s, 'cao', 'huangjin'), 'war', '天下共討黃巾');
    const t0 = s.cities['許昌'].troops;
    jump(s, 184, 5); EV.run(s);
    assert(s.cities['許昌'].troops < t0 * 0.6, '長社火攻');
    jump(s, 184, 10); EV.run(s);
    assert.strictEqual(s.factions.huangjin.ruler, '張寶', '張角病死，張寶接任');
    jump(s, 189, 4); EV.run(s);
    assert.strictEqual(s.emperor.name, '漢少帝');
    jump(s, 189, 8); EV.run(s);
    assert.strictEqual(s.factions.han.ruler, '袁紹', '何進被殺，袁紹接掌');
    jump(s, 189, 9); EV.run(s);
    assert(Em.holder(s) === 'dong' && s.emperor.name === '漢獻帝', '董卓進京，廢立天子');
    assert.strictEqual(s.generals['呂布'].faction, 'dong', '呂布殺丁原投董卓');
  });
});

test('出師表（228）：新城之戰（抉擇）→ 姜維歸降 → 街亭（抉擇）→ 空城計 → 揮淚斬馬謖（抉擇）→ 石亭之戰', () => {
  const EV = globalThis.TK.Events;
  withScenario('228', () => {
    const s = E.newGame('liu', 228);
    EV.run(s);
    assert(s.events_done.chushibiao !== undefined, '出師表');
    assert.strictEqual(s.generals['孟達'].status, 'dead', '電腦司馬懿八日破新城');
    jump(s, 228, 2); EV.run(s);
    assert(s.cities['天水'].owner === 'liu' && s.generals['姜維'].faction === 'liu', '天水歸降、姜維投蜀');
    jump(s, 228, 3); EV.run(s);
    assert(s.choices.includes('jieting'), '街亭由玩家抉擇');
    EV.choose(s, 'jieting', 0);
    assert.strictEqual(s.cities['天水'].owner, 'cao', '街亭失守');
    jump(s, 228, 4); EV.run(s);
    assert(s.events_done.kongcheng !== undefined, '空城計');
    assert(s.choices.includes('masu'));
    EV.choose(s, 'masu', 0);
    assert.strictEqual(s.generals['馬謖'].status, 'dead');
    jump(s, 228, 8); EV.run(s);
    assert(s.events_done.shiting !== undefined, '石亭之戰');
  });
  withScenario('228', () => {
    // 魏國玩家遲疑：孟達獻城歸蜀
    const s = E.newGame('cao', 229);
    EV.run(s);
    EV.choose(s, 'xincheng', 1);
    assert.strictEqual(s.cities['襄陽'].owner, 'liu', '孟達獻城');
  });
});

test('星落五丈原（235）：姜維繼志 → 公孫淵稱王 → 司馬懿征遼東 → 曹叡託孤 → 高平陵之變（抉擇）', () => {
  const EV = globalThis.TK.Events;
  withScenario('235', () => {
    const s = E.newGame('cao', 235);
    assert(!globalThis.TK.Emperor.present(s), '漢朝已亡');
    for (const [y, m] of [[235, 3], [235, 6], [237, 7], [238, 1]]) { jump(s, y, m); EV.run(s); }
    assert(s.choices.includes('liaodong'), '遼東之戰由魏國玩家抉擇');
    const bp = s.cities['北平'].troops;
    EV.choose(s, 'liaodong', 0);
    assert(s.cities['北平'].troops < bp * 0.5, '冒雨圍城，攻破襄平');
    jump(s, 239, 1); EV.run(s);
    assert(s.events_done.jiangwei !== undefined && s.factions.gongsun.rank === 2, '姜維繼志、燕王');
    assert.strictEqual(s.factions.cao.ruler, '曹芳', '曹叡託孤，曹芳即位');
    jump(s, 249, 1); EV.run(s);
    assert(s.choices.includes('gaopingling'), '玩家扮演魏國：高平陵之變要抉擇');
    EV.choose(s, 'gaopingling', 0);
    assert.strictEqual(s.generals['曹爽'].status, 'dead');
  });
});

test('高平陵之變（248）：曹爽專權 → 李勝探病 → 政變 → 桓範之計 → 夏侯霸奔蜀 → 王淩之叛 → 司馬懿病逝', () => {
  const EV = globalThis.TK.Events, Em = globalThis.TK.Emperor, D = globalThis.TK.Diplomacy;
  withScenario('248', () => {
    // 玩家扮演司馬氏：史實路線
    const s = E.newGame('sima', 248);
    assert.strictEqual(Em.title(s), '曹芳');
    assert(Em.isHolder(s, 'cao'), '曹爽擁天子');
    assert.strictEqual(Em.dynasty(s), '魏');
    EV.run(s);
    assert(s.events_done.caoshuang !== undefined, '曹爽專權');
    jump(s, 248, 11); EV.run(s);
    assert.strictEqual(s.event_choice.lisheng, 0, '電腦曹爽輕信李勝');
    jump(s, 249, 1); EV.run(s);
    assert(s.choices.includes('gaopingling'), '司馬氏玩家決定是否政變');
    EV.choose(s, 'gaopingling', 0);
    assert.strictEqual(s.cities['洛陽'].owner, 'sima', '奪下洛陽');
    assert(Em.isHolder(s, 'sima'), '天子落入司馬氏手中');
    assert.strictEqual(D.stateOf(s, 'cao', 'sima'), 'truce', '洛水對峙，曹爽不會馬上反攻');
    jump(s, 249, 2); EV.run(s);
    assert.strictEqual(s.event_choice.huanfan, 0, '電腦曹爽交出兵權');
    assert.strictEqual(s.generals['曹爽'].status, 'dead');
    assert.strictEqual(s.generals['何晏'].status, 'dead');
    assert.strictEqual(s.cities['許昌'].owner, 'sima');
    assert.strictEqual(s.generals['王昶'].faction, 'sima', '襄陽守將連城歸附');
    assert.strictEqual(s.cities['長安'].owner, 'sima', '郭淮奉詔，長安歸附');
    assert.strictEqual(s.generals['夏侯玄'].city, '天水', '夏侯玄退到天水');
    assert.strictEqual(D.stateOf(s, 'cao', 'sima'), 'truce', '殘部表面服從');
    assert(s.factions.cao.alive && s.factions.cao.name === '曹氏舊部', '曹氏殘部仍在');
    jump(s, 249, 4); EV.run(s);
    assert.strictEqual(s.generals['夏侯霸'].faction, 'liu', '夏侯霸奔蜀');
    jump(s, 251, 1); EV.run(s);
    assert.strictEqual(s.cities['壽春'].owner, 'sima', '王淩之叛平定');
    assert.strictEqual(s.generals['王凌'].status, 'dead');
    assert.strictEqual(D.stateOf(s, 'cao', 'sima'), 'war', '王淩起兵後開戰');
    jump(s, 251, 8); EV.run(s);
    assert.strictEqual(s.factions.sima.ruler, '司馬師', '司馬師繼承父業');
    assert.strictEqual(s.factions.sima.name, '司馬氏', '家族名不會改成「司馬師軍」');
    // 擁天子稱帝：魏朝告終
    Em.abdicate(s, 'sima');
    assert(s.log.some((l) => (l.text || l.msg || String(l)).includes('魏朝的天下')), '禪讓文字是魏朝');
  });
  withScenario('248', () => {
    // 玩家扮演曹爽：挾天子奔許昌
    const s = E.newGame('cao', 249);
    EV.run(s); jump(s, 248, 11); EV.run(s);
    EV.choose(s, 'lisheng', 0);
    jump(s, 249, 1); EV.run(s);
    assert.strictEqual(s.cities['洛陽'].owner, 'sima', '電腦司馬懿發動政變');
    if (!s.choices.includes('huanfan')) { jump(s, 249, 2); EV.run(s); }
    assert(s.choices.includes('huanfan'), '曹爽玩家面對桓範之計');
    EV.choose(s, 'huanfan', 1);
    assert.strictEqual(s.emperor.city, '許昌');
    assert(Em.isHolder(s, 'cao'), '曹爽仍擁天子');
    assert.strictEqual(s.generals['曹爽'].city, '許昌');
    assert.strictEqual(D.stateOf(s, 'cao', 'sima'), 'war', '魏國內戰');
  });
  withScenario('248', () => {
    // 玩家扮演曹爽：識破裝病，不會政變，直接開戰
    const s = E.newGame('cao', 250);
    EV.run(s); jump(s, 248, 11); EV.run(s);
    EV.choose(s, 'lisheng', 1);
    assert.strictEqual(D.stateOf(s, 'cao', 'sima'), 'war');
    jump(s, 249, 1); EV.run(s);
    assert(s.events_done.gaopingling === undefined, '沒有政變');
    assert.strictEqual(s.cities['洛陽'].owner, 'cao');
  });
});

test('弱勢開局（#21）：周瑜在袁術帳下也會來投孫策、魯肅隨後；挖角依城數定價且失敗累積好感；搜索給線索；弱勢時名將慕名來投', () => {
  const EV = globalThis.TK.Events, T = globalThis.TK.TUNING, R = T.recruit;
  withScenario('194', () => {
    const s = E.newGame('sun', 194);
    Object.assign(s.generals['周瑜'], { status: 'active', faction: 'yuanshu', city: '壽春' });
    jump(s, 195, 1); EV.run(s);
    assert.strictEqual(s.generals['周瑜'].faction, 'sun', '周瑜離開袁術投孫策');
    Object.assign(s.generals['魯肅'], { status: 'active', faction: 'yuanshu', city: '壽春' });
    jump(s, 196, 6); EV.run(s);
    assert.strictEqual(s.generals['魯肅'].faction, 'sun', '魯肅隨周瑜來投');
    // 挖角費用：孫策一城便宜，大勢力貴
    assert(E.poachCost(s, 'sun') < R.poachCost, '弱小勢力挖角較便宜');
    assert(E.poachCost(s, 'yuans') >= R.poachCost * R.poachScaleMin);
    // 好感累積
    const envoy = s.generals['周瑜'], t = Object.values(s.generals).find((g) => g.faction === 'liubiao' && !g.ruler && g.status === 'active');
    t.loyalty = 90;
    const p0 = E.poachChance(s, envoy, t);
    t.goodwill = { sun: 3 };
    assert(E.poachChance(s, envoy, t) > p0, '失敗累積好感，成功率提高');
    // 搜索線索：兩城內的在野名將
    const free = Object.values(s.generals).find((g) => g.status === 'free');
    const near = E.neighbors(s, free.city)[0];
    assert(E.freeHint(s, near).includes(free.name) || E.freeHint(s, near).length > 0, '搜索時打聽到附近在野名將');
    // 弱勢翻盤：只剩一城時名將慕名來投
    const save = T.underdog.chance; T.underdog.chance = 1;
    for (const c of E.citiesOf(s, 'sun').slice(1)) c.owner = 'liubiao';
    const before = Object.values(s.generals).filter((g) => g.faction === 'sun' && g.status === 'active').length;
    const ev = E.underdogTick(s);
    T.underdog.chance = save;
    assert(ev.length === 1 && Object.values(s.generals).filter((g) => g.faction === 'sun' && g.status === 'active').length === before + 1, '慕名來投');
    assert.strictEqual(E.underdogTick(s).length, 0, '冷卻中不會連續來投');
  });
});

test('勸降（#21）：對方城越多越難；一年內勸降成功越多次越難；算出來是負的就不能勸降', () => {
  const D = globalThis.TK.Diplomacy;
  const s = E.newGame('cao', 21);
  const envoy = s.generals['曹操'];
  // 讓曹操實力遠超對方
  for (const c of E.citiesOf(s, 'cao')) c.troops = 300000;
  const small = Object.keys(s.factions).find((f) => f !== 'cao' && E.citiesOf(s, f).length === 1);
  const big = Object.keys(s.factions).filter((f) => f !== 'cao').sort((a, b) => E.citiesOf(s, b).length - E.citiesOf(s, a).length)[0];
  for (const c of E.citiesOf(s, big)) c.troops = 1000;
  for (const c of E.citiesOf(s, small)) c.troops = 1000;
  const ps = D.chance(s, 'cao', small, 'surrender', envoy), pb = D.chance(s, 'cao', big, 'surrender', envoy);
  assert(ps > 0 && pb < ps, `城多的勢力應較難勸降：小 ${ps} 大 ${pb}`);
  s.surrenders = { cao: [s.year * 12 + s.month, s.year * 12 + s.month] };
  const after = D.chance(s, 'cao', small, 'surrender', envoy);
  assert(after < ps, '近期連續勸降後，諸侯警惕');
  s.surrenders = { cao: Array(10).fill(s.year * 12 + s.month) };
  assert.strictEqual(D.chance(s, 'cao', small, 'surrender', envoy), 0, '算出來是負的就不能勸降（沒有保底）');
});

test('潼關之戰：割鬚棄袍 → 許褚鬥馬超 → 離間韓遂（同盟破裂）→ 渭南大捷', () => {
  const D = globalThis.TK.Diplomacy, EV = globalThis.TK.Events;
  withScenario('211', () => {
    const s = E.newGame('cao', 93);
    assert.strictEqual(D.stateOf(s, 'ma', 'hansui'), 'alliance');
    jump(s, 211, 8); EV.run(s);
    jump(s, 211, 9);
    const ids = EV.run(s).map((e) => e.id);
    assert(ids.includes('luoyi') && ids.includes('lijian'), ids.join(','));
    assert.strictEqual(D.stateOf(s, 'ma', 'hansui'), 'war');
    jump(s, 211, 10); EV.run(s);
    assert.strictEqual(s.generals['成宜'].status, 'dead');
  });
});

test('虎牢關、陽平關、桂陽（#47）：31 城全部相連；關口擋路；各劇本歸屬正確；平定荊南一併取得；舊存檔不出錯', () => {
  const T = globalThis.TK, all = T.SCENARIOS;
  const linked = (s, a, b) => s.roads.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  for (const s of all) {
    assert.strictEqual(s.cities.length, 31, s.id);
    const seen = new Set(['洛陽']), todo = ['洛陽'];
    while (todo.length) { const at = todo.pop(); for (const [x, y] of s.roads) for (const n of x === at ? [y] : y === at ? [x] : []) if (!seen.has(n)) { seen.add(n); todo.push(n); } }
    assert.strictEqual(seen.size, 31, '有城沒有路可到');
    assert(linked(s, '洛陽', '虎牢關') && linked(s, '虎牢關', '陳留') && !linked(s, '洛陽', '陳留'));
    assert(linked(s, '漢中', '陽平關') && linked(s, '陽平關', '成都') && linked(s, '陽平關', '天水') && !linked(s, '漢中', '成都') && !linked(s, '漢中', '天水'));
  }
  const own = (id, city) => all.find((s) => String(s.id) === id).cities.find((c) => c.id === city).owner;
  assert.deepStrictEqual(['190', '200', '218', '219'].map((id) => own(id, '虎牢關')), ['dong', 'cao', 'cao', 'cao']);
  assert.deepStrictEqual(['190', '200', '218', '219'].map((id) => own(id, '陽平關')), [null, 'zhanglu', 'liu', 'liu']);
  assert.deepStrictEqual(['190', '200', '208', '211', '219'].map((id) => own(id, '桂陽')), [null, 'liubiao', null, 'liu', 'sun']);
  // 平定荊南：長沙、桂陽一起歸劉備
  const keep = T.SCENARIO;
  try {
    T.SCENARIO = T.scenarioById('208');
    const s = E.newGame('liu', 5);
    s.year = 209; s.month = 1;
    T.Events.run(s);
    assert(s.cities['長沙'].owner === 'liu' && s.cities['桂陽'].owner === 'liu', '平定荊南應取得長沙與桂陽');
    invariants(s);
  } finally { T.SCENARIO = keep; }
  // 舊存檔沒有新城：事件照常檢查，不丟錯誤
  const old = E.newGame('cao', 5);
  for (const n of ['虎牢關', '陽平關', '桂陽']) { for (const g of Object.values(old.generals)) if (g.city === n) g.city = '洛陽'; delete old.cities[n]; }
  old.roads = old.roads.filter((r) => r.every((n) => old.cities[n])).concat([['洛陽', '陳留'], ['漢中', '成都'], ['天水', '漢中']]);
  for (let i = 0; i < 12; i++) E.endTurn(old);
  invariants(old);
});

test('漢中之戰：定軍山斬夏侯淵 → 空營計 → 雞肋（楊修死、曹操退出漢中）→ 漢中王', () => {
  const EV = globalThis.TK.Events;
  withScenario('218', () => {
    const s = E.newGame('liu', 94);
    jump(s, 219, 1); EV.run(s);
    assert.strictEqual(s.generals['夏侯淵'].status, 'dead');
    jump(s, 219, 3); assert(EV.run(s).some((e) => e.id === 'kongying'));
    jump(s, 219, 5); EV.run(s);
    assert.strictEqual(s.generals['楊修'].status, 'dead');
    assert.strictEqual(s.cities['漢中'].owner, 'liu');
    assert(Object.values(s.generals).every((g) => g.status !== 'active' || s.cities[g.city].owner === g.faction), '撤出的曹將回到曹操的城');
    jump(s, 219, 6); assert(EV.run(s).some((e) => e.id === 'hanzhongwang'));
  });
});

test('列傳：每一篇都對應到劇本中的武將，且欄位完整', () => {
  const names = new Set();
  for (const sc of TK.SCENARIOS) for (const f of sc.factions) {
    assert(TK.BIOS[f.ruler], `${sc.title} 的君主 ${f.ruler} 缺少列傳`);
  }
  for (const sc of TK.SCENARIOS) for (const g of sc.generals || []) names.add(g.name);
  for (const [n, b] of Object.entries(TK.BIOS)) {
    assert(names.has(n), `列傳 ${n} 不在任何劇本`);
    assert(b.bio && b.bio.length > 20 && b.life !== undefined && b.home, `列傳 ${n} 欄位不完整`);
  }
});

test('寶物劇情：名馬突圍到最近的我方城；寶物傳聞每件只傳一次；獻寶提高同盟成功率，成功才送出', () => {
  const T = TK.Treasures, D = TK.Diplomacy;
  // 傳聞
  const s = E.newGame('cao', 3);
  const lost = Object.values(s.lostItems).flat();
  assert(lost.length > 0, '開局應有無主寶物');
  const r0 = TK.TUNING.treasure.rumorChance; TK.TUNING.treasure.rumorChance = 1;
  const seen = [];
  for (let i = 0; i < lost.length + 3; i++) { const r = T.rumor(s); if (r) { assert(s.lostItems[r.city].includes(r.name)); seen.push(r.name); } }
  TK.TUNING.treasure.rumorChance = r0;
  assert(seen.length === lost.length && new Set(seen).size === seen.length, `每件只傳一次：${seen}`);
  // 獻寶
  const other = Object.values(s.factions).find((f) => f.alive && f.id !== 'cao' && D.stateOf(s, 'cao', f.id) !== 'war' && D.stateOf(s, 'cao', f.id) !== 'alliance');
  const envoy = E.officers(s, s.generals[s.factions.cao.ruler].city)[0];
  const item = (s.generals[s.factions.cao.ruler].items || [])[0];
  assert(item, '曹操應持有寶物');
  const p0 = D.chance(s, 'cao', other.id, 'alliance', envoy), p1 = D.chance(s, 'cao', other.id, 'alliance', envoy, item);
  assert(p1 > p0, `獻寶應提高成功率 ${p0} → ${p1}`);
  assert(D.chance(s, 'cao', other.id, 'alliance', envoy, '方天畫戟') === p0, '不在我方的寶物不加成');
  s.cities[envoy.city].gold = 99999;
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    envoy.acted = false;
    const holder = T.holderOf(s, item);
    const r = E.exec(s, 'cao', { type: 'diplo', action: 'alliance', target: other.id, general: envoy.id, item });
    if (r.success) { ok = true; assert(T.holderOf(s, item).name === other.ruler, '成功後寶物歸對方君主'); }
    else assert(T.holderOf(s, item) === holder, '失敗原物帶回');
    if (!ok) D.setState ? D.setState(s, 'cao', other.id, 'neutral') : 0;
  }
  assert(ok, '多試幾次應能結盟');
  // 名馬突圍：被圍的城四周沒有我方城，騎赤兔的武將奔往最近的我方城
  const s2 = E.newGame('cao', 5);
  const lb = s2.generals['呂布'];
  assert(lb && T.horseOf(lb) === '赤兔馬', '呂布騎赤兔');
  const fid = lb.faction, home = s2.cities[lb.city];
  const mine = E.citiesOf(s2, fid).filter((c) => c.id !== home.id);
  for (const n of E.neighbors(s2, home.id)) if (s2.cities[n].owner === fid) s2.cities[n].owner = 'cao';
  const far = E.citiesOf(s2, fid).filter((c) => c.id !== home.id);
  if (!far.length) { const any = Object.values(s2.cities).find((c) => c.owner === 'cao' && !E.neighbors(s2, home.id).includes(c.id) && c.id !== home.id); any.owner = fid; }
  lb.ruler = false;
  const atkCity = E.neighbors(s2, home.id).find((n) => s2.cities[n].owner === 'cao');
  const res = E.battle(s2, { faction: 'cao', from: atkCity, generals: [], troops: 999999, train: 100, units: E.scaleMix({ spear: 1, cav: 0, xbow: 0 }, 999999) }, home.id);
  assert(s2.cities[home.id].owner === 'cao', '大軍應攻下城');
  assert(lb.status === 'active' && s2.cities[lb.city].owner === fid && !E.neighbors(s2, home.id).includes(lb.city), `呂布應突圍到遠方的我方城：${lb.status} ${lb.city}`);
  assert(res.lines.some((l) => l.includes('赤兔馬')), '記錄提到赤兔馬');
  void mine;
});

test('SPEC.md 的數值表與 tuning.js 一致，且每個數值都有說明', () => {
  const r = require('../tools/spec_tables.js').run(true);
  assert(!r.missing.length, `沒有說明的數值：${r.missing.join('、')}`);
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node sangoku/tools/spec_tables.js');
});

test('交易：商業夠高才能交易；買糧花金、賣糧得金；秋收後糧價較便宜、政務高價格較好', () => {
  TK.SCENARIO = TK.scenarioById('190');
  const s = E.newGame('cao', 600, 'free');
  const c = s.cities['陳留'];
  c.commerce = 100;
  assert(!E.exec(s, 'cao', { type: 'trade', city: '陳留', general: '荀彧', mode: 'buy', amount: 1000 }).ok, '商業不足不能交易');
  c.commerce = 500; c.gold = 2000;
  const f0 = c.food, g0 = c.gold;
  const r = E.exec(s, 'cao', { type: 'trade', city: '陳留', general: '荀彧', mode: 'buy', amount: 1000 });
  assert(r.ok, r.msg);
  assert.strictEqual(c.food, f0 + 1000);
  assert(c.gold < g0);
  assert(s.generals['荀彧'].acted);
  const g1 = c.gold;
  assert(E.exec(s, 'cao', { type: 'trade', city: '陳留', general: '典韋', mode: 'sell', amount: 1000 }).ok);
  assert(c.gold > g1 && c.gold < g0, '賣價比買價低，不能套利');
  s.month = 8; const autumn = E.tradeQuote(s, c, s.generals['荀彧']).buy;
  s.month = 4; const spring = E.tradeQuote(s, c, s.generals['荀彧']).buy;
  assert(autumn < spring, `秋 ${autumn}／春 ${spring}`);
  assert(E.tradeQuote(s, c, s.generals['荀彧']).buy < E.tradeQuote(s, c, s.generals['典韋']).buy, '政務高價格較好');
});

test('送禮：花金糧提高友好度，對方收到禮物；交戰中不能送；友好度高時同盟成功率較高', () => {
  const D = globalThis.TK.Diplomacy;
  TK.SCENARIO = TK.scenarioById('190');
  const s = E.newGame('cao', 601, 'free');
  const c = s.cities['陳留'];
  c.gold = 3000;
  const p0 = D.chance(s, 'cao', 'liu', 'alliance', s.generals['荀彧']);
  const liuCity = s.cities[s.generals['劉備'].city];
  const lg = liuCity.gold;
  const r = E.exec(s, 'cao', { type: 'diplo', action: 'gift', target: 'liu', general: '荀彧', gold: 1000, food: 0 });
  assert(r.ok && r.gain > 0, r.msg);
  assert.strictEqual(c.gold, 2000);
  assert.strictEqual(liuCity.gold, lg + 1000);
  assert(D.rel(s, 'cao', 'liu').rel > 0);
  assert(D.chance(s, 'cao', 'liu', 'alliance', s.generals['曹操']) >= p0, '友好度提高後同盟較容易');
  D.setState(s, 'cao', 'dong', 'war');
  assert(!E.exec(s, 'cao', { type: 'diplo', action: 'gift', target: 'dong', general: '曹仁', gold: 100, food: 0 }).ok, '交戰中不能送禮');
});

// ---------- 寶物（#31） ----------
test('寶物：190 呂布持有方天畫戟與赤兔馬，關羽有青龍偃月刀；傳國玉璽在洛陽無人持有；每件寶物都有加成數值', () => {
  const TR = globalThis.TK.Treasures;
  const s = E.newGame('cao', 1);
  assert.deepStrictEqual(s.generals['呂布'].items.slice().sort(), ['方天畫戟', '赤兔馬'].sort());
  assert(s.generals['關羽'].items.includes('青龍偃月刀'));
  assert.strictEqual(TR.holderOf(s, '傳國玉璽'), null);
  assert.strictEqual(TR.placeOf(s, '傳國玉璽'), '洛陽');
  for (const t of TR.LIST) assert(Object.keys(globalThis.TK.TUNING.treasures[t.name] || {}).length, `${t.name} 沒有加成`);
  for (const n of Object.keys(globalThis.TK.TUNING.treasures)) assert(TR.BY[n], `tuning.js 的 ${n} 不在寶物清單`);
});

test('寶物：每個劇本每件寶物最多只在一處；184 年赤兔馬在董卓手上，董卓進京事件後歸呂布', () => {
  const T = globalThis.TK, TR = T.Treasures;
  for (const sc of T.SCENARIOS) {
    const s = withScenario(sc.id, () => E.newGame(sc.factions[0].id, 1));
    for (const t of TR.LIST) {
      const n = Object.values(s.generals).filter((g) => (g.items || []).includes(t.name)).length + (TR.placeOf(s, t.name) ? 1 : 0);
      assert(n <= 1, `${sc.id} ${t.name} 出現 ${n} 次`);
    }
  }
  const s = withScenario('184', () => E.newGame('han', 1));
  assert.strictEqual(TR.holderOf(s, '赤兔馬').name, '董卓');
  const ev = T.scenarioById('184').events.find((e) => e.id === 'dong_enters');
  for (const e of ev.effects) T.Events.apply(s, e);
  assert.strictEqual(TR.holderOf(s, '赤兔馬').name, '呂布');
});

test('寶物：兵器與名馬加到單挑武力（與特技合計），名馬讓城破時必定突圍', () => {
  const s = E.newGame('cao', 1);
  const lu = s.generals['呂布'], k = E.skillOf(lu), T = globalThis.TK.TUNING;
  assert.strictEqual(k.duel, T.skills[lu.skill].duel + T.treasures.方天畫戟.duel + T.treasures.赤兔馬.duel);
  assert.strictEqual(k.escape, 1);
  assert(Math.abs(k.atk - T.skills[lu.skill].atk * T.treasures.方天畫戟.atk) < 1e-9);
  // 特技表本身不被改動
  assert.strictEqual(T.skills[lu.skill].duel, 10);
  // 沒有特技也沒有寶物的武將
  const plain = Object.values(s.generals).find((g) => !g.skill && !(g.items || []).length);
  assert.strictEqual(E.skillOf(plain), null);
});

test('寶物：被俘時歸對方君主；君主可以把寶物賞給部下（忠誠上升）；君主去世傳給繼承人', () => {
  const TR = globalThis.TK.Treasures, T = globalThis.TK.TUNING;
  const s = E.newGame('cao', 1);
  const lu = s.generals['呂布'], lines = [];
  Object.assign(lu, { status: 'prisoner', faction: null, formerFaction: 'dong' });
  TR.seize(s, lu, 'cao', lu.city, lines);
  assert(!lu.items.length);
  assert(s.generals['曹操'].items.includes('赤兔馬') && s.generals['曹操'].items.includes('方天畫戟'));
  assert(lines.some((l) => l.includes('赤兔馬')));
  // 賞賜寶物（不同城也可以）
  const xu = s.generals['夏侯惇'];
  xu.loyalty = 60;
  const r = E.exec(s, 'cao', { type: 'reward', city: s.generals['曹操'].city, target: xu.id, item: '赤兔馬' });
  assert(r.ok, r.msg);
  assert(xu.items.includes('赤兔馬') && !s.generals['曹操'].items.includes('赤兔馬'));
  assert.strictEqual(xu.loyalty, 60 + T.treasure.rewardLoyalty);
  assert(!E.exec(s, 'cao', { type: 'reward', city: s.generals['曹操'].city, target: xu.id, item: '赤兔馬' }).ok, '君主已經沒有赤兔馬');
  // 君主去世：寶物傳給繼承人
  const sun = s.generals['孫堅'];
  assert(sun.items.includes('古錠刀'));
  E.rulerDies(s, 'sun');
  const heir = s.generals[s.factions.sun.ruler];
  assert(heir.items.includes('古錠刀'), '繼承人沒拿到古錠刀');
});

test('寶物：無主寶物可以在該城搜索找到；去世的人物寶物留在城中', () => {
  const TR = globalThis.TK.Treasures;
  const s = E.newGame('dong', 3);
  const g = E.officers(s, '洛陽').sort((a, b) => b.int - a.int)[0];
  let msg = '';
  for (let i = 0; i < 60 && !TR.holderOf(s, '傳國玉璽'); i++) { g.acted = false; msg = E.exec(s, 'dong', { type: 'search', city: '洛陽', general: g.id }).msg; }
  assert.strictEqual(TR.holderOf(s, '傳國玉璽'), g, '搜索 60 次都沒找到傳國玉璽');
  assert(msg.includes('傳國玉璽'));
  // 事件中去世（非君主）：寶物留在城中
  const zf = s.generals['張飛'], city = zf.city;
  globalThis.TK.Events.apply(s, { do: 'die', general: '張飛' });
  assert.strictEqual(TR.placeOf(s, '丈八蛇矛'), city);
  // 舊存檔：沒有寶物欄位時補上
  const old = E.newGame('cao', 4);
  for (const x of Object.values(old.generals)) delete x.items;
  delete old.itemsSet; delete old.lostItems;
  E.endTurn(old);
  assert(old.generals['呂布'].items.includes('方天畫戟'));
});

test('城市風貌（#75）：每座城都有四字特色與說明，也都找得到背景圖；共用圖種類和戰場地形一致', () => {
  const fs = require('fs');
  require('../js/citytraits.js');
  require('../js/cityview.js');
  require('../scenes/manifest.js');
  const names = new Set(TK.SCENARIOS.flatMap((sc) => sc.cities.map((c) => c.name)));
  assert(names.size >= 31, '城市數不對');
  for (const name of names) {
    const t = TK.CityView.trait(name);
    assert(t && t[0].length === 4 && t[1].length >= 10, `${name} 沒有特色文字`);
    const a = TK.CityView.art({ id: name, name });
    assert(a.url && fs.existsSync(path.join(__dirname, '..', a.url)), `${name} 沒有背景圖`);
    assert(t[2] === E.terrainOf(name), `${name} 的圖是 ${t[2]}，戰場地形卻是 ${E.terrainOf(name)}`);
  }
});

// ---------- 走動戰場（#76） ----------
function fieldCase(to, gens, troops, seed) {
  TK.SCENARIO = TK.SCENARIOS[0];
  const s = E.newGame(TK.SCENARIO.factions.find((f) => /曹操/.test(f.ruler || f.name)).id, seed || 5, 'free'), from = E.neighbors(s, to).map((id) => s.cities[id]).find((c) => c.owner !== s.cities[to].owner) || s.cities[E.neighbors(s, to)[0]];
  const ctx = E.battleStart(s, { faction: s.player, generals: gens.map((n) => s.generals[n]), troops, units: { spear: Math.round(troops * 0.4), cav: Math.round(troops * 0.3), xbow: troops - Math.round(troops * 0.4) - Math.round(troops * 0.3) }, train: 70, from: from.id }, to, { interactive: true });
  return { s, ctx, F: TK.Field.create(s, ctx) };
}
test('走動戰場：每座城的地圖固定、從起點走得到城門，關隘兩側是山崖', () => {
  const Fd = TK.Field;
  for (const name of Object.keys(E.newGame(TK.SCENARIOS[0].factions[0].id, 1, 'free').cities)) {
    const pass = TK.PASSES.includes(name), a = Fd.makeMap(name, E.terrainOf(name), pass, 300), b = Fd.makeMap(name, E.terrainOf(name), pass, 300);
    assert.deepStrictEqual(a.map((c) => c.t), b.map((c) => c.t));
    const seen = new Set([3 * Fd.W]), q = [3 * Fd.W];
    while (q.length) { const k = q.pop(), x = k % Fd.W, y = (k - x) / Fd.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = ny * Fd.W + nx; if (nx >= 0 && ny >= 0 && nx < Fd.WALL_X && ny < Fd.H && !seen.has(n) && a[n].t !== 'cliff') { seen.add(n); q.push(n); } } }
    assert(seen.has(3 * Fd.W + Fd.WALL_X - 1), `${name}走不到城門`);
    if (pass) assert(a.filter((c) => c.t === 'cliff').length >= 12, `${name}應該兩側是山崖`);
    if (E.terrainOf(name) === 'river') assert(a.some((c) => c.t === 'water') && a.some((c) => c.t === 'bridge'), `${name}應該有河與橋`);
  }
});
test('走動戰場：編隊的兵數加起來等於開戰兵數，武將各帶一隊，位置不重疊', () => {
  for (const troops of [1200, 5000, 15600]) {
    const { ctx, F } = fieldCase('宛', ['曹操', '許褚', '典韋'], troops);
    assert.strictEqual(TK.Field.sum(F, 'a'), ctx.A.troops);
    assert.strictEqual(TK.Field.sum(F, 'd'), ctx.D.troops);
    assert.strictEqual(new Set(F.squads.map((q) => `${q.x},${q.y}`)).size, F.squads.length);
    if (troops >= 5000) assert.strictEqual(F.squads.filter((q) => q.side === 'a' && q.gen).length, 3);
  }
});
test('走動戰場：出征人數不限（#79）——每人一隊、最多八隊，多的隨軍；關隘也站得下；帶隊的單挑落敗由隨軍武將接替', () => {
  const max = TK.TUNING.field.squadsMax, Fd = TK.Field;
  for (const to of ['宛', '汝南', '襄陽']) for (let n = 1; n <= 14; n++) for (const pass of [false, true]) {
    const { s, ctx } = fieldCase(to, ['曹操'], 15600), R = E.officers(s, ctx.city.id);
    const pool = Object.values(s.generals).filter((g) => !R.includes(g)).slice(0, n);
    ctx.atk.generals = pool; ctx.defGens = R.concat(Object.values(s.generals).filter((g) => !R.includes(g) && !pool.includes(g))).slice(0, n);
    if (pass) TK.PASSES.push(ctx.city.id);
    const F = Fd.create(s, ctx);
    if (pass) TK.PASSES.pop();
    for (const side of ['a', 'd']) {
      const q = F.squads.filter((z) => z.side === side), led = q.filter((z) => z.gen).length;
      assert(q.length <= max && led === Math.min(n, max), `${to} ${side} ${n} 人：${q.length} 隊、${led} 隊有武將`);
      assert.strictEqual(F.reserve[side].length, n - led);
    }
    assert(F.squads.every((z) => Number.isInteger(z.x) && Number.isInteger(z.y) && Fd.cell(F, z.x, z.y).t !== 'cliff'), `${to} ${n} 人：有部隊沒地方站`);
    assert.strictEqual(new Set(F.squads.map((z) => `${z.x},${z.y}`)).size, F.squads.length, `${to} ${n} 人：位置重疊`);
    assert.strictEqual(Fd.sum(F, 'a'), ctx.A.troops); assert.strictEqual(Fd.sum(F, 'd'), ctx.D.troops);
  }
  const { s, ctx } = fieldCase('宛', ['曹操'], 15600);
  ctx.atk.generals = Object.values(s.generals).slice(0, max + 1);
  const F = Fd.create(s, ctx), next = F.reserve.a[0], lose = F.squads.find((z) => z.side === 'a' && z.gen), win = F.squads.find((z) => z.side === 'd');
  Fd.duelEnd(F, win, lose);
  assert(lose.gen === next.name && lose.gid === next.id && !F.reserve.a.length, '隨軍武將沒有接替');
});
test('出征：帶幾個武將就有幾個參戰，守城時城中武將全部參與（#79）', () => {
  TK.SCENARIO = TK.SCENARIOS[0];
  const s = E.newGame(TK.SCENARIO.factions.find((f) => /曹操/.test(f.ruler || f.name)).id, 5, 'free');
  const from = E.citiesOf(s, s.player).map((c) => [c, E.neighbors(s, c.id).map((id) => s.cities[id]).find((t) => t.owner !== s.player)]).find((x) => x[1]), ids = [];
  for (const g of Object.values(s.generals).filter((z) => z.faction === s.player && z.status === 'active').slice(0, 7)) { g.city = from[0].id; g.acted = false; ids.push(g.id); }
  assert(ids.length > 3); from[0].troops = Math.max(from[0].troops, 20000);
  E.normalize && E.normalize(s);
  const r = E.exec(s, s.player, { type: 'attack', city: from[0].id, general: ids[0], generals: ids, target: from[1].id, troops: 5000 });
  assert.strictEqual(r.battle.atk.generals.length, ids.length, '有武將沒跟上');
});
test('走動戰場：城牆擋路，打破城門後才走得進去；佔領本陣就獲勝', () => {
  const { s, ctx, F } = fieldCase('宛', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field;
  F.squads = F.squads.filter((q) => q.side === 'a').concat(Object.assign(F.squads.find((q) => q.side === 'd'), { x: 8, y: 0 }));
  const q = F.squads.find((z) => z.type === 'spear' && z.side === 'a');
  q.x = 5; q.y = 3;
  assert(![...Fd.reach(F, q).values()].some((n) => n.x >= Fd.WALL_X), '城門沒破就走進去了');
  Fd.cell(F, 6, 3).hp = 1;
  const gate = Fd.targets(F, q, 5, 3).find((t) => t.kind === 'wall' && t.y === 3);
  assert(Fd.attack(s, F, ctx, q, gate).broken);
  assert.strictEqual(Fd.cell(F, 6, 3).t, 'rubble');
  q.x = 7; q.y = 3; q.moved = 0;
  assert(Fd.move(F, q, 8, 3));
  assert.strictEqual(F.result, 'win');
});
test('走動戰場：兵種相剋、弩兵遠射不被反擊、騎兵衝鋒與撞槍陣、樹林伏擊', () => {
  const { ctx, F } = fieldCase('宛', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field;
  const mk = (type, side, x, y) => ({ side, type, role: Fd.roleOf(type), troops: 3000, max: 3000, lead: 70, war: 70, int: 60, apt: 1, x, y });
  for (const c of F.cells) if (c.t === 'wood' || c.t === 'hill') c.t = 'plain';
  F.turn = 5;
  const est = (a, d, far, moved) => { const q = mk(a, 'a', 1, 3), o = mk(d, 'd', far ? 3 : 2, 3); F.squads = [q, o]; return Fd.estimate(F, ctx, q, o, q, moved || 0); };
  assert(est('spear', 'cav').dealt > est('spear', 'spear').dealt && est('spear', 'spear').dealt > est('spear', 'xbow').dealt);
  assert.strictEqual(est('xbow', 'spear', true).back, 0);
  assert(est('xbow', 'spear').back > 0);
  assert.strictEqual(est('cav', 'xbow', false, 3).charge, true);
  const skC = ctx.skA.charge; ctx.skA.charge = 0;
  assert(est('cav', 'spear', false, 3).back > est('cav', 'spear', false, 0).back, '騎兵撞槍陣應該損失更重');
  ctx.skA.charge = skC;
  const q = mk('spear', 'a', 1, 3), o = mk('spear', 'd', 2, 3);
  F.squads = [q, o]; Fd.cell(F, 1, 3).t = 'wood'; q.rested = true;
  const e = Fd.estimate(F, ctx, q, o, q, 0);
  assert(e.ambush && e.back === 0);
});
test('走動戰場：其他款的兵種——飛機飛得過城牆但不能佔領本陣，軍艦只在海上，騎射能跑又能射', () => {
  const { ctx, F } = fieldCase('宛', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field;
  const mk = (role, side, x, y) => ({ side, type: 'cav', role, afloat: role === 'navy', troops: 3000, max: 3000, lead: 70, war: 70, int: 60, apt: 1, x, y });
  for (const c of F.cells) if (c.t === 'wood' || c.t === 'hill' || c.t === 'cliff' || c.t === 'water' || c.t === 'bridge') c.t = 'plain';
  const go = (q) => { F.squads = [q]; return [...Fd.reach(F, q).values()].filter((n) => !n.pass); };
  const air = go(mk('air', 'a', 4, 3));
  assert(air.some((n) => n.x > Fd.WALL_X), '飛機應該飛得過城牆');
  assert(!air.some((n) => n.x === Fd.HQ.x && n.y === Fd.HQ.y), '飛機不能佔領本陣');
  assert(!go(mk('foot', 'a', 4, 3)).some((n) => n.x > Fd.WALL_X), '步兵不能穿過城牆');
  for (let x = 0; x < Fd.W; x++) Fd.cell(F, x, 0).t = 'sea';
  const sea = go(mk('navy', 'a', 0, 0));
  assert(sea.length > 1 && sea.every((n) => Fd.cell(F, n.x, n.y).t === 'sea'), '軍艦只能走海上');
  assert(!go(mk('foot', 'a', 1, 1)).some((n) => Fd.cell(F, n.x, n.y).t === 'sea'), '步兵不能走進海裡');
  const q = mk('rider', 'a', 1, 3), o = mk('foot', 'd', 3, 3); F.squads = [q, o]; F.turn = 5;
  assert(Fd.rangeOf(F, q, 1, 3) === 2 && Fd.estimate(F, ctx, q, o, q, 0).back === 0, '騎射隔一格射不會被反擊');
});
test('走動戰場：火攻要敵軍在樹林裡、水攻要在河邊，每位武將一次；單挑敗將退場', () => {
  const { s, ctx, F } = fieldCase('襄陽', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field;
  const q = F.squads.find((z) => z.side === 'a' && z.gen), o = F.squads.find((z) => z.side === 'd' && z.gen);
  F.squads = [q, o]; for (const c of F.cells) if (!c.hp) c.t = 'plain';
  q.x = 1; q.y = 3; o.x = 2; o.y = 3; ctx.D0 = F.D0 = 1; F.A0 = 1;
  const ground = () => Fd.schemes(s, F, ctx, q, 1, 3).filter((p) => ['fire', 'flood'].includes(p.type)); // 靠地形的計略
  assert.strictEqual(ground().length, 0);
  Fd.cell(F, 2, 3).t = 'wood';
  const fire = ground();
  assert(fire.length === 1 && fire[0].type === 'fire');
  const was = o.troops, r = Fd.scheme(s, F, ctx, q, { ...fire[0], hit: 1 });
  assert(r.ok && o.troops < was && Fd.cell(F, 2, 3).t === 'plain');
  assert.strictEqual(Fd.schemes(s, F, ctx, q, 1, 3).length, 0, '同一位武將一場只能用一次計');
  q.schemed = false; Fd.cell(F, 1, 2).t = 'water'; Fd.cell(F, 2, 2).t = 'water';
  assert(Fd.schemes(s, F, ctx, q, 1, 3).some((p) => p.type === 'flood'));
  const st = Fd.duelState(q, o);
  assert(st === 'ok' || st === 'refuse');
  assert.strictEqual(Fd.duelState({ ...q, war: 100 }, { ...o, war: 40 }), 'refuse');
  const n = o.troops; Fd.duelEnd(F, q, o);
  assert(o.gen === null && o.troops < n && Fd.duelState(q, o) === null);
});
test('走動戰場：擾亂讓敵隊停一回合且不反擊，鼓舞加強附近我軍，指令列會說明不能用的原因（#81）', () => {
  const { s, ctx, F } = fieldCase('襄陽', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field, f = TK.TUNING.field;
  const [q, r] = F.squads.filter((z) => z.side === 'a' && z.gen), o = F.squads.find((z) => z.side === 'd' && z.gen);
  F.squads = [q, r, o]; for (const c of F.cells) if (!c.hp) c.t = 'plain';
  Object.assign(q, { x: 0, y: 3 }); Object.assign(r, { x: 1, y: 2 }); Object.assign(o, { x: 2, y: 3, role: 'foot' }); F.D0 = F.A0 = 1; F.turn = 5;
  let od = Fd.orders(s, F, ctx, q);
  const c = od.schemes.find((p) => p.type === 'confuse' && p.squad === o), ch = od.schemes.find((p) => p.type === 'cheer');
  assert(c && ch && od.duels.some((d) => d.squad === o), '走得到的對象都要列出來');
  const plain = Fd.estimate(F, ctx, r, o, { x: 1, y: 3 }, 1);
  Fd.scheme(s, F, ctx, q, ch);
  assert(r.cheer && !q.cheer && Fd.estimate(F, ctx, r, o, { x: 1, y: 3 }, 1).dealt > plain.dealt * (f.cheer - 0.1), '鼓舞後攻擊要變強');
  q.schemed = q.acted = false;
  Fd.scheme(s, F, ctx, q, { ...c, hit: 1 });
  assert(o.stun && Fd.estimate(F, ctx, r, { ...o }, { x: 1, y: 3 }, 1).back === 0, '混亂的部隊不反擊');
  od = Fd.orders(s, F, ctx, q);
  assert(!od.schemes.length && od.why.scheme.includes('已經用過'));
  Fd.nextPhase(F);
  assert(F.phase === 'd' && o.acted && o.stun && !r.cheer, '混亂的部隊這回合不能行動，鼓舞到回合結束');
  Fd.nextPhase(F);
  assert(!o.stun && !o.acted && !q.acted, '下一回合恢復');
  Object.assign(o, { x: 8, y: 0 });
  od = Fd.orders(s, F, ctx, { ...q, moved: 1 });
  assert(!od.duels.length && od.why.duel.includes('走到敵將旁邊'));
  assert(Fd.orders(s, F, ctx, { ...q, gen: null }).why.duel.includes('副將'));
});
test('走動戰場：殘兵一次打光（#78）、單挑勝算、全軍推進只帶碰不到敵軍的部隊（#82）', () => {
  const { s, ctx, F } = fieldCase('襄陽', ['曹操', '許褚', '典韋'], 15600), Fd = TK.Field;
  const [q, r] = F.squads.filter((z) => z.side === 'a' && z.gen), o = F.squads.find((z) => z.side === 'd' && z.gen);
  F.squads = [q, r, o]; for (const c of F.cells) if (!c.hp) c.t = 'plain'; F.D0 = F.A0 = 1; F.turn = 5;
  Object.assign(q, { x: 1, y: 3, role: 'foot' }); Object.assign(o, { x: 2, y: 3, role: 'foot' }); Object.assign(r, { x: 0, y: 0, role: 'foot' });
  const full = Fd.estimate(F, ctx, q, o, q, 0).raw; o.troops = Math.floor(full * 0.8); // 最低的擲骰 0.85 倍也打得光
  assert.strictEqual(Fd.estimate(F, ctx, q, o, q, 0).kill, 'sure');
  for (let i = 0; i < 20; i++) { const n = o.troops; F.result = null; const hit = Fd.attack(s, F, ctx, q, { kind: 'squad', squad: o, x: 2, y: 3 }); assert(hit.dead && !hit.back, '預估擊潰就不能剩殘兵'); o.troops = n; }
  F.result = null; o.troops = o.max; q.acted = false;
  const seed = s.seed, p = Fd.duelOdds(s, q, o), back = Fd.duelOdds(s, o, q);
  assert(p >= 0 && p <= 1 && Math.abs(p + back - 1) < 1e-9 && s.seed === seed, '勝算不能動到遊戲的亂數');
  Object.assign(o, { x: 5, y: 6 });
  const moved = Fd.advance(s, F, ctx, 'a');
  assert(!moved.some((m) => m.squad === q && Math.abs(q.x - o.x) + Math.abs(q.y - o.y) < 2) && moved.some((m) => m.squad === r) && r.x > 0 && r.acted, '碰不到敵軍的要往前走');
  Object.assign(q, { x: 3, y: 5, acted: false, moved: 0 });
  assert(!Fd.advance(s, F, ctx, 'a').length && !q.acted, '打得到敵軍的留給玩家');
});
test('走動戰場：一路代打到結束，結算後兵力與城防都正常，和自動戰鬥一樣會易主', () => {
  let won = 0;
  for (let i = 1; i <= 12; i++) {
    const { s, ctx, F } = fieldCase(i % 2 ? '宛' : '汝南', ['曹操', '許褚', '典韋'], i % 3 ? 60000 : 4000, i), to = ctx.city.id;
    TK.Field.autoPlay(s, F, ctx); TK.Field.finish(s, F, ctx);
    const r = E.battleEnd(s, ctx), c = s.cities[to];
    assert(['win', 'lose'].includes(r.result) && Number.isInteger(c.troops) && c.troops >= 0 && c.defense >= 0 && r.atkLoss >= 0 && r.defLoss >= 0);
    if (r.result === 'win') { won++; assert.strictEqual(c.owner, s.player); } else assert.notStrictEqual(c.owner, s.player);
  }
  assert(won >= 6, `兵力六萬應該常常打下來，只贏 ${won} 次`);
  const { s, ctx, F } = fieldCase('宛', ['曹操'], 10000);
  TK.Field.retreat(F); TK.Field.finish(s, F, ctx);
  const r = E.battleEnd(s, ctx);
  assert(r.retreated && r.atkLoss === Math.round(10000 * TK.TUNING.battle.retreatLoss));
});

test('事件背景：每個劇本事件（含抉擇後的演出）都有對應的插圖檔', () => {
  const fs = require('fs');
  require('../js/scenes.js');
  require('../scenes/manifest.js');
  const missing = [];
  const check = (id, art) => {
    const f = TK.Scenes.fileFor({ id, art });
    if (!f || !fs.existsSync(path.join(__dirname, '..', f))) missing.push(id);
  };
  for (const sc of TK.SCENARIOS) {
    for (const ev of sc.events || []) {
      check(ev.id, ev.art);
      (ev.choices || []).forEach((c, i) => { if (c.lines) check(`${ev.id}_${i}`, ev.art); });
    }
  }
  for (const ev of TK.Events.EVENTS || []) check(ev.id, ev.art); // 還沒畫的新事件可先借用 art 指定的圖
  assert(!missing.length, '沒有背景圖的事件：' + missing.join('、'));
});

Promise.all(pendingTests).then(() => { if (!process.exitCode) console.log(`\n${passed} tests passed`); });
