/* 地圖：紙底、海洋與島嶼、勢力領土、河流、山脈、道路（海路為藍色）、城池與名牌。
 * 世界座標 1000×720，畫布以 2 倍解析度繪製。地形為本作原創。 */
(function (TK) {
  'use strict';

  // 海岸線（由朝鮮東岸往南，繞過朝鮮半島、遼東半島、渤海、山東半島，沿東南海岸到廣西）：
  // 線的行進方向右手邊是陸地（左上側為大陸），另一側是海
  const COAST = [[1010, -200], [985, 0], [950, 100], [928, 170], [918, 240], [914, 310], [908, 358], [892, 388], [866, 384], [840, 376],
    [818, 368], [808, 346], [810, 318], [816, 295], [802, 268], [792, 244], [778, 220], [770, 190], [762, 166], [732, 160], [702, 172],
    [672, 190], [650, 202], [636, 214], [624, 204], [628, 184], [640, 160], [634, 142], [612, 132], [588, 136], [562, 146], [538, 156],
    [516, 168], [496, 182], [480, 198], [478, 216], [492, 222], [518, 210], [548, 198], [574, 200], [590, 214], [575, 232], [552, 244],
    [532, 262], [520, 286], [528, 312], [548, 336], [566, 360], [570, 384], [562, 412], [552, 442], [540, 482], [528, 512], [516, 544],
    [496, 572], [470, 600], [432, 624], [392, 640], [352, 652], [312, 662], [282, 678], [260, 705], [230, 718], [150, 740], [-50, 780], [-200, 900]];
  // 島嶼：日本九州、本州西端、對馬、台灣、海南、皮島
  const ISLANDS = [
    { name: 'kyushu', pts: [[930, 436], [968, 428], [1000, 440], [1010, 540], [972, 560], [946, 520], [936, 480], [926, 456]] },
    { name: 'honshu', pts: [[990, 425], [1030, 380], [1060, 360], [1070, 440], [1012, 432]] },
    { pts: [[904, 396], [918, 392], [922, 420], [908, 428]] },
    { name: 'taiwan', pts: [[566, 582], [586, 596], [582, 640], [566, 684], [548, 672], [540, 630], [550, 600]] },
    { pts: [[300, 700], [332, 694], [338, 716], [304, 724]] },
    { pts: [[733, 168], [750, 166], [753, 180], [736, 183]] },
  ];
  const RIVERS = [
    { name: '黃河', label: [262, 178], pts: [[120, 270], [190, 250], [236, 210], [252, 160], [288, 150], [300, 210], [302, 272], [345, 282], [400, 272], [440, 252], [478, 218]] },
    { name: '長江', label: [240, 418], pts: [[50, 440], [110, 428], [170, 442], [250, 412], [312, 402], [372, 412], [420, 388], [470, 370], [520, 360], [566, 360]] },
    { name: '', pts: [[690, 20], [672, 80], [650, 120], [634, 142]] },   // 遼河
    { name: '', pts: [[836, 108], [800, 138], [764, 164]] },             // 鴨綠江
    { name: '', pts: [[300, 330], [370, 326], [430, 332], [490, 318]] }, // 淮河
  ];
  // 山脈（x, 山腳 y, 寬, 高）：長白山、燕山、陰山、太行、秦嶺、大巴、雲貴、南嶺、武夷、朝鮮山地、九州
  const MOUNTAINS = [
    [850, 130, 50, 36], [430, 112, 46, 30], [300, 84, 50, 30], [362, 210, 40, 34], [250, 345, 60, 36], [200, 380, 40, 28],
    [112, 505, 50, 34], [310, 560, 50, 30], [462, 505, 40, 28], [882, 250, 40, 30], [972, 500, 30, 22],
  ];
  // 海面文字
  const SEA_LABELS = [['渤海', 528, 186, 13], ['黃海', 660, 300, 20], ['東海', 660, 480, 20], ['日本海', 970, 250, 15], ['南海', 430, 690, 18]];
  const PAPER = '#efe5cf', INK = '#1f1a14', INK2 = '#3b332a', RIVER = '61,134,166', GOLD = '#b8892c', RED = '#b23a2c';
  const FONT = '"Kai", "Body", "Kaiti TC", "DFKai-SB", serif';

  // 姓氏（印章、旗號用）：複姓取兩字，其餘取第一個字
  const COMPOUND = ['夏侯', '諸葛', '司馬', '太史', '公孫', '皇甫', '令狐', '歐陽', '上官', '淳于', '東方', '慕容', '尉遲'];
  // 帝王與宗室：旗號用國號或家號（避免「萬」「崇」這類年號字）
  const SEAL = { 萬曆帝: '明', 天啟帝: '明', 崇禎帝: '明', 朱由崧: '明', 朱聿鍵: '明', 朱由榔: '明', 宣祖: '李', 光海君: '李', 仁祖: '李',
    努爾哈赤: '金', 皇太極: '金', 多爾袞: '清', 福臨: '清', 康熙帝: '清', 豐臣秀吉: '豐', 宇喜多秀家: '豐' };
  TK.surname = (n) => (!n ? '' : SEAL[n] || COMPOUND.find((x) => n.startsWith(x)) || n.slice(0, 1));

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function darken(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - k))).join(',')})`;
  }

  let view = { s: 1, ox: 0, oy: 0, W: 0, H: 0 };
  const cam = { z: 1, cx: null, cy: null };
  const ZMIN = 1, ZMAX = 2.6;
  // 以畫面上一點為中心縮放（clientX/Y 為滑鼠或兩指中心）；沒有給點就以畫面中央縮放
  function zoomBy(canvas, f, clientX, clientY) {
    const z = Math.min(ZMAX, Math.max(ZMIN, cam.z * f));
    if (z === cam.z) return false;
    if (clientX !== undefined && view.s) {
      const r = canvas.getBoundingClientRect();
      const x = (clientX - r.left) * canvas.width / r.width, y = (clientY - r.top) * canvas.height / r.height;
      const wx = (x - view.ox) / view.s, wy = (y - view.oy) / view.s;
      const s2 = view.base * z;
      cam.cx = wx - (x - view.W / 2) / s2;
      cam.cy = wy - (y - view.H / 2) / s2;
    }
    cam.z = z;
    return true;
  }
  // 拖曳：dx、dy 為螢幕上的位移（CSS 像素）
  function panBy(canvas, dx, dy) {
    const r = canvas.getBoundingClientRect();
    const k = canvas.width / (r.width || 1) / (view.s || 1);
    if (cam.cx === null) return;
    cam.cx -= dx * k; cam.cy -= dy * k;
  }
  function resetView() { cam.z = 1; cam.cx = null; cam.cy = null; }
  const zoomLevel = () => cam.z;
  const P = (p) => [view.ox + p[0] * view.s, view.oy + p[1] * view.s];

  function smooth(ctx, pts) { ctx.beginPath(); smoothSub(ctx, pts); }
  // 不另開路徑：把一段平滑曲線加到目前的路徑（多個島嶼合成同一個路徑時用）
  function smoothSub(ctx, pts) {
    const q = pts.map(P);
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 0; i < q.length - 1; i++) {
      const p0 = q[Math.max(i - 1, 0)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(i + 2, q.length - 1)];
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
  }

  // opts: {selected, hovered, targets, blink, color(fid), legend, player}
  function render(canvas, state, opts) {
    const r = canvas.getBoundingClientRect();
    const dpr = 2;
    const W = Math.max(400, Math.round((r.width || 838) * dpr)), H = Math.max(300, Math.round((r.height || 592) * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    // 世界座標 1000×720，上下各留一點邊（下方多留，避免最下排城名被切掉）
    const base = Math.min(W / 1000, H / 795);
    // 鏡頭：縮放 cam.z（1＝全圖），中心 cam.cx、cam.cy（世界座標）；捲動不會超出地圖範圍
    const s = base * cam.z;
    const halfW = W / 2 / s, halfH = H / 2 / s;
    const defCy = (H / 2 - ((H - 795 * base) / 2 + 12 * base)) / base;
    if (cam.cx === null) { cam.cx = 500; cam.cy = defCy; }
    const clampC = (v, lo, hi, half, def) => (hi - lo <= half * 2 ? def : Math.min(hi - half, Math.max(lo + half, v)));
    cam.cx = clampC(cam.cx, -20, 1020, halfW, 500);
    cam.cy = clampC(cam.cy, -45, 790, halfH, defCy);
    view = { s, base, ox: W / 2 - cam.cx * s, oy: H / 2 - cam.cy * s, W, H };
    const ctx = canvas.getContext('2d');
    const color = opts.color;
    const cities = Object.values(state.cities);
    const byId = state.cities;

    // 陸地路徑：大陸（海岸線左上側）＋各島嶼
    const landPath = () => {
      ctx.beginPath();
      smooth(ctx, COAST); ctx.lineTo(...P([-200, -200])); ctx.closePath();
      for (const isl of ISLANDS) { smoothSub(ctx, isl.pts); ctx.closePath(); }
    };
    ctx.fillStyle = '#9fb6b4';
    ctx.fillRect(0, 0, W, H);
    landPath();
    ctx.fillStyle = PAPER; ctx.fill();

    // 勢力領土：同一勢力相鄰（有道路相連）的城，領土連成一整片，只畫在陸地上。
    // 先在離屏畫布上用不透明色畫出聯集，再一次以半透明疊上去，重疊處才不會變深。
    const owners = [...new Set(cities.map((c) => c.owner).filter(Boolean))];
    const off = render.off || (render.off = document.createElement('canvas'));
    off.width = canvas.width; off.height = canvas.height;
    const o = off.getContext('2d');
    const sea = new Set((TK.WORLD.SEA || []).map(([a, b]) => a + '|' + b));
    ctx.save();
    landPath(); ctx.clip();
    for (const fid of owners) {
      const col = color(fid);
      o.clearRect(0, 0, off.width, off.height);
      o.fillStyle = col; o.strokeStyle = col; o.lineCap = 'round'; o.lineJoin = 'round';
      const mine = cities.filter((c) => c.owner === fid);
      for (const c of mine) { const [x, y] = P([c.x, c.y]); o.beginPath(); o.arc(x, y, 46 * s, 0, 7); o.fill(); }
      o.lineWidth = 80 * s;
      for (const [a, b] of state.roads) {
        if (sea.has(a + '|' + b)) continue;
        const A = byId[a], B = byId[b];
        if (A.owner === fid && B.owner === fid) { o.beginPath(); o.moveTo(...P([A.x, A.y])); o.lineTo(...P([B.x, B.y])); o.stroke(); }
      }
      ctx.globalAlpha = 0.13;
      if ('filter' in ctx) ctx.filter = 'blur(10px)';
      ctx.drawImage(off, 0, 0);
      ctx.filter = 'none';
      ctx.globalAlpha = 0.24;
      ctx.drawImage(off, 0, 0);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // 海岸線與島嶼輪廓
    ctx.strokeStyle = 'rgba(41,36,26,.55)';
    smooth(ctx, COAST); ctx.lineWidth = 2.5 * s + 1; ctx.stroke();
    for (const isl of ISLANDS) { smooth(ctx, isl.pts); ctx.closePath(); ctx.lineWidth = (isl.name ? 2.2 : 1.4) * s + 1; ctx.stroke(); }
    // 浪花與海面文字
    ctx.strokeStyle = 'rgba(61,89,96,.45)'; ctx.lineWidth = 1.2 * s;
    for (let i = 0; i < 14; i++) {
      const [x, y] = P([640 + ((i * 37) % 60), 250 + i * 22]);
      ctx.beginPath(); ctx.arc(x + 6 * s, y, 6 * s, Math.PI, 2 * Math.PI); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [t, x0, y0, fs] of SEA_LABELS) {
      const [x, y] = P([x0, y0]);
      ctx.font = `${Math.round(fs * s + 5)}px ${FONT}`; ctx.fillStyle = 'rgba(40,74,84,.55)';
      ctx.fillText(t.split('').join(' '), x, y);
    }

    // 河流
    for (const rv of RIVERS) {
      const main = !!rv.name;
      for (const [st, w] of [[`rgba(${RIVER},.25)`, main ? 16 : 7], [`rgba(${RIVER},.9)`, main ? 5 : 2.6], ['rgba(199,230,240,.9)', main ? 1.4 : 0.8]]) {
        smooth(ctx, rv.pts); ctx.strokeStyle = st; ctx.lineWidth = w * s; ctx.stroke();
      }
      if (main && rv.label) {
        const [x, y] = P(rv.label);
        ctx.font = `bold ${Math.round(22 * s + 6)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 6; ctx.strokeStyle = PAPER; ctx.strokeText(rv.name, x, y);
        ctx.fillStyle = '#2c6f8c'; ctx.fillText(rv.name, x, y);
      }
    }

    // 山脈
    for (const [x, y, w, hh] of MOUNTAINS) {
      for (const [k, f] of [[-0.32, 0.65], [0, 1], [0.3, 0.72]]) {
        const px = x + w * k, ph = hh * f, pw = w * 0.45;
        const a = P([px - pw, y]), t = P([px, y - ph]), b = P([px + pw, y]);
        ctx.fillStyle = 'rgba(92,82,69,.38)'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...t); ctx.lineTo(...b); ctx.fill();
        ctx.fillStyle = 'rgba(51,43,36,.22)'; ctx.beginPath(); ctx.moveTo(...t); ctx.lineTo(...b); ctx.lineTo(...P([px + pw * 0.1, y])); ctx.fill();
        ctx.fillStyle = 'rgba(245,237,217,.85)'; ctx.beginPath(); ctx.moveTo(...P([px - pw * 0.25, y - ph * 0.72])); ctx.lineTo(...t); ctx.lineTo(...P([px + pw * 0.25, y - ph * 0.72])); ctx.fill();
        ctx.strokeStyle = 'rgba(41,33,26,.5)'; ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...t); ctx.lineTo(...b); ctx.stroke();
      }
    }

    // 道路
    ctx.setLineDash([2 * s, 6 * s + 2]);
    ctx.lineCap = 'butt';
    for (const [a, b] of state.roads) {
      const isSea = sea.has(a + '|' + b);
      ctx.strokeStyle = isSea ? 'rgba(38,92,128,.55)' : 'rgba(107,90,69,.6)'; ctx.lineWidth = (isSea ? 2.4 : 2) * s;
      ctx.beginPath(); ctx.moveTo(...P([byId[a].x, byId[a].y])); ctx.lineTo(...P([byId[b].x, byId[b].y])); ctx.stroke();
    }
    ctx.setLineDash([]);

    // 城市
    const S2 = Math.max(0.8, base * Math.min(cam.z, 1.35)); // 放大時城池圖示只略為變大，城與城之間拉開
    const rulerCity = {};
    for (const g of Object.values(state.generals)) if (g.ruler && g.status === 'active') rulerCity[g.city] = true;
    for (const c of cities) {
      const [x, y] = P([c.x, c.y]);
      const fc = c.owner ? color(c.owner) : '#a39a8a';
      const ink = c.owner ? darken(fc, 0.55) : '#7d756a';
      const Q = (dx, dy) => [x + dx * S2, y + dy * S2];
      if (c.id === opts.hovered) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(x, y, 26 * S2, 0, 7); ctx.fill(); }
      if (c.id === opts.selected) {
        ctx.strokeStyle = opts.blink ? RED : '#e0604c'; ctx.lineWidth = 3 * S2;
        ctx.beginPath(); ctx.arc(x, y, 30 * S2, 0, 7); ctx.stroke();
      }
      // 城池剪影
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(...Q(-19, 13)); ctx.lineTo(...Q(-16, -1)); ctx.lineTo(...Q(16, -1)); ctx.lineTo(...Q(19, 13)); ctx.fill();
      for (const bx of [-16, -8, 4, 12]) ctx.fillRect(...Q(bx, -5), 4 * S2, 4 * S2);
      ctx.fillRect(...Q(-8, -12), 16 * S2, 9 * S2);
      ctx.beginPath(); ctx.moveTo(...Q(-15, -11)); ctx.lineTo(...Q(0, -19)); ctx.lineTo(...Q(15, -11)); ctx.fill();
      if (rulerCity[c.id] && c.owner) {
        ctx.fillRect(...Q(-5, -25), 10 * S2, 7 * S2);
        ctx.beginPath(); ctx.moveTo(...Q(-11, -24)); ctx.lineTo(...Q(0, -31)); ctx.lineTo(...Q(11, -24)); ctx.fill();
      }
      ctx.fillStyle = PAPER; ctx.fillRect(...Q(-4, 6), 8 * S2, 7 * S2);
      // 勢力印章
      if (c.owner) {
        const [sx, sy] = Q(13, -33);
        ctx.fillStyle = fc; ctx.fillRect(sx, sy, 18 * S2, 18 * S2);
        ctx.strokeStyle = 'rgba(245,237,217,.95)'; ctx.lineWidth = 1.2 * S2; ctx.strokeRect(sx + 2 * S2, sy + 2 * S2, 14 * S2, 14 * S2);
        const ruler = state.factions[c.owner].ruler;
        const sn = TK.surname(ruler);
        ctx.fillStyle = '#f6eedb'; ctx.font = `bold ${Math.round((sn.length > 1 ? 7.5 : 12) * S2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sn, sx + 9 * S2, sy + 9.5 * S2);
      }
      // 名牌
      ctx.font = `bold ${Math.round(15 * S2)}px ${FONT}`;
      const w = ctx.measureText(c.name).width + 14 * S2;
      const [px, py] = Q(0, 17);
      const mine = c.owner && c.owner === opts.player;
      ctx.fillStyle = c.owner ? fc : 'rgba(242,235,214,.95)';
      ctx.fillRect(px - w / 2, py, w, 22 * S2);
      ctx.strokeStyle = mine ? GOLD : c.owner ? 'rgba(245,237,217,.95)' : '#7d756a';
      ctx.lineWidth = (mine ? 2.5 : 1) * S2;
      ctx.strokeRect(px - w / 2, py, w, 22 * S2);
      ctx.fillStyle = c.owner ? '#fcf7ea' : INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.name, px, py + 11.5 * S2);
      // 可進攻目標
      if (opts.targets.includes(c.id)) {
        const [tx, ty] = Q(0, -44);
        ctx.strokeStyle = opts.blink ? RED : '#e0604c'; ctx.lineWidth = 3.5 * S2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx - 7 * S2, ty - 7 * S2); ctx.lineTo(tx + 7 * S2, ty + 7 * S2);
        ctx.moveTo(tx + 7 * S2, ty - 7 * S2); ctx.lineTo(tx - 7 * S2, ty + 7 * S2); ctx.stroke();
      }
    }

    // 圖例
    if (opts.legend !== false) {
      // 左上角圖例（加紙底，避免蓋住城名）
      const alive = Object.values(state.factions).filter((f) => f.alive);
      ctx.font = `${Math.round(14 * 2)}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const total = alive.reduce((a, f) => a + 46 + ctx.measureText(f.name).width, 0);
      ctx.fillStyle = 'rgba(248,241,223,.85)'; ctx.fillRect(10, 10, total + 22, 50);
      ctx.strokeStyle = 'rgba(59,51,42,.3)'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, total + 22, 50);
      let lx = 12 * 2;
      const ly = 10 + 42;
      for (const f of alive) {
        if (!f.alive) continue;
        ctx.fillStyle = f.color; ctx.fillRect(lx, ly - 22, 22, 22);
        ctx.fillStyle = f.id === opts.player ? '#8a2a1f' : INK2;
        ctx.fillText(f.name, lx + 30, ly - 3);
        lx += 46 + ctx.measureText(f.name).width;
      }
    }
  }

  function cityAt(state, canvas, clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const x = (clientX - r.left) * canvas.width / r.width, y = (clientY - r.top) * canvas.height / r.height;
    let best = null, bd = 30 * Math.max(0.8, view.s);
    for (const c of Object.values(state.cities)) {
      const [cx, cy] = P([c.x, c.y + 4]);
      const d = Math.hypot(cx - x, cy - y);
      if (d < bd) { bd = d; best = c.id; }
    }
    return best;
  }

  TK.MapView = { render, cityAt, zoomBy, panBy, resetView, zoomLevel };
})(globalThis.TK = globalThis.TK || {});
