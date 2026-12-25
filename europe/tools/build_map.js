// 由 Natural Earth（公有領域，1:50m 陸地）產生歐洲地形，寫進 core/terrain.txt（貼進 core/js/mapview.js）與 core/js/geo.js（城市座標）。
// 需要 world-atlas 與 topojson-client（只在重做地圖時用）：ATLAS=<land-50m.json 路徑> TOPO=<topojson-client.js 路徑> node europe/tools/build_map.js
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const topo = require(path.resolve(process.env.TOPO)), atlas = JSON.parse(fs.readFileSync(process.env.ATLAS, 'utf8'));
const LON0 = -12, LON1 = 48, LAT0 = 30, LAT1 = 61.6;
// 投影：西歐、中歐城市密，經度方向放大；往東逐漸縮小
const dens = (l) => 11.5 + 9 / (1 + Math.exp((l - 23) / 4));
const N = 600, cum = [0];
for (let i = 0; i < N; i++) cum.push(cum[i] + dens(LON0 + (i + 0.5) * (LON1 - LON0) / N));
const X = (l) => {
  const t = (l - LON0) / (LON1 - LON0) * N;
  if (t <= 0) return t * dens(LON0) / cum[N] * 1000;
  if (t >= N) return 1000 + (t - N) * dens(LON1) / cum[N] * 1000;
  const i = Math.floor(t);
  return (cum[i] + (cum[i + 1] - cum[i]) * (t - i)) / cum[N] * 1000;
};
const Y = (b) => (LAT1 - b) / (LAT1 - LAT0) * 720;
const pt = ([l, b]) => [Math.round(X(l) * 10) / 10, Math.round(Y(b) * 10) / 10];
// 裁切到畫面外一圈，避免多邊形太大
const BOX = [-40, -60, 1040, 800];
function clip(ring) {
  const edges = [[0, 0, 1], [1, 1, 1], [0, 2, -1], [1, 3, -1]]; // [軸, BOX 索引, 方向]
  let out = ring;
  for (const [ax, bi, dir] of edges) {
    const lim = BOX[bi], inside = (p) => (p[ax] - lim) * dir >= 0, src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i], b = src[(i + 1) % src.length];
      if (inside(a)) out.push(a);
      if (inside(a) !== inside(b)) { const t = (lim - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    if (!out.length) return out;
  }
  return out;
}
// Douglas–Peucker 簡化
function simplify(p, eps) {
  if (p.length < 3) return p;
  let m = 0, k = 0;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], L = Math.hypot(bx - ax, by - ay);
  for (let i = 1; i < p.length - 1; i++) {
    const d = L < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((by - ay) * p[i][0] - (bx - ax) * p[i][1] + bx * ay - by * ax) / L;
    if (d > m) { m = d; k = i; }
  }
  return m > eps ? simplify(p.slice(0, k + 1), eps).slice(0, -1).concat(simplify(p.slice(k), eps)) : [p[0], p[p.length - 1]];
}
const area = (r) => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const land = [], lakes = [];
const geo = topo.feature(atlas, atlas.objects.land);
for (const f of geo.features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
  poly.forEach((ring, i) => {
    let r = clip(ring.map(pt));
    if (r.length < 4 || area(r) < 14) return;
    const half = Math.floor(r.length / 2);
    r = simplify(r.slice(0, half + 1), 1.1).slice(0, -1).concat(simplify(r.slice(half).concat([r[0]]), 1.1).slice(0, -1));
    (i ? lakes : land).push(r.map((p) => [Math.round(p[0]), Math.round(p[1])]));
  });
}
land.sort((a, b) => area(b) - area(a));
const line = (pts) => JSON.stringify(pts.map((p) => pt(p).map(Math.round)));
const RIVERS = [
  ['萊茵河', [8.9, 51.9], [[9.5, 47.5], [7.6, 47.6], [7.8, 48.7], [8.4, 49.9], [7.6, 50.4], [6.9, 51.1], [6.1, 51.9], [4.3, 51.9]]],
  ['多瑙河', [22.4, 45.9], [[8.5, 48.0], [10.0, 48.4], [12.1, 49.0], [13.5, 48.5], [16.4, 48.2], [18.8, 47.8], [18.9, 46.0], [20.4, 44.8], [22.5, 44.4], [25.5, 43.7], [27.9, 44.3], [28.2, 45.4], [29.6, 45.2]]],
  ['', null, [[4.7, 47.6], [3.9, 48.3], [2.35, 48.85], [1.1, 49.4], [0.2, 49.4]]],
  ['', null, [[4.0, 45.0], [3.0, 47.0], [1.9, 47.9], [0.1, 47.3], [-2.1, 47.3]]],
  ['', null, [[7.0, 46.3], [4.8, 45.7], [4.7, 44.0], [4.7, 43.4]]],
  ['易北河', [10.6, 52.9], [[15.5, 50.5], [14.1, 50.6], [12.9, 51.6], [11.7, 52.4], [10.0, 53.5], [8.9, 53.9]]],
  ['', null, [[18.0, 50.1], [17.0, 51.1], [15.0, 52.1], [14.6, 53.0], [14.4, 53.7]]],
  ['維斯瓦河', [19.6, 53.2], [[19.0, 49.9], [20.6, 50.2], [21.9, 51.2], [21.0, 52.3], [18.8, 52.9], [18.8, 54.3]]],
  ['聶伯河', [33.6, 47.9], [[32.0, 54.8], [30.4, 53.9], [30.6, 52.3], [30.5, 50.4], [32.6, 49.3], [35.1, 48.4], [34.6, 47.4], [32.6, 46.6]]],
  ['窩瓦河', [43.2, 56.9], [[33.5, 57.0], [36.0, 56.8], [38.5, 58.0], [41.0, 57.6], [44.0, 56.3], [48.0, 55.8]]],
  ['', null, [[48.5, 53.5], [46.0, 51.5], [44.5, 48.7], [46.3, 47.8], [48.0, 46.2]]],
  ['頓河', [40.8, 50.6], [[39.0, 53.0], [39.2, 51.5], [41.5, 50.0], [43.5, 49.0], [42.0, 47.6], [39.4, 47.2]]],
  ['', null, [[-1.6, 41.8], [0.3, 41.3], [0.8, 40.7]]], ['', null, [[-3.0, 40.2], [-5.5, 39.8], [-8.0, 39.4], [-9.1, 38.8]]],
  ['', null, [[7.7, 45.0], [10.0, 45.0], [12.4, 45.0]]], ['', null, [[31.2, 29.5], [31.2, 30.2], [30.4, 31.4]]],
];
const MOUNTAINS = [[6.9, 45.6, 46, 36], [8.4, 46.6, 50, 40], [10.4, 46.9, 50, 38], [12.8, 47.1, 44, 32], [-0.4, 42.7, 46, 32], [1.4, 42.6, 40, 28], [23.6, 47.7, 44, 32], [25.2, 45.7, 46, 32], [22.0, 49.2, 38, 26],
  [42.8, 43.1, 54, 42], [45.6, 42.7, 46, 36], [40.3, 43.8, 40, 30], [19.6, 42.9, 36, 26], [13.4, 42.4, 30, 22], [-3.6, 37.2, 38, 26], [31.0, 37.1, 44, 28], [36.5, 37.9, 42, 28], [8.0, 60.8, 46, 34], [14.6, 61.3, 40, 28], [-4.4, 57.1, 34, 24], [2.8, 45.1, 32, 22]]
  .map(([l, b, w, h]) => [...pt([l, b]).map(Math.round), w, h]);
