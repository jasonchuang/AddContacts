/* 霸業：爵位（群雄→公→王→帝）、都城與遷都、霸業里程碑
 * 數值都在 tuning.js 的 hegemony；這個檔案不碰畫面。
 */
(function (TK) {
  'use strict';
  const T = () => TK.TUNING.hegemony;
  const E = () => TK.Engine;
  const D = () => TK.Diplomacy;

  const RANKS = ['群雄', '公', '王', '帝'];
  // 晉爵時的稱號：「魏公」「魏王」之類，用君主所在都城的名字當國號
  function rankTitle(s, fid, rank) {
    const r = rank === undefined ? rankOf(s, fid) : rank;
    if (!r) return '群雄';
    const cap = capitalOf(s, fid);
    return `${cap ? cap.name : ''}${RANKS[r]}`;
  }
  function rankOf(s, fid) { return (s.factions[fid] && s.factions[fid].rank) || 0; }

  // 都城：沒有設定（或已失去）時，以君主所在城為都城，再不然取兵最多的城
  function capitalOf(s, fid) {
    const f = s.factions[fid];
    if (!f || !f.alive) return null;
    let c = f.capital && s.cities[f.capital];
    if (c && c.owner === fid) return c;
    const ruler = s.generals[f.ruler];
    c = ruler && ruler.city && s.cities[ruler.city] && s.cities[ruler.city].owner === fid ? s.cities[ruler.city] : null;
    if (!c) c = E().citiesOf(s, fid).sort((a, b) => b.troops - a.troops)[0] || null;
    f.capital = c ? c.id : null;
    return c;
  }
  function isCapital(s, city) { return !!(city && city.owner && capitalOf(s, city.owner) === city); }

  // 戰力倍率：爵位越高士氣越盛；守都城再加成
  function power(s, fid) { return fid ? 1 + rankOf(s, fid) * T().rankPower : 1; }
  function capitalDef(s, city) { return isCapital(s, city) ? T().capitalDef : 1; }
  function recruitBonus(s, fid) { return rankOf(s, fid) * T().rankRecruit; }

  // 晉爵條件：回傳 {ok, why, next, cities, gold}
  function promoteInfo(s, fid) {
    const H = T(), r = rankOf(s, fid), next = r + 1;
    if (next >= RANKS.length) return { ok: false, why: '已經是皇帝了', next: null };
    const cap = capitalOf(s, fid);
    const have = E().citiesOf(s, fid).length;
    const needCities = H.rankCities[next];
    // 擁天子者受冊封，公、王花費打折
    const needGold = Math.round(H.rankGold[next] * (TK.Emperor ? TK.Emperor.promoteCostMult(s, fid, next) : 1));
    const kind = TK.Emperor ? TK.Emperor.promoteKind(s, fid, next) : 'normal';
    const label = next === 3 ? (kind === 'abdicate' ? '受禪稱帝' : kind === 'usurp' ? '僭號稱帝' : '登基稱帝') : `晉爵為${RANKS[next]}`;
    const info = { next, name: RANKS[next], needCities, needGold, have, gold: cap ? cap.gold : 0, kind, label };
    if (!cap) return Object.assign(info, { ok: false, why: '沒有都城' });
    if (have < needCities) return Object.assign(info, { ok: false, why: `需要 ${needCities} 座城（目前 ${have}）` });
    if (cap.gold < needGold) return Object.assign(info, { ok: false, why: `都城${cap.name}需有金 ${needGold}` });
    return Object.assign(info, { ok: true, why: '' });
  }

  function promote(s, fid) {
    const H = T(), info = promoteInfo(s, fid);
    if (!info.ok) return { ok: false, msg: info.why };
    const f = s.factions[fid], cap = capitalOf(s, fid);
    cap.gold -= info.needGold;
    f.rank = info.next;
    const envy = TK.Emperor ? TK.Emperor.envyMult(s, fid, info.next) : 1;
    if (info.kind === 'abdicate') TK.Emperor.abdicate(s, fid);
    // 群臣受封、百姓歡騰
    for (const g of Object.values(s.generals)) if (g.faction === fid && g.status === 'active' && !g.ruler) g.loyalty = Math.min(100, g.loyalty + H.rankLoyalty);
    for (const c of E().citiesOf(s, fid)) c.order = Math.min(100, c.order + H.rankOrder);
    const title = rankTitle(s, fid);
    const ruler = s.generals[f.ruler];
    // 稱王稱帝招人忌：其他勢力對他的友好度下降
    if (info.next >= H.envyRank && D()) {
      for (const o of Object.values(s.factions)) {
        if (!o.alive || o.id === fid) continue;
        const r = D().rel(s, fid, o.id);
        r.rel = Math.max(-100, r.rel - Math.round(H.envyRelation * (info.next - H.envyRank + 1) * envy));
      }
    }
    E().addLog(s, `【晉爵】${ruler ? ruler.name : f.name}進位為${title}！`, 'major', []);
    return { ok: true, msg: `${ruler ? ruler.name : f.name}進位為${title}`, rank: info.next, title, kind: info.kind };
  }

  // 遷都：都城移到指定的己方城市，君主隨之移駕
  function moveCapital(s, fid, cityId) {
    const H = T(), f = s.factions[fid], to = s.cities[cityId], from = capitalOf(s, fid);
    if (!to || to.owner !== fid) return { ok: false, msg: '只能遷到我方城市' };
    if (from === to) return { ok: false, msg: '這裡已經是都城' };
    if (from.gold < H.moveCost) return { ok: false, msg: `遷都需要都城有金 ${H.moveCost}` };
    if (s.capitalMoved === s.year * 12 + s.month) return { ok: false, msg: '本月已經遷過都了' };
    from.gold -= H.moveCost;
    from.order = Math.max(0, from.order - H.moveOrder);
    f.capital = to.id;
    s.capitalMoved = s.year * 12 + s.month;
    const ruler = s.generals[f.ruler];
    if (ruler && ruler.status === 'active') ruler.city = to.id;
    E().addLog(s, `【遷都】${f.name}自${from.name}遷都${to.name}`, 'major', []);
    return { ok: true, msg: `自${from.name}遷都${to.name}`, from: from.id, to: to.id };
  }

  // 都城陷落：全軍忠誠下降，另立都城；有爵位者威望受損
  function capitalLost(s, fid, cityId, lines) {
    const H = T(), f = s.factions[fid];
    if (!f) return;
    for (const g of Object.values(s.generals)) if (g.faction === fid && g.status === 'active' && !g.ruler) g.loyalty = Math.max(0, g.loyalty - H.capitalLoss);
    f.capital = null;
    const nc = capitalOf(s, fid);
    const t = `${f.name}的都城${s.cities[cityId].name}陷落，人心浮動${nc ? `，退守${nc.name}` : ''}`;
    if (lines) lines.push(t);
    E().addLog(s, `【都城陷落】${t}`, 'major', [fid]);
  }

  // 霸業里程碑（玩家）：城數與武將數達標時發獎勵
  function milestones(s) {
    const H = T(), out = [];
    H.milestoneCities.forEach((n, i) => out.push({ id: `c${n}`, label: `據有 ${n} 城`, kind: 'cities', n, gold: H.milestoneGold[i] }));
    H.milestoneGenerals.forEach((n, i) => out.push({ id: `g${n}`, label: `麾下武將 ${n} 人`, kind: 'generals', n, gold: H.milestoneGold[i] }));
    return out;
  }
  function progress(s, fid, m) {
    if (m.kind === 'cities') return E().citiesOf(s, fid).length;
    return Object.values(s.generals).filter((g) => g.faction === fid && g.status === 'active').length;
  }

  // 每月：檢查玩家里程碑、電腦晉爵；回傳要演出的事件（玩家的）
  function monthTick(s) {
    const H = T(), fired = [];
    s.hegemony = s.hegemony || {};
    for (const f of Object.values(s.factions)) {
      const cap = f.alive ? capitalOf(s, f.id) : null;
      if (cap) cap.order = Math.min(100, cap.order + H.capitalOrder);
    }
    const fid = s.player;
    if (fid && s.factions[fid] && s.factions[fid].alive) {
      const got = [];
      for (const m of milestones(s)) {
        if (s.hegemony[m.id] || progress(s, fid, m) < m.n) continue;
        s.hegemony[m.id] = s.year * 12 + s.month;
        got.push(m);
      }
      if (got.length) {
        const cap = capitalOf(s, fid);
        const gold = got.reduce((a, m) => a + m.gold, 0);
        if (cap) cap.gold += gold;
        for (const g of Object.values(s.generals)) if (g.faction === fid && g.status === 'active' && !g.ruler) g.loyalty = Math.min(100, g.loyalty + H.milestoneLoyalty);
        const names = got.map((m) => m.label).join('、');
        E().addLog(s, `【霸業】達成「${names}」，獲得金 ${gold}`, 'major', [fid]);
        const nx = nextGoal(s, fid);
        fired.push({ id: 'rand_milestone', art: 'heroes', title: '霸業', scene: 'palace', local: true,
          lines: [['', `霸業更進一步：${names}！`], ['', `各地豪族紛紛獻金，都城${cap ? cap.name : ''}入庫金 ${gold}，群臣忠誠上升。`], ['', nx ? `下一個目標：${nx}` : '天下大業，指日可待。']] });
      }
    }
    // 電腦：條件達成且金錢寬裕時晉爵
    for (const f of Object.values(s.factions)) {
      if (!f.alive || f.id === s.player) continue;
      const info = promoteInfo(s, f.id);
      if (!info.ok || info.gold < info.needGold * H.aiGoldMult || E().rand(s) >= H.aiChance) continue;
      const r = promote(s, f.id);
      if (r.ok && fid && info.next >= H.envyRank) {
        fired.push({ id: 'rand_promote', art: info.next === 3 ? 'emperor' : 'hanzhongwang', title: info.next === 3 ? '僭號稱帝' : '進位稱王', scene: 'palace', local: true,
          lines: [['', `${r.msg}！`], ['', info.next === 3 ? '天無二日，各路諸侯對他側目而視。' : '天下震動，各路諸侯對他戒心大增。']] });
      }
    }
    return fired;
  }

  // 下一個目標（給玩家看的提示）
  function nextGoal(s, fid) {
    const info = promoteInfo(s, fid);
    const ms = milestones(s).filter((m) => !(s.hegemony || {})[m.id]).sort((a, b) => (a.n - progress(s, fid, a)) - (b.n - progress(s, fid, b)));
    const parts = [];
    if (info.next) parts.push(`晉爵為${info.name}（${info.needCities} 城、都城金 ${info.needGold}）`);
    if (ms[0]) parts.push(`${ms[0].label}（目前 ${progress(s, fid, ms[0])}）`);
    return parts.join('；');
  }

  TK.Hegemony = { RANKS, rankOf, rankTitle, capitalOf, isCapital, power, capitalDef, recruitBonus,
    promoteInfo, promote, moveCapital, capitalLost, milestones, progress, monthTick, nextGoal };
})(globalThis.TK = globalThis.TK || {});
