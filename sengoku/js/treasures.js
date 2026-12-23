/* 寶物：戰國武將的名刀、名槍、甲冑、茶器與駿馬。名稱與典故取自史書與傳說（公有領域）；加成數值只寫在 tuning.js 的 treasures。
 * 狀態：武將身上的 g.items（寶物名稱陣列）；無主寶物放在 s.lostItems[城]，可以用「搜索」找到。
 * 不碰 DOM，引擎、電腦代打、單元測試都會載入。 */
(function (TK) {
  'use strict';
  // holders：開局時依序找第一位在劇本中、尚未去世的人物；city：沒有人持有時寶物下落的城
  const LIST = [
    { name: '宗三左文字', kind: 'weapon', holders: ['今川義元', '織田信長'], desc: '又名「義元左文字」。三好、武田、今川輾轉相傳的名刀；桶狹間之後，信長在刀莖上刻下了義元的名字。' },
    { name: '壓切長谷部', kind: 'weapon', holders: ['織田信長', '黑田官兵衛'], desc: '傳說信長追斬犯錯的茶坊主，對方躲進櫥櫃底下，刀一壓就連櫃帶人切斷。' },
    { name: '蜻蛉切', kind: 'weapon', holders: ['本多忠勝'], desc: '本多忠勝的長槍。停在槍尖上的蜻蜓，當場斷成兩截。' },
    { name: '大般若長光', kind: 'weapon', holders: ['足利義輝', '織田信長', '德川家康'], desc: '值六百貫，正好是《大般若經》六百卷之數，因此得名。足利將軍家的收藏。' },
    { name: '雷切', kind: 'weapon', holders: ['立花道雪', '立花宗茂'], desc: '傳說道雪在樹下乘涼時落雷，他拔刀斬中雷神，從此改名「雷切」。' },
    { name: '日本號', kind: 'weapon', holders: ['福島正則'], city: '京都', desc: '天下三名槍之一，槍身的凹槽裡刻著龍。原是宮中之物。' },
    { name: '大三日月前立', kind: 'armor', holders: ['山中鹿介'], desc: '鹿角配上弦月的頭盔。鹿介對著三日月許願：「賜我七難八苦。」' },
    { name: '飯綱明神前立兜', kind: 'armor', holders: ['上杉謙信', '上杉景勝'], desc: '以飯綱權現為前立的頭盔。謙信自認是毘沙門天的化身。' },
    { name: '風林火山旗', kind: 'book', holders: ['武田信玄', '武田勝賴'], desc: '「疾如風，徐如林，侵掠如火，不動如山」——取自《孫子》的軍旗。' },
    { name: '孫子抄本', kind: 'book', holders: ['直江兼續'], city: '太田', desc: '關東的足利學校收藏許多漢籍，學生畢業後多半當了大名的軍師。' },
    { name: '九十九茄子', kind: 'tea', holders: ['松永久秀', '織田信長', '豐臣秀賴'], desc: '形如茄子的茶入，值一千貫。後來久秀把它獻給信長，換回大和一國。' },
    { name: '平蜘蛛釜', kind: 'tea', holders: ['松永久秀'], desc: '像蜘蛛趴在地上的茶釜。信長要了好幾次，久秀到死也不肯給。' },
    { name: '放生月毛', kind: 'horse', holders: ['上杉謙信'], desc: '謙信的愛馬。傳說川中島時，他就是騎著這匹馬單騎衝進武田本陣。' },
    { name: '百段', kind: 'horse', holders: [], city: '稻葉山', desc: '能一口氣衝上百級石階的駿馬。' },
    { name: '十文字槍', kind: 'weapon', holders: ['真田信繁'], desc: '槍頭像「十」字的朱柄長槍。大坂夏之陣，它三次衝進德川本陣。' },
    { name: '片鐮槍', kind: 'weapon', holders: ['加藤清正'], desc: '一邊長一邊短的鐮槍。傳說短的那一邊，是被老虎咬斷的。' },
    { name: '歌仙兼定', kind: 'weapon', holders: ['細川忠興'], desc: '主人取三十六歌仙之名，風雅得很——斬人的數目正好也是三十六。' },
    { name: '燭台切光忠', kind: 'weapon', holders: ['伊達政宗'], desc: '一刀斬斷了躲在燭台後面的人，連銅燭台也一起斷了。' },
    { name: '一期一振', kind: 'weapon', holders: ['豐臣秀賴'], desc: '名匠吉光一生只打造過這一把太刀，太閤的珍藏。' },
    { name: '愛字前立兜', kind: 'armor', holders: ['直江兼續'], desc: '額前立著一個大大的「愛」字，取自愛染明王（一說愛宕權現）。' },
    { name: '大水牛脇立兜', kind: 'armor', holders: ['黑田長政'], desc: '兩支巨大的水牛角。戰場上遠遠就知道是誰來了。' },
    { name: '千成瓢簞', kind: 'book', holders: ['羽柴秀吉'], desc: '每打一次勝仗就加一顆葫蘆的馬印。看到金葫蘆，全軍都有了精神。' },
    { name: '松風', kind: 'horse', holders: ['前田慶次'], desc: '只肯讓慶次一個人騎的烈馬。' },
  ];
  const KIND = { weapon: '刀槍', armor: '甲冑', book: '兵書與軍旗', tea: '茶器', horse: '名馬' };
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
