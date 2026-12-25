/* 歷史事件：依條件觸發，執行效果並以對話演出。事件文字為本作原創。
 * 自由模式只會發生非歷史事件（蝗災、豐年）。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine;
  const D = () => TK.Diplomacy;

  // 通用事件（各劇本皆可能發生）；劇本專屬事件在 scenarios.js
  const EVENTS = [
    {
      id: 'locusts', title: '蝗災', historical: false, repeat: true, cooldown: 24,
      cond: { month: 6, chance: 0.1 },
      effects: [{ do: 'harvest_mult', mult: 0.5 }],
      lines: [['', '各地蝗蟲蔽天，今年秋收恐怕只有往年的一半。']],
    },
    {
      id: 'bumper', title: '豐年', historical: false, repeat: true, cooldown: 24,
      cond: { month: 6, chance: 0.1 },
      effects: [{ do: 'harvest_mult', mult: 1.4 }],
      lines: [['', '風調雨順，今年各地可望豐收。']],
    },
  ];

  const ym = (y, m) => y * 12 + m - 1;
  const alive = (s, f) => s.factions[f] && s.factions[f].alive;
  function near(s, fid, city) {
    if (s.cities[city].owner === fid) return true;
    return E().neighbors(s, city).some((n) => s.cities[n].owner === fid);
  }
  function adjacent(s, a, b) {
    return E().citiesOf(s, a).some((c) => E().neighbors(s, c.id).some((n) => s.cities[n].owner === b));
  }

  function check(s, cond) {
    const now = ym(s.year, s.month);
    if (cond.from && now < ym(...cond.from)) return false;
    if (cond.until && now > ym(...cond.until)) return false;
    if (cond.month && s.month !== cond.month) return false;
    if ((cond.alive || []).some((f) => !alive(s, f))) return false;
    for (const [f, cs] of Object.entries(cond.owns || {})) if (cs.some((c) => s.cities[c].owner !== f)) return false;
    if (cond.near && !near(s, cond.near[0], cond.near[1])) return false;
    if (cond.neutral_city && s.cities[cond.neutral_city].owner) return false;
    for (const [c, f] of Object.entries(cond.city_owner_not || {})) if (s.cities[c].owner === f) return false;
    for (const [n, f] of Object.entries(cond.general_faction || {})) {
      const g = s.generals[n];
      if (!g || g.status !== 'active' || g.faction !== f) return false;
    }
    for (const n of cond.general_free || []) {
      const g = s.generals[n];
      if (!g || g.status !== 'free') return false;
    }
    for (const [n, f] of Object.entries(cond.general_elsewhere || {})) {
      const g = s.generals[n];
      if (!g || g.status === 'dead' || g.status === 'free' || g.ruler) return false;
      if (g.status === 'active' && g.faction === f) return false;
    }
    for (const [f, n] of Object.entries(cond.cities_at_least || {})) if (E().citiesOf(s, f).length < n) return false;
    if (cond.adjacent_factions && !adjacent(s, cond.adjacent_factions[0], cond.adjacent_factions[1])) return false;
    for (const [c, n] of Object.entries(cond.troops_below || {})) if (s.cities[c].troops >= n) return false;
    // 某些事件發生之後才會觸發；某些武將已經死亡
    for (const id of cond.after || []) if (!(s.events_done || {})[id] && (s.events_done || {})[id] !== 0) return false;
    for (const n of cond.general_dead || []) if (!s.generals[n] || s.generals[n].status !== 'dead') return false;
    // 某個抉擇事件選了指定的選項
    for (const [id, idx] of Object.entries(cond.chose || {})) if ((s.event_choice || {})[id] !== idx) return false;
    // 清末劇本：玩家的國家、城在某些勢力手上、玩家的關鍵城已失守幾座
    if (cond.player && s.player !== cond.player) return false;
    if (cond.not_player && s.player === cond.not_player) return false;
    for (const [c, fs] of Object.entries(cond.held_by || {})) if (!fs.includes(s.cities[c].owner)) return false;
    if (cond.lost_keys) { const st = E().goalStatus(s); if (!st || st.total - st.held.length < cond.lost_keys) return false; }
    if (cond.state && D().stateOf(s, cond.state[0], cond.state[1]) !== cond.state[2]) return false;
    if (cond.chance && E().rand(s) >= cond.chance) return false;
    return true;
  }

  function capital(s, fid) {
    const r = s.generals[s.factions[fid].ruler];
    if (r && r.status === 'active' && s.cities[r.city] && s.cities[r.city].owner === fid) return r.city;
    const cs = E().citiesOf(s, fid);
    return cs.length ? cs[0].id : null;
  }

  function join(s, name, fid, force) {
    const g = s.generals[name];
    if (!g || g.status === 'dead' || g.ruler || !alive(s, fid)) return;
    if (!force && g.status !== 'free') return;
    let dest = null;
    if (s.cities[g.city] && s.cities[g.city].owner === fid) dest = g.city;
    else if (s.cities[g.city]) dest = E().neighbors(s, g.city).find((n) => s.cities[n].owner === fid) || null;
    dest = dest || capital(s, fid);
    if (!dest) return;
    Object.assign(g, { faction: fid, status: 'active', hidden: false, loyalty: 90, formerFaction: null, city: dest });
  }

  function apply(s, e) {
    switch (e.do) {
      case 'coalition_against':
        for (const f of Object.values(s.factions)) if (f.alive && f.id !== e.faction) D().setState(s, f.id, e.faction, 'war');
        break;
      case 'loyalty':
        for (const g of Object.values(s.generals)) if (g.faction === e.faction && g.status === 'active' && !g.ruler) g.loyalty = Math.max(0, Math.min(100, g.loyalty + e.amount));
        break;
      case 'loyalty_of':
        for (const n of e.generals) if (s.generals[n] && s.generals[n].status === 'active') s.generals[n].loyalty = e.value;
        break;
      case 'gold': {
        const cap = capital(s, e.faction);
        if (cap) s.cities[cap].gold += e.amount;
        break;
      }
      case 'city_scale': s.cities[e.city][e.field] = Math.round(s.cities[e.city][e.field] * e.mult); break;
      case 'city_add': s.cities[e.city][e.field] = Math.max(0, s.cities[e.city][e.field] + e.amount); break;
      case 'troops': {
        const c = s.cities[e.city];
        if (e.owner && c.owner !== e.owner) break; // 指定勢力時，城已易手就不增減
        const m = E().mixOf(c);
        const n = Math.max(-m[e.unit], e.amount);
        m[e.unit] += n;
        c.troops += n;
        break;
      }
      case 'give_city': {
        const c = s.cities[e.city];
        if (!c.owner && alive(s, e.faction)) {
          c.owner = e.faction;
          c.mix = Object.assign(E().emptyUnits(), e.units);
          c.troops = E().unitsTotal(c.mix);
        }
        break;
      }
      case 'join': join(s, e.general, e.faction, e.force); break;
      case 'leave': {
        const g = s.generals[e.general];
        if (g && g.status === 'active' && !g.ruler) Object.assign(g, { faction: null, status: 'free', hidden: false });
        break;
      }
      case 'ruler_dies': E().rulerDies(s, e.faction); break;
      case 'relation': if (alive(s, e.a) && alive(s, e.b)) D().setState(s, e.a, e.b, e.state, e.months); break;
      case 'harvest_mult': s.harvest_mult = e.mult; break;
      case 'relocate': {
        const g = s.generals[e.general];
        if (!g || g.status !== 'active') break;
        const dest = s.cities[e.city] && s.cities[e.city].owner === g.faction ? e.city : (E().citiesOf(s, g.faction)[0] || {}).id;
        if (dest) g.city = dest;
        break;
      }
      case 'troops_scale': {
        const c = s.cities[e.city];
        if (e.owner && c.owner !== e.owner) break;
        c.troops = Math.round(c.troops * e.mult);
        E().mixOf(c);
        break;
      }
      case 'die': {
        const g = s.generals[e.general];
        if (!g || g.status === 'dead') break;
        if (g.ruler && g.status === 'active') E().rulerDies(s, g.faction);
        else Object.assign(g, { status: 'dead', city: null, ruler: false });
        break;
      }
      case 'set_ruler': {
        // 換首領：原首領留下來當一般武將
        const f = s.factions[e.faction], g = s.generals[e.general];
        if (!f || !f.alive || !g || g.status !== 'active' || g.faction !== e.faction || g.ruler) break;
        const old = s.generals[f.ruler];
        if (old) { old.ruler = false; old.loyalty = 90; }
        Object.assign(g, { ruler: true, loyalty: 100 });
        f.ruler = g.name;
        break;
      }
      case 'rename': if (alive(s, e.faction)) s.factions[e.faction].name = e.name; break;
      case 'absorb': if (alive(s, e.faction) && alive(s, e.into)) D().absorb(s, e.into, e.faction); break;
      case 'seize': {
        // 城池易主：原守將退往本國其他城
        const c = s.cities[e.city], old = c.owner;
        if (!alive(s, e.faction) || old === e.faction) break;
        c.owner = e.faction;
        if (old) {
          const back = E().citiesOf(s, old).find((x) => x.id !== c.id);
          for (const g of Object.values(s.generals)) {
            if (g.city === c.id && g.faction === old && g.status === 'active') {
              if (back) g.city = back.id; else Object.assign(g, { status: 'free', faction: null });
            }
          }
          if (!back) E().destroyFaction(s, old);
        }
        break;
      }
      // ---------- 清末劇本 ----------
      // 開通航線（新陣列，讓鄰接快取重算）
      case 'road': if (!s.roads.some((r) => r[0] === e.road[0] && r[1] === e.road[1])) s.roads = s.roads.concat([e.road]); break;
      // 依約撤軍：這些城還給 to，原佔領軍連人帶兵回到自己的基地
      case 'withdraw':
        if (!alive(s, e.to)) break;
        for (const id of e.cities) {
          const c = s.cities[id], base = s.cities[(e.base || {})[c.owner]];
          if (!base) continue;
          const from = E().mixOf(c), into = E().mixOf(base);
          for (const k of E().UNIT_KEYS) into[k] += from[k];
          base.troops += c.troops;
          base.food += c.food;
          for (const g of Object.values(s.generals)) if (g.city === id && g.faction === c.owner && g.status === 'active') g.city = base.id;
          Object.assign(c, { owner: e.to, troops: e.garrison, food: Math.max(6000, e.garrison), mix: null, governor: null });
          E().mixOf(c);
        }
        break;
      // 本國援軍：兵力依援軍比例加到基地；基地已失就作罷
      case 'land': {
        const c = s.cities[e.city];
        if (c.owner !== e.faction) break;
        E().mixOf(c);
        const add = E().scaleMix(TK.TUNING.foreign.landMix, e.amount);
        for (const k of E().UNIT_KEYS) c.mix[k] += add[k];
        c.troops += e.amount;
        c.food += Math.round(e.amount * 0.6);
        break;
      }
      // 還沒登場的人物：事件發生時加入指定勢力（人物能力在 js/qing.js）
      case 'appear': {
        if (!alive(s, e.faction)) break;
        const g = s.generals[e.general] || (s.generals[e.general] = E().makeGeneral(e.general));
        if (g.status === 'dead' || g.ruler) break;
        const dest = s.cities[e.city] && s.cities[e.city].owner === e.faction ? e.city : capital(s, e.faction);
        if (dest) Object.assign(g, { faction: e.faction, status: 'active', hidden: false, loyalty: 90, city: dest });
        break;
      }
      case 'settle': E().judge(s, true); break;
      case 'finish': E().finish(s, (e.win || []).includes(s.player) ? 'win' : 'end', (e.rank || {})[s.player] || '丙等', e.text); break;
      default: break;
    }
  }

  // 每月檢查一次，回傳觸發的事件
  function run(s) {
    s.events_done = s.events_done || {};
    const historical = (s.mode || 'historical') === 'historical';
    const now = ym(s.year, s.month);
    const fired = [];
    // 190 劇本的歷史事件只在 190 劇本發生；其他劇本有各自的事件
    const sid = s.scenario || '190';
    const own = TK.scenarioById ? TK.scenarioById(sid).events || [] : [];
    for (const ev of EVENTS.concat(own)) {
      if (ev.historical && !historical) continue;
      if (ev.historical && sid !== '190' && !own.includes(ev)) continue;
      const last = s.events_done[ev.id];
      if (last !== undefined && (!ev.repeat || now - last < (ev.cooldown || 12))) continue;
      if (!check(s, ev.cond)) continue;
      s.events_done[ev.id] = now;
      for (const e of ev.effects || []) apply(s, e);
      // 抉擇事件：由玩家決定（存入 s.choices，畫面詢問後呼叫 choose）；電腦勢力依 aiChoice 自動選
      if (ev.choices) {
        if (ev.chooser === s.player) { s.choices = s.choices || []; s.choices.push(ev.id); }
        else choose(s, ev.id, ev.aiChoice || 0, true);
      }
      E().addLog(s, `【${ev.title}】${ev.lines[0][1]}`, 'major', []);
      fired.push(ev);
    }
    return fired;
  }

  function findEvent(s, id) {
    const own = TK.scenarioById ? TK.scenarioById(s.scenario).events || [] : [];
    return EVENTS.concat(own).find((e) => e.id === id) || null;
  }
  // 套用抉擇；回傳所選的選項（含要演出的台詞）
  function choose(s, id, idx, auto) {
    const ev = findEvent(s, id);
    if (!ev || !ev.choices || !ev.choices[idx]) return null;
    if (!auto) s.choices = (s.choices || []).filter((x) => x !== id);
    const c = ev.choices[idx];
    s.event_choice = s.event_choice || {};
    s.event_choice[id] = idx;
    for (const e of c.effects || []) apply(s, e);
    E().addLog(s, `【${ev.title}】${c.label}：${c.lines[c.lines.length - 1][1]}`, 'major', []);
    return c;
  }

  TK.Events = { EVENTS, run, check, choose, findEvent };
})(globalThis.TK = globalThis.TK || {});
