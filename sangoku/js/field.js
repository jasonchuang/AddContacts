/* 走動戰場（#76）的規則：格子地圖、移動、攻擊、攻城、電腦的走法。不碰畫面，單元測試與電腦代打可以直接用。
 * 用 battleStart 產生的 ctx 開場，打完把剩餘兵力、城防、勝負寫回 ctx，再交給 battleEnd 結算，
 * 所以城池易主、俘虜、戰報都和原本的戰鬥相同。數值全部在 tuning.js 的 field。 */
(function (TK) {
  'use strict';
  const W = 9, H = 7, WALL_X = 6, MID = 3;
  const HQ = { x: W - 1, y: MID };
  const E = () => TK.Engine, T = () => TK.TUNING.field;
  // 用語可以依遊戲換掉（TK.FIELD.terms，例：近代款的城牆叫防線）
  const TERRAIN = Object.assign({
    plain: '平地', wood: '樹林', hill: '高地', water: '河水', bridge: '橋', cliff: '山崖', sea: '海面',
    wall: '城牆', gate: '城門', rubble: '缺口', city: '城內', hq: '本陣', staff: '部將', fire: '火攻', flood: '水攻', burn: '趁風縱火', drown: '決堤放水',
    scheme: '計略', confuse: '擾亂', cheer: '鼓舞', lure: '派人擾亂敵陣', rouse: '擂鼓助威',
  }, (TK.FIELD || {}).terms);
  // 兵種 → 角色（移動、射程、攻城方式）；各款可用 TK.FIELD.roles 改
  const ROLE = Object.assign({ spear: 'foot', inf: 'foot', cav: 'horse', tank: 'horse', xbow: 'bow', gun: 'bow', art: 'gun', air: 'air', navy: 'navy' }, (TK.FIELD || {}).roles);
  const roleOf = (k) => ROLE[k] || 'foot';
  const FAR = { bow: 1, rider: 1, gun: 1, air: 1, navy: 1 };
  const ZERO = { scheme: 0, fire: 0, flood: 0, ambush: 0, charge: 0, volley: 0, rush: 0, sturdy: 0 };
  const COST = {
    plain: [1, 1, 1], bridge: [1, 1, 1], city: [1, 1, 1], hq: [1, 1, 1], rubble: [2, 2, 2],
    wood: [2, 3, 2], hill: [2, 3, 2], water: [3, 4, 3],
  };
  const TI = { foot: 0, horse: 1, bow: 2, rider: 1, gun: 1, air: 0, navy: 0 };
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

  // 靠海的城、又有軍艦參戰：最上面一排是海，軍艦只能在那裡
  function addSea(cells) {
    for (let x = 0; x < W; x++) cells[x] = { t: 'sea' };
    for (let x = 0; x < WALL_X; x++) if (cells[W + x].t === 'cliff') cells[W + x] = { t: 'plain' };
    return cells;
  }

  // ---------- 編隊：依兵種比例分隊，武將帶適性最好、人數較多的隊 ----------
  function makeSquads(side, gens, units, total, stats, cmdrName, weight) {
    const f = T(), En = E();
    let n = clamp(gens.length + f.squadsExtra, f.squadsMin, f.squadsMax);
    n = clamp(Math.min(n, Math.floor(total / f.squadTroops)), Math.max(1, Math.min(gens.length, Math.floor(total / 100), n)), n);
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
      list.push({ side, type: k, role: roleOf(k), wt: weight(k), troops: t, max: t });
    }
    const free = list.slice();
    for (const g of gens.slice().sort((a, b) => b.lead + b.war - a.lead - a.war)) {
      if (!free.length) break;
      free.sort((a, b) => En.APT_MULT[En.aptitude(g, b.type)] * Math.sqrt(b.troops) - En.APT_MULT[En.aptitude(g, a.type)] * Math.sqrt(a.troops));
      const q = free.shift();
      Object.assign(q, { gen: g.name, gid: g.id, lead: g.lead, war: g.war, int: g.int, apt: En.APT_MULT[En.aptitude(g, q.type)] });
    }
    const cmdr = gens.find((g) => g.name === cmdrName);
    for (const q of free) Object.assign(q, { gen: null, lead: stats.lead * f.deputy, war: stats.war * f.deputy, int: stats.int, apt: cmdr ? 1 + (En.APT_MULT[En.aptitude(cmdr, q.type)] - 1) / 2 : 1 });
    // 沒有武將帶的隊：東方各款叫「曹軍槍隊」，西洋各款叫「步兵第 1 隊」
    const nth = {};
    list.forEach((q) => {
      const u = En.UNITS[q.type], own = cmdr ? surname(cmdr.name) : '守';
      q.tag = q.gen || (TK.surname ? `${u.short}・${own}軍` : `${u.short}・第${(nth[q.type] = (nth[q.type] || 0) + 1)}隊`);
      q.name = q.gen || (TK.surname ? `${own}軍${u.short}隊` : `${u.name}第${nth[q.type]}隊`);
    });
    return list;
  }
  function deploy(F) {
    const order = [3, 2, 4, 1, 5, 0, 6];
    const front = (q) => ({ horse: 0, foot: 1, rider: 1, bow: 2, gun: 3, air: 4, navy: 5 }[q.role]);
    const dry = (q) => q.role !== 'navy' || !F.sea;
    F.squads.filter((q) => !dry(q)).forEach((q) => { const l = q.side === 'a' ? [0, 1, 2, 3, 4] : [W - 1, W - 2, W - 3, W - 4]; q.x = l.find((x) => !F.squads.some((o) => o.afloat && o.x === x)); q.y = 0; q.afloat = true; });
    const a = F.squads.filter((q) => q.side === 'a' && dry(q)).sort((p, q) => front(p) - front(q));
    const spots = [];
    for (const x of [1, 0, 2, 3]) for (const y of order) if (!['cliff', 'sea', x > 1 ? 'water' : ''].includes(cell(F, x, y).t)) spots.push([x, y]);
    a.forEach((q, i) => { [q.x, q.y] = spots[i]; });
    // 守軍：弩隊貼著城牆，其他隊守在本陣附近
    const d = F.squads.filter((q) => q.side === 'd' && dry(q)).sort((p, q) => front(q) - front(p));
    const taken = new Set();
    const take = (list) => { const s = list.find(([x, y]) => !taken.has(`${x},${y}`) && !['cliff', 'wall', 'gate', 'sea'].includes(cell(F, x, y).t)); taken.add(s.join()); return s; };
    const wallSide = order.map((y) => [WALL_X + 1, y]), back = [[HQ.x, 2], [HQ.x, 4], ...order.map((y) => [HQ.x, y])];
    d.forEach((q) => { [q.x, q.y] = take(FAR[q.role] ? [...wallSide, ...back] : [[HQ.x, HQ.y], ...wallSide, ...back]); });
  }

  // 用 battleStart 的 ctx 開場
  // 兩軍倍率裡含有全軍平均的相剋、適性、兵種權重；走動戰場逐隊計算，所以先除掉這三項，
  // 只留難易度、特技、寶物、霸業等。ctx 已經附上 coreA／coreD 的（三國）直接用
  function coreOf(ctx, weight) {
    if (ctx.coreA != null) return [ctx.coreA, ctx.coreD];
    const En = E(), land = En.UNIT_KEYS.filter((k) => !['air', 'navy'].includes(k));
    const norm = (f) => { const t = land.reduce((n, k) => n + (f[k] || 0), 0) || 1; return Object.fromEntries(land.map((k) => [k, (f[k] || 0) / t])); };
    const lA = norm(ctx.fA), lD = norm(ctx.fD);
    let mA = 0, mD = 0, pA = 0, pD = 0, wA = 0, wD = 0;
    for (const a of land) for (const d of land) { mA += lA[a] * lD[d] * En.matchup(a, d); mD += lD[d] * lA[a] * En.matchup(d, a); }
    for (const k of En.UNIT_KEYS) {
      pA += (ctx.fA[k] || 0) * En.APT_MULT[En.aptitude(ctx.A.commander, k)]; wA += (ctx.fA[k] || 0) * weight(k);
      pD += (ctx.fD[k] || 0) * (ctx.D.commander ? En.APT_MULT[En.aptitude(ctx.D.commander, k)] : 1); wD += (ctx.fD[k] || 0) * weight(k);
    }
    if (!mA || !mD) mA = mD = 1;
    return [ctx.bonusA / (mA * (pA || 1) * (wA || 1)), ctx.bonusD / (mD * (pD || 1) * (wD || 1))];
  }

  function create(s, ctx, opt) {
    const name = ctx.city.name || ctx.city.id, En = E();
    const weight = (k) => (En.unitWeight ? En.unitWeight(k, s, ctx.city) : 1);
    const terrain = (opt && opt.terrain) || (En.terrainOf ? En.terrainOf(ctx.city.id) : 'plain');
    [ctx.coreA, ctx.coreD] = coreOf(ctx, weight);
    ctx.skA = Object.assign({}, ZERO, ctx.skA); ctx.skD = Object.assign({}, ZERO, ctx.skD);
    const F = {
      W, H, WALL_X, HQ, city: name, turn: 1, phase: 'a', result: null, log: [], siegeDone: 0, A0: ctx.A.troops, D0: ctx.D.troops,
      terrain, cells: makeMap(name, terrain, (TK.PASSES || []).includes(ctx.city.id), ctx.city.defense), squads: [], duels: ctx.canDuel !== false,
      sea: !!ctx.city.port && !!((ctx.aUnits.navy || 0) + (ctx.dUnits.navy || 0)),
    };
    if (F.sea) addSea(F.cells);
    F.squads = [
      ...makeSquads('a', ctx.atk.generals, ctx.aUnits, ctx.A.troops, ctx.A, ctx.aCmd, weight),
      ...makeSquads('d', ctx.defGens, ctx.dUnits, ctx.D.troops, ctx.D, ctx.D.commander ? ctx.D.commander.name : '', weight),
    ];
    // 隊數有上限，沒分到隊伍的武將隨軍待命
    const led = new Set(F.squads.map((q) => q.gid)), spare = (l) => l.filter((g) => !led.has(g.id)).sort((a, b) => b.lead + b.war - a.lead - a.war);
    F.reserve = { a: spare(ctx.atk.generals), d: spare(ctx.defGens) };
    F.squads.forEach((q, i) => { q.id = i; q.moved = 0; q.acted = false; q.rested = false; });
    if (!F.sea) F.squads.forEach((q) => { if (q.role === 'navy') q.role = 'foot'; });
    deploy(F);
    return F;
  }

  // ---------- 移動 ----------
  const stepCost = (c, q) => {
    if (q.role === 'air') return 1; // 飛機不受地形阻擋
    if (q.afloat) return c.t === 'sea' ? 1 : Infinity; // 軍艦只能在海上
    if (c.t === 'sea') return Infinity;
    if (c.t === 'cliff' || c.t === 'wall') return Infinity;
    if (c.t === 'gate') return q.side === 'd' ? 1 : Infinity; // 守軍可以從城門進出，但不能停在門裡
    return COST[c.t][TI[q.role]];
  };
  // 可以走到的格子：Map(格號 → {x, y, cost, from})。走到敵軍旁邊就得停下來
  function reach(F, q) {
    const start = q.y * W + q.x, out = new Map([[start, { x: q.x, y: q.y, cost: 0, from: -1 }]]), open = [start];
    const near = (x, y) => DIRS.some(([dx, dy]) => { const o = inside(x + dx, y + dy) && at(F, x + dx, y + dy); return o && o.side !== q.side; });
    while (open.length) {
      open.sort((a, b) => out.get(a).cost - out.get(b).cost);
      const k = open.shift(), n = out.get(k);
      if (k !== start && q.role !== 'air' && near(n.x, n.y)) continue;
      for (const [dx, dy] of DIRS) {
        const x = n.x + dx, y = n.y + dy;
        if (!inside(x, y)) continue;
        const c = cell(F, x, y), cost = n.cost + stepCost(c, q), o = at(F, x, y), nk = y * W + x;
        if (cost > T().move[q.role] || (o && o.side !== q.side && q.role !== 'air')) continue;
        if (!out.has(nk) || out.get(nk).cost > cost) { out.set(nk, { x, y, cost, from: k }); open.push(nk); }
      }
    }
    for (const [k, n] of out) if (k !== start && (at(F, n.x, n.y) || isWall(cell(F, n.x, n.y)) || (q.role === 'air' && ['hq', 'cliff'].includes(cell(F, n.x, n.y).t)))) n.pass = true; // 只能經過
    return out;
  }
  function pathTo(map, x, y) {
    const out = [];
    for (let k = y * W + x; k !== -1 && map.has(k); k = map.get(k).from) out.unshift({ x: map.get(k).x, y: map.get(k).y });
    return out;
  }
  const rangeOf = (F, q, x, y) => T().range[q.role] + (q.role === 'bow' && cell(F, x, y).t === 'hill' ? 1 : 0);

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
    if (q.role === 'air') return 1;
    return 1 + ({ wood: f.defWood, hill: f.defHill, water: f.defWater, rubble: f.defRubble, city: q.side === 'd' ? f.defCity : 0, hq: q.side === 'd' ? f.defCity : 0 }[t] || 0);
  }
  function power(ctx, q) {
    const side = q.side === 'a', S = side ? ctx.A : ctx.D;
    return q.troops * (0.6 * q.lead + 0.4 * q.war) / 100 * (0.7 + S.train / 100 * 0.6) * q.apt * (q.wt == null ? 1 : q.wt) * (side ? ctx.coreA : ctx.coreD);
  }
  const sturdy = (ctx, q) => (1 - (q.role === 'foot' ? TK.TUNING.units.spearSturdy || TK.TUNING.units.infSturdy || 0 : 0)) * (1 - (q.side === 'a' ? ctx.skA : ctx.skD).sturdy);
  // 預估殺傷（不擲骰）。from：出手的位置；moved：這回合走了幾格
  function estimate(F, ctx, q, o, from, moved) {
    const f = T(), U = TK.TUNING.units, sk = q.side === 'a' ? ctx.skA : ctx.skD, far = dist(from, o) > 1 || q.role === 'air' || q.role === 'navy';
    let p = power(ctx, q) * E().matchup(q.type, o.type) * (q.cheer ? f.cheer : 1), charge = false;
    if (FAR[q.role]) p *= far ? f[q.role] * (1 + sk.volley) : f.bowMelee;
    if (q.role === 'horse' && !far && moved >= f.chargeCells) {
      if (E().matchup(q.type, o.type) < 1 && !sk.charge) charge = 'fail';
      else { charge = true; p *= f.charge * (1 + sk.charge); }
    }
    const ambush = !moved && q.rested && q.role !== 'air' && cell(F, from.x, from.y).t === 'wood';
    if (ambush) p *= f.ambush * (1 + sk.ambush);
    if (F.turn <= 2) p *= 1 + sk.rush;
    const raw = p * f.lossRate / defMult(F, o) * sturdy(ctx, o), dealt = Math.min(o.troops, raw); // raw：沒有以剩餘兵力封頂的殺傷，出手時用它擲骰，殘兵才不會剩幾個人
    let back = 0, backRaw = 0;
    if (!far && !ambush && !o.stun) { // 陷入混亂的部隊不會反擊
      const rest = Object.assign({}, o, { troops: o.troops - dealt });
      const me = Object.assign({}, q, from);
      back = power(ctx, rest) * E().matchup(o.type, q.type) * (FAR[o.role] ? f.bowMelee : 1) * f.lossRate * f.counter / defMult(F, me) * sturdy(ctx, q);
      if (charge === 'fail') back *= U.chargeIntoSpear || U.chargeIntoArt || f.charge;
      backRaw = back; back = Math.min(q.troops, back);
    }
    // kill：sure 一定擊潰、maybe 有機會擊潰（擲骰是 0.85～1.15 倍）
    return { dealt: Math.round(dealt), back: Math.round(back), raw, backRaw, kill: raw * 0.85 >= o.troops ? 'sure' : raw * 1.15 >= o.troops ? 'maybe' : '', charge, far, ambush };
  }
  // 攻城：一隊對城門、城牆的破壞力
  function siegeHit(q) {
    const f = T();
    return f.siege * (q.cheer ? f.cheer : 1) * f.siegeUnit[q.role] * clamp(q.wt == null ? 1 : q.wt, 0.3, 1.3) * (0.55 + q.war / 200) * clamp(Math.sqrt(q.troops / 3000), 0.5, 1.5);
  }

  // ---------- 計略：火攻（燒樹林裡的敵軍）、水攻（淹河邊的敵軍）、擾亂（敵隊停止行動一回合）、鼓舞（附近我軍攻擊加成）；每位武將每場一次 ----------
  const wet = (F, x, y) => cell(F, x, y).t === 'water' || cell(F, x, y).t === 'bridge' || DIRS.some(([dx, dy]) => inside(x + dx, y + dy) && ['water', 'bridge'].includes(cell(F, x + dx, y + dy).t));
  function schemeHit(s, ctx, q, o, type) {
    const X = TK.TUNING.tactics || TK.TUNING.fieldHit, f = T(), sk = q.side === 'a' ? ctx.skA : ctx.skD, m = s.month;
    const season = type === 'fire' ? ([9, 10, 11, 12, 1, 2].includes(m) ? f.fireDry : [5, 6, 7].includes(m) ? f.fireRain : 0)
      : type === 'flood' ? ([6, 7, 8, 9].includes(m) ? f.floodRain : [11, 12, 1, 2].includes(m) ? f.floodDry : 0) : f.confuseHit + sk.scheme;
    return clamp(X.hitBase + (q.int - o.int) * X.hitInt + (sk[type] ? X.hitSkill : 0) + season, X.hitMin, X.hitMax);
  }
  // 站在 (x, y) 時可以用的計略：[{type, squad, hit}]；鼓舞的 squad 是自己，allies 是受到鼓舞的部隊
  function schemes(s, F, ctx, q, x, y) {
    if (!q.gen || q.schemed) return [];
    const out = [];
    for (const o of alive(F, q.side === 'a' ? 'd' : 'a')) {
      if (o.role === 'air') continue;
      if (!o.stun && dist({ x, y }, o) <= T().confuseRange) out.push({ type: 'confuse', squad: o, hit: schemeHit(s, ctx, q, o, 'confuse') });
      if (dist({ x, y }, o) > T().schemeRange) continue;
      if (cell(F, o.x, o.y).t === 'wood') out.push({ type: 'fire', squad: o, hit: schemeHit(s, ctx, q, o, 'fire') });
      if (wet(F, x, y) && wet(F, o.x, o.y)) out.push({ type: 'flood', squad: o, hit: schemeHit(s, ctx, q, o, 'flood') });
    }
    const allies = alive(F, q.side).filter((o) => o !== q && !o.acted && !o.cheer && dist({ x, y }, o) <= T().cheerRange);
    if (allies.length) out.push({ type: 'cheer', squad: q, hit: 1, allies });
    return out;
  }
  function scheme(s, F, ctx, q, p) {
    const f = T(), name = TERRAIN[p.type];
    q.acted = true; q.schemed = true;
    if (p.type === 'cheer') {
      for (const o of p.allies) o.cheer = true;
      F.log.push(`${q.name}${TERRAIN.rouse}，附近 ${p.allies.length} 隊士氣大振！`);
      return { type: 'cheer', ok: true, hits: [], allies: p.allies };
    }
    if (E().rand(s) >= p.hit) {
      const lost = Math.round(q.troops * f.schemeFailLoss);
      q.troops -= lost;
      F.log.push(`${q.name}的${name}被識破了`);
      checkEnd(F);
      return { type: p.type, ok: false, hits: [{ squad: q, lost }] };
    }
    if (p.type === 'confuse') {
      p.squad.stun = true;
      F.log.push(`${q.name}${TERRAIN.lure}，${p.squad.name}陷入混亂！`);
      return { type: 'confuse', ok: true, hits: [{ squad: p.squad, lost: 0 }] };
    }
    // 水攻會波及旁邊也在河岸的敵軍；火攻燒掉那片樹林
    const list = p.type === 'fire' ? [p.squad] : alive(F, p.squad.side).filter((o) => dist(o, p.squad) <= 1 && wet(F, o.x, o.y));
    const hits = list.map((o) => {
      const lost = Math.min(o.troops, Math.round(o.troops * (p.type === 'fire' ? f.fireLoss : f.floodLoss) * (o === p.squad ? 1 : 0.5) * (0.85 + E().rand(s) * 0.3)));
      o.troops -= lost;
      return { squad: o, lost };
    });
    if (p.type === 'fire') cell(F, p.squad.x, p.squad.y).t = 'plain';
    F.log.push(p.type === 'fire' ? `${q.name}${TERRAIN.burn}，${p.squad.name}陷入火海！` : `${q.name}${TERRAIN.drown}，${list.map((o) => o.name).join('、')}被大水沖散！`);
    checkEnd(F);
    return { type: p.type, ok: true, hits };
  }

  // ---------- 單挑：兩將相鄰，每位武將每場一次 ----------
  function duelState(q, o, F) {
    if ((F && !F.duels) || !q.gen || !o.gen || dist(q, o) !== 1 || q.duelled || o.duelled) return null;
    return o.war < q.war - T().duelDare ? 'refuse' : 'ok'; // refuse：對方不敢應戰
  }
  // 讓武將自己打時的勝算（0～1）：用同一套單挑規則試打，不動遊戲的亂數。攻方先出手，所以要分攻守
  function duelOdds(s, q, o) {
    // 楚漢、戰國、日本戰國的 duel 不含特技與寶物，要先換成單挑武力（games/field.cjs 會標 duelPower）
    const g = (z) => { const x = s.generals[z.gid]; return (TK.FIELD || {}).duelPower && E().duelPower ? Object.assign({}, x, { war: E().duelPower(x) }) : x; };
    const a = g(q.side === 'a' ? q : o), d = g(q.side === 'a' ? o : q), dice = { seed: 20270102 };
    let won = 0;
    for (let i = 0; i < 400; i++) won += E().duel(dice, a, d).winner === q.side;
    return won / 400;
  }
  function duelEnd(F, win, lose) {
    win.duelled = lose.duelled = true;
    const lost = Math.round(lose.troops * T().duelLoss), name = lose.gen;
    lose.troops -= lost;
    F.log.push(`單挑！${win.gen}擊敗了${name}`);
    // 敗將退場養傷（戰後仍照常結算）：有隨軍武將就由他接替，否則改由副將帶隊
    const next = (F.reserve && F.reserve[lose.side] || []).shift();
    if (next) {
      F.log.push(`${next.name}接替${name}帶隊`);
      Object.assign(lose, { gen: next.name, gid: next.id, hurt: name, name: next.name, tag: next.name, lead: next.lead, war: next.war, int: next.int, apt: E().APT_MULT[E().aptitude(next, lose.type)], duelled: false, schemed: false, called: false });
      checkEnd(F);
      return lost;
    }
    Object.assign(lose, { gen: null, hurt: name, name: `${surname(name)}軍副將`, tag: `${surname(name)}軍副將`, lead: lose.lead * T().deputy, war: lose.war * T().deputy });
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
  // 指令列用：這回合走得到的所有計略與單挑對象，各自挑好要站的位置；沒有可用的就說明原因
  function orders(s, F, ctx, q, map) {
    const f = T(), foe = q.side === 'a' ? 'd' : 'a', foes = alive(F, foe), sch = new Map(), duels = new Map(), why = {};
    const spots = q.moved ? [{ x: q.x, y: q.y }] : [...(map || reach(F, q)).values()].filter((n) => !n.pass);
    for (const n of spots) {
      const me = Object.assign({}, q, { x: n.x, y: n.y });
      // 站的位置：原地就能用便不移動；否則好防守、離敵軍遠、少走路的優先；鼓舞則以人多優先
      const spot = defMult(F, me) * 2 - foes.filter((o) => dist(o, n) <= 1).length - dist(q, n) * 0.1 + (n.x === q.x && n.y === q.y ? 5 : 0);
      const put = (m, k, v) => { if (!m.has(k) || v.spot > m.get(k).spot) m.set(k, v); };
      for (const p of schemes(s, F, ctx, q, n.x, n.y)) put(sch, p.type + p.squad.id, Object.assign(p, { x: n.x, y: n.y, spot: spot + (p.allies ? p.allies.length * 10 : 0) }));
      for (const o of foes) { const st = duelState(me, o, F); if (st) put(duels, o.id, { squad: o, state: st, x: n.x, y: n.y, spot }); }
    }
    const rank = { fire: 0, flood: 0, cheer: 1, confuse: 2 };
    const list = [...sch.values()].sort((a, b) => rank[a.type] - rank[b.type] || b.hit * b.squad.troops - a.hit * a.squad.troops);
    if (!list.length) why.scheme = !q.gen ? '這隊由副將帶領，只有武將能用計。' : q.schemed ? `${q.gen}這場已經用過計了（每位武將一場一次）。`
      : `這回合沒有對象。${TERRAIN.confuse}要走到敵軍 ${f.confuseRange} 格內；${TERRAIN.cheer}要身邊有還沒行動的我軍；${TERRAIN.fire}要敵軍在樹林裡，${TERRAIN.flood}要雙方都在河邊（${f.schemeRange} 格內）。`;
    if (!duels.size) why.duel = !q.gen ? '這隊由副將帶領，只有武將能單挑。' : q.duelled ? `${q.gen}這場已經單挑過了（每位武將一場一次）。` : !foes.some((o) => o.gen && !o.duelled) ? '敵軍沒有可以單挑的武將。' : '單挑要走到敵將旁邊，這回合還走不到。先靠近一點。';
    return { schemes: list, duels: [...duels.values()].sort((a, b) => (a.state === 'ok' ? 0 : 1) - (b.state === 'ok' ? 0 : 1) || a.squad.war - b.squad.war), why };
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
    const dealt = Math.min(o.troops, Math.round(e.raw * roll()));
    const back = dealt >= o.troops ? 0 : Math.min(q.troops, Math.round(e.backRaw * roll()));
    o.troops -= dealt; q.troops -= back;
    if (o.troops <= 0) F.log.push(`${q.name}擊潰了${o.name}！`);
    if (q.troops <= 0) F.log.push(`${q.name}被${o.name}擊潰了`);
    checkEnd(F);
    return { dealt, back, dead: o.troops <= 0, selfDead: q.troops <= 0, charge: e.charge, far: e.far, ambush: e.ambush };
  }
  // 換邊；守方走完算一回合
  function nextPhase(F) {
    if (F.result) return;
    for (const q of F.squads) if (q.side === F.phase) q.stun = q.cheer = false; // 混亂、鼓舞只到自己這回合結束
    if (F.phase === 'a') F.phase = 'd';
    else { F.phase = 'a'; F.turn++; if (F.turn > T().maxTurns) { F.result = 'lose'; F.timeout = true; F.log.push('久攻不下，撤兵'); } }
    for (const q of F.squads) { q.rested = cell(F, q.x, q.y).t === 'wood'; q.moved = 0; q.acted = !!q.stun && q.side === F.phase; } // 陷入混亂的這回合不能行動
  }

  // ---------- 電腦的走法 ----------
  // 到目標格的路程（攻方把城牆當成要花時間打破的格子）
  function distMap(F, goals, q) {
    const d = new Array(W * H).fill(Infinity), open = [];
    for (const g of goals) { d[g.y * W + g.x] = 0; open.push(g.y * W + g.x); }
    while (open.length) {
      open.sort((a, b) => d[a] - d[b]);
      const k = open.shift(), x = k % W, y = (k - x) / W, c = F.cells[k];
      const inCost = q.role === 'air' ? 1 : q.afloat ? (c.t === 'sea' ? 1 : Infinity) : c.t === 'cliff' || c.t === 'sea' ? Infinity : isWall(c) ? (q.side === 'd' && c.t === 'gate' ? 1 : q.side === 'd' ? Infinity : 2 + 3 * c.hp / siegeHit(q) / 2) : COST[c.t][TI[q.role]];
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
    const far = !!FAR[q.role], sally = q.side === 'd' && strong && !far;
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
      if (q.side === 'd' && !sally && !inCity(n.x) && q.role !== 'air' && q.role !== 'navy') base -= 0.45;
      if (q.side === 'd' && q.x === HQ.x && q.y === HQ.y && (n.x !== HQ.x || n.y !== HQ.y) && breached) base -= 1; // 本陣不能空著
      // 站在那裡會被幾隊圍攻
      const threat = foes.filter((o) => dist(o, n) <= 2).length;
      base -= threat * (far ? 0.08 : 0.03);
      const consider = (target, v, sch) => { const score = base + v; if (!best || score > best.score + 1e-9) best = { x: n.x, y: n.y, target, scheme: sch || null, score }; };
      consider(null, 0);
      for (const c2 of schemes(s, F, ctx, q, n.x, n.y)) {
        const f = T();
        // 鼓舞：附近打得到敵軍的友軍多出來的傷害；擾亂：敵隊少打一回合、也不會反擊；火攻、水攻：直接的損失
        const gain = c2.type === 'cheer' ? c2.allies.filter((o) => foes.some((z) => dist(z, o) <= f.range[o.role] + f.move[o.role] * 0.6)).reduce((n2, o) => n2 + o.troops, 0) * f.lossRate * (f.cheer - 1)
          : c2.squad.troops * (c2.type === 'fire' ? f.fireLoss : c2.type === 'flood' ? f.floodLoss : f.lossRate * (1 + f.counter) * 0.7);
        consider(null, c2.hit * gain / avg - (1 - c2.hit) * q.troops * f.schemeFailLoss / avg, c2);
      }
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
  // 全軍推進：這回合還碰不到敵軍的部隊，一起朝本陣前進；打得到、用得上計略或單挑的留給玩家指揮。回傳 [{squad, path}]
  function advance(s, F, ctx, side) {
    const out = [], foes = alive(F, side === 'a' ? 'd' : 'a');
    const list = alive(F, side).filter((q) => !q.acted && !q.moved).map((q) => ({ q, d: distMap(F, [HQ], q) })).sort((a, b) => a.d[a.q.y * W + a.q.x] - b.d[b.q.y * W + b.q.x]);
    for (const { q, d } of list) {
      const map = reach(F, q), spots = [...map.values()].filter((n) => !n.pass), od = orders(s, F, ctx, q, map);
      if (od.duels.length || od.schemes.some((p) => p.type !== 'cheer') || spots.some((n) => targets(F, q, n.x, n.y).length)) continue;
      const score = (n) => -Math.min(d[n.y * W + n.x], 60) * 0.09 + (defMult(F, Object.assign({}, q, { x: n.x, y: n.y })) - 1) * 0.5 - foes.filter((o) => dist(o, n) <= 2).length * 0.03;
      const to = spots.sort((a, b) => score(b) - score(a))[0];
      const path = to.x === q.x && to.y === q.y ? [{ x: q.x, y: q.y }] : move(F, q, to.x, to.y);
      q.acted = true;
      out.push({ squad: q, path });
    }
    return out;
  }
  // 出手順序：弩隊先射、再騎、再槍；離敵近的先走
  function orderOf(F, side) {
    const pr = { air: 0, navy: 0, gun: 0, bow: 0, rider: 0, horse: 1, foot: 2 }, foes = alive(F, side === 'a' ? 'd' : 'a');
    const near = (q) => Math.min(...foes.map((o) => dist(o, q)), 99);
    return alive(F, side).filter((q) => !q.acted).sort((a, b) => pr[a.role] - pr[b.role] || near(a) - near(b));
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

  TK.Field = { roleOf, W, H, WALL_X, HQ, TERRAIN, create, cell, at, alive, sum, reach, pathTo, targets, estimate, siegeHit, defMult, schemes, scheme, orders, advance, duelOdds, duelState, duelEnd, move, attack, nextPhase, think, play, orderOf, autoPlay, retreat, finish, checkEnd, makeMap, rangeOf };
})(globalThis.TK = globalThis.TK || {});
