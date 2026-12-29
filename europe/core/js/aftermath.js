/* 戰後檢討（#66）的規則部分（不碰畫面）：記下玩家在重大戰役的抉擇，判斷戰役什麼時候算打完、輪到哪一場檢討。
 * 資料在各款的 reviews.js（TK.REVIEWS）；沒有資料就什麼都不做。只影響畫面，不影響數值。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine, all = () => TK.REVIEWS || {};
  // 這一帶兩邊的兵力（同陣營的盟友算我方，中立不算；foes：開戰前就要算成敵方的國家）
  function forces(s, ids, foes) {
    const sum = () => ({ total: 0, mix: E().emptyUnits() }), r = { me: sum(), foe: sum() };
    for (const id of ids) {
      const c = s.cities[id];
      const k = !c || !c.owner ? null : c.owner === s.player || E().allied(s, c.owner, s.player) ? 'me' : E().enemies(s, c.owner, s.player) || (foes || []).includes(c.owner) ? 'foe' : null;
      if (!k) continue;
      const m = E().mixOf(c);
      r[k].total += c.troops;
      for (const u of E().UNIT_KEYS) r[k].mix[u] += m[u] || 0;
    }
    return r;
  }
  const keyOf = (id) => Object.keys(all()).find((k) => all()[k].decisions[id]);
  // 玩家做決定的當下：記下選了什麼、當時這一帶的兵力（要在效果發生之前呼叫）
  function note(s, id, pick) {
    const k = keyOf(id), b = (TK.BRIEFINGS || {})[id];
    if (!k || (b && b.when && !TK.Events.holds(s, b.when))) return; // 戰線還沒推到那裡，沒有進指揮室，也就不檢討
    const f = forces(s, all()[k].focus, all()[k].foes);
    (s.picks = s.picks || {})[id] = { pick, ym: E().ymOf(s), me: f.me.total, foe: f.foe.total };
  }
  const made = (s, k) => Object.keys(all()[k].decisions).filter((id) => (s.picks || {})[id] && TK.Events.findEvent(s, id));
  // 戰役打完了嗎：指定的事件發生過 gap 個月，或到了 until
  function ended(s, r) {
    const now = E().ymOf(s), { done, gap, until } = r.end;
    return done.some((id) => s.events_done[id] !== undefined && now - s.events_done[id] >= gap) || !!(until && now >= E().ym(...until));
  }
  // 這個月輪到的檢討：還有抉擇沒做完就先等
  const due = (s) => Object.keys(all()).filter((k) => !(s.reviewed || {})[k] && made(s, k).length && !(s.choices || []).some((id) => all()[k].decisions[id]) && ended(s, all()[k]));
  const mark = (s, k) => { (s.reviewed = s.reviewed || {})[k] = E().ymOf(s); };
  // 可以重看的檢討：看過的；戰爭結束後，做過決定的都可以看
  const list = (s) => Object.keys(all()).filter((k) => made(s, k).length && ((s.reviewed || {})[k] !== undefined || s.over));
  TK.Aftermath = { forces, note, made, due, mark, list };
})(globalThis.TK = globalThis.TK || {});
