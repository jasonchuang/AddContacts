// 走動戰場（#76）：把三國的 sangoku/js/field.js、fieldview.js 與 tuning.js 的 field 數值，接到其他各款的打包網頁。
// 由 strategy.cjs 的 preview 呼叫（七款分支遊戲的 games/preview.cjs、西洋各款的 europe/build.js 都會經過），可重複執行。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '../sangoku/js', f), 'utf8');
const FORT = { wall: '工事', gate: '要塞大門', hq: '指揮所', city: '城區', staff: '副官', fire: '火攻', burn: '放火燒林' };
const MODERN = { wall: '防線', gate: '碉堡', rubble: '突破口', hq: '司令部', city: '市區', staff: '參謀', fire: '集中砲火', burn: '呼叫砲兵轟擊樹林', flood: '炸堤', drown: '炸開堤防' };
// 各款的外觀、用語與兵種角色（沒寫的用三國的）
const GAMES = {
  chuhan: {}, zhanguo: {}, mingmo: {},
  mongol: { roles: { cav: 'rider', guard: 'horse' } },
  sengoku: { terms: { gate: '大手門', hq: '本丸' } },
  taiwan: { roles: { tank: 'bow' } }, // tank 欄位是鳥銃兵
  minguo: { style: 'fort', terms: { ...FORT, staff: '部下' } },
  napoleon: { style: 'fort', house: 'west', terms: FORT }, usa: { roles: { guard: 'bow' }, style: 'fort', house: 'west', terms: FORT }, russia: { style: 'fort', house: 'west', terms: FORT },
  kangzhan: { style: 'modern', terms: MODERN },
  ww1: { style: 'modern', house: 'west', terms: MODERN }, ww2: { style: 'modern', house: 'west', terms: MODERN },
};

// 數值只寫在三國的 tuning.js；計略成功率用到 tactics 的幾項，一併帶過去
function tuning() {
  const g = { TK: {} };
  new Function('globalThis', read('tuning.js').replace(/globalThis\.TK = globalThis\.TK \|\| \{\}/g, 'globalThis.TK'))(g);
  const { field, tactics: t } = g.TK.TUNING;
  return { field, hit: { hitBase: t.hitBase, hitInt: t.hitInt, hitSkill: t.hitSkill, hitMin: t.hitMin, hitMax: t.hitMax } };
}
const logic = (game) => {
  const t = tuning();
  return `(function (TK) { TK.FIELD = ${JSON.stringify(GAMES[game])}; TK.TUNING.field = ${JSON.stringify(t.field)}; TK.TUNING.fieldHit = ${JSON.stringify(t.hit)}; })(globalThis.TK = globalThis.TK || {});\n${read('field.js')}`;
};

