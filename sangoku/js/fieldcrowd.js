/* 走動戰場的小兵群（#77）：用一張 canvas 畫出每支部隊的一群小兵，會行軍、衝上去混戰、倒下、射箭、揚塵。
 * 只負責演出，不碰規則；人數由 fieldview.js 依剩餘兵力告知。座標單位是「格」（畫面上的欄、列），數值在 tuning.js 的 field.show。
 * 每種兵用哪張圖、怎麼射擊由 fieldart.js 決定。亂數一律用 Math.random，不可動用遊戲的亂數（會影響戰鬥結果）。 */
(function (TK) {
  'use strict';
  const Art = TK.FieldArt, R = (a, b) => a + Math.random() * (b - a);
  // 身高（格）；人數倍率（砲、戰車、飛機、船一隊只畫幾個）；移動快慢
  const MAN = { man: 0.47, horse: 0.56, gun: 0.42, tank: 0.44, plane: 0.34, ship: 0.52, general: 0.7, lead: 0.52 };
  const MANY = { man: 1, gun: 0.3, tank: 0.3, plane: 0.22, ship: 0.16 }, LIFT = 0.3; // 飛機離地幾格

  /* opt：board 棋盤元素、cols/rows 畫面格數、phone 手機、still 減少動態效果、snow 冬天、wet(cx,cy) 那格是不是水 */
  function create(opt) {
    const C = TK.TUNING.field.show, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.className = 'fcrowd';
    opt.board.append(cv);
    const teams = new Map(); // 部隊 → { x, y, face, men, k }
    let parts = [], bodies = [], px = 0, raf = 0, last = 0, drawn = 0, clock = 0, dead = false;

    const pic = Art.baker(wake);

    // ---------- 隊形 ----------
    const size = (q) => { const [lo, hi, per] = opt.phone ? C.menPhone : C.men; return Math.max(lo, Math.min(hi, Math.round(q.max / per))) * (MANY[Art.look(q).cls] || C.horseMen); };
    const want = (q) => (q.troops <= 0 ? 0 : Math.max(1, Math.ceil(size(q) * q.troops / q.max)));
    function slots(n, cls) {
      const wide = cls !== 'man', rows = Math.max(1, Math.min(wide ? 3 : 4, Math.round(Math.sqrt(n * (wide && cls !== 'horse' ? 1 : 0.62))))), per = Math.ceil(n / rows), out = [];
      for (let i = 0; i < n; i++) {
        const r = i % rows, c = Math.floor(i / rows);
        out.push([(per > 1 ? c / (per - 1) - 0.5 : 0) * 0.8 + (r % 2 ? 0.06 : -0.06) + R(-0.02, 0.02), (rows > 1 ? r / (rows - 1) : 0.6) * 0.5 - 0.04 + R(-0.015, 0.015)]);
      }
      return out;
    }
    const man = (t, off, lead) => ({ lead, off, x: t.x + 0.5 + off[0], y: t.y + 0.5 + off[1], v: R(0.85, 1.18), ph: R(0, 6.28), face: t.face, pose: 'idle', hop: 0 });
    function add(q, x, y, col) {
      const t = { q, x, y, col, face: q.side === 'a' ? 1 : -1, men: [], look: Art.look(q) };
      t.cls = t.look.cls; t.horse = t.cls === 'horse';
      teams.set(q, t);
      t.men = slots(want(q), t.cls).map((o) => man(t, o));
      if (q.gen && t.look.lead) t.men.push(man(t, [0.2 * t.face, 0.26], true));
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
        // 砲、船守在原地；拿槍的停在自己這一側對射；其他人衝進去混戰
        if (t.cls === 'gun' || t.cls === 'ship') { m.face = dx * s || m.face; if (t.look.shot) shoot(t, m, B === t ? A : B, ms, 1); continue; }
        const own = t.look.shot && !m.lead ? 0.42 : 0.22;
        m.fight = { end: clock + ms * R(0.85, 1.1), mid, side: -s * own * dx, next: 0, dx: dx * s || (Math.random() < 0.5 ? 1 : -1), rx: own > 0.3 ? 0.4 : 0 };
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
    // 一個人的射擊：箭與砲彈走拋物線，子彈筆直，砲彈落地會爆開。n 是每人幾發
    function shoot(t, m, B, ms, n) {
      const k = t.look.shot, f = m.face, high = { plane: LIFT, ship: 0.2 }[t.cls] || 0, len = { gun: 0.3, tank: 0.3, ship: 0.3 }[t.cls] || 0.16;
      for (let i = 0; i < n; i++) {
        const at = R(20, ms * 0.45) + i * ms * 0.22, x = m.x + f * len, y = m.y - 0.24 - high, tx = B.x + 0.5 + R(-0.4, 0.4), ty = B.y + 0.5 + R(-0.15, 0.4);
        if (k === 'arrow') { parts.push({ k: 'arrow', t: -at, life: ms * 0.55, x: m.x, y, tx, ty, arc: R(0.5, 0.9) }); continue; }
        if (k !== 'stone' && k !== 'bomb') parts.push({ k: 'flash', t: -at, life: 110, x, y, dx: f, r: k === 'shell' ? 0.2 : 0.11 }, { k: 'dust', t: -at, life: 500, x: x + f * 0.06, y, r: k === 'shell' ? 0.13 : 0.06, dx: f * 0.12, smoke: true });
        if (k === 'bullet') { parts.push({ k: 'bullet', t: -at, life: 130, x, y, tx, ty: ty - 0.15, arc: 0 }); continue; }
        const life = ms * (k === 'bomb' ? 0.25 : 0.45);
        parts.push({ k: 'shell', t: -at, life, x: k === 'bomb' ? tx - f * 0.1 : x, y: k === 'bomb' ? ty - LIFT - 0.3 : y, tx, ty, arc: k === 'bomb' ? 0 : R(0.5, 0.9) }, k === 'stone' ? { k: 'dust', t: -at - life, life: 600, x: tx, y: ty, r: 0.2, dx: 0 } : { k: 'boom', t: -at - life, life: 480, x: tx, y: ty, r: 0.26 });
      }
    }
    // 遠攻：弓弩放箭、槍兵開火、砲兵轟擊，飛機則飛到目標上空投彈
    function volley(a, b, ms) {
      const A = teams.get(a), B = teams.get(b) || b;
      if (!A || opt.still) return;
      const f = Math.sign(B.x - A.x);
      for (const m of A.men) {
        if (f) m.face = f;
        if (A.cls === 'plane') m.fight = { end: clock + ms * R(0.9, 1.1), fly: true, mid: [B.x + 0.5, B.y + 0.5], side: 0, next: Infinity, dx: f || m.face, rx: 0.4, ry: 0.25 }, spot(m);
        else { m.shoot = clock + R(0, ms * 0.3); m.stand = clock + ms * 1.3; }
        if (A.look.shot && !(m.lead && A.cls !== 'man')) shoot(A, m, B, ms, { man: 2, horse: 2, plane: 3 }[A.cls] || 1);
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
      if (!lead && q.gen && t.look.lead && q.troops > 0) t.men.push(man(t, [0.2 * t.face, 0.26], true));
      // 人少了就往中間靠攏
      const left = t.men.filter((m) => !m.lead && !m.fall), sl = slots(left.length, t.cls);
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
          const v = (m.fight ? C.runSpeed : C.walkSpeed) * m.v * (t.cls === 'plane' ? 1.8 : t.horse ? 1.25 : 1) * dt / 1000;
          m.moving = d > 0.015;
          if (m.moving) {
            busy = true;
            const k = Math.min(1, v / d);
            m.x += dx * k; m.y += dy * k; m.ph += dt * 0.022;
            if (Math.abs(dx) > 0.06) m.face = dx > 0 ? 1 : -1;
            if (d > 0.2 && t.cls !== 'plane' && Math.random() < (t.cls === 'man' ? 0.04 : 0.09)) dust(m.x, m.y, t.cls !== 'man');
          }
          if (m.fight) {
            busy = true;
            if (d < 0.14) m.face = m.fight.dx;
            if (clock > m.fight.next) {
              // 揮一下、收回來，偶爾換個位置
              m.pose = m.pose === 'attack' ? 'idle' : 'attack'; m.fight.next = clock + R(150, 340);
              if (m.pose === 'attack') { m.hop = 1; if (Math.random() < 0.4) spot(m); if (t.look.shot && !m.lead) shoot(t, m, { x: m.x - 0.5 + m.fight.dx * 0.5, y: m.y - 0.5 }, 100, 1); else if (d < 0.3 && Math.random() < 0.18) parts.push({ k: 'spark', t: 0, life: 170, x: m.x + m.face * 0.16, y: m.y - 0.18, r: R(0.05, 0.1), a: R(0, 3) }); if (Math.random() < 0.25) dust(m.x, m.y); }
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
      for (const p of parts) if (p.t >= 0 && (p.k === 'dust' || p.k === 'splash')) {
        const f = p.t / p.life;
        g.globalAlpha = (1 - f) * (p.k === 'splash' ? 0.7 : 0.5); g.fillStyle = p.smoke ? '#d8d4cb' : p.k === 'splash' ? '#e4f3f8' : opt.snow ? '#f4f7f7' : '#d9c7a0';
        g.beginPath(); g.arc((p.x + p.dx * f) * z, (p.y - 0.12 * f) * z, p.r * (0.5 + f) * z, 0, 7); g.fill();
      }
      for (const [m, t] of list) {
        const down = m.pose === 'fall', f = down ? (clock - m.at) / C.bodyMs : 0, kind = m.lead ? t.look.lead : t.look.art;
        const h = Math.round(z * (m.lead ? MAN[kind] || MAN.lead : MAN[t.cls])), im = pic(kind, m.pose, t.col, h, m.face < 0) || pic(kind, 'idle', t.col, h, m.face < 0);
        if (!im) continue;
        const bob = down || opt.still ? 0 : m.moving ? Math.abs(Math.sin(m.ph)) * 0.035 : Math.sin(clock / 420 + m.ph) * 0.006;
        const x = (m.x + (m.hop * 0.05 - f * 0.12) * m.face) * z, y = m.y * z;
        g.globalAlpha = (down ? Math.min(1, (1 - f) * 1.8) : 1) * 0.22; g.fillStyle = '#1c1408';
        g.beginPath(); g.ellipse(x, y - 1, im.w * 0.3, h * 0.07, 0, 0, 7); g.fill();
        g.globalAlpha = down ? Math.min(1, (1 - f) * 1.8) : 1;
        if (m.lead && t.look.flag && !down) Art.banner(g, x - m.face * h * 0.28, y, h * 1.55, m.face, t.col, opt.label ? opt.label(t.q) : '', opt.nation && opt.nation(t.q.side), clock + m.ph * 100);
        g.save(); g.translate(x, y - bob * z - (t.cls === 'plane' ? LIFT * z * (1 - f) : 0));
        if (down) g.rotate(-m.face * Math.min(1, f * 3.5) * 0.9); else if (m.moving) g.rotate(Math.sin(m.ph) * 0.05);
        g.drawImage(im.im, -im.w / 2, -im.h); g.restore();
      }
      for (const p of parts) {
        if (p.t < 0) continue;
        if (p.k === 'spark') {
          g.globalAlpha = 1 - p.t / p.life; g.strokeStyle = '#fff6c8'; g.lineWidth = Math.max(1, z * 0.018); g.beginPath();
          for (let i = 0; i < 4; i++) { const a = p.a + i * 1.57; g.moveTo(p.x * z, p.y * z); g.lineTo((p.x + Math.cos(a) * p.r) * z, (p.y + Math.sin(a) * p.r) * z); }
          g.stroke();
        } else if (p.k === 'flash') Art.flash(g, p.x * z, p.y * z, p.r * z, p.dx || 1, p.t / p.life);
        else if (p.k === 'boom') Art.boom(g, p.x * z, p.y * z, p.r * z, p.t / p.life);
        else if (p.k === 'shell') { const f = p.t / p.life; g.globalAlpha = 1; g.fillStyle = '#2b2622'; g.beginPath(); g.arc((p.x + (p.tx - p.x) * f) * z, (p.y + (p.ty - p.y) * f - Math.sin(f * Math.PI) * p.arc) * z, Math.max(1.5, z * 0.028), 0, 7); g.fill(); }
        else if (p.k === 'bullet') { const f = p.t / p.life, b = Math.max(0, f - 0.3); g.globalAlpha = 0.9; g.strokeStyle = '#ffe9a0'; g.lineWidth = Math.max(1, z * 0.014); g.beginPath(); g.moveTo((p.x + (p.tx - p.x) * b) * z, (p.y + (p.ty - p.y) * b) * z); g.lineTo((p.x + (p.tx - p.x) * f) * z, (p.y + (p.ty - p.y) * f) * z); g.stroke(); } else if (p.k === 'arrow') {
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
  TK.FieldCrowd = { create };
})(globalThis.TK = globalThis.TK || {});
