/* 蒙古帝國的專屬規則：眾望與來投的部眾、勸降。數字在 tuning.js 的 renown、submit；劇本用哪些規則寫在下面的 scenarioRules。 */
(function (TK) {
  'use strict';
  const T = TK.TUNING, TH = TK.THEME, E = () => TK.Engine;
  const ok = (msg, more) => Object.assign({ ok: true, msg }, more), no = (msg) => ({ ok: false, msg });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- 眾望：草原上的人會離開不得人心的首領，投奔別人 ----------
  const R = T.renown;
  const hasRenown = (s) => !!E().rulesOf(s).renown;
  const renown = (s, fid) => (s.renown && s.renown[fid] !== undefined ? s.renown[fid] : R.base);
  const addRenown = (s, fid, n) => { if (s.renown && s.renown[fid] !== undefined) s.renown[fid] = clamp(Math.round((s.renown[fid] + n) * 10) / 10, 0, 100); };
  function setupRenown(s) {
    s.renown = Object.assign({}, R.start[s.scenario]); s.camps = {};
    for (const f of Object.keys(s.renown)) s.camps[f] = E().citiesOf(s, f).length;
  }
  // 相鄰的敵營中，眾望比較低的一方，每季有人帶著帳篷來投
  function followers(s, c) {
    const Eng = E(), mine = renown(s, c.owner), out = [];
    if (!s.renown || s.renown[c.owner] === undefined) return out;
    for (const id of Eng.neighbors(s, c.id)) {
      const e = s.cities[id];
      if (!Eng.enemies(s, c.owner, e.owner) || s.renown[e.owner] === undefined) continue;
      const gap = mine - renown(s, e.owner);
      if (gap >= R.followMin) out.push([e, Math.floor(e.troops * Math.min(R.followMax, gap * R.follow))]);
    }
    return out;
  }
  function renownTick(s) {
    const Eng = E();
    for (const f of Object.keys(s.renown || {})) {
      const n = Eng.citiesOf(s, f).length, last = s.camps[f];
      if (n > last) addRenown(s, f, (n - last) * R.gain); else if (n < last) addRenown(s, f, (n - last) * R.lose);
      s.camps[f] = n;
      const d = R.base - s.renown[f]; addRenown(s, f, Math.sign(d) * Math.min(R.drift, Math.abs(d)));
    }
    let came = 0, left = 0;
    for (const c of Object.values(s.cities)) if (Eng.sideOf(s, c.owner)) for (const [e, n] of followers(s, c)) {
      if (n < 20 || e.troops - n < 1000) continue;
      const u = Eng.scaleMix(Eng.mixOf(e), n);
      Eng.takeUnits(e, u); Eng.addUnits(c, u, e.train);
      if (c.owner === s.player) came += n; else if (e.owner === s.player) left += n;
    }
    if (came) Eng.addLog(s, `有 ${came} 人帶著帳篷與牛羊，從鄰近的營地來投。`, 'info', [s.player]);
    if (left) Eng.addLog(s, `有 ${left} 人趁夜拔營，投奔了眾望更高的鄰營。`, 'warn', [s.player]);
  }

  // ---------- 勸降 ----------
  const W = T.submit;
  // 兵臨城下：這座城周圍、同陣營的兵力總和（盟友算一半）；援軍：守方陣營相鄰城裡最多的兵
  function pressure(s, fid, t) {
    let near = 0, relief = 0;
    for (const id of E().neighbors(s, t.id)) {
      const c = s.cities[id];
      if (c.owner === fid) near += c.troops; else if (E().allied(s, fid, c.owner)) near += c.troops / 2;
      if (E().sideOf(s, c.owner) === E().sideOf(s, t.owner)) relief = Math.max(relief, c.troops);
    }
    return { near, relief };
  }
  function submitChance(s, fid, t, g) {
    const f = s.factions[t.owner];
    if (!f || !E().enemies(s, fid, t.owner)) return 0;
    if (f.major && E().citiesOf(s, f.id).length <= 1) return 0; // 主要勢力的最後一城不會不戰而降
    const { near, relief } = pressure(s, fid, t), r = near / Math.max(1000, t.troops);
    if (near < W.minTroops || r < 1) return 0;
    let p = W.base + Math.min(W.ratioMax, (r - 1) * W.ratio) - Math.min(1.5, relief / Math.max(1000, t.troops)) * W.relief + (60 - t.order) * W.order + ((g ? g.cha : 60) - 60) * W.cha - t.defense * W.wall;
    if ((f.core || []).includes(t.id)) p -= W.core;
    if (s.renown) p += (renown(s, fid) - renown(s, t.owner)) * W.renown;
    if (E().rulesOf(s).submitBonus) p += E().rulesOf(s).submitBonus(s, fid, t);
    if (E().officers(s, t.id).some((x) => x.ruler)) p *= W.ruler;
    if (t.refused !== undefined && E().ymOf(s) - t.refused < W.again * E().stepOf(s)) p *= W.againCut;
    return clamp(p, 0, W.max);
  }
  function submit(s, fid, c, g, t) {
    const Eng = E(), p = submitChance(s, fid, t, g), old = t.owner;
    c.gold -= W.cost; g.acted = true;
    if (Eng.rand(s) >= p) {
      t.refused = Eng.ymOf(s);
      const msg = `${g.name}派人到${t.name}勸降，${Eng.factionName(s, old)}的守軍拒絕了。`;
      Eng.addLog(s, msg, 'info', [fid, old]);
      return ok(msg, { success: false });
    }
    const list = Eng.officers(s, t.id), rest = Eng.citiesOf(s, old).filter((x) => x.id !== t.id), joined = [];
    for (const x of list) {
      if (!x.ruler && Eng.rand(s) < W.join) { x.faction = fid; x.acted = true; joined.push(x.name); if (s.factions[old].strategist === x.id) s.factions[old].strategist = null; } else if (rest.length) x.city = (rest.find((y) => Eng.neighbors(s, t.id).includes(y.id)) || rest[0]).id;
    }
    const mix = Eng.mixOf(t), n = Math.floor(t.troops * W.keep);
    Object.assign(t, { owner: fid, troops: n, mix: Eng.scaleMix(mix, n), governor: null, locked: false, refused: undefined, order: Math.max(40, t.order) });
    const msg = `${t.name}開門歸附${Eng.factionName(s, fid)}，${n} 人編入我軍${joined.length ? `，${joined.join('、')}願意留下效力` : ''}`;
    Eng.addLog(s, msg, 'major', [fid, old]);
    if (!Eng.citiesOf(s, old).length) Eng.leaveWar(s, old, s.factions[old].quit || `${Eng.factionName(s, old)}的部眾各自散去。`);
    return ok(msg, { success: true });
  }
  const targetsOf = (s, c) => Object.keys(E().reach(s, c.id)).map((id) => s.cities[id]);

  TH.commands = {
    feast: {
      icon: 'reward', label: () => '大宴', none: '', hint: (S) => `眾望 ${Math.round(renown(S, S.player))}`,
      show: (S, c) => hasRenown(S) && c.owner === S.player,
      menu: (S, c) => [{
        label: '大宴', hint: `金${R.cost}`, stat: 'cha', title: '大宴：選擇主持的人（聲望越高越有效）', off: c.gold < R.cost, why: `金不足（需 ${R.cost}）。`, cmd: {}, speech: (n) => `羊殺了，酒也倒了，連看馬的人都坐進了帳裡。（眾望 +${n}）`,
        info: () => { const n = E().citiesOf(S, S.player).reduce((a, x) => a + followers(S, x).reduce((b, y) => b + y[1], 0), 0); return `眾望比鄰近敵營高 ${R.followMin} 以上，每季就有人來投（目前約 ${n} 人），勸降也比較容易。得到營地會上升，失去會下降。`; },
      }],
      exec(s, fid, c, g) {
        if (!hasRenown(s) || !s.renown || s.renown[fid] === undefined) return no('現在不能舉行大宴');
        if (c.gold < R.cost) return no(`金不足（需 ${R.cost}）`);
        const n = Math.round(g.cha / R.perCha) + E().rint(s, 0, 2);
        c.gold -= R.cost; addRenown(s, fid, n); g.acted = true;
        return ok(`${g.name}在${c.name}殺羊擺宴，眾望 +${n}`);
      },
    },
    submit: {
      icon: 'recruit', label: () => '勸降', none: '附近沒有可以勸降的敵城。', hint: (S, c) => { const n = targetsOf(S, c).filter((t) => submitChance(S, S.player, t) >= 0.05).length; return n ? `${n} 處可談` : '時機未到'; },
      show: (S, c) => c.owner === S.player && !!E().rulesOf(S).submit,
      menu: (S, c) => targetsOf(S, c).map((t) => {
        const p = submitChance(S, S.player, t), { near, relief } = pressure(S, S.player, t);
        return { label: `勸降${t.name}`, hint: `${E().factionName(S, t.owner)}　約 ${Math.round(p * 100)}%`, stat: 'cha', title: `勸降${t.name}：選擇派誰去談（聲望越高越有效）`, off: p <= 0 || c.gold < W.cost, cmd: { target: t.id }, speech: () => '話已經帶到了。',
          why: c.gold < W.cost ? `金不足（需 ${W.cost}）。` : near < t.troops ? `${t.name}有 ${t.troops} 兵，我們在附近只有 ${Math.round(near)}。兵力壓不過對方，他們不會談。` : `${t.name}還不到要歸降的時候。`,
          info: (r) => `附近我軍 ${Math.round(near)}，守軍 ${t.troops}，鄰近敵援 ${relief}。${r ? `派${r.g.name}去，成功率約 ${Math.round(submitChance(S, S.player, t, r.g) * 100)}%。` : ''}成功時守軍的六成編入我軍；被拒絕後，短期內再談更難。` };
      }),
      exec(s, fid, c, g, cmd) {
        const t = s.cities[cmd.target];
        if (!E().rulesOf(s).submit || !t || !E().reach(s, c.id)[t.id]) return no('不能勸降那裡');
        if (E().calm(s, fid)) return no('還沒有開戰');
        if (c.gold < W.cost) return no(`金不足（需 ${W.cost}）`);
        if (submitChance(s, fid, t, g) <= 0) return no('對方不會談');
        return submit(s, fid, c, g, t);
      },
    },
  };

  // 電腦：看準機會勸降，錢多就擺宴
  function ai(s, fid) {
    const Eng = E(), idle = (c) => Eng.officers(s, c.id).filter((g) => !g.acted).sort((a, b) => b.cha - a.cha);
    if (Eng.calm(s, fid)) return;
    for (const c of Eng.citiesOf(s, fid)) {
      const g = idle(c)[0];
      if (!g || c.gold < W.cost + 200) continue;
      const best = targetsOf(s, c).map((t) => [t, submitChance(s, fid, t, g)]).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] >= W.aiMin) { Eng.exec(s, fid, { type: 'submit', city: c.id, general: g.id, target: best[0].id }); if (!Eng.active(s.factions[fid])) return; }
    }
    if (s.renown && s.renown[fid] !== undefined && s.renown[fid] < 75) {
      const c = Eng.citiesOf(s, fid).filter((x) => x.gold > R.aiGold && idle(x).length > 1).sort((a, b) => b.gold - a.gold)[0];
      if (c) Eng.exec(s, fid, { type: 'feast', city: c.id, general: idle(c)[0].id });
    }
  }

  // ---------- 部族潰散 ----------
  // 首領的大營失守後，剩下的營地歸給相鄰最強的一方（攻下大營的人優先），人馬散去一部分
  function scatter(s, f) {
    const Eng = E(), taker = f.core.length ? s.cities[f.core[0]].owner : null;
    let list = Eng.citiesOf(s, f.id);
    for (let again = true; again && list.length;) {
      again = false;
      for (const c of list) {
        const near = Eng.neighbors(s, c.id).map((id) => s.cities[id].owner).filter((o) => o && o !== f.id && Eng.sideOf(s, o));
        if (!near.length) continue;
        const to = near.includes(taker) ? taker : near.sort((a, b) => Eng.powerOf(s, b).troops - Eng.powerOf(s, a).troops)[0], back = Eng.citiesOf(s, to)[0];
        const n = Math.round(c.troops * T.scatter.keep);
        for (const g of Eng.officers(s, c.id)) if (!g.ruler && Eng.rand(s) < T.scatter.join) { g.faction = to; g.acted = true; if (f.strategist === g.id) f.strategist = null; }
        Object.assign(c, { owner: to, troops: n, mix: Eng.scaleMix(Eng.mixOf(c), n), governor: null, order: Math.max(40, c.order) });
        if (back) Eng.addLog(s, `${c.name}的部眾歸附了${Eng.factionName(s, to)}。`, 'info', [f.id, to]);
        again = true;
      }
      list = Eng.citiesOf(s, f.id);
    }
  }

  // ---------- 各劇本的規則 ----------
  const steppeEnd = (s, o) => {
    const f = s.factions[s.player], real = '史實中，1206 年鐵木真在斡難河源召開大會，豎起九斿白纛，被尊為成吉思汗。他把部眾編成九十五個千戶，舊的部族界線從此打散；被併吞的塔塔兒、蔑兒乞、克烈、乃蠻，有人成為他的將領與大臣，也有許多人死在戰後的處決裡。';
    if (o.result === 'lose') return [`部眾離散${o.rank ? `・${o.rank}` : ''}`, `${f.name}失去了最後的營地，部眾各奔東西。${real}`];
    if (o.result === 'win') return [`統一草原・${o.rank}`, s.player === 'mongol' ? `${s.year}年，氈帳裡的百姓都歸在你的旗下。${real}` : `${s.year}年，${f.name}的敵人都放下了弓箭，草原第一次只聽一個人的號令。這是另一條路。${real}`];
    return [`草原未定・${o.rank}`, `${s.year}年底，草原上仍然不只一面大纛。${f.name}握有 ${o.cities} 處營地，評等 ${o.rank}（${o.score} 分）。${real}`];
  };
  const tags = (s, c) => {
    const out = [];
    if (s.renown && s.renown[c.owner] !== undefined) out.push([`眾望 ${Math.round(renown(s, c.owner))}`, '草原上的人願不願意跟隨這個首領。比鄰近敵營高，就會有人來投；比別人低，自己的人會離開']);
    return out;
  };
  TH.scenarioRules = {
    1189: {
      renown: true, submit: true, setup: setupRenown, tick: renownTick, ai, scatter, ending: steppeEnd, cityTags: tags,
      renownAdd: (s, e) => addRenown(s, e.faction, e.amount),
      goal: (s, fid) => (E().sideOf(s, fid) === 'A' ? '打敗札木合與乃蠻，統一草原；要留意盟友的心思' : '打敗鐵木真與王罕，成為草原的共主') + '。1206 年底前沒有做到就收兵結算',
      status: (s) => (s.renown && s.renown[s.player] !== undefined ? [[`眾望 ${Math.round(renown(s, s.player))}`, '草原上的人願不願意跟隨你。用「大宴」提高；比鄰近敵營高，每季都有人來投，勸降也比較容易']] : []),
    },
  };
  TK.KHAN = { renown, followers, pressure, submitChance };
})(globalThis.TK = globalThis.TK || {});
