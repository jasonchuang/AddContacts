// 依經緯度產生各款自己的地圖（蒙古、俄羅斯）：海岸線、河流、湖泊取自 Natural Earth（公有領域），城市與地圖範圍寫在 tools/regions_<遊戲>.js。
// 用法：ATLAS=<land-50m.json> TOPO=<topojson-client.js> NE=<放 ne_10m_rivers_lake_centerlines.geojson、ne_10m_lakes.geojson 的資料夾> node europe/tools/build_regions.js <遊戲>
// 輸出：<遊戲>/geo_<遊戲>.js，內容是 TK.GEO2 = { 地圖代號: { at: { 城: [x, y] }, shape } }，座標為 1000×720
'use strict';
const fs = require('fs'), path = require('path');
const game = process.argv[2], root = path.join(__dirname, '..'), conf = require(`./regions_${game}.js`);
const topo = require(path.resolve(process.env.TOPO)), atlas = JSON.parse(fs.readFileSync(process.env.ATLAS, 'utf8'));
const ne = (f) => JSON.parse(fs.readFileSync(path.join(process.env.NE, f + '.geojson'), 'utf8')).features.filter((x) => x.geometry && x.geometry.coordinates);
const land = topo.feature(atlas, atlas.objects.land).features, rivers = ne('ne_10m_rivers_lake_centerlines'), lakes = ne('ne_10m_lakes');
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []), lines = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);
// 裁切到畫面外一圈，避免多邊形太大
const BOX = [-40, -60, 1040, 800], N = 600;
function clip(ring) {
  let out = ring;
  for (const [ax, bi, dir] of [[0, 0, 1], [1, 1, 1], [0, 2, -1], [1, 3, -1]]) {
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
const round = (r) => r.map((p) => [Math.round(p[0]), Math.round(p[1])]);
const ringOf = (r, eps) => { const h = Math.floor(r.length / 2); return round(simplify(r.slice(0, h + 1), eps).slice(0, -1).concat(simplify(r.slice(h).concat([r[0]]), eps).slice(0, -1))); };

function region(key, o) {
  // dens：經度方向的疏密（城市密的地方放大），沒寫就是等距
  const dens = o.dens || (() => 1), w = o.L1 - o.L0, c = [0];
  for (let i = 0; i < N; i++) c.push(c[i] + dens(o.L0 + (i + 0.5) * w / N));
  const x = (l) => { const t = (l - o.L0) / w * N; if (t <= 0) return t * dens(o.L0) / c[N] * 1000; if (t >= N) return 1000 + (t - N) * dens(o.L1) / c[N] * 1000; const i = Math.floor(t); return (c[i] + (c[i + 1] - c[i]) * (t - i)) / c[N] * 1000; };
  const fix = (l) => (o.L1 > 180 && l < o.L0 - 60 ? l + 360 : l); // 跨過 180 度的地圖
  const q = ([l, b]) => [x(fix(l)), (o.B1 - b) / (o.B1 - o.B0) * 720];
  const LAND = [], LAKES = [], RIVERS = [], eps = o.eps || 1.1;
  for (const f of land) for (const poly of polys(f.geometry)) poly.forEach((ring, i) => {
    const r = clip(ring.map(q));
    if (r.length >= 4 && area(r) >= (o.min || 14)) (i ? LAKES : LAND).push(ringOf(r, eps));
  });
  LAND.sort((a, b) => area(b) - area(a));
  for (const f of lakes) if ((o.lakes || []).includes(f.properties.name)) for (const poly of polys(f.geometry)) { const r = clip(poly[0].map(q)); if (r.length > 3 && area(r) > 6) LAKES.push(ringOf(r, 0.6)); }
  for (const g of o.shores || []) { const r = clip(g.map(q)); if (r.length > 3) LAKES.push(round(r)); } // 手繪的湖岸：現代已經縮小或消失的湖（例：鹹海）
  const near = ([a, b]) => a > -40 && a < 1040 && b > -40 && b < 760;
  // rivers：[Natural Earth 的名字（空白分隔用 |）, 標示的名字, 標示的經緯度, 範圍 [西, 東, 南, 北]] 或 { pts } 手繪河道（例：金代改道後的黃河）
  for (const rv of o.rivers || []) {
    const label = rv[2] ? round([q(rv[2])])[0] : undefined, parts = [];
    if (Array.isArray(rv[0])) parts.push(rv[0].map(q));
    else for (const f of rivers) if (rv[0].split('|').includes(f.properties.name)) for (const l of lines(f.geometry)) {
      let run = [];
      const flush = () => { if (run.length > 1) parts.push(run); run = []; };
      for (const p of l) { const B = rv[3]; if (B && (p[0] < B[0] || p[0] > B[1] || p[1] < B[2] || p[1] > B[3])) { flush(); continue; } const z = q(p); if (near(z)) run.push(z); else flush(); }
      flush();
    }
    // 首尾相接的線段併成一條
    for (let again = true; again;) { again = false; for (let i = 0; i < parts.length && !again; i++) for (let j = 0; j < parts.length && !again; j++) if (i !== j) { const a = parts[i][parts[i].length - 1], b = parts[j][0]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5) { parts[i] = parts[i].concat(parts[j].slice(1)); parts.splice(j, 1); again = true; } } }
    const kept = parts.map((p) => round(simplify(p, 0.9))).filter((p) => p.length > 1 && Math.hypot(Math.max(...p.map((a) => a[0])) - Math.min(...p.map((a) => a[0])), Math.max(...p.map((a) => a[1])) - Math.min(...p.map((a) => a[1]))) > 14).sort((a, b) => b.length - a.length);
    if (!kept.length) console.log('沒有找到河流', key, rv[0]);
    kept.forEach((pts, i) => RIVERS.push(Object.assign({ name: i ? '' : rv[1] || '' }, label && !i ? { label } : {}, { pts })));
  }
  const at = Object.fromEntries(o.cities.map(([id, l, b, dx, dy]) => [id, [Math.round(q([l, b])[0] + (dx || 0)), Math.round(q([l, b])[1] + (dy || 0))]])), list = Object.entries(at);
  for (const [n, [a, b]] of list) if (a < 26 || a > 974 || b < 34 || b > 680) console.log('太靠邊', key, n, a, b);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d = Math.hypot(list[i][1][0] - list[j][1][0], list[i][1][1] - list[j][1][1]); if (d < 36) console.log('太近', key, list[i][0], list[j][0], d.toFixed(0)); }
  return { at, shape: { LAND: LAND.map((pts) => ({ pts })), LAKES, RIVERS, MOUNTAINS: (o.hills || []).map(([l, b, a, h]) => [...round([q([l, b])])[0], a, h]), SEA_LABELS: (o.labels || []).map(([n, l, b, z]) => [n, ...round([q([l, b])])[0], z]) } };
}
const out = Object.fromEntries(Object.entries(conf).map(([k, o]) => [k, region(k, o)]));
const js = `/* 地圖的地形與城市座標（1000×720），由 europe/tools/build_regions.js 依 Natural Earth（公有領域）產生，不要手改 */\n(function (TK) {\n  TK.GEO2 = {\n${Object.entries(out).map(([k, v]) => `    ${k}: ${JSON.stringify(v)},`).join('\n')}\n  };\n})(globalThis.TK = globalThis.TK || {});\n`;
fs.mkdirSync(path.join(root, game), { recursive: true });
fs.writeFileSync(path.join(root, game, `geo_${game}.js`), js);
for (const [k, v] of Object.entries(out)) console.log(k, '城', Object.keys(v.at).length, '陸塊', v.shape.LAND.length, '湖', v.shape.LAKES.length, '河', v.shape.RIVERS.length);
console.log('大小', (js.length / 1024).toFixed(0) + 'KB');