const cities = Object.fromEntries(require('./cities.js').map(([id, l, b, dx, dy]) => [id, [Math.round(X(l) + (dx || 0)), Math.round(Y(b) + (dy || 0))]]));
const names = Object.keys(cities);
for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
  const a = cities[names[i]], b = cities[names[j]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (d < 34) console.log('太近', names[i], names[j], d.toFixed(0));
}
const body = `  const ISLANDS = [\n${land.map((p) => `    { pts: ${JSON.stringify(p)} },`).join('\n')}\n  ];\n`
  + `  const LAKES = [\n${lakes.map((p) => `    ${JSON.stringify(p)},`).join('\n')}\n  ]; // 內海與湖泊（裏海等）\n`
  + `  const RIVERS = [\n${RIVERS.map(([n, l, p]) => `    { name: '${n}',${l ? ` label: ${line([l]).slice(1, -1)},` : ''} pts: ${line(p)} },`).join('\n')}\n  ];\n`
  + `  const MOUNTAINS = ${JSON.stringify(MOUNTAINS)};\n`
  + `  const SEA_LABELS = ${JSON.stringify([['大西洋', -9.3, 46, 20], ['北海', 3.4, 56, 16], ['地中海', 17.6, 34.6, 20], ['波羅的海', 19, 57.2, 11], ['黑海', 35, 43.2, 15]].map(([n, l, b, z]) => [n, ...pt([l, b]).map(Math.round), z]))};\n`;
fs.writeFileSync(path.join(root, 'core/terrain.txt'), body);
fs.writeFileSync(path.join(root, 'core/js/geo.js'), `/* 歐洲城市在地圖上的座標（1000×720），由 tools/build_map.js 產生，不要手改 */\n(function (TK) { TK.GEO = ${JSON.stringify(cities)}; })(globalThis.TK = globalThis.TK || {});\n`);
console.log('陸塊', land.length, '湖', lakes.length, '點', land.reduce((a, r) => a + r.length, 0), '大小', (body.length / 1024).toFixed(0) + 'KB');

