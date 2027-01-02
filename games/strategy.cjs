// 七款系列作共用的地圖與武將表。預覽打包和移植至各款原始碼使用相同轉換。
// 保留各作的世界座標、海陸裁切、鏡頭、旗號、兵種與武將資料。
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const map = read('../sangoku/js/mapview.js');
const ui = read('../sangoku/js/ui.js');
const css = read('../sangoku/style.css');

function section(src, start, end) {
  const i = src.indexOf(start), j = src.indexOf(end, i + start.length);
  if (i < 0 || j < 0) throw Error('找不到系列遊戲的程式段落 ' + start + ' → ' + end);
  return src.slice(i, j);
}
function swap(src, start, end, body) {
  return src.replace(section(src, start, end), () => body);
}

// 以下函式由打包工具嵌入各作的閉包，不依賴外部檔案。
function mapControls(h, store, parent, key, redraw) {
  let showRoads = store(key) !== '0', focus = '', last = '', previous;
  const panel = h('details', { class: 'faction-key' });
  const summary = h('summary', { title: '選擇要突顯的勢力' });
  const list = h('div', { class: 'faction-list' });
  const roads = h('button', { class: 'road-toggle', onclick: () => {
    showRoads = !showRoads;
    store(key, showRoads ? '1' : '0');
    sync();
    redraw();
  } });
  function sync() {
    roads.textContent = showRoads ? '隱藏道路' : '顯示道路';
    roads.setAttribute('aria-pressed', String(showRoads));
  }
  sync();
  panel.append(summary, list);
  const tools = h('div', { class: 'map-tools', onkeydown: e => {
    e.stopPropagation();
    if (e.key === 'Escape') { panel.open = false; summary.focus(); }
  } }, panel, roads);
  parent.append(tools);
  document.addEventListener('pointerdown', e => {
    if (panel.open && !panel.contains(e.target)) panel.open = false;
  });
  function pick(id) {
    focus = id;
    panel.open = false;
    summary.focus();
    redraw();
  }
  function swatch(f) {
    return h('i', { style: 'background:' + f.color });
  }
  return state => {
    if (state !== previous) {
      previous = state;
      panel.open = false;
      focus = last = '';
    }
    const alive = Object.values(state.factions).filter(f => f.alive);
    const chosen = alive.find(f => f.id === focus);
    if (!chosen) focus = '';
    const counts = new Map();
    for (const c of Object.values(state.cities)) counts.set(c.owner, (counts.get(c.owner) || 0) + 1);
    const key = JSON.stringify([focus, state.player, alive.map(f => [f.id, f.name, f.color, counts.get(f.id)])]);
    if (last !== key) {
      last = key;
      const text = f => f.name + ' · ' + (counts.get(f.id) || 0) + '城';
      summary.replaceChildren(...(chosen ? [swatch(chosen), text(chosen)] : ['勢力 · ' + alive.length]));
      list.replaceChildren(h('button', { onclick: () => pick(''), 'aria-pressed': String(!focus) }, '全部勢力'),
        ...alive.map(f => h('button', { onclick: () => pick(f.id), 'aria-pressed': String(f.id === focus) },
          swatch(f), text(f), f.id === state.player ? '（我）' : '')));
    }
    return { showRoads, focus };
  };
}

