/* 遊戲核心：狀態、指令、戰鬥、回合結算。不碰 DOM，可在 Node 中測試。 */
(function (TK) {
  'use strict';

  const MAX = { farm: 999, commerce: 999, defense: 999, order: 100, train: 100 };
  const NEUTRAL = { lead: 45, war: 45, int: 40 };
  const FREE_STATS = { name: '守軍' };
  const T = TK.TUNING; // 手感數值表（js/tuning.js）

  // ---------- 亂數（可存檔、可重現） ----------
  function rand(s) {
    let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rint(s, a, b) { return a + Math.floor(rand(s) * (b - a + 1)); }

  // 一騎討：雙方體力 100，輪流出招；武力高者命中率與傷害較高。回傳每一招的紀錄供動畫播放。
  function duel(s, a, d) {
    let hpA = 100, hpD = 100;
    const bouts = [];
    for (let n = 0; n < 12 && hpA > 0 && hpD > 0; n++) {
      const who = n % 2 === 0 ? 'a' : 'd';
      const me = who === 'a' ? a : d, foe = who === 'a' ? d : a;
      const mw = me.war + ((skillOf(me) || {}).duel || 0), fw = foe.war + ((skillOf(foe) || {}).duel || 0);
      const X = T.duel;
      const hitP = Math.min(X.hitMax, Math.max(X.hitMin, X.hitBase + (mw - fw) / X.hitDiv));
      let dmg = 0, crit = false;
      if (rand(s) < hitP) {
        // 傷害：基礎＋武力加成＋亂數（亂數大，武力相近時才有懸念）
        dmg = Math.max(6, Math.round(X.dmgBase + (mw - 60) * X.dmgWar + rint(s, 0, X.dmgRand)));
        if (rand(s) < X.critBase) { dmg = Math.round(dmg * X.critMult); crit = true; }
      }
      if (who === 'a') hpD = Math.max(0, hpD - dmg); else hpA = Math.max(0, hpA - dmg);
      bouts.push({ who, dmg, crit, hpA, hpD });
    }
    const winner = hpD <= 0 ? 'a' : hpA <= 0 ? 'd' : (hpA >= hpD ? 'a' : 'd');
    return { winner, bouts };
  }
  // 多人連線：s.humans 列出所有由真人操作的勢力（房主是 s.player）；斷線的玩家會被移出，改由電腦代管
  function isHuman(s, fid) { return !!fid && (fid === s.player || (s.humans || []).includes(fid)); }
  // 單挑用的武力（含特技加成），給 3D 親自出戰換算對手強弱
  function duelPower(g) { return g.war + ((skillOf(g) || {}).duel || 0); }
  function pick(s, arr) { return arr[Math.floor(rand(s) * arr.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---------- 建立 / 查詢 ----------
  // 難易度：容易、中等、困難
  // 說明文字依數值自動產生，改 tuning.js 時不用另外改說明
  function diffDesc(d) {
    const p = [];
    if (d.playerIncome !== 1) p.push(`玩家收入 ×${d.playerIncome}`);
    if (d.playerPower !== 1) p.push(`玩家戰力 ×${d.playerPower}`);
    if (d.aiIncome !== 1) p.push(`電腦收入 ×${d.aiIncome}`);
    if (d.aiPower !== 1) p.push(`電腦戰力 ×${d.aiPower}`);
    if (d.aiAggro > 1) p.push('電腦出兵保守'); else if (d.aiAggro < 1) p.push('電腦出兵積極');
    if (d.recruit > 0) p.push('登用較容易');
    return p.join('、') || '標準規則';
  }
  const DIFFICULTY = {};
  for (const [k, d] of Object.entries(T.difficulty)) DIFFICULTY[k] = Object.assign({ desc: diffDesc(d) }, d);
  function diff(s) { return DIFFICULTY[(s && s.difficulty) || 'normal'] || DIFFICULTY.normal; }
  function incomeMult(s, fid) { if (!fid) return 1; const d = diff(s); return fid === s.player ? d.playerIncome : d.aiIncome; }
  function powerMult(s, fid) { if (!fid || !s.player) return 1; const d = diff(s); return fid === s.player ? d.playerPower : d.aiPower; }

  function newGame(playerFaction, seed, mode, difficulty) {
    const sc = JSON.parse(JSON.stringify(TK.SCENARIO));
    const s = {
      version: 1,
      year: sc.year,
      month: sc.month,
      seed: (seed === undefined ? Date.now() : seed) | 0,
      player: playerFaction,
      factions: {},
      cities: {},
      generals: {},
      roads: sc.roads,
      log: [],
      over: null,
      mode: mode || 'historical',
      difficulty: DIFFICULTY[difficulty] ? difficulty : 'normal',
      relations: {},
      events_done: {},
      harvest_mult: 1,
      pending: [],
      scenario: sc.id || '190',
      stats: { startYear: sc.year, startMonth: sc.month, peakCities: 0 },
      // 漢獻帝：劇本設定天子所在城（沒有寫就是已禪讓或尚未登場）
      emperor: sc.emperor ? Object.assign({ edictAt: {} }, sc.emperor) : null,
    };
    for (const f of sc.factions) s.factions[f.id] = Object.assign({ alive: true }, f);
    for (const c of sc.cities) { s.cities[c.id] = c; mixOf(c); }
    for (const g of sc.generals) s.generals[g.id] = Object.assign({ acted: false, formerFaction: null, skill: (TK.SKILL_OF || {})[g.name] || null }, g);
    // 寶物：依劇本分給持有人，沒人持有的留在城中
    if (TK.Treasures) { TK.Treasures.place(s, sc.id || '190', sc.year); s.itemsSet = true; }
    // 開局各勢力自動任命軍師（智略最高的非君主武將），新手一開始就有勝算估計與獻策
    for (const f of Object.values(s.factions)) {
      if (f.strategist) continue;
      const best = Object.values(s.generals).filter((g) => g.faction === f.id && g.status === 'active' && !g.ruler).sort((a, b) => b.int - a.int)[0];
      if (best) f.strategist = best.id;
    }
    // 開局各城自動任命太守：君主在城就由君主兼任，否則用政務最高的武將（玩家之後可在「任命」更換）
    for (const c of Object.values(s.cities)) {
      if (!c.owner || c.governor) continue;
      const here = Object.values(s.generals).filter((g) => g.faction === c.owner && g.status === 'active' && g.city === c.id);
      const best = here.find((g) => g.ruler) || here.sort((x, y) => y.pol - x.pol)[0];
      if (best) c.governor = best.id;
    }
    for (const [a, b, st, months] of sc.relations || []) {
      if (TK.Diplomacy && s.factions[a] && s.factions[b]) TK.Diplomacy.setState(s, a, b, st, months || (st === 'truce' ? 12 : 0));
    }
    // 霸業里程碑：開局就已達成的不再發獎勵（避免武將減少後才跳出「麾下武將 10 人」）
    if (TK.Hegemony && playerFaction && s.factions[playerFaction]) {
      s.hegemony = s.hegemony || {};
      for (const m of TK.Hegemony.milestones(s)) if (TK.Hegemony.progress(s, playerFaction, m) >= m.n) s.hegemony[m.id] = -1;
    }
    addLog(s, sc.id && sc.id !== '190' ? `${s.year}年，${sc.title}。${sc.desc}` : `${s.year}年，天下大亂，群雄並起。`, 'sys');
    return s;
  }

  const adjCache = new WeakMap();
  function neighbors(s, cityId) {
    let adj = adjCache.get(s.roads);
    if (!adj) {
      adj = {};
      for (const [a, b] of s.roads) {
        (adj[a] = adj[a] || []).push(b);
        (adj[b] = adj[b] || []).push(a);
      }
      adjCache.set(s.roads, adj);
    }
    return adj[cityId] || [];
  }
  function citiesOf(s, fid) { return Object.values(s.cities).filter((c) => c.owner === fid); }
  function generalsIn(s, cityId, pred) {
    return Object.values(s.generals).filter((g) => g.city === cityId && (!pred || pred(g)));
  }
  function officers(s, cityId) {
    const c = s.cities[cityId];
    return generalsIn(s, cityId, (g) => g.status === 'active' && g.faction === c.owner);
  }
  function factionName(s, fid) { return fid ? s.factions[fid].name : '無主勢力'; }
  function dateStr(s) { return `${s.year}年${s.month}月`; }
  function addLog(s, text, kind, factions) {
    s.log.push({ date: dateStr(s), text, kind: kind || 'info', factions: factions || [] });
    if (s.log.length > 400) s.log.splice(0, s.log.length - 400);
  }

  // ---------- 兵種 ----------
  // 槍剋騎、騎剋弩、弩剋槍。cost＝每 1000 兵所需金
  const UNITS = {
    spear: { name: '槍兵', short: '槍', cost: 100, desc: '陣型穩固、損失較少，剋制騎兵' },
    cav: { name: '騎兵', short: '騎', cost: 200, desc: '進攻時衝鋒加成，剋制弩兵' },
    xbow: { name: '弩兵', short: '弩', cost: 150, desc: '守城時加成、首輪齊射，剋制槍兵' },
  };
  const UNIT_KEYS = ['spear', 'cav', 'xbow'];
  const BEATS = { spear: 'cav', cav: 'xbow', xbow: 'spear' };
  const APT_MULT = T.units.apt;

  function matchup(a, d) { return a === d ? 1 : BEATS[a] === d ? T.units.counter : T.units.countered; }

  // 武將兵種適性：劇本可指定，否則依能力推得
  function aptitude(g, type) {
    if (!g) return 'C';
    const o = (TK.SCENARIO.aptitude || {})[g.name];
    if (o && o[type]) return o[type];
    if (type === 'spear') return g.lead >= 85 || g.war >= 88 ? 'A' : g.lead >= 68 ? 'B' : 'C';
    if (type === 'cav') return g.war >= 85 ? 'A' : g.war >= 70 ? 'B' : 'C';
    return g.int >= 85 ? 'A' : g.int >= 68 || g.lead >= 80 ? 'B' : 'C';
  }

  const FACTION_MIX = {
    ma: { spear: 0.3, cav: 0.5, xbow: 0.2 }, gongsun: { spear: 0.3, cav: 0.5, xbow: 0.2 }, dong: { spear: 0.35, cav: 0.45, xbow: 0.2 },
    sun: { spear: 0.4, cav: 0.15, xbow: 0.45 }, liubiao: { spear: 0.4, cav: 0.15, xbow: 0.45 },
  };
  function defaultMix(c) {
    const r = !c.owner ? { spear: 0.55, cav: 0.1, xbow: 0.35 } : FACTION_MIX[c.owner] || { spear: 0.45, cav: 0.25, xbow: 0.3 };
    const m = { spear: Math.floor(c.troops * r.spear), cav: Math.floor(c.troops * r.cav), xbow: 0 };
    m.xbow = c.troops - m.spear - m.cav;
    return m;
  }
  // 依比例分配 total，回傳整數且總和精確
  function scaleMix(mix, total) {
    const sum = UNIT_KEYS.reduce((a, k) => a + (mix[k] || 0), 0);
    const out = { spear: 0, cav: 0, xbow: 0 };
    if (total <= 0) return out;
    if (sum <= 0) { out.spear = total; return out; }
    let acc = 0, big = 'spear';
    for (const k of UNIT_KEYS) {
      out[k] = Math.floor((mix[k] || 0) * total / sum);
      acc += out[k];
      if ((mix[k] || 0) > (mix[big] || 0)) big = k;
    }
    out[big] += total - acc;
    return out;
  }
  // 取得城市兵種組成；troops 為準，組成不一致時依比例校正
  function mixOf(c) {
    if (!c.mix) c.mix = defaultMix(c);
    const sum = c.mix.spear + c.mix.cav + c.mix.xbow;
    if (sum !== c.troops) c.mix = scaleMix(c.mix, c.troops);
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
  // 指令可給 units（分兵種）或 troops（依城內比例）
  function unitsFromCmd(c, cmd) {
    mixOf(c);
    if (cmd.units) {
      const u = {};
      for (const k of UNIT_KEYS) {
        u[k] = Math.floor(cmd.units[k] || 0);
        if (u[k] < 0 || u[k] > c.mix[k]) return null;
      }
      return u;
    }
    const n = Math.floor(cmd.troops || 0);
    if (n < 0 || n > c.troops) return null;
    return scaleMix(c.mix, n);
  }
  function fractions(u) {
    const t = unitsTotal(u) || 1;
    return { spear: (u.spear || 0) / t, cav: (u.cav || 0) / t, xbow: (u.xbow || 0) / t };
  }
  function mixName(u) {
    return UNIT_KEYS.filter((k) => u[k] > 0).map((k) => `${UNITS[k].short}${u[k]}`).join('・') || '無兵';
  }

  // ---------- 指令 ----------
  const DEV = {
    farm: { label: '開墾', cost: 50, stat: 'pol', key: 'farm' },
    commerce: { label: '商業', cost: 50, stat: 'pol', key: 'commerce' },
    defense: { label: '築城', cost: 60, stat: 'lead', key: 'defense' },
    order: { label: '巡察', cost: 30, stat: 'cha', key: 'order' },
    train: { label: '訓練', cost: 0, stat: 'lead', key: 'train' },
  };

  // 官職：軍師（勢力）與太守（城），人已離開或不在職位上就視為空缺
  function strategistOf(s, fid) {
    const f = fid && s.factions[fid];
    const g = f && f.strategist ? s.generals[f.strategist] : null;
    return g && g.status === 'active' && g.faction === fid && !g.ruler ? g : null;
  }
  function governorOf(s, c) {
    const g = c && c.governor ? s.generals[c.governor] : null;
    return g && g.status === 'active' && g.faction === c.owner && g.city === c.id ? g : null;
  }
  // 每月金收入（商業與人口，受民心影響；太守依政務加成）與軍餉（每 250 兵 1 金）
  function goldIncome(c, s) {
    const base = c.commerce * T.economy.commerceGold * (0.5 + c.order / 200) + c.pop / 10000;
    const gov = s ? governorOf(s, c) : null;
    return Math.round(base * (gov ? 1 + gov.pol / 500 : 1));
  }
  function upkeep(c) { return Math.floor(c.troops / T.economy.upkeepPer); }
  // 一城可養的兵力上限：人口的 12%（至少 15000）
  function troopCap(city) { return Math.max(T.economy.troopCapMin, Math.floor(city.pop * T.economy.troopCapPop)); }
  function maxDraft(s, city, g, type) {
    const cost = UNITS[type || 'spear'].cost;
    return Math.max(0, Math.min(g.cha * 100, Math.floor(city.gold * 1000 / cost), Math.floor(city.pop / 5), troopCap(city) - city.troops));
  }

  // 交易報價：每 100 糧的買價與賣價（金），以及單次上限
  function tradeQuote(s, city, g) {
    const m = s.month;
    const season = m >= 7 && m <= 9 ? T.trade.harvestMult : m >= 3 && m <= 5 ? T.trade.springMult : 1;
    const skill = g ? Math.max(-0.15, Math.min(0.2, (g.pol - 50) * T.trade.polBonus)) : 0;
    return {
      buy: Math.max(1, Math.round(T.trade.buyPrice * season * (1 - skill) * 10) / 10),
      sell: Math.max(1, Math.round(T.trade.sellPrice * season * (1 + skill) * 10) / 10),
      max: Math.floor(city.commerce * T.trade.maxPerCommerce),
      season: season < 1 ? '秋收後糧價便宜' : season > 1 ? '青黃不接糧價高' : '糧價平穩',
    };
  }

  function recruitChance(s, g, target) {
    if (target.ruler) return 0;
    const bonus = (g.faction === s.player ? diff(s).recruit : 0) + ((skillOf(g) || {}).recruit || 0) + (TK.Hegemony ? TK.Hegemony.recruitBonus(s, g.faction) : 0) + (TK.Emperor ? TK.Emperor.recruitBonus(s, g.faction) : 0);
    if (target.status === 'free') return clamp(T.recruit.freeBase + (g.cha / 100) * T.recruit.freeCha + bonus, 0, T.recruit.freeMax);
    if (target.status === 'active') return poachChance(s, g, target);
    if (target.status === 'prisoner') return clamp(T.recruit.prisonerBase + (g.cha / 100) * T.recruit.prisonerCha - (target.loyalty - 50) / 200, 0.02, T.recruit.prisonerMax);
    return 0;
  }

  // ---------- 戰績（只記玩家；多人連線時其他真人記在 s.mp.stats）----------
  function statBox(s, fid) {
    if (!s.player || !fid) return null;
    if (fid === s.player) return s.stats || (s.stats = { startYear: s.year, startMonth: s.month, peakCities: 0, partial: true });
    if (!s.mp || !(s.mp.humans || []).includes(fid)) return null;
    const all = s.mp.stats || (s.mp.stats = {}), own = s.stats || {};
    return all[fid] || (all[fid] = { startYear: own.startYear || s.year, startMonth: own.startMonth || s.month, peakCities: 0 });
  }
  function stat(s, fid, key, n) {
    const box = statBox(s, fid);
    if (box) box[key] = (box[key] || 0) + (n === undefined ? 1 : n);
  }
  // 這一局由真人玩的勢力（單機只有玩家；多人連線含暫時離線的人）
  function playersOf(s) { return s.mp ? [...new Set([s.player, ...(s.mp.humans || [])])].filter(Boolean) : s.player ? [s.player] : []; }
  // 結局報告：經過時間、戰績、評價（統一越快越高；困難加一級、容易減一級）
  function report(s) {
    const st = s.stats || {}, R = T.record;
    const months = Math.max(0, (s.year - (st.startYear || s.year)) * 12 + (s.month - (st.startMonth || s.month)));
    const years = months / 12;
    const won = !!(s.over && s.over.result === 'win');
    const peak = Math.max(st.peakCities || 0, s.player ? citiesOf(s, s.player).length : 0);
    const GRADES = ['S', 'A', 'B', 'C', 'D'];
    let g;
    if (won) { g = R.gradeYears.findIndex((y) => years <= y); if (g < 0) g = R.gradeYears.length; }
    else g = peak >= R.losePeak ? 3 : 4;
    g += s.difficulty === 'hard' ? -1 : s.difficulty === 'easy' ? 1 : 0;
    g = clamp(g, 0, GRADES.length - 1);
    const n = (k) => st[k] || 0;
    return {
      won, months, years, peak, grade: GRADES[g], partial: !!st.partial,
      battlesWon: n('atkWin') + n('defWin'), battlesLost: n('atkLose') + n('defLose'),
      atkWin: n('atkWin'), defWin: n('defWin'), duelWin: n('duelWin'), duelLose: n('duelLose'), recruited: n('recruited'), kills: n('kills'),
      generals: s.player ? Object.values(s.generals).filter((x) => x.faction === s.player && x.status === 'active').length : 0,
    };
  }

  // 舊存檔補上新欄位
  function ensure(s) {
    if (!s.relations) s.relations = {};
    if (!s.events_done) s.events_done = {};
    if (!s.pending) s.pending = [];
    if (!s.mode) s.mode = 'historical';
    if (!s.difficulty) s.difficulty = 'normal';
    if (!s.harvest_mult) s.harvest_mult = 1;
    if (!s.scenario) s.scenario = '190';
    // 舊存檔沒有天子：依劇本補上（已禪讓的劇本為 null）
    if (s.emperor === undefined) {
      const sc = TK.scenarioById ? TK.scenarioById(s.scenario || '190') : null;
      s.emperor = sc && sc.emperor ? Object.assign({ edictAt: {} }, sc.emperor) : null;
    }
    // 舊存檔沒有戰績：從現在開始記
    if (!s.stats) s.stats = { startYear: s.year, startMonth: s.month, peakCities: 0, partial: true };
    // 舊存檔沒有特技欄位
    if (!s.skillsSet) { for (const g of Object.values(s.generals)) if (g.skill === undefined) g.skill = (TK.SKILL_OF || {})[g.name] || null; s.skillsSet = true; }
    // 舊存檔沒有寶物
    if (TK.Treasures) TK.Treasures.ensure(s);
  }

  // 回傳 {ok, msg}
  function exec(s, fid, cmd) {
    if (s.over) return fail('遊戲已結束');
    ensure(s);
    if (cmd.type === 'diplo') return TK.Diplomacy.exec(s, fid, cmd);
    if (cmd.type === 'respond') return TK.Diplomacy.answer(s, fid, cmd);
    // 霸業：晉爵（在都城）、遷都（遷到 cmd.city）
    // 天子：勅命、迎奉
    if (cmd.type === 'edict' || cmd.type === 'welcome') {
      if (!TK.Emperor) return fail('未知指令');
      const r = cmd.type === 'edict' ? TK.Emperor.edict(s, fid, cmd.kind, cmd.target) : TK.Emperor.welcome(s, fid);
      return r.ok ? Object.assign({ ok: true }, r) : fail(r.msg);
    }
    if (cmd.type === 'promote' || cmd.type === 'capital') {
      if (!TK.Hegemony) return fail('未知指令');
      const r = cmd.type === 'promote' ? TK.Hegemony.promote(s, fid) : TK.Hegemony.moveCapital(s, fid, cmd.city);
      return r.ok ? Object.assign({ ok: true }, r) : fail(r.msg);
    }
    const city = s.cities[cmd.city];
    if (!city || city.owner !== fid) return fail('不是我方城市');
    let g = null;
    const needsExec = !['reward', 'release', 'execute', 'appoint', 'feast'].includes(cmd.type);
    if (needsExec) {
      g = s.generals[cmd.general];
      if (!g || g.faction !== fid || g.status !== 'active' || g.city !== city.id) return fail('武將不在此城');
      if (g.acted) return fail(`${g.name}本月已行動`);
    }

    if (DEV[cmd.type]) {
      const d = DEV[cmd.type];
      if (city.gold < d.cost) return fail('金不足');
      if (city[d.key] >= MAX[d.key]) return fail(`${d.label}已達上限`);
      city.gold -= d.cost;
      const st = g[d.stat];
      const gov = (skillOf(g) || {}).gov || 1;
      const gain = Math.round((cmd.type === 'order' || cmd.type === 'train'
        ? st / 20 + rint(s, 1, 4)
        : st / 10 + rint(s, 0, 5)) * gov);
      city[d.key] = Math.min(MAX[d.key], city[d.key] + gain);
      g.acted = true;
      return ok(`${g.name}於${city.name}${d.label}，${labelOf(d.key)} +${gain}`);
    }

    switch (cmd.type) {
      case 'draft': {
        const type = UNITS[cmd.unit] ? cmd.unit : 'spear';
        const amt = Math.floor(cmd.amount || 0);
        const max = maxDraft(s, city, g, type);
        if (amt < 100) return fail('徵兵數至少 100');
        if (amt > max) return fail(`最多可徵 ${max}`);
        city.gold -= Math.ceil(amt * UNITS[type].cost / 1000);
        city.pop -= amt;
        addUnits(city, { [type]: amt }, 20);
        city.order = Math.max(0, city.order - Math.ceil(amt / 2000));
        g.acted = true;
        return ok(`${g.name}於${city.name}徵募${UNITS[type].name} ${amt}`);
      }
      case 'search': {
        g.acted = true;
        const found = TK.Treasures && TK.Treasures.search(s, g, city);
        if (found) {
          if (fid !== s.player) addLog(s, `${factionName(s, fid)}的${g.name}在${city.name}找到了寶物「${found}」。`, 'info', [fid]);
          return ok(`${g.name}在${city.name}找到了寶物「${found}」！`);
        }
        const hidden = generalsIn(s, city.id, (x) => x.status === 'free' && x.hidden);
        if (hidden.length && rand(s) < 0.25 + g.int / 200) {
          const f = pick(s, hidden);
          f.hidden = false;
          return ok(`${g.name}在${city.name}發現了人才「${f.name}」！`);
        }
        // 沒找到人：可能打聽到兩城內在野名將的下落（#21）
        const hint = rand(s) < T.recruit.hintChance ? freeHint(s, city.id) : '';
        if (rand(s) < 0.4) {
          const gold = rint(s, 30, 120);
          city.gold += gold;
          return ok(`${g.name}在${city.name}搜索，得到金 ${gold}${hint}`);
        }
        return ok(`${g.name}在${city.name}搜索，${hint ? '沒找到人才' : '一無所獲'}${hint}`);
      }
      case 'recruit': {
        const t = s.generals[cmd.target];
        if (!t || t.city !== city.id || !(t.status === 'prisoner' || (t.status === 'free' && !t.hidden))) {
          return fail('找不到登用對象');
        }
        if (t.ruler) return fail('被俘的君主只能斬首或釋放');
        g.acted = true;
        const p = recruitChance(s, g, t);
        if (rand(s) < p) {
          joinFaction(t, fid, rint(s, 60, 80));
          t.acted = true;
          stat(s, fid, 'recruited');
          return ok(`${t.name}接受了${g.name}的邀請，加入${factionName(s, fid)}！`);
        }
        return ok(`${t.name}拒絕了${g.name}的登用`);
      }
      case 'appoint': {
        // 任命官職：軍師（全勢力一位）、太守（每城一位）；不消耗行動
        const t = cmd.target ? s.generals[cmd.target] : null;
        if (t && (t.faction !== fid || t.status !== 'active')) return fail('找不到武將');
        if (cmd.role === 'strategist') {
          if (t && t.ruler) return fail('君主不能兼任軍師');
          s.factions[fid].strategist = t ? t.id : null;
          return ok(t ? `任命${t.name}為軍師` : '解除了軍師的職務');
        }
        if (cmd.role === 'governor') {
          if (t && t.city !== city.id) return fail('太守必須駐在本城');
          city.governor = t ? t.id : null;
          return ok(t ? `任命${t.name}為${city.name}太守` : `解除了${city.name}太守`);
        }
        return fail('未知的官職');
      }
      case 'trade': {
        // 交易：在商業發達的城買賣軍糧；價格依季節與負責武將的政務
        if (city.commerce < T.trade.minCommerce) return fail(`商業需達 ${T.trade.minCommerce} 才能交易`);
        const amt = Math.floor(cmd.amount || 0);
        const q = tradeQuote(s, city, g);
        if (amt <= 0 || amt > q.max) return fail(`一次最多交易糧 ${q.max}`);
        if (cmd.mode === 'buy') {
          const cost = Math.ceil(amt * q.buy / 100);
          if (city.gold < cost) return fail('金不足');
          city.gold -= cost; city.food += amt;
          g.acted = true;
          return ok(`${g.name}在${city.name}以金 ${cost} 買進糧 ${amt}`);
        }
        if (cmd.mode === 'sell') {
          if (city.food < amt) return fail('糧不足');
          const got = Math.floor(amt * q.sell / 100);
          city.food -= amt; city.gold += got;
          g.acted = true;
          return ok(`${g.name}在${city.name}賣出糧 ${amt}，得金 ${got}`);
        }
        return fail('未知的交易');
      }
      case 'feast': {
        // 犒賞三軍：花金提升訓練、民心與城中武將忠誠（每城每月一次）
        const W = T.world, cost = feastCost(city);
        const stamp = s.year * 12 + s.month;
        if (city.feasted === stamp) return fail('本月已經犒賞過了');
        if (city.gold < cost) return fail('金不足');
        city.gold -= cost;
        city.feasted = stamp;
        city.train = Math.min(100, city.train + W.feastTrain);
        city.order = Math.min(100, city.order + W.feastOrder);
        for (const x of officers(s, city.id)) if (!x.ruler) x.loyalty = Math.min(100, x.loyalty + W.feastLoyalty);
        return ok(`犒賞三軍（金 ${cost}）：訓練 +${W.feastTrain}、民心 +${W.feastOrder}、武將忠誠 +${W.feastLoyalty}`);
      }
      case 'poach': {
        // 挖角：派武將遊說相鄰敵城的武將
        const t = s.generals[cmd.target];
        if (!t || t.status !== 'active' || !t.faction || t.faction === fid || t.ruler) return fail('找不到挖角對象');
        if (!neighbors(s, city.id).includes(t.city)) return fail('只能挖角相鄰城市的武將');
        const cost = poachCost(s, fid);
        if (city.gold < cost) return fail('金不足');
        city.gold -= cost;
        g.acted = true;
        const p = poachChance(s, g, t);
        const from = t.faction;
        if (rand(s) < p) {
          if (t.goodwill) delete t.goodwill[fid];
          joinFaction(t, fid, rint(s, 55, 70));
          t.city = city.id;
          t.acted = true;
          stat(s, fid, 'recruited');
          addLog(s, `${t.name}被${g.name}說動，離開${factionName(s, from)}投奔${factionName(s, fid)}！`, 'major', [fid, from]);
          return ok(`${t.name}接受了${g.name}的邀請，從${factionName(s, from)}來投！`);
        }
        t.loyalty = Math.min(100, t.loyalty + 2);
        // 失敗也累積好感：下次成功率提高（#21）
        t.goodwill = t.goodwill || {};
        t.goodwill[fid] = (t.goodwill[fid] || 0) + 1;
        if (from === s.player) addLog(s, `${factionName(s, fid)}的${g.name}私下遊說${t.name}，被拒絕了。`, 'warn', [from]);
        return ok(`${t.name}拒絕了${g.name}的遊說，但對我方多了幾分好感（花費金 ${cost}）`);
      }
      case 'reward': {
        const t = s.generals[cmd.target];
        if (cmd.item) {
          // 賞賜寶物：君主把自己持有的寶物送給部下（不限同城、不花金）
          const lord = s.generals[s.factions[fid].ruler];
          if (!t || t.faction !== fid || t.status !== 'active' || t.ruler) return fail('找不到武將');
          if (!lord || !(lord.items || []).includes(cmd.item)) return fail('君主沒有這件寶物');
          TK.Treasures.give(s, cmd.item, t);
          const gain = Math.min(100, t.loyalty + T.treasure.rewardLoyalty) - t.loyalty;
          t.loyalty += gain;
          if (fid !== s.player) addLog(s, `${lord.name}把${cmd.item}賜給了${t.name}。`, 'info', [fid]);
          return ok(`把${cmd.item}賜給${t.name}，忠誠 +${gain}`);
        }
        if (!t || t.faction !== fid || t.city !== city.id || t.status !== 'active') return fail('找不到武將');
        if (t.ruler) return fail('不能賞賜君主');
        if (city.gold < 100) return fail('金不足');
        if (t.loyalty >= 100) return fail('忠誠已滿');
        city.gold -= 100;
        const gain = rint(s, 5, 10);
        t.loyalty = Math.min(100, t.loyalty + gain);
        return ok(`賞賜${t.name}，忠誠 +${gain}`);
      }
      case 'release':
      case 'execute': {
        const t = s.generals[cmd.target];
        if (!t || t.city !== city.id || t.status !== 'prisoner') return fail('找不到俘虜');
        if (t.ruler) return ok(settleRuler(s, t, cmd.type === 'execute'));
        if (cmd.type === 'release') {
          t.status = 'free';
          t.hidden = false;
          return ok(`釋放了${t.name}`);
        }
        t.status = 'dead';
        t.city = null;
        return ok(`處斬了${t.name}`);
      }
      case 'move': {
        const dest = s.cities[cmd.dest];
        if (!dest || dest.owner !== fid || !neighbors(s, city.id).includes(dest.id)) return fail('目的地不正確');
        const ids = uniq([g.id].concat(cmd.generals || []));
        const movers = ids.map((id) => s.generals[id]);
        for (const m of movers) {
          if (!m || m.faction !== fid || m.city !== city.id || m.status !== 'active' || m.acted) return fail('有武將無法移動');
        }
        const units = unitsFromCmd(city, cmd);
        const gold = Math.floor(cmd.gold || 0), food = Math.floor(cmd.food || 0);
        if (!units || gold < 0 || gold > city.gold || food < 0 || food > city.food) {
          return fail('兵、金或糧數量不正確');
        }
        const troops = unitsTotal(units);
        mixOf(dest);
        takeUnits(city, units);
        addUnits(dest, units, city.train);
        city.gold -= gold; dest.gold += gold;
        city.food -= food; dest.food += food;
        for (const m of movers) { m.city = dest.id; m.acted = true; }
        return ok(`${movers.map((m) => m.name).join('、')}率兵 ${troops} 移動至${dest.name}`);
      }
      case 'attack': {
        const target = s.cities[cmd.target];
        if (!target || target.owner === fid || !neighbors(s, city.id).includes(target.id)) return fail('無法進攻該城');
        if (TK.Diplomacy && !TK.Diplomacy.canAttack(s, fid, target.owner)) {
          return fail(`與${factionName(s, target.owner)}處於${TK.Diplomacy.STATE_LABEL[TK.Diplomacy.stateOf(s, fid, target.owner)]}，不能進攻`);
        }
        const ids = uniq([g.id].concat(cmd.generals || [])); // 人數不限（#79）
        const army = ids.map((id) => s.generals[id]);
        for (const m of army) {
          if (!m || m.faction !== fid || m.city !== city.id || m.status !== 'active' || m.acted) return fail('有武將無法出陣');
        }
        const units = unitsFromCmd(city, cmd);
        if (!units) return fail('兵力不足');
        const troops = unitsTotal(units);
        if (troops < 1000) return fail('出陣兵力至少 1000');
        const foodNeed = Math.ceil(troops / 10);
        if (city.food < foodNeed) return fail(`軍糧不足（需 ${foodNeed}）`);
        city.food -= foodNeed;
        takeUnits(city, units);
        for (const m of army) m.acted = true;
        if (TK.Diplomacy) TK.Diplomacy.onAttack(s, fid, target.owner);
        const atkInfo = { faction: fid, generals: army, troops, units, train: city.train, from: city.id };
        if (cmd.interactive) {
          const live = battleStart(s, atkInfo, target.id, { interactive: true });
          return { ok: true, msg: `${army[0].name}率兵 ${troops} 進攻${target.name}`, live };
        }
        const res = battle(s, atkInfo, target.id);
        return ok(res.summary, res);
      }
      default:
        return fail('未知指令');
    }
  }

  function ok(msg, extra) { return Object.assign({ ok: true, msg }, extra ? { battle: extra } : {}); }
  function fail(msg) { return { ok: false, msg }; }
  function uniq(a) { return Array.from(new Set(a)); }
  function labelOf(k) {
    return { farm: '農業', commerce: '商業', defense: '城防', order: '民心', train: '訓練' }[k] || k;
  }

  function joinFaction(g, fid, loyalty) {
    g.faction = fid;
    g.status = 'active';
    g.hidden = false;
    g.loyalty = loyalty;
    g.formerFaction = null;
  }


  // ---------- 戰鬥 ----------
  // ---------- 特技 ----------
  // 特技＋寶物（js/treasures.js）的合計效果
  function skillOf(g) {
    const base = g && g.skill && T.skills[g.skill] ? T.skills[g.skill] : null;
    return TK.Treasures && g && g.items && g.items.length ? TK.Treasures.perks(g, base) : base;
  }
  // 一方出陣武將的特技合計：倍率取最高，機率相加（有上限）
  function sideSkills(gens) {
    const out = { atk: 1, def: 1, scheme: 0, fire: 0, ambush: 0, flood: 0, awe: 0, charge: 0, volley: 0, rush: 0, sturdy: 0, who: {} };
    for (const g of gens) {
      const k = skillOf(g);
      if (!k) continue;
      for (const key of ['atk', 'def', 'awe', 'charge', 'volley', 'rush']) if (k[key] && k[key] > out[key]) { out[key] = k[key]; out.who[key] = g; }
      for (const key of ['scheme', 'fire', 'ambush', 'flood', 'sturdy']) if (k[key]) { out[key] = Math.min(key === 'sturdy' ? 0.3 : 0.45, out[key] + k[key]); if (!out.who[key] || k[key] > (skillOf(out.who[key])[key] || 0)) out.who[key] = g; }
    }
    return out;
  }
  // 特技說明（由數值產生）
  function skillDesc(name) { return skillDescOf(T.skills[name]); }
  function skillDescOf(k) {
    if (!k) return '';
    const pct = (v) => Math.round(v * 100) + '%';
    const p = [];
    if (k.atk) p.push(`進攻戰力 ×${k.atk}`);
    if (k.def) p.push(`守城戰力 ×${k.def}`);
    if (k.duel) p.push(`單挑武力 +${k.duel}`);
    if (k.scheme) p.push(`計略發動率 +${pct(k.scheme)}`);
    if (k.fire) p.push(`戰鬥中可能找到火攻良機（+${pct(k.fire)}）`);
    if (k.ambush) p.push(`戰鬥中可能找到伏兵良機（+${pct(k.ambush)}）`);
    if (k.flood) p.push(`戰鬥中可能找到水攻良機（+${pct(k.flood)}）`);
    if (k.awe) p.push(`開戰時敵軍膽寒，兵力 −${pct(k.awe)}`);
    if (k.charge) p.push(`騎兵衝鋒傷害 +${pct(k.charge)}`);
    if (k.volley) p.push(`弩兵齊射傷害 +${pct(k.volley)}`);
    if (k.rush) p.push(`首回合急襲傷害 +${pct(k.rush)}`);
    if (k.sturdy) p.push(`我方損失 −${pct(k.sturdy)}`);
    if (k.escape) p.push('城破時必定突圍');
    if (k.gov) p.push(`內政效果 ×${k.gov}`);
    if (k.recruit) p.push(`登用、挖角成功率 +${pct(k.recruit)}`);
    if (k.benevolence) p.push(`擔任君主時，全軍忠誠下降機率 ×${k.benevolence}`);
    return p.join('；');
  }

  function sideStats(gens) {
    if (!gens.length) return Object.assign({}, NEUTRAL);
    const cmdr = gens.slice().sort((a, b) => b.lead - a.lead)[0];
    return {
      lead: cmdr.lead,
      war: Math.max.apply(null, gens.map((x) => x.war)),
      int: Math.max.apply(null, gens.map((x) => x.int)),
      commander: cmdr,
    };
  }

  // 戰鬥分成三步：battleStart（佈陣）→ battleRound（一回合，可下指令）→ battleEnd（結算）。
  // 電腦的戰鬥一口氣跑完；玩家主動出征時由畫面逐段下指令（interactive）。
  // 指令：normal 一般、assault 突擊、hold 穩守、scheme 計略、duel 單挑（只能在第一回合）、retreat 撤退
  const ORDERS = {
    normal: { label: '一般', desc: '照常交戰' },
    assault: { label: '突擊', desc: `對敵傷害 ×${T.orders.assault.dealt}，我方損失 ×${T.orders.assault.taken}` },
    hold: { label: '穩守', desc: `我方損失 ×${T.orders.hold.taken}，對敵傷害 ×${T.orders.hold.dealt}` },
    scheme: { label: '計略', desc: '依智略施展計謀，成功時敵軍大亂；失敗會被反制' },
    duel: { label: '單挑', desc: '派最強的武將挑戰敵將（只能在開戰時）' },
    retreat: { label: '撤退', desc: '收兵回城，殿後部隊會有些損失' },
    fire: { label: '火攻', desc: '趁風縱火，成功時敵軍大損、城防受創；失敗反遭掩殺' },
    ambush: { label: '伏兵', desc: '佯敗誘敵、伏兵四起，成功時重創敵軍；被識破則我方受損' },
    flood: { label: '水攻', desc: '決堤引水灌敵，成功時敵軍大損、城牆泡壞；失敗則白費工夫、反遭襲擊' },
  };

  // ---------- 戰中良機：火攻、伏兵 ----------
  function terrainOf(cityId) {
    const t = TK.TERRAIN || {};
    return (t.river || []).includes(cityId) ? 'river' : (t.mountain || []).includes(cityId) ? 'mountain' : 'plain';
  }
  // 每一段出現良機的機率（side：'a' 攻方、'd' 守方）
  function tacticChance(s, ctx, side, type) {
    const X = T.tactics, sk = side === 'a' ? ctx.skA : ctx.skD;
    if (ctx.used[side + type]) return 0;
    const ter = terrainOf(ctx.city.id);
    let p = (type === 'fire' ? X.fireBase : type === 'flood' ? X.floodBase : X.ambushBase) + sk[type];
    if (type === 'flood') {
      p *= ter === 'river' ? X.floodRiver : X.floodPlain;
      if ([6, 7, 8, 9].includes(s.month)) p *= X.floodRain;
      else if ([11, 12, 1, 2].includes(s.month)) p *= X.floodDry;
    } else if (type === 'fire') {
      if (ter === 'river') p *= X.fireRiver;
      if ([9, 10, 11, 12, 1, 2].includes(s.month)) p *= X.fireDry;
      else if ([5, 6, 7].includes(s.month)) p *= X.fireRain;
    } else if (ter === 'mountain') p *= X.ambushMountain;
    return Math.min(X.chanceMax, p);
  }
  function tacticHit(ctx, side, type) {
    const X = T.tactics, me = side === 'a' ? ctx.A : ctx.D, foe = side === 'a' ? ctx.D : ctx.A, sk = side === 'a' ? ctx.skA : ctx.skD;
    return clamp(X.hitBase + (me.int - foe.int) * X.hitInt + (sk[type] ? X.hitSkill : 0), X.hitMin, X.hitMax);
  }
  function tacticWho(ctx, side, type) {
    const sk = side === 'a' ? ctx.skA : ctx.skD;
    const g = sk.who[type] || (side === 'a' ? ctx.A.commander : ctx.D.commander);
    return g ? g.name : (side === 'a' ? ctx.aName : '守軍');
  }
  const TACTICS = ['fire', 'ambush', 'flood'];
  // 玩家手動指揮：每段開始前決定有沒有良機；回傳 {type, label, hit, who} 或 null
  function battleOffer(s, ctx) {
    ctx.offer = null;
    if (ctx.result) return null;
    const types = TACTICS.slice().sort(() => rand(s) - 0.5);
    for (const type of types) if (rand(s) < tacticChance(s, ctx, 'a', type)) { ctx.offer = type; break; }
    if (!ctx.offer) return null;
    const type = ctx.offer;
    return { type, label: ORDERS[type].label, hit: tacticHit(ctx, 'a', type), who: tacticWho(ctx, 'a', type) };
  }

  // 援軍：被攻的城由相鄰同勢力城市支援（兵直接移入，戰後留在城中）
  // 援軍預估（不搬兵）：出征面板與軍師勝算也用這個，和實際開戰時的援軍一致（#20）
  function reinforcePlan(s, city, from) {
    const out = [];
    if (!city.owner) return out;
    for (const id of neighbors(s, city.id)) {
      const n = s.cities[id];
      if (n.owner !== city.owner || id === from) continue;
      const send = Math.floor(Math.max(0, n.troops - T.battle.reinforceKeep) * T.battle.reinforceShare / 100) * 100;
      if (send < 1000) continue;
      out.push({ from: n.id, troops: send });
    }
    return out;
  }
  function reinforce(s, city, from) {
    const out = [];
    for (const { from: id, troops: send } of reinforcePlan(s, city, from)) {
      const n = s.cities[id];
      const u = scaleMix(mixOf(n), send);
      takeUnits(n, u);
      addUnits(city, u, n.train);
      out.push({ from: n.id, troops: send });
    }
    return out;
  }

  function battleStart(s, atk, targetId, opts) {
    opts = opts || {};
    const city = s.cities[targetId];
    const defOwner = city.owner;
    const aid = reinforce(s, city, atk.from);
    const defGens = defOwner ? officers(s, city.id).sort((a, b) => b.lead - a.lead) : []; // 城中武將全部參與防守（#79）
    const A = Object.assign(sideStats(atk.generals), { troops: atk.troops, train: atk.train });
    const D = Object.assign(sideStats(defGens), { troops: city.troops, train: city.train });
    // 軍師運籌帷幄：計略以軍師與出陣武將中較高的智略計算（軍師不在場略打折扣）
    const sa = strategistOf(s, atk.faction), sd = defOwner ? strategistOf(s, defOwner) : null;
    if (sa) A.int = Math.max(A.int, sa.int - 5);
    if (sd) D.int = Math.max(D.int, sd.int - 5);
    // 兵種：雙方組成比例、相剋、主將適性
    const aUnits = atk.units || { spear: atk.troops, cav: 0, xbow: 0 };
    const dUnits = Object.assign({}, mixOf(city));
    const fA = fractions(aUnits), fD = fractions(dUnits);
    let mA = 0, mD = 0, aptA = 0, aptD = 0;
    for (const a of UNIT_KEYS) {
      for (const d of UNIT_KEYS) { mA += fA[a] * fD[d] * matchup(a, d); mD += fD[d] * fA[a] * matchup(d, a); }
      aptA += fA[a] * APT_MULT[aptitude(A.commander, a)];
      aptD += fD[a] * (D.commander ? APT_MULT[aptitude(D.commander, a)] : 1);
    }
    let bonusA = mA * aptA * (1 + T.units.cavCharge * fA.cav);
    let bonusD = mD * aptD * (1 + T.units.xbowWall * fD.xbow);
    bonusA *= powerMult(s, atk.faction);
    bonusD *= powerMult(s, defOwner);
    // 特技：進攻方用進攻倍率、守方用守城倍率
    const skA = sideSkills(atk.generals), skD = sideSkills(defGens);
    bonusA *= skA.atk;
    bonusD *= skD.def;
    // 霸業：爵位士氣、守都城
    if (TK.Hegemony) { bonusA *= TK.Hegemony.power(s, atk.faction); bonusD *= TK.Hegemony.power(s, defOwner) * TK.Hegemony.capitalDef(s, city); }
    // 走動戰場（#76）逐隊計算兵種相剋與適性，這裡留下不含這兩項的倍率：難易度、特技、霸業
    const hg = TK.Hegemony;
    const coreA = powerMult(s, atk.faction) * skA.atk * (hg ? hg.power(s, atk.faction) : 1);
    const coreD = powerMult(s, defOwner) * skD.def * (hg ? hg.power(s, defOwner) * hg.capitalDef(s, city) : 1);
    const ctx = {
      coreA, coreD, city, atk, defOwner, defGens, A, D, aUnits, dUnits, fA, fD,
      bonusA, bonusD, skA, skD,
      sturdyA: 1 - T.units.spearSturdy * fA.spear, sturdyD: 1 - T.units.spearSturdy * fD.spear,
      A0: A.troops, D0: D.troops,
      aName: factionName(s, atk.faction), dName: factionName(s, defOwner),
      parties: [atk.faction, defOwner].filter(Boolean),
      lines: [], round: 0, result: null, schemes: 0, interactive: !!opts.interactive, dueled: false, used: {}, offer: null,
    };
    ctx.aCmd = A.commander ? A.commander.name : '';
    ctx.dCmd = D.commander ? D.commander.name : FREE_STATS.name;
    ctx.aid = aid;
    if (aid.length) ctx.lines.push(`${aid.map((x) => s.cities[x.from].name).join('、')}派出援軍 ${aid.reduce((a, x) => a + x.troops, 0)} 兵馳援${city.name}`);
    ctx.lines.push(`${ctx.aName}（${ctx.aCmd}，${ctx.A0}兵）自${atk.from}進攻${city.name}（${ctx.dName}，${ctx.dCmd}，${ctx.D0}兵）`);
    // frames：給戰鬥畫面逐格播放 {a, d, ev, kind}
    ctx.frames = [{ a: ctx.A0, d: ctx.D0, ev: null }];
    // 威名：開戰時敵軍膽寒，部分士兵逃散
    for (const [me, foe, F] of [[skA, D, 'a'], [skD, A, 'd']]) {
      if (!me.awe) continue;
      const lost = Math.round(foe.troops * me.awe);
      foe.troops -= lost;
      const g = me.who.awe;
      const ev = `${g.name}威名遠播，${F === 'a' ? '守軍' : '敵軍'}膽寒，${lost} 兵不戰而逃！`;
      ctx.lines.push(ev);
      ctx.frames.push({ a: A.troops, d: D.troops, ev, kind: 'skill', skill: g.skill, hero: g.name });
    }
    const domA = UNIT_KEYS.reduce((b, k) => (fA[k] > fA[b] ? k : b), 'spear');
    const domD = UNIT_KEYS.reduce((b, k) => (fD[k] > fD[b] ? k : b), 'spear');
    if (mA > 1.06) ctx.lines.push(`兵種相剋：${ctx.aName}的${UNITS[domA].name}佔上風`);
    else if (mD > 1.06) ctx.lines.push(`兵種相剋：守軍的${UNITS[domD].name}佔上風`);
    ctx.ahero = atk.generals.slice().sort((a, b) => b.war - a.war)[0] || null;
    ctx.dhero = defGens.slice().sort((a, b) => b.war - a.war)[0] || null;
    ctx.canDuel = !!(ctx.ahero && ctx.dhero);
    // 電腦的戰鬥：雙方猛將夠強時約六成機率自動單挑；玩家指揮時改由玩家決定
    if (!ctx.interactive && ctx.canDuel && Math.max(ctx.ahero.war, ctx.dhero.war) >= 70 && Math.min(ctx.ahero.war, ctx.dhero.war) >= 50 && rand(s) < T.duel.autoChance) doDuel(s, ctx);
    return ctx;
  }

  function doDuel(s, ctx) {
    if (ctx.dueled || !ctx.canDuel) return;
    ctx.dueled = true;
    const { ahero, dhero, A, D } = ctx;
    // 親自出戰（3D）：勝負由玩家打出來，不再擲骰；沒有逐回合紀錄
    const d = ctx.duelForce ? { winner: ctx.duelForce.winner === 'a' ? 'a' : 'd', bouts: [], manual: true } : duel(s, ahero, dhero);
    ctx.duelForce = null;
    const winner = d.winner === 'a' ? ahero : dhero, loser = d.winner === 'a' ? dhero : ahero;
    ctx.lines.push(`單挑！${ahero.name} 對 ${dhero.name}，${d.bouts.length}回合後${winner.name}擊退了${loser.name}`);
    // 寶物演出：勝方的兵器或名馬
    const gear = (winner.items || []).filter((n) => TK.Treasures && ['weapon', 'horse'].includes((TK.Treasures.BY[n] || {}).kind));
    const gearText = gear.length ? gear.map((n) => TK.Treasures.BY[n].kind === 'horse' ? `${n}一躍而出` : `${winner.name}的${n}寒光逼人`).join('，') + '！' : '';
    if (gearText) ctx.lines.push(gearText);
    // 勝方士氣大振，敗方軍心動搖
    if (d.winner === 'a') D.troops = Math.round(D.troops * (1 - T.duel.moraleLoss));
    else A.troops = Math.round(A.troops * (1 - T.duel.moraleLoss));
    stat(s, ahero.faction, d.winner === 'a' ? 'duelWin' : 'duelLose');
    stat(s, dhero.faction, d.winner === 'd' ? 'duelWin' : 'duelLose');
    ctx.frames.push({ a: A.troops, d: D.troops, ev: `${ahero.name} 對 ${dhero.name}，${winner.name}勝！${gearText}`, kind: 'duel', duel: [ahero.name, dhero.name], winner: d.winner, bouts: d.bouts, manual: !!d.manual });
  }

  // 進行一回合；回傳本回合新增的 frames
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
    if (order === 'duel') {
      if (ctx.round === 0) doDuel(s, ctx);
      order = 'normal';
    }
    ctx.round++;
    const round = ctx.round;
    const powA = A.troops * (0.6 * A.lead + 0.4 * A.war) / 100 * (0.7 + A.train / 100 * 0.6) * ctx.bonusA;
    const powD = D.troops * (0.6 * D.lead + 0.4 * D.war) / 100 * (0.7 + D.train / 100 * 0.6) * (1 + city.defense / T.battle.wallPerDefense) * ctx.bonusD;
    let lossD = Math.round(powA * T.battle.lossRate * (0.85 + rand(s) * 0.3) * ctx.sturdyD);
    let ev = null, kind = null;
    let lossA = Math.round(powD * T.battle.lossRate * (0.85 + rand(s) * 0.3) * ctx.sturdyA);
    if (round === 1) {
      // 開戰：弩兵齊射、騎兵衝鋒
      const { skA, skD } = ctx;
      if (fA.xbow >= 0.3) { lossD = Math.round(lossD * (1 + fA.xbow) * (1 + skA.volley)); ev = skA.volley ? `${skA.who.volley.name}箭無虛發，${aName}弩兵齊射！` : `${aName}弩兵齊射！`; kind = 'volley-a'; }
      if (fD.xbow >= 0.3) { lossA = Math.round(lossA * (1 + fD.xbow) * (1 + skD.volley)); ev = skD.volley ? `${skD.who.volley.name}箭無虛發，城上弩箭如雨！` : `城上弩箭如雨！`; kind = 'volley-d'; }
      if (fA.cav >= 0.3) {
        if (fD.spear >= 0.4 && !skA.charge) { lossA = Math.round(lossA * T.units.chargeIntoSpear); ev = '騎兵衝鋒，撞上槍陣！'; kind = 'charge-fail'; }
        else { lossD = Math.round(lossD * (1 + fA.cav * 0.8) * (1 + skA.charge)); ev = skA.charge ? `${skA.who.charge.name}一馬當先，騎兵衝破敵陣！` : `${aName}騎兵衝鋒！`; kind = 'charge'; }
      }
      if (skA.rush) { lossD = Math.round(lossD * (1 + skA.rush)); ev = `${skA.who.rush.name}兵貴神速，急襲得手！`; kind = 'charge'; }
      if (ev) lines.push(ev);
    }
    // 玩家指令
    if (order === 'assault') { lossD = Math.round(lossD * T.orders.assault.dealt); lossA = Math.round(lossA * T.orders.assault.taken); ev = ev || `${aName}全軍突擊！`; kind = kind || 'charge'; }
    else if (order === 'hold') { lossD = Math.round(lossD * T.orders.hold.dealt); lossA = Math.round(lossA * T.orders.hold.taken); ev = ev || `${aName}穩住陣腳`; }
    // 良機：玩家手動下令火攻／伏兵（須有良機）；電腦與自動戰鬥依機率發動；守方一律自動
    const X = T.tactics;
    let tacEv = null;
    const useTactic = (side, type) => {
      ctx.used[side + type] = true;
      const who = tacticWho(ctx, side, type), hit = rand(s) < tacticHit(ctx, side, type);
      const mine = side === 'a' ? aName : dName;
      let t;
      if (hit) {
        const dealt = type === 'fire' ? X.fireDealt : type === 'flood' ? X.floodDealt : X.ambushDealt;
        if (side === 'a') { lossD = Math.round(lossD * dealt); if (type === 'ambush') lossA = Math.round(lossA * X.ambushTaken); }
        else { lossA = Math.round(lossA * dealt); if (type === 'ambush') lossD = Math.round(lossD * X.ambushTaken); }
        if (type === 'fire' && side === 'a') city.defense = Math.max(0, city.defense - X.fireWall);
        if (type === 'flood' && side === 'a') city.defense = Math.max(0, city.defense - X.floodWall);
        t = type === 'flood'
          ? (side === 'a' ? `${who}掘開堤防，大水灌入${city.name}，城中一片汪洋！` : `${who}決堤放水，攻城軍營寨盡沒水中！`)
          : type === 'fire'
          ? (side === 'a' ? `${who}趁風縱火，${city.name}城中火光衝天！` : `${who}以火箭焚燒敵營，攻城軍大亂！`)
          : (side === 'a' ? `${who}佯敗誘敵，伏兵四起！` : `${who}預設伏兵，城外殺聲四起！`);
      } else {
        if (side === 'a') lossA = Math.round(lossA * X.failTaken); else lossD = Math.round(lossD * X.failTaken);
        t = type === 'fire' ? `${mine}的火攻被識破，反遭掩殺` : type === 'flood' ? `${mine}的水攻被識破，堤防被搶先填塞` : `${mine}的伏兵被識破，反遭夾擊`;
      }
      ev = t; kind = (hit ? type : 'scheme-' + (side === 'a' ? 'd' : 'a'));
      tacEv = [ev, kind, { type, side, hit }];
      lines.push(t);
    };
    if (TACTICS.includes(order) && ctx.offer === order) useTactic('a', order);
    else if (!ctx.interactive) {
      for (const type of TACTICS) if (!ctx.used['a' + type] && rand(s) < tacticChance(s, ctx, 'a', type) / T.battle.phaseRounds) { useTactic('a', type); break; }
    }
    for (const type of TACTICS) if (!ctx.used['d' + type] && rand(s) < tacticChance(s, ctx, 'd', type) / T.battle.phaseRounds) { useTactic('d', type); break; }
    ctx.offer = null;
    lossA = Math.round(lossA * (1 - ctx.skA.sturdy));
    lossD = Math.round(lossD * (1 - ctx.skD.sturdy));
    let schemeA = (A.int >= 75 || ctx.skA.scheme > 0) && rand(s) < Math.max(0, (A.int - 60) / 200) + ctx.skA.scheme * 0.5;
    if (order === 'scheme') {
      // 主動用計：成功率依智略（約 20%～80%），失敗會被敵方反制
      const p = Math.max(T.orders.schemeMin, Math.min(T.orders.schemeMax, (A.int - 40) / 60 - (D.int - 60) / 200 + ctx.skA.scheme));
      schemeA = rand(s) < p;
      if (!schemeA) { lossA = Math.round(lossA * T.orders.schemeFail); ev = `${aName}的計謀被識破了！`; kind = 'scheme-d'; lines.push(`${aName}用計失敗`); }
    }
    if (schemeA) {
      lossD = Math.round(lossD * (order === 'scheme' ? T.orders.schemeSuccess : T.orders.passiveScheme));
      ev = `${aName}施展計略，守軍陷入混亂`; kind = 'scheme-a';
      if (ctx.schemes++ < 2) lines.push(`${aName}施展計略，${city.name}守軍陷入混亂`);
    }
    if ((D.int >= 75 || ctx.skD.scheme > 0) && rand(s) < Math.max(0, (D.int - 60) / 200) + ctx.skD.scheme * 0.5) {
      lossA = Math.round(lossA * T.orders.passiveScheme);
      // 守方智將主動設計（不是識破攻方的計略，攻方沒用計時也可能發生）
      ev = `${dName}${ctx.dCmd ? `的${ctx.dCmd}` : ''}設下計謀，攻城軍陷入混亂`; kind = 'scheme-d';
      if (ctx.schemes++ < 2) lines.push(ev);
    }
    let tac = null;
    if (tacEv) [ev, kind, tac] = tacEv;
    A.troops = Math.max(0, A.troops - lossA);
    D.troops = Math.max(0, D.troops - lossD);
    city.defense = Math.max(0, city.defense - rint(s, T.battle.wallWearMin, T.battle.wallWearMax));
    // tac：良機的類型、哪一方、成敗（畫面依此播放計略動畫）
    ctx.frames.push({ round, a: A.troops, d: D.troops, ev, kind, ...(tac ? { tac } : {}) });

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
    const result = ctx.result === 'win' ? 'win' : 'lose';
    const aLeft = scaleMix(ctx.aUnits, A.troops);
    const last = ctx.frames[ctx.frames.length - 1];
    last.a = A.troops; last.d = D.troops;
    city.troops = D.troops;
    let summary, gone = null;
    if (result === 'win') {
      gone = conquer(s, city, atk, A, lines, aLeft);
      summary = `${aName}攻陷了${city.name}！（剩餘 ${A.troops} 兵）`;
    } else {
      const home = s.cities[atk.from];
      if (home.owner === atk.faction) addUnits(home, aLeft, atk.train);
      summary = ctx.result === 'retreat'
        ? `${aName}從${city.name}撤兵（我損 ${ctx.A0 - A.troops}，敵損 ${ctx.D0 - D.troops}）`
        : `${aName}進攻${city.name}失敗（我損 ${ctx.A0 - A.troops}，敵損 ${ctx.D0 - D.troops}）`;
    }
    lines.push(summary);
    for (const l of lines) addLog(s, l, 'battle', ctx.parties);
    if (gone) destroyFaction(s, gone);
    if (result === 'win' && !isHuman(s, atk.faction)) aiSettleRulers(s, atk.faction);
    const res = {
      result, retreated: ctx.result === 'retreat', summary, lines, frames: ctx.frames, atkLoss: ctx.A0 - A.troops, defLoss: ctx.D0 - D.troops,
      city: city.id, from: atk.from,
      atk: { faction: atk.faction, name: aName, commander: ctx.aCmd, generals: atk.generals.map((g) => g.name), troops: ctx.A0, units: ctx.aUnits },
      def: { faction: ctx.defOwner, name: ctx.dName, commander: ctx.dCmd, generals: ctx.defGens.map((g) => g.name), troops: ctx.D0, units: ctx.dUnits },
    };
    stat(s, atk.faction, result === 'win' ? 'atkWin' : 'atkLose'); stat(s, atk.faction, 'kills', ctx.D0 - D.troops);
    if (ctx.defOwner) { stat(s, ctx.defOwner, result === 'win' ? 'defLose' : 'defWin'); stat(s, ctx.defOwner, 'kills', ctx.A0 - A.troops); }
    if (TK.Engine && typeof TK.Engine.onBattle === 'function') TK.Engine.onBattle(res);
    return res;
  }

  function battle(s, atk, targetId) {
    const ctx = battleStart(s, atk, targetId);
    while (!ctx.result) battleRound(s, ctx, 'normal');
    return battleEnd(s, ctx);
  }

  function conquer(s, city, atk, A, lines, aLeft) {
    const oldOwner = city.owner;
    const defenders = oldOwner ? generalsIn(s, city.id, (g) => g.status === 'active' && g.faction === oldOwner) : [];
    const wasCapital = !!(oldOwner && TK.Hegemony && TK.Hegemony.isCapital(s, city));
    city.owner = atk.faction;
    if (wasCapital) TK.Hegemony.capitalLost(s, oldOwner, city.id, lines);
    if (TK.Emperor) TK.Emperor.onConquer(s, city.id, atk.faction, lines);
    city.troops = A.troops;
    city.mix = aLeft;
    city.train = atk.train;
    city.order = Math.max(10, city.order - 15);
    for (const g of atk.generals) g.city = city.id;

    if (oldOwner) {
      const escapes = neighbors(s, city.id).filter((id) => s.cities[id].owner === oldOwner);
      for (const g of defenders) {
        const horse = TK.Treasures ? TK.Treasures.horseOf(g) : null;
        if (escapes.length && (g.ruler || (skillOf(g) || {}).escape || rand(s) < 0.5 + g.war / 400)) {
          g.city = pick(s, escapes);
          lines.push(horse ? `${g.name}騎著${horse}衝出重圍，逃往${g.city}` : `${g.name}逃往${g.city}`);
        } else if (horse && nearestRefuge(s, city.id, oldOwner)) {
          // 名馬突圍：四周沒有我方城，仍能憑名馬殺出一條路，奔往最近的我方城
          g.city = nearestRefuge(s, city.id, oldOwner);
          lines.push(`${g.name}騎著${horse}殺出重圍，千里奔回${g.city}`);
        } else {
          g.status = 'prisoner';
          g.formerFaction = oldOwner;
          g.faction = null;
          lines.push(`${g.name}被俘`);
          if (TK.Treasures) TK.Treasures.seize(s, g, atk.faction, city.id, lines);
        }
      }
    }
    // 城中原本關押的我方武將獲救
    for (const p of generalsIn(s, city.id, (g) => g.status === 'prisoner' && g.formerFaction === atk.faction)) {
      joinFaction(p, atk.faction, Math.max(p.loyalty, 70));
      lines.push(`${p.name}獲救歸隊`);
    }
    // 滅亡由 battle() 在戰報寫完之後處理，記錄順序才正確
    return oldOwner && citiesOf(s, oldOwner).length === 0 ? oldOwner : null;
  }

  function feastCost(c) { return Math.max(200, Math.ceil(c.troops / T.world.feastPer)); }

  // 挖角成功率：說客魅力對上對方忠誠；對方君主魅力越高越難
  // 挖角費用：依勢力城數縮放，弱小勢力較便宜（#21）
  function poachCost(s, fid) {
    const R = T.recruit, n = citiesOf(s, fid).length;
    return Math.round(R.poachCost * clamp(n * R.poachScalePer, R.poachScaleMin, R.poachScaleMax) / 10) * 10;
  }
  // 兩城內在野名將的下落（搜索失敗時的線索）
  function freeHint(s, cityId) {
    const seen = new Set([cityId]);
    let ring = [cityId];
    const near = [];
    for (let d = 0; d < 2; d++) {
      const next = [];
      for (const id of ring) for (const n of neighbors(s, id)) if (!seen.has(n)) { seen.add(n); next.push(n); near.push(n); }
      ring = next;
    }
    const cand = Object.values(s.generals).filter((x) => x.status === 'free' && near.includes(x.city))
      .sort((a, b) => (b.lead + b.war + b.int + b.pol) - (a.lead + a.war + a.int + a.pol));
    const f = cand[0];
    if (!f) return '';
    const c = s.cities[f.city];
    return `。聽說${f.name}${f.hidden ? '隱居' : '流落'}在${c.name}${c.owner ? `（${factionName(s, c.owner)}境內）` : ''}`;
  }
  // 弱勢翻盤：玩家只剩少數城時，在野名將偶爾慕名來投（#21）
  // 多人連線：每位真人各自判定；演出只給這台的玩家看，其他人看記錄
  function underdogTick(s) {
    const fired = [];
    for (const fid of playersOf(s)) { const ev = underdogFor(s, fid); if (fid === s.player) fired.push(...ev); }
    return fired;
  }
  function underdogFor(s, fid) {
    const U = T.underdog;
    if (!fid || !s.factions[fid] || !s.factions[fid].alive) return [];
    const mine = citiesOf(s, fid);
    if (!mine.length || mine.length > U.maxCities) return [];
    const now = s.year * 12 + s.month;
    const last = fid === s.player ? s.underdogAt : (s.mp.underdogAt || {})[fid];
    if (last && now - last < U.cooldown) return [];
    if (rand(s) >= U.chance) return [];
    const f = Object.values(s.generals).filter((x) => x.status === 'free' && !x.ruler)
      .sort((a, b) => (b.lead + b.war + b.int + b.pol) - (a.lead + a.war + a.int + a.pol))[0];
    if (!f) return [];
    const cap = s.cities[(s.generals[s.factions[fid].ruler] || {}).city];
    const dest = cap && cap.owner === fid ? cap : mine[0];
    const was = s.cities[f.city] ? s.cities[f.city].name : '各地';
    joinFaction(f, fid, U.loyalty);
    Object.assign(f, { city: dest.id, hidden: false });
    if (fid === s.player) s.underdogAt = now; else (s.mp.underdogAt = s.mp.underdogAt || {})[fid] = now;
    addLog(s, `${f.name}從${was}慕名來投${factionName(s, fid)}！`, 'major', [fid]);
    return [{ id: 'rand_underdog', art: 'heroes', title: '慕名來投', scene: 'palace', local: true,
      lines: [['', `${f.name}聽說${factionName(s, fid)}以寡敵眾、仍不屈服，從${was}前來投奔。`], [f.name, '願效犬馬之勞，與主公共度難關！'], ['', `${f.name}加入了我軍，駐守${dest.name}。`]] }];
  }

  function poachChance(s, g, t) {
    if (t.ruler) return 0;
    const lord = s.factions[t.faction] && s.generals[s.factions[t.faction].ruler];
    const p = T.recruit.poachBase + (g.cha - t.loyalty) / 100 * T.recruit.poachCha - (lord ? Math.max(0, lord.cha - 70) / 200 : 0) + ((skillOf(g) || {}).recruit || 0) + (TK.Hegemony ? TK.Hegemony.recruitBonus(s, g.faction) : 0) + (TK.Emperor ? TK.Emperor.recruitBonus(s, g.faction) : 0);
    const gw = Math.min(T.recruit.poachGoodwillMax, ((t.goodwill || {})[g.faction] || 0) * T.recruit.poachGoodwill);
    return clamp(p + gw, 0, T.recruit.poachMax);
  }

  // 忠誠：野心大的武將忠誠會慢慢下降（君主魅力高則較穩）；太低時可能出奔
  function loyaltyTick(s) {
    const L = T.loyalty;
    for (const g of Object.values(s.generals)) {
      if (g.status !== 'active' || g.ruler || !g.faction) continue;
      const f = s.factions[g.faction], lord = f && s.generals[f.ruler];
      const amb = (g.lead + g.war + g.int) / 3;
      const p = (L.driftBase + Math.max(0, amb - 60) / 100 * L.driftAmbition - (lord ? (lord.cha - 60) / 100 * L.driftCha : 0)) * ((skillOf(lord) || {}).benevolence || 1);
      if (g.loyalty > L.floor && rand(s) < p) g.loyalty = Math.max(L.floor, g.loyalty - rint(s, L.dropMin, L.dropMax));
      if (g.loyalty < L.desertBelow && rand(s) < L.desert && citiesOf(s, g.faction).length > 1) {
        const from = g.faction;
        g.faction = null; g.status = 'free'; g.hidden = false; g.loyalty = 0;
        addLog(s, `${g.name}對${factionName(s, from)}心生不滿，離開${s.cities[g.city].name}出奔了！`, 'major', [from]);
      }
    }
  }

  // 被俘的君主不能關押：只能斬首（對方由繼承人接任）或釋放（回到本國）
  function capturedRulers(s, fid) {
    return Object.values(s.generals).filter((g) => g.status === 'prisoner' && g.ruler && g.city && s.cities[g.city].owner === fid);
  }
  function settleRuler(s, t, execute) {
    const fid = t.formerFaction, f = s.factions[fid];
    const reigning = f && f.alive && f.ruler === t.name;
    if (execute) {
      if (reigning) { rulerDies(s, fid, `${t.name}被處斬了。`); return `處斬了${t.name}`; }
      t.status = 'dead'; t.ruler = false; t.city = null;
      addLog(s, `${t.name}被處斬了。`, 'major', fid ? [fid] : []);
      return `處斬了${t.name}`;
    }
    const home = reigning ? citiesOf(s, fid).sort((a, b) => b.troops - a.troops)[0] : null;
    if (home) {
      joinFaction(t, fid, 100);
      t.city = home.id;
      addLog(s, `${t.name}獲釋，回到${home.name}。`, 'major', [fid]);
      return `釋放了${t.name}，${t.name}回到${home.name}`;
    }
    t.ruler = false; t.status = 'free'; t.hidden = false;
    return `釋放了${t.name}`;
  }
  // 電腦方（以及沒處理的玩家）當場決定被俘君主的去留
  function aiSettleRulers(s, fid) {
    for (const t of capturedRulers(s, fid)) settleRuler(s, t, rand(s) < T.recruit.rulerExecute);
  }

  // 君主去世：由繼承人（資料指定，否則魅力最高者）接任
  function rulerDies(s, fid, why) {
    const f = s.factions[fid];
    if (!f || !f.alive) return;
    const old = s.generals[f.ruler];
    const oldCity = old && old.city;
    if (old) { old.status = 'dead'; old.ruler = false; old.city = null; addLog(s, why || `${old.name}去世了。`, 'major', [fid]); }
    const act = (g) => g && g.status === 'active' && g.faction === fid;
    let heir = (f.heirs || []).map((n) => s.generals[n]).find(act);
    if (!heir) heir = Object.values(s.generals).filter(act).sort((a, b) => b.cha - a.cha)[0];
    // 寶物傳給繼承人；沒有繼承人就留在城中
    if (old && TK.Treasures) TK.Treasures.bequeath(s, old, heir, oldCity);
    if (!heir) { destroyFaction(s, fid); return; }
    heir.ruler = true;
    heir.loyalty = 100;
    f.ruler = heir.name;
    // 「某某軍」跟著新君主改名；魏、吳、司馬氏這類國號或家族名保留
    if (/軍$/.test(f.name)) {
      f.name = `${heir.name}軍`;
      addLog(s, `${heir.name}繼承大業，勢力改稱${f.name}。`, 'major', [fid]);
    } else addLog(s, `${heir.name}繼承大業，成為${f.name}之主。`, 'major', [fid]);
  }

  function destroyFaction(s, fid) {
    const f = s.factions[fid];
    f.alive = false;
    // 君主身亡又無人繼承時，剩下的城成為無主之地
    for (const c of Object.values(s.cities)) if (c.owner === fid) c.owner = null;
    for (const g of Object.values(s.generals)) {
      if (g.faction === fid && g.status === 'active') {
        g.faction = null;
        g.status = 'free';
        g.hidden = false;
      }
    }
    addLog(s, `${f.name}滅亡了。`, 'major', [fid]);
  }

  // ---------- 回合結算 ----------
  function endTurn(s) {
    if (s.over) return [];
    ensure(s);
    if (TK.Diplomacy) TK.Diplomacy.dropStale(s);
    // 玩家（多人連線時是每一位真人）委任的城：太守先代為處理本月內政
    for (const id of Object.keys(s.factions)) if (isHuman(s, id) && s.factions[id].alive && TK.AI.delegate) TK.AI.delegate(s, id);
    const order = Object.keys(s.factions).filter((id) => !isHuman(s, id) && s.factions[id].alive);
    // 打亂 AI 順序
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s) * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const fid of order) {
      if (s.factions[fid].alive && !s.over) {
        if (TK.Diplomacy) TK.Diplomacy.aiConsider(s, fid);
        TK.AI.run(s, fid);
      }
      checkEnd(s);
    }
    monthEnd(s);
    const fired = TK.Events ? TK.Events.run(s) : [];
    // 已分勝負的那個月不再發霸業里程碑
    if (TK.Hegemony && !checkEnd(s)) fired.push(...TK.Hegemony.monthTick(s));
    if (TK.Emperor && !s.over) fired.push(...TK.Emperor.monthTick(s));
    if (!s.over) fired.push(...underdogTick(s));
    checkEnd(s);
    return fired;
  }

  // 依道路找最近的某勢力城（名馬突圍用）；沒有就回傳 null
  function nearestRefuge(s, from, fid) {
    const seen = new Set([from]);
    let q = [from];
    while (q.length) {
      const next = [];
      for (const id of q) for (const n of neighbors(s, id)) {
        if (seen.has(n)) continue;
        seen.add(n);
        if (s.cities[n].owner === fid) return n;
        next.push(n);
      }
      q = next;
    }
    return null;
  }

  function monthEnd(s) {
    for (const fid of playersOf(s)) {
      const box = fid === s.player ? s.stats : statBox(s, fid);
      if (box) box.peakCities = Math.max(box.peakCities || 0, citiesOf(s, fid).length);
    }
    for (const fid of Object.keys(s.factions)) aiSettleRulers(s, fid);
    loyaltyTick(s);
    if (TK.Treasures) { TK.Treasures.tidy(s); TK.Treasures.rumor(s); }
    for (const c of Object.values(s.cities)) {
      if (!c.owner) {
        // 無主城緩慢恢復守軍
        c.troops = Math.min(c.troops + 100, 12000);
        continue;
      }
      const ord = 0.5 + c.order / 200;
      c.gold += Math.round(goldIncome(c, s) * incomeMult(s, c.owner));
      const gov = governorOf(s, c);
      if (gov && gov.cha >= 60 && c.order < 100) c.order = Math.min(100, c.order + 1);
      if (s.month === 7) {
        const harvest = Math.round(c.farm * T.economy.harvestPerFarm * ord * (s.harvest_mult || 1) * incomeMult(s, c.owner));
        c.food += harvest;
        if (isHuman(s, c.owner)) addLog(s, `${c.name}秋收，得糧 ${harvest}`, 'info', [c.owner]);
      }
      // 軍餉：每 250 兵每月 1 金，付不出時部分士兵逃散
      const pay = upkeep(c);
      if (c.gold >= pay) c.gold -= pay;
      else {
        const left = Math.round(c.troops * T.economy.desertUnpaid);
        c.gold = 0; c.troops -= left;
        addLog(s, `${c.name}欠餉，${left} 兵逃散`, 'warn', [c.owner]);
      }
      c.food -= Math.ceil(c.troops / T.economy.foodPer);
      if (c.food < 0) {
        c.food = 0;
        const lost = Math.round(c.troops * T.economy.desertStarve);
        c.troops -= lost;
        c.order = Math.max(0, c.order - 5);
        addLog(s, `${c.name}缺糧，${lost} 兵逃散`, 'warn', [c.owner]);
      }
      c.pop = Math.max(10000, Math.round(c.pop * (1 + (c.order - 40) / 20000)));
      if (c.train > 50 && c.troops > 0 && rand(s) < 0.3) c.train -= 1;
    }
    if (s.month === 7) s.harvest_mult = 1;
    if (TK.Diplomacy) TK.Diplomacy.monthTick(s);
    for (const g of Object.values(s.generals)) g.acted = false;
    s.month += 1;
    if (s.month > 12) { s.month = 1; s.year += 1; }
  }

  function checkEnd(s) {
    if (s.over) return s.over;
    const alive = Object.values(s.factions).filter((f) => f.alive);
    // 多人連線：有人統一天下才結束（over.faction＝統一的勢力）；所有真人勢力都覆滅也結束。
    // 個別玩家覆滅後留下來觀戰；勝負由各自的畫面依 over.faction 判斷
    if (s.mp) {
      const owner = Object.values(s.cities)[0].owner;
      if (owner && Object.values(s.cities).every((c) => c.owner === owner)) {
        s.over = { result: owner === s.player ? 'win' : 'lose', faction: owner };
        addLog(s, `${s.factions[owner].name}統一天下！`, 'major', [owner]);
      } else if (!(s.mp.humans || []).some((fid) => s.factions[fid] && s.factions[fid].alive)) {
        s.over = { result: 'lose', faction: null };
      }
      return s.over;
    }
    if (s.player && s.factions[s.player] && !s.factions[s.player].alive) {
      s.over = { result: 'lose' };
      addLog(s, '我軍覆滅……', 'major', [s.player]);
    } else if (s.player && Object.values(s.cities).every((c) => c.owner === s.player)) {
      s.over = { result: 'win' };
      addLog(s, `${s.factions[s.player].name}統一天下！`, 'major', [s.player]);
    } else if (!s.player || !s.factions[s.player]) {
      if (alive.length === 1 && Object.values(s.cities).every((c) => c.owner === alive[0].id)) {
        s.over = { result: 'unified', faction: alive[0].id };
      }
    }
    return s.over;
  }

  function powerOf(s, fid) {
    const cs = citiesOf(s, fid);
    return {
      cities: cs.length,
      troops: cs.reduce((a, c) => a + c.troops, 0),
      gold: cs.reduce((a, c) => a + c.gold, 0),
      food: cs.reduce((a, c) => a + c.food, 0),
      generals: Object.values(s.generals).filter((g) => g.faction === fid && g.status === 'active').length,
    };
  }

  TK.Engine = {
    duel, duelPower, isHuman, playersOf,
    destroyFaction, DIFFICULTY, diff, tradeQuote, stat, report, skillOf, skillDesc, skillDescOf, sideSkills, terrainOf, tacticChance, tacticHit, battleOffer, ORDERS, battleStart, battleRound, battleEnd, troopCap, goldIncome, upkeep, strategistOf, governorOf,
    MAX, DEV, newGame, reinforcePlan, exec, endTurn, monthEnd, checkEnd, battle, rulerDies, capturedRulers, settleRuler, poachChance, poachCost, freeHint, underdogTick, feastCost, ensure,
    neighbors, citiesOf, generalsIn, officers, factionName, dateStr, addLog,
    maxDraft, recruitChance, powerOf, rand, rint, pick, clamp,
    UNITS, UNIT_KEYS, BEATS, APT_MULT, matchup, aptitude, mixOf, scaleMix, unitsTotal, mixName, fractions, addUnits, takeUnits,
  };
})(globalThis.TK = globalThis.TK || {});
