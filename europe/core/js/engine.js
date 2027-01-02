/* 遊戲核心（歐洲三款共用）：狀態、指令、戰鬥、回合結算。不碰 DOM，可在 Node 中測試。
 * 與系列其他作品不同：勢力分成兩個陣營（side 'A'／'B'）與中立國；同陣營永遠合作，敵對陣營永遠交戰。
 * 各款的兵種、陣營、專屬規則寫在各自的 theme.js（TK.THEME），數字寫在各自的 tuning.js（TK.TUNING）。 */
(function (TK) {
  'use strict';

  const MAX = { farm: 999, commerce: 999, defense: 999, order: 100, train: 100 };
  const NEUTRAL = { lead: 50, war: 50, int: 45 };
  const T = TK.TUNING, TH = TK.THEME;

  // 戰場用語：各款可以換掉（theme.battleText）。feint 是「佯攻」這個命令的名稱（例：蒙古的詐敗）
  const TXT = Object.assign({ feint: '佯攻', volleyA: '砲兵齊射！', volleyD: '守軍砲火猛烈！', navyA: '艦砲轟擊！', navyD: '港內軍艦開砲！', charge: '衝鋒' }, TH.battleText);

  // ---------- 亂數（可存檔、可重現） ----------
  function rand(s) {
    let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rint(s, a, b) { return a + Math.floor(rand(s) * (b - a + 1)); }
  function pick(s, arr) { return arr[Math.floor(rand(s) * arr.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  const ymOf = (s) => s.year * 12 + s.month - 1;
  // 一回合幾個月（劇本的 step，預設 1；跨越數十年的劇本以一季為一回合）；monthHit：這回合有沒有經過某個月
  const stepOf = (s) => s.step || 1;
  const monthHit = (s, m) => (m - s.month + 12) % 12 < stepOf(s);
  const ym = (y, m) => y * 12 + m - 1;

  // ---------- 難易度 ----------
  function diffDesc(d) {
    const p = [];
    if (d.playerIncome !== 1) p.push(`玩家收入 ×${d.playerIncome}`);
    if (d.playerPower !== 1) p.push(`玩家戰力 ×${d.playerPower}`);
    if (d.aiIncome !== 1) p.push(`電腦收入 ×${d.aiIncome}`);
    if (d.aiPower !== 1) p.push(`電腦戰力 ×${d.aiPower}`);
    if (d.aiAggro !== 1) p.push(d.aiAggro > 1 ? '電腦較保守' : '電腦較積極');
    return p.join('、') || '標準規則';
  }
  const DIFFICULTY = Object.fromEntries(Object.entries(T.difficulty).map(([k, d]) => [k, Object.assign({ desc: diffDesc(d) }, d)]));
  const diff = (s) => DIFFICULTY[s.difficulty] || DIFFICULTY.normal;
  // 專屬規則：地圖有自己的規則（theme.mapRules）就用地圖的，否則用 theme.rules
  // 劇本也可以有自己的規則（theme.scenarioRules），優先於地圖的
  const rulesOf = (s) => (s && TH.scenarioRules && TH.scenarioRules[s.scenario]) || (s && s.map && TH.mapRules && TH.mapRules[s.map]) || TH.rules || {};
  function rules(name, s, ...args) { const r = rulesOf(s); return r[name] ? r[name](s, ...args) : undefined; }
  function incomeMult(s, fid) {
    const own = rules('income', s, fid) || 1;
    if (!s.player) return own;
    const d = diff(s);
    return (fid === s.player ? d.playerIncome : d.aiIncome) * own;
  }
  // 電腦加成只給敵方陣營，盟友維持標準（否則難度越高，盟友也越強）
  function powerMult(s, fid) {
    if (!fid) return 1;
    const own = (rules('power', s, fid) || 1) * (s.morale && s.morale[fid] ? s.morale[fid] : 1);
    if (!s.player) return own;
    const d = diff(s);
    return own * (fid === s.player ? d.playerPower : enemies(s, fid, s.player) ? d.aiPower : 1);
  }

  // ---------- 陣營 ----------
  function active(f) { return !!f && f.alive && !f.dormant && !f.out; }
  function sideOf(s, fid) { const f = fid && s.factions[fid]; return active(f) ? f.side : null; }
  // 尚未參戰（calm）：已經有陣營、照常發展內政，但還不是任何人的敵人或盟友，由事件或 joinWar 正式參戰
  const calm = (s, fid) => !!(fid && s.factions[fid] && s.factions[fid].calm);
  function enemies(s, a, b) { const x = sideOf(s, a), y = sideOf(s, b); return !!x && !!y && x !== y && !calm(s, a) && !calm(s, b); }
  function allied(s, a, b) { const x = sideOf(s, a); return !!x && x === sideOf(s, b) && (a === b || (!calm(s, a) && !calm(s, b))); }
  function sideName(s, side) { return side && s.sides[side] ? s.sides[side] : '中立'; }
  // 中立國參戰
  // force：已經參戰的國家換邊（事件用）。scoreJoin 為 0 時，參戰國帶來的城不算進評等
  function joinWar(s, fid, side, why, force) {
    const f = s.factions[fid], from = active(f) && !f.calm ? f.side : null, counted = !!f && !!f.calm && f.side === side;
    if (!f || !f.alive || f.out || (f.side && !f.dormant && !f.calm && !force) || from === side) return false;
    f.side = side; f.dormant = false; f.calm = false; f.warAt = ymOf(s);
    if (T.war.scoreJoin === 0 && !counted) { const n = citiesOf(s, fid).length; s.start[side] += n; if (from) s.start[from] -= n; }
    for (const c of citiesOf(s, fid)) c.locked = false;
    addLog(s, `${f.name}${from ? '轉而' : ''}加入${sideName(s, side)}參戰${why ? `（${why}）` : ''}！`, 'major', [fid]);
    return true;
  }
  // 小國亡國時的評等：從參戰起撐了幾個月（tuning 的 war.hold：{ 劇本: { 國家: [甲, 乙, 丙] } }）
  function fallRank(s, f) {
    const H = ((T.war.hold || {})[s.scenario] || {})[f.id];
    if (!H) return {};
    const months = f.warAt === undefined ? 0 : ymOf(s) - f.warAt;
    return { months, rank: months >= H[0] ? '甲等' : months >= H[1] ? '乙等' : months >= H[2] ? '丙等' : '丁等' };
  }
  // 退出戰爭：投降或單獨媾和。剩下的城不再參戰（鎖定）；沒有城了，將領投奔盟友繼續作戰
  function leaveWar(s, fid, why) {
    const f = s.factions[fid];
    if (!f || !f.alive || f.out) return;
    addLog(s, why || `${f.name}投降，退出了戰爭。`, 'major', [fid]);
    if (fid !== s.player) rules('scatter', s, f); // 專屬規則可以決定剩下的城歸誰（例：草原部族潰散後，營地併入各方）
    const side = f.side, home = citiesOf(s, fid);
    if (fid === s.player) {
      f.out = true; s.over = Object.assign({ result: 'lose', out: true }, rules('fall', s, f) || fallRank(s, f));
      if (!home.length) for (const g of Object.values(s.generals)) if (g.faction === fid && ['active', 'away'].includes(g.status)) Object.assign(g, { status: 'retired', city: null });
      return;
    }
    if (home.length) {
      f.out = true;
      for (const c of home) c.locked = true;
      for (const g of Object.values(s.generals)) if (g.faction === fid && g.status === 'away') Object.assign(g, { status: 'active', city: home[0].id });
      s.reserve = (s.reserve || []).filter((r) => r.faction !== fid);
      return;
    }
    f.alive = false;
    const host = Object.values(s.factions).filter((x) => active(x) && x.side === side && x.id !== fid).sort((a, b) => citiesOf(s, b.id).length - citiesOf(s, a.id).length)[0];
    for (const g of Object.values(s.generals)) {
      if (g.faction !== fid || !['active', 'away'].includes(g.status)) continue;
      const to = host && citiesOf(s, host.id).sort((a, b) => officers(s, a.id).length - officers(s, b.id).length)[0];
      if (to && !g.ruler) Object.assign(g, { faction: host.id, status: 'active', city: to.id, ruler: false });
      else Object.assign(g, { status: 'retired', city: null, faction: null, ruler: false });
    }
    s.reserve = (s.reserve || []).filter((r) => r.faction !== fid);
  }

  // ---------- 建立 / 查詢 ----------
  function newGame(playerFaction, seed, mode, difficulty) {
    const sc = JSON.parse(JSON.stringify(TK.SCENARIO));
    const s = {
      version: 1, year: sc.year, month: sc.month, seed: (seed === undefined ? Date.now() : seed) | 0, player: playerFaction,
      factions: {}, cities: {}, generals: {}, roads: sc.roads, sea: sc.sea, sides: sc.sides, limit: sc.limit,
      log: [], over: null, mode: mode || 'historical', difficulty: DIFFICULTY[difficulty] ? difficulty : 'normal',
      relations: {}, events_done: {}, flags: Object.assign({}, sc.flags), morale: {}, harvest_mult: 1, pending: [], reserve: [], scenario: sc.id, map: sc.map, step: sc.step,
    };
    for (const f of sc.factions) s.factions[f.id] = Object.assign({ alive: true }, f);
    for (const c of sc.cities) { s.cities[c.id] = c; c.home = c.owner; mixOf(c); }
    for (const g of sc.generals) s.generals[g.id] = Object.assign({ acted: false }, g);
    s.start = { A: sideCities(s, 'A'), B: sideCities(s, 'B'), mine: playerFaction ? citiesOf(s, playerFaction).length : 0 };
    rules('setup', s);
    addLog(s, `${s.year}年，${sc.title}。${sc.desc}`, 'sys');
    return s;
  }

  const adjCache = new WeakMap();
  function neighbors(s, cityId) {
    let adj = adjCache.get(s.roads);
    if (!adj) {
      adj = {};
      for (const [a, b] of s.roads) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
      adjCache.set(s.roads, adj);
    }
    return adj[cityId] || [];
  }
  function citiesOf(s, fid) { return Object.values(s.cities).filter((c) => c.owner === fid); }
  function sideCities(s, side) { return Object.values(s.cities).filter((c) => sideOf(s, c.owner) === side).length; }
  function generalsIn(s, cityId, pred) { return Object.values(s.generals).filter((g) => g.city === cityId && (!pred || pred(g))); }
  function officers(s, cityId) {
    const c = s.cities[cityId];
    return generalsIn(s, cityId, (g) => g.status === 'active' && g.faction === c.owner);
  }
  function factionName(s, fid) { return fid ? s.factions[fid].name : '中立'; }
  function dateStr(s) { return `${s.year}年${s.month}月`; }
  function addLog(s, text, kind, factions) {
    s.log.push({ date: dateStr(s), text, kind: kind || 'info', factions: factions || [] });
    if (s.log.length > 400) s.log.splice(0, s.log.length - 400);
  }
  function isSea(s, a, b) { return (s.sea || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a)); }

  // 可以進攻的目標：相鄰的敵城，以及相鄰盟友城旁邊的敵城（借道盟友領土出擊）。回傳 { 敵城: 出擊地 }
  function reach(s, from) {
    const fid = s.cities[from].owner, out = {};
    if (!sideOf(s, fid)) return out;
    const foe = (id) => { const c = s.cities[id]; return !c.locked && enemies(s, fid, c.owner); };
    for (const n of neighbors(s, from)) if (foe(n)) out[n] = from;
    for (const n of neighbors(s, from)) if (s.cities[n].owner !== fid && allied(s, fid, s.cities[n].owner)) {
      for (const m of neighbors(s, n)) if (foe(m) && (!out[m] || (isSea(s, out[m], m) && !isSea(s, n, m)))) out[m] = n;
    }
    return out;
  }
  // 可以調動到的我方城：經過我方或盟友領土，最多 railRange 段
  function railTo(s, from) {
    const fid = s.cities[from].owner, d = { [from]: 0 }, q = [from], out = [];
    while (q.length) {
      const cur = q.shift();
      if (d[cur] >= T.war.railRange) continue;
      for (const n of neighbors(s, cur)) {
        const c = s.cities[n];
        if (d[n] !== undefined || !(c.owner === fid || allied(s, fid, c.owner))) continue;
        d[n] = d[cur] + 1; q.push(n);
        if (c.owner === fid) out.push(n);
      }
    }
    return out;
  }
  // 可以支援的盟友城（同樣的運輸範圍）
  function aidTo(s, from) {
    const fid = s.cities[from].owner, d = { [from]: 0 }, q = [from], out = [];
    while (q.length) {
      const cur = q.shift();
      if (d[cur] >= T.war.railRange) continue;
      for (const n of neighbors(s, cur)) {
        const c = s.cities[n];
        if (d[n] !== undefined || !(c.owner === fid || allied(s, fid, c.owner))) continue;
        d[n] = d[cur] + 1; q.push(n);
        if (c.owner !== fid) out.push(n);
      }
    }
    return out;
  }
  // 渡海登陸需要的海軍比例（各款可以另訂，例：英國掌握制海權）
  const seaNeed = (s, fid) => rules('seaNavy', s, fid) || T.war.seaNavy;
  // 能不能進攻：中立國不能打；最後一段是海路時（登陸），海軍要帶足
  function attackBlock(s, from, target, units) {
    if (calm(s, s.cities[from].owner)) return `${factionName(s, s.cities[from].owner)}還沒有參戰，不能進攻`;
    if (target.locked || !sideOf(s, target.owner)) return `${target.name}是中立的，不能進攻`;
    if (calm(s, target.owner)) return `${factionName(s, target.owner)}還沒有參戰，不能進攻`;
    const via = reach(s, from)[target.id];
    if (!via) return '無法進攻該城';
    if (isSea(s, via, target.id)) {
      const n = unitsTotal(units || {}), need = seaNeed(s, s.cities[from].owner);
      if (!n || (units.navy || 0) / n < need) return `渡海登陸${target.name}，海軍至少要佔出陣兵力的 ${Math.round(need * 100)}%`;
    }
    return '';
  }

  // ---------- 兵種 ----------
  const UNITS = TH.units;
  const UNIT_KEYS = Object.keys(UNITS);
  const LAND = TH.land || ['inf', 'tank', 'art'];
  const BEATS = TH.counters || { inf: 'art', art: 'tank', tank: 'inf' };
  const FACILITY = Object.assign({ arsenal: '兵工廠', airfield: '機場', port: '港口' }, TH.facility);
  // 衝擊兵種：近代是坦克，拿破崙時代是騎兵；STOPPER 是剋制它的兵種
  const SHOCK = UNITS.cav ? 'cav' : 'tank', STOPPER = Object.keys(BEATS).find((k) => BEATS[k] === SHOCK) || 'art';
  const APT_MULT = T.units.apt;
  function matchup(a, d) {
    if (!BEATS[a] || !BEATS[d] || a === d) return 1;
    return BEATS[a] === d ? T.units.counter : T.units.countered;
  }
  // 這種兵是不是已經發明（例：坦克 1916 年 9 月才出現）
  function unlocked(s, type) { const u = UNITS[type]; return !u.from || !s || ymOf(s) >= ym(u.from[0], u.from[1]); }
  function canDraft(city, type, s) { const u = UNITS[type]; return !!u && (!u.needs || !!city[u.needs]) && unlocked(s, type); }
  function draftWhy(city, type, s) {
    const u = UNITS[type];
    if (!unlocked(s, type)) return `${u.name}要到 ${u.from[0]} 年 ${u.from[1]} 月才能徵`;
    return u.needs && !city[u.needs] ? `${city.name}沒有${FACILITY[u.needs]}，不能徵${u.name}` : '';
  }
  // 兵種適性：資料可指定，否則依能力推得
  function aptitude(g, type) {
    if (!g) return 'C';
    const o = (TK.PEOPLE.aptitude || {})[g.name];
    if (o && o[type]) return o[type];
    if (type === 'inf' || type === 'guard') return g.lead >= 85 || g.war >= 88 ? 'A' : g.lead >= 66 ? 'B' : 'C';
    if (type === SHOCK) return g.war >= 85 || (g.lead >= 85 && g.war >= 72) ? 'A' : g.war >= 68 ? 'B' : 'C';
    if (type === 'air') return g.int >= 85 ? 'A' : g.int >= 70 ? 'B' : 'C';
    if (type === 'navy') return 'C'; // 海軍要專門人才（資料指定）
    return g.int >= 85 ? 'A' : g.int >= 66 || g.lead >= 80 ? 'B' : 'C';
  }
  function defaultMix(c) {
    const r = {};
    for (const [k, u] of Object.entries(UNITS)) { const v = (c.hint && c.hint[k]) || u.start; r[k] = v && (['tank', 'guard'].includes(k) || (k === 'art' && T.units.siege && c.hint) || !u.needs || c[u.needs]) ? v : 0; } // hint：劇本指定的比例（例：1918 年已有坦克；攻城砲隨軍攜帶，不必駐地有工匠營）
    return scaleMix(r, c.troops);
  }
  function emptyUnits() { return Object.fromEntries(UNIT_KEYS.map((k) => [k, 0])); }
  function scaleMix(mix, total) {
    const sum = UNIT_KEYS.reduce((a, k) => a + (mix[k] || 0), 0);
    const out = emptyUnits();
    if (total <= 0) return out;
    if (sum <= 0) { out.inf = total; return out; }
    let acc = 0, big = 'inf';
    for (const k of UNIT_KEYS) {
      out[k] = Math.floor((mix[k] || 0) * total / sum);
      acc += out[k];
      if ((mix[k] || 0) > (mix[big] || 0)) big = k;
    }
    out[big] += total - acc;
    return out;
  }
  function mixOf(c) {
    if (!c.mix) c.mix = defaultMix(c);
    for (const k of UNIT_KEYS) if (!(c.mix[k] >= 0)) c.mix[k] = 0;
    if (unitsTotal(c.mix) !== c.troops) c.mix = scaleMix(c.mix, c.troops);
    return c.mix;
  }
  function addUnits(c, units, train) {
    mixOf(c);
    const n = UNIT_KEYS.reduce((a, k) => a + (units[k] || 0), 0);
    if (n <= 0) return;
    if (train !== undefined) c.train = Math.round((c.train * c.troops + train * n) / (c.troops + n));
    for (const k of UNIT_KEYS) c.mix[k] += units[k] || 0;
    c.troops += n;
  }
  function takeUnits(c, units) {
    mixOf(c);
    for (const k of UNIT_KEYS) { c.mix[k] -= units[k] || 0; c.troops -= units[k] || 0; }
  }
  function unitsTotal(u) { return UNIT_KEYS.reduce((a, k) => a + (u[k] || 0), 0); }
  function unitsFromCmd(c, cmd) {
    mixOf(c);
    if (cmd.units) {
      const u = {};
      for (const k of UNIT_KEYS) { u[k] = Math.floor(cmd.units[k] || 0); if (u[k] < 0 || u[k] > c.mix[k]) return null; }
      return u;
    }
    const n = Math.floor(cmd.troops || 0);
    if (n < 0 || n > c.troops) return null;
    return scaleMix(c.mix, n);
  }
  function fractions(u) { const t = unitsTotal(u) || 1, f = {}; for (const k of UNIT_KEYS) f[k] = (u[k] || 0) / t; return f; }
  function mixName(u) { return UNIT_KEYS.filter((k) => u[k] > 0).map((k) => `${UNITS[k].short}${u[k]}`).join('・') || '無兵'; }
  const isWinter = (s) => s.month === 12 || s.month <= 2;
  // 島嶼戰場另有加權（tuning 的 isle）：海軍與飛機較強，坦克施展不開
  function unitWeight(k, s, city) { return baseWeight(k, s, city) * ((city.isle && T.isle && T.isle[k]) || 1); }
  function baseWeight(k, s, city) {
    const U = T.units;
    if (k === 'air') return U.airPower * (isWinter(s) ? U.airWinter : 1);
    if (k === 'navy') return city.port ? U.navyPort : U.navyInland;
    return U[k + 'Power'] || 1;
  }

  // ---------- 內政 ----------
  const DEV = {
    farm: { label: (TH.labels || {}).farm || '農業', cost: 50, stat: 'pol', key: 'farm' },
    commerce: { label: (TH.labels || {}).commerce || '工業', cost: 50, stat: 'pol', key: 'commerce' },
    order: { label: '安撫', cost: 30, stat: 'cha', key: 'order' },
    defense: { label: '工事', cost: 60, stat: 'lead', key: 'defense' },
    train: { label: '訓練', cost: 0, stat: 'lead', key: 'train' },
  };
  const KEY_LABEL = Object.assign({ farm: '農業', commerce: '工業', defense: '工事', order: '民心', train: '訓練' }, TH.labels);
  function strategistOf(s, fid) {
    const f = fid && s.factions[fid], g = f && f.strategist ? s.generals[f.strategist] : null;
    return g && g.status === 'active' && g.faction === fid && !g.ruler ? g : null;
  }
  function governorOf(s, c) {
    const g = c && c.governor ? s.generals[c.governor] : null;
    return g && g.status === 'active' && g.faction === c.owner && g.city === c.id ? g : null;
  }
  // 每月金收入（工業與人口，受民心影響；佔領地減半；總督依政務加成）
  function goldIncome(c, s) {
    const base = c.commerce * T.economy.commerceGold * (0.5 + c.order / 200) + c.pop / 10000;
    const gov = s ? governorOf(s, c) : null;
    return Math.round(base * (gov ? 1 + gov.pol / 500 : 1) * (c.home && c.home !== c.owner ? T.economy.occupied : 1));
  }
  function upkeep(c) { return Math.floor(c.troops / T.economy.upkeepPer); }
  function troopCap(city) { return Math.max(T.economy.troopCapMin, Math.floor(city.pop * T.economy.troopCapPop)); }
  function maxDraft(s, city, g, type) {
    if (!canDraft(city, type || 'inf', s)) return 0;
    return Math.max(0, Math.min(g.cha * T.economy.draftPerCha, Math.floor(city.gold * 1000 / UNITS[type || 'inf'].cost), Math.floor(city.pop / 5), troopCap(city) - city.troops));
  }
  function tradeQuote(s, city, g) {
    const m = s.month, hm = T.economy.harvestMonth;
    const season = m >= hm && m <= hm + 2 ? T.trade.harvestMult : m >= 3 && m <= 5 ? T.trade.springMult : 1;
    const skill = g ? Math.max(-0.15, Math.min(0.2, (g.pol - 50) * T.trade.polBonus)) : 0;
    return {
      buy: Math.max(1, Math.round(T.trade.buyPrice * season * (1 - skill) * 10) / 10),
      sell: Math.max(1, Math.round(T.trade.sellPrice * season * (1 + skill) * 10) / 10),
      max: Math.floor(city.commerce * T.trade.maxPerCommerce),
      season: season < 1 ? '收成後糧價便宜' : season > 1 ? '青黃不接糧價高' : '糧價平穩',
    };
  }

  // ---------- 指令 ----------
  function ok(msg, battleRes) { return Object.assign({ ok: true, msg }, battleRes ? { battle: battleRes } : {}); }
  function fail(msg) { return { ok: false, msg }; }
  const uniq = (a) => Array.from(new Set(a));

  function exec(s, fid, cmd) {
    if (s.over) return fail('遊戲已結束');
    if (cmd.type === 'diplo') return TK.Diplomacy.exec(s, fid, cmd);
    const city = s.cities[cmd.city];
    if (!city || city.owner !== fid) return fail('不是我方城市');
    let g = null;
    if (cmd.type !== 'appoint') {
      g = s.generals[cmd.general];
      if (!g || g.faction !== fid || g.status !== 'active' || g.city !== city.id) return fail('將領不在此城');
      if (g.acted) return fail(`${g.name}本回合已行動`);
    }
    if (DEV[cmd.type]) {
      const d = DEV[cmd.type];
      if (city.gold < d.cost) return fail('金不足');
      if (city[d.key] >= MAX[d.key]) return fail(`${KEY_LABEL[d.key]}已達上限`);
      city.gold -= d.cost;
      const st = g[d.stat];
      const gain = ['order', 'train'].includes(cmd.type) ? Math.round(st / 20 + rint(s, 1, 4)) : Math.round(st / 10 + rint(s, 0, 5));
      city[d.key] = Math.min(MAX[d.key], city[d.key] + gain);
      g.acted = true;
      return ok(`${g.name}於${city.name}主持${d.label}，${KEY_LABEL[d.key]} +${gain}`);
    }
    // 各款專屬指令（theme.commands）：{ 代號: { exec(s, fid, city, g, cmd) } }
    if (TH.commands && TH.commands[cmd.type]) return TH.commands[cmd.type].exec(s, fid, city, g, cmd);
    const army = () => {
      const list = uniq([g.id].concat(cmd.generals || [])).map((id) => s.generals[id]);
      return list.every((m) => m && m.faction === fid && m.city === city.id && m.status === 'active' && !m.acted) ? list : null;
    };
    switch (cmd.type) {
      case 'draft': {
        const type = UNITS[cmd.unit] ? cmd.unit : 'inf', why = draftWhy(city, type, s);
        if (why) return fail(why);
        const amt = Math.floor(cmd.amount || 0), max = maxDraft(s, city, g, type);
        if (amt < 100) return fail('徵兵數至少 100');
        if (amt > max) return fail(`最多可徵 ${max}`);
        city.gold -= Math.ceil(amt * UNITS[type].cost / 1000);
        city.pop -= amt;
        addUnits(city, { [type]: amt }, 30);
        city.order = Math.max(0, city.order - Math.ceil(amt / 2000));
        g.acted = true;
        return ok(`${g.name}於${city.name}徵募${UNITS[type].name} ${amt}`);
      }
      case 'appoint': {
        const t = cmd.target ? s.generals[cmd.target] : null;
        if (t && (t.faction !== fid || t.status !== 'active')) return fail('找不到將領');
        if (cmd.role === 'strategist') {
          if (t && t.ruler) return fail('元首不能兼任參謀長');
          s.factions[fid].strategist = t ? t.id : null;
          return ok(t ? `任命${t.name}為參謀長` : '解除了參謀長的職務');
        }
        if (cmd.role === 'governor') {
          if (t && t.city !== city.id) return fail('總督必須駐在本城');
          city.governor = t ? t.id : null;
          return ok(t ? `任命${t.name}為${city.name}總督` : `解除了${city.name}總督`);
        }
        return fail('未知的職位');
      }
      case 'trade': {
        if (city.commerce < T.trade.minCommerce) return fail(`${KEY_LABEL.commerce}需達 ${T.trade.minCommerce} 才能交易`);
        const amt = Math.floor(cmd.amount || 0), q = tradeQuote(s, city, g);
        if (amt <= 0 || amt > q.max) return fail(`一次最多交易糧 ${q.max}`);
        if (cmd.mode === 'buy') {
          const cost = Math.ceil(amt * q.buy / 100);
          if (city.gold < cost) return fail('金不足');
          city.gold -= cost; city.food += amt; g.acted = true;
          return ok(`${g.name}在${city.name}以金 ${cost} 買進糧 ${amt}`);
        }
        if (cmd.mode === 'sell') {
          if (city.food < amt) return fail('糧不足');
          const got = Math.floor(amt * q.sell / 100);
          city.food -= amt; city.gold += got; g.acted = true;
          return ok(`${g.name}在${city.name}賣出糧 ${amt}，得金 ${got}`);
        }
        return fail('未知的交易');
      }
      // 移動：我方城之間；支援：把兵、金、糧交給盟友的城（將領留在原地）
      case 'move':
      case 'aid': {
        const dest = s.cities[cmd.dest], aid = cmd.type === 'aid';
        if (!dest || !(aid ? aidTo(s, city.id) : railTo(s, city.id)).includes(dest.id)) return fail('目的地不正確');
        const movers = army();
        if (!movers) return fail('有將領無法移動');
        const units = unitsFromCmd(city, cmd), gold = Math.floor(cmd.gold || 0), food = Math.floor(cmd.food || 0);
        if (!units || gold < 0 || gold > city.gold || food < 0 || food > city.food) return fail('兵、金或糧數量不正確');
        const n = unitsTotal(units);
        if (aid && n + gold + food <= 0) return fail('請選擇要支援的兵、金或糧');
        mixOf(dest); takeUnits(city, units); addUnits(dest, units, city.train);
        city.gold -= gold; dest.gold += gold; city.food -= food; dest.food += food;
        if (aid) { g.acted = true; return ok(`${g.name}從${city.name}支援${factionName(s, dest.owner)}的${dest.name}（兵 ${n}、金 ${gold}、糧 ${food}）`); }
        for (const m of movers) { m.city = dest.id; m.acted = true; }
        return ok(`${movers.map((m) => m.name).join('、')}率兵 ${n} 移動至${dest.name}`);
      }
      case 'attack': {
        const target = s.cities[cmd.target], list = army();
        if (!target || target.owner === fid) return fail('無法進攻該城');
        if (!list) return fail('有將領無法出陣');
        const units = unitsFromCmd(city, cmd);
        if (!units) return fail('兵力不足');
        const block = attackBlock(s, city.id, target, units);
        if (block) return fail(block);
        const troops = unitsTotal(units), foodNeed = Math.ceil(troops / 10);
        if (troops < 1000) return fail('出陣兵力至少 1000');
        if (city.food < foodNeed) return fail(`軍糧不足（需 ${foodNeed}）`);
        city.food -= foodNeed;
        takeUnits(city, units);
        const gens = list; // 人數不限（#79）
        for (const m of gens) m.acted = true;
        const info = { faction: fid, generals: gens, troops, units, train: city.train, from: city.id };
        if (cmd.interactive) return { ok: true, msg: `${g.name}率兵 ${troops} 進攻${target.name}`, live: battleStart(s, info, target.id, { interactive: true }) };
        const res = battle(s, info, target.id);
        return ok(res.summary, res);
      }
      default: return fail('未知指令');
    }
  }

  // ---------- 戰鬥 ----------
  function sideStats(gens) {
    if (!gens.length) return Object.assign({}, NEUTRAL);
    const cmdr = gens.slice().sort((a, b) => b.lead - a.lead)[0];
    return { lead: cmdr.lead, war: Math.max(...gens.map((x) => x.war)), int: Math.max(...gens.map((x) => x.int)), commander: cmdr };
  }
  const ORDERS = {
    normal: { label: '一般', desc: '照常交戰' },
    assault: { label: '突擊', desc: `對敵傷害 ×${T.orders.assault.dealt}，我方損失 ×${T.orders.assault.taken}` },
    hold: { label: '穩守', desc: `我方損失 ×${T.orders.hold.taken}，對敵傷害 ×${T.orders.hold.dealt}` },
    scheme: { label: TXT.feint, desc: TXT.feintDesc || '依謀略施展佯動與欺敵，成功時敵軍大亂；失敗會被反制' },
    retreat: { label: '撤退', desc: '收兵回城，殿後部隊會有些損失' },
  };
  // 戰壕：工事之外的額外防禦；攻方的砲兵與坦克可以抵消一部分
  function trenchMult(city, fA) {
    if (!city.trench) return 1;
    const cut = clamp(1 - (fA ? fA.art * T.war.trenchArt + (fA[SHOCK] || 0) * T.war.trenchTank : 0), T.war.trenchFloor, 1);
    return 1 + city.trench * T.war.trenchDef * cut;
  }

  // 城牆：工事越高守方越強；有 units.siege 的遊戲，攻方的攻城器械越多，城牆越擋不住（例：蒙古的投石機）
  function wallMult(city, fA) {
    const U = T.units, cut = U.siege ? clamp(1 - (fA ? fA.art || 0 : 0) * U.siege, U.siegeFloor, 1) : 1;
    return 1 + city.defense / T.battle.wallPerDefense * cut;
  }

  function battleStart(s, atk, targetId, opts) {
    opts = opts || {};
    const city = s.cities[targetId], defOwner = city.owner;
    const defGens = defOwner ? officers(s, city.id).sort((a, b) => b.lead - a.lead) : []; // 城中將領全部參與防守（#79）
    const A = Object.assign(sideStats(atk.generals), { troops: atk.troops, train: atk.train });
    const D = Object.assign(sideStats(defGens), { troops: city.troops, train: city.train });
    // 參謀長運籌帷幄（不在場略打折扣）
    const stA = strategistOf(s, atk.faction), stD = strategistOf(s, defOwner);
    if (stA) A.int = Math.max(A.int, Math.round(stA.int * 0.9));
    if (stD) D.int = Math.max(D.int, Math.round(stD.int * 0.9));
    const aUnits = Object.assign(emptyUnits(), atk.units || scaleMix({}, atk.troops)), dUnits = Object.assign({}, mixOf(city));
    const fA = fractions(aUnits), fD = fractions(dUnits);
    const land = (f) => { const t = LAND.reduce((a, k) => a + (f[k] || 0), 0) || 1, o = {}; for (const k of LAND) o[k] = (f[k] || 0) / t; return o; };
    const lA = land(fA), lD = land(fD);
    let mA = 0, mD = 0, aptA = 0, aptD = 0, wA = 0, wD = 0;
    for (const a of LAND) for (const d of LAND) { mA += lA[a] * lD[d] * matchup(a, d); mD += lD[d] * lA[a] * matchup(d, a); }
    if (!mA || !mD) { mA = 1; mD = 1; }
    for (const k of UNIT_KEYS) {
      aptA += fA[k] * APT_MULT[aptitude(A.commander, k)];
      aptD += fD[k] * (D.commander ? APT_MULT[aptitude(D.commander, k)] : 1);
      wA += fA[k] * unitWeight(k, s, city);
      wD += fD[k] * unitWeight(k, s, city);
    }
    const tr = trenchMult(city, fA);
    const ctx = {
      city, atk, defOwner, defGens, A, D, aUnits, dUnits, fA, fD, trench: tr,
      bonusA: mA * aptA * (wA || 1) * powerMult(s, atk.faction) * coldMult(s, atk.faction, city, atk.from),
      bonusD: mD * aptD * (wD || 1) * powerMult(s, defOwner) * tr,
      sturdyA: 1 - T.units.infSturdy * fA.inf - T.units.airSturdy * (fA.air || 0), sturdyD: 1 - T.units.infSturdy * fD.inf - T.units.airSturdy * (fD.air || 0),
      A0: A.troops, D0: D.troops, aName: factionName(s, atk.faction), dName: factionName(s, defOwner), parties: [atk.faction, defOwner].filter(Boolean),
      lines: [], round: 0, result: null, schemes: 0, interactive: !!opts.interactive, dueled: false, canDuel: false,
    };
    ctx.aCmd = A.commander ? A.commander.name : '';
    ctx.dCmd = D.commander ? D.commander.name : '守軍';
    ctx.lines.push(`${ctx.aName}（${ctx.aCmd}，${ctx.A0}兵）自${s.cities[atk.from].name}進攻${city.name}（${ctx.dName}，${ctx.dCmd}，${ctx.D0}兵）`);
    if (tr > 1.05) ctx.lines.push(`守軍據守戰壕（防禦 +${Math.round((tr - 1) * 100)}%）`);
    ctx.frames = [{ a: ctx.A0, d: ctx.D0, ev: null }];
    const top = (f) => LAND.filter((k) => UNITS[k]).reduce((b, k) => (f[k] > f[b] ? k : b), 'inf');
    if (mA > 1.06) ctx.lines.push(`兵種相剋：${ctx.aName}的${UNITS[top(fA)].name}佔上風`);
    else if (mD > 1.06) ctx.lines.push(`兵種相剋：守軍的${UNITS[top(fD)].name}佔上風`);
    return ctx;
  }
  // 嚴寒：11～3 月，外國軍隊進攻俄國內地戰力下降
  const coldMonth = (s) => s.month >= 11 || s.month <= 3;
  // field：專屬規則可以依戰場調整攻方戰力（例：離根據地太遠、沒有驛站）
  function coldMult(s, fid, city, from) { return (city.cold && coldMonth(s) && !(s.factions[fid] || {}).hardy ? T.war.coldPower : 1) * (rules('field', s, fid, city, from) || 1); }

  function battleRound(s, ctx, order) {
    if (ctx.result) return [];
    const start = ctx.frames.length;
    order = ORDERS[order] ? order : 'normal';
    const { A, D, city, fA, fD, aName, dName, lines } = ctx;
    if (order === 'retreat') {
      const lost = Math.round(A.troops * T.battle.retreatLoss);
      A.troops -= lost;
      ctx.result = 'retreat';
      lines.push(`${aName}下令撤退，殿後部隊折損 ${lost}`);
      ctx.frames.push({ a: A.troops, d: D.troops, ev: `${aName}撤退！`, kind: 'retreat' });
      return ctx.frames.slice(start);
    }
    const round = ++ctx.round;
    const pow = (x) => x.troops * (0.6 * x.lead + 0.4 * x.war) / 100 * (0.7 + x.train / 100 * 0.6);
    const powA = pow(A) * ctx.bonusA, powD = pow(D) * wallMult(city, fA) * ctx.bonusD;
    let lossD = Math.round(powA * T.battle.lossRate * (0.85 + rand(s) * 0.3) * ctx.sturdyD);
    let lossA = Math.round(powD * T.battle.lossRate * (0.85 + rand(s) * 0.3) * ctx.sturdyA);
    let ev = null, kind = null;
    if (round === 1) {
      const U = T.units, air = isWinter(s) ? U.airWinter : 1, set = (e, k) => { ev = e; kind = k; };
      if (fA.air >= 0.05) { lossD = Math.round(lossD * (1 + fA.air * U.airStrike * air)); set(`${aName}空中轟炸！`, 'air-a'); }
      if (fD.air >= 0.05) { lossA = Math.round(lossA * (1 + fD.air * U.airStrike * air)); set('守軍飛機升空迎擊！', 'air-d'); }
      if (city.port && fA.navy >= 0.1) { lossD = Math.round(lossD * (1 + fA.navy * U.navalGun)); set(`${aName}${TXT.navyA}`, 'navy-a'); }
      if (city.port && fD.navy >= 0.1) { lossA = Math.round(lossA * (1 + fD.navy * U.navalGun)); set(TXT.navyD, 'navy-d'); }
      if (fA.art >= 0.25) { lossD = Math.round(lossD * (1 + fA.art)); set(`${aName}${TXT.volleyA}`, 'volley-a'); }
      if (fD.art >= 0.25) { lossA = Math.round(lossA * (1 + fD.art)); set(TXT.volleyD, 'volley-d'); }
      if (fA[SHOCK] >= 0.15) {
        if (fD[STOPPER] >= (U.shockBlock || 0.35)) { lossA = Math.round(lossA * (U.shockFail || U.tankIntoArt)); set(`${UNITS[SHOCK].name}${TXT.charge}，${TH.chargeFail || '撞上砲兵陣地'}！`, 'charge-fail'); }
        else { lossD = Math.round(lossD * (1 + fA[SHOCK] * 1.2)); set(`${aName}${UNITS[SHOCK].name}${TXT.charge}！`, 'charge'); }
      }
      if (ev) lines.push(ev);
    }
    if (order === 'assault') { lossD = Math.round(lossD * T.orders.assault.dealt); lossA = Math.round(lossA * T.orders.assault.taken); ev = ev || `${aName}全軍突擊！`; kind = kind || 'charge'; }
    else if (order === 'hold') { lossD = Math.round(lossD * T.orders.hold.dealt); lossA = Math.round(lossA * T.orders.hold.taken); ev = ev || `${aName}穩住陣腳`; }
    let schemeA = A.int >= 75 && rand(s) < (A.int - 60) / 200;
    if (order === 'scheme') {
      schemeA = rand(s) < clamp((A.int - 40) / 60 - (D.int - 60) / 200 + (fA[SHOCK] || 0) * (T.units.feint || 0), T.orders.schemeMin, T.orders.schemeMax);
      if (!schemeA) { lossA = Math.round(lossA * T.orders.schemeFail); ev = `${aName}的${TXT.feint}被識破了！`; kind = 'scheme-d'; lines.push(`${aName}${TXT.feint}失敗`); }
    }
    if (schemeA) {
      lossD = Math.round(lossD * (order === 'scheme' ? T.orders.schemeSuccess : T.orders.passiveScheme));
      ev = `${aName}${TXT.feint}得手，守軍陷入混亂`; kind = 'scheme-a';
      if (ctx.schemes++ < 2) lines.push(`${aName}${TXT.feint}得手，${city.name}守軍陷入混亂`);
    }
    if (D.int >= 75 && rand(s) < (D.int - 60) / 200) {
      lossA = Math.round(lossA * T.orders.passiveScheme);
      ev = `${dName}識破意圖並反擊`; kind = 'scheme-d';
      if (ctx.schemes++ < 2) lines.push(`${dName}識破意圖並反擊`);
    }
    A.troops = Math.max(0, A.troops - lossA);
    D.troops = Math.max(0, D.troops - lossD);
    city.defense = Math.max(0, city.defense - rint(s, T.battle.wallWearMin, T.battle.wallWearMax) - Math.round(T.units.artWall * fA.art));
    ctx.frames.push({ a: A.troops, d: D.troops, ev, kind });
    if (D.troops <= 0) ctx.result = 'win';
    else if (A.troops <= 0) ctx.result = 'lose';
    else if (D.troops < ctx.D0 * T.battle.routDefender && D.troops < A.troops * 0.5) { ctx.result = 'win'; D.troops = 0; }
    else if (A.troops < ctx.A0 * T.battle.routAttacker && A.troops < D.troops) ctx.result = 'lose';
    else if (round >= T.battle.maxRounds) { ctx.result = 'lose'; lines.push('久攻不下，撤兵'); }
    return ctx.frames.slice(start);
  }

  function battleEnd(s, ctx) {
    const { city, atk, A, D, lines, aName } = ctx;
    if (!ctx.result) { ctx.result = 'lose'; lines.push('久攻不下，撤兵'); }
    const result = ctx.result === 'win' ? 'win' : 'lose', aLeft = scaleMix(ctx.aUnits, A.troops);
    const last = ctx.frames[ctx.frames.length - 1];
    last.a = A.troops; last.d = D.troops;
    city.troops = D.troops;
    let summary;
    if (result === 'win') {
      conquer(s, city, atk, A, lines, aLeft, ctx.fA);
      summary = `${aName}攻陷了${city.name}！（剩餘 ${A.troops} 兵）`;
    } else {
      mixOf(city);
      const home = s.cities[atk.from];
      if (home.owner === atk.faction) addUnits(home, aLeft, atk.train);
      summary = `${aName}${ctx.result === 'retreat' ? `從${city.name}撤兵` : `進攻${city.name}失敗`}（我損 ${ctx.A0 - A.troops}，敵損 ${ctx.D0 - D.troops}）`;
    }
    lines.push(summary);
    for (const l of lines) addLog(s, l, 'battle', ctx.parties);
    const res = {
      result, retreated: ctx.result === 'retreat', summary, lines, frames: ctx.frames, atkLoss: ctx.A0 - A.troops, defLoss: ctx.D0 - D.troops, city: city.id, from: atk.from,
      atk: { faction: atk.faction, name: aName, commander: ctx.aCmd, generals: atk.generals.map((g) => g.name), troops: ctx.A0, units: ctx.aUnits },
      def: { faction: ctx.defOwner, name: ctx.dName, commander: ctx.dCmd, generals: ctx.defGens.map((g) => g.name), troops: ctx.D0, units: ctx.dUnits },
    };
    // 一座城都不剩：這個國家退出戰爭
    const loser = ctx.defOwner;
    if (result === 'win' && loser && !citiesOf(s, loser).length) leaveWar(s, loser, s.factions[loser].quit || `${factionName(s, loser)}的國土全部淪陷，退出了戰爭。`);
    if (TK.Engine && typeof TK.Engine.onBattle === 'function') TK.Engine.onBattle(res);
    return res;
  }
  function battle(s, atk, targetId) {
    const ctx = battleStart(s, atk, targetId);
    while (!ctx.result) battleRound(s, ctx, 'normal');
    return battleEnd(s, ctx);
  }

  function conquer(s, city, atk, A, lines, aLeft, fA) {
    const old = city.owner, defenders = officers(s, city.id);
    // 電腦盟友收復的城，還給原來的主人；玩家收復的由玩家接管
    let owner = atk.faction;
    if (atk.faction !== s.player && city.home && city.home !== atk.faction && allied(s, atk.faction, city.home)) owner = city.home;
    Object.assign(city, { owner, troops: A.troops, mix: aLeft, train: atk.train, trench: 0, order: city.home === owner ? Math.min(100, city.order + 10) : Math.max(10, city.order - 15) });
    if (owner === atk.faction) {
      for (const g of atk.generals) g.city = city.id;
      // 補給縱隊：從出發城帶上 war.carry 個月的軍糧與軍餉（沒設定就不帶）
      const home = s.cities[atk.from];
      if (T.war.carry && home && home.owner === owner) {
        const f = Math.min(Math.floor(home.food * 0.6), Math.ceil(A.troops / T.economy.foodPer * T.war.carry));
        const pay = Math.min(Math.floor(home.gold * 0.6), Math.ceil(A.troops / T.economy.upkeepPer * T.war.carry));
        home.food -= f; city.food += f; home.gold -= pay; city.gold += pay;
      }
      // 突破：坦克（騎兵）夠多，打下城的部隊當月還能再行動一次
      if (T.war.breakthrough && (fA[SHOCK] || 0) >= T.war.breakthrough) {
        for (const g of atk.generals) g.acted = false;
        lines.push(`${TH.breakText || ''}突破敵陣！部隊這回合還能再行動一次`);
      }
    } else lines.push(`${city.name}交還${factionName(s, owner)}`);
    const escapes = neighbors(s, city.id).filter((id) => s.cities[id].owner === old);
    const others = citiesOf(s, old);
    for (const g of defenders) {
      if (escapes.length && (g.ruler || rand(s) < T.war.escape)) { g.city = pick(s, escapes); lines.push(`${g.name}撤往${s.cities[g.city].name}`); }
      else if (g.ruler && others.length) { g.city = others.sort((a, b) => b.troops - a.troops)[0].id; lines.push(`${g.name}撤往${s.cities[g.city].name}`); }
      else if (others.length) {
        // 被俘：過幾個月經交換回國
        Object.assign(g, { status: 'away', city: null });
        s.reserve.push({ name: g.name, faction: old, at: ymOf(s) + T.war.captiveMonths });
        lines.push(`${g.name}被俘，要 ${T.war.captiveMonths} ${s.step > 1 ? '季' : '個月'}後才能經交換回國`);
      }
    }
  }
  // 元首更替（事件用）：由繼承人接任
  function rulerChange(s, fid, heirName, why, status) {
    const f = s.factions[fid], heir = s.generals[heirName];
    if (!f || !f.alive || !heir || heir.status === 'dead') return;
    const old = s.generals[f.ruler];
    const at = old && old.city;
    if (old) Object.assign(old, { status: status || 'retired', ruler: false, city: null });
    Object.assign(heir, { faction: fid, status: 'active', ruler: true, hidden: false, city: heir.faction === fid && heir.city ? heir.city : at || (citiesOf(s, fid)[0] || {}).id });
    f.ruler = heir.name;
    if (f.strategist === heir.name) f.strategist = null;
    addLog(s, why || `${heir.name}接任${f.name}的領導人。`, 'major', [fid]);
  }

  // ---------- 回合結算 ----------
  function endTurn(s) {
    if (s.over) return [];
    const order = Object.keys(s.factions).filter((id) => id !== s.player && active(s.factions[id]));
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const fid of order) { if (active(s.factions[fid]) && !s.over) TK.AI.run(s, fid); checkEnd(s); }
    monthEnd(s);
    // news：專屬規則在月底產生的消息（例：新州加入聯邦），排在歷史事件之前演出
    const news = s.news || []; delete s.news;
    const fired = news.concat(TK.Events ? TK.Events.run(s) : []);
    checkEnd(s);
    return fired;
  }

  const cityNames = (s, ids) => ids.map((id) => s.cities[id].name).join('、');
  // 失守就會投降的城：core 全部失守，或 lifeline 任一組全部失守（例：島嶼防衛圈）。回傳失守的那一組
  function lostCore(s, f) {
    return [f.core].concat(f.lifeline || []).find((set) => set.every((id) => s.cities[id].owner !== f.id && enemies(s, f.id, s.cities[id].owner))) || null;
  }

  function warTick(s) {
    const W = T.war, now = ymOf(s), sc = TK.scenarioById(s.scenario);
    // 沒有歷史事件的自由模式：到了劇本的開戰月份（peace），各國自動參戰
    if (s.mode !== 'historical' && sc && sc.peace && now >= ym(...sc.peace)) for (const f of Object.values(s.factions)) if (f.calm && f.alive) joinWar(s, f.id, f.side);
    // 戰壕：接敵的城每月加深，脫離前線就慢慢荒廢
    const dig = W.trenchMax && now >= ym(...W.trenchFrom);
    for (const c of Object.values(s.cities)) {
      if (!sideOf(s, c.owner)) continue;
      const front = neighbors(s, c.id).some((n) => enemies(s, c.owner, s.cities[n].owner));
      if (front && dig) c.trench = Math.min(W.trenchMax, (c.trench || 0) + 1);
      else if (!front && c.trench) c.trench -= 1;
      // 嚴寒：外國佔領軍在俄國內地過冬的損耗
      if (c.cold && (coldMonth(s) || W.supplyLoss) && !s.factions[c.owner].hardy) {
        const lost = Math.round(c.troops * (coldMonth(s) ? W.coldLoss : W.supplyLoss));
        c.troops -= lost; mixOf(c);
        if (c.owner === s.player && lost) addLog(s, `${c.name}${coldMonth(s) ? '天寒地凍，凍傷與疾病' : '補給不繼，飢餓與疾病'}折損 ${lost} 兵`, 'warn', [c.owner]);
      }
    }
    // 核心城市全部淪陷滿幾個月，國家投降
    for (const f of Object.values(s.factions)) {
      if (!active(f) || !f.core || !f.core.length) continue;
      const lost = lostCore(s, f);
      f.lost = lost ? (f.lost || 0) + 1 : 0;
      if (f.lost === 1) addLog(s, `${f.name}的${cityNames(s, lost)}淪陷！${W.capitulate} ${s.step > 1 ? '季' : '個月'}內不能收復，就會${f.quitTo || '投降'}。`, 'major', [f.id]);
      if (f.lost > W.capitulate) leaveWar(s, f.id, f.quit);
    }
    // 被俘將領交換回國；預定到任的將領報到
    for (const r of s.reserve.filter((x) => x.at <= now)) {
      const g = s.generals[r.name], home = citiesOf(s, r.faction).filter((c) => !c.locked);
      if (!g || g.status !== 'away' || !home.length) continue;
      const cap = home.find((c) => c.id === (s.factions[r.faction].core || [])[0]) || home[0];
      Object.assign(g, { status: 'active', city: cap.id, acted: false });
      addLog(s, `${g.name}經交換回國，抵達${cap.name}。`, 'info', [r.faction]);
    }
    s.reserve = s.reserve.filter((x) => x.at > now);
    // 沒有元首在位（例：元首被俘）時由聲望最高者代理
    for (const f of Object.values(s.factions)) {
      if (!active(f)) continue;
      const r = s.generals[f.ruler];
      if (r && r.faction === f.id && r.status !== 'dead' && r.status !== 'retired') continue;
      const heir = Object.values(s.generals).filter((g) => g.faction === f.id && g.status === 'active').sort((a, b) => b.cha - a.cha)[0];
      if (heir) { heir.ruler = true; f.ruler = heir.name; }
    }
    rules('tick', s);
  }

  function monthEnd(s) {
    warTick(s);
    for (const c of Object.values(s.cities)) {
      if (!sideOf(s, c.owner)) continue; // 中立國不結算
      const mult = incomeMult(s, c.owner), E1 = T.economy;
      c.gold += Math.round(goldIncome(c, s) * mult);
      const gov = governorOf(s, c);
      if (gov && gov.cha >= 60 && c.order < 100) c.order += 1;
      if (monthHit(s, E1.harvestMonth)) {
        const harvest = Math.round(c.farm * E1.harvestPerFarm * (0.5 + c.order / 200) * s.harvest_mult);
        c.food += harvest;
        if (c.owner === s.player) addLog(s, `${c.name}收成，得糧 ${harvest}`, 'info', [c.owner]);
      }
      const pay = upkeep(c);
      if (c.gold >= pay) c.gold -= pay;
      else {
        const left = Math.round(c.troops * E1.desertUnpaid);
        c.gold = 0; c.troops -= left;
        addLog(s, `${c.name}欠餉，${left} 兵逃散`, 'warn', [c.owner]);
      }
      c.food -= Math.ceil(c.troops / E1.foodPer);
      if (c.food < 0) {
        const lost = Math.round(c.troops * E1.desertStarve);
        c.food = 0; c.troops -= lost; c.order = Math.max(0, c.order - 5);
        addLog(s, `${c.name}缺糧，${lost} 兵逃散`, 'warn', [c.owner]);
      }
      mixOf(c);
      c.pop = Math.max(10000, Math.round(c.pop * (1 + (c.order - 40) / 20000)));
      if (c.train > 50 && c.troops > 0 && rand(s) < 0.3) c.train -= 1;
    }
    if (monthHit(s, T.economy.harvestMonth)) s.harvest_mult = 1;
    if (TK.Diplomacy) TK.Diplomacy.monthTick(s);
    for (const g of Object.values(s.generals)) g.acted = false;
    s.month += stepOf(s);
    if (s.month > 12) { s.month -= 12; s.year += 1; }
  }

  // 劇本交代給玩家的任務（goals）：每座城現在是不是在我方陣營手上；沒有任務就是 null
  function goalsOf(s) {
    const list = ((TK.scenarioById(s.scenario) || {}).goals || {})[s.player];
    return list ? list.split(' ').filter((id) => s.cities[id]).map((id) => ({ id, held: s.cities[id].owner === s.player || allied(s, s.cities[id].owner, s.player) })) : null;
  }
  // 結算：依陣營的消長與自己國家的得失評等。打滿 50 分是維持開戰時的局面
  function settle(s, kind) {
    const side = s.factions[s.player].side, foe = side === 'A' ? 'B' : 'A', W = T.war;
    const mine = citiesOf(s, s.player).length, now = { us: sideCities(s, side), them: sideCities(s, foe) };
    const out = Object.values(s.factions).filter((f) => f.side === foe && (f.out || !f.alive)).length; // 已經退出戰爭的敵國
    const own = rules('score', s, s.player); // 專屬規則可以自訂分數（例：守住家園的比例）
    const score = own !== undefined ? own : Math.round(50 + (now.us - s.start[side]) * W.scoreSide + (mine - s.start.mine) * W.scoreMine + out * (W.scoreOut || 0));
    // 評等門檻可以依劇本與陣營另訂（tuning 的 war.ranks：處境較難的一方門檻較低）
    const R = ((W.ranks || {})[s.scenario] || {})[side] || [W.rankA, W.rankB, W.rankC];
    const g = goalsOf(s), left = g && g.filter((x) => !x.held).length;
    const rank = g ? ['甲等', '乙等', '丙等'][left] || '丁等' : kind === 'win' || score >= R[0] ? '甲等' : score >= R[1] ? '乙等' : score >= R[2] ? '丙等' : '丁等';
    s.over = { result: kind === 'win' ? 'win' : 'end', kind, score, rank, cities: mine, start: s.start.mine, side, us: now.us, them: now.them };
    if (g) s.over.goals = g;
    return s.over;
  }
  function checkEnd(s) {
    if (s.over) return s.over;
    const open = !!(TK.scenarioById(s.scenario) || {}).open; // 不以打敗對方為目標的劇本：美國一方只看期限
    const majors = (side) => Object.values(s.factions).filter((f) => f.major && f.side === side);
    const beaten = (side) => majors(side).length && majors(side).every((f) => !f.alive || f.out);
    if (s.player) {
      const me = s.factions[s.player];
      if (!me.alive || me.out) { s.over = { result: 'lose' }; return s.over; }
      const foe = me.side === 'A' ? 'B' : 'A';
      if (beaten(foe) && !(open && me.side === 'A')) { settle(s, 'win'); addLog(s, `${sideName(s, foe)}的主要國家全部投降，${sideName(s, me.side)}贏得了戰爭！`, 'major', [s.player]); return s.over; }
    } else for (const side of open ? ['A'] : ['A', 'B']) if (beaten(side)) { s.over = { result: 'unified', side: side === 'A' ? 'B' : 'A' }; return s.over; }
    if (s.limit && ymOf(s) >= ym(...s.limit)) {
      if (!s.player) { s.over = { result: 'limit' }; return s.over; }
      settle(s, 'limit');
      addLog(s, `雙方停戰。${s.factions[s.player].name}握有 ${s.over.cities} 城，評等：${s.over.rank}。`, 'major', [s.player]);
    }
    return s.over;
  }

  function powerOf(s, fid) {
    const cs = citiesOf(s, fid), sum = (k) => cs.reduce((a, c) => a + c[k], 0);
    return { cities: cs.length, troops: sum('troops'), gold: sum('gold'), food: sum('food'), generals: Object.values(s.generals).filter((g) => g.faction === fid && g.status === 'active').length };
  }

  TK.Engine = {
    MAX, DEV, KEY_LABEL, ORDERS, UNITS, UNIT_KEYS, LAND, BEATS, FACILITY, APT_MULT, DIFFICULTY, diff,
    rand, rint, pick, clamp, ymOf, ym, stepOf, monthHit, newGame, exec, endTurn, monthEnd, checkEnd, settle, goalsOf, warTick,
    active, sideOf, calm, rulesOf, lostCore, cityNames, enemies, allied, sideName, joinWar, leaveWar, rulerChange, reach, railTo, aidTo, attackBlock, seaNeed, isSea,
    neighbors, citiesOf, sideCities, generalsIn, officers, factionName, dateStr, addLog, powerOf,
    battle, battleStart, battleRound, battleEnd, trenchMult, wallMult, conquer, coldMult, coldMonth, powerMult, incomeMult,
    matchup, unlocked, canDraft, draftWhy, aptitude, emptyUnits, unitWeight, mixOf, scaleMix, addUnits, takeUnits, unitsTotal, mixName, fractions,
    troopCap, goldIncome, upkeep, maxDraft, tradeQuote, strategistOf, governorOf,
  };
})(globalThis.TK = globalThis.TK || {});