// 山林不隨選城或城池歸屬變化，固定亂數種子，快取當前視窗以免閃爍。
function drawHills(ctx, view) {
  const { W, H, ox, oy, s } = view;
  const key = [W, H, ox, oy, s].join();
  if (drawHills.key !== key) {
    const layer = drawHills.layer ||= document.createElement('canvas');
    layer.width = W; layer.height = H;
    const g = layer.getContext('2d');
    g.setTransform(s, 0, 0, s, ox, oy);
    let seed = 71;
    mountains(g, () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    drawHills.key = key;
  }
  ctx.drawImage(drawHills.layer, 0, 0);
}

function station(g, fc, capital) {
  // 近代城市以磚牆、拱窗和鐘樓區分一般城市與主帥駐地。
  g.fillStyle = '#392f2955';
  g.beginPath(); g.ellipse(0, 13, 24, 4, 0, 0, 7); g.fill();
  const top = capital ? -24 : -14;
  paint(g, new Path2D('M-19 13 V-6 H-8 V' + top + ' H8 V-6 H19 V13 Z'),
    gradient(g, top, 13, '#f9edcf', '#a88d72'), INK, 1.6);
  g.fillStyle = fc || '#7c7664';
  g.fillRect(-20, -6, 40, 4); g.fillRect(-9, top, 18, 4);
  g.fillStyle = INK;
  for (const x of [-16, -10, 7, 13]) g.fillRect(x, 1, 3, 7);
  paint(g, gate, INK, '#fff4c9', 1.2);
  if (capital) {
    g.beginPath(); g.arc(0, -13, 5, 0, Math.PI * 2); g.fillStyle = '#ffefb7'; g.fill(); g.stroke();
    g.stroke(new Path2D('M0 -17 V-13 L3 -12'));
  }
}

function steamer(g, fc) {
  // 清末劇本的外國艦隊：蒸汽軍艦，桅杆上掛勢力色旗
  g.fillStyle = '#23628533';
  g.beginPath(); g.ellipse(0, 12, 25, 5, 0, 0, 7); g.fill();
  paint(g, new Path2D('M-22 1 H22 L15 12 H-15 Z'), gradient(g, 0, 12, '#5b5148', '#2f2923'), INK, 1.4);
  paint(g, new Path2D('M-9 1 V-6 H9 V1 Z'), '#efe2c4', INK, 1.1);
  paint(g, new Path2D('M-4 -6 V-16 H2 V-6 Z'), '#8a4a32', INK, 1.1);
  g.stroke(new Path2D('M12 1 V-24 M-15 1 V-17'));
  g.fillStyle = fc || '#7c7664'; g.fillRect(12, -24, 12, 8);
}

function ger(g, fc, capital) {
  // 草原營地：白色氈帳，門簾與圍帶為勢力色；首領的大營多兩頂小帳和一支大纛
  g.fillStyle = '#47321e55';
  g.beginPath(); g.ellipse(0, 13, 25, 4, 0, 0, 7); g.fill();
  const tent = (x, y, k) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    paint(g, new Path2D('M-15 0 V-10 Q0 -14 15 -10 V0 Q0 3 -15 0 Z'), gradient(g, -12, 2, '#fffaf0', '#d2c3a4'), INK, 1.3);
    paint(g, new Path2D('M-17 -9 Q-11 -19 -3 -21 H3 Q11 -19 17 -9 Q0 -14 -17 -9 Z'), gradient(g, -21, -9, '#fffdf6', '#e2d6bb'), INK, 1.3);
    g.fillStyle = fc || '#8c8071';
    g.fill(new Path2D('M-15 -7 Q0 -11 15 -7 V-4 Q0 -8 -15 -4 Z'));
    paint(g, new Path2D('M-4 1.5 V-8 H4 V1.5 Z'), fc ? darken(fc, .2) : '#7c7664', INK, 1);
    g.restore();
  };
  if (capital) {
    tent(-15, 5, .62); tent(15, 5, .62);
    g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(new Path2D('M0 -8 V-31'));
    paint(g, new Path2D('M-4 -27 H4 L3 -17 L0 -20 L-3 -17 Z'), '#fff8e4', INK, 1);
    g.fillStyle = GOLD; g.beginPath(); g.arc(0, -31, 2.4, 0, 7); g.fill(); g.stroke();
  }
  tent(0, 12, capital ? 1 : 1.08);
}

function keep(g, fc, capital) {
  // 歐洲石堡：兩側圓塔與垛口，塔頂錐形屋頂為勢力色；都城多一座高塔
  g.fillStyle = '#47321e55';
  g.beginPath(); g.ellipse(0, 13, 25, 4, 0, 0, 7); g.fill();
  const stone = (y) => gradient(g, y, 13, '#f3ead6', '#a59a86'), roof = fc || '#8c8071';
  const tower = (x, w, y, h) => {
    paint(g, new Path2D('M' + (x - w) + ' 13 V' + y + ' H' + (x + w) + ' V13 Z'), stone(y), INK, 1.3);
    paint(g, new Path2D('M' + (x - w - 1.5) + ' ' + y + ' L' + x + ' ' + (y - h) + ' L' + (x + w + 1.5) + ' ' + y + ' Z'), gradient(g, y - h, y, darken(roof, .05), darken(roof, .5)), INK, 1.3);
    g.fillStyle = INK; g.fillRect(x - 1, y + 4, 2, 5);
  };
  if (capital) tower(0, 6, -12, 13);
  paint(g, new Path2D('M-14 13 V-3 H-10 V0 H-6 V-3 H-2 V0 H2 V-3 H6 V0 H10 V-3 H14 V13 Z'), stone(-3), INK, 1.3);
  paint(g, gate, INK, '#fff4c9', 1.1);
  tower(-16, 5, -5, 11); tower(16, 5, -5, 11);
}

