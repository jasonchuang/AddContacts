/* 走動戰場的美術對應（#77）：每支部隊用哪張圖、是人是馬是戰車、射箭還是開槍開砲、武將騎馬還是立旗；小兵群（fieldcrowd.js）與特寫（fieldclose.js）共用。
 * 各款的差異寫在 TK.FIELD（由 games/field.cjs 產生）：gun 步兵用槍、tanks 有戰車、shots 個別兵種的射擊方式、lead 帶隊者用的兵種圖。
 * 沒有姿勢圖的兵種改用遊戲自己的兵種圖示（TK.Icons.unit）。只負責演出，亂數用 Math.random。 */
(function (TK) {
  'use strict';
  const G = () => TK.FIELD || {};
  const FAST = { horse: 1, rider: 1 };
  // 部隊 → { art 圖, cls 類別（man 人、horse 馬、gun 砲、tank 戰車、plane 飛機、ship 船）, shot 射擊方式（arrow、bullet、shell、stone、bomb，null 是肉搏）, lead 帶隊者的圖（null 不畫）, flag 是否立旗 }
  const known = new WeakMap();
  function look(q) {
    let v = known.get(q);
    if (v) return v;
    const g = G(), art = q.type === 'navy' && q.role !== 'navy' ? 'inf' : (TK.FieldArt.pick && TK.FieldArt.pick(q)) || q.type; // 軍艦的兵上岸後是步兵
    const cls = q.role === 'air' ? 'plane' : q.role === 'navy' ? 'ship' : q.role === 'gun' ? 'gun' : FAST[q.role] ? (g.tanks && art === 'tank' ? 'tank' : 'horse') : 'man';
    const shot = (g.shots || {})[q.type] || { air: 'bomb', navy: 'shell', gun: 'shell', bow: g.gun ? 'bullet' : 'arrow', rider: 'arrow', foot: g.gun && art !== 'spear' ? 'bullet' : null, horse: cls === 'tank' ? 'shell' : null }[q.role] || null;
    const mounted = hasPose('general') ? 'general' : g.lead || 'inf';
    v = { art, cls, shot, lead: cls === 'plane' || cls === 'ship' ? null : mounted, flag: mounted !== 'general' && !g.mounted };
    known.set(q, v);
    return v;
  }

  // ---------- 圖 ----------
  const poses = (k) => { const u = TK.SPRITES && TK.SPRITES[k]; return u && u.poses && u.poses.idle ? u : null; };
  const hasPose = (k) => !!poses(k);
  const files = {}, tints = {};
  const load = (src) => (!src ? Promise.resolve(null) : files[src] || (files[src] = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; })));
  function drawing(kind, col) { // 遊戲自己的兵種圖示（SVG）轉成圖片
    let s = TK.Icons && TK.Icons.unit && TK.Icons.unit(kind, col, {});
    if (!s) return null;
    const box = /viewBox="([\d.\s-]+)"/.exec(s), [, , w, h] = (box ? box[1] : '0 0 100 100').trim().split(/\s+/).map(Number);
    if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    s = s.replace('<svg', `<svg width="${Math.round(240 * w / h)}" height="240"`);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }
  // 塗上勢力色的圖 → Promise<圖片或 canvas>；圖示沒有分姿勢，一律用同一張
  function image(kind, pose, col) {
    const u = poses(kind), key = u ? `${u.poses[pose]}|${col}` : `${kind}|${col}`;
    if (u && !u.poses[pose]) return Promise.resolve(null);
    if (!tints[key]) tints[key] = !u ? load(drawing(kind, col)) : Promise.all([load(u.poses[pose]), load(u.masks && u.masks[pose])]).then(([base, mask]) => {
      if (!base || !mask) return base;
      const w = base.naturalWidth, h = base.naturalHeight, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const color = mk(), c = color.getContext('2d'), out = mk(), o = out.getContext('2d');
      c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0, w, h);
      o.drawImage(base, 0, 0); o.globalAlpha = 0.92; o.drawImage(color, 0, 0);
      return out;
    });
    return tints[key];
  }
  // 頭像卡與特寫上的兵種圖
  function icon(q, col, flip) {
    const e = document.createElement('div'), k = look(q).art;
    e.className = `u u-${k} pose`;
    image(k, 'idle', col).then((im) => { if (!im) return; const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, t = document.createElement('img'); t.alt = ''; t.draggable = false; t.src = im.src || im.toDataURL(); if (flip) t.className = 'flip'; e.style.setProperty('--pr', (w / h).toFixed(3)); e.append(t); });
    return e;
  }

  // 先把勢力色塗好、縮到要畫的大小，之後直接貼。
  // 回傳 pic(兵種, 姿勢, 顏色, 高度 px, 是否翻面) → {im, w, h}，還沒準備好時是 null；pic.ready() 等全部準備好；pic.clear() 清掉
  function baker(done, rimAlpha = 0.5) {
    const cache = new Map(), jobs = new Set();
    let gone = false;
    function pic(kind, pose, col, h, flip) {
      const key = [kind, pose, col, h, flip].join('|');
      let c = cache.get(key);
      if (c) return c.ok ? c : null;
      cache.set(key, c = { ok: false });
      const job = image(kind, pose, col).then((im) => {
        if (!im || gone) return;
        // 一次縮太多會有鋸齒，先對半縮幾次
        let src = im, w = im.naturalWidth || im.width, hh = im.naturalHeight || im.height;
        const W = Math.max(1, Math.round(h * w / hh));
        const step = (nw, nh, f) => { const t = document.createElement('canvas'); t.width = nw; t.height = nh; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; if (f) { x.translate(nw, 0); x.scale(-1, 1); } x.drawImage(src, 0, 0, nw, nh); src = t; w = nw; hh = nh; };
        while (hh > h * 2) step(Math.max(1, w >> 1), Math.max(1, hh >> 1));
        step(W, h, flip);
        // 小兵很小又擠在一起：罩一層勢力色、描一圈淡邊，才分得出敵我與每個人
        const pad = Math.max(1, Math.round(h / 34)), out = document.createElement('canvas'), x = src.getContext('2d');
        x.globalCompositeOperation = 'source-atop'; x.globalAlpha = kind === 'general' ? 0.08 : 0.2; x.fillStyle = col; x.fillRect(0, 0, W, h);
        const rim = document.createElement('canvas'); rim.width = W; rim.height = h;
        const r = rim.getContext('2d'); r.drawImage(src, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#fff3d6'; r.fillRect(0, 0, W, h);
        out.width = W + pad * 2; out.height = h + pad * 2;
        const o = out.getContext('2d');
        o.globalAlpha = rimAlpha; for (const [a, b] of [[0, 1], [2, 1], [1, 0], [1, 2]]) o.drawImage(rim, a * pad, b * pad);
        o.globalAlpha = 1; o.filter = 'brightness(1.18) saturate(1.15)'; o.drawImage(src, pad, pad);
        Object.assign(c, { ok: true, im: out, w: out.width, h: out.height });
        if (done) done();
      }).catch(() => {}).then(() => jobs.delete(job));
      jobs.add(job);
      return null;
    }
    pic.ready = () => Promise.all([...jobs]);
    pic.clear = () => cache.clear();
    pic.close = () => { gone = true; cache.clear(); };
    return pic;
  }

  // ---------- 畫在 canvas 上的小東西（座標與大小都是 px） ----------
  // 隨風飄的軍旗：(x, y) 是旗桿底，h 是旗桿高；有國旗（TK.Flags）的款式畫國旗，其他畫勢力色與主將的姓
  function banner(g, x, y, h, dir, col, text, fid, t) {
    const w = h * 0.52, fh = h * 0.36, top = y - h, nation = fid && TK.Flags && TK.Flags.draw && TK.THEME && TK.THEME.flags && TK.THEME.flags[fid];
    g.save();
    g.strokeStyle = '#4a3018'; g.lineWidth = Math.max(1.2, h * 0.03); g.beginPath(); g.moveTo(x, y); g.lineTo(x, top - h * 0.04); g.stroke();
    g.translate(x, top); g.transform(1, Math.sin(t / 260) * 0.09 - 0.02, 0, 1, 0, 0); // 旗尾上下飄；旗面固定往右，字才不會反過來
    if (nation) TK.Flags.draw(g, 0, 0, w, fh, fid, 'rgba(40,25,10,.55)');
    else {
      g.fillStyle = col; g.fillRect(0, 0, w, fh); g.strokeStyle = 'rgba(255,246,224,.9)'; g.lineWidth = Math.max(1, h * 0.02); g.strokeRect(0, 0, w, fh);
      if (h > 26) { g.fillStyle = '#fff8e6'; g.font = `${Math.round(fh * 0.78)}px Kai, Body, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, fh * 0.54); }
    }
    g.restore();
  }
  // 槍口火光：f 是 0～1 的進度
  function flash(g, x, y, r, dir, f) {
    g.globalAlpha = 1 - f; g.fillStyle = '#ffd257'; g.beginPath(); g.moveTo(x, y - r * 0.28); g.lineTo(x + dir * r * 1.5, y); g.lineTo(x, y + r * 0.28); g.lineTo(x - dir * r * 0.2, y); g.fill();
    g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x + dir * r * 0.15, y, r * 0.3, 0, 7); g.fill();
  }
  // 砲彈、炸彈爆開：先噴出火球與火星，再變成往上飄的煙
  const balls = {};
  function ball(name, stops) { // 邊緣柔和的圓，先畫好再貼
    if (balls[name]) return balls[name];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 2, 48, 48, 47);
    stops.forEach(([at, col]) => r.addColorStop(at, col)); g.fillStyle = r; g.fillRect(0, 0, 96, 96);
    return (balls[name] = c);
  }
  function boom(g, x, y, r, f) {
    const fire = ball('fire', [[0, '#fffbe2'], [0.3, '#ffd65a'], [0.62, 'rgba(238,122,34,.9)'], [1, 'rgba(160,52,14,0)']]), smoke = ball('smoke', [[0, 'rgba(92,82,72,.95)'], [0.55, 'rgba(104,94,84,.7)'], [1, 'rgba(120,110,100,0)']]);
    const put = (im, px, py, s, a) => { if (a <= 0) return; g.globalAlpha = a; g.drawImage(im, px - s, py - s, s * 2, s * 2); };
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + x, d = r * (0.25 + 0.55 * f); put(smoke, x + Math.cos(a) * d, y - r * 0.35 - Math.abs(Math.sin(a)) * d - f * r * 0.8, r * (0.4 + 0.5 * f), Math.min(1, f * 4) * (1 - f) * 0.9); }
    const k = 1 - f / 0.55;
    for (let i = 0; i < 5; i++) { const a = -0.3 - i * 0.63, d = r * 0.9 * Math.sqrt(f); put(fire, x + Math.cos(a) * d, y - r * 0.2 + Math.sin(a) * d, r * 0.42, k); }
    put(fire, x, y - r * 0.3, r * (0.6 + 0.6 * f), k * 1.2 > 1 ? 1 : k * 1.2);
    if (k > 0) { g.globalAlpha = k; g.strokeStyle = '#ffe08a'; g.lineWidth = Math.max(1, r * 0.06); for (let i = 0; i < 6; i++) { const a = -0.25 - i * 0.53, d = r * (0.6 + 1.5 * f); g.beginPath(); g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 1.2); g.stroke(); } }
  }
  TK.FieldArt = { look, image, icon, baker, load, banner, flash, boom, pick: null };
})(globalThis.TK = globalThis.TK || {});
