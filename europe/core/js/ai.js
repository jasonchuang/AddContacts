/* 電腦勢力：規則式 AI，只透過 Engine.exec 下指令，與玩家遵守相同規則。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine;

  function defenseValue(s, city) {
    const gens = E().officers(s, city.id);
    const lead = gens.length ? Math.max.apply(null, gens.map((g) => g.lead)) : 45;
    return city.troops * (1 + city.defense / 2500) * (0.5 + lead / 200);
  }

  function threatTo(s, city) {
    let t = 0;
    for (const n of E().neighbors(s, city.id)) {
      const c = s.cities[n];
      if (!E().enemies(s, c.owner, city.owner)) continue;
      // war.seaThreat 開啟時：隔海的敵軍只算海軍載得過來的人數
      t = Math.max(t, TK.TUNING.war.seaThreat && E().isSea(s, n, city.id) ? Math.min(c.troops, E().mixOf(c).navy / E().seaNeed(s, c.owner)) : c.troops);
    }
    return t;
  }

  // 進攻方戰力（以城中最好的將領估）與守方戰力
  function atkPow(s, city, troops) {
    const gens = E().officers(s, city.id);
    const lead = gens.length ? Math.max.apply(null, gens.map((g) => g.lead)) : 45;
    const war = gens.length ? Math.max.apply(null, gens.map((g) => g.war)) : 45;
    return troops * (0.6 * lead + 0.4 * war) / 100 * (0.7 + city.train / 100 * 0.6);
  }
  function defPow(s, t, from) {
    const gens = t.owner ? E().officers(s, t.id) : [];
    const tl = gens.length ? Math.max.apply(null, gens.map((g) => g.lead)) : 45;
    const tw = gens.length ? Math.max.apply(null, gens.map((g) => g.war)) : 45;
    return Math.max(1, t.troops * (0.6 * tl + 0.4 * tw) / 100 * (0.7 + t.train / 100 * 0.6) * (TK.TUNING.units.siege ? E().wallMult(t, from ? E().fractions(E().mixOf(from)) : null) : 1 + t.defense / 2500) * Eng_trench(s, t, from));
  }
  const Eng_trench = (s, t, from) => E().trenchMult(t, from ? E().fractions(E().mixOf(from)) : null);

  // 歷史攻勢目標（劇本 plan：[[年, 月, 勢力, '城 城 …'], …]），到了日期就成為優先目標
  function goalsOf(s, fid) {
    const sc = TK.scenarioById(s.scenario), now = s.year * 12 + s.month, set = new Set();
    for (const [y, m, f, list] of (sc && sc.plan) || []) if (f === fid && y * 12 + m <= now) for (const c of list.split(/\s+/)) set.add(c);
    return set;
  }
  // 要地守軍（劇本 guard：{ 城: 兵力 }）：電腦出征或調兵時至少留下這些人；沒寫就是 0
  const guardOf = (s, city) => { const sc = TK.scenarioById(s.scenario); return (sc && sc.guard && sc.guard[city.id]) || 0; };
  // 劇本寫 convoy: true：電腦會把後方大軍沿鐵路送上前線
  const convoyOf = (s) => { const sc = TK.scenarioById(s.scenario); return !!(sc && sc.convoy); };
  // 靜坐戰（劇本 halt）：這段期間兩國的電腦不主動進攻對方；對方已經佔了自己的城就不受限
  function halted(s, a, b) {
    const sc = TK.scenarioById(s.scenario), now = s.year * 12 + s.month;
    return ((sc && sc.halt) || []).some(([from, to, x, y]) => ((x === a && y === b) || (x === b && y === a)) && now >= from[0] * 12 + from[1] && now <= to[0] * 12 + to[1])
      && !Object.values(s.cities).some((c) => c.home === a && c.owner === b);
  }
  // 該款遊戲可以限制電腦的攻擊目標（例：美國統一的原住民各族只在家園一帶作戰）
  const wants = (s, fid, t) => { const f = E().rulesOf(s).aiWants; return !f || f(s, fid, t); };
  const seaOk = (s, city, id, via) => !E().isSea(s, via, id) || E().mixOf(city).navy >= city.troops * E().seaNeed(s, city.owner) * 1.2;

  // 作戰計畫：選出最有希望攻下的目標，指定一座相鄰的我方城作為集結地，其他鄰近我方城把兵送過去
  function plan(s, fid) {
    const Eng = E();
    const goals = goalsOf(s, fid);
    let best = null;
    for (const city of Eng.citiesOf(s, fid)) {
      if (!Eng.officers(s, city.id).length) continue;
      const feeders = Eng.neighbors(s, city.id).map((id) => s.cities[id]).filter((c) => c.owner === fid);
      const pool = city.troops * 0.8 + feeders.reduce((a, c) => a + c.troops * 0.5, 0);
      for (const [n, via] of Object.entries(Eng.reach(s, city.id))) {
        const t = s.cities[n];
        if (!seaOk(s, city, n, via) || halted(s, fid, t.owner) || !wants(s, fid, t)) continue;
        const score = atkPow(s, city, pool) * Eng.powerMult(s, fid) * Eng.coldMult(s, fid, t, city.id) / (defPow(s, t, city) * Eng.powerMult(s, t.owner))
          * (1 + (t.pop / 1e7)) // 大城優先
          * (goals.has(t.id) ? 1.4 : 1); // 歷史攻勢目標
        if (!best || score > best.score) best = { score, staging: city.id, target: t.id };
      }
    }
    return best;
  }

  function concentrate(s, fid, p) {
    const Eng = E();
    if (!p || p.score < 1.1 * (s.player ? Eng.diff(s).aiAggro : 1)) return;
    const staging = s.cities[p.staging];
    for (const n of Eng.neighbors(s, staging.id)) {
      const c = s.cities[n];
      if (c.owner !== fid) continue;
      const movers = idle(s, c.id, fid).sort((a, b) => b.lead - a.lead);
      const all = Eng.officers(s, c.id);
      if (!movers.length || all.length < 2) continue;
      // 自己若也面臨威脅，只送出超出威脅一半的兵力
      const keep = Math.max(3000, threatTo(s, c) * 0.35, guardOf(s, c));
      const send = Math.floor(c.troops - keep);
      if (send < 2000) continue;
      Eng.exec(s, fid, { type: 'move', city: c.id, general: movers[0].id, dest: staging.id, troops: send, food: Math.floor(c.food * 0.3) });
    }
  }

  function idle(s, cityId, fid) {
    return E().officers(s, cityId).filter((g) => g.faction === fid && !g.acted);
  }

  // 電腦勢力自動任命官職：智略最高者為軍師，各城政務最高者為太守
  function appointOfficials(s, fid) {
    const Eng = E();
    if (!Eng.strategistOf(s, fid)) {
      const best = Object.values(s.generals).filter((g) => g.faction === fid && g.status === 'active' && !g.ruler).sort((a, b) => b.int - a.int)[0];
      const cap = Eng.citiesOf(s, fid)[0];
      if (best && cap) Eng.exec(s, fid, { type: 'appoint', role: 'strategist', city: cap.id, target: best.id });
    }
    for (const c of Eng.citiesOf(s, fid)) {
      if (Eng.governorOf(s, c)) continue;
      const best = Eng.officers(s, c.id).sort((a, b) => b.pol - a.pol)[0];
      if (best) Eng.exec(s, fid, { type: 'appoint', role: 'governor', city: c.id, target: best.id });
    }
  }

  // 估計從某城派 troops 兵攻打 target 的勝算比（>1 代表佔優）
  function estimate(s, from, troops, target) {
    return atkPow(s, from, troops) * E().powerMult(s, from.owner) * E().coldMult(s, from.owner, target, from.id) / (defPow(s, target, from) * E().powerMult(s, target.owner));
  }

  function run(s, fid) {
    const Eng = E();
    appointOfficials(s, fid);
    const cities = Eng.citiesOf(s, fid);
    const p = plan(s, fid);
    // 專屬規則的電腦行動（例：蒙古的大宴與勸降）
    if (Eng.rulesOf(s).ai) Eng.rulesOf(s).ai(s, fid, p);

    for (const city of cities) {
      if (city.owner !== fid) continue; // 本回合可能已失守

      // 缺糧（不到三個月）又有錢：派政務最高的武將買糧
      const monthly = Math.ceil(city.troops / TK.TUNING.economy.foodPer);
      if (city.commerce >= TK.TUNING.trade.minCommerce && city.food < monthly * 3) {
        const tr = idle(s, city.id, fid).sort((a, b) => b.pol - a.pol)[0];
        if (tr) {
          const q = Eng.tradeQuote(s, city, tr);
          const amt = Math.min(q.max, monthly * 4, Math.floor((city.gold - 300) * 100 / q.buy));
          if (amt >= 500) Eng.exec(s, fid, { type: 'trade', city: city.id, general: tr.id, mode: 'buy', amount: amt });
        }
      }

      // 進攻（集結地全力出擊）
      tryAttack(s, fid, city, p && p.staging === city.id ? p.target : null);

      // 內政
      const threat = threatTo(s, city);
      // 後方囤了大軍：留一位將領不做內政，等一下帶兵上前線（劇本有寫 convoy 時）
      const convoy = convoyOf(s) && !threat && !hasEnemyNeighbor(s, city) && city.troops - guardOf(s, city) >= TK.TUNING.war.convoy
        ? idle(s, city.id, fid).sort((a, b) => b.lead - a.lead)[0] : null;
      for (const g of idle(s, city.id, fid)) {
        if (g.acted || g === convoy) continue;
        // 目標兵力：經濟養得起的量（月收入的八成用於軍餉），且不超過人口上限；前線多養一些
        const income = Eng.goldIncome(city, s) * Eng.incomeMult(s, fid);
        const frontline = threat > 0 || hasEnemyNeighbor(s, city);
        const want = Math.min(Eng.troopCap(city), Math.max(8000, income * TK.TUNING.economy.upkeepPer * (frontline ? 0.9 : 0.5)));
        const unit = draftUnit(s, city, g);
        const max = Eng.maxDraft(s, city, g, unit);
        if (city.troops < want && max >= 1000 && city.gold > 300 + city.troops / 50 && city.food > city.troops / TK.TUNING.economy.foodPer * 6) {
          Eng.exec(s, fid, { type: 'draft', city: city.id, general: g.id, unit, amount: Math.min(max, Math.round(want - city.troops) + 1000, 5000) });
          continue;
        }
        if (city.train < 70 && city.troops > 3000) {
          Eng.exec(s, fid, { type: 'train', city: city.id, general: g.id });
          continue;
        }
        const opts = [
          ['order', city.order < 60 ? 3 : city.order < 90 ? 1 : 0],
          ['farm', city.farm < 999 ? 2 : 0],
          ['commerce', city.commerce < 999 ? 2 : 0],
          ['defense', city.defense < 999 ? (threat ? 2 : 0.5) : 0],
        ].filter((o) => o[1] > 0);
        if (!opts.length) { Eng.exec(s, fid, { type: 'train', city: city.id, general: g.id }); continue; }
        const total = opts.reduce((a, o) => a + o[1], 0);
        let r = Eng.rand(s) * total, choice = opts[0][0];
        for (const o of opts) { if ((r -= o[1]) <= 0) { choice = o[0]; break; } }
        Eng.exec(s, fid, { type: choice, city: city.id, general: g.id });
      }
    }

    // 裝甲突破：剛打下的城若還有能行動的將領，當月繼續前進（war.exploit 開啟時）
    if (TK.TUNING.war.exploit) for (const city of Eng.citiesOf(s, fid)) if (!cities.includes(city)) tryAttack(s, fid, city, null);

    // 依作戰計畫集結兵力
    concentrate(s, fid, p);

    if (Eng.calm(s, fid)) return; // 還沒參戰就沒有前線，部隊留在駐地

    // 後方往前線輸送兵力與武將：有作戰計畫時，沿著我方領土的最短路線送往集結地
    const dist = p ? distances(s, fid, p.staging) : null;
    for (const city of Eng.citiesOf(s, fid)) {
      if (threatTo(s, city) > 0 || hasEnemyNeighbor(s, city)) continue;
      // 有鐵路可以一次多走幾站（劇本有寫 convoy 時）；否則只送到隔壁城
      const fronts = (convoyOf(s) ? Eng.railTo(s, city.id) : Eng.neighbors(s, city.id)).map((id) => s.cities[id]).filter((c) => c.owner === fid);
      if (!fronts.length) continue;
      let dest;
      if (dist && dist[city.id] != null) {
        dest = fronts.filter((c) => dist[c.id] != null && dist[c.id] < dist[city.id]).sort((a, b) => dist[a.id] - dist[b.id])[0];
      }
      dest = dest || fronts.sort((a, b) => threatTo(s, b) - threatTo(s, a))[0];
      const movers = idle(s, city.id, fid).sort((a, b) => b.lead - a.lead);
      const all = Eng.officers(s, city.id);
      // 後方安全的城可以不留武將；兵太少就不必送
      const spare = city.troops - guardOf(s, city);
      if (!movers.length || city.troops < 3000 || spare < 1000) continue;
      const carrier = movers[0];
      const extra = all.length >= 4 && movers.length >= 2 ? [movers[1].id] : [];
      Eng.exec(s, fid, {
        type: 'move', city: city.id, general: carrier.id, dest: dest.id, generals: extra,
        troops: Math.min(spare, Math.floor(city.troops * (all.length < 2 ? 0.9 : 0.7))), gold: Math.floor(city.gold * 0.3), food: Math.floor(city.food * 0.3),
      });
    }
  }

  // 我方領土內，各城到某城的步數
  function distances(s, fid, from) {
    const Eng = E();
    const d = { [from]: 0 };
    const q = [from];
    while (q.length) {
      const cur = q.shift();
      for (const n of Eng.neighbors(s, cur)) {
        if (d[n] != null || s.cities[n].owner !== fid) continue;
        d[n] = d[cur] + 1;
        q.push(n);
      }
    }
    return d;
  }

  // 選擇徵募的兵種：剋制鄰近敵軍最多的兵種，並參考武將適性與金錢
  function draftUnit(s, city, g) {
    const Eng = E();
    const enemy = Eng.emptyUnits();
    for (const n of Eng.neighbors(s, city.id)) {
      const c = s.cities[n];
      if (!Eng.enemies(s, city.owner, c.owner)) continue;
      const m = Eng.mixOf(c);
      for (const k of Eng.UNIT_KEYS) enemy[k] += m[k];
    }
    const own = Eng.fractions(Eng.mixOf(city));
    const foes = Eng.neighbors(s, city.id).map((n) => s.cities[n]).filter((c) => Eng.enemies(s, city.owner, c.owner));
    let best = 'inf', bestScore = -1;
    for (const k of Eng.UNIT_KEYS) {
      if (!Eng.canDraft(city, k, s)) continue;
      let score = 0;
      for (const d of Eng.UNIT_KEYS) score += enemy[d] * Eng.matchup(k, d);
      // 每兵戰力（坦克、空軍較強；海軍只在港口城有用），並偏好城內比例還少的兵種，避免全是步兵
      // 海軍：鄰近的敵城是港口才有用
      score *= k === 'navy' ? (foes.some((c) => c.port) ? TK.TUNING.units.navyPort * 0.8 : TK.TUNING.units.navyInland) : Eng.unitWeight(k, s, city);
      score *= 1.4 - (own[k] || 0);
      score *= Eng.APT_MULT[Eng.aptitude(g, k)];
      if (city.gold < Eng.UNITS[k].cost * 3) score *= 0.5;
      score *= 0.9 + Eng.rand(s) * 0.2;
      if (score > bestScore) { bestScore = score; best = k; }
    }
    return best;
  }

  function hasEnemyNeighbor(s, city) {
    return E().neighbors(s, city.id).some((id) => E().enemies(s, city.owner, s.cities[id].owner));
  }

  function tryAttack(s, fid, city, focus) {
    const Eng = E();
    const avail = idle(s, city.id, fid).sort((a, b) => (b.lead + b.war) - (a.lead + a.war));
    const all = Eng.officers(s, city.id);
    if (!avail.length || city.troops < (TK.TUNING.war.aiMin || 8000)) return;
    const targets = Object.entries(Eng.reach(s, city.id)).filter(([id, via]) => seaOk(s, city, id, via)).map(([id]) => s.cities[id]).filter((t) => !halted(s, fid, t.owner) && wants(s, fid, t));
    if (!targets.length) return;

    const army = avail.slice(0, Math.min(TK.TUNING.battle.aiArmy, all.length > 1 ? Math.min(avail.length, all.length - 1) : 1));
    const troops = Math.min(Math.floor(city.troops * (focus ? 0.85 : 0.75)), city.troops - guardOf(s, city));
    if (troops < 1000) return;
    const lead = army[0].lead, war = Math.max.apply(null, army.map((g) => g.war));
    const myPow = troops * (0.6 * lead + 0.4 * war) / 100 * (0.7 + city.train / 100 * 0.6) * Eng.powerMult(s, fid);
    const goals = goalsOf(s, fid);
    let best = null, bestRatio = 0;
    for (const t of targets) {
      const ratio = myPow * Eng.coldMult(s, fid, t, city.id) / (defPow(s, t, city) * Eng.powerMult(s, t.owner)) * (goals.has(t.id) ? 1.2 : 1);
      if (ratio > bestRatio) { bestRatio = ratio; best = t; }
    }
    // 留守兵力也要夠應付其他鄰敵
    const remain = city.troops - troops;
    const aggro = (s.player && Eng.enemies(s, fid, s.player) ? Eng.diff(s).aiAggro : 1) * TK.TUNING.war.aggro;
    if (best && bestRatio > (focus && best.id === focus ? 1.12 : 1.25) * aggro && (remain >= threatTo(s, city) * 0.5 || Eng.rand(s) < 0.08) && city.food > troops / 10 + 1000) {
      Eng.exec(s, fid, { type: 'attack', city: city.id, general: army[0].id, generals: army.map((g) => g.id), target: best.id, troops });
    }
  }

  TK.AI = { run, threatTo, defenseValue, estimate, appointOfficials };
})(globalThis.TK = globalThis.TK || {});