function dome(g, fc, capital) {
  // 中亞與西亞的城：土坯城牆、圓頂與宣禮塔，圓頂為勢力色
  g.fillStyle = '#47321e55';
  g.beginPath(); g.ellipse(0, 13, 25, 4, 0, 0, 7); g.fill();
  const clay = (y) => gradient(g, y, 13, '#f5e2bb', '#b08d5e'), c = fc || '#8c8071', k = capital ? 1.25 : 1;
  for (const x of capital ? [-15, 15] : [15]) {
    paint(g, new Path2D('M' + (x - 2.5) + ' 6 V-17 H' + (x + 2.5) + ' V6 Z'), clay(-17), INK, 1.1);
    paint(g, new Path2D('M' + (x - 3.5) + ' -17 Q' + (x - 2) + ' -22 ' + x + ' -25 Q' + (x + 2) + ' -22 ' + (x + 3.5) + ' -17 Z'), darken(c, .2), INK, 1.1);
  }
  g.save(); g.translate(-1, 1); g.scale(k, k);
  paint(g, new Path2D('M-9 4 V-5 H9 V4 Z'), clay(-6), INK, 1.2);
  paint(g, new Path2D('M-9 -5 C-12 -13 -4 -17 0 -21 C4 -17 12 -13 9 -5 Z'), gradient(g, -21, -5, c, darken(c, .45)), INK, 1.3);
  g.restore();
  paint(g, new Path2D('M-21 13 L-19 1 H19 L21 13 Z'), clay(1), INK, 1.4);
  g.stroke(new Path2D('M-19 1 V-2 H-15 V1 M-11 1 V-2 H-7 V1 M7 1 V-2 H11 V1 M15 1 V-2 H19 V1'));
  paint(g, new Path2D('M-4 13 V7 Q-4 4 0 2.5 Q4 4 4 7 V13 Z'), INK, '#fff4c9', 1.1);
}

function kremlin(g, fc, capital) {
  // 羅斯的城：木石城牆與洋蔥頂教堂，圓頂為勢力色
  g.fillStyle = '#47321e55';
  g.beginPath(); g.ellipse(0, 13, 25, 4, 0, 0, 7); g.fill();
  const c = fc || '#8c8071';
  const onion = (x, y, k) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    paint(g, new Path2D('M-4 14 V0 H4 V14 Z'), gradient(g, 0, 14, '#fffaf0', '#cdbf9f'), INK, 1.2);
    paint(g, new Path2D('M-4 0 C-9 -5 -5 -10 0 -15 C5 -10 9 -5 4 0 Z'), gradient(g, -15, 0, c, darken(c, .4)), INK, 1.2);
    g.strokeStyle = GOLD; g.lineWidth = 1.6; g.stroke(new Path2D('M0 -15 V-21 M-2.4 -18.6 H2.4'));
    g.restore();
  };
  if (capital) { onion(-11, -3, .8); onion(11, -3, .8); }
  onion(0, capital ? -8 : -4, capital ? 1.15 : 1);
  paint(g, new Path2D('M-21 13 V1 H21 V13 Z'), gradient(g, 1, 13, '#e2c79a', '#8f6a42'), INK, 1.4);
  g.stroke(new Path2D('M-16 1 V13 M-11 1 V13 M-6 1 V13 M6 1 V13 M11 1 V13 M16 1 V13'));
  for (const x of [-20, 20]) paint(g, new Path2D('M' + (x - 4) + ' 13 V-3 H' + (x + 4) + ' V13 Z M' + (x - 5) + ' -3 L' + x + ' -10 L' + (x + 5) + ' -3 Z'), '#c9a673', INK, 1.2);
  paint(g, gate, INK, '#fff4c9', 1.1);
}

