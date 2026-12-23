/* 大地圖：底圖快取山水與疆界，選城時只需重畫道路、城池與標記。
 * 世界座標 1000×720，畫布以 2 至 3 倍解析度繪製。地形為本作原創。 */
(function (TK) {
  'use strict';

  const COAST = [[923, -100], [930, -10], [950, 70], [985, 150], [952, 228], [990, 296], [958, 352], [978, 420], [938, 472], [962, 525], [992, 596], [958, 655], [985, 730], [1000, 820]];
  const RIVERS = [
    { name: '黃河', label: [432, 279], pts: [[-10, 252], [60, 238], [120, 232], [180, 244], [230, 262], [290, 276], [330, 284], [380, 298], [430, 310], [470, 312], [520, 295], [560, 270], [610, 252], [660, 242], [700, 238], [750, 250], [790, 258], [840, 252], [900, 242], [940, 230], [960, 222]] },
    { name: '長江', label: [252, 626], pts: [[-10, 492], [40, 515], [100, 530], [150, 548], [210, 568], [270, 590], [330, 594], [380, 592], [430, 598], [480, 606], [520, 612], [570, 606], [610, 598], [660, 584], [720, 560], [760, 554], [800, 552], [860, 548], [920, 550], [975, 552]] },
    { name: '', pts: [[330, 450], [390, 480], [450, 520], [520, 545], [600, 568]] },
    { name: '', pts: [[498, 338], [566, 370], [640, 410]] },
  ];
  // 山腳位置、山勢寬高。山脈沿空白處延伸，給城名和要道留白。
  const MOUNTAINS = [
    [58, 133, 147, 69], [169, 114, 125, 47], [277, 145, 172, 80], [346, 180, 111, 44],
    [490, 84, 120, 33], [615, 148, 97, 68], [719, 93, 91, 39], [474, 226, 112, 50],
    [399, 276, 130, 43], [578, 252, 74, 32], [99, 325, 159, 60],
    [292, 407, 115, 46], [413, 420, 137, 42], [232, 495, 132, 67], [260, 526, 95, 32],
    [61, 474, 168, 82], [97, 564, 146, 50], [65, 663, 146, 61], [306, 701, 184, 71],
    [449, 698, 77, 32], [803, 657, 139, 57], [899, 466, 98, 45], [887, 207, 104, 55],
  ];
  const PAPER = '#f3e6c6', INK = '#362b21', GOLD = '#ffe096';
  const FONT = '"Kai", "Body", "Kaiti TC", "DFKai-SB", serif';

  // 姓氏（印章、旗號用）：複姓取兩字，其餘取第一個字
  const COMPOUND = ['夏侯', '諸葛', '司馬', '太史', '公孫', '皇甫', '令狐', '歐陽', '上官', '淳于', '東方', '慕容', '尉遲'];
  TK.surname = (n) => (!n ? '' : COMPOUND.find((x) => n.startsWith(x)) || n.slice(0, 1));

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
  function gradient(g, y, end, ...colors) {
    const paint = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => paint.addColorStop(i / (colors.length - 1), c));
    return paint;
  }
  function paint(g, path, fill, line, width = 1) {
    if (fill) { g.fillStyle = fill; g.fill(path); }
    if (line) { g.lineWidth = width; g.strokeStyle = line; g.stroke(path); }
  }
  function circle(x, y, r) {
    const p = new Path2D();
    p.arc(x, y, r, 0, 2 * Math.PI);
    return p;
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

  // 以兩城的中垂線裁切城域。與原先格網相同，只著色距最近城 125 以內的土地。
  const REACH = 125;
  function territory(g, cities, color) {
    const borders = new Path2D(), provinces = new Path2D();
    // 在相同位置套用相同起伏，兩側疆界才能吻合。
    const bend = (x, y) => [
      x + 6 * Math.sin(y / 21 + x / 32) + 2 * Math.sin(y / 6 - x / 11),
      y + 6 * Math.cos(x / 23 - y / 34) + 2 * Math.cos(x / 7 + y / 9),
    ];
    for (const c of cities) {
      if (!c.owner) continue;
      let points = Array.from({ length: 72 }, (_, i) => {
        const t = i * Math.PI / 36;
        return [c.x + REACH * Math.cos(t), c.y + REACH * Math.sin(t)];
      });
      for (const other of cities) {
        const dx = other.x - c.x, dy = other.y - c.y;
        if (c === other || Math.hypot(dx, dy) >= REACH * 2) continue;
        const side = ([x, y]) => dx * (x - c.x - dx / 2) + dy * (y - c.y - dy / 2);
        const clipped = [];
        let a = points[points.length - 1];
        for (const b of points) {
          const u = side(a), v = side(b);
          if ((u > 0) !== (v > 0)) {
            const k = u / (u - v);
            clipped.push([a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]);
          }
          if (v <= 0) clipped.push(b);
          a = b;
        }
        points = clipped;
      }
      const area = new Path2D();
      let a = points[points.length - 1];
      area.moveTo(...bend(...a));
      for (const b of points) {
        const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        const dist = Math.hypot(c.x - x, c.y - y);
        const same = cities.some(o => o !== c && o.owner === c.owner && Math.abs(Math.hypot(o.x - x, o.y - y) - dist) < 0.01);
        const line = same ? provinces : borders;
        line.moveTo(...bend(...a));
        const steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 3);
        for (let i = 1; i <= steps; i++) {
          const pt = bend(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps);
          area.lineTo(...pt); line.lineTo(...pt);
        }
        a = b;
      }
      const fc = color(c.owner);
      const wash = g.createRadialGradient(c.x, c.y, 5, c.x, c.y, REACH);
      wash.addColorStop(0, rgba(fc, .43)); wash.addColorStop(1, rgba(fc, .21));
      paint(g, area, wash);
    }
    paint(g, provinces, null, '#76543448', 1.2);
    paint(g, borders, null, '#fffae3c9', 4.2);
    paint(g, borders, null, '#634929c4', 1.45);
  }

  // 四季配色（#42）：依遊戲月份換地面、林木、水色；冬季山頂積雪、北方覆雪
  const SEASONS = {
    spring: { ground: ['#e4d9aa', '#fcf7e2', '#e8f0c8', '#cbdfae'], tree: [62, 118, 66], dots: 1100, bloom: ['#f4aabd', '#f8c7d2', '#ee93ab'], water: ['#5c9a9b', '#a6d0bd', '#538d92'], river: ['#3d7f86', '#7fb8b2'] },
    summer: { ground: ['#bfc287', '#e2ecb8', '#b3d492', '#86b278'], tree: [18, 70, 36], water: ['#4b8ea2', '#90c7c7', '#447f96'], river: ['#2f7487', '#6db1bb'] },
    autumn: { ground: ['#e2bd82', '#f8e6bd', '#ecd09c', '#d3ae78'], tree: [120, 70, 32], leaves: ['#c9572e', '#dc9a2b', '#b8401f', '#e0b23c'], dots: 700, water: ['#62908f', '#abc5b0', '#58878a'], river: ['#3f7a7e', '#86b2ab'] },
    winter: { ground: ['#d6cfbd', '#f2efe7', '#e4e6e0', '#ccd3cf'], tree: [38, 60, 56], water: ['#7a9ea6', '#c6dad8', '#6d939a'], river: ['#6f9aa1', '#c7dfde'], snow: true },
  };
  const seasonOf = (month) => ['spring', 'summer', 'autumn', 'winter'][Math.floor(((month || 1) - 1) / 3)] || 'spring';
  let SEA = SEASONS.spring;

  // 遠山、近景岩壁與松林。亂數只決定筆觸，與遊戲的亂數分離。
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
    for (const [x, y] of [[193, 169], [274, 244], [182, 394], [372, 493], [425, 533], [618, 51],
      [746, 370], [787, 441], [787, 521], [916, 373], [741, 694], [140, 684]]) grove(x, y, 12, 15);
  }

  function water(g, rand) {
    const coast = curve(COAST);
    coast.lineTo(1200, 850); coast.lineTo(1200, -120); coast.closePath();
    paint(g, coast, gradient(g, 0, 720, ...SEA.water), '#fff3cd', 6);
    g.save(); g.clip(coast);
    paint(g, coast, null, '#d4e4c680', 32);
    paint(g, coast, null, '#fffeebaa', 10);
    for (let i = 0; i < 300; i++) {
      const x = 920 + rand() * 115, y = -50 + rand() * 820;
      paint(g, curve([[x, y], [x + 6, y - 2], [x + 12, y], [x + 18, y - 1]]), null, '#fffce675', 1);
    }
    g.restore();
    paint(g, coast, null, '#4e6f66', 1.5);
    for (const river of RIVERS) {
      const path = curve(river.pts), k = river.name ? 1 : .48;
      paint(g, path, null, '#927a4644', 14 * k);
      paint(g, path, null, '#fff4ca', 11 * k);
      paint(g, path, null, SEA.river[0], 8 * k);
      paint(g, path, null, SEA.river[1], 5 * k);
      g.setLineDash([13, 4, 3, 17, 9, 19]);
      paint(g, path, null, '#e8ffea', 1.3 * k);
      g.setLineDash([]);
      if (river.name) {
        g.font = 'bold 21px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.strokeStyle = PAPER; g.lineWidth = 4; g.strokeText(river.name, ...river.label);
        g.fillStyle = '#305e69'; g.fillText(river.name, ...river.label);
      }
    }
    // 東海帆影
    g.save(); g.translate(975, 475);
    paint(g, new Path2D('M-15 0 Q0 4 14 -1 L8 5 H-9 Z M-2 0 V-29 M7 0 V-19'), '#683e28', INK);
    paint(g, new Path2D('M-2 -27 Q-16 -19 -13 -3 L-2 -5 Z M7 -18 Q15 -12 13 -4 L7 -4 Z'), '#fff3c8', '#795632');
    paint(g, new Path2D('M-2 -29 L-11 -30 L-2 -25'), '#a44029');
    g.restore();
  }

  let layerCache;
  function landscape(cities, color, season) {
    const { W, H, s, ox, oy } = view;
    const key = [W, H, season, ...cities.map(c => [c.x, c.y, c.owner, c.owner && color(c.owner)])].join('|');
    if (layerCache && layerCache.key === key) return layerCache.canvas;
    const canvas = layerCache ? layerCache.canvas : document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    SEA = SEASONS[season] || SEASONS.spring;
    let seed = 190;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    g.setTransform(s, 0, 0, s, ox, oy);
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = gradient(g, 0, 720, ...SEA.ground);
    g.fillRect(-ox / s, -oy / s, W / s, H / s);
    for (let i = 0; i < 220; i++) {
      const x = rand() * 1000, y = rand() * 720, r = 20 + rand() * 74;
      const cloud = g.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, i % 2 ? '#fffbe269' : '#77653424'); cloud.addColorStop(1, '#eee7b600');
      g.fillStyle = cloud; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    territory(g, cities, color);
    mountains(g, rand);
    water(g, rand);
    seasonal(g, rand);
    // 紙紋和卷邊只疊在地景，城名保持清晰。
    for (let i = 0; i < 23000; i++) {
      g.fillStyle = i % 2 ? '#fff8db52' : '#513a1b1c';
      g.fillRect(rand() * 1000, rand() * 720, .5 + rand() * 2, .85);
    }
    const edge = g.createRadialGradient(500, 360, 343, 500, 360, 628);
    edge.addColorStop(0, '#71401900'); edge.addColorStop(1, '#6f401e4d');
    g.fillStyle = edge; g.fillRect(-ox / s, -oy / s, W / s, H / s);
    layerCache = { key, canvas };
    return canvas;
  }

  // 季節點綴：冬季北方覆雪、春季飄花、秋季落葉（畫在地景層，城名不受影響）
  function seasonal(g, rand) {
    if (SEA.snow) {
      const wash = g.createLinearGradient(0, 0, 0, 470);
      wash.addColorStop(0, 'rgba(255,255,255,.42)'); wash.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = wash; g.fillRect(0, -40, 930, 510);
      for (let i = 0; i < 2600; i++) {
        const x = rand() * 930, y = Math.pow(rand(), 1.6) * 560;
        g.fillStyle = 'rgba(255,255,255,' + (.45 + rand() * .5) + ')';
        g.fillRect(x, y, .8 + rand() * 1.6, .8 + rand() * 1.2);
      }
    }
    const dots = SEA.bloom || SEA.leaves;
    if (dots) {
      for (let i = 0; i < (SEA.dots || 520); i++) {
        g.fillStyle = dots[Math.floor(rand() * dots.length)];
        g.globalAlpha = .35 + rand() * .45;
        g.beginPath(); g.ellipse(rand() * 920, rand() * 720, 1 + rand() * 1.6, .6 + rand() * .9, rand() * 3, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  function roads(g, state, opts) {
    const normal = new Path2D(), connected = new Path2D(), attack = new Path2D();
    for (const [a, b] of state.roads) {
      const from = state.cities[a], to = state.cities[b];
      const next = opts.selected === a ? b : opts.selected === b ? a : null;
      const path = !next ? normal : opts.targets.includes(next) ? attack : connected;
      const dx = to.x - from.x, dy = to.y - from.y;
      path.moveTo(from.x, from.y);
      path.quadraticCurveTo(from.x + dx / 2 - dy * .12, from.y + dy / 2 + dx * .12, to.x, to.y);
    }
    paint(g, normal, null, '#ffefcaaf', 4);
    g.setLineDash([4, 4]); paint(g, normal, null, '#6b4a31c7', 1.8); g.setLineDash([]);
    for (const [path, ink] of [[connected, '#81501a'], [attack, '#a4311a']]) {
      paint(g, path, null, '#fff1b4', 7);
      paint(g, path, null, ink, 4);
      g.setLineDash([3, 8]); paint(g, path, null, '#ffdb74', 2); g.setLineDash([]);
    }
  }

  // 關隘：城樓兩側接上依山而建的城牆與敵樓
  const rampart = new Path2D('M-37 13 V-1 H-34 V-5 H-30 V-2 H-27 V-5 H-23 V13 Z M37 13 V-1 H34 V-5 H30 V-2 H27 V-5 H23 V13 Z');
  function ramparts(g) {
    paint(g, new Path2D('M-23 13 V3 H-14 V13 Z M23 13 V3 H14 V13 Z'), '#a58d6c', INK, 1.2);
    paint(g, rampart, gradient(g, -5, 13, '#dcc49a', '#7d694f'), INK, 1.3);
    paint(g, new Path2D('M-30 4 V8 M30 4 V8'), null, INK, 2);
  }
  // 城門、城垛及起翹的屋簷。君主駐城多一層樓。
  const wall = new Path2D('M-21 13 L-18 -4 H-14 V-1 H-10 V-4 H10 V-1 H14 V-4 H18 L21 13 Z');
  const tiles = new Path2D('M-15 -11 Q-8 -10 -4 -17 H4 Q8 -10 15 -11 Q11 -7 0 -8 Q-11 -7 -15 -11 Z');
  const gate = new Path2D('M-5 13 V7 A5 5 0 0 1 5 7 V13 Z');
  const banner = new Path2D('M14 -34 Q24 -38 35 -34 V-13 Q24 -17 14 -13 Z');
  const swords = new Path2D('M-7 7 L7 -7 M-7 -7 L7 7 M-7 2 L-2 7 M2 7 L7 2');
  function castle(g, fc, capital) {
    g.fillStyle = '#47321e55'; g.beginPath(); g.ellipse(0, 13, 24, 4, 0, 0, 7); g.fill();
    for (let i = 0; i <= (capital ? 1 : 0); i++) {
      g.save();
      if (i) { g.translate(0, -10); g.scale(.73, .85); }
      g.fillStyle = INK; g.fillRect(-9, -10, 18, 10);
      g.fillStyle = '#ffd98b';
      for (const x of [-7, -2, 3]) g.fillRect(x, -7, 3.5, 4);
      paint(g, tiles, gradient(g, -17, -8, fc || '#8c8071', fc ? darken(fc, .64) : '#4a4338'), INK, 1.5);
      paint(g, new Path2D('M-14 -11 Q0 -7 14 -11'), null, capital ? GOLD : '#fbe8c2', 1);
      g.restore();
    }
    paint(g, wall, gradient(g, 0, 13, '#eed7ac', '#8c765b'), INK, 1.4);
    paint(g, new Path2D('M-17 3 H17 M-19 8 H18 M-12 3 V8 M12 3 V8 M-15 8 V13 M15 8 V13'), null, '#5d422976');
    paint(g, gate, '#30241d', '#ffefc0', 1.2);
  }
  function badge(g, x, y, text) {
    g.save(); g.translate(x, y);
    paint(g, circle(0, 0, 12), text ? '#ffcf63' : '#ae3620', '#612618', 1.5);
    paint(g, circle(0, 0, 10.5), null, '#fff2ba');
    if (text) {
      g.fillStyle = '#612b13'; g.font = 'bold 15px ' + FONT; g.fillText(text, 0, .5);
    } else paint(g, swords, null, '#fffbe0', 2.5);
    g.restore();
  }

  function city(g, c, state, opts, capital, compact) {
    const fc = c.owner && opts.color(c.owner), mine = fc && c.owner === opts.player;
    const selected = c.id === opts.selected, hovered = c.id === opts.hovered;
    g.save(); g.translate(c.x, c.y);
    if (selected || hovered) {
      paint(g, circle(0, 0, 31), selected ? '#fff4b69e' : '#fff9dfaa', selected ? '#834917' : '#fffce0', 5);
      if (selected) {
        paint(g, circle(0, 0, 31), null, opts.blink ? '#fff9b1' : '#ffcb47', 3.5);
        const pointer = c.y < 80 ? 'M-42 -7 V7 L-32 0 Z' : 'M-7 -42 H7 L0 -32 Z';
        paint(g, new Path2D(pointer), GOLD, '#6c4013', 1.8);
      }
    }
    if ((TK.PASSES || []).includes(c.id)) ramparts(g);
    castle(g, fc, fc && capital);
    if (fc) {
      const surname = TK.surname(state.factions[c.owner].ruler);
      g.save();
      // 直向版的城名較高，旗頂要讓出上方名牌的位置。
      if (compact) g.translate(0, 9);
      paint(g, new Path2D('M14 -36 V-4'), null, INK, 2.5);
      paint(g, circle(14, -36, 2.4), GOLD, INK);
      paint(g, banner, darken(fc, .28), '#ffedbd', 1.5);
      paint(g, new Path2D('M15 -32 Q24 -35 34 -32'), null, fc, 3);
      g.fillStyle = '#fffae7'; g.font = 'bold ' + (surname.length > 1 ? 10 : 15) + 'px ' + FONT;
      g.fillText(surname, 24.5, -23);
      g.restore();
    }
    const emperor = state.emperor && !state.emperor.abdicated && state.emperor.city === c.id;
    if (emperor) badge(g, -22, compact ? -16 : -22, '天');
    if (opts.targets.includes(c.id)) badge(g, emperor ? -40 : -21, emperor ? 1 : compact ? -16 : -21);

    // 小螢幕優先保留城名的可讀性，名牌的實際範圍同時用於點選。
    const fontSize = compact ? 24 : 17;
    g.font = 'bold ' + fontSize + 'px ' + FONT;
    const width = g.measureText(c.name).width + (compact ? 8 : 16), h = fontSize + 6;
    const x = -width / 2, y = 15;
    const plate = new Path2D();
    plate.roundRect(x, y, width, h, 4);
    const bg = fc ? gradient(g, y, y + h, darken(fc, .34), darken(fc, .63)) : '#fff1cf';
    paint(g, plate, bg, selected || mine ? '#743f12' : '#644a34', selected || mine ? 5 : 1.4);
    if (selected || mine) paint(g, plate, null, '#ffda70', 3);
    g.fillStyle = fc ? '#fffbea' : INK; g.fillText(c.name, 0, y + h / 2 + .4);
    view.labels.set(c.id, [c.x + x, c.y + y, width, h]);
    g.restore();
  }

  function legend(g, state, opts, compact) {
    const alive = Object.values(state.factions).filter(f => f.alive);
    if (!alive.length) return;
    g.save();
    const size = compact ? 23 : 16;
    g.font = 'bold ' + size + 'px ' + FONT;
    const names = alive.map(f => compact || alive.length > 11 ? f.name.replace(/軍$/, '') : f.name);
    const widths = names.map(name => g.measureText(name).width + size + 15);
    const total = widths.reduce((a, b) => a + b, 12);
    g.translate(9, 5 - view.oy / view.s);
    g.scale(Math.min(1, 960 / total), compact && total > 750 ? .85 : 1);
    const bar = new Path2D();
    bar.roundRect(0, 0, total, size + 13, 5);
    paint(g, bar, '#382e24ed', '#ffdfa0', 1.5);
    let x = 10;
    alive.forEach((f, i) => {
      const r = size * .4, y = (size + 13) / 2;
      g.save(); g.translate(x + r, y); g.rotate(Math.PI / 4);
      g.fillStyle = f.color; g.fillRect(-r, -r, 2 * r, 2 * r);
      g.strokeStyle = '#fff0bd'; g.lineWidth = 1.2; g.strokeRect(-r, -r, 2 * r, 2 * r); g.restore();
      g.textAlign = 'left'; g.fillStyle = f.id === opts.player ? GOLD : '#fff4db';
      g.fillText(names[i], x + size + 4, y + .5);
      x += widths[i];
    });
    g.restore();
  }

  function render(canvas, state, opts) {
    const r = canvas.getBoundingClientRect();
    const compact = r.width < 625;
    const dpr = compact ? Math.min(3, Math.max(2, window.devicePixelRatio)) : 2;
    const W = Math.max(400, Math.round((r.width || 838) * dpr)), H = Math.max(300, Math.round((r.height || 592) * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const s = Math.min(W / 1000, H / 720);
    view = { s, ox: (W - 1000 * s) / 2, oy: (H - 720 * s) / 2, W, H, labels: new Map() };
    const g = canvas.getContext('2d'), cities = Object.values(state.cities);
    g.drawImage(landscape(cities, opts.color, opts.season || seasonOf(state.month)), 0, 0);
    g.save();
    g.setTransform(s, 0, 0, s, view.ox, view.oy);
    g.lineJoin = g.lineCap = 'round';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (opts.showRoads !== false) roads(g, state, opts);
    const capitals = new Set(Object.values(state.generals).filter(v => v.ruler && v.status === 'active').map(v => v.city));
    for (const c of cities) city(g, c, state, opts, capitals.has(c.id), compact);
    if (opts.legend !== false) legend(g, state, opts, compact);
    g.restore();
  }

  function cityAt(state, canvas, clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const x = (clientX - r.left) * canvas.width / r.width, y = (clientY - r.top) * canvas.height / r.height;
    const wx = (x - view.ox) / view.s, wy = (y - view.oy) / view.s;
    if (view.labels) {
      for (const [id, [lx, ly, w, h]] of view.labels) {
        if (wx >= lx && wx <= lx + w && wy >= ly && wy <= ly + h) return id;
      }
    }
    let best = null, bd = 30 * Math.max(0.8, view.s);
    for (const c of Object.values(state.cities)) {
      const [cx, cy] = P([c.x, c.y + 4]);
      const d = Math.hypot(cx - x, cy - y);
      if (d < bd) { bd = d; best = c.id; }
    }
    return best;
  }

  // 地圖座標 → 螢幕座標（CSS px，position: fixed 用）
  function toScreen(canvas, x, y) {
    const r = canvas.getBoundingClientRect();
    const [px, py] = P([x, y]);
    return [r.left + px * r.width / canvas.width, r.top + py * r.height / canvas.height];
  }

  TK.MapView = { render, cityAt, toScreen, seasonOf };
})(globalThis.TK = globalThis.TK || {});