// ---------- 太平洋（二戰的中途島劇本）：寫進 ww2/pacific_geo.js ----------
(function pacific() {
  // 經度以 0～360 計（舊金山＝237.6）；西太平洋島嶼多，經度方向放大，往東逐漸縮小
  const L0 = 97, L1 = 243.5, B0 = -39, B1 = 58, d2 = (l) => 5 + 4 / (1 + Math.exp((l - 176) / 7)), c2 = [0];
  for (let i = 0; i < N; i++) c2.push(c2[i] + d2(L0 + (i + 0.5) * (L1 - L0) / N));
  const x = (l) => { const t = (l - L0) / (L1 - L0) * N; if (t <= 0) return t * d2(L0) / c2[N] * 1000; if (t >= N) return 1000 + (t - N) * d2(L1) / c2[N] * 1000; const i = Math.floor(t); return (c2[i] + (c2[i + 1] - c2[i]) * (t - i)) / c2[N] * 1000; };
  const q = ([l, b]) => [x(l), (B1 - b) / (B1 - B0) * 720];
  const isle = [], inner = [];
  for (const f of geo.features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const shift of [0, 360]) poly.forEach((ring, i) => {
    // 跨 180 度經線的島（例：斐濟）經度會從 180 跳到 -180，先接成連續的
    let last = null;
    const line = ring.map(([l, b]) => { if (last !== null) l += Math.round((last - l) / 360) * 360; last = l; return [l, b]; });
    let r = clip(line.map(([l, b]) => q([l + shift, b])));
    if (r.length < 4 || area(r) < 3) return;
    const half = Math.floor(r.length / 2);
    r = simplify(r.slice(0, half + 1), 1).slice(0, -1).concat(simplify(r.slice(half).concat([r[0]]), 1).slice(0, -1));
    (i ? inner : isle).push(r.map((p) => [Math.round(p[0]), Math.round(p[1])]));
  });
  isle.sort((a, b) => area(b) - area(a));
  const pts = Object.fromEntries(require('./cities_pacific.js').map(([id, l, b, dx, dy]) => [id, [Math.round(q([l, b])[0] + (dx || 0)), Math.round(q([l, b])[1] + (dy || 0))]]));
  const list = Object.entries(pts);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d = Math.hypot(list[i][1][0] - list[j][1][0], list[i][1][1] - list[j][1][1]); if (d < 48) console.log('太近', list[i][0], list[j][0], d.toFixed(0)); }
  // 太小而被省略的島：在城的位置補一個小島
  for (const [, [cx, cy]] of list) if (!isle.some((r) => r.some(([a, b]) => Math.hypot(a - cx, b - cy) < 13))) isle.push(Array.from({ length: 9 }, (_, k) => [Math.round(cx + Math.cos(k * 0.7) * (k % 2 ? 9 : 7)), Math.round(cy + 6 + Math.sin(k * 0.7) * (k % 2 ? 5 : 6))]));
  const hills = [[138.2, 36.0, 40, 30], [143, 43.3, 26, 20], [121, 23.8, 18, 16], [121.5, 17, 22, 18], [115.8, 2.5, 40, 26], [139, -4.2, 52, 28], [145, -6.4, 40, 26], [149.2, -36, 34, 24], [146, -20, 34, 20], [102, 0.3, 24, 26], [240.5, 41, 40, 34], [237, 50, 44, 36], [160, 56, 30, 34], [107.5, 14, 26, 30], [102, 27, 40, 34], [172, -43, 20, 24]].map(([l, b, w, h]) => [...q([l, b]).map(Math.round), w, h]).filter((m) => m[1] < 760);
  const labels = [['北太平洋', 197, 40, 24], ['南太平洋', 190, -16, 22], ['珊瑚海', 154.5, -15.5, 12], ['菲律賓海', 133, 17.5, 13], ['南海', 113.5, 13, 12], ['白令海', 178, 55.5, 14], ['日本海', 134.5, 40, 9]].map(([n, l, b, z]) => [n, ...q([l, b]).map(Math.round), z]);
  const out = `/* 太平洋地圖的地形與島嶼座標（1000×720），由 europe/tools/build_map.js 依 Natural Earth（公有領域）產生，不要手改 */
(function (TK) {
  const LAND = [\n${isle.map((p) => `    ${JSON.stringify(p)},`).join('\n')}\n  ].map((pts) => ({ pts }));
  TK.PACIFIC = { at: ${JSON.stringify(pts)},
    shape: { LAND, LAKES: ${JSON.stringify(inner)}, RIVERS: [], MOUNTAINS: ${JSON.stringify(hills)}, SEA_LABELS: ${JSON.stringify(labels)} } };
})(globalThis.TK = globalThis.TK || {});
`;
  fs.mkdirSync(path.join(root, 'ww2'), { recursive: true });
  fs.writeFileSync(path.join(root, 'ww2/pacific_geo.js'), out);
  console.log('太平洋：陸塊', isle.length, '大小', (out.length / 1024).toFixed(0) + 'KB');
})();