function tenshu(g, fc, capital) {
  // 日本戰國的山城：梯形石垣、白牆、深色屋簷；大名居城多一層天守與金鯱
  g.fillStyle = '#47321e55';
  g.beginPath(); g.ellipse(0, 13, 24, 4, 0, 0, 7); g.fill();
  paint(g, new Path2D('M-20 13 L-15 3 H15 L20 13 Z'), gradient(g, 3, 13, '#a8a294', '#6b665b'), INK, 1.4);
  g.stroke(new Path2D('M-17 8 H17 M-8 3 V8 M2 3 V8 M10 3 V8 M-12 8 V13 M-3 8 V13 M7 8 V13'));
  const roof = c => gradient(g, -30, 0, c ? darken(c, .15) : '#8c8071', c ? darken(c, .6) : '#4a4338');
  const tier = (y, w, h) => {
    paint(g, new Path2D('M' + -w + ' ' + y + ' V' + (y - h) + ' H' + w + ' V' + y + ' Z'), '#fbf4e2', INK, 1.2);
    g.fillStyle = INK;
    for (let x = -w + 3; x < w - 3; x += 6) g.fillRect(x, y - h + 3.5, 3, 3);
  };
  const eave = (y, w, h) => paint(g, new Path2D('M' + -w + ' ' + y + ' Q' + (-w + 5) + ' ' + (y - 2) + ' ' + (-w * .55) + ' ' + (y - h) + ' H' + w * .55 + ' Q' + (w - 5) + ' ' + (y - 2) + ' ' + w + ' ' + y + ' Z'), roof(fc), INK, 1.3);
  tier(3, 13, 8); eave(-4, 18, 6);
  tier(-9, 8.5, 7);
  if (capital) { eave(-15, 13, 5); tier(-19, 6, 6); }
  const y = capital ? -24 : -15;
  paint(g, new Path2D('M-11 ' + y + ' Q-6 ' + (y - 2) + ' 0 ' + (y - 9) + ' Q6 ' + (y - 2) + ' 11 ' + y + ' Z'), roof(fc), INK, 1.3);
  if (capital) { g.fillStyle = GOLD; g.beginPath(); g.arc(0, y - 9, 2.4, 0, 7); g.fill(); g.stroke(); }
}

function drawPlaque(ctx, c, fc, x, y, scale, mine, strong) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.font = 'bold 15px ' + FONT;
  const w = ctx.measureText(c.name).width + 14;
  const plaque = new Path2D();
  plaque.roundRect(-w / 2, 16, w, 23, 5);
  ctx.shadowColor = '#392e2877'; ctx.shadowOffsetY = 2; ctx.shadowBlur = 3;
  paint(ctx, plaque, c.owner ? gradient(ctx, 16, 39, darken(fc, .12), darken(fc, .42)) : '#f7edcf',
    strong ? '#fff5ac' : mine ? '#ffce5b' : '#f9edd5', strong || mine ? 2.6 : 1);
  ctx.shadowColor = 'transparent';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.owner ? '#fffcef' : INK;
  ctx.fillText(c.name, 0, 28);
  ctx.restore();
  return w * scale / 2;
}

// 領土快取：預覽打包與各分支原始碼共用（可重複套用）
function cacheTerritory(src) {
  // 領土色塊要整張模糊，很慢（#41）：城池歸屬與鏡頭沒變時沿用上次畫好的，不必每 0.45 秒重算
  if (!src.includes('render.terrKey')) {
    const loop = section(src, '    for (const fid of owners) {\n', '\n    }\n') + '\n    }\n';
    src = src.replace(loop, () => `    const terr = render.terr || (render.terr = document.createElement('canvas'));
    const terrKey = JSON.stringify([view.W, view.H, view.ox, view.oy, view.s, state.roads, cities.map((c) => [c.id, c.x, c.y, c.owner && color(c.owner)])]);
    if (render.terrKey !== terrKey) {
      render.terrKey = terrKey;
      terr.width = canvas.width; terr.height = canvas.height;
      const ctx = terr.getContext('2d');
${loop}    }
    ctx.drawImage(terr, 0, 0);
`);
  }
  return src;
}

