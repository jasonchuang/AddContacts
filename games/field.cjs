// 走動戰場（#76）、小兵群與交戰特寫（#77）：把三國的 sangoku/js/field*.js 與 tuning.js 的 field 數值，接到其他各款的打包網頁。
// 由 strategy.cjs 的 preview 呼叫（七款分支遊戲的 games/preview.cjs、西洋各款的 europe/build.js 都會經過），可重複執行。
'use strict';
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const read = (f) => fs.readFileSync(path.join(__dirname, '../sangoku/js', f), 'utf8');
const FORT = { wall: '工事', gate: '要塞大門', hq: '指揮所', city: '城區', staff: '副官', fire: '火攻', burn: '放火燒林', scheme: '戰術', confuse: '佯攻', lure: '佯裝進攻', rouse: '鼓舞士氣' };
const MODERN = { wall: '防線', gate: '碉堡', rubble: '突破口', hq: '司令部', city: '市區', staff: '參謀', fire: '集中砲火', burn: '呼叫砲兵轟擊樹林', flood: '炸堤', drown: '炸開堤防', scheme: '戰術', confuse: '佯攻', lure: '佯裝進攻', rouse: '鼓舞士氣' };
// 武將喊話：用槍的時代與近代各一套，其他款沿用三國的
const GUNS = {
  brave: ['跟我衝上去！', '誰也別落後！', '把旗子插到他們陣地上！'], wise: ['按計畫推進。', '等他們露出側翼。', '不急，穩穩推上去。'],
  melee: ['上刺刀！', '保持隊形，前進！', '跟緊軍旗！', '再往前五十步！'], charge: ['騎兵，突擊！', '衝散他們的隊形！', '隨我衝！'],
  siege: ['架梯子！', '炸開它！', '拿下這座要塞！'], broken: ['缺口開了，衝進去！', '破了！全軍前進！'], ambush: ['等他們靠近……開火！', '伏兵，出擊！'],
  fire: ['火把準備，點！', '燒掉那片林子！'], confuse: ['假裝從正面進攻！', '讓他們以為主力在這裡。'], cheer: ['弟兄們，勝利就在眼前！', '抬起頭來，我們能贏！'], hurt: ['穩住隊形！', '補上缺口！', '撐住！援軍就來！'], rout: ['撤退……快撤退！', '守不住了……'], win: ['敵軍潰退了！', '追上去！'],
};
const TROOPS = {
  ...GUNS, brave: ['跟我來！', '一步也不退！', '拿下那個陣地！'], melee: ['壓制射擊，前進！', '交替掩護，上！', '逐屋推進！', '別停下來！'],
  siege: ['工兵，炸開它！', '拿下那座碉堡！', '集中火力，打缺口！'], ambush: ['放近了打！', '現在，開火！'],
  fire: ['座標已定，開火！', '砲火覆蓋那片樹林！'], flood: ['炸開堤防！', '讓大水擋住他們！'], foiled: ['糟了，被識破了……'], saw: ['這種把戲，瞞不過我。'], hurt: ['守住陣地！', '找掩護！', '撐住！援軍就來！'],
};
// 各款的外觀、用語與兵種角色（沒寫的用三國的）。gun 步兵用槍、tanks 有戰車、shots 個別兵種的射擊方式、lead 帶隊者用的兵種圖（見 fieldart.js）
const GAMES = {
  chuhan: {}, zhanguo: {}, mingmo: { lead: 'tank' },
  mongol: { roles: { cav: 'rider', guard: 'horse' }, shots: { art: 'stone', navy: 'stone' }, lead: 'guard', mounted: true },
  sengoku: { terms: { gate: '大手門', hq: '本丸' }, shots: { gun: 'bullet' }, lead: 'cav' },
  taiwan: { roles: { tank: 'bow' }, shots: { tank: 'bullet' } }, // tank 欄位是鳥銃兵
  minguo: { style: 'fort', terms: { ...FORT, staff: '部下' }, gun: true, tanks: true, says: GUNS },
  napoleon: { style: 'fort', house: 'west', terms: FORT, gun: true, says: GUNS }, usa: { roles: { guard: 'bow' }, style: 'fort', house: 'west', terms: FORT, gun: true, says: GUNS }, russia: { style: 'fort', house: 'west', terms: FORT, gun: true, says: GUNS },
  kangzhan: { quietDuel: true, style: 'modern', terms: MODERN, gun: true, tanks: true, says: TROOPS },
  ww1: { style: 'modern', house: 'west', terms: MODERN, gun: true, tanks: true, says: TROOPS }, ww2: { style: 'modern', house: 'west', terms: MODERN, gun: true, tanks: true, says: TROOPS },
};
// 楚漢與戰國沒有自己的士兵圖，借用三國的（同樣是古代的槍兵、騎兵、弩兵與騎馬主將）
const BORROW = ['chuhan', 'zhanguo'], ROOT = path.join(__dirname, '..');
function borrowed(game) {
  if (!BORROW.includes(game)) return '';
  const from = path.join(ROOT, 'sangoku/sprites'), to = path.join(ROOT, 'docs', game, 'preview/sprites'), cfg = JSON.parse(fs.readFileSync(path.join(from, 'sprites.json'), 'utf8')), out = {};
  fs.mkdirSync(to, { recursive: true });
  const url = (f) => { const buf = fs.readFileSync(path.join(from, f)); fs.writeFileSync(path.join(to, f), buf); return `sprites/${f}?v=${createHash('md5').update(buf).digest('hex').slice(0, 8)}`; };
  for (const k of ['spear', 'cav', 'xbow', 'general']) { const u = cfg[k] || cfg.units[k]; out[k] = { ...u }; for (const part of ['poses', 'masks']) if (u[part]) out[k][part] = Object.fromEntries(Object.entries(u[part]).map(([p, f]) => [p, url(f)])); }
  return `TK.SPRITES = Object.assign({}, TK.SPRITES, ${JSON.stringify(out)});`;
}

