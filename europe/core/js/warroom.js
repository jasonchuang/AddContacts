/* 指揮室（#66）：重大戰役抉擇前的簡報畫面。左邊地圖與兵力，右邊情報，下面是參謀；點參謀看他的主張與理由，地圖同時畫出那條路線。
 * 資料在各款的 briefings.js（TK.BRIEFINGS，以事件 id 對應）；沒有資料的事件照原本的流程。 */
(function (TK) {
  'use strict';
  const E = TK.Engine, SND = TK.Sound, MV = TK.MapView;
  const wan = (n) => (n >= 10000 ? `約 ${(n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')} 萬` : n >= 1000 ? `約 ${Math.round(n / 1000)} 千` : '不到 1 千');
  const COLOR = { me: '#2f6fc0', foe: '#c8322a', plan: '#d99a1c' };
  const briefing = (id) => (TK.BRIEFINGS || {})[id] || null;
  // 這一帶兩邊的兵力（同陣營的盟友算我方，中立不算）
  function forces(s, ids) {
    const sum = () => ({ total: 0, mix: E.emptyUnits() }), r = { me: sum(), foe: sum() };
    for (const id of ids) {
      const c = s.cities[id];
      const k = !c || !c.owner ? null : c.owner === s.player || E.allied(s, c.owner, s.player) ? 'me' : E.enemies(s, c.owner, s.player) ? 'foe' : null;
      if (!k) continue;
      const m = E.mixOf(c);
      r[k].total += c.troops;
      for (const u of E.UNIT_KEYS) r[k].mix[u] += m[u] || 0;
    }
    return r;
  }
  // 能出席的參謀：陣亡、被俘或退場的不會出現
  const attend = (s, b) => b.staff.filter((x) => s.generals[x.who] && (s.generals[x.who].status === 'active' || s.generals[x.who].ruler));
  // 地圖上的箭頭：起點的城換了主人就不畫（例：巴黎已經失守，就不會有從巴黎來的援軍）
  function arrowsOf(s, b, pick) {
    const side = (o) => (o === s.player || E.allied(s, o, s.player) ? 'me' : E.enemies(s, o, s.player) ? 'foe' : '');
    return b.arrows.filter((a) => (a.plan === undefined || a.plan === pick) && (Array.isArray(a.f) || (s.cities[a.f] && side(s.cities[a.f].owner) === a.by)));
  }

  function drawArrow(ctx, at, a, t, k) {
    const p = at(a.f), q = at(a.t), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const city = (v) => (Array.isArray(v) ? 0 : 20 * k), from = Math.min(0.3, city(a.f) / len), to = 1 - Math.min(0.3, city(a.t) / len); // 不要蓋住城
    const bend = len * (a.plan === undefined ? 0.13 : -0.13), mx = (p[0] + q[0]) / 2 + nx * bend, my = (p[1] + q[1]) / 2 + ny * bend;
    const pt = (u) => [(1 - u) ** 2 * p[0] + 2 * u * (1 - u) * mx + u * u * q[0], (1 - u) ** 2 * p[1] + 2 * u * (1 - u) * my + u * u * q[1]];
    const end = from + (to - from) * Math.min(1, t), n = 26, L = [], R = [], w = (a.plan === undefined ? 6 : 8) * k;
    for (let i = 0; i <= n; i++) {
      const u = from + (end - from) * i / n, c = pt(u), d = pt(Math.min(1, u + 0.01)), l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, x = -(d[1] - c[1]) / l, y = (d[0] - c[0]) / l, g = w * (0.35 + 0.65 * i / n);
      L.push([c[0] + x * g, c[1] + y * g]); R.push([c[0] - x * g, c[1] - y * g]);
    }
    const tip = pt(end), back = pt(Math.max(0, end - 0.02)), l = Math.hypot(tip[0] - back[0], tip[1] - back[1]) || 1, ux = (tip[0] - back[0]) / l, uy = (tip[1] - back[1]) / l;
    ctx.beginPath(); L.forEach((c, i) => ctx[i ? 'lineTo' : 'moveTo'](...c));
    ctx.lineTo(tip[0] - uy * w * 2.1, tip[1] + ux * w * 2.1); ctx.lineTo(tip[0] + ux * w * 3, tip[1] + uy * w * 3); ctx.lineTo(tip[0] + uy * w * 2.1, tip[1] - ux * w * 2.1);
    R.reverse().forEach((c) => ctx.lineTo(...c)); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 2 * k; ctx.fillStyle = a.plan === undefined ? COLOR[a.by] : COLOR.plan;
    if (a.maybe) { ctx.globalAlpha = 0.28; ctx.fill(); ctx.globalAlpha = 1; ctx.setLineDash([6 * k, 4 * k]); ctx.strokeStyle = COLOR[a.by]; ctx.stroke(); ctx.setLineDash([]); } else { ctx.globalAlpha = 0.88; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,250,235,.95)'; ctx.stroke(); }
  }

  // 不在城裡的部隊（艦隊、救援縱隊）：一顆圓點加名牌
  function drawMark(ctx, at, m, k) {
    const [x, y] = at(m.at), col = COLOR[m.by];
    ctx.font = `bold ${Math.round(15 * k)}px "Kai", "Body", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(m.text).width + 16 * k;
    ctx.setLineDash(m.maybe ? [4 * k, 3 * k] : []); ctx.lineWidth = 2 * k; ctx.strokeStyle = m.maybe ? col : '#fff8e6'; ctx.fillStyle = m.maybe ? '#f3ead2' : col;
    ctx.beginPath(); ctx.arc(x, y, 6 * k, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(x - w / 2, y - 34 * k, w, 23 * k); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = m.maybe ? col : '#fff8e6'; ctx.fillText(m.text, x, y - 22 * k);
  }

  // ui：{ h, face, color, layer }；回傳 { el, close }，按「下決定」時呼叫 decide()
  function open(s, ev, ui, decide) {
    const b = briefing(ev.id), { h } = ui, f = forces(s, b.focus), staff = attend(s, b);
    const canvas = h('canvas', { class: 'wr-canvas' }), speech = h('div', { class: 'wr-speech' }), dead = { v: false };
    let base = null, at = null, k = 1, pick = null, t0 = 0, raf = 0;
    const paint = () => {
      raf = 0;
      if (dead.v || !base) return;
      const t = (performance.now() - t0) / 700, ctx = canvas.getContext('2d');
      ctx.drawImage(base, 0, 0);
      for (const a of arrowsOf(s, b, pick)) drawArrow(ctx, at, a, a.plan === undefined ? 1 : Math.max(0.05, t), k);
      for (const m of b.marks || []) drawMark(ctx, at, m, k);
      if (t < 1) raf = requestAnimationFrame(paint);
    };
    const again = () => { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(paint); };
    const drawBase = () => {
      if (dead.v || !canvas.clientWidth) return;
      const snap = MV.snapshot(canvas, s, { selected: null, hovered: null, targets: [], legend: false, player: s.player, color: ui.color }, b.view || b.focus, b.arrows.flatMap((a) => [a.f, a.t]).filter(Array.isArray));
      base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height; base.getContext('2d').drawImage(canvas, 0, 0);
      at = snap.at; k = Math.max(1.4, canvas.width / 620); again();
    };
    const bar = (who, x, all) => h('div', { class: 'wr-force ' + who }, h('b', {}, who === 'me' ? '我方' : '敵方'), h('span', { class: 'wr-num' }, x.total ? wan(x.total) : '沒有部隊'),
      h('div', { class: 'wr-bar' }, h('i', { style: `width:${Math.round(x.total / Math.max(1, all) * 100)}%` })),
      h('small', {}, E.UNIT_KEYS.filter((u) => x.mix[u] >= x.total * 0.05).map((u) => `${E.UNITS[u].name}\u00a0${Math.round(x.mix[u] / Math.max(1, x.total) * 100)}%`).join('　')));
    const show = (x, i) => {
      pick = x.pick; SND.ok();
      cards.forEach((c, j) => c.classList.toggle('on', i === j));
      speech.replaceChildren(h('div', { class: 'wr-say' }, h('b', {}, x.who), `「${x.say}」`), h('p', {}, x.why), h('div', { class: 'wr-pick' }, '主張：', h('b', {}, ev.choices[x.pick].label)));
      speech.classList.remove('in'); void speech.offsetWidth; speech.classList.add('in');
      if (TK.Voice) TK.Voice.speak(x.why, s.generals[x.who]);
      again();
    };
    const cards = staff.map((x, i) => h('button', { class: 'wr-man', onclick: () => show(x, i) }, ui.face(s.generals[x.who], 'head', 0, 0, 'wr-face'), h('span', { class: x.who.length > 5 ? 'long' : '' }, x.who)));
    const go = () => { SND.ok(); if (TK.Voice) TK.Voice.stop(); decide(); };
    speech.append(h('p', { class: 'wr-hint' }, staff.length ? '點參謀的頭像，聽他的主張；地圖會畫出他說的路線。' + (document.body.classList.contains('mobile') ? '往下滑看情報與兵力。' : '') : '參謀都不在身邊，只能靠自己判斷。'));
    const el = h('div', { class: 'warroom' },
      h('header', {}, h('span', { class: 'wr-tag' }, '指揮室'), h('h2', {}, ev.title), h('span', { class: 'wr-when' }, `${s.year} 年 ${s.month} 月・${b.place}`)),
      h('div', { class: 'wr-body' },
        h('section', { class: 'wr-map' }, canvas,
          h('div', { class: 'wr-legend' }, h('i', { class: 'me' }), '我方', h('i', { class: 'foe' }), '敵方', h('i', { class: 'maybe' }), '推測', h('i', { class: 'plan' }), '參謀的主張')),
        h('section', { class: 'wr-info' }, h('p', { class: 'wr-now' }, b.now),
          h('h3', {}, '手上的情報'), h('ul', { class: 'wr-intel' }, ...b.intel.map(([sure, text], i) => h('li', { class: sure ? 'sure' : 'doubt', style: `animation-delay:${0.25 + i * 0.22}s` }, h('em', {}, sure ? '可靠' : '未證實'), h('span', {}, text))))),
        h('section', { class: 'wr-forces' }, h('h3', {}, '這一帶的兵力'), bar('me', f.me, f.me.total + f.foe.total), bar('foe', f.foe, f.me.total + f.foe.total)),
        h('section', { class: 'wr-staff' }, h('div', { class: 'wr-men' }, ...cards), speech)),
      h('footer', {}, h('button', { class: 'wr-go', onclick: go }, '下決定')));
    ui.layer.append(el);
    requestAnimationFrame(drawBase);
    const onSize = () => drawBase();
    addEventListener('resize', onSize);
    return {
      el, decide: go,
      key(e) {
        if (e.key === 'Enter' || e.key === 'Escape') { go(); return true; }
        const n = Number(e.key) - 1;
        if (cards[n]) { cards[n].click(); return true; }
        return false;
      },
      close() { dead.v = true; removeEventListener('resize', onSize); el.remove(); },
    };
  }
  TK.WarRoom = { open, briefing, forces, attend, arrowsOf };
})(globalThis.TK = globalThis.TK || {});
