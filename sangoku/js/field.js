/* 走動戰場（#76）的規則：格子地圖、移動、攻擊、攻城、電腦的走法。不碰畫面，單元測試與電腦代打可以直接用。
 * 用 battleStart 產生的 ctx 開場，打完把剩餘兵力、城防、勝負寫回 ctx，再交給 battleEnd 結算，
 * 所以城池易主、俘虜、戰報都和原本的戰鬥相同。數值全部在 tuning.js 的 field。 */
(function (TK) {
  'use strict';
  const W = 9, H = 7, WALL_X = 6, MID = 3;
  const HQ = { x: W - 1, y: MID };
  const E = () => TK.Engine, T = () => TK.TUNING.field;
  const TERRAIN = {
    plain: '平地', wood: '樹林', hill: '高地', water: '河水', bridge: '橋', cliff: '山崖',
    wall: '城牆', gate: '城門', rubble: '缺口', city: '城內', hq: '本陣',
  };
  const COST = {
    plain: [1, 1, 1], bridge: [1, 1, 1], city: [1, 1, 1], hq: [1, 1, 1], rubble: [2, 2, 2],
    wood: [2, 3, 2], hill: [2, 3, 2], water: [3, 4, 3],
  };
  const TI = { spear: 0, cav: 1, xbow: 2 };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const surname = (n) => (TK.surname ? TK.surname(n) : String(n).slice(0, 1));
  const cell = (F, x, y) => F.cells[y * W + x];
  const at = (F, x, y) => F.squads.find((q) => q.troops > 0 && q.x === x && q.y === y) || null;
  const alive = (F, side) => F.squads.filter((q) => q.troops > 0 && (!side || q.side === side));
  const sum = (F, side) => alive(F, side).reduce((n, q) => n + q.troops, 0);
  const isWall = (c) => c.t === 'wall' || c.t === 'gate';
  const inCity = (x) => x > WALL_X;

  // ---------- 地圖：同一座城每次都一樣 ----------
  function rngOf(name, salt) {
    let n = 7 + salt * 131;
    for (const ch of name) n = (n * 33 + ch.charCodeAt(0)) >>> 0;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function layout(name, terrain, pass, defense, salt) {
    const r = rngOf(name, salt), cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cells.push({ t: x === WALL_X ? 'wall' : x > WALL_X ? 'city' : 'plain' });
    const set = (x, y, t) => { cells[y * W + x].t = t; };
    const get = (x, y) => cells[y * W + x].t;
    const put = (t, n, x0, x1) => {
      for (let k = 0, guard = 0; k < n && guard < 60; guard++) {
        const x = x0 + Math.floor(r() * (x1 - x0 + 1)), y = Math.floor(r() * H);
        if (get(x, y) === 'plain') { set(x, y, t); k++; }
      }
    };
    if (pass) {
      // 關隘：兩側是山崖，只有中間三排能走
      for (let x = 3; x <= WALL_X + 1; x++) for (const y of [0, 1, H - 2, H - 1]) if (x !== 3 || y === 0 || y === H - 1) set(x, y, 'cliff');
      put('hill', 2, 2, 4); put('wood', 2, 1, 4);
    } else if (terrain === 'river') {
      let x = 3 + Math.floor(r() * 2);
      const turn = 2 + Math.floor(r() * 3), dir = x === 3 ? 1 : -1;
      for (let y = 0; y < H; y++) { if (y === turn) { set(x, y, 'water'); x += dir; } set(x, y, 'water'); }
      const rows = [Math.floor(r() * 2), H - 1 - Math.floor(r() * 2)];
      for (const y of rows) for (let k = 2; k <= 5; k++) if (get(k, y) === 'water') set(k, y, 'bridge');
      put('wood', 4, 1, 5); put('hill', 1, 2, 5);
    } else if (terrain === 'mountain') {
      put('cliff', 3, 2, 4); put('hill', 5, 1, 5); put('wood', 4, 1, 5);
    } else {
      put('wood', 5, 1, 5); put('hill', 2, 2, 5);
    }
    set(HQ.x, HQ.y, 'hq');
    set(WALL_X, MID, 'gate');
    for (let y = 0; y < H; y++) if (get(0, y) === 'cliff') set(0, y, 'plain');
    if (get(WALL_X - 1, MID) !== 'bridge') set(WALL_X - 1, MID, 'plain'); // 城門前留一塊空地
    const f = T();
    for (const c of cells) {
      if (c.t === 'gate') c.hp = c.max = Math.round(f.gateBase + defense * f.gatePer);
      if (c.t === 'wall') c.hp = c.max = Math.round(f.wallBase + defense * f.wallPer);
    }
    return cells;
  }
  function connected(cells) {
    const seen = new Set([MID * W]), q = [[0, MID]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = ny * W + nx;
        if (inside(nx, ny) && nx < WALL_X && !seen.has(k) && cells[k].t !== 'cliff') { seen.add(k); q.push([nx, ny]); }
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < WALL_X; x++) if (cells[y * W + x].t !== 'cliff' && !seen.has(y * W + x)) return false;
    return true;
  }
  function makeMap(name, terrain, pass, defense) {
    for (let salt = 0; salt < 40; salt++) { const c = layout(name, terrain, pass, defense, salt); if (connected(c)) return c; }
    return layout(name, 'plain', false, defense, 0);
  }

  // ---------- 編隊：依兵種比例分隊，武將帶適性最好、人數較多的隊 ----------
  function makeSquads(side, gens, units, total, stats, cmdrName) {
    const f = T(), En = E();
    let n = clamp(gens.length + f.squadsExtra, f.squadsMin, f.squadsMax);
    n = clamp(Math.min(n, Math.floor(total / f.squadTroops)), Math.max(1, Math.min(gens.length, Math.floor(total / 100))), n);
    const mix = En.scaleMix(units, total), kinds = En.UNIT_KEYS.filter((k) => mix[k] > 0).sort((a, b) => mix[b] - mix[a]);
    const count = {};
    kinds.forEach((k) => { count[k] = 0; });
    for (let i = 0; i < n; i++) { // 每次給「平均每隊人數最多」的兵種多一隊
      const k = kinds.slice().sort((a, b) => mix[b] / (count[b] + 1) - mix[a] / (count[a] + 1))[0];
      count[k]++;
    }
    const used = kinds.filter((k) => count[k] > 0);
    const left = kinds.filter((k) => !count[k]).reduce((v, k) => v + mix[k], 0);
    mix[used[0]] += left; // 人數太少、分不到一隊的兵種併入最大的兵種
    const list = [];
    for (const k of used) for (let i = 0; i < count[k]; i++) {
      const t = Math.floor(mix[k] / count[k]) + (i < mix[k] % count[k] ? 1 : 0);
      list.push({ side, type: k, troops: t, max: t });
    }
    const free = list.slice();
    for (const g of gens.slice().sort((a, b) => b.lead + b.war - a.lead - a.war)) {
      if (!free.length) break;
      free.sort((a, b) => En.APT_MULT[En.aptitude(g, b.type)] * Math.sqrt(b.troops) - En.APT_MULT[En.aptitude(g, a.type)] * Math.sqrt(a.troops));
      const q = free.shift();
      Object.assign(q, { gen: g.name, gid: g.id, lead: g.lead, war: g.war, int: g.int, apt: En.APT_MULT[En.aptitude(g, q.type)] });
    }
    const label = { spear: '槍隊', cav: '騎隊', xbow: '弩隊' };
    const cmdr = gens.find((g) => g.name === cmdrName);
    for (const q of free) Object.assign(q, { gen: null, lead: stats.lead * f.deputy, war: stats.war * f.deputy, int: stats.int, apt: cmdr ? 1 + (En.APT_MULT[En.aptitude(cmdr, q.type)] - 1) / 2 : 1 });
    list.forEach((q) => { q.name = q.gen || `${cmdr ? surname(cmdr.name) : '守'}軍${label[q.type]}`; });
    return list;
  }
  function deploy(F) {
    const order = [3, 2, 4, 1, 5, 0, 6];
    const front = (k) => ({ cav: 0, spear: 1, xbow: 2 }[k]);
    const a = F.squads.filter((q) => q.side === 'a').sort((p, q) => front(p.type) - front(q.type));
    const spots = [];
    for (const x of [1, 0]) for (const y of order) if (cell(F, x, y).t !== 'cliff') spots.push([x, y]);
    a.forEach((q, i) => { [q.x, q.y] = spots[i]; });
    // 守軍：弩隊貼著城牆，其他隊守在本陣附近
    const d = F.squads.filter((q) => q.side === 'd').sort((p, q) => front(q.type) - front(p.type));
    const taken = new Set();
    const take = (list) => { const s = list.find(([x, y]) => !taken.has(`${x},${y}`) && !['cliff', 'wall', 'gate'].includes(cell(F, x, y).t)); taken.add(s.join()); return s; };
    const wallSide = order.map((y) => [WALL_X + 1, y]), back = [[HQ.x, 2], [HQ.x, 4], ...order.map((y) => [HQ.x, y])];
    d.forEach((q) => { [q.x, q.y] = take(q.type === 'xbow' ? [...wallSide, ...back] : [[HQ.x, HQ.y], ...wallSide, ...back]); });
  }

  // 用 battleStart 的 ctx 開場
  function create(s, ctx) {
    const name = ctx.city.name || ctx.city.id;
    const F = {
      W, H, WALL_X, HQ, city: name, turn: 1, phase: 'a', result: null, log: [], siegeDone: 0, A0: ctx.A.troops, D0: ctx.D.troops,
      terrain: E().terrainOf(ctx.city.id), cells: makeMap(name, E().terrainOf(ctx.city.id), (TK.PASSES || []).includes(ctx.city.id), ctx.city.defense), squads: [],
    };
    F.squads = [
      ...makeSquads('a', ctx.atk.generals, ctx.aUnits, ctx.A.troops, ctx.A, ctx.aCmd),
      ...makeSquads('d', ctx.defGens, ctx.dUnits, ctx.D.troops, ctx.D, ctx.D.commander ? ctx.D.commander.name : ''),
    ];
    F.squads.forEach((q, i) => { q.id = i; q.moved = 0; q.acted = false; q.rested = false; });
    deploy(F);
    return F;
  }

  // ---------- 移動 ----------
  const stepCost = (c, q) => {
    if (c.t === 'cliff' || c.t === 'wall') return Infinity;
    if (c.t === 'gate') return q.side === 'd' ? 1 : Infinity; // 守軍可以從城門進出，但不能停在門裡
    return COST[c.t][TI[q.type]];
  };
  // 可以走到的格子：Map(格號 → {x, y, cost, from})。走到敵軍旁邊就得停下來
  function reach(F, q) {
    const start = q.y * W + q.x, out = new Map([[start, { x: q.x, y: q.y, cost: 0, from: -1 }]]), open = [start];
    const near = (x, y) => DIRS.some(([dx, dy]) => { const o = inside(x + dx, y + dy) && at(F, x + dx, y + dy); return o && o.side !== q.side; });
    while (open.length) {
      open.sort((a, b) => out.get(a).cost - out.get(b).cost);
      const k = open.shift(), n = out.get(k);
      if (k !== start && near(n.x, n.y)) continue;
      for (const [dx, dy] of DIRS) {
        const x = n.x + dx, y = n.y + dy;
        if (!inside(x, y)) continue;
        const c = cell(F, x, y), cost = n.cost + stepCost(c, q), o = at(F, x, y), nk = y * W + x;
        if (cost > T().move[q.type] || (o && o.side !== q.side)) continue;
        if (!out.has(nk) || out.get(nk).cost > cost) { out.set(nk, { x, y, cost, from: k }); open.push(nk); }
      }
    }
    for (const [k, n] of out) if (k !== start && (at(F, n.x, n.y) || cell(F, n.x, n.y).t === 'gate')) n.pass = true; // 只能經過
    return out;
  }
  function pathTo(map, x, y) {
    const out = [];
    for (let k = y * W + x; k !== -1 && map.has(k); k = map.get(k).from) out.unshift({ x: map.get(k).x, y: map.get(k).y });
    return out;
  }
  const rangeOf = (F, q, x, y) => (q.type === 'xbow' ? (cell(F, x, y).t === 'hill' ? 3 : 2) : 1);

  // 從 (x, y) 可以打到的目標：敵隊，或（攻方）城門、城牆
  function targets(F, q, x, y) {
    const r = rangeOf(F, q, x, y), out = [];
    for (const o of alive(F)) if (o.side !== q.side && dist({ x, y }, o) <= r) out.push({ kind: 'squad', squad: o, x: o.x, y: o.y });
    if (q.side === 'a') for (let cy = 0; cy < H; cy++) { const c = cell(F, WALL_X, cy); if (isWall(c) && dist({ x, y }, { x: WALL_X, y: cy }) <= r) out.push({ kind: 'wall', x: WALL_X, y: cy, cell: c }); }
    return out;
  }

  // ---------- 攻擊 ----------
  function defMult(F, q) {
    const f = T(), t = cell(F, q.x, q.y).t;
    return 1 + ({ wood: f.defWood, hill: f.defHill, water: f.defWater, rubble: f.defRubble, city: q.side === 'd' ? f.defCity : 0, hq: q.side === 'd' ? f.defCity : 0 }[t] || 0);
  }
  function power(ctx, q) {
    const side = q.side === 'a', S = side ? ctx.A : ctx.D;
    return q.troops * (0.6 * q.lead + 0.4 * q.war) / 100 * (0.7 + S.train / 100 * 0.6) * q.apt * (side ? ctx.coreA : ctx.coreD);
  }
  const sturdy = (ctx, q) => (1 - (q.type === 'spear' ? TK.TUNING.units.spearSturdy : 0)) * (1 - (q.side === 'a' ? ctx.skA : ctx.skD).sturdy);
  // 預估殺傷（不擲骰）。from：出手的位置；moved：這回合走了幾格
  function estimate(F, ctx, q, o, from, moved) {
    const f = T(), U = TK.TUNING.units, sk = q.side === 'a' ? ctx.skA : ctx.skD, far = dist(from, o) > 1;
    let p = power(ctx, q) * E().matchup(q.type, o.type), charge = false;
    if (q.type === 'xbow') p *= far ? f.bow * (1 + sk.volley) : f.bowMelee;
    if (q.type === 'cav' && !far && moved >= f.chargeCells) {
      if (o.type === 'spear' && !sk.charge) charge = 'fail';
      else { charge = true; p *= f.charge * (1 + sk.charge); }
    }
    const ambush = !moved && q.rested && cell(F, from.x, from.y).t === 'wood';
    if (ambush) p *= f.ambush * (1 + sk.ambush);
    if (F.turn <= 2) p *= 1 + sk.rush;
    const dealt = Math.min(o.troops, p * f.lossRate / defMult(F, o) * sturdy(ctx, o));
    let back = 0;
    if (!far && !ambush) {
      const rest = Object.assign({}, o, { troops: o.troops - dealt });
      const me = Object.assign({}, q, from);
      back = power(ctx, rest) * E().matchup(o.type, q.type) * (o.type === 'xbow' ? f.bowMelee : 1) * f.lossRate * f.counter / defMult(F, me) * sturdy(ctx, q);
      if (charge === 'fail') back *= U.chargeIntoSpear;
      back = Math.min(q.troops, back);
    }
    return { dealt: Math.round(dealt), back: Math.round(back), charge, far, ambush };
  }
  // 攻城：一隊對城門、城牆的破壞力
  function siegeHit(q) {
    const f = T();
    return f.siege * f.siegeUnit[q.type] * (0.55 + q.war / 200) * clamp(Math.sqrt(q.troops / 3000), 0.5, 1.5);
  }

  // ---------- 計略：火攻（燒樹林裡的敵軍）、水攻（淹河邊的敵軍）；每位武將每場一次 ----------
  const wet = (F, x, y) => cell(F, x, y).t === 'water' || cell(F, x, y).t === 'bridge' || DIRS.some(([dx, dy]) => inside(x + dx, y + dy) && ['water', 'bridge'].includes(cell(F, x + dx, y + dy).t));
  function schemeHit(s, ctx, q, o, type) {
    const X = TK.TUNING.tactics, f = T(), sk = q.side === 'a' ? ctx.skA : ctx.skD, m = s.month;
    const season = type === 'fire' ? ([9, 10, 11, 12, 1, 2].includes(m) ? f.fireDry : [5, 6, 7].includes(m) ? f.fireRain : 0)
      : ([6, 7, 8, 9].includes(m) ? f.floodRain : [11, 12, 1, 2].includes(m) ? f.floodDry : 0);
    return clamp(X.hitBase + (q.int - o.int) * X.hitInt + (sk[type] ? X.hitSkill : 0) + season, X.hitMin, X.hitMax);
  }
  // 站在 (x, y) 時可以用的計略：[{type, squad, hit}]
  function schemes(s, F, ctx, q, x, y) {
    if (!q.gen || q.schemed) return [];
    const out = [];
    for (const o of alive(F, q.side === 'a' ? 'd' : 'a')) {
      if (dist({ x, y }, o) > T().schemeRange) continue;
      if (cell(F, o.x, o.y).t === 'wood') out.push({ type: 'fire', squad: o, hit: schemeHit(s, ctx, q, o, 'fire') });
      if (wet(F, x, y) && wet(F, o.x, o.y)) out.push({ type: 'flood', squad: o, hit: schemeHit(s, ctx, q, o, 'flood') });
    }
    return out;
  }
  function scheme(s, F, ctx, q, p) {
    const f = T(), name = p.type === 'fire' ? '火攻' : '水攻';
    q.acted = true; q.schemed = true;
    if (E().rand(s) >= p.hit) {
      const lost = Math.round(q.troops * f.schemeFailLoss);
      q.troops -= lost;
      F.log.push(`${q.name}的${name}被識破了`);
      checkEnd(F);
      return { type: p.type, ok: false, hits: [{ squad: q, lost }] };
    }
    // 水攻會波及旁邊也在河岸的敵軍；火攻燒掉那片樹林
    const list = p.type === 'fire' ? [p.squad] : alive(F, p.squad.side).filter((o) => dist(o, p.squad) <= 1 && wet(F, o.x, o.y));
    const hits = list.map((o) => {
      const lost = Math.min(o.troops, Math.round(o.troops * (p.type === 'fire' ? f.fireLoss : f.floodLoss) * (o === p.squad ? 1 : 0.5) * (0.85 + E().rand(s) * 0.3)));
      o.troops -= lost;
      return { squad: o, lost };
    });
    if (p.type === 'fire') cell(F, p.squad.x, p.squad.y).t = 'plain';
    F.log.push(p.type === 'fire' ? `${q.name}趁風縱火，${p.squad.name}陷入火海！` : `${q.name}決堤放水，${list.map((o) => o.name).join('、')}被大水沖散！`);
    checkEnd(F);
    return { type: p.type, ok: true, hits };
  }

  // ---------- 單挑：兩將相鄰，每位武將每場一次 ----------
  function duelState(q, o) {
    if (!q.gen || !o.gen || dist(q, o) !== 1 || q.duelled || o.duelled) return null;
    return o.war < q.war - T().duelDare ? 'refuse' : 'ok'; // refuse：對方不敢應戰
  }
  function duelEnd(F, win, lose) {
    win.duelled = lose.duelled = true;
    const lost = Math.round(lose.troops * T().duelLoss), name = lose.gen;
    lose.troops -= lost;
    F.log.push(`單挑！${win.gen}擊敗了${name}`);
    // 敗將退場養傷，改由副將帶隊（戰後仍照常結算）
    Object.assign(lose, { gen: null, hurt: name, name: `${surname(name)}軍副將`, lead: lose.lead * T().deputy, war: lose.war * T().deputy });
    checkEnd(F);
    return lost;
  }

  function checkEnd(F) {
    if (F.result) return F.result;
    const B = TK.TUNING.battle, a = sum(F, 'a'), d = sum(F, 'd');
    const hq = at(F, HQ.x, HQ.y);
    if (d <= 0 || (hq && hq.side === 'a')) F.result = 'win';
    else if (a <= 0) F.result = 'lose';
    else if (d < F.D0 * B.routDefender && d < a * 0.5) F.result = 'win';
    else if (a < F.A0 * B.routAttacker && a < d) F.result = 'lose';
    return F.result;
  }
  function move(F, q, x, y) {
    const map = reach(F, q), n = map.get(y * W + x);
    if (!n || n.pass) return null;
    const path = pathTo(map, x, y);
    q.x = x; q.y = y; q.moved = path.length - 1;
    checkEnd(F);
    return path;
  }
  // 出手；回傳 {dealt, back, dead, selfDead, charge, far, broken, wall}
  function attack(s, F, ctx, q, t) {
    const roll = () => 0.85 + E().rand(s) * 0.3;
    q.acted = true;
    if (t.kind === 'wall') {
      const c = cell(F, t.x, t.y), hit = Math.min(c.hp, Math.round(siegeHit(q) * roll()));
      const was = c.t;
      c.hp -= hit; F.siegeDone += hit;
      const broken = c.hp <= 0;
      if (broken) { c.t = 'rubble'; F.log.push(`${q.name}打破了${ctx.city.name}的${TERRAIN[was]}！`); }
      return { wall: was, dealt: hit, back: 0, broken };
    }
    const o = t.squad, e = estimate(F, ctx, q, o, q, q.moved);
    const dealt = Math.min(o.troops, Math.round(e.dealt * roll())), back = dealt >= o.troops ? 0 : Math.min(q.troops, Math.round(e.back * roll()));
    o.troops -= dealt; q.troops -= back;
    if (o.troops <= 0) F.log.push(`${q.name}擊潰了${o.name}！`);
    if (q.troops <= 0) F.log.push(`${q.name}被${o.name}擊潰了`);
    checkEnd(F);
    return { dealt, back, dead: o.troops <= 0, selfDead: q.troops <= 0, charge: e.charge, far: e.far, ambush: e.ambush };
  }
  // 換邊；守方走完算一回合
  function nextPhase(F) {
    if (F.result) return;
    if (F.phase === 'a') F.phase = 'd';
    else { F.phase = 'a'; F.turn++; if (F.turn > T().maxTurns) { F.result = 'lose'; F.timeout = true; F.log.push('久攻不下，撤兵'); } }
    for (const q of F.squads) { q.rested = cell(F, q.x, q.y).t === 'wood'; q.moved = 0; q.acted = false; }
  }

  // ---------- 電腦的走法 ----------
  // 到目標格的路程（攻方把城牆當成要花時間打破的格子）
  function distMap(F, goals, q) {
    const d = new Array(W * H).fill(Infinity), open = [];
    for (const g of goals) { d[g.y * W + g.x] = 0; open.push(g.y * W + g.x); }
    while (open.length) {
      open.sort((a, b) => d[a] - d[b]);
      const k = open.shift(), x = k % W, y = (k - x) / W, c = F.cells[k];
      const inCost = c.t === 'cliff' ? Infinity : isWall(c) ? (q.side === 'd' && c.t === 'gate' ? 1 : q.side === 'd' ? Infinity : 2 + 3 * c.hp / siegeHit(q) / 2) : COST[c.t][TI[q.type]];
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, nk = ny * W + nx;
        if (inside(nx, ny) && d[k] + inCost < d[nk]) { d[nk] = d[k] + inCost; open.push(nk); }
      }
    }
    return d;
  }
  // 替一隊想出這回合要走到哪裡、打誰；回傳 {x, y, target, scheme}
  function think(s, F, ctx, q) {
    const map = reach(F, q), foes = alive(F, q.side === 'a' ? 'd' : 'a'), avg = (sum(F, 'a') + sum(F, 'd')) / Math.max(1, alive(F).length);
    const strong = sum(F, 'd') * (ctx.coreD || 1) > sum(F, 'a') * (ctx.coreA || 1) * 1.15; // 守軍佔優勢就出城迎戰
    const breached = F.cells.some((c, i) => i % W === WALL_X && c.t === 'rubble');
    const sally = q.side === 'd' && strong && q.type !== 'xbow';
    const goal = q.side === 'a' ? [HQ] : sally ? foes.map((o) => ({ x: o.x, y: o.y }))
      : breached ? [HQ, { x: HQ.x - 1, y: MID }] : [{ x: WALL_X + 1, y: MID }];
    const d = distMap(F, goal.length ? goal : [HQ], q), here = d[q.y * W + q.x];
    let best = null;
    for (const n of map.values()) {
      if (n.pass) continue;
      const k = n.y * W + n.x, c = cell(F, n.x, n.y), me = Object.assign({}, q, { x: n.x, y: n.y });
      const steps = pathTo(map, n.x, n.y).length - 1;
      let base = (Math.min(here, 60) - Math.min(d[k], 60)) * (q.side === 'a' || sally ? 0.09 : 0.03) + (defMult(F, me) - 1) * 0.5;
      if (q.side === 'a' && n.x === HQ.x && n.y === HQ.y) base += 100;
      if (q.side === 'd' && !sally && !inCity(n.x)) base -= 0.45;
      if (q.side === 'd' && q.x === HQ.x && q.y === HQ.y && (n.x !== HQ.x || n.y !== HQ.y) && breached) base -= 1; // 本陣不能空著
      // 站在那裡會被幾隊圍攻
      const threat = foes.filter((o) => dist(o, n) <= 2).length;
      base -= threat * (q.type === 'xbow' ? 0.08 : 0.03);
      const consider = (target, v, sch) => { const score = base + v; if (!best || score > best.score + 1e-9) best = { x: n.x, y: n.y, target, scheme: sch || null, score }; };
      consider(null, 0);
      for (const c2 of schemes(s, F, ctx, q, n.x, n.y)) consider(null, c2.hit * c2.squad.troops * (c2.type === 'fire' ? T().fireLoss : T().floodLoss) / avg - (1 - c2.hit) * q.troops * T().schemeFailLoss / avg, c2);
      for (const t of targets(F, q, n.x, n.y)) {
        if (t.kind === 'wall') { consider(t, 0.35 + 0.35 * Math.min(1, siegeHit(q) / t.cell.hp) - (t.cell.t === 'wall' ? 0.05 : 0)); continue; }
        const e = estimate(F, ctx, q, t.squad, { x: n.x, y: n.y }, steps);
        consider(t, (e.dealt - 0.75 * e.back) / avg + (e.dealt >= t.squad.troops * 0.98 ? 0.5 : 0) + (c.t === 'water' ? -0.1 : 0));
      }
    }
    return best;
  }
  // 電腦（或代打）走一隊；回傳畫面要播放的動作
  function play(s, F, ctx, q) {
    const p = think(s, F, ctx, q), from = { x: q.x, y: q.y };
    const path = p && (p.x !== q.x || p.y !== q.y) ? move(F, q, p.x, p.y) : null;
    let hit = null, sch = null;
    if (p && p.scheme && !F.result) sch = scheme(s, F, ctx, q, p.scheme);
    else if (p && p.target && !F.result) hit = attack(s, F, ctx, q, p.target);
    q.acted = true;
    return { squad: q, from, path: path || [from], target: p && p.target, hit, scheme: sch, plan: p && p.scheme };
  }
  // 出手順序：弩隊先射、再騎、再槍；離敵近的先走
  function orderOf(F, side) {
    const pr = { xbow: 0, cav: 1, spear: 2 }, foes = alive(F, side === 'a' ? 'd' : 'a');
    const near = (q) => Math.min(...foes.map((o) => dist(o, q)), 99);
    return alive(F, side).filter((q) => !q.acted).sort((a, b) => pr[a.type] - pr[b.type] || near(a) - near(b));
  }
  // 一路代打到分出勝負（快速結算、平衡測試）
  function autoPlay(s, F, ctx) {
    for (let guard = 0; guard < 80 && !F.result; guard++) {
      for (const q of orderOf(F, F.phase)) { if (F.result) break; if (q.troops > 0) play(s, F, ctx, q); }
      nextPhase(F);
    }
    return F.result;
  }
  function retreat(F) { F.result = 'retreat'; }

  // 打完：寫回 ctx，再由 battleEnd 結算
  function finish(s, F, ctx) {
    const B = TK.TUNING.battle;
    ctx.A.troops = sum(F, 'a');
    ctx.D.troops = F.result === 'win' ? 0 : sum(F, 'd');
    if (F.result === 'retreat') { const lost = Math.round(ctx.A.troops * B.retreatLoss); ctx.A.troops -= lost; F.log.push(`${ctx.aName}下令撤退，殿後部隊折損 ${lost}`); }
    ctx.result = F.result || 'lose';
    ctx.round = F.turn;
    ctx.city.defense = Math.max(0, Math.round(ctx.city.defense - F.siegeDone * T().wallWear));
    for (const l of F.log) ctx.lines.push(l);
    ctx.frames.push({ round: F.turn, a: ctx.A.troops, d: ctx.D.troops, ev: F.log[F.log.length - 1] || null, kind: null });
    return ctx;
  }

  TK.Field = { W, H, WALL_X, HQ, TERRAIN, create, cell, at, alive, sum, reach, pathTo, targets, estimate, siegeHit, defMult, schemes, scheme, duelState, duelEnd, move, attack, nextPhase, think, play, orderOf, autoPlay, retreat, finish, checkEnd, makeMap, rangeOf };
})(globalThis.TK = globalThis.TK || {});
