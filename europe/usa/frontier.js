/* 美國統一的專屬規則：建州與國旗星數、拓荒、購地、鐵路、原住民各族的家園與聯合、戰意、封鎖。
 * 數字都在 tuning.js 的 frontier、will、meter、blockade；劇本用哪些規則寫在下面的 scenarioRules。
 * 原則：領土擴張的另一面是原住民失去家園，介面與事件都要如實寫出來，不把征服當成勝利條件。 */
(function (TK) {
  'use strict';
  const T = TK.TUNING, TH = TK.THEME, F = T.frontier, E = () => TK.Engine;
  // 各領地日後成為哪些州、住在當地的原住民各族；slave：建州時允許蓄奴；strong：原住民勢力強大，不能直接設領地
  const LAND = {
    波士頓: ['麻薩諸塞 新罕布夏 羅德島 康乃狄克 佛蒙特 緬因', '萬帕諾亞格、納拉甘西特'], 紐約: ['紐約 紐澤西', '易洛魁六族、萊納佩'], 費城: ['賓夕法尼亞 德拉瓦', '萊納佩'], 華盛頓: ['馬里蘭', '皮斯卡塔韋', 1], 里奇蒙: ['維吉尼亞 西維吉尼亞', '波瓦坦', 1], 查爾斯頓: ['北卡羅來納 南卡羅來納', '卡托巴', 1], 米利奇維爾: ['喬治亞', '馬斯科吉（克里克）', 1],
    新埃科塔: ['', '切羅基', 1], 聖奧古斯丁: ['佛羅里達', '塞米諾爾', 1], 莫比爾: ['阿拉巴馬', '馬斯科吉、喬克托', 1], 納什維爾: ['田納西', '契卡索、切羅基', 1], 路易斯維爾: ['肯塔基', '肖尼', 1], 奇利科西: ['俄亥俄', '肖尼、邁阿密'], 底特律: ['密西根', '奧吉布瓦、渥太華'], 提皮卡努: ['印第安納', '肖尼、邁阿密、波塔瓦托米'], 芝加哥: ['伊利諾 威斯康辛', '波塔瓦托米、何查克'],
    聖路易: ['密蘇里', '奧薩奇', 1], 納奇茲: ['密西西比', '喬克托、契卡索', 1], 紐奧良: ['路易斯安那', '查塔、霍馬', 1], 小岩城: ['阿肯色', '夸保、奧薩奇', 1], 聖保羅: ['明尼蘇達', '達科他、奧吉布瓦'], 得梅因: ['愛荷華', '索克、福克斯'], 萊文沃思堡: ['堪薩斯 內布拉斯加', '堪薩、波尼'], 曼丹村: ['北達科他', '曼丹、希達察'], 黑山: ['南達科他', '拉科塔', 0, 1], 拉勒米堡: ['懷俄明', '拉科塔、夏延、阿拉帕霍', 0, 1],
    塔勒闊: ['奧克拉荷馬', '奧薩奇；1830 年代起是被迫西遷各族的新居地', 0, 1], 聖安東尼奧: ['德克薩斯', '科阿韋爾特科、利潘阿帕契', 1], 聖塔菲: ['新墨西哥', '普韋布洛、納瓦霍'], 本特堡: ['科羅拉多', '夏延、阿拉帕霍', 0, 1], 科曼奇里亞: ['', '科曼奇、凱歐瓦', 0, 1], 鹽湖城: ['猶他 內華達', '猶特、休休尼'], 土桑: ['亞利桑那', '奧哈姆、阿帕契'], 洛杉磯: ['加利福尼亞', '通瓦、丘馬什'], 舊金山: ['', '歐隆尼'],
    阿斯托利亞: ['奧勒岡', '奇努克'], 皮吉特灣: ['華盛頓州', '杜瓦米許、普亞勒普'], 拉普韋: ['愛達荷', '內茲珀斯', 0, 1], 大瀑布: ['蒙大拿', '黑腳', 0, 1], 錫特卡: ['阿拉斯加', '特林吉特'], 檀香山: ['夏威夷', '夏威夷原住民'],
  };
  const statesOf = (id) => ((LAND[id] || [''])[0] || '').split(' ').filter(Boolean);
  // 各劇本開局已經是州的地方（其餘美國領地是準州）
  const EARLY = '波士頓 紐約 費城 華盛頓 里奇蒙 查爾斯頓 米利奇維爾 納什維爾 路易斯維爾 奇利科西'.split(' ');
  const ANTE = EARLY.concat('新埃科塔 聖奧古斯丁 莫比爾 底特律 提皮卡努 芝加哥 聖路易 納奇茲 紐奧良 小岩城 聖安東尼奧'.split(' '));
  const STATES0 = { 1803: EARLY, 1846: ANTE, 1866: ANTE.concat('得梅因 聖保羅 萊文沃思堡 鹽湖城 舊金山 洛杉磯 阿斯托利亞'.split(' ')) };
  // 開局時還沒成立的州（同一個領地先算一部分）
  const LATE = { 1803: { 波士頓: 1, 里奇蒙: 1 }, 1846: { 芝加哥: 1, 里奇蒙: 1 }, 1866: { 萊文沃思堡: 1, 鹽湖城: 1 } };
  const starsAt = (id, sc) => { const n = statesOf(id).length - ((LATE[sc] || {})[id] || 0); return Math.max(0, n); };
  // 國旗的星數：東部劇本固定（獨立戰爭 13、南北戰爭 34 起），其他劇本依現有的州
  function stars(s) {
    const sc = s ? s.scenario : (TK.SCENARIO || {}).id;
    if (sc === '1775') return 13;
    if (sc === '1861') return 34 + (s && s.flags.westva ? 1 : 0) + (s && s.flags.nevada ? 1 : 0);
    if (!STATES0[sc]) return 13;
    if (!s) return STATES0[sc].reduce((a, id) => a + starsAt(id, sc), 0);
    return Object.values(s.cities).reduce((a, c) => a + (c.state && (c.owner === 'usa' || c.state === 'old') ? c.stars || 0 : 0), 0) + (s.flags.extra_stars || 0);
  }
  function slaveCount(s) {
    let free = 0, slave = 0;
    for (const c of Object.values(s.cities)) if (c.state) { if ((LAND[c.id] || [])[2]) slave += c.stars || 0; else free += c.stars || 0; }
    return [free, slave];
  }

  // ---------- 開局 ----------
  function setup(s) {
    const old = new Set(STATES0[s.scenario] || []);
    for (const c of Object.values(s.cities)) {
      if (!LAND[c.id]) continue;
      if (old.has(c.id) && c.owner === 'usa') { c.state = 'old'; c.stars = starsAt(c.id, s.scenario); } else if (c.owner === 'usa') c.settle = F.settle0;
    }
    s.meter = {};
  }
  const territory = (s, c) => c.owner === 'usa' && LAND[c.id] && !c.state && statesOf(c.id).length > 0;
  const bordersState = (s, c) => E().neighbors(s, c.id).some((n) => s.cities[n].state && s.cities[n].owner === 'usa');
  // 可以前往設領地：已經取得主權（claim）、還沒有人管轄，而且不是原住民勢力強大的地方
  const claimable = (s, id) => { const c = s.cities[id]; return !c.owner && c.claim && !(LAND[id] || [])[3]; };
  // 事件用的效果：守約與毀約的紀錄、原住民勢力的聯合或自治、全線鋪軌、放棄管轄
  const honor = (s, e) => { for (const k of ['kept', 'broken']) if (e[k]) s.flags[k] = (s.flags[k] || 0) + e[k]; };
  const meterAdd = (s, e) => { s.meter[e.faction] = Math.max(0, Math.min(100, meter(s, e.faction) + e.amount)); };
  const railLine = (s, e) => { for (const id of e.cities) if (s.cities[id].owner === 'usa' && !s.cities[id].rail) layRail(s, s.cities[id]); };
  function release(s, e) { for (const id of e.cities) { const c = s.cities[id]; if (c.owner !== e.from) continue; const back = E().citiesOf(s, e.from).find((x) => x.id !== id); for (const g of E().officers(s, id)) if (back) g.city = back.id; Object.assign(c, { owner: null, locked: true, governor: null }); } }
  // 切羅基：自治夠高、民心夠穩，法院的判決才壓得過州政府與民兵
  function court(s) { const c = s.cities['新埃科塔']; if (meter(s, 'cherokee') >= F.courtMeter && c.owner === 'cherokee' && c.order >= F.courtOrder) s.flags.saved = true; }
  const FX = { claim, honor, meterAdd, railLine, release, court };
  function claim(s, e) { for (const id of e.cities) if (!s.cities[id].owner) s.cities[id].claim = true; }
  function found(s, id, troops, train) {
    const c = s.cities[id];
    Object.assign(c, { owner: 'usa', home: 'usa', locked: false, troops, mix: null, train: train || 50, settle: F.settle0, gold: 300, food: Math.max(3000, troops), order: 55, governor: null, claim: false });
    E().mixOf(c);
  }

  // ---------- 專屬指令 ----------
  const nation = (s, fid) => E().citiesOf(s, fid).reduce((a, c) => a + c.gold, 0);
  // 由全國各城依存金比例分攤
  function pay(s, fid, amount) {
    const list = E().citiesOf(s, fid), all = nation(s, fid);
    let left = amount;
    for (const c of list) { const x = Math.min(c.gold, Math.floor(amount * c.gold / all)); c.gold -= x; left -= x; }
    for (const c of list.sort((a, b) => b.gold - a.gold)) { const x = Math.min(c.gold, left); c.gold -= x; left -= x; }
  }
  const ok = (msg, more) => Object.assign({ ok: true, msg }, more), no = (msg) => ({ ok: false, msg });
  const railOk = (s) => !!E().rulesOf(s).rail;
  TH.commands = {
    // 拓荒：開墾準州、前往新的土地設領地、鋪鐵路（美國）
    settle: {
      icon: 'search', label: () => '拓荒', none: '這裡已經是一州，附近也沒有可以設領地的土地。',
      hint: (S, c) => (territory(S, c) ? `建州 ${Math.min(100, Math.round(c.settle || 0))}%` : railOk(S) && !c.rail ? '鐵路' : '設領地'),
      show: (S, c) => c.owner === 'usa' && !!E().rulesOf(S).frontier && S.player === 'usa',
      menu(S, c) {
        const out = [];
        if (territory(S, c)) out.push({ label: `開墾${c.name}`, hint: `建州進度 ${Math.round(c.settle || 0)}%　金${F.settleCost}`, stat: 'pol', title: `開墾${c.name}：選擇將領（政務越高越快）`, off: c.gold < F.settleCost, why: '金不足。', cmd: { act: 'settle' }, speech: (n) => `測量隊已經出發，建州進度上升了 ${n}%。`, info: () => `進度滿 100%、民心 ${F.stateOrder} 以上就能成為一州，國旗多一顆星。原居民：${LAND[c.id][1]}。` });
        for (const n of E().neighbors(S, c.id)) if (claimable(S, n)) out.push({ label: `前往${S.cities[n].name}設領地`, hint: `金${F.foundCost}・兵${F.foundTroops}`, stat: 'lead', title: `前往${S.cities[n].name}：選擇帶隊的將領`, off: c.gold < F.foundCost || c.troops < F.foundTroops + 1000 || c.food < F.foundTroops, why: `需要金 ${F.foundCost}、兵 ${F.foundTroops}（城裡至少留 1000）與同量的糧。`, cmd: { act: 'found', target: n }, speech: () => `我們在${S.cities[n].name}升起了旗幟。這裡不是空地，${LAND[n][1]}早就住在這裡。`, info: () => `原居民：${LAND[n][1]}。設領地後，他們的土地會逐步被條約與墾荒者取走。` });
        if (railOk(S) && !c.rail) out.push({ label: `鋪設${c.name}的鐵路`, hint: `金${F.railCost}`, stat: 'pol', title: `鋪鐵路：選擇負責人`, off: c.gold < F.railCost, why: `金不足（需 ${F.railCost}）。`, cmd: { act: 'rail' }, speech: () => `鋼軌鋪進了${c.name}。`, info: () => '有鐵路的領地建州較快、商業上升。從中西部一路接到舊金山，就完成橫貫大陸鐵路。' });
        return out;
      },
      exec(s, fid, c, g, cmd) {
        if (fid !== 'usa' || !E().rulesOf(s).frontier) return no('現在不能拓荒');
        if (cmd.act === 'settle') {
          if (!territory(s, c)) return no('這裡不是準州');
          if (c.gold < F.settleCost) return no('金不足');
          const n = Math.round(g.pol / F.settlePol) + E().rint(s, 0, 3);
          c.gold -= F.settleCost; c.settle = Math.min(100, (c.settle || 0) + n); c.commerce = Math.min(999, c.commerce + n); g.acted = true;
          return ok(`${g.name}主持${c.name}的開墾，建州進度 +${n}`);
        }
        if (cmd.act === 'found') {
          if (!E().neighbors(s, c.id).includes(cmd.target) || !claimable(s, cmd.target)) return no('那裡不能設領地');
          if (c.gold < F.foundCost || c.troops < F.foundTroops + 1000 || c.food < F.foundTroops) return no('金、兵或糧不足');
          c.gold -= F.foundCost; c.food -= F.foundTroops; E().takeUnits(c, E().scaleMix(E().mixOf(c), F.foundTroops));
          found(s, cmd.target, F.foundTroops, c.train); s.cities[cmd.target].food = F.foundTroops;
          g.city = cmd.target; g.acted = true;
          return ok(`${g.name}率隊前往${s.cities[cmd.target].name}，設立領地`);
        }
        if (cmd.act === 'rail') {
          if (!railOk(s) || c.rail) return no('不能鋪鐵路');
          if (c.gold < F.railCost) return no('金不足');
          c.gold -= F.railCost; layRail(s, c); g.acted = true;
          return ok(`${g.name}主持${c.name}的鐵路工程，鋼軌鋪通了`);
        }
        return no('未知的拓荒行動');
      },
    },
    // 議會：聯合各族、辦學立憲、爭取友邦（原住民勢力）
    council: {
      icon: 'recruit', label: (S) => COUNCIL[S.player][0], hint: (S) => `${COUNCIL[S.player][1]} ${Math.round(meter(S, S.player))}`, none: '',
      show: (S, c) => !!COUNCIL[S.player] && c.owner === S.player && !!E().rulesOf(S).homeland,
      menu: (S, c) => { const [name, what, , text] = COUNCIL[S.player]; return [{ label: name, hint: `金${T.meter.cost}`, stat: 'cha', title: `${name}：選擇主持的人（聲望越高越有效）`, off: false, why: '', cmd: {}, speech: (n) => `${text}（${what} +${n}）`, info: () => `${what}越高，戰力（最多 +${Math.round(T.meter.power * 100)}%）與收入（最多 +${Math.round(T.meter.income * 100)}%）越高。目前 ${Math.round(meter(S, S.player))}／100。` }]; },
      exec(s, fid, c, g) {
        if (!COUNCIL[fid] || !E().rulesOf(s).homeland) return no('不能舉行議會');
        if (c.gold < T.meter.cost) return no(`金不足（需 ${T.meter.cost}）`);
        const n = Math.round(g.cha / T.meter.perCha) + E().rint(s, 0, 2);
        c.gold -= T.meter.cost; s.meter[fid] = Math.min(100, meter(s, fid) + n); g.acted = true;
        return ok(`${g.name}在${c.name}主持${COUNCIL[fid][0]}，${COUNCIL[fid][1]} +${n}`);
      },
    },
    // 購地（由外交選單叫用）
    buy: {
      show: () => false,
      exec(s, fid, c, g, cmd) {
        const o = E().rulesOf(s).forSale, x = o && s.cities[cmd.target] && s.cities[cmd.target].owner && o(s, fid, s.cities[cmd.target].owner).find((y) => y.city === cmd.target);
        if (!x) return no('對方沒有要出售這塊土地');
        if (!x.can) return no(`國庫不足（需 ${x.price}）`);
        g.acted = true;
        const t = s.cities[cmd.target], from = s.factions[t.owner];
        if (E().rand(s) >= x.chance(g)) { TK.Diplomacy.addRel(s, s.factions[fid].side, from.id, -4); return ok(`${g.name}與${from.name}談判購買${t.name}，沒有談成`, { success: false }); }
        pay(s, fid, x.price); transfer(s, [t.id], from.id, fid);
        const cap = E().citiesOf(s, from.id)[0]; if (cap) cap.gold += x.price;
        E().addLog(s, `${from.name}以金 ${x.price} 把${t.name}賣給了${s.factions[fid].name}。住在當地的${LAND[t.id][1]}沒有人來問過意見。`, 'major', [fid, from.id]);
        return ok(`${g.name}與${from.name}簽約，買下了${t.name}（金 ${x.price}）`, { success: true });
      },
    },
  };
  // 不經戰鬥移轉領土（購地、條約割讓）
  function transfer(s, ids, from, to, why) {
    TK.Events.apply(s, { do: 'cede', from, faction: to, cities: ids, garrison: F.foundTroops, why: why || `${s.factions[from].name}離開了這片大陸。` });
    for (const id of ids) if (s.cities[id].owner === to) { const c = s.cities[id]; c.home = to; c.order = Math.max(50, c.order); if (to === 'usa' && LAND[id] && !c.state) c.settle = c.settle || F.settle0; }
  }
  function layRail(s, c) {
    c.rail = true; c.commerce = Math.min(999, c.commerce + F.railCommerce);
    if (s.flags.transcon) return;
    // 從芝加哥沿有鐵路的美國城市走到舊金山
    const seen = new Set(), q = ['芝加哥'];
    while (q.length) { const id = q.pop(), x = s.cities[id]; if (seen.has(id) || !x || !x.rail || x.owner !== 'usa') continue; seen.add(id); q.push(...E().neighbors(s, id).filter((n) => !E().isSea(s, id, n))); }
    if (!seen.has('舊金山')) return;
    s.flags.transcon = true;
    (s.news = s.news || []).push({ id: 'transcon', title: '橫貫大陸的鐵路', scene: 'railroad', lines: [['', `${s.year}年，東西兩邊的鋼軌接在一起。從東岸到太平洋，過去要走半年，現在只要一個星期。`], ['', '西段的路基多半是華工鑿開的。他們領較低的工資、做最危險的爆破，合影裡卻幾乎看不到他們。'], ['', '鐵路帶來移民、市場與州界，也切開了平原上的野牛群，以及靠野牛生活的各族。']] });
  }

  // ---------- 原住民各族 ----------
  const COUNCIL = {
    shawnee: ['聯合各族', '聯合', 'power', '土地屬於所有的族人，誰都不能單獨賣掉它'], cherokee: ['辦學立憲', '自治', 'income', '讓每個孩子都能讀自己的文字，讓法律寫在紙上'],
    lakota: ['各部大會', '團結', 'power', '各部的營火圍成一圈，今年一起過夏天'], cheyenne: ['各部大會', '團結', 'power', '四十四位議事者都到了，煙斗傳過一輪'], apache: ['各部大會', '團結', 'power', '山裡的路，只有我們知道'], comanche: ['各部大會', '團結', 'power', '各部的馬群都聚到同一條河邊'], nezperce: ['各部大會', '團結', 'power', '各村的長者都來了，讓每個人把話說完'],
  };
  const meter = (s, fid) => (s.meter || {})[fid] || 0;
  const homes = (s, fid) => Object.values(s.cities).filter((c) => c.home === fid);
  const monthsIn = (s) => { const sc = TK.scenarioById(s.scenario); return E().ymOf(s) - E().ym(sc.year, sc.month); };
  // 守住家園的評等：開局的家園還剩多少，加上守了多久
  function homeScore(s, fid, fallen) {
    const h = homes(s, fid), held = fallen ? [] : h.filter((c) => c.owner === fid), sc = TK.scenarioById(s.scenario), all = E().ym(...sc.limit) - E().ym(sc.year, sc.month);
    return Math.round((h.length ? held.length / h.length : 0) * F.homeLand + Math.min(1, monthsIn(s) / all) * F.homeTime + meter(s, fid) * F.homeMeter);
  }
  const rankOf = (n) => (n >= T.war.rankA ? '甲等' : n >= T.war.rankB ? '乙等' : n >= T.war.rankC ? '丙等' : '丁等');
  const NATIVE = (fid) => !!COUNCIL[fid];
  // 電腦操作的原住民各族只在家園一帶作戰：自己的家園，或緊鄰家園而還不是一州的地方
  const aiWants = (s, fid, t) => !NATIVE(fid) || t.home === fid || (t.state !== 'old' && E().neighbors(s, t.id).some((n) => s.cities[n].home === fid));

  // ---------- 每回合 ----------
  function admit(s, c) {
    const names = statesOf(c.id);
    c.state = 'new'; c.stars = names.length; c.settle = 100; c.commerce = Math.min(999, c.commerce + F.stateCommerce); c.pop = Math.round(c.pop * F.statePop); c.order = Math.min(100, c.order + 5);
    const n = stars(s), title = `${names.join('、')}加入聯邦`;
    E().addLog(s, `${title}，國旗上有了 ${n} 顆星。`, 'major', ['usa']);
    if (s.player === 'usa') (s.news = s.news || []).push({ id: 'statehood', title, scene: 'statehood', flag: 'usa', lines: [['', `${s.year}年，${names.join('、')}${names.length > 1 ? '先後' : ''}成為美利堅合眾國的一州。國旗上的星增加到 ${n} 顆。`], ['', `${(LAND[c.id] || [])[2] && s.year < 1863 ? '州憲法允許蓄奴，被奴役的人不在慶祝的行列裡。' : ''}原本住在這裡的${LAND[c.id][1]}，多半已經被條約與軍隊擠到更遠的地方。`]] });
  }
  function frontierTick(s) {
    const Eng = E(), step = Eng.stepOf(s) / 3;
    for (const f of Object.keys(s.meter || {})) s.meter[f] = Math.max(0, s.meter[f] - T.meter.decay * step); // 各族的團結要不斷維繫
    for (const c of Object.values(s.cities)) {
      if (territory(s, c)) {
        const war = Eng.neighbors(s, c.id).some((n) => Eng.enemies(s, 'usa', s.cities[n].owner));
        c.settle = Math.min(100, (c.settle || 0) + F.grow * step * (bordersState(s, c) ? F.growNear : 1) * (c.rail ? F.growRail : 1) * (war ? F.growWar : 1));
        c.pop = Math.round(c.pop * (1 + F.migrate * step));
        if (c.settle >= 100 && c.order >= F.stateOrder && !(c.id === '塔勒闊' || c.id === '檀香山' || c.id === '錫特卡')) admit(s, c);
      }
    }
    // 開局時還沒成立的州，依歷史年份補上（緬因、威斯康辛、內布拉斯加；猶他到 1896 年才加入）
    for (const [y, id, name] of [[1820, '波士頓', '緬因'], [1848, '芝加哥', '威斯康辛'], [1867, '萊文沃思堡', '內布拉斯加']]) {
      const c = s.cities[id];
      if (s.year >= y && c && c.state === 'old' && c.owner === 'usa' && LATE[s.scenario] && LATE[s.scenario][id] && !s.flags['late_' + id]) { s.flags['late_' + id] = true; c.stars += 1; Eng.addLog(s, `${name}加入聯邦，國旗上有了 ${stars(s)} 顆星。`, 'major', ['usa']); }
    }
    // 電腦美國：慢慢設領地與鋪鐵路（玩家自己當美國時由玩家決定）
    if (s.player !== 'usa' && Eng.rand(s) < F.aiFound) {
      const from = Eng.citiesOf(s, 'usa').filter((c) => c.troops > F.foundTroops * 2).flatMap((c) => Eng.neighbors(s, c.id).filter((n) => claimable(s, n)).map((n) => [c, n]));
      if (from.length) { const [c, n] = Eng.pick(s, from); Eng.takeUnits(c, Eng.scaleMix(Eng.mixOf(c), F.foundTroops)); found(s, n, F.foundTroops, c.train); Eng.addLog(s, `美國在${s.cities[n].name}設立領地。${LAND[n][1]}的土地上，多了一座堡壘。`, 'major', ['usa']); }
    }
  }
  // 戰意：打得越久、丟的城越多，國內越不想打；歸零就談和（數值在 tuning 的 will）
  function willTick(s) {
    const W = (T.will || {})[s.scenario];
    if (!W) return;
    s.will = s.will || {};
    for (const [fid, w] of Object.entries(W)) {
      const f = s.factions[fid];
      if (!E().active(f) || f.calm) continue;
      const now = E().citiesOf(s, fid).length, last = s.will[fid + '_n'] === undefined ? now : s.will[fid + '_n'];
      let v = s.will[fid] === undefined ? w.start : s.will[fid];
      v -= w.month; if (now < last) v -= (last - now) * w.lose; if (now > last) v += (now - last) * w.gain;
      s.will[fid] = Math.max(0, Math.min(100, Math.round(v * 10) / 10)); s.will[fid + '_n'] = now;
      if (s.will[fid] <= 0) E().leaveWar(s, fid, w.quit);
    }
  }
  function willAdd(s, e) { const w = ((T.will || {})[s.scenario] || {})[e.faction]; if (!w) return; s.will = s.will || {}; s.will[e.faction] = Math.max(0, Math.min(100, (s.will[e.faction] === undefined ? w.start : s.will[e.faction]) + e.amount)); }
  const willChip = (s) => Object.entries((T.will || {})[s.scenario] || {}).filter(([fid]) => E().active(s.factions[fid])).map(([fid, w]) => [`${w.label} ${Math.round((s.will || {})[fid] === undefined ? w.start : s.will[fid])}`, w.title]);

  // ---------- 購地 ----------
  const SALE = { 1803: { spain: ['聖奧古斯丁', '莫比爾', '聖安東尼奧'] }, 1866: { russia: ['錫特卡'] } };
  function forSale(s, fid, seller) {
    if (fid !== 'usa') return [];
    const all = nation(s, fid);
    return ((SALE[s.scenario] || {})[seller] || []).filter((id) => s.cities[id].owner === seller).map((id) => {
      const c = s.cities[id], price = Math.round((F.priceBase + c.commerce * F.priceCommerce + c.pop / 10000 * F.pricePop) / 50) * 50;
      return { city: id, price, can: all >= price * 1.2, chance: (g) => Math.max(0.03, Math.min(F.buyMax, F.buyBase + TK.Diplomacy.relOf(s, 'A', seller) / 100 * F.buyRel + (g.cha - 60) / 250)) };
    });
  }

  const cityTags = (s, c) => {
    const L = LAND[c.id], out = [];
    if (!L || !E().rulesOf(s).frontier) return out;
    const names = statesOf(c.id);
    if (c.state && names.length) out.push([`★ ${names.length > 2 ? names.slice(0, 2).join('、') + '等' : names.join('、')}`, `已經成為聯邦的州：${names.join('、')}`, true]);
    else if (c.owner === 'usa' && names.length) out.push([`準州 ${Math.round(c.settle || 0)}%`, `建州進度滿 100%、民心 ${F.stateOrder} 以上，就成為${names.join('、')}州`]);
    else if (c.claim) out.push(['可設領地', '美國已向歐洲國家取得這片土地的主權；從相鄰的城用「拓荒」前往設領地']);
    if (c.rail) out.push(['鐵路', '已通鐵路：建州較快']);
    out.push([`原居民：${L[1].split('；')[0]}`, `世代居住在這一帶的原住民：${L[1]}`]);
    return out;
  };
  const nativePower = (s, fid) => (NATIVE(fid) ? 1 + meter(s, fid) / 100 * T.meter.power : 1);
  const nativeIncome = (s, fid) => (NATIVE(fid) ? 1 + meter(s, fid) / 100 * T.meter.income : 1);
  const usScore = (s) => Math.round(F.usBase + (stars(s) - TK.USA.start(s)) * F.usStar + (E().citiesOf(s, 'usa').length - s.start.mine) * F.usCity - (s.flags.broken || 0) * F.usBroken + (s.flags.kept || 0) * F.usKept);
  const frontierScore = (s, fid) => (fid === 'usa' ? usScore(s) : NATIVE(fid) ? homeScore(s, fid) : undefined);
  const nativeEnding = (s, o) => {
    const f = s.factions[s.player];
    if (!NATIVE(s.player)) return null;
    const n = homes(s, s.player), held = n.filter((c) => c.owner === s.player).length, y = Math.floor(monthsIn(s) / 12);
    if (o.result === 'lose') return [`家園失守・${o.rank}`, `${f.name}守了 ${y} 年，最後失去了家園。${EPI[s.scenario]}`];
    return [`守住家園・${o.rank}`, `${s.year}年，${f.name}仍然守著 ${held}／${n.length} 處家園，評等 ${o.rank}（${o.score} 分）。真實的歷史沒有這麼寬厚：${EPI[s.scenario]}`];
  };
  const EPI = {
    1803: '1830 年的《印第安人遷徙法》之後，切羅基、馬斯科吉、喬克托、契卡索、塞米諾爾等族約十萬人被迫西遷，數以千計的人死在路上。他們的後代至今仍在，切羅基族有四十多萬名登記成員。',
    1866: '到 1890 年，平原上的野牛幾乎絕跡，各族被限制在保留地裡，孩子被送進禁止說母語的寄宿學校。但各族沒有消失，今天全美有五百七十多個受聯邦承認的部族。',
  };
  const fall = (s, f) => (NATIVE(f.id) && E().rulesOf(s).homeland ? { rank: rankOf(homeScore(s, f.id, true)), score: homeScore(s, f.id, true), months: monthsIn(s) } : null);
  const usEnding = (s, o) => {
    if (s.player !== 'usa' || o.result === 'lose') return null;
    const n = stars(s), [free, slave] = slaveCount(s);
    return s.scenario === '1803'
      ? [`${s.year}年的聯邦・${o.rank}`, `國旗上有 ${n} 顆星，評等 ${o.rank}（${o.score} 分）。其中自由州 ${free}、蓄奴州 ${slave}，這道裂縫將在二十多年後撕開整個國家。${EPI[1803]}`]
      : [`合眾為一・${o.rank}`, `${s.year}年，國旗上有 ${n} 顆星，評等 ${o.rank}（${o.score} 分）。${50 - n > 0 ? `還沒有成為州的領地，後來一個個加入：亞利桑那與新墨西哥在 1912 年，阿拉斯加與夏威夷在 1959 年，` : ''}國旗終於有了 50 顆星。${EPI[1866]}`];
  };
  const ending = (s, o) => nativeEnding(s, o) || usEnding(s, o);

  // ---------- 各劇本的規則 ----------
  const portsOf = (s, side) => { const p = Object.values(s.cities).filter((c) => c.port && c.home && s.factions[c.home] && s.factions[c.home].side === side); return p.length ? p.filter((c) => E().sideOf(s, c.owner) !== side).length / p.length : 0; };
  TH.scenarioRules = {
    1775: {
      noInvite: true,
      seaNavy: (s, fid) => (fid === 'britain' ? T.war.seaNavyBrit : fid === 'france' ? T.war.seaNavyFrance : T.war.seaNavy),
      income: (s, fid) => (fid === 'usa' ? (E().active(s.factions.france) ? T.war.frenchAid : 1) : 1),
      tick: willTick, setup() {}, willAdd, setLand(s, e) { transfer(s, e.cities, e.from, e.faction, e.why); }, ...FX,
      goal: (s, fid) => (fid === 'usa' ? '守住大陸會議的城市，把「英國戰意」耗到 0；1783 年底前沒有做到就停戰結算' : '攻下費城、波士頓、紐約，迫使大陸會議投降；拖得越久，國會越不想打'),
      status: willChip,
    },
    1803: {
      frontier: true, homeland: true, aiWants, noInvite: true, setup, forSale, cityTags, ending, fall, score: frontierScore,
      setLand(s, e) { transfer(s, e.cities, e.from, e.faction, e.why); }, ...FX,
      income: (s, fid) => nativeIncome(s, fid) * (fid === 'usa' && s.flags.embargo ? T.war.embargo : 1), power: nativePower, seaNavy: (s, fid) => (fid === 'britain' ? T.war.seaNavyBrit : T.war.seaNavy),
      tick: frontierTick,
      goal: (s, fid) => (fid === 'usa' ? '到 1839 年為止，讓更多準州成為州，並決定要不要遵守與原住民的條約' : NATIVE(fid) ? '守住家園，守得越久、越完整，評等越高' : '守住加拿大'),
      status(s) { const [f, v] = slaveCount(s); return [[`★ ${stars(s)} 州`, '聯邦目前的州數，也就是國旗上的星數'], [`自由 ${f}：蓄奴 ${v}`, '自由州與蓄奴州的數目。參議院每州兩席，雙方都緊盯著這個數字'], ...(NATIVE(s.player) ? [[`${COUNCIL[s.player][1]} ${Math.round(meter(s, s.player))}`, '用「' + COUNCIL[s.player][0] + '」提高，影響戰力與收入']] : [])]; },
    },
    1846: {
      frontier: true, noInvite: true, setup, forSale, cityTags, setLand(s, e) { transfer(s, e.cities, e.from, e.faction, e.why); }, ...FX,
      seaNavy: (s, fid) => (fid === 'usa' ? T.war.seaNavyUS : T.war.seaNavy), tick: (s) => { frontierTick(s); willTick(s); }, willAdd,
      goal: (s, fid) => (fid === 'usa' ? '佔領墨西哥城，迫使墨西哥議和；國內反戰的聲音會越來越大' : '守住墨西哥城，並拖到美國國內不想再打'),
      status: (s) => [[`★ ${stars(s)} 州`, '聯邦目前的州數，也就是國旗上的星數'], ...willChip(s)],
    },
    1861: {
      noInvite: true, setup() {}, willAdd,
      seaNavy: (s, fid) => (fid === 'usa' ? T.war.seaNavyUS : T.war.seaNavyFoe),
      income: (s, fid) => (fid === 'csa' ? Math.max(T.blockade.min, T.blockade.base - portsOf(s, 'B') * T.blockade.port - Math.max(0, s.year - 1861) * T.blockade.year) * (s.flags.emancipation ? T.blockade.emancipation : 1) : fid === 'usa' ? T.blockade.north : 1),
      tick(s) { willTick(s); if (s.flags.emancipation && E().active(s.factions.usa)) { const c = E().citiesOf(s, 'usa').sort((a, b) => b.troops - a.troops)[0]; if (c) E().addUnits(c, E().scaleMix({ inf: 1 }, T.blockade.volunteers), 45); } },
      goal: (s, fid) => (fid === 'usa' ? '保全聯邦：攻下里奇蒙、亞特蘭大與查爾斯頓，迫使邦聯投降；「北方戰意」歸零就只能議和' : '守住里奇蒙、亞特蘭大與查爾斯頓，撐到北方不想再打'),
      status(s) { const b = this.income(s, 'csa'); return [...willChip(s), [`海上封鎖 ×${b.toFixed(2)}`, '北方海軍封鎖南方港口，邦聯收入逐年下降；失去的港口越多，下降越快'], ...(s.flags.emancipation ? [['解放宣言', '叛亂州的被奴役者獲得自由；黑人志願兵每月加入北軍，邦聯收入下降']] : [])]; },
    },
    1866: {
      frontier: true, homeland: true, aiWants, rail: true, noInvite: true, setup(s) { setup(s); for (const id of F.rail0) s.cities[id].rail = true; }, forSale, cityTags, ending, fall, score: frontierScore,
      setLand(s, e) { transfer(s, e.cities, e.from, e.faction, e.why); }, ...FX,
      income: (s, fid) => nativeIncome(s, fid) * (NATIVE(fid) ? Math.max(F.bisonMin, 1 - Math.max(0, s.year - 1871) * F.bison) : 1), power: nativePower,
      tick: frontierTick,
      goal: (s, fid) => (fid === 'usa' ? '到 1890 年為止，鋪通橫貫大陸鐵路、讓準州成為州，並決定要不要遵守條約' : '守住家園，守得越久、越完整，評等越高'),
      status(s) {
        const b = Math.round(Math.max(F.bisonMin, 1 - Math.max(0, s.year - 1871) * F.bison) * 100);
        return [[`★ ${stars(s)} 州`, '聯邦目前的州數，也就是國旗上的星數'], [s.flags.transcon ? '橫貫鐵路 通車' : `鐵路 ${E().citiesOf(s, 'usa').filter((c) => c.rail).length} 城`, '從芝加哥一路鋪到舊金山，就完成橫貫大陸鐵路'], [`野牛 ${b}%`, '職業獵人大量獵殺野牛取皮，平原各族的食物、衣服與帳篷都靠野牛；野牛越少，各族收入越低'],
          ...(NATIVE(s.player) ? [[`${COUNCIL[s.player][1]} ${Math.round(meter(s, s.player))}`, '用「' + COUNCIL[s.player][0] + '」提高，影響戰力與收入']] : [])];
      },
    },
  };
  TK.USA = { LAND, statesOf, stars, slaveCount, claimable, territory, transfer, admit, homeScore, layRail, start: (s) => (STATES0[s.scenario] || []).reduce((a, id) => a + (s.cities[id].home === 'usa' ? starsAt(id, s.scenario) : 0), 0) };
})(globalThis.TK = globalThis.TK || {});
