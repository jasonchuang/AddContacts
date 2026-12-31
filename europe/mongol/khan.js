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

  // ---------- 驛站與工匠（1211 年以後） ----------
  const Y = T.yam, AR = T.artisan;
  const hasYam = (s, fid) => (E().rulesOf(s).yam || []).includes(fid), hasArtisan = (s, fid) => (E().rulesOf(s).artisan || []).includes(fid);
  // 每座己方或盟友的城，離最近的根據地（核心城市或驛站）幾站
  function hops(s, fid) {
    const key = [E().ymOf(s), fid].concat(Object.values(s.cities).map((c) => `${c.owner}${c.yam ? '*' : ''}`)).join();
    if (hops.key === key) return hops.val;
    const mine = (c) => c.owner === fid || E().allied(s, fid, c.owner), out = {};
    let edge = Object.values(s.cities).filter((c) => c.owner === fid && (c.yam || s.factions[fid].core.includes(c.id))).map((c) => c.id);
    for (const id of edge) out[id] = 0;
    for (let d = 1; edge.length; d++) { const next = []; for (const id of edge) for (const n of E().neighbors(s, id)) if (out[n] === undefined && mine(s.cities[n])) { out[n] = d; next.push(n); } edge = next; }
    hops.key = key; hops.val = out;
    return out;
  }
  function supply(s, fid, from) {
    if (!hasYam(s, fid)) return 1;
    const h = hops(s, fid)[from], far = h === undefined ? Y.lost : h;
    return Math.max(Y.floor, 1 - Math.max(0, far - Y.free) * Y.per);
  }
  const field = (s, fid, city, from) => supply(s, fid, from);
  const artisanTargets = (s, c) => E().citiesOf(s, c.owner).filter((x) => !x.arsenal && x.id !== c.id && hopsWithin(s, c, x));
  // 工匠隨隊搬遷，最多走幾站
  function hopsWithin(s, a, b) {
    let edge = [a.id]; const seen = new Set(edge);
    for (let d = 0; d < AR.range; d++) { const next = []; for (const id of edge) for (const n of E().neighbors(s, id)) if (!seen.has(n) && (s.cities[n].owner === a.owner || E().allied(s, a.owner, s.cities[n].owner))) { seen.add(n); next.push(n); } edge = next; }
    return seen.has(b.id);
  }

  TH.commands = {
    yam: {
      icon: 'move', label: () => '驛站', none: '', hint: (S, c) => (c.yam ? '已設置' : `補給 ${Math.round(supply(S, S.player, c.id) * 100)}%`),
      show: (S, c) => c.owner === S.player && hasYam(S, S.player),
      menu: (S, c) => { const p = Math.round(supply(S, S.player, c.id) * 100), core = S.factions[S.player].core.includes(c.id); return [{
        label: '設置驛站', hint: `金${Y.cost}`, stat: 'pol', title: '設置驛站：選擇負責的人', off: c.yam || core || c.gold < Y.cost, why: core ? '這裡是根據地，不需要驛站。' : c.yam ? '這裡已經有驛站了。' : `金不足（需 ${Y.cost}）。`, cmd: {}, speech: () => '馬匹、草料和守站的人都安排好了。信使一天可以走幾百里。',
        info: () => `離根據地或驛站超過 ${Y.free} 站，從那裡出兵的戰力就會下降（最低 ${Math.round(Y.floor * 100)}%）。${c.name}現在的補給是 ${p}%；設了驛站，這裡就成為新的補給起點。`,
      }]; },
      exec(s, fid, c, g) {
        if (!hasYam(s, fid) || c.yam || s.factions[fid].core.includes(c.id)) return no('這裡不能設驛站');
        if (c.gold < Y.cost) return no(`金不足（需 ${Y.cost}）`);
        c.gold -= Y.cost; c.yam = true; g.acted = true;
        E().addLog(s, `${c.name}設置了驛站。`, 'info', [fid]);
        return ok(`${c.name}設置了驛站，從這裡出兵不再受補給影響`);
      },
    },
    artisan: {
      icon: 'domestic', label: () => '遷工匠', none: '附近沒有需要工匠的己方城池。', hint: (S, c) => `可遷 ${artisanTargets(S, c).length} 處`,
      show: (S, c) => c.owner === S.player && c.arsenal && hasArtisan(S, S.player),
      menu: (S, c) => artisanTargets(S, c).map((t) => ({
        label: `遷往${t.name}`, hint: `金${AR.cost}`, stat: 'pol', title: `帶工匠到${t.name}：選擇負責的人`, off: c.gold < AR.cost, why: `金不足（需 ${AR.cost}）。`, cmd: { target: t.id }, speech: () => '木匠、鐵匠和砲手都帶上了，工具也裝了車。',
        info: () => `${t.name}會有工匠營，可以徵重騎與投石機；${c.name}的工匠營保留，商貿 -${AR.commerce}。沒有投石機很難攻下大城。`,
      })),
      exec(s, fid, c, g, cmd) {
        const t = s.cities[cmd.target];
        if (!hasArtisan(s, fid) || !c.arsenal || !t || !artisanTargets(s, c).includes(t)) return no('不能遷到那裡');
        if (c.gold < AR.cost) return no(`金不足（需 ${AR.cost}）`);
        c.gold -= AR.cost; c.commerce = Math.max(0, c.commerce - AR.commerce); t.arsenal = true; g.acted = true;
        E().addLog(s, `${c.name}的一批工匠隨軍遷往${t.name}，設立工匠營。`, 'info', [fid]);
        return ok(`${t.name}設立了工匠營`);
      },
    },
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
    // 每回合最多設一座驛站、遷一次工匠；先顧前線
    const front = (c) => Eng.neighbors(s, c.id).some((n) => Eng.enemies(s, fid, s.cities[n].owner));
    if (hasYam(s, fid)) {
      const c = Eng.citiesOf(s, fid).filter((x) => !x.yam && x.gold > Y.aiGold && front(x) && supply(s, fid, x.id) < Y.aiBelow && idle(x).length)[0];
      if (c) Eng.exec(s, fid, { type: 'yam', city: c.id, general: idle(c)[0].id });
    }
    if (hasArtisan(s, fid)) for (const c of Eng.citiesOf(s, fid).filter((x) => x.arsenal && x.gold > AR.aiGold && idle(x).length)) {
      const t = artisanTargets(s, c).filter(front).sort((a, b) => b.pop - a.pop)[0];
      if (t && !Eng.neighbors(s, t.id).some((n) => s.cities[n].owner === fid && s.cities[n].arsenal)) { Eng.exec(s, fid, { type: 'artisan', city: c.id, general: idle(c)[0].id, target: t.id }); break; }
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
  // 1211 年以後的劇本：勸降、驛站、工匠；結局文字依陣營與結果組合
  const later = (o) => ({
    smith: (s, e) => { const c = s.cities[e.city]; if (c) c.arsenal = true; }, // 事件：工匠遷到這裡
    power: (s, fid) => (fid === 'mongol' ? T.might[s.scenario] || 1 : 1), // 百戰的統帥與統一號令：各劇本蒙古一方的戰力
    submit: true, ai, yam: o.yam === false ? [] : ['mongol'], artisan: ['mongol'], field, tick: o.tick, aiWants: o.aiWants,
    cityTags: (s, c) => {
      const out = [];
      if (c.yam) out.push(['驛站', '補給的起點：從這裡和附近出兵，戰力不受距離影響']);
      if (c.owner && hasYam(s, c.owner)) { const p = Math.round(supply(s, c.owner, c.id) * 100); if (p < 100) out.push([`補給 ${p}%`, '離根據地太遠，從這裡出兵的戰力下降。用「驛站」指令建立新的補給起點', true]); }
      if (c.arsenal) out.push(['工匠營', '可以徵重騎與投石機']);
      return out;
    },
    goal: (s, fid) => (E().sideOf(s, fid) === 'A' ? o.goalA : o.goalB) + `。${s.limit[0]} 年 ${s.limit[1]} 月結算`,
    ending(s, r) {
      const f = s.factions[s.player], a = f.side === 'A';
      if (r.result === 'lose') return [`${f.name}覆滅`, `${s.year}年，${f.name}失去了最後的根據地。${o.real}`];
      if (r.result === 'win') return [`${a ? o.winA : o.winB}・${r.rank}`, `${s.year}年${s.month}月，${a ? o.wonA : o.wonB}${o.real}`];
      return [`${o.end}・${r.rank}`, `${s.year}年，戰事暫告一段落。${f.name}握有 ${r.cities} 城（開局 ${r.start} 城），評等 ${r.rank}（${r.score} 分）。${o.real}`];
    },
  });
  TH.scenarioRules = {
    1189: {
      renown: true, submit: true, setup: setupRenown, tick: renownTick, ai, scatter, ending: steppeEnd, cityTags: tags,
      renownAdd: (s, e) => addRenown(s, e.faction, e.amount),
      goal: (s, fid) => (E().sideOf(s, fid) === 'A' ? '打敗札木合與乃蠻，統一草原；要留意盟友的心思' : '打敗鐵木真與王罕，成為草原的共主') + '。1206 年底前沒有做到就收兵結算',
      status: (s) => (s.renown && s.renown[s.player] !== undefined ? [[`眾望 ${Math.round(renown(s, s.player))}`, '草原上的人願不願意跟隨你。用「大宴」提高；比鄰近敵營高，每季都有人來投，勸降也比較容易']] : []),
    },
    1211: later({
      goalA: '攻下中都與開封；先取得工匠，才打得下大城', goalB: '守住中都，把蒙古軍趕回漠北', winA: '入主中原', winB: '固守長城', end: '貞祐之後', wonA: '金朝的兩座都城都已易主，北方再也沒有能抵抗的軍隊。', wonB: '漠北的大營被攻下，草原上的聯盟散了。',
      real: '史實中，蒙古軍 1211 年在野狐嶺擊潰金軍主力，1214 年金宣宗獻公主求和後遷都開封，隔年五月中都陷落，城中大火延燒一個多月。金朝在黃河以南又撐了十九年，1234 年亡於蒙古與南宋的夾擊。',
    }),
    1219: later({
      goalA: '攻下河中的大城，擊敗札蘭丁', goalB: '守住玉龍傑赤與撒馬爾罕，把蒙古軍趕回草原', winA: '西征告捷', winB: '河中屹立', end: '申河之後', wonA: '從錫爾河到申河，再也沒有花剌子模的旗幟。', wonB: '蒙古軍退過了錫爾河，商路重新開通，只是這次先問了價錢。',
      real: '史實中，花剌子模在兩年內覆亡。不花剌、撒馬爾罕、玉龍傑赤、馬魯、你沙不兒、也里等城先後被攻破，抵抗的城市多遭屠戮，工匠被遷往東方，河中與呼羅珊的水利和人口許多年都沒有恢復。中世紀史書記載的死亡數字常有誇大，但破壞的規模沒有疑問。',
    }),
    1236: later({
      goalA: '收服羅斯諸國，再越過喀爾巴阡山', goalB: '聯合各國守住都城，撐到蒙古軍東返', winA: '直抵多瑙河', winB: '草原止步', end: '大軍東返', wonA: '從伏爾加河到多瑙河，各國的君主不是逃走，就是歸順。', wonB: '拔都的大營被攻下，西征軍四散東歸。',
      real: '史實中，拔都的軍隊在六年內攻破梁贊、弗拉基米爾、基輔、克拉科夫與佩斯。1242 年春天大軍東返，原因史家仍有爭論：窩闊台去世、草場不足、石堡難攻都可能有關。羅斯諸國此後向金帳汗國納貢兩百多年；匈牙利損失了大約五分之一的人口。',
    }),
    1256: later({
      goalA: '平定山中諸堡，攻下報達，進軍敘利亞與埃及', goalB: '各國合力守住報達與大馬士革，保住開羅', winA: '西抵尼羅河', winB: '止步於泉邊', end: '伊利汗國', wonA: '開羅的城門打開了，地中海東岸全在大軍手中。', wonB: '蒙古軍退回阿姆河以東，信使把消息傳遍各城。',
      real: '史實中，旭烈兀 1256 年降服亦思馬因諸堡，1258 年二月攻陷報達，城中居民遭到大規模屠殺，死亡人數從數萬到數十萬各說不一，五百年的阿拔斯王朝在此結束。1260 年九月，留守敘利亞的怯的不花在艾因札魯特敗給馬穆魯克，蒙古軍向西的擴張就此停下。',
    }),
    1268: later({
      yam: false, goalA: '練成水軍，攻下襄陽，順江而下取臨安', goalB: '守住襄陽與長江，保住臨安', winA: '混一南北', winB: '半壁江山', end: '長江兩岸', wonA: '長江、珠江與大海之間，不再有宋朝的旗幟。', wonB: '元軍的都城陷落，北伐的旗幟過了黃河。',
      real: '史實中，襄陽被圍近六年後於 1273 年開城；1276 年臨安投降；1279 年二月崖山戰敗，陸秀夫揹著八歲的趙昺投海，據《宋史》記載，七天後海上浮屍以十萬計。中國第一次整個由草原出身的王朝統治，廣州、泉州的港口則連上了更遠的海路。',
    }),
  };
  TK.KHAN = { renown, followers, pressure, submitChance, hops, supply, artisanTargets };
})(globalThis.TK = globalThis.TK || {});