// 介面：打法選單、出征改走走動戰場、單挑演出
function ui(src, game) {
  const begin = '  /* 走動戰場 開始 */', end = '  /* 走動戰場 結束 */\n';
  const swap = (a, b) => { if (src.split(a).length !== 2) throw Error(`${game} 走動戰場找不到（或不只一處）：${a}`); src = src.replace(a, () => b); };
  if (!src.includes('TK.UI = { playField,')) swap('TK.UI = { ', 'TK.UI = { playField, '); // 給測試用的入口
  if (src.includes(begin)) {
    // 已接過：只更新中間那段
    return src.slice(0, src.indexOf(begin)) + block(game, /const KEY = /.test(src)) + src.slice(src.indexOf(end) + end.length);
  }
  swap('interactive: manualBattle', "interactive: battleMode !== 'auto'");
  src = src.replace(/      \{ label: `戰鬥指揮：\$\{manualBattle[^\n]+\n/, () => "      { label: `戰鬥指揮：${BATTLE_MODES.find((m) => m[0] === battleMode)[1]}`, hint: '出征時怎麼打', act: battleModeMenu },\n");
  swap('playBattle(view, ctx).catch', "(battleMode === 'field' && !ctx.city.sea ? playField(ctx) : playBattle(view, ctx)).catch");
  const line = /  let manualBattle = [^\n]+\n/;
  if (!line.test(src) || /戰鬥指揮：\$\{manualBattle/.test(src)) throw Error(game + ' 走動戰場找不到戰鬥指揮設定');
  return src.replace(line, () => block(game, /const KEY = /.test(src)));
}
function block(game) {
  return `  /* 走動戰場 開始 */
  // 由 games/field.cjs 產生。出征時怎麼打：field 走動戰場、orders 逐段下令、auto 自動（以前關掉手動的人維持自動）
  const BATTLE_MODES = [['field', '走動戰場', '自己移動部隊進攻'], ['orders', '逐段下令', '每四回合下一次指令'], ['auto', '自動', '直接看結果']];
  let battleMode = store('${game}.battleMode') || (store('${game}.manualBattle') === '0' ? 'auto' : 'field');
  function battleModeMenu() {
    menuWin('戰鬥指揮', BATTLE_MODES.map(([k, label, hint]) => ({ label: (k === battleMode ? '● ' : '') + label, hint, act: () => { battleMode = k; store('${game}.battleMode', k); popWin(); popWin(); systemMenu(); } })));
  }
  function fieldTerrain(c) {
    const has = (l) => !!l && (l.includes(c.id) || l.includes(c.name));
    const m = TK.mapOf ? (TK.mapOf(S).terrain || {}) : { river: typeof BATTLE_RIVER === 'undefined' ? null : BATTLE_RIVER, mountain: typeof BATTLE_MOUNTAIN === 'undefined' ? null : BATTLE_MOUNTAIN };
    return has(m.river) ? 'river' : has(m.mountain) ? 'mountain' : TK.CITY_TRAITS && TK.CITY_TRAITS[c.name] ? { river: 'river', mountain: 'mountain' }[TK.CITY_TRAITS[c.name][2]] || 'plain' : 'plain';
  }
  function playField(ctx) {
    closeAll();
    if (TK.Music) TK.Music.play('battle');
    const col = (f) => (f ? color(f) : '#8a7a5c'), a = col(ctx.atk.faction), d = col(ctx.defOwner);
    return TK.FieldView.open({
      s: S, ctx, mine: 'a', colors: { a, d: d === a ? '#8a7a5c' : d }, names: { a: ctx.aName, d: ctx.dName }, terrain: fieldTerrain(ctx.city),
      icon: (k, c, flip) => svgNode(TK.Icons.unit(k, c, { flip, cls: 'u u-' + k + ' march' })),
      sound: { drum: () => SND.drum(), clash: () => SND.clash(), volley: () => SND.volley(), tick: () => SND.ok() },
      setKey: (fn) => { battleKey = fn; },
      duel: typeof playDuel === 'function' ? fieldDuel : null,
      onEnd: () => {
        const r = E.battleEnd(S, ctx), win = r.result === 'win';
        if (win) SND.win(); else SND.lose();
        say(null, r.summary);
        return { text: win ? '勝利' : r.retreated ? '撤退' : '敗退', good: win, summary: r.summary, lines: r.lines.filter((l) => /被俘|逃往|獲救|撤往/.test(l)).slice(0, 4) };
      },
    }).then(() => { battleKey = null; if (TK.Music) TK.Music.play('domestic'); });
  }
  // 單挑：能用 3D 就問要不要親自打，否則照平面演出。回傳勝方 'a' 或 'd'
  async function fieldDuel(ctx, qa, qd, box, ask) {
    const ga = S.generals[qa.gid], gd = S.generals[qd.gid], d3 = typeof D3 === 'undefined' ? null : D3;
    const power = (g) => (E.duelPower ? E.duelPower(g) : g.war);
    let side = null;
    if (d3 && d3.playable() && await ask('單挑！' + ga.name + '（武力 ' + ga.war + '）對 ' + gd.name + '（武力 ' + gd.war + '）', [['親自操作（3D）', true, true], ['讓武將自己打', false]])) {
      const hex = (g) => (/^#([0-9a-f]{6})$/i.exec(color(g.faction)) || [])[1] || '';
      const r = await d3.open(new URLSearchParams({ a: ga.name, b: gd.name, ca: hex(ga), cb: hex(gd), place: ctx.city.name || '', play: '1', wa: power(ga), wb: power(gd) }), (k) => { battleKey = k; }, true);
      if (r.ok && r.result) side = r.result.winner === 'a' ? 'a' : 'd';
    }
    if (!side) {
      const d = E.duel(S, Object.assign({}, ga, { war: power(ga) }), Object.assign({}, gd, { war: power(gd) })), art = (TK.SCENE_FILES || {})[S.month % 2 ? 'duel_dusk' : 'duel_day'];
      const duelEl = h('div', { class: 'duel' + (art ? ' art' : ''), style: art ? '--duel-bg:url("' + art + '")' : '' }), wrap = h('div', { class: 'battle fduel' }, duelEl), timers = [];
      box.append(wrap);
      await new Promise((res) => {
        const end = () => { timers.forEach(clearTimeout); wrap.remove(); res(); };
        wrap.addEventListener('click', end); // 點一下略過演出
        timers.push(setTimeout(end, playDuel(duelEl, { duel: [ga.id, gd.id], bouts: d.bouts, winner: d.winner }, timers) + 300));
      });
      side = d.winner;
    }
    return side;
  }
  /* 走動戰場 結束 */
`;
}

// html 是已經合併好的單一網頁：在 ui.js 前面插入規則與畫面，再改 ui.js
function apply(html, game) {
  if (!GAMES[game]) return html;
  html = html.replace(/  <script>\n\/\* 走動戰場 規則與畫面 \*\/[\s\S]*?<\/script>\n/, '');
  const at = html.search(/ *<script>\s*\/\* js\/ui\.js \*\//);
  if (at < 0) throw Error(game + ' 找不到 ui.js 的段落');
  const esc = (s) => s.replace(/<\/script/gi, '<\\/script');
  return html.slice(0, at) + `  <script>\n/* 走動戰場 規則與畫面 */\n${esc(logic(game))}\n${esc(read('fieldview.js'))}\n</script>\n` + html.slice(at);
}
module.exports = { GAMES, logic, ui, apply };
