/* 走動戰場的小兵群（#77）：用一張 canvas 畫出每支部隊的一群小兵，會行軍、衝上去混戰、倒下、射箭、揚塵。
 * 只負責演出，不碰規則；人數由 fieldview.js 依剩餘兵力告知。座標單位是「格」（畫面上的欄、列），數值在 tuning.js 的 field.show。
 * 亂數一律用 Math.random，不可動用遊戲的亂數（會影響戰鬥結果）。 */
(function (TK) {
  'use strict';
  const R = (a, b) => a + Math.random() * (b - a);
  const MAN = { foot: 0.47, bow: 0.47, horse: 0.56, rider: 0.56, lead: 0.7 }; // 小兵身高（格）

  // ---------- 士兵圖：先把勢力色塗好、縮到要畫的大小，之後直接貼（特寫 fieldclose.js 也用） ----------
  // 回傳 pic(兵種, 姿勢, 顏色, 高度 px, 是否翻面) → {im, w, h}，還沒準備好時是 null；pic.ready() 等全部準備好；pic.clear() 清掉
  function baker(done, rimAlpha = 0.5) {
    const cache = new Map(), jobs = new Set();
    let gone = false;
    function pic(kind, pose, col, h, flip) {
      const key = [kind, pose, col, h, flip].join('|');
      let c = cache.get(key);
      if (c) return c.ok ? c : null;
      cache.set(key, c = { ok: false });
      const job = TK.Sprite.image(kind, pose, col).then((im) => {
        if (!im || gone) return;
        // 一次縮太多會有鋸齒，先對半縮幾次
        let src = im, w = im.naturalWidth, hh = im.naturalHeight;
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

  /* opt：board 棋盤元素、cols/rows 畫面格數、phone 手機、still 減少動態效果、snow 冬天、wet(cx,cy) 那格是不是水 */
  function create(opt) {
    const C = TK.TUNING.field.show, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.className = 'fcrowd';
    opt.board.append(cv);
    const teams = new Map(); // 部隊 → { x, y, face, men, k }
    let parts = [], bodies = [], px = 0, raf = 0, last = 0, drawn = 0, clock = 0, dead = false;

    const pic = baker(wake);

    // ---------- 隊形 ----------
    const size = (q) => { const [lo, hi, per] = opt.phone ? C.menPhone : C.men; return Math.max(lo, Math.min(hi, Math.round(q.max / per))) * (q.role === 'horse' || q.role === 'rider' ? C.horseMen : 1); };
    const want = (q) => (q.troops <= 0 ? 0 : Math.max(1, Math.ceil(size(q) * q.troops / q.max)));
    function slots(n, horse) {
      const rows = Math.max(1, Math.min(horse ? 3 : 4, Math.round(Math.sqrt(n * 0.62)))), per = Math.ceil(n / rows), out = [];
      for (let i = 0; i < n; i++) {
        const r = i % rows, c = Math.floor(i / rows);
        out.push([(per > 1 ? c / (per - 1) - 0.5 : 0) * 0.8 + (r % 2 ? 0.06 : -0.06) + R(-0.02, 0.02), (rows > 1 ? r / (rows - 1) : 0.6) * 0.5 - 0.04 + R(-0.015, 0.015)]);
      }
      return out;
    }
    const man = (t, off, lead) => ({ lead, off, x: t.x + 0.5 + off[0], y: t.y + 0.5 + off[1], v: R(0.85, 1.18), ph: R(0, 6.28), face: t.face, pose: 'idle', hop: 0 });
    function add(q, x, y, col) {
      const t = { q, x, y, col, face: q.side === 'a' ? 1 : -1, men: [], horse: q.role === 'horse' || q.role === 'rider' };
      teams.set(q, t);
      t.men = slots(want(q), t.horse).map((o) => man(t, o));
      if (q.gen) t.men.push(man(t, [0.2 * t.face, 0.26], true));
      wake();
    }
    const home = (t, m) => [t.x + 0.5 + m.off[0], t.y + 0.5 + m.off[1]];

    // ---------- 給 fieldview 用的動作 ----------
    // 走到另一格：小兵各自追上去，看起來像一條流動的隊伍
    function go(q, x, y, now) {
      const t = teams.get(q);
      if (!t) return;
      if (x !== t.x) t.face = x > t.x ? 1 : -1;
      t.x = x; t.y = y;
      if (now || opt.still) for (const m of t.men) { [m.x, m.y] = home(t, m); m.fight = null; }
      wake();
    }
    const rest = (q) => { const t = teams.get(q); if (t) t.face = q.side === 'a' ? 1 : -1; };
    // 近身混戰：雙方小兵衝進兩格之間的地帶，ms 毫秒後各自歸隊
    function clash(a, b, ms) {
      const A = teams.get(a), B = teams.get(b);
      if (!A || !B || opt.still) return;
      const mid = [A.x * 0.4 + B.x * 0.6 + 0.5, A.y * 0.4 + B.y * 0.6 + 0.6], dx = Math.sign(B.x - A.x);
      for (const [t, s] of [[A, 1], [B, -1]]) for (const m of t.men) {
        m.fight = { end: clock + ms * R(0.85, 1.1), mid, side: -s * 0.22 * dx, next: 0, dx: dx * s || (Math.random() < 0.5 ? 1 : -1) };
        spot(m);
      }
      wake();
    }
    // 攻城：擠到牆邊猛砸
    function storm(a, x, y, ms) {
      const A = teams.get(a);
      if (!A || opt.still) return;
      const ux = Math.sign(x - A.x), uy = Math.sign(y - A.y);
      for (const m of A.men) { m.fight = { end: clock + ms * R(0.85, 1.1), mid: [A.x + 0.5 + ux * 0.42, A.y + 0.6 + uy * 0.42], side: 0, next: 0, dx: ux || m.face, rx: ux ? 0.16 : 0.44, ry: ux ? 0.34 : 0.14 }; spot(m); }
      wake();
    }
    // 箭雨：每個弩兵放兩箭，拋物線落到敵陣
    function volley(a, b, ms) {
      const A = teams.get(a), B = teams.get(b) || b;
      if (!A || opt.still) return;
      const f = Math.sign(B.x - A.x);
      for (const m of A.men) {
        if (f) m.face = f;
        m.shoot = clock + R(0, ms * 0.3); m.stand = clock + ms * 1.3;
        for (let i = 0; i < 2; i++) parts.push({ k: 'arrow', t: -R(40, ms * 0.45) - i * 120, life: ms * 0.55, x: m.x, y: m.y - 0.24, tx: B.x + 0.5 + R(-0.4, 0.4), ty: B.y + 0.5 + R(-0.15, 0.4), arc: R(0.5, 0.9) });
      }
      wake();
    }
    // 依剩餘兵力調整人數；多出來的人在 ms 毫秒內陸續倒下。show：至少倒下幾個（損失很小也看得到）
    function sync(q, ms, show) {
      const t = teams.get(q);
      if (!t) return;
      const lead = t.men.find((m) => m.lead && !m.fall), men = t.men.filter((m) => !m.lead && !m.fall), n = want(q);
      let out = men.length - n;
      if (out > 0) { men.sort(() => Math.random() - 0.5); for (const m of men.slice(0, out)) m.fall = clock + R(0, ms || 1); }
      if (show && !opt.still) for (out = Math.max(0, out); out < show && men.length; out++) bodies.push({ ...men[Math.floor(R(0, men.length))], team: t, at: clock + R(0, ms || 1), pose: 'fall' });
      if (lead && (!q.gen || q.troops <= 0)) lead.fall = clock + (ms || 1);
      if (!lead && q.gen && q.troops > 0) t.men.push(man(t, [0.2 * t.face, 0.26], true));
      // 人少了就往中間靠攏
      const left = t.men.filter((m) => !m.lead && !m.fall), sl = slots(left.length, t.horse);
      if (men.length > n) left.forEach((m, i) => { m.off = sl[i]; });
      if (opt.still) t.men = t.men.filter((m) => !m.fall);
      wake();
    }
    // 快轉：把還沒演完的動作直接演完
    function rush() {
      for (const t of teams.values()) { t.men = t.men.filter((m) => !m.fall); for (const m of t.men) { m.fight = null; m.shoot = m.stand = 0; [m.x, m.y] = home(t, m); } }
      parts = []; bodies = []; wake();
    }

    // ---------- 每一格動畫 ----------
    function spot(m) { const f = m.fight; m.tx = f.mid[0] + f.side + R(-1, 1) * (f.rx || 0.92); m.ty = f.mid[1] + R(-1, 1) * (f.ry || 0.5); }
    function dust(x, y, big) { if (parts.length < C.dust) parts.push({ k: opt.wet && opt.wet(Math.floor(x), Math.floor(y)) ? 'splash' : 'dust', t: 0, life: R(350, 750), x: x + R(-0.05, 0.05), y: y + R(-0.03, 0.02), r: R(0.05, big ? 0.16 : 0.1), dx: R(-0.1, 0.1) }); }
    function step(dt) {
      let busy = false;
      clock += dt;
      for (const t of teams.values()) {
        for (const m of t.men) {
          if (m.fall && m.fall <= clock) { bodies.push({ ...m, team: t, at: clock, pose: 'fall' }); m.gone = true; continue; }
          if (m.fall) busy = true;
          if (m.fight && clock > m.fight.end) { m.fight = null; m.pose = 'idle'; m.face = t.face; }
          const [hx, hy] = m.fight ? [m.tx, m.ty] : home(t, m), dx = hx - m.x, dy = hy - m.y, d = Math.hypot(dx, dy);
          const v = (m.fight ? C.runSpeed : C.walkSpeed) * m.v * (t.horse ? 1.25 : 1) * dt / 1000;
          m.moving = d > 0.015;
          if (m.moving) {
            busy = true;
            const k = Math.min(1, v / d);
            m.x += dx * k; m.y += dy * k; m.ph += dt * 0.022;
            if (Math.abs(dx) > 0.06) m.face = dx > 0 ? 1 : -1;
            if (d > 0.2 && Math.random() < (t.horse ? 0.09 : 0.04)) dust(m.x, m.y, t.horse);
          }
          if (m.fight) {
            busy = true;
            if (d < 0.14) m.face = m.fight.dx;
            if (clock > m.fight.next) {
              // 揮一下、收回來，偶爾換個位置
              m.pose = m.pose === 'attack' ? 'idle' : 'attack'; m.fight.next = clock + R(150, 340);
              if (m.pose === 'attack') { m.hop = 1; if (Math.random() < 0.4) spot(m); if (d < 0.3 && Math.random() < 0.18) parts.push({ k: 'spark', t: 0, life: 170, x: m.x + m.face * 0.16, y: m.y - 0.18, r: R(0.05, 0.1), a: R(0, 3) }); if (Math.random() < 0.25) dust(m.x, m.y); }
            }
          } else if (m.stand) { busy = true; m.pose = clock > m.shoot && clock < m.stand ? 'attack' : 'idle'; if (clock >= m.stand) { m.stand = m.shoot = 0; m.face = t.face; } } else { m.pose = 'idle'; if (!m.moving) m.face = t.face; }
          m.hop = Math.max(0, m.hop - dt / 180);
        }
        t.men = t.men.filter((m) => !m.gone);
      }
      for (const p of parts) p.t += dt;
      parts = parts.filter((p) => p.t < p.life + (p.k === 'arrow' ? 500 : 0));
      bodies = bodies.filter((b) => clock - b.at < C.bodyMs);
      return busy || parts.length > 0 || bodies.length > 0;
    }
    function paint() {
      const w = cv.width, z = w / opt.cols, list = [];
      g.clearRect(0, 0, w, cv.height);
      for (const t of teams.values()) for (const m of t.men) list.push([m, t]);
      for (const b of bodies) if (b.at <= clock) list.push([b, b.team]);
      list.sort((a, b) => a[0].y - b[0].y);
      for (const p of parts) if (p.k === 'dust' || p.k === 'splash') {
        const f = p.t / p.life;
        g.globalAlpha = (1 - f) * (p.k === 'splash' ? 0.7 : 0.5); g.fillStyle = p.k === 'splash' ? '#e4f3f8' : opt.snow ? '#f4f7f7' : '#d9c7a0';
        g.beginPath(); g.arc((p.x + p.dx * f) * z, (p.y - 0.12 * f) * z, p.r * (0.5 + f) * z, 0, 7); g.fill();
      }
      for (const [m, t] of list) {
        const down = m.pose === 'fall', f = down ? (clock - m.at) / C.bodyMs : 0, h = Math.round(z * (m.lead ? MAN.lead : MAN[t.q.role] || MAN.foot));
        const im = pic(m.lead ? 'general' : t.q.type, m.pose, t.col, h, m.face < 0) || pic(m.lead ? 'general' : t.q.type, 'idle', t.col, h, m.face < 0);
        if (!im) continue;
        const bob = down || opt.still ? 0 : m.moving ? Math.abs(Math.sin(m.ph)) * 0.035 : Math.sin(clock / 420 + m.ph) * 0.006;
        const x = (m.x + (m.hop * 0.05 - f * 0.12) * m.face) * z, y = m.y * z;
        g.globalAlpha = (down ? Math.min(1, (1 - f) * 1.8) : 1) * 0.22; g.fillStyle = '#1c1408';
        g.beginPath(); g.ellipse(x, y - 1, im.w * 0.3, h * 0.07, 0, 0, 7); g.fill();
        g.globalAlpha = down ? Math.min(1, (1 - f) * 1.8) : 1;
        g.save(); g.translate(x, y - bob * z);
        if (down) g.rotate(-m.face * Math.min(1, f * 3.5) * 0.9); else if (m.moving) g.rotate(Math.sin(m.ph) * 0.05);
        g.drawImage(im.im, -im.w / 2, -im.h); g.restore();
      }
      for (const p of parts) {
        if (p.t < 0) continue;
        if (p.k === 'spark') {
          g.globalAlpha = 1 - p.t / p.life; g.strokeStyle = '#fff6c8'; g.lineWidth = Math.max(1, z * 0.018); g.beginPath();
          for (let i = 0; i < 4; i++) { const a = p.a + i * 1.57; g.moveTo(p.x * z, p.y * z); g.lineTo((p.x + Math.cos(a) * p.r) * z, (p.y + Math.sin(a) * p.r) * z); }
          g.stroke();
        } else if (p.k === 'arrow') {
          const f = Math.min(1, p.t / p.life), at = (u) => [p.x + (p.tx - p.x) * u, p.y + (p.ty - p.y) * u - Math.sin(u * Math.PI) * p.arc], [x, y] = at(f), [bx, by] = at(Math.max(0, f - 0.04)), a = f < 0.02 ? 0 : Math.atan2(y - by, x - bx), l = 0.15;
          g.globalAlpha = p.t > p.life ? Math.max(0, 1 - (p.t - p.life) / 500) : 1; g.strokeStyle = '#3a2815'; g.lineWidth = Math.max(1, z * 0.016);
          g.beginPath(); g.moveTo(x * z, y * z); g.lineTo((x - Math.cos(a) * l) * z, (y - Math.sin(a) * l) * z); g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0;
      if (dead) return;
      const dt = Math.min(50, now - last); last = now;
      const busy = step(dt);
      // 沒有動作時只輕輕晃動，降低更新次數省電
      if (busy || now - drawn > 90) { drawn = now; paint(); }
      if (!opt.still || busy) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && !dead) { last = performance.now(); drawn = 0; raf = requestAnimationFrame(frame); } }
    function resize() {
      const r = opt.board.getBoundingClientRect(), w = Math.round(r.width * Math.min(2.5, window.devicePixelRatio || 1));
      if (!w || w === px) return;
      px = w; cv.width = w; cv.height = Math.round(w * opt.rows / opt.cols); pic.clear(); wake();
    }
    resize();
    return { add, go, rest, clash, storm, volley, sync, rush, resize, want, count: (q) => teams.get(q).men.filter((m) => !m.lead && !m.fall).length, leader: (q) => teams.get(q).men.some((m) => m.lead && !m.fall), fallen: () => bodies.length, destroy() { dead = true; cancelAnimationFrame(raf); pic.close(); cv.remove(); } };
  }
  TK.FieldCrowd = { create, baker };
})(globalThis.TK = globalThis.TK || {});
