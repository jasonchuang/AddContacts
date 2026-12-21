/* 寶物：名將的兵器、名馬、兵書與印璽。
 * 名稱與典故取自史書與演義（公有領域）；加成數值只寫在 tuning.js 的 treasures（效果鍵與特技相同）。
 * 狀態：武將身上的 g.items（寶物名稱陣列）；無主寶物放在 s.lostItems[城] 中，可以用「搜索」找到。
 * 不碰 DOM，引擎、電腦代打、單元測試都會載入。 */
(function (TK) {
  'use strict';
  const T = () => TK.TUNING;

  // kind：weapon 兵器、horse 名馬、book 兵書、seal 印璽
  // holders：開局時依序找第一位在劇本中、尚未去世的人物；「名<年」表示劇本年份早於該年才算
  // scen：指定某劇本的持有人（劇本 id → 人名；寫 null 表示開局無主）
  // city：沒有人持有時，寶物下落在這座城（可以搜索到）；沒寫就不在地圖上
  const LIST = [
    { name: '方天畫戟', kind: 'weapon', holders: ['呂布'], desc: '戟頭兩側掛著月牙小枝。轅門外呂布一箭射中的，正是這種畫戟的小枝。' },
    { name: '青龍偃月刀', kind: 'weapon', holders: ['關羽'], desc: '刀身彎如偃月，重八十二斤，又稱冷豔鋸。' },
    { name: '丈八蛇矛', kind: 'weapon', holders: ['張飛'], desc: '矛頭彎曲如蛇，長一丈八尺。長坂橋頭一聲大喝，曹軍不敢上前。' },
    { name: '雌雄一對劍', kind: 'weapon', holders: ['劉備'], desc: '一長一短的雙股劍，劉備起兵時打造。' },
    { name: '古錠刀', kind: 'weapon', holders: ['孫堅', '孫策', '孫權'], desc: '孫家父子相傳的寶刀，孫堅討伐董卓時所用。' },
    { name: '倚天劍', kind: 'weapon', holders: ['曹操', '曹丕'], desc: '曹操的兩口寶劍之一，自己佩帶。' },
    { name: '青釭劍', kind: 'weapon', holders: ['曹操<208', '趙雲'], desc: '曹操的另一口寶劍，削鐵如泥。長坂坡一役落入趙雲手中。' },
    { name: '雙鐵戟', kind: 'weapon', holders: ['典韋'], desc: '一對重八十斤的大鐵戟，典韋用來護衛曹操。' },
    { name: '鳳嘴刀', kind: 'weapon', holders: ['黃忠'], desc: '老將黃忠的大刀；定軍山下，一刀斬了夏侯淵。' },
    { name: '赤兔馬', kind: 'horse', holders: ['呂布', '關羽'], scen: { 184: '董卓' }, desc: '渾身火紅，日行千里。「人中呂布，馬中赤兔」。' },
    { name: '的盧', kind: 'horse', holders: ['劉備'], desc: '額上有白斑，相馬的人說會妨主；劉備卻靠牠一躍跳過檀溪。' },
    { name: '絕影', kind: 'horse', holders: ['曹操'], desc: '曹操的坐騎，宛城之戰身中三箭仍載主脫險。' },
    { name: '白馬', kind: 'horse', holders: ['公孫瓚'], desc: '公孫瓚的白馬義從清一色騎白馬，塞外胡人望見就逃。' },
    { name: '孫子兵法', kind: 'book', holders: [], city: '建業', desc: '十三篇兵法，「知己知彼，百戰不殆」。' },
    { name: '孟德新書', kind: 'book', holders: ['曹操'], desc: '曹操仿照孫子兵法寫的兵書，張松看一遍就能背誦。' },
    { name: '太平要術', kind: 'book', holders: ['張角'], city: '鄴', desc: '張角得自南華老仙的天書，能呼風喚雨。' },
    { name: '兵法二十四篇', kind: 'book', holders: ['諸葛亮', '姜維'], desc: '諸葛亮一生用兵心得，臨終傳給姜維。' },
    { name: '傳國玉璽', kind: 'seal', holders: [], scen: { 194: '袁術' }, city: '洛陽',
      desc: '「受命於天，既壽永昌」。十常侍之亂時失落在洛陽宮中的井裡，孫堅入洛陽時撈起。' },
  ];
  const BY = {};
  for (const t of LIST) BY[t.name] = t;
  const KIND = { weapon: '兵器', horse: '名馬', book: '兵書', seal: '印璽' };

  const E = () => TK.Engine;
  function holderOf(s, name) {
    for (const g of Object.values(s.generals)) if (g.items && g.items.includes(name)) return g;
    return null;
  }
  function placeOf(s, name) {
    for (const [city, list] of Object.entries(s.lostItems || {})) if (list.includes(name)) return city;
    return null;
  }
  function detach(s, name) {
    const g = holderOf(s, name);
    if (g) g.items = g.items.filter((n) => n !== name);
    for (const list of Object.values(s.lostItems || {})) { const i = list.indexOf(name); if (i >= 0) list.splice(i, 1); }
  }
  function give(s, name, g) {
    if (!BY[name] || !g) return false;
    detach(s, name);
    g.items = (g.items || []).concat(name);
    return true;
  }
  function drop(s, name, city) {
    detach(s, name);
    if (!city || !s.cities[city]) return;
    s.lostItems = s.lostItems || {};
    (s.lostItems[city] = s.lostItems[city] || []).push(name);
  }

  // 開局分配
  function place(s, scenarioId, year) {
    s.lostItems = {};
    for (const g of Object.values(s.generals)) g.items = [];
    const alive = (g) => g && g.status !== 'dead';
    for (const t of LIST) {
      let who = null;
      if (t.scen && Object.prototype.hasOwnProperty.call(t.scen, scenarioId)) who = t.scen[scenarioId] ? s.generals[t.scen[scenarioId]] : null;
      else {
        for (const h of t.holders) {
          const [n, until] = h.split('<');
          if (until && year >= +until) continue;
          if (alive(s.generals[n])) { who = s.generals[n]; break; }
        }
      }
      if (alive(who)) give(s, t.name, who);
      else if (t.city) drop(s, t.name, t.city);
    }
  }

  // 寶物加成（tuning.js 的 treasures）與特技合併：倍率相乘、機率與加值相加、突圍任一即可
  const MULT = ['atk', 'def', 'gov'];
  function merge(base, extras) {
    const out = Object.assign({}, base || {});
    for (const k of extras) {
      for (const [key, v] of Object.entries(k)) {
        if (MULT.includes(key)) out[key] = (out[key] || 1) * v;
        else if (key === 'benevolence') out[key] = Math.min(out[key] || 1, v);
        else if (key === 'escape') out[key] = 1;
        else out[key] = (out[key] || 0) + v;
      }
    }
    return out;
  }
  function bonusOf(name) { return (T().treasures || {})[name] || {}; }
  function perks(g, base) {
    if (!g || !g.items || !g.items.length) return base;
    return merge(base, g.items.map(bonusOf));
  }

  // 效果說明（由數值產生）
  function desc(name) { return E().skillDescOf ? E().skillDescOf(bonusOf(name)) : ''; }

  // 武將被俘：寶物歸俘虜他的勢力君主；君主不在就留在城中
  function seize(s, g, fid, city, lines) {
    if (!g.items || !g.items.length) return;
    const f = s.factions[fid], lord = f && f.alive ? s.generals[f.ruler] : null;
    for (const n of g.items.slice()) {
      if (lord && lord.status === 'active') {
        give(s, n, lord);
        if (lines) lines.push(`${lord.name}得到了${g.name}的${n}`);
      } else drop(s, n, city);
    }
  }
  // 武將去世：有繼承人就傳給繼承人，否則留在去世的城中（之後可以搜索到）
  function bequeath(s, g, heir, city) {
    if (!g || !g.items || !g.items.length) return;
    for (const n of g.items.slice()) {
      if (heir && heir.status === 'active') give(s, n, heir);
      else drop(s, n, city);
    }
  }
  // 保險：去世或在野卻還帶著寶物的（其他規則漏掉的），寶物留在原勢力的城或隨機一城
  function tidy(s) {
    for (const g of Object.values(s.generals)) {
      if (!g.items || !g.items.length || g.status !== 'dead') continue;
      const city = g.city || (Object.values(s.cities).find((c) => c.owner === g.faction) || {}).id || Object.keys(s.cities)[0];
      bequeath(s, g, null, city);
    }
  }

  // 搜索：城中有無主寶物時，有機會找到（歸搜索的武將）
  function search(s, g, city) {
    const list = (s.lostItems || {})[city.id];
    if (!list || !list.length) return null;
    const X = T().treasure;
    if (E().rand(s) >= X.searchBase + g.int / X.searchIntDiv) return null;
    const name = list[0];
    give(s, name, g);
    return name;
  }

  // 寶物傳聞：每月有機會傳出一件無主寶物在哪座城（每件只傳一次），讓玩家知道該去哪裡搜索
  function rumor(s) {
    const X = T().treasure;
    const known = s.rumored || (s.rumored = []);
    const cand = [];
    for (const [city, list] of Object.entries(s.lostItems || {})) for (const n of list) if (!known.includes(n)) cand.push([n, city]);
    if (!cand.length || E().rand(s) >= X.rumorChance) return null;
    const [name, city] = E().pick(s, cand);
    known.push(name);
    const owner = s.cities[city].owner;
    const tip = { weapon: '有人在市集見到一把不凡的兵器', horse: '附近的牧人說見過一匹神駿的野馬', book: '有位老儒收藏著一卷古書', seal: '有人夜裡看見井中透出五色光' }[BY[name].kind];
    const msg = `傳聞：${city}${tip}，似乎是「${name}」。${owner === s.player ? '派智略高的武將搜索看看。' : ''}`;
    E().addLog(s, msg, 'info', s.player ? [s.player] : []);
    return { name, city, msg };
  }
  // 名馬突圍：城破時沒有鄰近的我方城可逃，騎名馬的武將仍能衝出重圍，逃到最近的我方城
  function horseOf(g) {
    return (g.items || []).find((n) => BY[n] && BY[n].kind === 'horse' && bonusOf(n).escape) || null;
  }

  // 舊存檔：依劇本補上寶物（只補一次）
  function ensure(s) {
    if (s.itemsSet) return;
    const sc = TK.scenarioById ? TK.scenarioById(s.scenario || '190') : null;
    place(s, (sc && sc.id) || '190', (sc && sc.year) || s.year);
    s.itemsSet = true;
  }

  TK.Treasures = { LIST, BY, KIND, place, perks, merge, bonusOf, desc, give, drop, holderOf, placeOf, seize, bequeath, tidy, search, ensure, rumor, horseOf };
})(globalThis.TK = globalThis.TK || {});
