/* 走動戰場的交戰特寫（#77 第 2 階段）：攻擊時切到側面大場景，兩軍從兩側衝向中央混戰、射箭或攻城。
 * 只負責演出，不碰規則：損失、是否擊破都由 fieldview.js 傳進來，倒下的比例就是實際損失。數值在 tuning.js 的 field.show.close。
 * 用法：TK.FieldClose.play({ box, a, d, kind, title, wall, bg, snow, phone, snd }) → Promise（演完、點一下或按鍵略過後完成）
 *   a／d：{ type, role, col, name, gen, pic（頭像元素）, from, to, max, say }，a 一律在左（攻城戰的攻方），striker 是這次出手的一方 */
(function (TK) {
  'use strict';
  const CSS = `
.fclose { position: absolute; inset: 0; z-index: 12; overflow: hidden; background: #1b1610; border-radius: inherit; cursor: pointer; user-select: none; animation: fcin .22s ease-out; }
.fclose canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.fclose .ct { position: absolute; left: 0; right: 0; top: 0; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; padding: 14px 16px 30px; background: linear-gradient(rgba(20,15,10,.78), rgba(20,15,10,0)); color: #fff6e2; }
.fclose .cs { display: grid; grid-template-columns: 104px minmax(0, 300px); gap: 0 14px; align-items: center; }
.fclose .cs.r { justify-self: end; grid-template-columns: minmax(0, 300px) 104px; text-align: right; }
.fclose .cs.r .cp { order: 2; }
.fclose .cp { width: 104px; height: 104px; overflow: hidden; border: 3px solid var(--col); border-radius: 8px; background: color-mix(in srgb, var(--col) 30%, #e9dcc2); display: flex; align-items: flex-end; justify-content: center; }
.fclose .cp img.face { width: 100%; height: 100%; object-fit: cover; object-position: 50% 15%; display: block; margin: 0; border: 0; border-radius: 0; }
.fclose .cp .u { position: static; height: 88%; width: auto; aspect-ratio: var(--pr, 1); margin: 0; animation: none; }
.fclose .cp .u img { width: 100%; height: 100%; object-fit: contain; display: block; }
.fclose .cp .u img.flip { transform: scaleX(-1); }
.fclose .cs b { display: block; font: 30px/36px Kai, Body; white-space: nowrap; text-shadow: 0 2px 4px #000; }
.fclose .cs .cn { font: 24px/30px Body; font-variant-numeric: tabular-nums; text-shadow: 0 1px 3px #000; }
.fclose .ch { height: 10px; border-radius: 5px; background: rgba(0,0,0,.5); overflow: hidden; }
.fclose .ch i { display: block; height: 100%; background: var(--col); box-shadow: inset 0 0 0 1px rgba(255,255,255,.35); transition: width .5s; }
.fclose .cs.r .ch i { margin-left: auto; }
.fclose .ck { font: 44px/52px Kai, Body; letter-spacing: 6px; text-indent: 6px; padding: 4px 22px; color: #fff3d2; background: rgba(150,38,26,.9); border-radius: 6px; box-shadow: inset 0 0 0 2px rgba(255,240,205,.6); white-space: nowrap; }
.fclose .cb { position: absolute; left: 0; right: 0; bottom: 0; padding: 40px 20px 14px; display: flex; gap: 10px; align-items: flex-end; background: linear-gradient(rgba(20,15,10,0), rgba(20,15,10,.82) 45%); color: #fff6e2; }
.fclose .cl { flex: 1; text-align: center; min-width: 0; }
.fclose .cl div { font: 22px/30px Body; text-shadow: 0 1px 3px #000; }
.fclose .cl .cq { font: 32px/42px Kai, Body; min-height: 42px; color: #ffe39a; text-shadow: 0 2px 5px #000; }
.fclose button { font: 17px/24px Body; padding: 8px 14px; border: 1px solid rgba(255,240,205,.5); border-radius: 6px; background: rgba(30,22,14,.72); color: #fff6e2; cursor: pointer; white-space: nowrap; }
.fclose .cf { position: absolute; transform: translate(-50%, -50%); font: bold 52px/60px Body; color: #ffe9d0; text-shadow: 0 0 5px #7a0d00, 0 0 5px #7a0d00, 0 3px 6px #000; animation: fcpop 1.5s ease-out both; white-space: nowrap; pointer-events: none; }
.fclose .cz { position: absolute; top: 50%; padding: 4px 26px; border-radius: 6px; transform: translate(-50%, -50%) rotate(-9deg); font: 76px/92px Kai, Body; letter-spacing: 8px; text-indent: 8px; color: #fbf3df; background: #b23a2c; box-shadow: inset 0 0 0 4px #b23a2c, inset 0 0 0 7px rgba(251,243,223,.85), 0 8px 24px rgba(0,0,0,.5); animation: fcstamp .35s cubic-bezier(.2,1.6,.5,1) both; pointer-events: none; white-space: nowrap; }
.fclose.out { opacity: 0; transition: opacity .18s; }
@keyframes fcin { 0% { opacity: 0; transform: scale(1.06); } }
@keyframes fcpop { 0% { opacity: 0; scale: .4; } 14% { opacity: 1; scale: 1.15; } 24% { scale: 1; } 75% { opacity: 1; } 100% { opacity: 0; margin-top: -34px; } }
@keyframes fcstamp { 0% { opacity: 0; scale: 2.4; } }
body.mobile .fclose { border-radius: 0; }
body.mobile .fclose .ct { padding: 8px 8px 24px; }
body.mobile .fclose .cs, body.mobile .fclose .cs.r { grid-template-columns: 1fr; gap: 3px; width: 116px; }
body.mobile .fclose .cs.r .cp { order: 0; justify-self: end; }
body.mobile .fclose .cp { width: 74px; height: 74px; border-width: 2px; }
body.mobile .fclose .cs b { font-size: 20px; line-height: 24px; }
body.mobile .fclose .cs .cn { font-size: 17px; line-height: 21px; }
body.mobile .fclose .ck { font-size: 28px; line-height: 36px; padding: 2px 10px; letter-spacing: 3px; text-indent: 3px; }
body.mobile .fclose .cb { flex-wrap: wrap; padding: 40px 8px calc(10px + env(safe-area-inset-bottom)); }
body.mobile .fclose .cl { flex: 1 0 100%; }
body.mobile .fclose .cl div { font-size: 17px; line-height: 23px; }
body.mobile .fclose .cl .cq { font-size: 25px; line-height: 34px; min-height: 34px; }
body.mobile .fclose button { flex: 1; min-height: 42px; }
body.mobile .fclose .cf { font-size: 36px; line-height: 44px; }
body.mobile .fclose .cz { font-size: 48px; line-height: 60px; }
`;
  const R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (cls, ...kids) => { const e = document.createElement('div'); e.className = cls; for (const k of kids) if (k != null && k !== false) e.append(k); return e; };
  const imgs = {};
  const load = (src) => (!src ? Promise.resolve(null) : imgs[src] || (imgs[src] = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; })));
  let puffImg = null;
  function puff(snow) { // 柔邊的塵土（只畫一次）
    if (puffImg && puffImg.snow === snow) return puffImg;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31), rgb = snow ? '246,249,250' : '222,203,164';
    g.addColorStop(0, `rgba(${rgb},.85)`); g.addColorStop(0.5, `rgba(${rgb},.4)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); c.snow = snow; puffImg = c; return c;
  }

  async function play(o) {
    if (!document.getElementById('fieldclose-css')) { const s = document.createElement('style'); s.id = 'fieldclose-css'; s.textContent = CSS; document.head.append(s); }
    const C = TK.TUNING.field.show.close, fmt = (n) => Math.round(n).toLocaleString('en-US');
    const far = o.kind === 'volley', siege = !!o.wall, T = C.ms, HIT = T * (far ? 0.45 : 0.36), END = T * 0.8;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const panel = (s, right) => {
      const n = el('cn', fmt(s.from)), i = document.createElement('i'), b = document.createElement('b');
      b.textContent = s.name; i.style.width = `${100 * s.from / s.max}%`;
      const e = el('cs' + (right ? ' r' : ''), el('cp', s.pic), el('', b, n, el('ch', i)));
      e.style.setProperty('--col', s.col);
      return { e, set(v) { n.textContent = fmt(v); i.style.width = `${Math.max(0, 100 * v / s.max)}%`; } };
    };
    const PA = panel(o.a), PD = o.d ? panel(o.d, true) : null;
    const text = el(''), quote = el('cq'), skip = document.createElement('button'), opt = document.createElement('button');
    text.textContent = o.title; skip.textContent = '略過 ▶'; skip.className = 'skip';
    const label = () => { opt.textContent = `特寫：${o.mode.label()}`; };
    label(); opt.onclick = (e) => { e.stopPropagation(); o.mode.next(); label(); opt.blur(); };
    const root = el('fclose', cv, el('ct', PA.e, el('ck', o.big), PD ? PD.e : el('')), el('cb', el('cl', quote, text), opt, skip));
    o.box.append(root);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); // 焦點留在按鈕上，Enter 會按到它而不是略過

    // ---------- 畫面大小與素材 ----------
    const rect = root.getBoundingClientRect(), dpr = Math.min(o.phone ? 2 : 1.5, window.devicePixelRatio || 1);
    const W = cv.width = Math.max(1, Math.round(rect.width * dpr)), H = cv.height = Math.max(1, Math.round(rect.height * dpr));
    const top = H * (o.phone ? 0.4 : 0.46), bottom = H * (o.phone ? 0.84 : 0.95), unit = Math.min(H * 0.25, W * (o.phone ? 0.3 : 0.16)); // 地平線、最前排、最前排小兵的身高
    const pic = TK.FieldCrowd.baker(null, 0.22);
    const LV = 6, hOf = (d, k) => Math.round(unit * (0.34 + 0.66 * Math.round(d * LV) / LV) * k); // 遠近分成幾級，圖才能重複使用
    const KIND = { horse: 1.22, rider: 1.22 };
    const armies = [], all = [];
    const big = Math.max(o.a.from, o.d ? o.d.from : 0), N = o.phone ? C.menPhone : C.men;
    for (const [s, dir] of [[o.a, 1], [o.d, -1]]) {
      if (!s) continue;
      const k = KIND[s.role] || 1, n = Math.round(clamp(N * Math.sqrt(s.from / big), N * 0.2, N) * (k > 1 ? 0.62 : 1)), lost = clamp(1 - s.to / Math.max(1, s.from), 0, 1);
      const hold = far || (siege && dir < 0), army = { s, dir, k, men: [] };
      // 出手的一方先衝，挨打的一方晚一點才迎上來
      for (let i = 0; i < n; i++) {
        const d = Math.pow(Math.random(), 0.8), x0 = (dir > 0 ? 0 : 1) + dir * (hold ? R(0.02, 0.34) : R(-0.42, 0.2));
        army.men.push({ army, d, x: x0, hx: x0, v: R(0.85, 1.2), ph: R(0, 6.3), face: dir, pose: 'idle', next: 0, go: (s === o.striker ? 0 : 260) + R(0, 160), at: null, fall: 0 });
      }
      const die = army.men.slice().sort(() => Math.random() - 0.5).slice(0, s.to <= 0 ? n : Math.max(s.to < s.from ? 2 : 0, Math.round(n * lost)));
      for (const m of die) m.fall = R(HIT + 60, s.to <= 0 ? END + 120 : END - 80);
      if (s.gen) army.men.push({ army, lead: true, d: 0.8, x: (dir > 0 ? 0 : 1) + dir * (hold ? 0.36 : 0.16), hx: (dir > 0 ? 0 : 1) + dir * 0.36, v: 1.1, ph: 0, face: dir, pose: 'idle', next: 0, go: s === o.striker ? 0 : 200, at: null, fall: s.to <= 0 ? END : 0 });
      armies.push(army); all.push(...army.men);
      for (const pose of ['idle', 'attack', 'fall']) { for (let l = 0; l <= LV; l++) pic(s.type, pose, s.col, hOf(l / LV, k), dir < 0); if (s.gen) pic('general', pose, s.col, hOf(0.8, 1.5), dir < 0); }
    }
    all.sort((p, q) => p.d - q.d);
    const [bg, wall, wall2] = await Promise.race([Promise.all([load(o.bg), siege ? load(o.wall.img) : null, siege ? load(o.wall.broken) : null, pic.ready()]), new Promise((r) => setTimeout(() => r([null, null, null]), 1500))]);

    // ---------- 每一格 ----------
    const dustImg = puff(!!o.snow), parts = [], arrows = [], mid = siege ? (o.phone ? 0.64 : 0.74) : 0.5;
    let t = 0, last = performance.now(), raf = 0, over = false, hit = false, shown = false, shake = 0;
    const Y = (d) => top + (bottom - top) * (0.1 + 0.9 * d);
    const dust = (x, d, r) => { if (parts.length < C.dust) parts.push({ x, d, r: r * R(0.7, 1.3), t: 0, life: R(420, 900), dx: R(-0.02, 0.02) }); };
    const spot = (m) => (m.lead ? mid - m.army.dir * R(0.06, 0.1) - (siege ? 0.06 : 0) : mid + (siege ? R(-0.22, 0.03) : R(-0.27, 0.27)) - m.army.dir * 0.03);
    function step(dt) {
      t += dt;
      for (const m of all) {
        const dir = m.army.dir;
        if (m.fall && t >= m.fall) { if (m.pose !== 'fall') { m.pose = 'fall'; dust(m.x, m.d, 0.5); } continue; }
        if (far || (siege && o.wall.far)) {
          // 弓弩對射：出手的一方放箭，挨打的一方撐著
          const shooting = m.army.s === o.striker;
          m.pose = shooting && t > 140 + m.ph * 40 && t < END ? 'attack' : 'idle';
          if (!shooting) m.x = m.hx - dir * Math.max(0, Math.min(1, (t - HIT) / 300)) * 0.02;
          continue;
        }
        if (t < m.go) continue;
        if (m.at == null) m.at = spot(m);
        const dx = m.at - m.x, v = (m.army.k > 1 ? 1.35 : 1) * m.v * C.speed * dt / 1000;
        m.moving = Math.abs(dx) > 0.012;
        if (m.moving) { m.x += clamp(dx, -v, v); m.ph += dt * 0.02; m.face = Math.abs(dx) > 0.12 ? Math.sign(dx) : dir; if (Math.random() < 0.05) dust(m.x, m.d, 0.3); } else if (t < END) {
          m.face = dir;
          if (t > m.next) { m.pose = m.pose === 'attack' ? 'idle' : 'attack'; m.next = t + R(130, 320); if (m.pose === 'attack') { m.hop = 1; if (Math.random() < 0.3) { m.at = spot(m); } if (Math.random() < 0.3) parts.push({ spark: true, x: m.x + dir * 0.02, d: m.d, t: 0, life: 150, a: R(0, 3) }); } }
        } else { m.pose = 'idle'; m.face = dir; }
        m.hop = Math.max(0, (m.hop || 0) - dt / 180);
      }
      // 放箭
      if ((far || (siege && o.wall.far)) && t < END - 200) {
        const s = o.striker === o.a ? 1 : -1, n = C.arrows * dt / 1000;
        for (let i = 0; i < n || Math.random() < n % 1 && i < 1; i++) { const d = R(0, 1); arrows.push({ x0: (s > 0 ? 0 : 1) + s * R(0.05, 0.36), x1: siege ? R(0.7, 0.95) : (s > 0 ? 1 : 0) - s * R(0.02, 0.36), d, up: R(0.22, 0.4), t: 0, life: HIT * 0.62 }); }
      }
      if (!hit && t >= HIT) {
        hit = true; shake = 1; o.snd(far ? 'volley' : 'clash');
        for (let i = 0; i < 26; i++) dust(mid + R(-0.16, 0.16) + (far ? 0.25 * (o.striker === o.a ? 1 : -1) : 0), R(0, 1), R(0.5, 1.1));
        PA.set(o.a.to); if (PD) PD.set(o.d.to);
        const foe = o.striker === o.a ? o.d : o.a;
        if (foe && foe.say) { quote.textContent = `${foe.gen}「${foe.say}」`; }
        for (const [s, x] of [[o.a, 25], [o.d, 75]]) if (s && s.from > s.to) pop(`-${fmt(s.from - s.to)}`, x);
        if (siege) pop(o.wall.done ? '破！' : `-${o.wall.dealt}`, 78);
      }
      if (hit && !far && t < END && Math.random() < dt / 380) { o.snd('clash'); shake = Math.max(shake, 0.35); }
      if (!shown && t >= END) { shown = true; for (const [s, x] of [[o.a, 27], [o.d, 73]]) if (s && s.to <= 0) { const z = el('cz', '擊破'); z.style.left = x + '%'; root.append(z); o.snd('drum'); shake = 0.8; } }
      shake = Math.max(0, shake - dt / 420);
      for (const l of [parts, arrows]) { for (const p of l) p.t += dt; for (let i = l.length - 1; i >= 0; i--) if (l[i].t > l[i].life + (l === arrows ? 250 : 0)) l.splice(i, 1); }
    }
    const pop = (s, x) => { const f = el('cf', s); f.style.left = x + '%'; f.style.top = o.phone ? '52%' : '44%'; root.append(f); };
    function paint() {
      // 鏡頭：先貼近出手的一方，撞上時拉到中央
      const s = o.striker === o.a ? -1 : 1, e = clamp(t / HIT, 0, 1), k = e * e * (3 - 2 * e), zoom = 1.34 - 0.3 * k + 0.05 * clamp((t - HIT) / (T - HIT), 0, 1);
      const cx = W * (0.5 + s * 0.15 * (1 - k)), sx = Math.sin(t / 17) * shake * W * 0.006, sy = Math.cos(t / 13) * shake * H * 0.008;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      g.fillStyle = o.snow ? '#d7dfe2' : '#a7a468'; g.fillRect(0, 0, W, H);
      if (bg) { // 背景地平線約在圖的四成高，對齊場景的地平線；視差只跟一半
        const z = Math.max(W * 1.12 / bg.naturalWidth, top / (bg.naturalHeight * 0.4), (H - top) / (bg.naturalHeight * 0.6)) * (1 + (zoom - 1) * 0.35), w = bg.naturalWidth * z, h = bg.naturalHeight * z;
        g.drawImage(bg, clamp((W - w) / 2 - (cx - W / 2) * 0.6 + sx, W - w, 0), top - h * 0.4 + sy, w, h);
      }
      g.setTransform(zoom, 0, 0, zoom, W / 2 - cx * zoom + sx, bottom - bottom * zoom + sy);
      const im = siege && (o.wall.done && hit && wall2 ? wall2 : wall);
      if (im) { const h = (bottom - top) * (o.phone ? 1.25 : 1.6), w = h * im.naturalWidth / im.naturalHeight * 1.15; g.drawImage(im, W * (o.phone ? 0.99 : 1) - w * (o.phone ? 0.72 : 0.8), bottom - h * 1.02, w, h); }
      for (const p of parts) if (!p.spark) { const f = p.t / p.life, r = p.r * unit * (0.5 + f) * (0.45 + 0.55 * p.d); g.globalAlpha = (1 - f) * 0.7; g.drawImage(dustImg, (p.x + p.dx * f) * W - r, Y(p.d) - r * (0.9 + f * 0.5), r * 2, r * 1.5); }
      for (const m of all) {
        const A = m.army, f = m.pose === 'fall' ? (t - m.fall) / C.bodyMs : 0;
        if (f >= 1) continue;
        const h = hOf(m.d, m.lead ? 1.5 : A.k), q = pic(m.lead ? 'general' : A.s.type, m.pose, A.s.col, h, m.face < 0) || pic(m.lead ? 'general' : A.s.type, 'idle', A.s.col, h, A.dir < 0);
        if (!q) continue;
        const a = f > 0.5 ? 2 - f * 2 : 1, x = (m.x + (m.hop || 0) * 0.008 * m.face - f * 0.03 * m.face) * W, y = Y(m.d), bob = m.pose === 'fall' ? 0 : m.moving ? Math.abs(Math.sin(m.ph)) * h * 0.07 : Math.sin(t / 300 + m.ph) * h * 0.008;
        g.globalAlpha = a * 0.25; g.fillStyle = '#1c1408'; g.beginPath(); g.ellipse(x, y, q.w * 0.3, h * 0.06, 0, 0, 7); g.fill();
        g.globalAlpha = a; g.save(); g.translate(x, y - bob);
        if (f) g.rotate(-m.face * Math.min(1, f * 3) * 0.8); else if (m.moving) g.rotate(Math.sin(m.ph) * 0.04);
        g.drawImage(q.im, -q.w / 2, -q.h); g.restore();
      }
      g.lineCap = 'round';
      for (const p of parts) if (p.spark) { const r = unit * 0.16 * (0.5 + p.d * 0.5), x = p.x * W, y = Y(p.d) - unit * 0.45 * (0.4 + 0.6 * p.d); g.globalAlpha = 1 - p.t / p.life; g.strokeStyle = '#fff4bd'; g.lineWidth = Math.max(1.5, unit * 0.02); g.beginPath(); for (let i = 0; i < 4; i++) { const a = p.a + i * 1.57; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
      g.strokeStyle = '#2e2012'; g.lineWidth = Math.max(1.5, unit * 0.014);
      for (const p of arrows) {
        const at = (u) => [(p.x0 + (p.x1 - p.x0) * u) * W, Y(p.d) - unit * 0.4 * (0.4 + 0.6 * p.d) * (1 - u) - Math.sin(u * Math.PI) * p.up * H], u = Math.min(1, p.t / p.life), [x, y] = at(u), [bx, by] = at(Math.max(0, u - 0.03)), a = Math.atan2(y - by, x - bx), l = unit * 0.26 * (0.5 + 0.5 * p.d);
        if (u < 0.03) continue;
        g.globalAlpha = p.t > p.life ? Math.max(0, 1 - (p.t - p.life) / 250) : 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (o.striker.say) quote.textContent = `${o.striker.gen}「${o.striker.say}」`;
    o.snd(o.kind === 'charge' || o.kind === 'ambush' ? 'drum' : far ? 'volley' : 'clash');
    return new Promise((resolve) => {
      let timer = 0;
      const end = () => {
        if (over) return;
        over = true; cancelAnimationFrame(raf); clearTimeout(timer); root.classList.add('out');
        setTimeout(() => { root.remove(); pic.close(); resolve(); }, 180);
      };
      const loop = (now) => { if (over) return; step(Math.min(50, now - last)); last = now; paint(); if (t >= T) end(); else raf = requestAnimationFrame(loop); };
      root.addEventListener('click', (e) => { e.stopPropagation(); end(); });
      play.skip = end; // 給鍵盤略過用
      last = performance.now(); raf = requestAnimationFrame(loop);
      timer = setTimeout(end, T * 2.5); // 分頁在背景時動畫會停，到時間一樣結束
    });
  }
  TK.FieldClose = { play };
})(globalThis.TK = globalThis.TK || {});