function mapSource(src, game) {
  const modern = ['minguo', 'kangzhan', 'ww1', 'ww2', 'napoleon', 'usa'].includes(game); // 磚造建築；其他用城樓
  // 只借用三國的筆觸，山林位置來自各作，排除三國專屬的額外樹叢。
  const helpers = [
    // 三國的山林會跟著季節換色（#42）；六款沒有季節地圖，固定用原本的樹色
    '  const SEA = { tree: [35, 65, 48] };',
    section(map, '  function gradient(', '  function circle('),
    section(map, '  function curve(', '  // 以兩城'),
    section(map, '  function mountains(', '    for (const [x, y] of [[') + '  }',
    section(map, '  const wall =', '  const banner ='),
    modern ? station : game === 'sengoku' ? tenshu : section(map, '  function castle(', '  function badge('),
    ...(['mongol', 'russia'].includes(game) ? [ger, keep, dome, kremlin] : []), // 草原營地畫氈帳；歐洲石堡、西亞圓頂、羅斯教堂依城市的 look，其他畫城樓
    ...(game === 'minguo' ? [section(map, '  function castle(', '  function badge('), steamer] : []), // 清末劇本用城樓與軍艦
    drawHills, game === 'minguo' ? drawPlaque.toString().replace(/c\.name/g, '(c.tag || c.name)') : drawPlaque, // 清末艦隊用短名
    '  const cityLabels = new Map();',
  ].join('\n');
  const marker = '  // 系列地圖筆觸';
  const render = '  function render(canvas, state, opts) {';
  if (src.includes(marker)) src = swap(src, marker, render, '');
  src = src.replace(render, () => marker + '\n' + helpers + '\n' + render);
  src = src.replaceAll("ctx.fillStyle = '#9fb6b4';", "ctx.fillStyle = gradient(ctx, 0, H, '#b5ccc4', '#83abae', '#63969e');");
  src = cacheTerritory(src);
  src = swap(src, '    // 山脈\n', '    // 城市\n', `    // 山脈
    drawHills(ctx, view);
    if (opts.showRoads !== false) {
      ctx.save();
      ctx.lineCap = 'round';
      const w = Math.min(s, 2.4);
      for (const [a, b${game === 'minguo' ? ', route, via' : ''}] of state.roads) {
        const A = byId[a], B = byId[b];
        const ship = ${game === 'minguo' ? "route === 'sea'" : src.includes('const sea =') ? "sea.has(a + '|' + b) || sea.has(b + '|' + a)" : 'false'};
        const near = a === opts.selected || b === opts.selected;
        ${game === 'minguo' ? 'smooth(ctx, [[A.x, A.y], ...(via || []), [B.x, B.y]]);' : 'ctx.beginPath(); ctx.moveTo(...P([A.x, A.y])); ctx.lineTo(...P([B.x, B.y]));'}
        ctx.setLineDash([]);
        ctx.strokeStyle = near ? '#fff3c8' : '#ffefd178'; ctx.lineWidth = (near ? 6 : 4) * w; ctx.stroke();
        ctx.setLineDash(ship ? [6*w, 5*w] : [2*w, 4*w]);
        ctx.strokeStyle = ship ? '#236285' : near ? '#8e451f' : '#755639b5';
        ctx.lineWidth = (near ? 2.8 : 1.8) * w; ctx.stroke();
      }
      ctx.restore();
    }

`);
  src = swap(src, '    // 城市\n', '    const S2 =', '    // 城市\n    cityLabels.clear();\n');
  src = swap(src, '      const fc = c.owner', '      if (c.id === opts.hovered)', `      const fc = c.owner ? color(c.owner) : '#a39a8a';
      const Q = (dx, dy) => [x + dx * S2, y + dy * S2];
      ctx.save();
      if (opts.focus && opts.focus !== c.owner && c.id !== opts.hovered && c.id !== opts.selected) ctx.globalAlpha = .28;
`);
  src = swap(src, '      // 城池剪影', '      // 勢力', `      // 城池剪影
      ctx.save(); ctx.translate(x, y); ctx.scale(S2, S2);
      ${game === 'minguo' ? "(c.sea && !c.shore ? steamer : TK.SCENARIO && TK.SCENARIO.era === 'qing' ? castle : station)" : modern ? 'station' : ['mongol', 'russia'].includes(game) ? '(c.camp ? ger : c.look ? { keep, dome, kremlin }[c.look] : castle)' : game === 'sengoku' ? 'tenshu' : 'castle'}(ctx, c.owner ? fc : null, rulerCity[c.id] && c.owner);
      ctx.restore();
`);
  // 城市密集處，旗號不得遮蓋右上方鄰城的名牌。放大拉開距離後再顯示。
  src = swap(src, '      // 勢力', '        const [sx, sy] = Q(', `      // 勢力旗號
      if (c.owner && !cities.some(other => {
        if (other === c) return false;
        const dx = (other.x - c.x) * s / S2, dy = (c.y - other.y) * s / S2;
        const half = 7 + other.name.length * 7.5;
        return (dy > 30 && dy < 75 && dx > 10 - half && dx < 36 + half)
          || (dy > 6 && dy <= 30 && dx > -8 && dx < 53);
      })) {
`);
  src = swap(src, '      // 名牌', '      // 可進攻目標', `      // 名牌與城樓都能點選，名牌寬度依實際字數決定。
      const half = drawPlaque(ctx, c, fc, x, y, S2, c.owner === opts.player, c.id === opts.selected || !!opts.focus && c.owner === opts.focus);
      cityLabels.set(c.id, { x, y, half, scale: S2 });
      ctx.restore();
`);
  src = swap(src, '    // 圖例', '  TK.MapView =', `    // 圖例改由介面的勢力清單呈現。
  }

  function cityAt(state, canvas, clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const x = (clientX - r.left) * canvas.width / r.width, y = (clientY - r.top) * canvas.height / r.height;
    let best = null, distance = Infinity;
    for (const [id, city] of cityLabels) {
      if (!state.cities[id]) continue;
      const dx = Math.abs(city.x - x), dy = (y - city.y) / city.scale;
      if (dx <= city.half && dy >= 16 && dy <= 39) return id;
      const d = Math.hypot(dx / city.scale, dy);
      if (d < 30 && d < distance) { best = id; distance = d; }
    }
    return best;
  }

`);
  return src;
}

