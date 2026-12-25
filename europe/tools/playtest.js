// 自動試玩：用電腦的策略代替玩家，從開局打到結束，統計各劇本、各國的結果，並檢查數值與歸屬異常。
// 執行：node europe/tools/playtest.js <遊戲> [劇本id|all] [每國局數，預設 1]；DIFF=easy|normal|hard、MODE=free
'use strict';
const game = process.argv[2] || 'ww1', only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3] : null, RUNS = +(process.argv[4] || 1);
const TK = require('./load.js').load(game), E = TK.Engine;
function playOne(sc, fid, seed) {
  TK.SCENARIO = sc;
  const s = E.newGame(fid, seed, process.env.MODE || 'historical', process.env.DIFF || 'normal'), issues = new Set(), curve = [];
  TK.Events.run(s);
  let months = 0;
  const bad = (t) => issues.add(`[${sc.id} ${s.factions[fid] ? s.factions[fid].name : '觀戰'}] ${s.year}/${s.month} ${t}`);
  while (!s.over && months < 200) {
    for (const id of (s.choices || []).slice()) TK.Events.choose(s, id, TK.Events.findEvent(s, id).aiChoice || 0);
    if (s.over) break;
    if (fid) TK.AI.run(s, fid);
    E.endTurn(s);
    months++;
    if (s.month === 1 || s.over) curve.push(`${s.year % 100}:${E.sideCities(s, 'A')}-${E.sideCities(s, 'B')}`);
    for (const c of Object.values(s.cities)) {
      if (![c.troops, c.gold, c.food, c.pop].every(Number.isFinite) || c.troops < 0 || c.gold < 0) bad(`${c.name} 數值異常`);
      if (c.owner && !s.factions[c.owner].alive) bad(`${c.name} 屬於已滅亡的 ${c.owner}`);
      if (E.unitsTotal(E.mixOf(c)) !== c.troops) bad(`${c.name} 兵種合計不符`);
    }
    for (const g of Object.values(s.generals)) if (g.status === 'active' && (!s.cities[g.city] || s.cities[g.city].owner !== g.faction)) bad(`${g.name} 在他國城 ${g.city}`);
    for (const f of Object.values(s.factions)) if (E.active(f) && f.ruler && !Object.values(s.generals).some((g) => g.faction === f.id && g.ruler)) bad(`${f.name} 沒有元首`);
    if (issues.size > 6) break;
  }
  return { s, months, issues: [...issues], curve };
}
if (require.main === module) {
  const rows = [], all = [];
  for (const sc of TK.SCENARIOS) if (!only || sc.id === only) for (const f of sc.factions.filter((x) => x.side)) for (let r = 0; r < RUNS; r++) {
    const x = playOne(sc, f.id, 1000 + r * 7919), o = x.s.over || {};
    all.push(...x.issues);
    rows.push({ 劇本: sc.id, 國家: f.name, 結果: { win: '勝', lose: '敗', end: '停戰' }[o.result] || '未結束', 評等: o.rank || '-', 分數: o.score === undefined ? '-' : o.score, 結束: `${x.s.year}/${x.s.month}`, 城數: `${o.start === undefined ? '' : o.start + '→'}${E.citiesOf(x.s, f.id).length}`, '陣營城數（A-B）': x.curve.join(' ') });
  }
  console.table(rows);
  console.log(all.length ? '問題：\n  ' + [...new Set(all)].slice(0, 30).join('\n  ') : '沒有發現數值或歸屬異常。');
  process.exitCode = all.length ? 1 : 0;
}
module.exports = { playOne };
