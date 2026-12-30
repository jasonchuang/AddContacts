/* 劇本組裝（歐洲三款共用）：把各款 scenarios.js 的 TK.DEFS 轉成遊戲用的劇本。
 *  sides:    { A: '協約國', B: '同盟國' }
 *  factions: { 代號: [名稱, 陣營或 null（中立）, 元首, { core 核心城市, major 主要國家, lean 中立國的傾向 }] }
 *  cities:   { 代號: '城:兵力 城:兵力 …' }（沒列出的城是不參戰的中立地區）
 *  map:      地圖代號（TK.MAPS），沒寫就是歐洲；events：這個劇本專用的事件清單，沒寫就用 TK.EVENT_LIB
 *  step:     一回合幾個月（預設 1）；open：不以打敗對方為目標；names：這個劇本專用的城市名稱 { 代號: 名稱 }
 *  peace:    自由模式的開戰月份（給有「尚未參戰」國家的劇本；國家選項寫 calm: true）
 *  goals:    { 勢力: '城 城' } 這個勢力的任務：結局時每座都在我方陣營手上是甲等，少一座降一等（打贏也一樣）
 *  front:    { 勢力: { 城: [年, 月] } } 電腦只打排定的目標，日期到了才動（由該款的 aiWants 使用；例：太平洋的跳島）
 *  halt:     [[從, 到, 國, 國], …] 這段期間兩國的電腦都不主動進攻對方（例：1939 年的靜坐戰）
 *  people:   { 代號: { 城: '人物 人物 …' } }；waiting：之後由事件登場的人物 */
(function (TK) {
  'use strict';
  const split = (t) => (t || '').split(/\s+/).filter(Boolean);
  function build(d) {
    const W = TK.MAPS[d.map || 'europe'];
    if (!W) throw new Error(`劇本 ${d.title}：沒有地圖 ${d.map}`);
    const cities = JSON.parse(JSON.stringify(W.cities)), by = Object.fromEntries(cities.map((c) => [c.id, c])), generals = [];
    const bad = (why) => { throw new Error(`劇本 ${d.title}：${why}`); };
    for (const c of cities) { c.troops = 6000; c.locked = true; if ((d.names || {})[c.id]) c.name = d.names[c.id]; }
    for (const [fid, list] of Object.entries(d.cities)) for (const x of split(list)) {
      const [id, n] = x.split(':'), c = by[id];
      if (!c) bad(`找不到城市 ${id}`);
      if (c.owner) bad(`${id} 重複指定`);
      if (!d.factions[fid]) bad(`沒有勢力 ${fid}`);
      Object.assign(c, { owner: fid, troops: Number(n), locked: !d.factions[fid][1], gold: Math.max(900, Math.round(n / 20)), food: Math.max(8000, Math.round(n * 0.5)), train: 60 });
      if (d.trench) c.trench = 0;
      if (d.mix && d.mix[fid]) c.hint = d.mix[fid];
    }
    for (const id of split(d.trenches)) by[id].trench = d.trenchLevel || 3;
    const add = (name, fid, city, status) => {
      const st = TK.PEOPLE.STATS[name];
      if (!st) bad(`找不到人物 ${name}`);
      if (generals.some((g) => g.name === name)) bad(`人物重複 ${name}`);
      if (status === 'active' && by[city].owner !== fid) bad(`${name} 所在的 ${city} 不屬於 ${fid}`);
      generals.push({ id: name, name, faction: fid, city, lead: st[0], war: st[1], int: st[2], pol: st[3], cha: st[4], loyalty: 100, status, hidden: false, ruler: false });
    };
    for (const [fid, byCity] of Object.entries(d.people)) for (const [city, names] of Object.entries(byCity)) for (const n of split(names)) add(n, fid, city, 'active');
    for (const n of split(d.waiting)) add(n, null, null, 'waiting');
    const factions = Object.entries(d.factions).map(([id, [name, side, ruler, o]]) => {
      const r = generals.find((g) => g.name === ruler && g.faction === id);
      if (!r) bad(`${name} 的元首 ${ruler} 不在勢力中`);
      if (!cities.some((c) => c.owner === id)) bad(`${name} 沒有城`);
      r.ruler = true;
      for (const c of (o || {}).core || []) if (!by[c]) bad(`找不到核心城市 ${c}`);
      return Object.assign({ id, name, side: side || null, dormant: side ? undefined : true, ruler, color: TK.COLORS[id], strategist: (d.strategists || {})[id] || null, core: [] }, o);
    });
    return { id: d.id, map: d.map, step: d.step, open: !!d.open, epilogue: d.epilogue, title: d.title, year: d.year, month: d.month, tag: d.tag, desc: d.desc, sides: d.sides, limit: d.limit, flags: d.flags || {}, plan: d.plan || [], guard: d.guard || {}, front: d.front || null, goals: d.goals || null, convoy: !!d.convoy, peace: d.peace || null, halt: d.halt || [], factions, cities, generals, roads: W.roads, sea: W.sea,
      events: (d.events || TK.EVENT_LIB || []).filter((e) => !e.cond.from || e.cond.from[0] * 12 + e.cond.from[1] >= d.year * 12 + d.month) };
  }
  TK.SCENARIOS = TK.DEFS.map(build);
  TK.SCENARIO = TK.SCENARIOS[0];
  TK.scenarioById = (id) => TK.SCENARIOS.find((s) => s.id === id) || TK.SCENARIOS[0];
})(globalThis.TK = globalThis.TK || {});
