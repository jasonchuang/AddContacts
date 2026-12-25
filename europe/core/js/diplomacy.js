/* 外交（歐洲三款共用）：參戰國敵我分明，外交的對象是中立國——送禮提高友好度，再邀請參戰。
 * 關係存在 s.relations['A|國'] = 友好度（以陣營為單位，盟友一起累積）。規則為本作原創。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine;
  const ACTIONS = { gift: { label: '援助', cost: 0 }, invite: { label: '邀請參戰', cost: 300 } };

  const relOf = (s, side, target) => s.relations[`${side}|${target}`] || 0;
  function addRel(s, side, target, n) { s.relations[`${side}|${target}`] = Math.max(-50, Math.min(100, relOf(s, side, target) + n)); }
  // 可以交涉的中立國：還沒參戰、也沒有退出戰爭
  const neutral = (f) => !!f && f.alive && f.dormant && !f.out;
  function stateLabel(s, a, b) {
    const f = s.factions[b];
    if (f.out) return '退出戰爭';
    if (neutral(f)) return '中立';
    if (E().calm(s, b) || E().calm(s, a)) return '尚未參戰';
    return E().enemies(s, a, b) ? '交戰' : '同盟';
  }
  function giftGain(s, fid, target, gold, food, envoy) {
    const G = TK.TUNING.gift;
    return Math.max(0, Math.min(G.relMax - relOf(s, E().sideOf(s, fid), target), Math.round((gold + food / G.foodPerGold) / 100 * G.relPer100 * (1 + Math.max(-0.2, (envoy.cha - 50) * G.chaBonus)))));
  }
  // 邀請參戰的成功率：友好度、使者聲望、戰局（陣營城數的優勢），以及該國原本的傾向（lean：A 或 B）
  function chance(s, fid, target, action, envoy) {
    const f = s.factions[target], side = E().sideOf(s, fid), G = TK.TUNING.gift;
    if (!side || !neutral(f)) return 0;
    if (action === 'gift') return relOf(s, side, target) >= G.relMax ? 0 : 1;
    if (E().calm(s, fid)) return 0; // 自己都還沒參戰，不能邀別人參戰
    const foe = side === 'A' ? 'B' : 'A';
    const edge = (E().sideCities(s, side) - s.start[side] - E().sideCities(s, foe) + s.start[foe]) * G.inviteEdge;
    const lean = f.lean === side ? G.inviteLean : f.lean ? -G.inviteLean : 0;
    const p = (relOf(s, side, target) - relOf(s, foe, target)) / 100 * G.inviteRel + (envoy.cha - 60) / 300 + edge + lean - G.inviteBase;
    return Math.max(0, Math.min(G.inviteMax, p));
  }
  function exec(s, fid, cmd) {
    const a = ACTIONS[cmd.action], f = s.factions[cmd.target], g = s.generals[cmd.general], side = E().sideOf(s, fid);
    if (!a) return { ok: false, msg: '未知的外交行動' };
    if (!neutral(f)) return { ok: false, msg: '只能和還沒參戰的中立國交涉' };
    if (!g || g.faction !== fid || g.status !== 'active') return { ok: false, msg: '使者不正確' };
    if (g.acted) return { ok: false, msg: `${g.name}本回合已行動` };
    const city = s.cities[g.city];
    if (city.gold < a.cost) return { ok: false, msg: `金不足（需 ${a.cost}）` };
    const p = chance(s, fid, cmd.target, cmd.action, g);
    if (p <= 0) return { ok: false, msg: `目前無法${a.label}` };
    if (cmd.action === 'gift') {
      const gold = Math.floor(cmd.gold || 0), food = Math.floor(cmd.food || 0);
      if (gold < 0 || food < 0 || gold + food <= 0) return { ok: false, msg: '請選擇要送的金或糧' };
      if (gold > city.gold || food > city.food) return { ok: false, msg: '金或糧不足' };
      const gain = giftGain(s, fid, cmd.target, gold, food, g), cap = E().citiesOf(s, cmd.target)[0];
      city.gold -= gold; city.food -= food; g.acted = true;
      if (cap) { cap.gold += gold; cap.food += food; }
      addRel(s, side, cmd.target, gain);
      const msg = `${g.name}援助${f.name}（金 ${gold}、糧 ${food}），友好度 +${gain}`;
      E().addLog(s, msg, 'info', [fid, cmd.target]);
      return { ok: true, msg, success: true, gain };
    }
    city.gold -= a.cost; g.acted = true;
    if (E().rand(s) < p) {
      E().joinWar(s, cmd.target, side, `${g.name}出使促成`);
      return { ok: true, msg: `${g.name}說服了${f.name}，${f.name}加入${E().sideName(s, side)}！`, success: true };
    }
    addRel(s, side, cmd.target, -5);
    const msg = `${g.name}出使${f.name}，邀請參戰遭到婉拒。`;
    E().addLog(s, msg, 'info', [fid, cmd.target]);
    return { ok: true, msg, success: false };
  }
  // 每月：自由模式中，中立國會依傾向與戰局自行參戰（歷史模式由事件決定）
  function monthTick(s) {
    if (s.mode !== 'free') return;
    const G = TK.TUNING.gift;
    for (const f of Object.values(s.factions)) {
      if (!neutral(f) || !f.lean || !Object.values(s.factions).some((x) => x.side && E().active(x) && !x.calm) || E().rand(s) >= G.driftChance) continue;
      const other = f.lean === 'A' ? 'B' : 'A';
      E().joinWar(s, f.id, relOf(s, other, f.id) > relOf(s, f.lean, f.id) + 30 ? other : f.lean);
    }
  }
  const canAttack = (s, a, b) => E().enemies(s, a, b);
  TK.Diplomacy = { ACTIONS, relOf, addRel, neutral, stateLabel, giftGain, chance, exec, monthTick, canAttack };
})(globalThis.TK = globalThis.TK || {});
