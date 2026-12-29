/* 指揮室（#66）：重大戰役抉擇前的簡報畫面。左邊地圖與兵力，右邊情報，下面是參謀；點參謀看他的主張與理由，地圖同時畫出那條路線。
 * 資料在各款的 briefings.js（TK.BRIEFINGS，以事件 id 對應）；沒有資料的事件照原本的流程。 */
(function (TK) {
  'use strict';
  const E = TK.Engine, SND = TK.Sound, MV = TK.MapView;
  const wan = (n) => (n >= 10000 ? `約 ${(n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')} 萬` : n >= 1000 ? `約 ${Math.round(n / 1000)} 千` : '不到 1 千');
  const COLOR = { me: '#2f6fc0', foe: '#c8322a', plan: '#d99a1c' };
  const briefing = (id) => (TK.BRIEFINGS || {})[id] || null;
  // 這個月該不該進指揮室：有簡報，而且戰線真的推到了那裡（when）
  const fits = (s, id) => { const b = briefing(id); return !!b && (!b.when || TK.Events.holds(s, b.when)); };
  const forces = (s, ids, foes) => TK.Aftermath.forces(s, ids, foes);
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
    const b = briefing(ev.id), { h } = ui, f = forces(s, b.focus, b.foes), staff = attend(s, b);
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
  /* ---------- 戰後檢討：左邊照時間看史實經過，右邊三頁：你的決定、當時不知道的事、如果當時…… ----------
   * ui：{ h, color, layer }；看完（或按 Esc 略過）呼叫 done() */
  function openReview(s, key, ui, done) {
    const r = TK.REVIEWS[key], { h } = ui, mine = TK.Aftermath.made(s, key), side = (s.factions[s.player] || {}).side;
    const canvas = h('canvas', { class: 'wr-canvas' }), text = h('div', { class: 'rv-text' }), page = h('div', { class: 'rv-page' }), dead = { v: false };
    const evOf = (id) => TK.Events.findEvent(s, id), by = (x) => (x === side ? 'me' : 'foe');
    let base = null, at = null, k = 1, step = 0, plan = null, t0 = 0, raf = 0;
    // 地圖用史實當時的歸屬，不是玩家現在的戰局
    const past = () => { const own = Object.assign({}, r.own, ...r.steps.slice(0, step + 1).map((x) => x.own || {})), cities = { ...s.cities }; for (const [id, o] of Object.entries(own)) cities[id] = { ...cities[id], owner: o, trench: 0 }; return { ...s, cities }; };
    const arrows = () => (plan ? plan.map((a) => ({ ...a, by: 'me', plan: 0 })) : r.steps[step].arrows.map((a) => ({ ...a, by: by(a.by) })));
    const paint = () => {
      raf = 0;
      if (dead.v || !base) return;
      const t = (performance.now() - t0) / 900, ctx = canvas.getContext('2d');
      ctx.drawImage(base, 0, 0);
      arrows().forEach((a, i) => { if (t > i * 0.35) drawArrow(ctx, at, a, Math.max(0.05, t - i * 0.35), k); });
      if (!plan) for (const m of r.steps[step].marks || []) drawMark(ctx, at, { ...m, by: by(m.by) }, k);
      if (t < 1 + arrows().length * 0.35) raf = requestAnimationFrame(paint);
    };
    const again = () => { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(paint); };
    const drawBase = () => {
      if (dead.v || !canvas.clientWidth) return;
      const snap = MV.snapshot(canvas, past(), { selected: null, hovered: null, targets: [], legend: false, player: s.player, color: ui.color }, ...(plan ? [plan.view.concat(plan.flatMap((a) => [a.f, a.t]).filter((x) => !Array.isArray(x))), plan.flatMap((a) => [a.f, a.t]).filter(Array.isArray)]
        : [r.steps[step].view || r.view, r.steps[step].arrows.flatMap((a) => [a.f, a.t]).concat((r.steps[step].marks || []).map((m) => m.at)).filter(Array.isArray)]));
      base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height; base.getContext('2d').drawImage(canvas, 0, 0);
      at = snap.at; k = Math.max(1.4, canvas.width / 620); again();
    };
    const dots = r.steps.map((x, i) => h('button', { class: 'rv-dot', onclick: () => { SND.ok(); show(i); } }, x.when));
    const next = h('button', { class: 'rv-next', onclick: () => { SND.ok(); show(step + 1); } }, '下一段 ▸');
    function show(i, quiet) {
      step = i; plan = null;
      dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.toggle('past', j < i); });
      next.classList.toggle('off', i >= r.steps.length - 1);
      text.replaceChildren(h('b', {}, r.steps[i].title), h('p', {}, r.steps[i].text));
      whats().forEach((x) => x.classList.remove('on'));
      if (TK.Voice && !quiet) TK.Voice.speak(r.steps[i].text, null);
      drawBase();
    }
    const whats = () => [...page.querySelectorAll('.rv-if')];
    const people = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, '')} 萬` : `${n}`);
    const now = TK.Aftermath.forces(s, r.focus, r.foes);
    const pages = {
      你的決定: () => [
        ...mine.map((id) => { const p = s.picks[id], d = r.decisions[id], ev = evOf(id), same = p.pick === d.pick;
          return h('div', { class: 'rv-card' }, h('h3', {}, ev.title, h('em', { class: same ? 'same' : 'diff' }, same ? '和史實相同' : '和史實不同')),
            h('div', { class: 'rv-vs' }, h('span', {}, '你'), h('b', {}, ev.choices[p.pick].label), h('span', {}, '史實'), h('b', {}, ev.choices[d.pick].label)), d.note ? h('p', {}, d.note) : null); }),
        h('div', { class: 'rv-card' }, h('h3', {}, '打完之後'),
          h('table', { class: 'rv-table' }, h('tr', {}, h('th', {}, ''), h('th', {}, '下決定時'), h('th', {}, '現在')),
            ...[['me', '我方兵力'], ['foe', '敵方兵力']].map(([w, label]) => h('tr', {}, h('td', {}, label), h('td', {}, people(s.picks[mine[0]][w])), h('td', {}, people(now[w].total))))),
          h('p', {}, r.key.map((id) => `${s.cities[id].name}現在由${E.factionName(s, s.cities[id].owner)}控制`).join('，') + '。')),
        h('div', { class: 'rv-card hist' }, h('h3', {}, '史實的結果'), h('p', {}, r.result)),
      ],
      當時不知道的事: () => mine.flatMap((id) => { const d = r.decisions[id], doubts = briefing(id).intel.filter((x) => !x[0]);
        return [mine.length > 1 ? h('h3', { class: 'rv-sub' }, evOf(id).title) : null,
          ...d.truth.map(([v, t], i) => h('div', { class: 'rv-card' }, h('div', { class: 'rv-doubt' }, h('em', { class: v === '屬實' ? 'same' : v === '有誤' ? 'diff' : 'half' }, v), `情報：「${doubts[i][1]}」`), h('p', {}, t))),
          ...d.unknown.map((t) => h('div', { class: 'rv-card secret' }, h('p', {}, t)))]; }),
      '如果當時……': () => [h('p', { class: 'rv-hint' }, '以下是根據史料的推測，沒有標準答案。點一下，地圖會畫出那條路線。'), ...mine.flatMap((id) => { const d = r.decisions[id], ev = evOf(id);
        return Object.entries(d.what).map(([i, t]) => { const el = h('button', { class: 'rv-card rv-if', onclick: () => {
          SND.ok(); show(d.at, true); el.classList.add('on'); // 時間回到做決定的那一刻，再畫沒走的路
          const lines = briefing(id).arrows.filter((a) => a.plan === Number(i));
          if (lines.length) { plan = lines; plan.view = briefing(id).view || briefing(id).focus; drawBase(); }
          if (document.body.classList.contains('mobile')) canvas.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } }, h('h3', {}, ev.choices[i].label, s.picks[id].pick === Number(i) ? h('em', { class: 'diff' }, '你選了這條路') : null), h('p', {}, t)); return el; }); })],
    };
    const tabs = Object.keys(pages).map((n) => h('button', { class: 'rv-tab', onclick: () => { SND.ok(); tab(n); if (document.body.classList.contains('mobile')) tabs[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, n));
    function tab(n) { tabs.forEach((t) => t.classList.toggle('on', t.textContent === n)); page.replaceChildren(...pages[n]().filter(Boolean)); page.scrollTop = 0; if (plan) { plan = null; drawBase(); } }
    const end = () => { SND.ok(); if (TK.Voice) TK.Voice.stop(); done(); };
    const el = h('div', { class: 'warroom review' },
      h('header', {}, h('span', { class: 'wr-tag' }, '戰後檢討'), h('h2', {}, r.title), h('span', { class: 'wr-when' }, r.when)),
      h('div', { class: 'wr-body' },
        h('section', { class: 'wr-map' }, canvas, h('div', { class: 'wr-legend' }, h('b', {}, '史實經過'), h('i', { class: 'me' }), '我方', h('i', { class: 'foe' }), '敵方')),
        h('section', { class: 'rv-story' }, h('div', { class: 'rv-line' }, ...dots, next), text),
        h('section', { class: 'rv-side' }, h('div', { class: 'rv-tabs' }, ...tabs), page)),
      h('footer', {}, h('button', { class: 'wr-go', onclick: end }, '結束檢討')));
    ui.layer.append(el);
    tab('你的決定');
    requestAnimationFrame(() => { if (!dead.v) show(0); });
    const onSize = () => drawBase();
    addEventListener('resize', onSize);
    return {
      el,
      key(e) {
        if (e.key === 'Escape') { end(); return true; }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { if (step < r.steps.length - 1) show(step + 1); else if (e.key === 'Enter') end(); return true; }
        if (e.key === 'ArrowLeft') { if (step) show(step - 1); return true; }
        const n = Number(e.key) - 1;
        if (tabs[n]) { tabs[n].click(); return true; }
        return false;
      },
      close() { dead.v = true; removeEventListener('resize', onSize); el.remove(); },
    };
  }
  TK.WarRoom = { open, openReview, briefing, fits, forces, attend, arrowsOf };
})(globalThis.TK = globalThis.TK || {});
