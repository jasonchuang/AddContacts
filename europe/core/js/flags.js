/* 旗幟（歐洲三款共用）：各款 theme.js 的 flags 指定樣式與顏色，這裡只負責畫。
 * 樣式：v 三直條、h 三橫條、h2 兩橫條、wedge 兩橫條加左側三角、cross 十字、union 米字、crescent 新月、saltire 斜十字、stars 藍底白星與紅白條、plain 單色加邊、iron 灰底鐵十字、eagle 單色加飾帶。
 * 用一組簡單的圖形指令同時提供畫布（地圖）與 SVG（介面）兩種畫法；座標為 30×20。 */
(function (TK) {
  'use strict';
  const rect = (x, y, w, h, c) => ['r', x, y, w, h, c], poly = (pts, c) => ['p', pts, c], circle = (x, y, r, c) => ['c', x, y, r, c];
  function star(cx, cy, r, c) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.4 : r; pts.push([cx + k * Math.cos(a), cy + k * Math.sin(a)]); }
    return poly(pts, c);
  }
  // 斜帶：從 (x1,y1) 到 (x2,y2)，寬 w
  function band(x1, y1, x2, y2, w, c) {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * w / 2, ny = (x2 - x1) / L * w / 2;
    return poly([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]], c);
  }
  const KIND = {
    v: (a, b, c) => [rect(0, 0, 10, 20, a), rect(10, 0, 10, 20, b), rect(20, 0, 10, 20, c)],
    h: (a, b, c) => [rect(0, 0, 30, 6.7, a), rect(0, 6.7, 30, 6.7, b), rect(0, 13.4, 30, 6.6, c)],
    // 兩橫條；左側加三角（捷克斯洛伐克）
    h2: (a, b) => [rect(0, 0, 30, 10, a), rect(0, 10, 30, 10, b)],
    wedge: (a, b, c) => [rect(0, 0, 30, 10, a), rect(0, 10, 30, 10, b), poly([[0, 0], [15, 10], [0, 20]], c)],
    cross: (a, b) => [rect(0, 0, 30, 20, a), rect(12, 0, 6, 20, b), rect(0, 7, 30, 6, b)],
    saltire: (a, b) => [rect(0, 0, 30, 20, a), band(0, 0, 30, 20, 4, b), band(30, 0, 0, 20, 4, b)],
    union: () => [rect(0, 0, 30, 20, '#1f3a7a'), band(0, 0, 30, 20, 4, '#fff'), band(30, 0, 0, 20, 4, '#fff'), band(0, 0, 30, 20, 1.4, '#c8202c'), band(30, 0, 0, 20, 1.4, '#c8202c'),
      rect(12, 0, 6, 20, '#fff'), rect(0, 7, 30, 6, '#fff'), rect(13.2, 0, 3.6, 20, '#c8202c'), rect(0, 8.2, 30, 3.6, '#c8202c')],
    crescent: (a, b) => [rect(0, 0, 30, 20, a), circle(12, 10, 5.6, b), circle(13.8, 10, 4.5, a), star(20, 10, 2.8, b)],
    stars: () => Array.from({ length: 7 }, (_, i) => rect(0, i * 20 / 7, 30, 20 / 7 + 0.05, i % 2 ? '#fff' : '#b22234')).concat([rect(0, 0, 13, 11.5, '#33406e')],
      [2.5, 6.5, 10.5].flatMap((x) => [2.6, 5.8, 9].map((y) => star(x, y, 1.3, '#fff')))),
    // 白底圓（日本）；南十字：左上米字、右側白星（澳洲）
    disc: (a, b) => [rect(0, 0, 30, 20, a), circle(15, 10, 5.8, b)],
    southern: () => [rect(0, 0, 30, 20, '#23407f'), rect(0, 0, 14, 10, '#1f3a7a'), band(0, 0, 14, 10, 2, '#fff'), band(14, 0, 0, 10, 2, '#fff'), rect(5.4, 0, 3.2, 10, '#fff'), rect(0, 3.4, 14, 3.2, '#fff'), rect(6.1, 0, 1.8, 10, '#c8202c'), rect(0, 4.1, 14, 1.8, '#c8202c'),
      star(7, 15.2, 2.6, '#fff'), star(22, 3.6, 1.5, '#fff'), star(18.6, 9, 1.5, '#fff'), star(25.4, 8, 1.5, '#fff'), star(22, 16.2, 1.7, '#fff')],
    plain: (a, b) => [rect(0, 0, 30, 20, b || '#f3ead2'), rect(1.6, 1.6, 26.8, 16.8, a)],
    // 灰底鐵十字：外白內黑、四臂向外張開
    iron: (bg) => [rect(0, 0, 30, 20, bg)].concat([['#f4f2ea', 9, 5.2, 1.9], ['#1c1d20', 7.9, 4.1, 1.2]].flatMap(([c, r, w, n]) => [
      poly([[15 - w, 10 - r], [15 + w, 10 - r], [15 + n, 10], [15 + w, 10 + r], [15 - w, 10 + r], [15 - n, 10]], c),
      poly([[15 - r, 10 - w], [15, 10 - n], [15 + r, 10 - w], [15 + r, 10 + w], [15, 10 + n], [15 - r, 10 + w]], c)])),
    // 藍底白星與紅白條，星數可變（美國：每多一州多一顆星）；13 顆排成一圈
    canton: (n) => {
      const out = Array.from({ length: 13 }, (_, i) => rect(0, i * 20 / 13, 30, 20 / 13 + 0.05, i % 2 ? '#fff' : '#b22234')).concat([rect(0, 0, 13, 20 * 7 / 13, '#33406e')]), H = 20 * 7 / 13;
      if (n <= 13) return out.concat(Array.from({ length: n }, (_, i) => star(6.5 + 3.9 * Math.sin(i * 2 * Math.PI / n), H / 2 - 3.9 * Math.cos(i * 2 * Math.PI / n), 0.95, '#fff')));
      const cols = Math.ceil(Math.sqrt(n * 13 / H)), rows = Math.ceil(n / cols), r = Math.min(13 / cols, H / rows) * 0.42;
      for (let i = 0; i < n; i++) { const y = Math.floor(i / cols), inRow = y === rows - 1 ? n - cols * (rows - 1) : cols; out.push(star((i % cols + 0.5) * 13 / inRow, (y + 0.5) * H / rows, r, '#fff')); }
      return out;
    },
    // 原住民各族：素底加一圈雙線與四方位的菱形（通用圖樣，不代表任何一族真正的旗幟）
    four: (a, b) => [rect(0, 0, 30, 20, a), circle(15, 10, 7.2, b), circle(15, 10, 6, a), poly([[15, 4.6], [16.8, 7.6], [15, 10], [13.2, 7.6]], b), poly([[15, 10], [16.8, 12.4], [15, 15.4], [13.2, 12.4]], b), poly([[9.6, 10], [12.6, 8.2], [15, 10], [12.6, 11.8]], b), poly([[15, 10], [17.4, 8.2], [20.4, 10], [17.4, 11.8]], b)],
    // 大纛：素底加邊，中間一支馬鬃長旌（草原各部的示意圖樣，不代表史實旗幟）
    tug: (a, b) => [rect(0, 0, 30, 20, b), rect(1.6, 1.6, 26.8, 16.8, a), rect(14.3, 3.4, 1.4, 13.6, b), circle(15, 4.6, 1.7, b), rect(10.4, 6.6, 9.2, 1.2, b), poly([[10.4, 7.8], [12.6, 7.8], [11.9, 13.6], [10.2, 14.8]], b), poly([[17.4, 7.8], [19.6, 7.8], [19.8, 14.8], [18.1, 13.6]], b)],
    redstar: () => [rect(0, 0, 30, 20, '#c8202c'), star(7, 6.5, 4, '#f6cf2c')],
  };
  // 旗幟可以是函式：依目前的局面決定（例：美國的星數）
  const shapes = (fid) => { let f = TK.THEME.flags[fid] || ['plain', '#8a8272']; if (typeof f === 'function') f = f((TK.UI && TK.UI.state && TK.UI.state()) || null); return KIND[f[0]](...f.slice(1)); };
  const clean = (n) => Math.max(0, Math.min(30, n));

  function draw(ctx, x, y, w, h, fid, border) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(x, y); ctx.scale(w / 30, h / 20);
    for (const s of shapes(fid)) {
      if (s[0] === 'r') { ctx.fillStyle = s[5]; ctx.fillRect(s[1], s[2], s[3], s[4]); continue; }
      ctx.beginPath();
      if (s[0] === 'c') { ctx.fillStyle = s[4]; ctx.arc(s[1], s[2], s[3], 0, 7); } else { ctx.fillStyle = s[2]; s[1].forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); }
      ctx.fill();
    }
    ctx.restore();
    if (border) { ctx.save(); ctx.strokeStyle = border; ctx.lineWidth = Math.max(1.5, h * 0.1); ctx.strokeRect(x, y, w, h); ctx.restore(); }
  }
  function svg(fid, border) {
    const body = shapes(fid).map((s) => (s[0] === 'r' ? `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" fill="${s[5]}"/>`
      : s[0] === 'c' ? `<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" fill="${s[4]}"/>` : `<polygon points="${s[1].map(([a, b]) => `${clean(a).toFixed(1)},${b.toFixed(1)}`).join(' ')}" fill="${s[2]}"/>`)).join('');
    return `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">${body}${border ? `<rect x=".6" y=".6" width="28.8" height="18.8" fill="none" stroke="${border}" stroke-width="1.2"/>` : ''}</svg>`;
  }
  TK.Flags = { draw, svg };
})(globalThis.TK = globalThis.TK || {});
