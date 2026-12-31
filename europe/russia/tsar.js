/* 俄羅斯帝國的專屬規則：改革、出海口、哥薩克襲擾補給線、軍隊素質、戰意。數字在 tuning.js；劇本用哪些規則寫在下面的 scenarioRules。 */
(function (TK) {
  'use strict';
  const T = TK.TUNING, TH = TK.THEME, E = () => TK.Engine;
  const ok = (msg, more) => Object.assign({ ok: true, msg }, more), no = (msg) => ({ ok: false, msg });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (s) => E().rulesOf(s);

  // ---------- 改革 ----------
  const INFO = {
    1700: {
      army: ['新式陸軍', '徵農民當終身兵，照歐洲的辦法操練，軍官要從小兵做起。', '這些人去年還在種田，今年已經會列隊齊射了。'],
      factory: ['烏拉爾鐵廠', '在烏拉爾山建鐵廠與砲廠，不再向外國買砲。', '第一爐鐵水流出來了，比瑞典的不差。'],
      office: ['行政改革', '設參政院與各省，稅由專人收，官員照能力升遷。', '名冊重造了，漏掉的稅也找回來了。'],
      fleet: ['波羅的海艦隊', '要先有一座不封凍的港口。造划槳戰船與戰列艦，開放海上貿易。', '龍骨鋪好了。陛下親手敲進了第一根釘子。'],
    },
    1581: {
      fur: ['毛皮稅', '訂下每個獵人每年要繳的貂皮，用雪橇送回莫斯科。', '一捆貂皮，在莫斯科值一座農莊。'], ostrog: ['木造堡壘', '在河口用原木圍起城寨，每一座都離下一座幾天的水路。', '原木削尖了，入夜前就能圍好。'],
      gun: ['火繩槍與輕砲', '從烏拉爾運來火藥、鉛與能裝在船上的小砲。', '火藥要包在油布裡，過河時別弄濕了。'], mosque: ['布哈拉的教士與商隊', '請布哈拉派教士與商人來，貿易與信仰一起沿河北上。', '商隊到了，帶來了書、茶與布。'], forge: ['草原鐵匠', '召集鐵匠打造箭鏃、甲冑與馬刀。', '爐火燒了整夜，箭鏃裝滿了三隻皮袋。'],
    },
    1685: {
      granary: ['開墾麥田', '讓農民與哥薩克在外貝加爾種麥，不必再從葉尼塞斯克運糧。', '燕麥長得比人還高。冬天不用挨餓了。'], ostrog: ['加固堡壘', '土牆外再加一層原木，中間填黏土，砲彈打不穿。', '樹根和黏土混在一起，比石頭還耐打。'],
      relay: ['驛站與糧船', '從吉林到璦琿設十九座驛站，松花江、黑龍江上用船運糧。', '奏摺七天就能從璦琿送到北京。'], cannon: ['紅衣大砲', '請傳教士監造輕便的銅砲，用船運到前線。', '神威無敵大將軍砲，試射十發，十發皆中。'],
    },
    1768: {
      square: ['縱隊與方陣', '拋棄拒馬，改用可以互相支援的小方陣，主動進攻。', '拒馬是膽小鬼的牆。火與刺刀才是我們的牆。'], settle: ['新俄羅斯移民', '分配草原上的土地，招來農民、塞爾維亞人與德意志人墾殖。', '去年還是草原，今年已經有三十座村子。'], blackfleet: ['黑海艦隊', '在頓河造船，順流下到亞速海。要先有一座海港。', '龍骨是橡木的，吃水要淺，才過得了河口。'],
      tott: ['托特男爵的砲兵', '請法國顧問教導快速射擊的野戰砲兵，並重修海峽的砲台。', '新砲手會算角度了。以前他們只會祈禱。'], finance: ['整頓包稅', '重新登記田產與包稅權，追回地方豪強侵吞的稅款。', '各省的帳冊送來了，厚得搬不動。'],
    },
  };
  INFO[1853] = {
    rifle: ['線膛槍', '換掉射程只有兩百步的滑膛槍。', '新槍打得到對岸。舊槍連自己的影子都打不到。'], wagon: ['南方補給線', '徵集牛車與倉庫，把糧食與火藥運到沒有鐵路的南方。', '一輛牛車走三個月，自己就把糧食吃掉一半。……總比沒有好。'], sappers: ['托特列本的稜堡', '拆下艦砲，讓水兵與市民用泥土築起稜堡。', '他們白天轟垮，我們晚上再堆起來。'],
    railway: ['營地鐵路', '從港口鋪一條鐵路到前線，把砲彈與口糧送上去。', '七個星期鋪好的。今天運上去的第一車是靴子。'], hospital: ['斯庫塔里的醫院', '派護士、通下水道、換床單、記錄每一個死因。', '死於髒水的人，比死於砲彈的多七倍。圖表在這裡。'], tanzimat: ['坦志麥特', '推行新的稅制與徵兵制，各宗教的臣民一律平等。', '新的法典印好了，也翻成了希臘文與亞美尼亞文。'],
  };
  INFO[1904] = {
    transsib: ['西伯利亞鐵路加班車', '增建會車站，在貝加爾湖冰上鋪軌，讓每天的列車多一倍。', '今天開來了十二列。莫斯科的兵坐了三十天的車。'], works: ['混凝土堡壘', '用混凝土與鐵絲網加固陣地。', '水泥有一半在倉庫裡不見了，我再去找。'], quickfire: ['速射野戰砲', '把新式三吋速射砲送到遠東，並教會砲手用。', '說明書是俄文的，砲手們總算看得懂了。'],
    loan: ['倫敦外債', '派高橋是清到倫敦與紐約賣公債，拿關稅作抵押。', '第一筆一千萬英鎊，三天就賣光了。'], howitzer: ['二十八公分榴彈砲', '把守海岸的大砲拆下來，運到前線攻城。', '一發兩百多公斤。落下來的聲音像火車。'],
  };
  INFO[1787] = Object.assign({}, INFO[1768], { nizam: ['新秩序', '用新稅養一支照歐洲方法訓練的步兵，與近衛軍分開。', '他們穿著合身的軍服，近衛軍在旁邊吐口水。'] });
  const levels = (s, fid) => (s.reform && s.reform[fid]) || {}, plansOf = (s, fid) => Object.fromEntries(Object.entries(T.reform[s.scenario] || {}).filter(([, p]) => !p.who || !fid || p.who.includes(fid)));
  const reformer = (s, fid) => (R(s).reformers || []).includes(fid);
  function reformBlock(s, fid, c, k) {
    const p = plansOf(s, fid)[k], lv = levels(s, fid)[k] || 0;
    if (!p) return '沒有這項改革。';
    if (lv >= p.cost.length) return '已經全部完成。';
    if (p.outlet && !outlets(s, fid).length) return '還沒有不封凍的出海口。';
    if (c.gold < p.cost[lv]) return `金不足（需 ${p.cost[lv]}）。`;
    return '';
  }
  const effectText = (p) => [p.power ? `全軍戰力 +${Math.round(p.power * 100)}%` : '', p.income ? `收入 +${Math.round(p.income * 100)}%` : '', p.art ? `得到砲兵 ${p.art}` : '', p.navy ? `得到艦隊 ${p.navy}` : '', p.defense ? `全國城池工事 +${p.defense}` : '', `全國民心 ${p.order > 0 ? '-' : '+'}${Math.abs(p.order)}`].filter(Boolean).join('、');
  function doReform(s, fid, c, g, k) {
    const why = reformBlock(s, fid, c, k); if (why) return no(why);
    const p = plansOf(s)[k], lv = levels(s, fid)[k] || 0;
    c.gold -= p.cost[lv]; g.acted = true;
    s.reform = s.reform || {}; s.reform[fid] = Object.assign({}, levels(s, fid), { [k]: lv + 1 });
    for (const x of E().citiesOf(s, fid)) { x.order = clamp(x.order - p.order, 5, 100); if (p.defense) x.defense = Math.min(E().MAX.defense || 1000, x.defense + p.defense); }
    if (p.art) E().addUnits(c, E().scaleMix({ art: 1 }, p.art), 60);
    if (p.navy) E().addUnits(outlets(s, fid)[0], E().scaleMix({ navy: 1 }, p.navy), 60);
    const name = INFO[s.scenario][k][0];
    E().addLog(s, `${E().factionName(s, fid)}推行改革：${name}（第 ${lv + 1} 級）。`, 'info', [fid]);
    return ok(`${name}推進到第 ${lv + 1} 級：${effectText(p)}`);
  }
  const sumOf = (s, fid, key) => Object.entries(levels(s, fid)).reduce((a, [k, n]) => a + ((plansOf(s)[k] || {})[key] || 0) * n, 0);

  // ---------- 出海口 ----------
  const outlets = (s, fid) => E().citiesOf(s, fid).filter((c) => c.port && !c.cold);
  const trade = (s, fid) => (R(s).outlet && fid === 'russia' ? Math.min(T.outlet.max, outlets(s, fid).length * T.outlet.per) : 0);

  // ---------- 哥薩克襲擾補給線 ----------
  const W = T.raid;
  const raiders = (s, fid) => (R(s).raiders || []).includes(fid);
  const cavOf = (c) => Math.round(E().mixOf(c).cav || 0);
  const raidTargets = (s, c) => E().neighbors(s, c.id).map((id) => s.cities[id]).filter((t) => E().enemies(s, c.owner, t.owner) && !E().isSea(s, c.id, t.id));
  const raidChance = (g) => clamp(W.base + ((g ? g.war : 60) - 40) * W.war, 0.1, W.max);
  const tired = (s, t) => (t.raided !== undefined && E().ymOf(s) - t.raided < W.again * E().stepOf(s) ? W.againCut : 1);
  function raid(s, fid, c, g, t) {
    c.food -= W.cost; g.acted = true;
    if (E().rand(s) >= raidChance(g)) {
      const n = Math.round(cavOf(c) * W.mine); E().takeUnits(c, { cav: n });
      return ok(`${g.name}的騎兵在${t.name}外被發現，折損 ${n} 騎後撤回`, { success: false });
    }
    const k = tired(s, t), food = Math.round(t.food * W.food * k), n = Math.round(t.troops * W.troops * k);
    t.food -= food; E().takeUnits(t, E().scaleMix(E().mixOf(t), n)); c.food += Math.round(food / 2); t.raided = E().ymOf(s);
    E().addLog(s, `${g.name}的騎兵截斷了${t.name}守軍的補給線。`, 'info', [fid, t.owner]);
    return ok(`${g.name}截住了運往${t.name}的車隊：敵軍失去軍糧 ${food}、兵力 ${n}，我方帶回一半糧食`, { success: true });
  }

  TH.commands = {
    reform: {
      icon: 'domestic', label: (S) => (['1581', '1685'].includes(S.scenario) ? '經營' : '改革'), none: '', hint: (S) => `已推行 ${Object.values(levels(S, S.player)).reduce((a, b) => a + b, 0)} 級`,
      show: (S, c) => c.owner === S.player && reformer(S, S.player),
      menu: (S, c) => Object.entries(plansOf(S, S.player)).map(([k, p]) => {
        const [name, desc, say] = INFO[S.scenario][k], lv = levels(S, S.player)[k] || 0, why = reformBlock(S, S.player, c, k);
        return { label: `${name}　${'●'.repeat(lv)}${'○'.repeat(p.cost.length - lv)}`, hint: lv >= p.cost.length ? '完成' : `金${p.cost[lv]}`, stat: 'pol', title: `${name}：選擇負責的人`, off: !!why, why, cmd: { plan: k }, speech: () => say, info: () => `${desc}每級：${effectText(p)}。` };
      }),
      exec: (s, fid, c, g, cmd) => (reformer(s, fid) ? doReform(s, fid, c, g, cmd.plan) : no('現在不能推行改革')),
    },
    raid: {
      icon: 'move', label: () => '襲擾', none: '附近沒有敵軍可以襲擾。', hint: (S, c) => (cavOf(c) < W.minCav ? '騎兵不足' : `${raidTargets(S, c).length} 處`),
      show: (S, c) => c.owner === S.player && raiders(S, S.player),
      menu: (S, c) => raidTargets(S, c).map((t) => ({
        label: `襲擾${t.name}的補給線`, hint: `糧${W.cost}`, stat: 'war', title: `襲擾${t.name}：選擇帶隊的人（勇武越高越容易成功）`, off: cavOf(c) < W.minCav || c.food < W.cost, why: cavOf(c) < W.minCav ? `騎兵不足（需 ${W.minCav}）。` : `軍糧不足（需 ${W.cost}）。`, cmd: { target: t.id }, speech: () => '繞到後面去，專找他們的車隊。',
        info: (r) => `成功時${t.name}的守軍失去約 ${Math.round(W.food * tired(S, t) * 100)}% 軍糧與 ${Math.round(W.troops * tired(S, t) * 100)}% 兵力。${r ? `派${r.g.name}去，成功率約 ${Math.round(raidChance(r.g) * 100)}%。` : ''}失敗會折損一些騎兵；短期內再襲擾同一處，效果減半。`,
      })),
      exec(s, fid, c, g, cmd) {
        const t = s.cities[cmd.target];
        if (!raiders(s, fid) || !t || !raidTargets(s, c).includes(t)) return no('不能襲擾那裡');
        if (E().calm(s, fid)) return no('還沒有開戰');
        if (cavOf(c) < W.minCav) return no(`騎兵不足（需 ${W.minCav}）`);
        if (c.food < W.cost) return no(`軍糧不足（需 ${W.cost}）`);
        return raid(s, fid, c, g, t);
      },
    },
  };

  // 電腦：錢多而且民心夠就改革（每回合一項），有好手就襲擾
  function ai(s, fid) {
    const Eng = E(), idle = (c, k) => Eng.officers(s, c.id).filter((g) => !g.acted).sort((a, b) => b[k] - a[k])[0];
    if (reformer(s, fid)) {
      const list = Eng.citiesOf(s, fid), mood = list.reduce((a, c) => a + c.order, 0) / Math.max(1, list.length);
      if (mood > T.reform.ai.minOrder) for (const c of list.sort((a, b) => b.gold - a.gold).slice(0, 3)) {
        const k = Object.keys(plansOf(s, fid)).find((x) => !reformBlock(s, fid, c, x) && c.gold - plansOf(s)[x].cost[levels(s, fid)[x] || 0] >= T.reform.ai.reserve), g = idle(c, 'pol');
        if (k && g) { Eng.exec(s, fid, { type: 'reform', city: c.id, general: g.id, plan: k }); break; }
      }
    }
    if (raiders(s, fid) && !Eng.calm(s, fid)) for (const c of Eng.citiesOf(s, fid)) {
      const g = idle(c, 'war'), t = raidTargets(s, c).filter((x) => tired(s, x) === 1).sort((a, b) => b.troops - a.troops)[0];
      if (g && t && c.food > 6000 && cavOf(c) >= W.minCav * 2 && raidChance(g) >= W.aiMin) { Eng.exec(s, fid, { type: 'raid', city: c.id, general: g.id, target: t.id }); break; }
    }
  }

  // ---------- 戰意 ----------
  const willOf = (s, fid) => ((T.will || {})[s.scenario] || {})[fid];
  function willTick(s) {
    for (const [fid, w] of Object.entries((T.will || {})[s.scenario] || {})) {
      const f = s.factions[fid];
      if (!E().active(f) || f.calm) continue;
      s.will = s.will || {};
      const now = E().citiesOf(s, fid).length, last = s.will[fid + '_n'] === undefined ? now : s.will[fid + '_n'];
      let v = (s.will[fid] === undefined ? w.start : s.will[fid]) - w.month;
      if (now < last) v -= (last - now) * w.lose; else v += (now - last) * w.gain;
      s.will[fid] = clamp(Math.round(v * 10) / 10, 0, 100); s.will[fid + '_n'] = now;
      if (s.will[fid] <= 0) E().leaveWar(s, fid, w.quit);
    }
  }
  function willAdd(s, e) { const w = willOf(s, e.faction); if (!w) return; s.will = s.will || {}; s.will[e.faction] = clamp((s.will[e.faction] === undefined ? w.start : s.will[e.faction]) + e.amount, 0, 100); }
  const willChips = (s) => Object.entries((T.will || {})[s.scenario] || {}).filter(([fid]) => E().active(s.factions[fid])).map(([fid, w]) => [`${w.label} ${Math.round((s.will || {})[fid] === undefined ? w.start : s.will[fid])}`, w.title]);

  // 有秩序的撤退：keep 比例的部隊與所有將領退到 to（不在手上就退到別的城），原城交給 give 的守軍
  function fallback(s, e) {
    const c = s.cities[e.from], fid = 'russia', own = E().citiesOf(s, fid).filter((x) => x.id !== e.from), to = own.find((x) => x.id === e.to) || own.find((x) => E().neighbors(s, e.from).includes(x.id)) || own[0];
    if (!c || c.owner !== fid || !to || !E().active(s.factions[e.give])) return;
    E().addUnits(to, E().scaleMix(E().mixOf(c), Math.round(c.troops * e.keep)), c.train);
    for (const g of E().officers(s, c.id)) g.city = to.id;
    Object.assign(c, { owner: e.give, troops: e.garrison, trench: 0, governor: null, mix: E().scaleMix({ inf: 0.78, cav: 0.04, art: 0.18 }, e.garrison) });
    E().addLog(s, `俄軍放棄${c.name}，撤往${to.name}。`, 'major', [fid, e.give]);
  }

  // ---------- 各劇本 ----------
  const M = (s) => T.might[s.scenario] || {};
  const common = (o) => ({
    ai, tick: (s) => { willTick(s); if (o.tick) o.tick(s); }, willAdd, fallback, reformers: o.reformers || [], raiders: o.raiders || [], outlet: !!o.outlet, goalOf: o.goalOf,
    income: (s, fid) => (1 + sumOf(s, fid, 'income')) * (1 + trade(s, fid)) * (o.income ? o.income(s, fid) : 1),
    power: (s, fid) => (o.power ? o.power(s, fid) : M(s)[fid] || 1) + sumOf(s, fid, 'power'),
    status(s) {
      const out = willChips(s), n = outlets(s, s.player).length;
      if (o.outlet && s.player === 'russia') out.push([n ? `出海口 ${n}　收入 +${Math.round(trade(s, s.player) * 100)}%` : '沒有出海口', '握有不封凍的港口，海上貿易就會增加收入，也能建造艦隊。'  + (o.outletNote || '')]);
      return out.concat(o.status ? o.status(s) : []);
    },
    cityTags: (s, c) => (c.cold ? [['嚴冬', '俄國內地：外國軍隊在冬天戰力下降，每回合都有人凍餓而死']] : []),
    goal: (s, fid) => (E().sideOf(s, fid) === 'A' ? o.goalA : E().sideOf(s, fid) === 'B' ? o.goalB : o.goalN || '先看清楚局勢，再決定站在哪一邊') + `。${s.limit[0]} 年 ${s.limit[1]} 月結算`,
    ending(s, r) {
      const f = s.factions[s.player], a = f.side === 'A';
      if (r.result === 'lose') return [`${f.name}退出戰爭`, `${s.year}年，${f.name}再也打不下去了。${o.real}`];
      if (r.result === 'win') return [`${a ? o.winA : o.winB}・${r.rank}`, `${s.year}年${s.month}月，${a ? o.wonA : o.wonB}${o.real}`];
      return [`${o.end}・${r.rank}`, `${s.year}年，各國坐上談判桌。${f.name}握有 ${r.cities} 城（開局 ${r.start} 城），評等 ${r.rank}（${r.score} 分）。${o.real}`];
    },
  });
  TH.scenarioRules = {
    1700: Object.assign(common({
      reformers: ['russia'], raiders: ['russia', 'hetman'], outlet: true, outletNote: '阿爾漢格爾斯克半年封凍，不算在內',
      power: (s, fid) => (fid === 'russia' ? M(s).russia : fid === 'sweden' ? (s.flags.poltava ? M(s).swedenAfter : M(s).sweden) : 1),
      goalA: '打通波羅的海的出海口，迫使瑞典議和', goalB: '守住波羅的海沿岸，一個一個擊敗對手',
      winA: '通向歐洲的窗', winB: '北方雄獅', end: '尼斯塔德和約', wonA: '瑞典放下了武器，波羅的海的東岸換了主人。', wonB: '反瑞典同盟瓦解，波羅的海仍是瑞典的內湖。',
      real: '史實中，1709 年的波爾塔瓦會戰扭轉了局勢，1721 年的尼斯塔德和約讓俄國得到英格利亞、愛沙尼亞、利夫蘭與維堡，彼得接受了「皇帝」的頭銜。代價是二十一年的戰爭、數十萬名士兵，以及數不清的、被徵去蓋城市與造船的農民；瑞典與芬蘭則失去了一整代的男人。',
    }), {
      seaNavy: (s, fid) => (fid === 'sweden' ? T.war.seaNavySweden : T.war.seaNavy),
      // 建城：涅瓦河口的堡壘改名聖彼得堡，成為新的根據地
      found(s) { const c = s.cities['尼恩尚茨']; Object.assign(c, { name: '聖彼得堡', arsenal: true, look: 'kremlin', defense: Math.max(c.defense, 620), commerce: c.commerce + 260, pop: c.pop + 40000 }); if (!s.factions.russia.core.includes(c.id)) s.factions.russia.core.push(c.id); },
      // 1709 年的大霜凍：在嚴冬地區的瑞典軍損失慘重
      frost(s) { for (const c of E().citiesOf(s, 'sweden')) if (c.cold || ['巴圖林', '波爾塔瓦', '基輔', '薩波羅熱', '莫吉廖夫', '明斯克'].includes(c.id)) { const u = E().scaleMix(E().mixOf(c), Math.round(c.troops * M(s).frost)); E().takeUnits(c, u); } },
    }),
    1581: common({
      reformers: ['ermak', 'russia', 'sibir'], raiders: ['ermak', 'russia', 'sibir'],
      goalA: '順著河流向東，拿下伊斯克爾，把木堡蓋到鄂畢河', goalB: '守住額爾齊斯河，把越過烏拉爾山的人趕回去',
      winA: '西伯利亞的主人', winB: '汗國不滅', end: '烏拉爾以東', wonA: '最後的營地也散了，汗的家人被送往莫斯科。', wonB: '越過石頭山的人沒有一個回去，莫斯科的使者改口稱你為兄弟。',
      real: '史實中，葉爾馬克 1582 年攻下伊斯克爾，三年後戰死；俄國隨即改用建城的辦法，1586 年建秋明、1587 年建托博爾斯克，1598 年庫楚姆敗走。此後六十年，俄國人就到了太平洋。沿途的民族被迫繳納毛皮稅，天花與戰爭讓許多部族的人口減少了一半以上。',
    }),
    1685: Object.assign(common({
      reformers: ['russia', 'qing'], raiders: ['russia', 'khalkha', 'dzungar'],
      goalA: '守住雅克薩與尼布楚，等到談判的那一天', goalB: '收復雅克薩，把俄國人趕回貝加爾湖', goalN: '在兩個帝國之間保住自己的草場',
      winA: '黑龍江的雙頭鷹', winB: '收復雅克薩', end: '尼布楚條約', wonA: '清軍撤回了松花江，哥薩克的船可以一路漂到海口。', wonB: '黑龍江兩岸再也看不到俄國人的木堡。',
      real: '史實中，兩次圍攻雅克薩之後，雙方在 1689 年 9 月 7 日簽下尼布楚條約：俄國放棄雅克薩，以外興安嶺與額爾古納河為界，換得通商。這是清朝與歐洲國家簽訂的第一個條約，正本用拉丁文寫成。夾在中間的達斡爾、鄂溫克與喀爾喀人，沒有人問過他們的意見。',
    }), { noInvite: true }),
    1768: common({
      reformers: ['russia', 'ottoman'], raiders: ['russia', 'crimea', 'bar'], outlet: true, outletNote: '波羅的海的港口不在這張地圖上',
      goalA: '打到黑海邊，迫使蘇丹簽下和約', goalB: '守住多瑙河與黑海北岸，拖到對方打不下去',
      winA: '黑海的門', winB: '黑海仍是內湖', end: '庫楚克開納吉', wonA: '蘇丹的代表在多瑙河邊的小村子裡簽了字。', wonB: '女皇的軍隊退回草原，波蘭人也鬆了一口氣。',
      real: '史實中，1774 年的庫楚克開納吉條約讓俄國得到黑海的出口與商船通行權，克里米亞脫離鄂圖曼，九年後被俄國併吞。同一時期，俄、普、奧第一次瓜分波蘭，波蘭失去了三分之一的土地。戰爭的重稅與徵兵也引爆了普加喬夫起義。',
    }),
    1787: common({
      reformers: ['russia', 'ottoman'], raiders: ['russia'], outlet: true, outletNote: '波羅的海的港口不在這張地圖上',
      goalA: '拿下奧恰科夫與伊茲梅爾，把邊界推到聶斯特河', goalB: '守住伊茲梅爾，奪回克里米亞',
      winA: '雅西和約', winB: '新月不落', end: '雅西', wonA: '多瑙河的要塞一座座易手，蘇丹只能議和。', wonB: '俄國艦隊困在港裡，女皇的「希臘計畫」成了笑話。',
      real: '史實中，1792 年 1 月的雅西和約把邊界推到聶斯特河，俄國在哈吉貝建起奧德薩。騰出手來的女皇立刻進軍波蘭，1793 年與 1795 年再兩次瓜分，波蘭從此消失。伊茲梅爾與奧恰科夫城破時的屠殺，兩國的史書都有記載。',
    }),
    1794: common({
      reformers: [], raiders: ['russia'],
      goalA: '在別的鄰國伸手之前平定起義', goalB: '奪回華沙與維爾諾，撐到列強改變主意',
      winA: '第三次瓜分', winB: '波蘭沒有滅亡', end: '1795 年的地圖', wonA: '華沙的鑰匙送到了蘇沃洛夫的營帳。', wonB: '佔領軍退出國境，議會在華沙重新開會。',
      real: '史實中，科希丘什科 1794 年 10 月在馬切約維采負傷被俘，11 月蘇沃洛夫攻陷布拉加，約兩萬名軍民喪生。1795 年，俄、普、奧第三次瓜分波蘭，國王退位。波蘭人唱著「只要我們還活著，波蘭就沒有滅亡」，等了一百二十三年。',
    }),
    1853: Object.assign(common({
      reformers: ['russia', 'britain', 'france', 'ottoman'], raiders: ['russia', 'imam', 'ottoman'], outlet: true, outletNote: '波羅的海的港口不在這張地圖上',
      goalA: '守住塞瓦斯托波爾，拖到盟軍打不下去', goalB: '攻下塞瓦斯托波爾，讓俄國艦隊離開黑海',
      winA: '塞瓦斯托波爾不落', winB: '巴黎和約', end: '1856 年的巴黎', wonA: '盟軍的運兵船載著病人離開了半島。', wonB: '沙皇接受了條件，黑海中立，要塞拆除。',
      real: '史實中，塞瓦斯托波爾守了三百四十九天，1855 年 9 月馬拉科夫失守後俄軍撤到北岸。1856 年 3 月的巴黎和約讓黑海中立化。這場戰爭約有六十萬人喪生，三分之二死於疾病；它也帶來電報、戰地記者、攝影、現代護理，以及俄國的廢除農奴制。戰後，數十萬克里米亞韃靼人離開故鄉。',
    }), { seaNavy: (s, fid) => (['britain', 'france'].includes(fid) ? T.war.seaNavyAllied : T.war.seaNavy) }),
    1904: Object.assign(common({
      reformers: ['russia', 'japan'], raiders: ['russia', 'japan'],
      goalA: '守住旅順，等鐵路把援軍送來', goalB: '在兵與錢用完之前，拿下旅順與奉天',
      winA: '鐵路的盡頭', winB: '朴次茅斯和約', end: '朴次茅斯', wonA: '日軍退過了鴨綠江，倫敦不再借錢給東京。', wonB: '俄國退出南滿與朝鮮。',
      real: '史實中，旅順在 1905 年 1 月開城，3 月日軍佔領奉天，5 月波羅的海艦隊在對馬覆沒。雙方死亡約十五萬人。戰場是中立的中國東北，約兩萬名中國平民喪生，村莊與莊稼毀於兩軍之手；朝鮮淪為日本的保護國，五年後被併吞。和約沒有賠款，東京爆發暴動；俄國則迎來了 1905 年革命。',
    }), { noInvite: true, seaNavy: (s, fid) => (fid === 'japan' ? T.war.seaNavyJapan : T.war.seaNavy) }),
  };
  TK.TSAR = { outlets, trade, levels, reformBlock, raidChance, raidTargets, sumOf };
})(globalThis.TK = globalThis.TK || {});
