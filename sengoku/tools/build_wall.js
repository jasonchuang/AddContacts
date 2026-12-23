// 戰場右側的城：石垣、白牆長塀與隅櫓，用 SVG 畫好再轉成透明 PNG（完好／破損兩張）。
// 執行：NODE_PATH=$(npm root -g) node sengoku/tools/build_wall.js
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const W = 700, H = 800;
function rng(seed) { return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; }
function draw(broken) {
  const r = rng(77);
  const ink = '#2b221c', o = [];
  const p = (d, f, w = 4) => o.push(`<path d="${d}" fill="${f}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"/>`);
  // 石垣：左緣向內彎（扇之勾配）
  const left = (y) => 60 + 120 * Math.pow((800 - y) / 330, 1.0) * (1.25 - (800 - y) / 1320);
  let d = 'M60 800'; for (let y = 800; y >= 470; y -= 30) d += ` L${left(y)} ${y}`;
  o.push(`<clipPath id="c"><path d="${d} L700 470 V800 Z"/></clipPath>`);
  p(`${d} L700 470 V800 Z`, '#8a857a', 6);
  o.push('<g clip-path="url(#c)">');
  for (let y = 470, k = 0; y < 800; y += 42, k++) for (let x = 40 - (k % 2) * 30; x < 700;) {
    const w = 52 + r() * 50, c = ['#a19b8e', '#8e887b', '#7c766b', '#aea99c', '#948c7c'][Math.floor(r() * 5)], j = () => r() * 7;
    o.push(`<path d="M${x + 3 + j()} ${y + 3 + j()} L${x + w - 3 - j()} ${y + 2 + j()} L${x + w - 2 - j()} ${y + 38 - j()} L${x + 4 + j()} ${y + 39 - j()} Z" fill="${c}" stroke="#57524a" stroke-width="3" stroke-linejoin="round"/><path d="M${x + 10} ${y + 9} H${x + w - 16}" stroke="#fff" stroke-width="3" opacity=".22"/>`);
    x += w;
  }
  o.push('<linearGradient id="s" x2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#1c1712" stop-opacity=".45"/></linearGradient><rect y="470" width="700" height="330" fill="url(#s)"/></g>');
  // 屋瓦
  const roof = (x0, x1, y, h, over, inset) => {
    p(`M${x0 - over} ${y} Q${x0 - over * 0.2} ${y - h * 0.25} ${x0 + inset} ${y - h} H${x1 - inset} Q${x1 + over * 0.2} ${y - h * 0.25} ${x1 + over} ${y} L${x1 + over - 6} ${y + 13} H${x0 - over + 6} Z`, '#43505c', 5);
    const n = Math.round((x1 - x0) / 24);
    for (let i = 0; i <= n; i++) { const t = i / n; o.push(`<path d="M${x0 + inset + (x1 - x0 - 2 * inset) * t} ${y - h + 6} L${x0 - over * 0.8 + (x1 - x0 + over * 1.6) * t} ${y - 2}" stroke="#6d7c88" stroke-width="4" opacity=".75"/>`); }
    o.push(`<path d="M${x0 - over + 6} ${y + 6} H${x1 + over - 6}" stroke="#d9cfb8" stroke-width="6" stroke-dasharray="9 7"/>`);
  };
  const wall = (x0, x1, y0, y1) => {
    p(`M${x0} ${y1} V${y0} H${x1} V${y1} Z`, '#f3ecdc', 5);
    p(`M${x0} ${y1} V${y1 - (y1 - y0) * 0.42} H${x1} V${y1} Z`, '#4b3a2e', 4); // 下見板
    for (let y = y1 - (y1 - y0) * 0.42 + 13; y < y1; y += 13) o.push(`<path d="M${x0} ${y} H${x1}" stroke="#2b1f18" stroke-width="2.5"/>`);
  };
  const win = (x, y, w, h) => { p(`M${x} ${y} h${w} v${h} h${-w} Z`, '#241c18', 3); for (let i = 1; i < 5; i++) o.push(`<path d="M${x + (w * i) / 5} ${y} v${h}" stroke="#e8dfca" stroke-width="5"/>`); };
  // 長塀
  wall(520, 720, 392, 474); roof(520, 740, 392, 28, 16, 6);
  for (const x of [560, 610, 660]) p(`M${x} 412 h16 v18 h-16 Z`, '#241c18', 3);
  // 旗桿（守軍的旗由遊戲疊上去）
  if (!broken) o.push(`<path d="M212 8 V330" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><path d="M212 8 V330" stroke="#8a6a44" stroke-width="5" stroke-linecap="round"/>`);
  // 隅櫓：兩層
  wall(196, 520, 340, 474); win(240, 356, 58, 40); win(330, 356, 58, 40); win(420, 356, 58, 40);
  if (!broken) {
    roof(196, 520, 340, 58, 46, 30);
    wall(248, 468, 190, 286); win(282, 204, 56, 34); win(378, 204, 56, 34);
    roof(248, 468, 190, 44, 44, 40);
    p('M296 150 Q330 142 358 84 Q386 142 420 150 Z', '#4b5966', 5); p('M330 144 Q350 130 358 108 Q366 130 386 144 Z', '#f3ecdc', 3);
    for (const [x, k] of [[288, 1], [428, -1]]) o.push(`<path d="M${x} 148 q${-14 * k} -22 ${4 * k} -38 q${2 * k} 14 ${12 * k} 16" fill="none" stroke="#d9a640" stroke-width="9" stroke-linecap="round"/>`);
  } else {
    // 破損：上層燒毀剩梁柱，屋簷塌陷、牆面焦黑
    p('M150 346 Q190 326 226 286 L330 300 L350 340 L300 356 Z', '#3a444d', 5); p('M400 352 L430 296 L500 288 Q530 326 566 346 Z', '#3a444d', 5);
    for (const [a, b, c, e] of [[262, 300, 256, 196], [330, 300, 340, 172], [400, 300, 404, 214], [462, 296, 470, 186], [250, 232, 420, 214], [330, 182, 474, 204]]) o.push(`<path d="M${a} ${b} L${c} ${e}" stroke="${ink}" stroke-width="17" stroke-linecap="round"/><path d="M${a} ${b} L${c} ${e}" stroke="#4a3426" stroke-width="10" stroke-linecap="round"/>`);
    o.push('<path d="M300 474 Q310 400 360 380 Q420 390 424 474 Z" fill="#17110e"/><path d="M200 420 Q240 340 300 342 L290 470 H200 Z M430 344 Q500 350 516 430 V470 H440 Z" fill="#1c1411" opacity=".45"/>');
    for (const [x, y, k] of [[352, 306, 1], [436, 300, 0.7], [600, 392, 0.75]]) o.push(`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-38 10 Q-46 -36 -12 -62 Q-10 -36 4 -44 Q2 -92 22 -112 Q24 -70 42 -48 Q56 -14 36 10 Z" fill="#e8622a"/><path d="M-20 10 Q-22 -20 2 -34 Q6 -58 16 -66 Q18 -30 26 -18 Q30 0 20 10 Z" fill="#ffc652"/></g>`);
    for (let i = 0; i < 9; i++) o.push(`<circle cx="${330 + r() * 160}" cy="${150 - r() * 130}" r="${26 + r() * 30}" fill="#3b3734" opacity=".28"/>`);
    p('M150 800 L170 752 L214 740 L232 770 L276 760 L300 800 Z', '#7c766b', 4);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o.join('')}</svg>`;
}
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: W, height: H } });
  for (const [name, broken] of [['wall', false], ['wall_damaged', true]]) {
    await pg.setContent(`<body style="margin:0">${draw(broken)}</body>`);
    await pg.screenshot({ path: path.join(__dirname, '..', 'scenes', name + '.png'), omitBackground: true });
  }
  await b.close();
  console.log('已產生 scenes/wall.png、wall_damaged.png');
})();