// 數值只寫在三國的 tuning.js；計略成功率用到 tactics 的幾項，一併帶過去
function tuning() {
  const g = { TK: {} };
  new Function('globalThis', read('tuning.js').replace(/globalThis\.TK = globalThis\.TK \|\| \{\}/g, 'globalThis.TK'))(g);
  const { field, tactics: t } = g.TK.TUNING;
  return { field, hit: { hitBase: t.hitBase, hitInt: t.hitInt, hitSkill: t.hitSkill, hitMin: t.hitMin, hitMax: t.hitMax } };
}
const logic = (game) => {
  const t = tuning();
  return `(function (TK) { TK.FIELD = ${JSON.stringify({ duelPower: true, ...GAMES[game] })}; TK.TUNING.field = ${JSON.stringify(t.field)}; TK.TUNING.fieldHit = ${JSON.stringify(t.hit)}; ${borrowed(game)} })(globalThis.TK = globalThis.TK || {});\n${read('field.js')}`;
};

// 介面：打法選單、出征改走走動戰場、單挑演出
function ui(src, game) {
  const begin = '  /* 走動戰場 開始 */', end = '  /* 走動戰場 結束 */\n';
  const swap = (a, b) => { if (src.split(a).length !== 2) throw Error(`${game} 走動戰場找不到（或不只一處）：${a}`); src = src.replace(a, () => b); };
  src = src.replace(/TK\.UI = \{ (playField, )?(pickCity: [^,]+, )?/, 'TK.UI = { playField, pickCity: (id) => selectCity(id), '); // 給測試用的入口
  if (!src.includes('label: `交戰特寫：')) src = src.replace(/      \{ label: `戰鬥指揮：[^\n]+\n/, (m) => m + "      ...(battleMode === 'field' ? [{ label: `交戰特寫：${closeMode()[1]}`, hint: '適中：我軍出手與重要場面', act: () => { nextCloseMode(); popWin(); systemMenu(); } }] : []),\n");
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
// 近代的防線：沙包、碉堡與鐵絲網（特寫的攻堅對象）；broken 是炸開的樣子
function bunker(broken) {
  const bag = (x, y) => `<ellipse cx='${x}' cy='${y}' rx='19' ry='9' fill='${(x + y) % 3 ? '#a8946a' : '#958259'}' stroke='#5d4f34' stroke-width='2'/>`, rows = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) if (!broken || i < 2 || i > 5 - r) rows.push(bag(24 + i * 34 + r * 17, 250 - r * 15));
  const hole = broken ? `<path d='M168 92l34 26-10 34 30 22-14 40h74v-80l-22-44-34-8z' fill='#2c2722'/><path d='M150 110l22 20-6 26M250 96l-10 30 16 20' fill='none' stroke='#3b352d' stroke-width='4'/><g fill='#6e675c'><path d='M150 250l16-22 22 8 8 14zM236 250l10-26 26 4 12 22z'/></g>` : '';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='330' height='262' viewBox='0 0 330 262'><path d='M70 250V118l34-34h170l40 34v132z' fill='#8c8a80' stroke='#4b4942' stroke-width='4'/><path d='M104 84h170l40 34H70z' fill='#a5a397' stroke='#4b4942' stroke-width='4'/><path d='M84 142h92v24H84z' fill='#23211e'/><path d='M60 150h40v8H60z' fill='#3a3833'/><path d='M200 142h60v22h-60z' fill='#23211e'/><path d='M76 196h232M76 222h232' stroke='#77756b' stroke-width='3'/>${hole}${rows.join('')}</svg>`).replace(/'/g, '%27');
}
const BUNKER = `{ img: '${bunker()}', broken: '${bunker(true)}', h: 0.62 } || `;
// 攻城特寫的城牆：沒寫的用該款的城牆圖
const WALL = {
  kangzhan: BUNKER, ww1: BUNKER, ww2: BUNKER,
  mongol: `ctx.city.camp && TK.Icons.gers ? (() => { const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TK.Icons.gers(d).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="300"')); return { img: u, broken: u, h: 0.7 }; })() : `,
};
const SNOW = { taiwan: 'false' }; // 台灣平地不下雪；西洋各款依緯度
// 兵種圖的特例：民國的清末劇本，騎兵騎馬、舊式軍隊拿冷兵器
const PICK = { minguo: "    TK.FieldArt.pick = (q) => unitArt(q.type, fac[q.side]);\n" };
function block(game) {
  return `  /* 走動戰場 開始 */
  // 由 games/field.cjs 產生。出征時怎麼打：field 走動戰場、orders 逐段下令、auto 自動（以前關掉手動的人維持自動）
  const BATTLE_MODES = [['field', '走動戰場', '自己移動部隊進攻'], ['orders', '逐段下令', '每四回合下一次指令'], ['auto', '自動', '直接看結果']];
  let battleMode = store('${game}.battleMode') || (store('${game}.manualBattle') === '0' ? 'auto' : 'field');
  // 交戰特寫（#77）：mid 我軍出手與重要場面、all 每次攻擊、off 關閉
  const CLOSE_MODES = [['mid', '適中'], ['all', '每次'], ['off', '關閉']];
  const closeMode = () => CLOSE_MODES.find((m) => m[0] === store('${game}.closeup')) || CLOSE_MODES[0];
  const nextCloseMode = () => store('${game}.closeup', CLOSE_MODES[(CLOSE_MODES.indexOf(closeMode()) + 1) % CLOSE_MODES.length][0]);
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
    const art = TK.SCENE_FILES || {}, terrain = fieldTerrain(ctx.city), fac = { a: ctx.atk.faction, d: ctx.defOwner };
${PICK[game] || ''}    return TK.FieldView.open({
      s: S, ctx, mine: 'a', colors: { a, d: d === a ? '#8a7a5c' : d }, names: { a: ctx.aName, d: ctx.dName }, terrain,
      face: (id) => face(S.generals[id], 'head', 96, 96), nation: (side) => fac[side], snow: ${SNOW[game] || (/^(ww|nap|usa|mon|rus)/.test(game) ? '[12, 1, 2].includes(S.month) && ctx.city.y < (TK.mapOf(S).snowY || 480)' : '[11, 12].includes(S.month)')},
      closeup: {
        mode: () => closeMode()[0], label: () => closeMode()[1], next: nextCloseMode,
        bg: (snow) => art['field_' + (snow ? 'snow' : terrain)] || art.field_plain,
        wall: () => (${WALL[game] || ''}{ img: art.wall, broken: art.wall_damaged || art.wall }),
      },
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
  return html.slice(0, at) + `  <script>\n/* 走動戰場 規則與畫面 */\n${esc(logic(game))}\n${['fieldart.js', 'fieldcrowd.js', 'fieldclose.js', 'fieldview.js'].map((f) => esc(read(f))).join('\n')}\n</script>\n` + html.slice(at);
}
module.exports = { GAMES, logic, ui, apply };