// 讀檔續玩（#67）：抉擇做到一半關掉網頁，讀檔後要補問。各款共用三國那一段，可重複執行。
function resumeSource(src, game) {
  const begin = '  // ---------- 續玩（#67） ----------', end = '  // ---------- 續玩結束 ----------';
  const body = section(ui, begin, end);
  if (src.includes(begin)) return swap(src, begin, end, body);
  const put = (re, fn) => {
    if ((src.match(new RegExp(re.source, 'g')) || []).length !== 1) throw Error(game + ' 找不到續玩要改的段落 ' + re);
    src = src.replace(re, fn);
  };
  put(/  function newGame\(fid, mode, difficulty\) \{\n/, m => body + end + '\n\n' + m + '    autoLive = autoFree();\n');
  put(/    const opening = TK\.Events \? [^\n]*\n/, m => m + '    autosave();\n');
  put(/      say\(null, `讀取了 [^\n]*\n/, m => m + '      resumeTurn(key === AUTO_KEY);\n');
  put(/( *)const picked = TK\.Events\.choose\(S, ev\.id, \w+\);\n/, (m, pad) => m + pad + 'autosave();\n');
  put(/store\(AUTO_KEY, JSON\.stringify\(S\)\);\n(?! *autosave)(?=      if)/, () => 'autosave(true);\n');
  put(/    render\(\);\n    if \(checkOver\(\)\) return;/, () => '    render();\n    autosave();\n    if (checkOver()) return;');
  return src;
}

// 抉擇視窗剛跳出來時不收 Enter／空白鍵，免得連按看劇情時誤選（#68）；作法與秒數取自三國的 ui.js，可重複執行
function choiceGuard(src, game) {
  const old = "    const win = { el }, born = performance.now();\n", paint = ui.match(/    const win = \{ el \};\n    let born = Infinity;[^\n]+\n    requestAnimationFrame[^\n]+\n/)[0];
  if (src.includes('CHOICE_WAIT')) return src.replace(old, () => paint); // 舊的接法從視窗建立時算起，改成從畫到螢幕上才算
  const head = ui.match(/  const CHOICE_WAIT = [^\n]+\n/)[0], guard = ui.match(/ +if \(opts\.cls === 'choice' &&[^\n]+CHOICE_WAIT\) return true;\n/)[0];
  const out = src.replace(/(  function menuWin\(title, items, onCancel, opts\) \{\n[\s\S]*?)    const win = \{ el \};\n([\s\S]*?    win\.onKey = \(e\) => \{\n)/,
    (_, a, b) => head + a + paint + b + guard);
  if (out === src) throw new Error(game + ' 找不到選單程式，無法加上抉擇防誤按');
  return out;
}

function uiSource(src, game) {
  src = choiceGuard(resumeSource(src, game), game);
  // 從預覽版回到同一套大廳，單檔版和正式版則回正式大廳。
  if (!src.includes("label: '更多遊戲'")) {
    const line = "      { label: '讀取存檔', act: () => slotMenu(false) },";
    if (!src.includes(line)) throw Error(game + ' 找不到標題選單');
    src = src.replace(line, () => line + `
      { label: '更多遊戲', act: () => {
        location.href = location.pathname.includes('/${game}/preview/')
          ? '../../games/preview/index.html' : 'https://jasonchuang.github.io/AddContacts/games/';
      } },`);
  }
  // 沿用三國已測過的表格排序、行動狀態及輸入法處理。六款原作以訊息框回報原因。
  const table = section(ui, '  function tableWin(', '  // 數值輸入').replace('toast(r.why); ', '')
    .replaceAll('武將', src.includes("'我方將領'") ? '將領' : '武將').replace('姓名、城市或特技', src.includes("'我方將領'") ? '姓名或城市' : '姓名、城市或特技'); // 歐洲三款稱「將領」
  src = swap(src, '  function tableWin(', '  // 數值輸入', table);
  src = src.replace(/tableWin\('我方(?:武將|將領)',.*?\{ (?:roster: true, )?width: 1040, x: 120, maxH: \d+ \}/,
    line => line.slice(0, line.lastIndexOf('{')) + '{ roster: true, width: 1040, x: 120, maxH: 475 }');
  if (!src.includes('roster: true')) throw Error(game + ' 找不到武將名冊');
  const marker = '  // 系列地圖控制';
  return swap(src, src.includes(marker) ? marker : '  function renderMap() {', '\n  }\n\n  // 每月金收支', `${marker}
  const mapOptions = (${mapControls})(h, store, $('map-win'), '${game}.roads', renderMap);
  function renderMap() {
    MV.render($('map'), S, { selected, hovered, targets: attackTargets(), blink, color, player: S.player, ...mapOptions(S) });`);
}

function styleSource(src) {
  const begin = '/* 系列地圖與名冊 */', end = '/* 系列介面結束 */';
  const style = [begin, section(css, '/* 武將名冊 */', 'body.mobile .roster-tools'), read('strategy.css').trim(), end].join('\n');
  if (src.includes(begin)) return swap(src, begin, end, style.slice(0, -end.length));
  return src.trimEnd() + '\n' + style + '\n';
}
const field = require('./field.cjs'), cities = require('./cities.cjs');
function preview(html, game) {
  for (const [file, transform] of [['mapview', mapSource], ['ui', uiSource]]) {
    const block = section(html, '/* js/' + file + '.js */', '</script>');
    html = html.replace(block, () => (file === 'ui' && field.GAMES[game] ? cities.ui(field.ui(transform(block, game), game), game) : transform(block, game)));
  }
  html = cities.apply(field.apply(html, game), game); // 走動戰場（#76）、城市風貌（#75）
  if (!html.includes('<style>')) throw Error(game + ' 找不到樣式表');
  return html.replace(/<style>([\s\S]*?)<\/style>/, (_, style) => '<style>' + styleSource(style) + '</style>')
    .replace(/>預覽版 \d{4}\/\d+\/\d+\s+\d+:\d+<\/div>/, '>系列預覽版</div>');
}
module.exports = { preview, cacheTerritory, mapSource, uiSource, styleSource };
