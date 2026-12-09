/* 漢獻帝（天子）：挾天子以令諸侯、勅命、冊封與禪讓、天子流離與迎奉
 * s.emperor = { name, city, edictAt: {勢力: 年月} }；禪讓後 s.emperor = { name, abdicated: true }。
 * 天子所在城的城主就是「擁天子者」；城破時天子歸攻下的一方，天子不會死。
 * 數值都在 tuning.js 的 emperor；這個檔案不碰畫面。
 */
(function (TK) {
  'use strict';
  const T = () => TK.TUNING.emperor;
  const E = () => TK.Engine;
  const D = () => TK.Diplomacy;
  const ym = (s) => s.year * 12 + s.month;

  // 天子還在位（沒有禪讓、有所在城）
  function present(s) { return !!(s.emperor && !s.emperor.abdicated && s.emperor.city && s.cities[s.emperor.city]); }
  function city(s) { return present(s) ? s.cities[s.emperor.city] : null; }
  function holder(s) { const c = city(s); return c && c.owner && s.factions[c.owner] && s.factions[c.owner].alive ? c.owner : null; }
  function isHolder(s, fid) { return !!fid && holder(s) === fid; }
  function title(s) { return s.emperor ? s.emperor.name : ''; }
  // 天子的朝代（預設漢；248 劇本是魏帝曹芳）
  function dynasty(s) { return (s.emperor && s.emperor.dynasty) || '漢'; }
  function endText(s) { return dynasty(s) === '漢' ? '漢朝四百年的天下' : `${dynasty(s)}朝的天下`; }

  // 挾天子以令諸侯
  function diploBonus(s, fid) { return isHolder(s, fid) ? T().diplo : 0; }
  function recruitBonus(s, fid) { return isHolder(s, fid) ? T().recruit : 0; }

  // 晉爵：擁天子者受冊封，公、王的花費打折；稱帝則要禪讓（天子在而非擁天子者稱帝＝僭號）
  function promoteCostMult(s, fid, rank) { return rank <= 2 && isHolder(s, fid) ? T().promoteDiscount : 1; }
  function promoteKind(s, fid, rank) {
    if (rank < 3 || !present(s)) return 'normal';
    return isHolder(s, fid) ? 'abdicate' : 'usurp';
  }
  function envyMult(s, fid, rank) {
    const k = promoteKind(s, fid, rank);
    return k === 'abdicate' ? T().abdicateEnvy : k === 'usurp' ? T().usurpEnvy : 1;
  }
  // 禪讓：天子退位，漢朝結束
  function abdicate(s, fid) {
    if (!present(s)) return;
    const name = s.emperor.name;
    s.emperor = { name, abdicated: true, to: fid, dynasty: s.emperor.dynasty };
    E().addLog(s, `【禪讓】${name}禪位於${E().factionName(s, fid)}，${endText(s)}至此告終。`, 'major', []);
  }

  // 勅命：停戰詔（命對象與我方停戰）、討逆詔（宣布對象為逆賊）
  function edictInfo(s, fid) {
    if (!isHolder(s, fid)) return { ok: false, why: '只有擁立天子的勢力能發勅命' };
    const last = (s.emperor.edictAt || {})[fid];
    const wait = last === undefined ? 0 : T().edictCooldown - (ym(s) - last);
    if (wait > 0) return { ok: false, why: `勅命剛發過，${wait} 個月後才能再發` };
    return { ok: true, why: '' };
  }
  function obeyChance(s, fid, target) {
    const X = T(), rank = TK.Hegemony ? TK.Hegemony.rankOf(s, target) : 0;
    return Math.max(X.obeyMin, X.obey - rank * X.obeyRank);
  }
  function edict(s, fid, kind, target) {
    const X = T(), info = edictInfo(s, fid);
    if (!info.ok) return { ok: false, msg: info.why };
    const tf = s.factions[target];
    if (!tf || !tf.alive || target === fid) return { ok: false, msg: '對象不正確' };
    s.emperor.edictAt = s.emperor.edictAt || {};
    s.emperor.edictAt[fid] = ym(s);
    const me = E().factionName(s, fid), name = s.emperor.name;
    if (kind === 'truce') {
      if (D().stateOf(s, fid, target) !== 'war') return { ok: false, msg: `${tf.name}並未與我方交戰` };
      if (E().rand(s) < obeyChance(s, fid, target)) {
        D().setState(s, fid, target, 'truce', X.truceMonths);
        E().addLog(s, `【停戰詔】${name}下詔，${tf.name}奉詔與${me}停戰 ${X.truceMonths} 個月`, 'major', [fid, target]);
        return { ok: true, obeyed: true, msg: `${tf.name}奉詔停戰 ${X.truceMonths} 個月` };
      }
      // 抗旨：天下人看在眼裡
      for (const o of Object.values(s.factions)) if (o.alive && o.id !== target) D().rel(s, o.id, target).rel -= X.defyRelation;
      E().addLog(s, `【抗旨】${tf.name}拒不奉詔，天下諸侯對其觀感變差`, 'major', [fid, target]);
      return { ok: true, obeyed: false, msg: `${tf.name}抗旨不遵！各方對其友好度下降` };
    }
    if (kind === 'rebel') {
      for (const o of Object.values(s.factions)) {
        if (!o.alive || o.id === target) continue;
        const r = D().rel(s, o.id, target);
        r.rel = Math.max(-100, r.rel - X.rebelRelation);
        // 同盟關係因討逆詔破裂
        if (r.state === 'alliance' && o.id !== fid) D().setState(s, o.id, target, 'neutral');
      }
      D().setState(s, fid, target, 'war');
      E().addLog(s, `【討逆詔】${name}下詔宣布${tf.name}為逆賊，號召天下共討之`, 'major', []);
      return { ok: true, msg: `${tf.name}被宣布為逆賊，各方友好度大降` };
    }
    return { ok: false, msg: '未知的勅命' };
  }

  // 天子流離：所在城無主時，相鄰勢力可以迎奉（迎到自己的都城）
  function wandering(s) { const c = city(s); return !!c && !c.owner; }
  function welcomeCandidates(s) {
    const c = city(s);
    if (!c || c.owner) return [];
    const out = new Set();
    for (const id of E().neighbors(s, c.id)) { const o = s.cities[id].owner; if (o && s.factions[o].alive) out.add(o); }
    return [...out];
  }
  function canWelcome(s, fid) {
    if (!welcomeCandidates(s).includes(fid)) return { ok: false, why: '天子不在我方附近' };
    const cap = TK.Hegemony ? TK.Hegemony.capitalOf(s, fid) : E().citiesOf(s, fid)[0];
    if (!cap) return { ok: false, why: '沒有都城' };
    if (cap.gold < T().welcomeGold) return { ok: false, why: `迎奉需要都城有金 ${T().welcomeGold}` };
    return { ok: true, why: '', cap };
  }
  function welcome(s, fid) {
    const w = canWelcome(s, fid);
    if (!w.ok) return { ok: false, msg: w.why };
    const from = s.emperor.city;
    w.cap.gold -= T().welcomeGold;
    s.emperor.city = w.cap.id;
    delete s.emperor.told;
    for (const g of Object.values(s.generals)) if (g.faction === fid && g.status === 'active' && !g.ruler) g.loyalty = Math.min(100, g.loyalty + T().welcomeLoyalty);
    E().addLog(s, `【奉迎天子】${E().factionName(s, fid)}自${s.cities[from].name}迎${s.emperor.name}至${w.cap.name}`, 'major', []);
    return { ok: true, msg: `迎${s.emperor.name}至${w.cap.name}`, from, to: w.cap.id };
  }

  // 城破時：天子留在城中，自動歸攻下的一方（engine 的 conquer 呼叫）
  function onConquer(s, cityId, fid, lines) {
    if (!present(s) || s.emperor.city !== cityId) return;
    const t = `${E().factionName(s, fid)}得到了${s.emperor.name}`;
    if (lines) lines.push(t);
    E().addLog(s, `【天子易主】${t}`, 'major', []);
  }

  // 每月：電腦迎奉流離的天子；擁天子的電腦偶爾發勅命。回傳給玩家看的演出
  function monthTick(s) {
    const X = T(), fired = [];
    if (!present(s)) return fired;
    if (wandering(s)) {
      // 玩家在天子附近：提醒一次可以迎奉
      if (s.player && welcomeCandidates(s).includes(s.player) && !s.emperor.told) {
        s.emperor.told = true;
        fired.push({ id: 'rand_wander', art: 'emperor', title: '天子流離', scene: 'palace', local: true,
          lines: [['', `${s.emperor.name}流離在${city(s).name}，身邊只剩幾位老臣。`], ['', `主公可到「霸業」迎奉天子至都城（金 ${X.welcomeGold}）——從此挾天子以令諸侯。`]] });
      }
      for (const fid of welcomeCandidates(s)) {
        if (fid === s.player || E().rand(s) >= X.aiWelcome) continue;
        const r = welcome(s, fid);
        if (r.ok) {
          fired.push({ id: 'rand_welcome', art: 'emperor', title: '奉迎天子', scene: 'palace', local: true,
            lines: [['', `${E().factionName(s, fid)}${r.msg}。`], ['', '從此「挾天子以令諸侯」，天下的名分盡歸其手。']] });
          break;
        }
      }
    }
    const h = holder(s);
    if (h && h !== s.player && edictInfo(s, h).ok && E().rand(s) < X.aiEdict) {
      // 電腦：宣布最強的非盟友勢力為逆賊
      const power = (f) => E().citiesOf(s, f).reduce((a, c) => a + c.troops, 0);
      const foes = Object.values(s.factions).filter((f) => f.alive && f.id !== h && D().stateOf(s, h, f.id) !== 'alliance').sort((a, b) => power(b.id) - power(a.id));
      if (foes[0] && power(foes[0].id) > power(h) * 0.6) {
        const r = edict(s, h, 'rebel', foes[0].id);
        if (r.ok && foes[0].id === s.player) {
          fired.push({ id: 'rand_edict', art: 'emperor', title: '討逆詔', scene: 'palace', local: true,
            lines: [['', `${E().factionName(s, h)}挾天子下詔，宣布我軍為逆賊！`], ['', '各路諸侯對我軍的友好度大降，同盟也因此破裂。']] });
        }
      }
    }
    return fired;
  }

  TK.Emperor = { dynasty, endText, present, city, holder, isHolder, title, diploBonus, recruitBonus, promoteCostMult, promoteKind, envyMult, abdicate,
    edictInfo, obeyChance, edict, wandering, welcomeCandidates, canWelcome, welcome, onConquer, monthTick };
})(globalThis.TK = globalThis.TK || {});
