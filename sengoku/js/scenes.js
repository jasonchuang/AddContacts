/* 事件場景背景：全部以 SVG 程式繪製的原創插圖（1280×800）。
 * 種類：hall 宮殿、camp 軍營、garden 桃園、cottage 草廬、field 原野、river 江上、fire 火攻、night 夜營、rain 暴雨洪水、castle 城下。
 * 若 art/scenes/<種類>.jpg 之後有外部插圖，可在 build 時以 TK.SCENE_FILES 覆蓋。 */
(function (TK) {
  'use strict';
  const W = 1280, H = 800;

  // 簡單的可重現亂數，讓同一種場景每次長得一樣
  function rng(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

  const sky = (id, top, bottom) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

  function mountains(r, y, color, n, hmin, hmax) {
    let d = `M0 ${H} L0 ${y}`;
    const step = W / n;
    for (let i = 0; i <= n; i++) {
      const x = i * step;
      d += ` L${x - step / 2} ${y - (hmin + r() * (hmax - hmin))} L${x} ${y - r() * hmin * 0.4}`;
    }
    return `<path d="${d} L${W} ${H} Z" fill="${color}"/>`;
  }
  function clouds(r, n, color, ymax) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = 40 + r() * ymax, w = 120 + r() * 220;
      s += `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${18 + r() * 16}" fill="${color}" opacity="${0.35 + r() * 0.35}"/>`;
    }
    return s;
  }
  function banner(x, y, color, ch, h) {
    h = h || 200;
    return `<g><rect x="${x - 3}" y="${y}" width="6" height="${h + 120}" fill="#5e3b20"/><path d="M${x + 3} ${y + 8} h70 v${h * 0.55} l-35 -18 l-35 18 Z" fill="${color}" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`
      + (ch ? `<text x="${x + 38}" y="${y + 8 + h * 0.3}" font-size="40" text-anchor="middle" fill="#fff" font-family="Kai, serif">${ch}</text>` : '') + `</g>`;
  }
  function tent(x, y, s, color) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-90 0 L0 -110 L90 0 Z" fill="${color}" stroke="#5a4a32" stroke-width="3"/><path d="M-20 0 L0 -60 L20 0 Z" fill="#3a2a1e"/><line x1="0" y1="-110" x2="0" y2="-140" stroke="#5e3b20" stroke-width="4"/><path d="M0 -140 l30 8 l-30 8 Z" fill="#c0392b"/></g>`;
  }
  function wall(y, color) {
    let s = `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${color}"/>`;
    for (let x = 0; x < W; x += 48) s += `<rect x="${x}" y="${y - 22}" width="30" height="24" fill="${color}"/>`;
    for (let yy = y + 30; yy < H; yy += 34) s += `<line x1="0" y1="${yy}" x2="${W}" y2="${yy}" stroke="rgba(0,0,0,.15)" stroke-width="2"/>`;
    return s;
  }
  function blossoms(r, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * 520, rr = 4 + r() * 7;
      s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${r() < 0.5 ? '#f7b6c8' : '#fbd3df'}" opacity="${0.6 + r() * 0.4}"/>`;
    }
    return s;
  }
  function waves(y, color, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const yy = y + i * 34;
      s += `<path d="M0 ${yy} q40 -14 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" fill="none" stroke="${color}" stroke-width="3" opacity="${0.5 - i * 0.05}"/>`;
    }
    return s;
  }
  function boat(x, y, s, sail) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-120 0 Q0 40 120 0 L100 30 Q0 50 -100 30 Z" fill="#6b4423" stroke="#3a2412" stroke-width="3"/><line x1="0" y1="0" x2="0" y2="-170" stroke="#3a2412" stroke-width="6"/><path d="M5 -160 Q70 -100 5 -30 Z" fill="${sail}" stroke="#5a4a32" stroke-width="2"/></g>`;
  }
  function flames(r, n, y0) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, h = 80 + r() * 200, w = 30 + r() * 50, y = y0 + r() * 120;
      s += `<path d="M${x - w} ${y} Q${x - w * 0.4} ${y - h * 0.5} ${x} ${y - h} Q${x + w * 0.4} ${y - h * 0.5} ${x + w} ${y} Z" fill="${r() < 0.5 ? '#ff7a1a' : '#ffb02e'}" opacity="${0.6 + r() * 0.35}"/>`;
    }
    return s;
  }
  function rain(r, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * (W + 200), y = r() * H;
      s += `<line x1="${x}" y1="${y}" x2="${x - 18}" y2="${y + 46}" stroke="#cfdbe6" stroke-width="2" opacity=".55"/>`;
    }
    return s;
  }
  function pillars(color) {
    let s = '';
    for (const x of [140, 420, 860, 1140]) s += `<rect x="${x - 26}" y="120" width="52" height="560" fill="${color}" stroke="#5a1a12" stroke-width="3"/><rect x="${x - 40}" y="660" width="80" height="30" fill="#8a6a3a"/>`;
    return s;
  }

  const SCENES = {
    // 御殿：榻榻米、金地屏風、掛軸與紙拉門
    hall() {
      const r = rng(5);
      let mats = '', pine = '', shoji = '';
      for (let i = -9; i <= 9; i++) mats += `<path d="M${640 + i * 78} 520 L${640 + i * 190} 800" stroke="#5c6a3c" stroke-width="5"/>`;
      for (const y of [560, 625, 715]) mats += `<path d="M0 ${y} H${W}" stroke="#5c6a3c" stroke-width="4" opacity=".8"/>`;
      for (let i = 0; i < 26; i++) pine += `<ellipse cx="${420 + r() * 440}" cy="${215 + r() * 120}" rx="${26 + r() * 34}" ry="${9 + r() * 8}" fill="${r() < 0.5 ? '#2f5a3a' : '#3f7048'}"/>`;
      for (const x0 of [20, 1040]) for (let i = 0; i < 2; i++) {
        shoji += `<rect x="${x0 + i * 112}" y="130" width="108" height="390" fill="#f3e9cf" stroke="#3a2618" stroke-width="7"/>`;
        for (let j = 1; j < 7; j++) shoji += `<path d="M${x0 + i * 112} ${130 + j * 56} h108" stroke="#6a4a30" stroke-width="3"/>`;
        for (let j = 1; j < 3; j++) shoji += `<path d="M${x0 + i * 112 + j * 36} 130 v390" stroke="#6a4a30" stroke-width="3"/>`;
      }
      return `<defs>${sky('g', '#2c1d14', '#5a3a24')}<linearGradient id="gold" x2="1" y2="1"><stop stop-color="#a87a2a"/><stop offset=".5" stop-color="#ecc866"/><stop offset="1" stop-color="#b58432"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/><rect x="0" y="96" width="${W}" height="18" fill="#2a1a10"/><rect x="0" y="0" width="${W}" height="70" fill="#1f140d"/>
        <rect x="300" y="130" width="680" height="390" fill="url(#gold)"/>${pine}<path d="M640 520 Q600 420 660 340 Q700 290 640 230 M655 350 Q560 320 500 290 M665 330 Q770 320 810 270" stroke="#4a3020" stroke-width="20" fill="none" stroke-linecap="round"/>
        ${[300, 470, 640, 810, 980].map((x) => `<path d="M${x} 126 V524" stroke="#2a1a10" stroke-width="8"/>`).join('')}${shoji}
        <rect x="0" y="520" width="${W}" height="280" fill="#a9a864"/>${mats}<path d="M0 520 H${W}" stroke="#2a1a10" stroke-width="10"/>
        <ellipse cx="640" cy="400" rx="520" ry="260" fill="#ffd98a" opacity=".12"/><rect y="640" width="${W}" height="160" fill="#1d130c" opacity=".35"/>`;
    },
    // 陣所：陣幕、長旗與篝火
    camp() {
      const r = rng(7);
      const flag = (x, y, h, c) => `<path d="M${x} ${y} V${y - h} h${h * 0.22}" stroke="#3a2618" stroke-width="6" fill="none"/><path d="M${x} ${y - h} h${h * 0.22} l-3 ${h * 0.62} q${-h * 0.1} 12 ${-h * 0.22 + 3} 0 Z" fill="${c}"/><circle cx="${x + h * 0.11}" cy="${y - h * 0.84}" r="${h * 0.06}" fill="#231a16"/>`;
      let flags = '', drape = '';
      for (let i = 0; i < 15; i++) flags += flag(30 + i * 88 + r() * 20, 500 + r() * 30, 190 + r() * 90, ['#7a4aa0', '#e8dcc0', '#7a4aa0'][i % 3]);
      for (let i = 0; i < 9; i++) drape += `<path d="M${i * 160 - 20} 430 q80 34 160 0 V600 q-80 18 -160 0 Z" fill="${i % 2 ? '#efe6d2' : '#e4d8be'}" stroke="#6a5a48" stroke-width="3"/>${i % 2 ? `<circle cx="${i * 160 + 60}" cy="522" r="36" fill="none" stroke="#4a2f66" stroke-width="11"/><path d="M${i * 160 + 30} 522 h60 M${i * 160 + 30} 508 h60 M${i * 160 + 30} 536 h60" stroke="#4a2f66" stroke-width="7"/>` : ''}`;
      return `<defs>${sky('g', '#8fb6cf', '#f4e2ba')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 6, '#fff', 200)}
        ${mountains(r, 470, '#7f9a94', 8, 70, 170)}<rect x="0" y="470" width="${W}" height="330" fill="#b9a56c"/>${flags}${drape}
        <rect x="0" y="600" width="${W}" height="200" fill="#a08a56"/><rect x="0" y="690" width="${W}" height="110" fill="#6f5e3a" opacity=".6"/>`;
    },
    garden() {
      const r = rng(11);
      return `<defs>${sky('g', '#bfe0f2', '#fdf2e6')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 5, '#fff', 160)}
        ${mountains(r, 520, '#9cc0a0', 9, 40, 120)}<rect x="0" y="520" width="${W}" height="280" fill="#9cc47a"/>
        <path d="M120 800 Q160 520 120 300 M120 420 Q40 380 10 300 M120 380 Q220 330 260 260" stroke="#6a4a2a" stroke-width="22" fill="none" stroke-linecap="round"/>
        <path d="M1160 800 Q1120 540 1170 320 M1160 440 Q1250 400 1280 330 M1160 400 Q1060 340 1020 280" stroke="#6a4a2a" stroke-width="22" fill="none" stroke-linecap="round"/>
        ${blossoms(r, 220)}<ellipse cx="640" cy="690" rx="230" ry="40" fill="#7a5a3a"/><rect x="560" y="610" width="160" height="70" rx="10" fill="#8a6a3a"/>`;
    },
    cottage() {
      const r = rng(13);
      return `<defs>${sky('g', '#d6e6ee', '#f6f2ea')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>
        ${mountains(r, 500, '#b8c8c8', 7, 120, 260)}${mountains(r, 560, '#9ab0a8', 9, 50, 120)}<rect x="0" y="560" width="${W}" height="240" fill="#eef2f0"/>
        <path d="M780 560 L900 450 L1020 560 Z" fill="#c9a86a" stroke="#6a4a2a" stroke-width="4"/><rect x="800" y="560" width="200" height="110" fill="#d8c08a" stroke="#6a4a2a" stroke-width="4"/>
        <rect x="870" y="600" width="60" height="70" fill="#5a3a20"/>${(() => { let s = ''; for (let i = 0; i < 160; i++) s += `<circle cx="${r() * W}" cy="${r() * H}" r="${2 + r() * 3}" fill="#fff" opacity=".8"/>`; return s; })()}
        <path d="M100 800 L180 520 L260 800 M200 800 L260 600 L320 800" fill="#3a5a3a"/>`;
    },
    field() {
      const r = rng(17);
      return `<defs>${sky('g', '#8fbfe0', '#efe6cc')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 7, '#fff', 220)}
        ${mountains(r, 480, '#9aa88c', 10, 50, 150)}<rect x="0" y="480" width="${W}" height="320" fill="#b9c27a"/>
        <path d="M0 640 Q640 560 1280 660 L1280 800 L0 800 Z" fill="#a4ad66"/>${banner(180, 330, '#c0392b', '')}${banner(1060, 350, '#2f6db0', '')}`;
    },
    river() {
      const r = rng(19);
      return `<defs>${sky('g', '#9cc4dc', '#e9eef0')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 5, '#fff', 180)}
        ${mountains(r, 430, '#8aa6a8', 9, 90, 230)}<rect x="0" y="430" width="${W}" height="370" fill="#5f8ea6"/>${waves(470, '#d8ecf4', 9)}
        ${boat(320, 560, 1, '#e6dcc4')}${boat(900, 520, 0.7, '#d8ccb0')}`;
    },
    fire() {
      const r = rng(23);
      return `<defs>${sky('g', '#2a0e0a', '#c2401e')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>
        ${mountains(r, 430, '#3a1a14', 9, 80, 200)}<rect x="0" y="430" width="${W}" height="370" fill="#4a2a2a"/>${waves(470, '#ff9a4a', 9)}
        ${boat(260, 560, 0.9, '#8a3a1a')}${boat(700, 540, 0.8, '#8a3a1a')}${boat(1100, 570, 1, '#8a3a1a')}${flames(r, 40, 380)}
        <rect width="${W}" height="${H}" fill="#ff6a1a" opacity=".12"/>`;
    },
    night() {
      const r = rng(29);
      let stars = '';
      for (let i = 0; i < 120; i++) stars += `<circle cx="${r() * W}" cy="${r() * 380}" r="${1 + r() * 1.6}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`;
      return `<defs>${sky('g', '#0c1424', '#2a3450')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${stars}
        <circle cx="1040" cy="150" r="60" fill="#f4ecc8"/><circle cx="1062" cy="138" r="56" fill="#16203a"/>
        ${mountains(r, 500, '#1a2238', 9, 60, 160)}<rect x="0" y="500" width="${W}" height="300" fill="#22283a"/>
        ${tent(300, 600, 1, '#3a4058')}${tent(900, 580, 0.9, '#3a4058')}<circle cx="600" cy="640" r="30" fill="#ff9a2a" opacity=".8"/><circle cx="600" cy="640" r="80" fill="#ff9a2a" opacity=".15"/>`;
    },
    rain() {
      const r = rng(31);
      return `<defs>${sky('g', '#3a4250', '#7a8490')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 9, '#2a303a', 220)}
        ${mountains(r, 460, '#4a5460', 9, 70, 180)}<rect x="0" y="440" width="${W}" height="360" fill="#5a6a6a"/>${waves(470, '#aabcc4', 10)}
        ${rain(r, 260)}`;
    },
    // 山城：石垣、白牆與層層屋簷
    castle() {
      const r = rng(37);
      const roof = (y, w, h) => `<path d="M${640 - w / 2 - 34} ${y} Q${640 - w / 2} ${y - 8} ${640 - w / 2 + 40} ${y - h} H${640 + w / 2 - 40} Q${640 + w / 2} ${y - 8} ${640 + w / 2 + 34} ${y} Z" fill="#33404c" stroke="#1e262e" stroke-width="4"/><path d="M${640 - w / 2 - 30} ${y} H${640 + w / 2 + 30}" stroke="#c9b68a" stroke-width="4"/>`;
      const wallBox = (y, w, h, n) => `<rect x="${640 - w / 2}" y="${y}" width="${w}" height="${h}" fill="#f2ead8" stroke="#4a4038" stroke-width="4"/>${Array.from({ length: n }, (_, i) => `<rect x="${640 - w / 2 + (i + 0.5) * w / n - 11}" y="${y + h * 0.3}" width="22" height="${h * 0.38}" fill="#3a3028"/>`).join('')}`;
      let stones = '';
      for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) stones += `<rect x="${400 + x * 38 - y * 9 + (y % 2) * 14 + r() * 6}" y="${500 + y * 34}" width="${32 + r() * 6}" height="30" rx="8" fill="${['#8d8a80', '#7b786e', '#9c988c'][Math.floor(r() * 3)]}"/>`;
      return `<defs>${sky('g', '#7fb0d2', '#f8e6c4')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${clouds(r, 7, '#fff', 210)}
        ${mountains(r, 520, '#7f9c8c', 9, 100, 240)}<path d="M0 640 Q300 520 640 540 T1280 620 V800 H0 Z" fill="#5f7a4a"/>
        <path d="M400 500 H880 L930 680 H350 Z" fill="#6d6a62"/>${stones}
        ${wallBox(400, 400, 100, 7)}${roof(404, 400, 46)}${wallBox(290, 280, 72, 5)}${roof(294, 280, 42)}${wallBox(192, 170, 62, 3)}<path d="M520 196 Q560 184 600 128 H680 Q720 184 760 196 Z" fill="#33404c" stroke="#1e262e" stroke-width="4"/>
        <path d="M604 128 q-10 -22 6 -30 M676 128 q10 -22 -6 -30" stroke="#d9a640" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M0 720 Q400 640 1280 740 V800 H0 Z" fill="#3f5636"/>`;
    },
  };

  // 事件 → 場景
  const BY_EVENT = { locusts: 'field', bumper: 'harvest' };

  const cache = {};
  function url(kind) {
    if ((TK.SCENE_FILES || {})[kind]) return TK.SCENE_FILES[kind];
    if (!cache[kind]) {
      const body = (SCENES[kind] || SCENES.hall)();
      cache[kind] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${body}</svg>`);
    }
    return cache[kind];
  }
  function forEvent(ev) { return ev.scene || BY_EVENT[ev.id] || 'hall'; }
  // 事件背景：有專屬插圖（scenes/<事件id>.jpg）就用，否則用該種類的內建背景
  function urlFor(ev) { return (TK.SCENE_FILES || {})[ev.id] || url(forEvent(ev)); }

  TK.Scenes = { url, urlFor, forEvent, KINDS: Object.keys(SCENES) };
})(globalThis.TK = globalThis.TK || {});
