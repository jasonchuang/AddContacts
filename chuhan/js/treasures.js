/* 寶物：楚漢名人的兵器、名馬、兵書與印信。名稱與典故取自史書與傳說（公有領域）；加成數值只寫在 tuning.js 的 treasures。
 * 狀態：武將身上的 g.items（寶物名稱陣列）；無主寶物放在 s.lostItems[城]，可以用「搜索」找到。
 * 不碰 DOM，引擎、電腦代打、單元測試都會載入。 */
(function (TK) {
  'use strict';
  // holders：開局時依序找第一位在劇本中、尚未去世的人物；city：沒有人持有時寶物下落的城
  const LIST = [
    {"name": "烏騅馬", "kind": "horse", "holders": ["項羽"], "desc": "項羽的坐騎。垓下被圍時項羽悲歌：「時不利兮騅不逝」。"},
    {"name": "赤霄劍", "kind": "weapon", "holders": ["劉邦"], "desc": "相傳劉邦在芒碭山斬白蛇起義所用的劍。"},
    {"name": "太公兵法", "kind": "book", "holders": ["張良"], "desc": "張良在下邳圯橋為老人拾鞋，老人贈給他這部兵書。"},
    {"name": "韓信兵法", "kind": "book", "holders": ["韓信"], "desc": "《漢書・藝文志》記載韓信有兵法三篇，背水一戰、暗度陳倉都出自他手。"},
    {"name": "傳國玉璽", "kind": "seal", "holders": ["胡亥", "子嬰", "劉邦"], "city": "咸陽", "desc": "秦始皇以和氏璧刻成，「受命於天，既壽永昌」。子嬰出降時獻給劉邦。"},
  ];
  const KIND = {"weapon": "兵器", "horse": "名馬", "book": "兵書", "seal": "印璽"};
  const BY = {};
  for (const t of LIST) BY[t.name] = t;

  const E = () => TK.Engine;
  const T = () => TK.TUNING;
  function bonusOf(name) { return (T().treasures || {})[name] || {}; }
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

  // 開局分配：依序找第一位在劇本中、尚未去世的持有人；沒有就放在指定的城（可以搜索到）
  function place(s) {
    s.lostItems = {};
    for (const g of Object.values(s.generals)) g.items = [];
    for (const t of LIST) {
      const who = t.holders.map((n) => s.generals[n]).find((g) => g && g.status !== 'dead');
      if (who) give(s, t.name, who);
      else if (t.city) drop(s, t.name, t.city);
    }
    s.itemsSet = true;
  }
  function ensure(s) { if (!s.itemsSet) place(s); }

  // 效果：duel 單挑武力加值、escape 城破必定突圍、atk 出征戰力倍率、def 守城戰力倍率
  function effOf(g) {
    const out = {};
    for (const n of (g && g.items) || []) {
      for (const [k, v] of Object.entries(bonusOf(n))) {
        if (k === 'atk' || k === 'def') out[k] = (out[k] || 1) * v;
        else if (k === 'escape') out[k] = 1;
        else out[k] = (out[k] || 0) + v;
      }
    }
    return out;
  }
  function duelBonus(g) { return effOf(g).duel || 0; }
  // 一支部隊（最多三將）取寶物倍率最高的一位
  function sideMult(gens, key) { return Math.max(1, ...(gens || []).map((g) => effOf(g)[key] || 1)); }
  function horseOf(g) { return ((g && g.items) || []).find((n) => BY[n].kind === 'horse' && bonusOf(n).escape) || null; }
  function canEscape(g) { return !!effOf(g).escape; }
  function desc(name) {
    const k = bonusOf(name), p = [];
    if (k.duel) p.push(`單挑武力 +${k.duel}`);
    if (k.atk) p.push(`出征戰力 +${Math.round((k.atk - 1) * 100)}%`);
    if (k.def) p.push(`守城戰力 +${Math.round((k.def - 1) * 100)}%`);
    if (k.escape) p.push('城破時必定突圍');
    return p.join('、');
  }

  // 武將被俘：寶物歸俘虜他的勢力君主；君主不在就留在城中
  function seize(s, g, fid, city, lines) {
    if (!g.items || !g.items.length) return;
    const f = s.factions[fid], lord = f && f.alive ? s.generals[f.ruler] : null;
    for (const n of g.items.slice()) {
      if (lord && lord.status === 'active') { give(s, n, lord); if (lines) lines.push(`${lord.name}得到了${g.name}的${n}`); }
      else drop(s, n, city);
    }
  }
  // 去世的持有人：寶物傳給原勢力的君主（君主自己去世則傳給繼任者），沒有就留在城中
  function tidy(s) {
    for (const g of Object.values(s.generals)) {
      if (!g.items || !g.items.length || g.status !== 'dead') continue;
      const f = s.factions[g.faction] || s.factions[g.formerFaction];
      const heir = f && f.alive ? s.generals[f.ruler] : null;
      const city = (heir && heir.city) || (Object.values(s.cities).find((c) => c.owner === g.faction) || {}).id || Object.keys(s.cities)[0];
      for (const n of g.items.slice()) {
        if (heir && heir.status === 'active' && heir !== g) give(s, n, heir); else drop(s, n, city);
      }
    }
  }
  // 搜索：城中有無主寶物時，有機會找到
  function search(s, g, city) {
    const list = (s.lostItems || {})[city.id];
    if (!list || !list.length) return null;
    const X = T().treasure;
    if (E().rand(s) >= X.searchBase + g.int / X.searchIntDiv) return null;
    const name = list[0];
    give(s, name, g);
    return name;
  }
  // 依道路找最近的某勢力城（名馬突圍用）
  function refuge(s, from, fid) {
    const seen = new Set([from]);
    let q = [from];
    while (q.length) {
      const next = [];
      for (const id of q) for (const n of E().neighbors(s, id)) {
        if (seen.has(n)) continue;
        seen.add(n);
        if (s.cities[n].owner === fid) return n;
        next.push(n);
      }
      q = next;
    }
    return null;
  }

  TK.Treasures = { LIST, BY, KIND, bonusOf, holderOf, placeOf, give, drop, place, ensure, effOf, duelBonus, sideMult, horseOf, canEscape, desc, seize, tidy, search, refuge };
})(globalThis.TK = globalThis.TK || {});
