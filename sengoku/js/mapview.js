/* 日本地圖：海面、各島海岸、勢力領土（只畫在陸地上）、琵琶湖與河流、富士山、山脈、陸路與海路、城池與名牌。
 * 世界座標 1000×720，畫布以 2 倍解析度繪製。地形為本作原創（海岸線由 tools/build_map.js 產生）。 */
(function (TK) {
  'use strict';

  // 地形資料開始（由 tools/build_map.js 產生，不要手改）
  const ISLANDS = [
    { name: '本州', pts: [[110, 540], [112, 503], [142, 497], [169, 469], [193, 431], [215, 393], [215, 362], [242, 336], [258, 339], [255, 354], [288, 344], [308, 340], [358, 327], [387, 314], [392, 339], [450, 346], [499, 327], [489, 288], [512, 266], [572, 235], [592, 208], [583, 182], [660, 166], [632, 190], [625, 216], [656, 224], [686, 204], [737, 191], [766, 175], [789, 145], [832, 122], [863, 92], [866, 66], [878, 36], [859, 11], [878, -7], [893, -62], [944, -74], [952, -37], [972, -1], [982, 36], [972, 66], [954, 92], [955, 112], [932, 112], [926, 146], [929, 190], [919, 216], [909, 253], [911, 286], [921, 318], [898, 354], [896, 401], [874, 435], [866, 380], [882, 336], [863, 329], [854, 369], [851, 402], [820, 379], [810, 416], [797, 473], [781, 455], [790, 412], [770, 412], [758, 441], [738, 480], [694, 473], [628, 482], [659, 458], [619, 463], [607, 421], [575, 431], [565, 473], [612, 497], [601, 513], [532, 531], [485, 563], [458, 578], [405, 557], [376, 531], [378, 513], [408, 489], [405, 469], [362, 473], [322, 458], [294, 480], [285, 494], [254, 499], [208, 503], [190, 527], [166, 540], [130, 536]] },
    { name: '四國', pts: [[179, 585], [214, 559], [222, 536], [242, 527], [268, 538], [272, 515], [294, 502], [316, 515], [333, 517], [331, 540], [344, 551], [313, 572], [304, 593], [288, 574], [268, 574], [251, 585], [235, 625], [219, 619], [205, 604], [202, 585]] },
    { name: '九州', pts: [[114, 542], [121, 566], [148, 562], [161, 574], [154, 591], [172, 595], [181, 617], [160, 633], [145, 661], [139, 687], [121, 694], [99, 705], [106, 687], [103, 675], [93, 680], [94, 697], [70, 693], [76, 673], [70, 654], [91, 636], [95, 619], [82, 604], [67, 614], [76, 628], [49, 631], [43, 617], [31, 589], [55, 574], [85, 559]] },
    { name: '', pts: [[741, 143], [743, 122], [764, 112], [762, 129], [766, 136]] },
    { name: '', pts: [[340, 514], [351, 494], [367, 482], [362, 506]] },
    { name: '', pts: [[237, 278], [239, 263], [255, 260], [256, 271], [245, 282]] },
    { name: '', pts: [[35, 555], [39, 546], [46, 548], [45, 557]] },
    { name: '', pts: [[304, 494], [305, 485], [315, 487], [314, 495]] },
    { name: '', pts: [[85, 739], [88, 730], [99, 734], [94, 741]] },
  ];
  const LAKE = [[475, 427], [485, 390], [503, 349], [521, 362], [508, 393], [489, 408]]; // 琵琶湖
  const RIVERS = [
    { name: '利根川', label: [843, 270], pts: [[797, 225], [805, 253], [832, 274], [855, 292], [866, 332]] },
    { name: '信濃川', label: [785, 182], pts: [[724, 261], [741, 237], [770, 204], [789, 175], [799, 136]] },
    { name: '', pts: [[699, 286], [673, 332], [625, 358], [592, 385], [588, 427]] },
    { name: '', pts: [[724, 282], [711, 334], [704, 408], [703, 474]] },
    { name: '', pts: [[478, 427], [450, 441], [425, 460], [405, 469]] },
    { name: '', pts: [[208, 502], [211, 480], [228, 449]] },
    { name: '', pts: [[896, 197], [901, 154], [919, 125], [926, 124]] },
    { name: '', pts: [[259, 547], [294, 534], [333, 529]] },
    { name: '', pts: [[118, 597], [94, 593], [82, 604]] },
  ];
  const MOUNTAINS = [
    [690, 257, 70, 58], [715, 320, 54, 44], [745, 346, 46, 40], [652, 278, 58, 42], [592, 304, 46, 32], [770, 225, 56, 40], [832, 216, 50, 34], [816, 182, 44, 30], [896, 150, 40, 28], [893, 92, 50, 36], [924, 36, 46, 32], [797, 292, 44, 30], [367, 377, 48, 26], [305, 385, 50, 28], [254, 424, 50, 26], [190, 480, 40, 24], [464, 522, 60, 40], [519, 508, 36, 26], [265, 551, 44, 28], [231, 574, 40, 24], [299, 555, 36, 24], [130, 619, 46, 32], [133, 645, 44, 30], [106, 659, 32, 22], [115, 574, 30, 20],
  ];
  const FUJI = [784, 377];
  // 地形資料結束
  const SEA_LABELS = [['日本海', 300, 230, 22], ['太平洋', 800, 610, 22], ['瀨戶內海', 262, 520, 9]];
  const PAPER = '#efe5cf', INK = '#1f1a14', INK2 = '#3b332a', RIVER = '61,134,166', GOLD = '#b8892c', RED = '#b23a2c';
  const FONT = '"Kai", "Body", "Kaiti TC", "DFKai-SB", serif';

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function darken(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - k))).join(',')})`;
  }

  let view = { s: 1, ox: 0, oy: 0, W: 0, H: 0 };
  const P = (p) => [view.ox + p[0] * view.s, view.oy + p[1] * view.s];

  // 地圖鏡頭（放大、拖動）
  const cam = { z: 1, x: 500, y: 360 };
  const MAX_Z = 4;
  // 以畫布上某點為中心縮放；沒給位置時以畫面中心縮放
  function zoom(canvas, factor, clientX, clientY) {
    const z = Math.max(1, Math.min(MAX_Z, cam.z * factor));
    if (clientX !== undefined) {
      const r = canvas.getBoundingClientRect();
      const px = (clientX - r.left) * canvas.width / r.width, py = (clientY - r.top) * canvas.height / r.height;
      const wx = (px - view.ox) / view.s, wy = (py - view.oy) / view.s, s = view.s / cam.z * z;
      cam.x = wx + (view.W / 2 - px) / s; cam.y = wy + (view.H / 2 - py) / s;
    }
    cam.z = z;
  }
  function pan(canvas, dx, dy) {
    const r = canvas.getBoundingClientRect();
    cam.x -= dx * canvas.width / r.width / view.s; cam.y -= dy * canvas.height / r.height / view.s;
  }
  function look(x, y, z) { cam.x = x; cam.y = y; if (z) cam.z = Math.max(1, Math.min(MAX_Z, z)); }
  // 某個世界座標是否在畫面內（留一點邊）
  function inView(x, y) { const [px, py] = P([x, y]); return px > 40 && py > 40 && px < view.W - 40 && py < view.H - 60; }

  function smooth(ctx, pts) {
    const q = pts.map(P);
    ctx.beginPath();
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 0; i < q.length - 1; i++) {
      const p0 = q[Math.max(i - 1, 0)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(i + 2, q.length - 1)];
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
  }

  // 封閉的平滑曲線（島嶼輪廓），接在目前路徑後面
  function smoothSub(ctx, pts) {
    const q = pts.map(P), n = q.length;
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = q[(i - 1 + n) % n], p1 = q[i], p2 = q[(i + 1) % n], p3 = q[(i + 2) % n];
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 7, p1[1] + (p2[1] - p0[1]) / 7, p2[0] - (p3[0] - p1[0]) / 7, p2[1] - (p3[1] - p1[1]) / 7, p2[0], p2[1]);
    }
  }

  // opts: {selected, hovered, targets, blink, color(fid), legend, player}
  // 系列地圖筆觸
  const SEA = { tree: [35, 65, 48] };
  function gradient(g, y, end, ...colors) {
    const paint = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => paint.addColorStop(i / (colors.length - 1), c));
    return paint;
  }
  function paint(g, path, fill, line, width = 1) {
    if (fill) { g.fillStyle = fill; g.fill(path); }
    if (line) { g.lineWidth = width; g.strokeStyle = line; g.stroke(path); }
  }

  function curve(pts) {
    const path = new Path2D();
    path.moveTo(...pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
      path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
        c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c);
    }
    return path;
  }


  function mountains(g, rand) {
    function grove(x, y, count, size) {
      for (let i = 0; i < count; i++) {
        const h = (0.4 + rand() * 0.7) * size;
        const px = x + (rand() - .5) * count * 3, py = y + rand() * 9;
        const [tr, tg, tb] = SEA.tree, a = .24 + rand() * .46;
        // 秋天一部分樹轉紅、轉黃；其餘照季節的樹色
        const leaf = SEA.leaves && rand() < .55 ? SEA.leaves[Math.floor(rand() * SEA.leaves.length)] : null;
        g.fillStyle = 'rgba(' + tr + ',' + tg + ',' + tb + ',' + a + ')';
        g.fillRect(px, py - h, .8, h);
        if (leaf) { g.globalAlpha = Math.min(1, a + .25); g.fillStyle = leaf; }
        for (let j = 0; j < 3; j++) {
          const top = py - h + h * j * .22, w = h * (.17 + .05 * j);
          g.beginPath(); g.moveTo(px, top); g.lineTo(px - w, top + h * .48);
          g.lineTo(px + w, top + h * .42); g.fill();
        }
        if (leaf) g.globalAlpha = 1;
        // 春天：樹梢開花
        if (SEA.bloom && rand() < .45) {
          g.fillStyle = SEA.bloom[Math.floor(rand() * SEA.bloom.length)];
          for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(px + (rand() - .5) * h * .5, py - h * (.35 + rand() * .55), .9 + rand() * 1.3, 0, 7); g.fill(); }
        }
        // 冬天：樹上積雪
        if (SEA.snow) { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(px - h * .12, py - h * .98, h * .24, 1.1); }
      }
    }
    for (const [cx, y, w, height] of MOUNTAINS) {
      for (let i = 0; i < 7; i++) {
        const x = cx + (i % 3 - 1) * w * .28 + w * (rand() - .5) * .24;
        const base = y - (i < 3 ? .18 : 0) * height;
        const h = height * (i === 4 ? 1 : .34 + rand() * .45);
        const width = w * (.21 + rand() * .15);
        const top = [x, base - h];
        const slope = dir => {
          const pts = [top];
          for (let n = 1; n <= 8; n++) {
            const k = n / 8;
            pts.push([x + dir * width * (k * k * .62 + k * .38 + (rand() - .5) * .13), base - h * (1 - k)]);
          }
          return pts;
        };
        const left = slope(-1), right = slope(1);
        const ridge = [top, [x - 3, base - h * .7], [x + 3, base - h * .58], [x - width * .24, base]];
        g.globalAlpha = i < 3 ? .46 : .88;
        // 冬季：每座山頂都積雪，積雪線較低
        const peak = SEA.snow ? gradient(g, top[1], base, '#ffffff', '#f2f5f2', '#a9b8b0', '#92a28c13')
          : gradient(g, top[1], base, h > 48 ? '#fffbeb' : '#dfddbe', '#85988a', '#92a28c13');
        paint(g, curve([...left.reverse(), ...right.slice(1)]), peak,
          gradient(g, top[1], base, '#304d46', '#47574900'), 1.3);
        paint(g, curve([...right.reverse(), ...ridge.slice(1)]), gradient(g, top[1], base, '#476163', '#335854aa', '#34574b00'));
        for (let j = 1; j < 7; j++) {
          const [px, py] = left[j];
          paint(g, curve([[px, py], [px + 4, py + 3], [px - rand() * 6, py + h * .25]]), null, '#3548374d', .9);
        }
      }
      g.globalAlpha = 1;
      grove(cx + w * .18, y - 7, Math.floor(w / 6), height * .26);
    }
  }
  const wall = new Path2D('M-21 13 L-18 -4 H-14 V-1 H-10 V-4 H10 V-1 H14 V-4 H18 L21 13 Z');
  const tiles = new Path2D('M-15 -11 Q-8 -10 -4 -17 H4 Q8 -10 15 -11 Q11 -7 0 -8 Q-11 -7 -15 -11 Z');
  const gate = new Path2D('M-5 13 V7 A5 5 0 0 1 5 7 V13 Z');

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
  const cityLabels = new Map();
  function render(canvas, state, opts) {
    const r = canvas.getBoundingClientRect();
    const dpr = 2;
    const W = Math.max(400, Math.round((r.width || 838) * dpr)), H = Math.max(300, Math.round((r.height || 592) * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    // 鏡頭：cam.z 倍率、(cam.x, cam.y) 畫面中心的世界座標；放大時不讓畫面跑出地圖
    const s0 = Math.min(W / 1000, H / 720), s = s0 * cam.z;
    const slide = (size, world, center) => (world * s <= size ? (size - world * s) / 2 : Math.max(size - world * s, Math.min(0, size / 2 - center * s)));
    view = { s, ox: slide(W, 1000, cam.x), oy: slide(H, 720, cam.y), W, H, icon: Math.max(0.8, s0 * Math.pow(cam.z, 0.6)) };
    cam.x = (W / 2 - view.ox) / s; cam.y = (H / 2 - view.oy) / s;
    const ctx = canvas.getContext('2d');
    const color = opts.color;
    const cities = Object.values(state.cities);
    const byId = state.cities;

    // 海陸：先鋪海面，再畫各島
    const sea = new Set((TK.WORLD.SEA || []).map(([a, b]) => a + '|' + b));
    const landPath = (c2) => { c2.beginPath(); for (const isl of ISLANDS) { smoothSub(c2, isl.pts); c2.closePath(); } };
    ctx.fillStyle = gradient(ctx, 0, H, '#b5ccc4', '#83abae', '#63969e');
    ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    // 近岸淺灘：沿海岸往外淡出兩圈
    for (const [w, a] of [[22, .16], [11, .24]]) { landPath(ctx); ctx.strokeStyle = `rgba(226,240,232,${a})`; ctx.lineWidth = w * s; ctx.stroke(); }
    landPath(ctx);
    ctx.fillStyle = PAPER; ctx.fill();
    ctx.strokeStyle = 'rgba(61,89,96,.4)'; ctx.lineWidth = 1.2 * s;
    for (const [bx, by, n] of [[90, 150, 9], [560, 640, 9], [860, 500, 6]]) for (let i = 0; i < n; i++) {
      const [x, y] = P([bx + ((i * 83) % 300) - 40, by + ((i * 47) % 130) - 40]);
      ctx.beginPath(); ctx.arc(x, y, 6 * s, Math.PI, 2 * Math.PI); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [t, x0, y0, fs] of SEA_LABELS) {
      const [x, y] = P([x0, y0]);
      ctx.font = `${Math.round(fs * s + 5)}px ${FONT}`; ctx.fillStyle = 'rgba(40,74,84,.6)';
      ctx.fillText(t.split('').join(' '), x, y);
    }

    // 勢力領土：同一勢力相鄰（有道路相連）的城，領土連成一整片。
    // 先在離屏畫布上用不透明色畫出聯集，再一次以半透明疊上去，重疊處才不會變深。
    const owners = [...new Set(cities.map((c) => c.owner).filter(Boolean))];
    const off = render.off || (render.off = document.createElement('canvas'));
    off.width = canvas.width; off.height = canvas.height;
    const o = off.getContext('2d');
    const terr = render.terr || (render.terr = document.createElement('canvas'));
    const terrKey = JSON.stringify([view.W, view.H, view.ox, view.oy, view.s, state.roads, cities.map((c) => [c.id, c.x, c.y, c.owner && color(c.owner)])]);
    if (render.terrKey !== terrKey) {
      render.terrKey = terrKey;
      terr.width = canvas.width; terr.height = canvas.height;
      const ctx = terr.getContext('2d');
      ctx.save(); landPath(ctx); ctx.clip(); // 領土只畫在陸地上
    for (const fid of owners) {
      const col = color(fid);
      o.clearRect(0, 0, off.width, off.height);
      o.fillStyle = col; o.strokeStyle = col; o.lineCap = 'round'; o.lineJoin = 'round';
      const mine = cities.filter((c) => c.owner === fid);
      for (const c of mine) { const [x, y] = P([c.x, c.y]); o.beginPath(); o.arc(x, y, 52 * s, 0, 7); o.fill(); }
      o.lineWidth = 84 * s;
      for (const [a, b] of state.roads) {
        if (sea.has(a + '|' + b)) continue; // 海路不連成領土
        const A = byId[a], B = byId[b];
        if (A.owner === fid && B.owner === fid) { o.beginPath(); o.moveTo(...P([A.x, A.y])); o.lineTo(...P([B.x, B.y])); o.stroke(); }
      }
      // 領土：柔邊的淡色塊＋外圍再淡一圈
      ctx.save();
      ctx.globalAlpha = 0.13;
      if ('filter' in ctx) ctx.filter = 'blur(10px)';
      ctx.drawImage(off, 0, 0);
      ctx.filter = 'none';
      ctx.globalAlpha = 0.2;
      ctx.drawImage(off, 0, 0);
      ctx.restore();
    }
      ctx.restore();
    }
    ctx.drawImage(terr, 0, 0);

    // 海岸線
    ctx.lineJoin = 'round';
    for (const isl of ISLANDS) {
      ctx.beginPath(); smoothSub(ctx, isl.pts); ctx.closePath();
      ctx.strokeStyle = 'rgba(41,36,26,.6)'; ctx.lineWidth = (isl.name ? 1.8 : 1.2) * s + 1; ctx.stroke();
    }
    // 琵琶湖
    ctx.beginPath(); smoothSub(ctx, LAKE); ctx.closePath();
    ctx.fillStyle = '#8fb3b6'; ctx.fill(); ctx.strokeStyle = `rgba(${RIVER},.9)`; ctx.lineWidth = 1.6 * s; ctx.stroke();

    // 河流
    for (const rv of RIVERS) {
      const main = !!rv.name;
      for (const [st, w] of [[`rgba(${RIVER},.25)`, main ? 9 : 6], [`rgba(${RIVER},.9)`, main ? 3.4 : 2.4], ['rgba(199,230,240,.9)', main ? 1 : 0.7]]) {
        smooth(ctx, rv.pts); ctx.strokeStyle = st; ctx.lineWidth = w * s; ctx.stroke();
      }
      if (main && rv.label) {
        const [x, y] = P(rv.label);
        ctx.font = `bold ${Math.round(9 * s + 6)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 6; ctx.strokeStyle = PAPER; ctx.strokeText(rv.name, x, y);
        ctx.fillStyle = '#2c6f8c'; ctx.fillText(rv.name, x, y);
      }
    }

    // 富士山：獨立的大山，山頂積雪
    {
      const [x, y] = FUJI, hill = (d) => { ctx.beginPath(); d.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](...P([x + a, y + b]))); ctx.closePath(); };
      hill([[-34, 0], [-14, -22], [-5, -34], [5, -34], [14, -22], [34, 0]]); ctx.fillStyle = '#6f86a0'; ctx.fill();
      ctx.strokeStyle = 'rgba(31,38,52,.6)'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      hill([[-13, -23], [-5, -34], [5, -34], [13, -23], [8, -19], [4, -23], [0, -17], [-4, -23], [-8, -19]]); ctx.fillStyle = '#fbfaf4'; ctx.fill();
    }

    // 山脈
    drawHills(ctx, view);
    if (opts.showRoads !== false) {
      ctx.save();
      ctx.lineCap = 'round';
      const w = Math.min(s, 2.4);
      for (const [a, b] of state.roads) {
        const A = byId[a], B = byId[b];
        const ship = sea.has(a + '|' + b) || sea.has(b + '|' + a);
        const near = a === opts.selected || b === opts.selected;
        ctx.beginPath(); ctx.moveTo(...P([A.x, A.y])); ctx.lineTo(...P([B.x, B.y]));
        ctx.setLineDash([]);
        ctx.strokeStyle = near ? '#fff3c8' : '#ffefd178'; ctx.lineWidth = (near ? 6 : 4) * w; ctx.stroke();
        ctx.setLineDash(ship ? [6*w, 5*w] : [2*w, 4*w]);
        ctx.strokeStyle = ship ? '#236285' : near ? '#8e451f' : '#755639b5';
        ctx.lineWidth = (near ? 2.8 : 1.8) * w; ctx.stroke();
      }
      ctx.restore();
    }

    // 城市
    cityLabels.clear();
    const S2 = view.icon; // 城池圖示放大得比地圖慢，密集的地方才拉得開
    const rulerCity = {};
    for (const g of Object.values(state.generals)) if (g.ruler && g.status === 'active') rulerCity[g.city] = true;
    for (const c of cities) {
      const [x, y] = P([c.x, c.y]);
      const fc = c.owner ? color(c.owner) : '#a39a8a';
      const Q = (dx, dy) => [x + dx * S2, y + dy * S2];
      ctx.save();
      if (opts.focus && opts.focus !== c.owner && c.id !== opts.hovered && c.id !== opts.selected) ctx.globalAlpha = .28;
      if (c.id === opts.hovered) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(x, y, 26 * S2, 0, 7); ctx.fill(); }
      if (c.id === opts.selected) {
        ctx.strokeStyle = opts.blink ? RED : '#e0604c'; ctx.lineWidth = 3 * S2;
        ctx.beginPath(); ctx.arc(x, y, 30 * S2, 0, 7); ctx.stroke();
      }
      // 城池剪影
      ctx.save(); ctx.translate(x, y); ctx.scale(S2, S2);
      tenshu(ctx, c.owner ? fc : null, rulerCity[c.id] && c.owner);
      ctx.restore();
      // 勢力旗號
      if (c.owner && !cities.some(other => {
        if (other === c) return false;
        const dx = (other.x - c.x) * s / S2, dy = (c.y - other.y) * s / S2;
        const half = 7 + other.name.length * 7.5;
        return (dy > 30 && dy < 75 && dx > 10 - half && dx < 36 + half)
          || (dy > 6 && dy <= 30 && dx > -8 && dx < 53);
      })) {
        const [sx, sy] = Q(13, -33);
        ctx.fillStyle = fc; ctx.fillRect(sx, sy, 18 * S2, 18 * S2);
        ctx.strokeStyle = 'rgba(245,237,217,.95)'; ctx.lineWidth = 1.2 * S2; ctx.strokeRect(sx + 2 * S2, sy + 2 * S2, 14 * S2, 14 * S2);
        const ruler = state.factions[c.owner].name; // 印章用家名的第一個字（織、武、上…）
        ctx.fillStyle = '#f6eedb'; ctx.font = `bold ${Math.round(12 * S2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ruler.slice(0, 1), sx + 9 * S2, sy + 9.5 * S2);
      }
      // 名牌與城樓都能點選，名牌寬度依實際字數決定。
      const half = drawPlaque(ctx, c, fc, x, y, S2, c.owner === opts.player, c.id === opts.selected || !!opts.focus && c.owner === opts.focus);
      cityLabels.set(c.id, { x, y, half, scale: S2 });
      ctx.restore();
      // 可進攻目標
      if (opts.targets.includes(c.id)) {
        const [tx, ty] = Q(0, -44);
        ctx.strokeStyle = opts.blink ? RED : '#e0604c'; ctx.lineWidth = 3.5 * S2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx - 7 * S2, ty - 7 * S2); ctx.lineTo(tx + 7 * S2, ty + 7 * S2);
        ctx.moveTo(tx + 7 * S2, ty - 7 * S2); ctx.lineTo(tx - 7 * S2, ty + 7 * S2); ctx.stroke();
      }
    }

    // 圖例改由介面的勢力清單呈現。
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

  TK.MapView = { cam, zoom, pan, look, inView, render, cityAt };
})(globalThis.TK = globalThis.TK || {});
