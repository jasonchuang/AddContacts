/* 歷史事件（歐洲三款共用）：依條件觸發，執行效果並以對話演出；劇本專屬事件在各款的 events.js。
 * 自由模式只會發生非歷史事件（歉收、豐收）。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine;
  const COMMON = TK.THEME.common || [
    { id: 'badharvest', title: '歉收', historical: false, repeat: true, cooldown: 24, cond: { month: 6, chance: 0.1 }, effects: [{ do: 'harvest_mult', mult: 0.6 }],
      lines: [['', '春寒與連綿的雨水毀了各地的麥田，今年的收成恐怕只有往年的六成。']] },
    { id: 'goodharvest', title: '豐收', historical: false, repeat: true, cooldown: 24, cond: { month: 6, chance: 0.1 }, effects: [{ do: 'harvest_mult', mult: 1.4 }],
      lines: [['', '天氣和暖，各地麥穗飽滿，今年可望豐收。']] },
  ];
  const at = (a) => E().ym(...a);
  const alive = (s, id) => E().active(s.factions[id]), fighting = (s, id) => alive(s, id) && !s.factions[id].calm;

  // 這個陣營至少握有其中一座城：[陣營, [城…]]，用來判斷戰線推到哪裡
  const holds = (s, [side, ids]) => ids.some((id) => s.cities[id] && E().sideOf(s, s.cities[id].owner) === side);

  function check(s, c) {
    const now = E().ymOf(s), done = s.events_done, flags = s.flags || {};
    if (c.from && now < at(c.from)) return false;
    if (c.until && now > at(c.until)) return false;
    if (c.month && !E().monthHit(s, c.month)) return false;
    if ((c.fighting || []).some((f) => !fighting(s, f))) return false;            // 這些國家都在參戰
    if ((c.neutral || []).some((f) => !TK.Diplomacy.neutral(s.factions[f]))) return false; // 這些國家還是中立
    if ((c.calm || []).some((f) => !alive(s, f) || !s.factions[f].calm)) return false;    // 這些國家有陣營但還沒參戰
    for (const [city, f] of Object.entries(c.owner || {})) if ((s.cities[city] || {}).owner !== f) return false; // 舊存檔可能沒有後來補上的城
    if (c.hold && !holds(s, c.hold)) return false;
    if ((c.gone || []).some((f) => alive(s, f))) return false; // 這些勢力已經滅亡或退出
    for (const [f, n] of Object.entries(c.size || {})) if (E().citiesOf(s, f).length < n) return false; // 這個勢力至少有幾座城
    if ((c.active || []).some((n) => !s.generals[n] || s.generals[n].status !== 'active')) return false;
    if ((c.after || []).some((id) => done[id] === undefined)) return false;
    if ((c.later || []).some((id) => done[id] === now)) return false; // 這些事件就在這個月發生：等下個月再來（讓玩家先做完決定）
    if (c.player && s.player !== c.player) return false;
    if (c.not_player && [].concat(c.not_player).includes(s.player)) return false;
    // 這個陣營的城比開戰時少（居於劣勢）
    if (c.losing && E().sideCities(s, c.losing) >= (s.base || s.start)[c.losing]) return false;
    if ((c.flags || []).some((f) => !flags[f])) return false;
    if ((c.not_flags || []).some((f) => flags[f])) return false;
    return !(c.chance && E().rand(s) >= c.chance);
  }
  const capital = (s, fid) => { const f = s.factions[fid], own = E().citiesOf(s, fid); return own.find((c) => (f.core || []).includes(c.id)) || own[0] || null; };

  function apply(s, e) {
    const Eng = E(), c = e.city && s.cities[e.city];
    if (e.faction && !['join_war', 'ruler', 'cede'].includes(e.do) && !alive(s, e.faction)) return;
    if (e.if_owner && (!c || c.owner !== e.if_owner)) return;
    switch (e.do) {
      case 'harvest_mult': s.harvest_mult = e.mult; break;
      case 'flag': s.flags[e.name] = e.value === undefined ? true : e.value; break;
      case 'join_war': Eng.joinWar(s, e.faction, e.side, e.why, e.force); break;
      case 'leave_war': Eng.leaveWar(s, e.faction, e.why); break;
      case 'ruler': Eng.rulerChange(s, e.faction, e.heir, e.why, e.status); break;
      // 士氣（戰力倍率，乘在目前的值上）
      case 'morale': s.morale[e.faction] = Math.round((s.morale[e.faction] || 1) * e.mult * 100) / 100; break;
      case 'order': for (const x of Eng.citiesOf(s, e.faction)) x.order = Math.max(5, Math.min(100, x.order + e.amount)); break;
      case 'gold': { const cap = capital(s, e.faction); if (cap) cap.gold = Math.max(0, cap.gold + e.amount); break; }
      // 援軍：放到指定城（不在手上就放首都）
      case 'troops': {
        const to = c && c.owner === e.faction ? c : capital(s, e.faction);
        if (to) Eng.addUnits(to, Eng.scaleMix(e.mix || { inf: 0.7, art: 0.3 }, e.amount), 70);
        break;
      }
      case 'lose': { if (c && c.owner === e.faction) { c.troops = Math.round(c.troops * (1 - e.ratio)); Eng.mixOf(c); } break; }
      case 'city_add': if (c) c[e.field] = Math.max(0, Math.min(Eng.MAX[e.field] || Infinity, (c[e.field] || 0) + e.amount)); break;
      // 割讓：城若還在 from 手上就轉給 faction（原守將退走）
      case 'cede': for (const id of e.cities) {
        const x = s.cities[id];
        if (x.owner !== e.from) continue;
        const keep = Eng.citiesOf(s, e.from).filter((y) => !e.cities.includes(y.id)), back = keep.find((y) => Eng.neighbors(s, id).includes(y.id)) || keep[0];
        // 交給盟友：守軍以外的部隊退到鄰近的己方城，不能憑空消失（#71）
        const left = x.troops - (e.garrison || 8000);
        if (back && left > 0 && Eng.allied(s, e.from, e.faction)) Eng.addUnits(back, Eng.scaleMix(Eng.mixOf(x), left), x.train);
        for (const g of Eng.officers(s, id)) g.city = back ? back.id : g.city;
        Object.assign(x, { owner: e.faction, troops: e.garrison || 8000, mix: null, trench: 0, governor: null, locked: !Eng.sideOf(s, e.faction) });
        Eng.mixOf(x);
      }
        if (s.factions[e.from] && s.factions[e.from].alive && !Eng.citiesOf(s, e.from).length) Eng.leaveWar(s, e.from, e.why);
        break;
      // 海上撤退：城裡的部隊依兵種比例撤到第一座還在手上的城（to），將領全部同行；留下後衛（garrison），城交給盟友（give）接防
      case 'evacuate': {
        const to = (e.to || []).map((id) => s.cities[id]).find((x) => x.owner === e.faction);
        if (!c || c.owner !== e.faction || !to) break;
        const u = Eng.emptyUnits(), mix = Eng.mixOf(c);
        for (const k of Eng.UNIT_KEYS) u[k] = Math.floor(mix[k] * (e.keep[k] || 0));
        Eng.addUnits(to, u, c.train);
        for (const g of Eng.officers(s, c.id)) g.city = to.id;
        Object.assign(c, { owner: fighting(s, e.give) ? e.give : c.owner, troops: e.garrison || 5000, mix: null, governor: null });
        c.mix = Eng.scaleMix({ inf: 0.85, art: 0.15 }, c.troops);
        s.flags.evacuated = (s.flags.evacuated || 0) + Eng.unitsTotal(u);
        break;
      }
      // 電腦重新部署：把 to 列出的己方城的兵合在一起，依比例重新分配（可以分給盟友的城），將領就位、囤好軍糧（supply）；玩家的國家不動，除非是玩家自己選的（force）
      case 'deploy': {
        if (e.faction === s.player && !e.force) break;
        const ids = Object.keys(e.to).filter((id) => s.cities[id].owner === e.faction || Eng.allied(s, e.faction, s.cities[id].owner)), own = ids.filter((id) => s.cities[id].owner === e.faction);
        const pool = Eng.emptyUnits(), sum = ids.reduce((a, id) => a + e.to[id], 0);
        for (const id of own) { const m = Eng.mixOf(s.cities[id]); for (const k of Eng.UNIT_KEYS) pool[k] += m[k]; }
        for (const id of own) Object.assign(s.cities[id], { troops: 0, mix: Eng.emptyUnits() });
        for (const id of ids) { const u = Eng.emptyUnits(); for (const k of Eng.UNIT_KEYS) u[k] = Math.floor(pool[k] * e.to[id] / sum); Eng.addUnits(s.cities[id], u, 65); }
        if (e.supply) for (const id of own) s.cities[id].food = Math.max(s.cities[id].food, Math.round(s.cities[id].troops * e.supply)); // 開戰前囤積的軍糧（每兵幾份）
        for (const [id, names] of Object.entries(e.people || {})) if (s.cities[id].owner === e.faction) for (const n of names.split(' ')) { const g = s.generals[n]; if (g && g.faction === e.faction && g.status === 'active') g.city = id; }
        break;
      }
      // 重設「開戰時的城數」：給 losing 條件用（例：1938 劇本到 1940 年才全面開戰）
      case 'baseline': s.base = { A: Eng.sideCities(s, 'A'), B: Eng.sideCities(s, 'B') }; break;
      // 改變核心城市（例：政府遷往海外繼續作戰）
      case 'core': { const f = s.factions[e.faction]; f.core = e.cities.slice(); f.lost = 0; break; }
      // 人物登場：加入勢力
      case 'arrive': {
        const g = s.generals[e.general], to = c && c.owner === e.faction ? c : capital(s, e.faction);
        if (g && to && g.status === 'waiting') Object.assign(g, { status: 'active', hidden: false, faction: e.faction, city: to.id, acted: false });
        break;
      }
      case 'die': { const g = s.generals[e.general]; if (g && !g.ruler && g.status !== 'dead') { Object.assign(g, { status: e.status || 'dead', city: null }); s.reserve = s.reserve.filter((r) => r.name !== g.name); } break; }
      // 改投：人物離開原來的勢力，加入 faction（君主不會改投；勢力滅亡後退隱的人也可以延攬）
      case 'defect': {
        const g = s.generals[e.general], to = c && c.owner === e.faction ? c : capital(s, e.faction);
        if (!g || !to || g.ruler || g.faction === e.faction || !['active', 'away', 'retired'].includes(g.status) || (e.from && g.faction && g.faction !== e.from)) break;
        if (g.faction && (s.factions[g.faction] || {}).strategist === g.id) s.factions[g.faction].strategist = null;
        s.reserve = s.reserve.filter((r) => r.name !== g.name);
        Object.assign(g, { faction: e.faction, status: 'active', city: to.id, acted: false });
        break;
      }
      // 將領調動：指定的將領前往自己國家的某座城
      case 'move': { const to = s.cities[e.to]; if (to && to.owner === e.from) for (const n of e.generals) { const g = s.generals[n]; if (g && g.status === 'active' && g.faction === e.from) g.city = to.id; } break; }
      case 'strategist': { const g = s.generals[e.general]; if (g && g.faction === e.faction && !g.ruler && e.faction !== s.player) s.factions[e.faction].strategist = g.id; break; }
      // 停戰：這些國家回到「尚未交戰」；restore：互相佔領的城還給原主
      case 'truce': {
        for (const id of e.factions) if (alive(s, id)) { s.factions[id].calm = true; s.factions[id].lost = 0; }
        if (e.restore) for (const x of Object.values(s.cities)) if (x.home && x.home !== x.owner && e.restore.includes(x.home) && e.restore.includes(x.owner) && alive(s, x.home)) {
          const from = x.owner;
          for (const g of Eng.officers(s, x.id)) { const back = Eng.citiesOf(s, from).find((y) => y.id !== x.id && y.home === from); if (back) g.city = back.id; }
          Object.assign(x, { owner: x.home, governor: null });
        }
        break;
      }
      // 改國號（例：西班牙殖民地獨立為墨西哥）；專屬規則自訂的效果
      case 'rename': s.factions[e.faction].name = e.name; break;
      case 'rule': { const R = Eng.rulesOf(s); R[e.call](s, e); break; }
      case 'settle': if (s.player && !s.over) Eng.settle(s, 'limit'); else if (!s.player) s.over = { result: 'limit' }; break;
      default: throw new Error(`未知的事件效果 ${e.do}`);
    }
  }
  const own = (s) => (TK.scenarioById(s.scenario) || {}).events || [];
  // 每月檢查一次，回傳觸發的事件
  function run(s) {
    const now = E().ymOf(s), fired = [];
    for (const ev of COMMON.concat(own(s))) {
      if (s.over) break;
      if (ev.historical !== false && s.mode !== 'historical') continue;
      const last = s.events_done[ev.id];
      if (last !== undefined && (!ev.repeat || now - last < (ev.cooldown || 12))) continue;
      if (!check(s, ev.cond)) continue;
      s.events_done[ev.id] = now;
      for (const e of ev.effects || []) apply(s, e);
      // 抉擇：玩家自己選（s.choices）；電腦依 aiChoice
      if (ev.choices) {
        if (ev.chooser === s.player) (s.choices = s.choices || []).push(ev.id);
        else choose(s, ev.id, ev.aiChoice || 0, true);
      }
      E().addLog(s, `【${ev.title}】${ev.lines[0][1]}`, 'major', []);
      fired.push(ev);
    }
    return fired;
  }
  const findEvent = (s, id) => COMMON.concat(own(s)).find((e) => e.id === id) || null;
  function choose(s, id, idx, auto) {
    const ev = findEvent(s, id), c = ev && ev.choices && ev.choices[idx];
    if (!c) return null;
    if (!auto) { s.choices = (s.choices || []).filter((x) => x !== id); if (TK.Aftermath) TK.Aftermath.note(s, id, idx); }
    for (const e of c.effects || []) apply(s, e);
    E().addLog(s, `【${ev.title}】${c.label}：${c.lines[c.lines.length - 1][1]}`, 'major', []);
    E().checkEnd(s);
    return c;
  }
  TK.Events = { holds, COMMON, apply, run, check, choose, findEvent, capital };
})(globalThis.TK = globalThis.TK || {});
