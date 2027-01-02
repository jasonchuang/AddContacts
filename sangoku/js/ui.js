/* 介面：90 年代策略遊戲風格（原創）。視窗堆疊、游標選單、表格選擇、軍師訊息、像素戰鬥。 */
(function (TK) {
  'use strict';
  const E = TK.Engine, SND = TK.Sound, MV = TK.MapView, PT = TK.Portrait;
  const AUTO_KEY = 'qunxiong.auto.v1';
  const SLOT_KEY = (n) => `qunxiong.slot${n}.v1`;
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const SEASON = (m) => ['春', '夏', '秋', '冬'][Math.floor((m - 1) / 3)];
  const UK = ['spear', 'cav', 'xbow'];

  let S = null;
  let selected = null;
  let hovered = null;
  let busy = false;
  let blink = false;
  let rootKey = null;
  let battleKey = null;
  let rootMenu = null;
  let cityRoster = false;

  // ---------- 小工具 ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
    return el;
  }
  const fmt = (n) => String(Math.round(n));
  function fmtW(n) {
    n = Math.round(n);
    if (Math.abs(n) >= 10000) return `${(n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')}萬`;
    return String(n);
  }
  function color(fid) {
    if (fid && S && S.factions[fid]) return S.factions[fid].color;
    const f = fid && TK.SCENARIO.factions.find((x) => x.id === fid);
    return f ? f.color : '#9a948a';
  }
  const sealChar = (name) => (name ? TK.surname(name) : '空'); // 勢力印章：君主的姓（曹操→曹、公孫瓚→公孫）
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch (e) { return null; } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- 畫面縮放 ----------
  // 手機直向：改用直式版面（地圖在上、指令在下），不再整張縮放
  const isMobile = () => innerWidth < innerHeight && innerWidth <= 820;
  function fit() {
    const mobile = isMobile();
    const was = document.body.classList.contains('mobile');
    document.body.classList.toggle('mobile', mobile);
    if (mobile) $('app').style.transform = 'none';
    else {
      const s = Math.min(innerWidth / 1280, innerHeight / 800);
      $('app').style.transform = `translate(-50%, -50%) scale(${s})`;
    }
    if (was !== mobile && S) render();
  }

  // ---------- 武將肖像 ----------
  let portraitSet = store('qunxiong.portraitSet') === 'original' ? 'original' : 'fenghuo';
  const faceCache = new Map();
  // 頭像網址：有插畫就直接用插畫（JPG／WebP），否則用程式繪製的 SVG。
  // 不再經過 canvas 轉成 PNG：手機（尤其 iPhone Safari）同時解碼大量大圖時會超過記憶體上限而變成空白。
  // 裁切交給 CSS 的 object-fit: cover。
  function faceURL(g, mode) {
    const col = color(g.faction || g.formerFaction);
    const key = `${g.id}|${col}|${mode}|${g.ruler ? 1 : 0}`; // 繼位成為君主時換成君主頭像
    if (!faceCache.has(key)) {
      const art = PT.art && PT.art(g, mode, portraitSet);
      faceCache.set(key, Promise.resolve(art || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PT.svg(g, col, mode))));
    }
    return faceCache.get(key);
  }
  function face(g, mode, w, hgt, cls) {
    const img = h('img', { class: 'face ' + (cls || ''), alt: g ? g.name : '' });
    if (g) faceURL(g, mode || 'head').then((u) => { if (u) img.src = u; });
    return img;
  }

  // ---------- 軍師訊息視窗 ----------
  const msgQ = [];
  let typing = false;
  let waitResolve = null;
  let currentMsg = null;
  // 立即提示（不排在訊息佇列後面）：不能執行的原因等，幾秒後淡出（#20）
  let toastTimer = null;
  function toast(text) {
    let el = document.getElementById('toast');
    if (!el) { el = h('div', { id: 'toast', role: 'status' }); document.body.append(el); }
    el.textContent = text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }
  // 拒絕：錯誤音效＋立即提示＋訊息列。訊息列可能還在播前面的對白，只用 say 會讓人以為按了沒反應（#54）
  function deny(speaker, text) { SND.error(); toast(text); say(speaker, text); }
  function say(speaker, text, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      msgQ.push({ speaker, text, wait: !!opts.wait, resolve });
      if (!typing && !waitResolve) nextMsg();
    });
  }
  function nextMsg() {
    const m = msgQ.shift();
    if (!m) { typing = false; currentMsg = null; return; }
    typing = true;
    currentMsg = m;
    const g = typeof m.speaker === 'string' ? (S && S.generals[m.speaker]) : m.speaker;
    const faceEl = $('msg-face');
    if (g) {
      faceEl.classList.remove('hidden');
      faceEl.removeAttribute('src');
      faceURL(g, 'head').then((u) => { if (u && currentMsg === m) faceEl.src = u; });
      $('msg-name').textContent = g.name;
    } else {
      faceEl.classList.add('hidden');
      $('msg-name').textContent = typeof m.speaker === 'string' ? m.speaker : '';
    }
    const el = $('msg-text');
    el.textContent = '';
    $('msg-more').classList.add('hidden');
    const chars = Array.from(m.text || '');
    let i = 0;
    m.skip = () => { i = chars.length; };
    const tick = () => {
      if (i < chars.length) {
        el.textContent += chars[i];
        if (i % 2 === 0) SND.type();
        i++;
        setTimeout(tick, 22);
        return;
      }
      el.textContent = m.text || '';
      typing = false;
      if (m.wait || msgQ.length) {
        $('msg-more').classList.remove('hidden');
        waitResolve = () => { waitResolve = null; $('msg-more').classList.add('hidden'); m.resolve(); nextMsg(); };
      } else {
        m.resolve();
        nextMsg();
      }
    };
    tick();
  }
  function advanceMsg() {
    if (typing && currentMsg && currentMsg.skip) { currentMsg.skip(); return true; }
    if (waitResolve) { SND.cursor(); waitResolve(); return true; }
    return false;
  }

  // ---------- 視窗堆疊 ----------
  const stack = [];
  function pushWin(win, opts) {
    opts = opts || {};
    const depth = stack.length;
    if (opts.shade) {
      win.shade = h('div', { class: 'shade', onclick: () => { if (win.onKey) win.onKey({ key: 'Escape' }); } });
      $('layer').append(win.shade);
    }
    const el = win.el;
    if (!opts.noCancel && !el.querySelector(':scope > .win-x')) {
      el.prepend(h('button', { class: 'win-x', title: '關閉（Esc）', onclick: (e) => { e.stopPropagation(); if (win.onKey) win.onKey({ key: 'Escape' }); else { SND.cancel(); popWin(); } } }, '✕'));
    }
    if (opts.full) {
      el.style.inset = '0';
    } else if (opts.center) {
      el.style.left = '50%'; el.style.top = '50%'; el.style.transform = 'translate(-50%, -50%)';
    } else {
      el.style.left = `${(opts.x != null ? opts.x : 420) + depth * 24}px`;
      el.style.top = `${(opts.y != null ? opts.y : 96) + depth * 24}px`;
    }
    if (opts.width) el.style.width = `${opts.width}px`;
    $('layer').append(el);
    stack.push(win);
    return win;
  }
  function popWin() {
    const w = stack.pop();
    if (!w) return;
    w.el.remove();
    if (w.shade) w.shade.remove();
  }
  function closeAll() { while (stack.length) popWin(); }
  // 視窗疊加時點到下層：先關掉上層、回到那一層，不直接執行點到的項目（#20）
  document.addEventListener('click', (e) => {
    if (stack.length < 2 || !e.target.closest) return;
    const w = e.target.closest('.win');
    const k = stack.findIndex((x) => x.el === w);
    if (k < 0 || k === stack.length - 1) return;
    e.stopPropagation(); e.preventDefault();
    while (stack.length > k + 1) popWin();
    SND.cancel();
  }, true);

  // 選單圖示：依項目名稱自動配上彩色圖示（也可在項目上指定 icon / unit）
  const MENU_ICON = {
    內政: 'domestic', 軍事: 'military', 人事: 'personnel', 外交: 'diplo', 情報: 'info', 系統: 'system', 結束本月: 'endturn',
    開墾: 'farm', 商業: 'commerce', 巡察: 'order', 築城: 'defense', 訓練: 'train',
    徵兵: 'draft', 出征: 'attack', 移動: 'move', 搜索: 'search', 交易: 'commerce', 送禮: 'reward', 登用: 'recruit', 挖角: 'recruit', 犒賞: 'reward', 賞賜: 'reward', 俘虜: 'prisoner', 任命: 'appoint', 委任: 'city', 霸業: 'seal', 軍師: 'info', 太守: 'city',
  };
  const UNIT_BY_NAME = { 槍兵: 'spear', 騎兵: 'cav', 弩兵: 'xbow' };
  function svgNode(str) {
    const t = document.createElement('template');
    t.innerHTML = str.trim();
    return t.content.firstChild;
  }
  function menuIcon(it) {
    const unit = it.unit || UNIT_BY_NAME[it.label];
    if (unit && S) return h('span', { class: 'mi unit' }, svgNode(TK.Icons.unit(unit, color(S.player))));
    const name = it.icon || MENU_ICON[it.label];
    return name && TK.Icons.ICONS[name] ? h('span', { class: 'mi' }, svgNode(TK.Icons.icon(name))) : null;
  }

  // 游標選單
  function makeMenu(items, onChoose, opts) {
    opts = opts || {};
    const ul = h('ul', { class: 'menu' + (opts.cols ? ' menu-cols' : '') });
    const m = { ul, items, index: Math.max(0, items.findIndex((x) => !x.off)) };
    m.render = () => {
      ul.replaceChildren(...items.map((it, i) => h('li', {
        class: (i === m.index ? 'sel ' : '') + (it.off ? 'off ' : '') + (it.cls || ''),
        'data-group': it.group, title: it.off ? (busy ? '處理中' : it.why) : it.hint,
        // 滑鼠移入只換醒目標示、不重畫：重畫會把正要點的元素換掉，造成要點兩次（#20 #27）
        onpointerenter: (e) => { if (e.pointerType === 'mouse' && m.index !== i) { m.index = i; [...ul.children].forEach((li, k) => li.classList.toggle('sel', k === i)); } },
        onclick: () => { m.index = i; m.choose(); },
      }, menuIcon(it), h('span', { class: 'lbl' }, it.label), it.hint ? h('span', { class: 'hint' }, it.hint) : null)));
    };
    m.choose = () => {
      const it = items[m.index];
      if (!it || it.off) {
        SND.error();
        // 不能執行時一定要說原因（#20）：處理中、遊戲結束，或項目自己的說明
        if (it) toast(busy ? '正在演出或處理中，請稍候（或按 Enter 看完訊息）。' : S && S.over ? '遊戲已經結束了。' : it.why || '這個指令現在不能用。');
        return;
      }
      SND.ok();
      onChoose(it, m.index);
    };
    m.onKey = (e) => {
      const step = opts.cols === true ? 2 : opts.cols || 1;
      if (e.key === 'ArrowDown') { m.index = (m.index + step) % items.length; SND.cursor(); m.render(); }
      else if (e.key === 'ArrowUp') { m.index = (m.index - step + items.length) % items.length; SND.cursor(); m.render(); }
      else if (opts.cols && e.key === 'ArrowRight') { m.index = Math.min(items.length - 1, m.index + 1); SND.cursor(); m.render(); }
      else if (opts.cols && e.key === 'ArrowLeft') { m.index = Math.max(0, m.index - 1); SND.cursor(); m.render(); }
      else if (e.key === 'Enter' || e.key === ' ') m.choose();
      else return false;
      return true;
    };
    m.render();
    return m;
  }

  const CHOICE_WAIT = 600; // 抉擇視窗剛跳出來時，這段時間（毫秒）不收 Enter／空白鍵，免得連按看劇情時誤選（#68）；滑鼠與觸控不受影響
  function menuWin(title, items, onCancel, opts) {
    opts = opts || {};
    const el = h('div', { class: 'win pop' + (opts.cls ? ' ' + opts.cls : '') }, title ? h('h3', {}, title) : null, opts.info || null);
    const win = { el };
    let born = Infinity; // 從視窗真的畫到螢幕上才開始算，手機或電腦卡住時也不會提早收鍵
    requestAnimationFrame(() => { born = performance.now(); });
    const m = makeMenu(items, (it) => it.act(), opts);
    el.append(m.ul);
    win.onKey = (e) => {
      if (opts.cls === 'choice' && (e.key === 'Enter' || e.key === ' ') && performance.now() - born < CHOICE_WAIT) return true;
      if (e.key === 'Escape') { if (opts.noCancel) return true; SND.cancel(); popWin(); if (onCancel) onCancel(); return true; }
      return m.onKey(e);
    };
    win.menu = m;
    return pushWin(win, opts);
  }

  // 表格選擇；multi 時可勾選多列
  function tableWin(title, cols, rows, onPick, opts) {
    opts = opts || {};
    const el = h('div', { class: 'win pop' }, h('h3', {}, title),
      opts.multi ? h('div', { class: 'dim multi-hint' }, `點一下勾選或取消（●）${opts.max ? `，最多 ${opts.max} 名` : ''}；選好後按下方「決定」。${opts.note || ''}`) : null);
    const win = { el, index: Math.max(0, rows.findIndex((r) => !r.off)), marks: new Set(opts.marks || []) };
    const side = opts.side ? h('div', { class: 'side-card' }) : null;
    const table = h('table', { class: 'grid' });
    const scroller = h('div', { class: 'tscroll', style: `max-height:${opts.maxH || 500}px;overflow:auto;flex:1` }, table);
    el.append(side ? h('div', { class: 'with-side' }, scroller, side) : scroller);
    const info = opts.info ? h('div', { class: 'info' }) : null;
    if (info) el.append(info);
    // 多選時，「決定」是固定在視窗底部的按鈕
    const decide = opts.multi ? h('button', { class: 'act primary', onclick: () => { win.index = rows.length; choose(); } }) : null;
    if (decide) el.append(h('div', { class: 'win-foot' }, decide, opts.all ? h('button', { class: 'act all', onclick: () => { const ok = rows.map((r, i) => i).filter((i) => !rows[i].off); win.marks = new Set(ok.every((i) => win.marks.has(i)) ? [] : ok); SND.cursor(); render(); } }, '全選') : null, h('button', { class: 'act', onclick: () => win.onKey({ key: 'Escape' }) }, '取消')));
    let total = rows.length + (opts.multi ? 1 : 0);
    // 排序：點欄位標題排序，再點一次反向（數字先由大到小，文字由小到大）
    const sort = { col: -1, dir: 1 };
    const cellText = (v) => (v == null ? '' : typeof v === 'object' ? (v.textContent || '') : String(v));
    const cellVal = (r, ci) => {
      const t = cellText(r.cells[ci]).replace(/,/g, '').trim();
      const m = t.match(/^-?\d+(\.\d+)?/);
      if (!m) return t;
      let n = parseFloat(m[0]);
      if (/^-?\d+(\.\d+)?萬/.test(t)) n *= 10000;
      return n;
    };
    const compareRows = (a, b) => {
      const x = cellVal(a, sort.col), y = cellVal(b, sort.col);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'zh-Hant');
      return c * sort.dir;
    };
    const sortBy = (ci) => {
      const cur = rows[win.index];
      const marked = [...win.marks].map((i) => rows[i]);
      if (sort.col === ci) sort.dir = -sort.dir;
      else { sort.col = ci; sort.dir = typeof cellVal(rows[0] || { cells: [] }, ci) === 'number' ? -1 : 1; }
      rows.sort(compareRows);
      win.index = Math.max(0, rows.indexOf(cur));
      win.marks = new Set(marked.map((r) => rows.indexOf(r)));
      SND.cursor();
      render();
    };
    const render = () => {
      const head = h('tr', {}, cols.map((c, ci) => h('th', {
        class: 'sortable' + (sort.col === ci ? ' sorted' : ''), title: '點一下排序',
        onclick: (e) => { e.stopPropagation(); sortBy(ci); },
      }, c.label, sort.col === ci ? h('span', { class: 'sarrow' }, sort.dir > 0 ? '▲' : '▼') : null)));
      const trs = rows.map((r, i) => h('tr', {
        class: (i === win.index ? 'sel ' : '') + (r.off ? 'off' : ''),
        onpointerenter: (e) => { if (e.pointerType === 'mouse' && win.index !== i) { win.index = i; hover(); } },
        onclick: () => { win.index = i; choose(); },
      }, r.cells.map((v, ci) => h('td', { class: (cols[ci].hl ? 'hl ' : '') + (opts.multi && ci === 0 && win.marks.has(i) ? 'mark' : '') },
        opts.multi && ci === 0 ? [win.marks.has(i) ? '●' : '○', v] : v))));
      if (decide) {
        decide.textContent = `決定（已選 ${win.marks.size}）`;
        const all = decide.parentNode && decide.parentNode.querySelector('.all');
        if (all) all.textContent = rows.every((r, i) => r.off || win.marks.has(i)) ? '全不選' : '全選';
        decide.classList.toggle('sel', win.index === rows.length);
        decide.disabled = !win.marks.size;
      }
      table.replaceChildren(head, ...trs);
      if (!rows.length) table.append(h('tr', {}, h('td', { colspan: cols.length, class: 'empty-list' }, '查無武將，請調整搜尋條件')));
      const selTr = table.querySelectorAll('tr')[win.index + 1];
      if (selTr && selTr.scrollIntoView && !el.querySelector('.roster-tools :focus')) selTr.scrollIntoView({ block: 'nearest' });
      if (side && rows[win.index]) side.replaceChildren(opts.side(rows[win.index]));
      if (info) info.textContent = rows[win.index] ? opts.info(rows[win.index], win) : '';
    };
    if (opts.roster) {
      el.classList.add('roster');
      const all = rows.slice();
      const query = h('input', { type: 'search', placeholder: '姓名、城市或特技', 'aria-label': '搜尋武將' });
      const status = h('select', { 'aria-label': '行動狀態' }, ['全部武將', '未行動', '已行動'].map(t => h('option', {}, t)));
      const count = h('span', { class: 'dim', 'aria-live': 'polite' }, all.length + ' 人');
      const filter = () => {
        const q = query.value.trim();
        rows = all.filter(({ g }) => [g.name, g.city, g.skill].some(v => (v || '').includes(q))
          && (!status.selectedIndex || !!g.acted === (status.selectedIndex === 2)));
        if (sort.col >= 0) rows.sort(compareRows);
        win.index = 0; total = rows.length; scroller.scrollTop = 0;
        count.textContent = total + ' 人';
        render();
      };
      query.oninput = status.onchange = filter;
      const clear = h('button', { onclick: () => { query.value = ''; status.selectedIndex = 0; filter(); } }, '清除');
      const tools = h('div', { class: 'roster-tools', onkeydown: e => {
        e.stopPropagation();
        if (e.isComposing) return;
        if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); }
        if (e.key === 'Enter' && e.target === query && total) { e.preventDefault(); query.blur(); choose(); }
      } }, query, status, clear, count, h('small', {}, '點欄名排序'));
      scroller.before(tools);
    }
    // 滑鼠移入：只換醒目標示與側欄，不重建表格、不捲動（否則點擊會落空，要點兩次）
    const hover = () => {
      table.querySelectorAll('tr').forEach((tr, k) => { if (k) tr.classList.toggle('sel', k - 1 === win.index); });
      if (side && rows[win.index]) side.replaceChildren(opts.side(rows[win.index]));
      if (info) info.textContent = rows[win.index] ? opts.info(rows[win.index], win) : '';
    };
    const choose = () => {
      if (opts.multi) {
        if (win.index === rows.length) {
          if (!win.marks.size) { SND.error(); return; }
          SND.ok();
          onPick([...win.marks].sort((a, b) => a - b).map((i) => rows[i]));
          return;
        }
        const r = rows[win.index];
        if (r.off) { SND.error(); return; }
        if (win.marks.has(win.index)) win.marks.delete(win.index);
        else if (win.marks.size < (opts.max || 99)) win.marks.add(win.index);
        else { deny(null, `最多只能選 ${opts.max} 名。`); return; }
        SND.cursor();
        render();
        return;
      }
      const r = rows[win.index];
      if (!r || r.off) { if (r && r.why) deny(null, r.why); else SND.error(); return; }
      SND.ok();
      onPick(r, win.index);
    };
    win.onKey = (e) => {
      if (!total && e.key !== 'Escape') return false;
      if (e.key === 'ArrowDown') { win.index = (win.index + 1) % total; SND.cursor(); render(); }
      else if (e.key === 'ArrowUp') { win.index = (win.index - 1 + total) % total; SND.cursor(); render(); }
      else if (e.key === 'PageDown') { win.index = Math.min(total - 1, win.index + 8); render(); }
      else if (e.key === 'PageUp') { win.index = Math.max(0, win.index - 8); render(); }
      else if (e.key === 'Enter' || e.key === ' ') choose();
      else if (e.key === 'Escape') { SND.cancel(); popWin(); if (opts.onCancel) opts.onCancel(); }
      else return false;
      return true;
    };
    render();
    return pushWin(win, opts);
  }

  // 數值輸入
  function numberWin(title, cfg, onOk) {
    let v = Math.max(cfg.min || 0, Math.min(cfg.max, cfg.value));
    const step = cfg.step || 100;
    const big = h('span', { class: 'big' });
    const info = h('div', { class: 'info' });
    const set = (nv) => { v = Math.max(cfg.min || 0, Math.min(cfg.max, nv)); SND.cursor(); render(); };
    const btn = (label, fn) => h('span', { class: 'btn', onclick: fn }, label);
    const ok = () => { if (v < (cfg.min || 0) || v <= 0) { SND.error(); return; } SND.ok(); onOk(v); };
    const cancel = () => { SND.cancel(); popWin(); };
    const el = h('div', { class: 'win pop' }, h('h3', {}, title), h('div', { class: 'numbox' },
      h('div', { class: 'arrows' }, '◀ ', big, ' ▶'),
      h('div', { class: 'btns' }, btn('-1000', () => set(v - step * 10)), btn('-100', () => set(v - step)), btn('+100', () => set(v + step)), btn('+1000', () => set(v + step * 10)), btn('最大', () => set(cfg.max))),
      h('div', { class: 'btns' }, btn('決定', ok), btn('取消', cancel))), info);
    const render = () => { big.textContent = fmt(v); info.textContent = cfg.info ? cfg.info(v) : `（${cfg.min || 0}～${cfg.max}）`; };
    const win = { el };
    win.onKey = (e) => {
      if (e.key === 'ArrowRight') set(v + step);
      else if (e.key === 'ArrowLeft') set(v - step);
      else if (e.key === 'ArrowUp') set(v + step * 10);
      else if (e.key === 'ArrowDown') set(v - step * 10);
      else if (e.key === 'Enter') ok();
      else if (e.key === 'Escape') cancel();
      else return false;
      return true;
    };
    render();
    return pushWin(win, Object.assign({ width: 460 }, cfg.pos || {}));
  }

  // 多列數值分配（兵種、金、糧）
  function allocWin(title, rows, info, onOk, opts) {
    opts = opts || {};
    const vals = rows.map((r) => Math.max(0, Math.min(r.max, r.init || 0)));
    const win = { index: 0 };
    const box = h('div', { class: 'alloc' });
    const infoEl = h('div', { class: 'info' });
    const okBtn = h('button', { class: 'act primary', onclick: () => ok() }, '決定');
    win.el = h('div', { class: 'win pop' }, h('h3', {}, title), box, infoEl,
      h('div', { class: 'win-foot' }, okBtn, h('button', { class: 'act', onclick: () => win.onKey({ key: 'Escape' }) }, '取消')));
    const values = () => { const o = {}; rows.forEach((r, i) => { o[r.key] = vals[i]; }); return o; };
    const adj = (i, d) => { vals[i] = Math.max(0, Math.min(rows[i].max, vals[i] + d)); SND.cursor(); render(); };
    const ok = () => { const v = values(); if (opts.validate && !opts.validate(v)) { if (opts.why) deny(null, opts.why(v)); else SND.error(); return; } SND.ok(); onOk(v); };
    const render = () => {
      box.replaceChildren(...rows.map((r, i) => h('div', {
        class: 'row' + (i === win.index ? ' sel' : ''),
        onpointerenter: (e) => { if (e.pointerType === 'mouse' && win.index !== i) { win.index = i; hover(); } },
      }, r.icon ? h('img', { src: r.icon }) : h('span', {}, ''), h('span', {}, r.label),
      h('span', {}, h('span', { class: 'btn', onclick: () => adj(i, -(r.step || 500)) }, '◀'), ' ', h('span', { class: 'btn', onclick: () => adj(i, r.step || 500) }, '▶'), ' ',
        // 「全」一定設為最大值（重複按不會歸零）；歸零用「零」
        h('span', { class: 'btn', onclick: () => { vals[i] = r.max; SND.cursor(); render(); } }, '全'), ' ',
        h('span', { class: 'btn', onclick: () => { vals[i] = 0; SND.cursor(); render(); } }, '零'), h('span', { class: 'have' }, ` /${fmt(r.max)}`)),
      h('span', { class: 'val' }, fmt(vals[i])))));
      okBtn.classList.toggle('sel', win.index === rows.length);
      infoEl.textContent = info ? info(values()) : '';
    };
    win.onKey = (e) => {
      if (e.key === 'ArrowDown') { win.index = (win.index + 1) % (rows.length + 1); SND.cursor(); render(); }
      else if (e.key === 'ArrowUp') { win.index = (win.index + rows.length) % (rows.length + 1); SND.cursor(); render(); }
      else if (e.key === 'ArrowRight' && win.index < rows.length) adj(win.index, e.shiftKey ? 100 : (rows[win.index].step || 500));
      else if (e.key === 'ArrowLeft' && win.index < rows.length) adj(win.index, -(e.shiftKey ? 100 : (rows[win.index].step || 500)));
      else if (e.key === 'Enter') { if (win.index === rows.length) ok(); else { win.index = rows.length; SND.cursor(); render(); } }
      else if (e.key === 'Escape') { SND.cancel(); popWin(); }
      else return false;
      return true;
    };
    render();
    return pushWin(win, Object.assign({ width: 640 }, opts.pos || {}));
  }

  function infoWin(title, content, opts) {
    opts = opts || {};
    const el = h('div', { class: 'win pop' }, h('h3', {}, title), content, h('div', { class: 'info', style: 'text-align:right' }, '（Enter／Esc 關閉）'));
    const win = { el };
    const close = () => { SND.cancel(); popWin(); if (opts.onClose) opts.onClose(); };
    el.addEventListener('click', close);
    win.onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { close(); return true; }
      return false;
    };
    return pushWin(win, opts);
  }

  function confirmWin(text, onYes, opts) {
    return menuWin(text, [{ label: '是', act: () => { popWin(); onYes(); } }, { label: '否', act: () => popWin() }], null, Object.assign({ width: 440 }, opts || {}));
  }

  // ---------- 鍵盤 ----------
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || (e.target instanceof HTMLButtonElement && ['Enter', ' '].includes(e.key))) return;
    // 輸入框（名字、房號）：只處理 Enter 與 Esc，其他按鍵照常打字
    if (e.target instanceof HTMLInputElement) {
      const top = stack[stack.length - 1];
      if ((e.key === 'Enter' || e.key === 'Escape') && top && top.onKey && top.onKey(e)) e.preventDefault();
      return;
    }
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return;
    if (battleKey) { if (battleKey(e)) e.preventDefault(); return; }
    // 視窗開著時 Enter 一律給視窗，下方的對話用點的（#59）
    if ((e.key === 'Enter' || e.key === ' ') && !stack.length && advanceMsg()) { e.preventDefault(); return; }
    const top = stack[stack.length - 1];
    if (top && top.onKey) { if (top.onKey(e)) e.preventDefault(); return; }
    if ((e.key === 'm' || e.key === 'M') && S && !stack.length && !e.ctrlKey && !e.metaKey) { toggleMsg(); e.preventDefault(); return; }
    if (rootKey && !busy && rootKey(e)) e.preventDefault();
  });

  // 畫冊沿用遊戲的取圖方式，列傳與小頭像可同時比對。
  function portraitBook() {
    const roster = new Map();
    for (const sc of TK.SCENARIOS || [TK.SCENARIO]) {
      for (const g of sc.generals) {
        if (TK.PORTRAIT_FILES['烽火_' + g.name]) roster.set(g.name, g);
      }
    }
    const names = [...roster.keys()];
    if (!names.length) return toast('沒有可比較的肖像');
    let index = Math.max(0, names.indexOf('周瑜'));
    const title = h('strong', { 'aria-live': 'polite' });
    const pair = h('div', { class: 'book-pair' });
    const list = h('div', { class: 'book-list' }, names.map((n, i) =>
      h('button', { onclick: () => draw(i) }, n)));
    const draw = i => {
      index = (i + names.length) % names.length;
      const g = roster.get(names[index]);
      title.textContent = g.name;
      [...list.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === index)));
      pair.replaceChildren(...['original', 'fenghuo'].map(style => {
        const label = style === 'original' ? '原版' : '烽火版';
        const button = h('button', { class: 'book-choice', 'aria-pressed': String(style === portraitSet),
          onclick: () => {
            portraitSet = style;
            faceCache.clear();
            const saved = store('qunxiong.portraitSet', style);
            showTitle();
            toast('已套用' + label + '肖像' + (saved ? '' : '（僅本次有效）'));
          } },
          h('img', { class: 'book-art', src: PT.art(g, 'full', style), alt: label + g.name }),
          h('span', {}, h('img', { src: PT.art(g, 'head', style), alt: '' }),
            (style === portraitSet ? '✓ ' : '') + label));
        return button;
      }));
    };
    const step = (delta, label) => h('button', { 'aria-label': label, onclick: () => draw(index + delta) }, delta < 0 ? '‹' : '›');
    const el = h('div', { class: 'win book', role: 'dialog', 'aria-label': '武將畫冊' },
      h('div', { class: 'book-head' }, step(-1, '上一位'), title, step(1, '下一位')),
      pair, list, h('div', { class: 'book-note' }, '點圖套用整套肖像，其他武將沿用原版'));
    draw(index);
    pushWin({ el, onKey(e) {
      if (e.key === 'Escape') popWin();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') draw(index + (e.key === 'ArrowLeft' ? -1 : 1));
      else return false;
      return true;
    } }, { center: true, shade: true });
  }

  // ---------- 標題 ----------
  function showTitle() {
    if (hooks.leave) hooks.leave(); // 多人連線：回標題就離開房間（之後可從「回到房間」回來）
    closeAll();
    // 上一局沒看完的對白不要帶到下一局（#59）
    msgQ.length = 0;
    if (currentMsg) { currentMsg.wait = false; if (typing) currentMsg.skip(); }
    if (waitResolve) waitResolve();
    S = null;
    TK.SCENARIO = TK.SCENARIOS ? TK.SCENARIOS[0] : TK.SCENARIO;
    if (TK.Music) { TK.Music.play('title'); if (TK.Music.prefetch) TK.Music.prefetch(['domestic', 'battle']); }
    $('game').classList.add('hidden');
    $('title').classList.remove('hidden');
    titleMenu();
  }
  // 只重畫標題選單，不動已經打開的視窗：背景載入、恢復登入完成時用（#69）
  function titleMenu() {
    const auto = meta(AUTO_KEY);
    const items = [
      // 分三區：主要（大按鈕）、連線（方塊，online.js 加入）、其他（一排小按鈕）；cls 決定版面位置（style.css 的 .title-menu）
      { label: '新遊戲', hint: '選劇本與君主', cls: 't-main t-new', act: chooseScenario },
      { label: '繼續遊戲', hint: auto || '沒有自動存檔', off: !auto, why: '還沒有自動存檔，先開始新遊戲吧。', cls: 't-main t-half', act: () => loadKey(AUTO_KEY) },
      { label: '讀取存檔', cls: 't-main t-half', act: () => slotMenu(false) },
      // 其他遊戲（楚漢、台灣、明末…）在網站的遊戲大廳
      { label: '更多遊戲', hint: '楚漢・台灣・明末…', cls: 't-tool t-wide', act: () => { location.href = 'https://jasonchuang.github.io/AddContacts/games/'; } },
      { label: `畫冊：${portraitSet === 'original' ? '原版' : '烽火版'}`, hint: '武將畫冊', cls: 't-tool t-wide', act: portraitBook },
      { label: `音效：${SND.isMuted() ? '關' : '開'}`, cls: 't-tool', act: () => { SND.toggle(); showTitle(); } },
      { label: `音樂：${TK.Music && TK.Music.isOn() ? '開' : '關'}`, cls: 't-tool', act: () => { if (TK.Music) TK.Music.toggle(); showTitle(); } },
      { label: '聲音診斷', hint: '沒有聲音時檢查', cls: 't-tool', act: soundCheck },
    ];
    if (hooks.titleItems) hooks.titleItems(items); // 多人連線、排行榜、登入（cls: t-online）
    const m = makeMenu(items, (it) => it.act());
    m.ul.classList.add('title-menu');
    $('title-menu').replaceChildren(m.ul);
    rootKey = (e) => m.onKey(e);
  }

  function meta(key) {
    const raw = store(key);
    if (!raw) return '';
    try {
      const d = JSON.parse(raw);
      return d && d.version === 1 ? `${d.year}年${d.month}月 ${d.factions[d.player].name}` : '';
    } catch (e) { return ''; }
  }

  // 卡片選擇畫面（全畫面）：cards 為 [{ el, off, act }]，方向鍵移動、Enter 決定、Esc 返回
  function cardsWin(title, sub, cards, opts) {
    opts = opts || {};
    const cols = opts.cols || 3;
    const grid = h('div', { class: 'cards', style: `grid-template-columns:repeat(${cols},1fr)` });
    const el = h('div', { class: 'win picker' },
      h('div', { class: 'pk-head' }, h('div', { class: 'pk-title' }, title), sub ? h('div', { class: 'pk-sub' }, sub) : null),
      grid,
      h('div', { class: 'pk-foot' }, h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); back(); } }, '返回')));
    const win = { el, index: Math.max(0, cards.findIndex((c) => !c.off)) };
    const render = () => cards.forEach((c, i) => c.el.classList.toggle('sel', i === win.index));
    const choose = () => { const c = cards[win.index]; if (!c || c.off) { SND.error(); return; } SND.ok(); c.act(); };
    const back = () => { SND.cancel(); popWin(); if (opts.onBack) opts.onBack(); };
    cards.forEach((c, i) => {
      c.el.classList.add('card');
      if (c.off) c.el.classList.add('off');
      c.el.addEventListener('mouseenter', () => { if (win.index !== i) { win.index = i; render(); } });
      c.el.addEventListener('click', () => { win.index = i; choose(); });
      grid.append(c.el);
    });
    win.onKey = (e) => {
      const n = cards.length;
      if (e.key === 'ArrowRight') win.index = Math.min(n - 1, win.index + 1);
      else if (e.key === 'ArrowLeft') win.index = Math.max(0, win.index - 1);
      else if (e.key === 'ArrowDown') win.index = Math.min(n - 1, win.index + cols);
      else if (e.key === 'ArrowUp') win.index = Math.max(0, win.index - cols);
      else if (e.key === 'Enter' || e.key === ' ') { choose(); return true; }
      else if (e.key === 'Escape') { back(); return true; }
      else return false;
      SND.cursor(); render();
      const sel = cards[win.index].el;
      if (sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
      return true;
    };
    render();
    return pushWin(win, { full: true });
  }

  // 選擇劇本
  function chooseScenario() {
    const list = TK.SCENARIOS || [TK.SCENARIO];
    cardsWin('選擇劇本', '從黃巾之亂到高平陵之變，選一個時代登場', list.map((sc) => ({
      el: h('div', { class: 'scard' },
        h('div', { class: 'sc-year' }, h('b', {}, String(sc.year)), '年', sc.beginner ? h('span', { class: 'rookie' }, '新手推薦') : null),
        h('div', { class: 'sc-name' }, sc.title),
        h('div', { class: 'sc-tag' }, sc.tag || ''),
        h('div', { class: 'sc-desc' }, sc.desc || ''),
        h('div', { class: 'sc-chips' }, sc.factions.slice(0, 6).map((f) => h('span', { class: 'chip', style: `--c:${f.color}` }, f.name.replace(/軍$/, ''))))),
      act: () => { TK.SCENARIO = sc; chooseFaction(); },
    })));
  }

  // 選擇君主：勢力卡片
  function chooseFaction() {
    const sc = TK.SCENARIO;
    const troopsOf = (f) => sc.cities.filter((c) => c.owner === f.id).reduce((a, c) => a + c.troops, 0);
    const diffOf = (troops) => (troops >= 60000 ? 1 : troops >= 40000 ? 2 : troops >= 30000 ? 3 : troops >= 15000 ? 4 : 5);
    // 劇本可指定難度（例如黃巾軍兵多，但開局就被天下共討）
    const diffFor = (f) => (sc.difficulty || {})[f.id] || diffOf(troopsOf(f));
    const easiest = Math.min(...sc.factions.map(diffFor));
    const cards = sc.factions.map((f) => {
      const cities = sc.cities.filter((c) => c.owner === f.id);
      const gens = sc.generals.filter((g) => g.faction === f.id).length;
      const troops = troopsOf(f);
      const diff = diffFor(f);
      const ruler = Object.assign({ id: f.ruler }, sc.generals.find((g) => g.id === f.ruler));
      const army = Math.max(1, Math.min(4, Math.round(troops / 15000)));
      return {
        el: h('div', { class: 'fcard', style: `--c:${f.color}` },
          face(ruler, 'head', 0, 0, 'fc-face'),
          h('div', { class: 'fc-main' },
            h('div', { class: 'fc-name' }, f.name, h('span', { class: 'seal', style: `background:${f.color}` }, sealChar(f.ruler))),
            h('div', { class: 'dim' }, `君主 ${f.ruler}｜${cities.map((c) => c.name).join('、') || '—'}`),
            h('div', { class: 'dim' }, `武將 ${gens} 名｜兵 ${fmtW(troops)}`),
            h('div', { class: 'fc-diff' }, '難度 ', h('span', {}, '★'.repeat(diff) + '☆'.repeat(5 - diff)), diff === easiest && diff <= 3 ? h('span', { class: 'rookie' }, '新手推薦') : null)),
          h('div', { class: 'fc-army' }, Array.from({ length: army }, () => svgNode(TK.Icons.unit('spear', f.color))))),
        act: () => setupGame(f, ruler),
      };
    });
    cardsWin(`${sc.year}年「${sc.title}」・選擇君主`, sc.desc, cards);
  }

  // 開局設定：模式與難易度
  function setupGame(f, ruler) {
    let mode = 'historical', diffKey = 'normal';
    const rows = [
      { key: 'mode', label: '模式', opts: [['historical', '歷史劇本', '依條件發生歷史事件與抉擇'], ['free', '自由模式', '不發生歷史事件，各勢力自由發展']] },
      { key: 'diff', label: '難易度', opts: Object.entries(E.DIFFICULTY).map(([k, d]) => [k, d.label, d.desc]) },
    ];
    let row = 0;
    const body = h('div', { class: 'setup' });
    const start = () => { SND.ok(); closeAll(); newGame(f.id, mode, diffKey); };
    const render = () => {
      body.replaceChildren(
        h('div', { class: 'su-top' }, face(ruler, 'full', 0, 0, 'su-face'),
          h('div', {}, h('div', { class: 'su-name', style: `color:${f.color}` }, f.name), h('div', { class: 'dim' }, `君主 ${f.ruler}`))),
        ...rows.map((r, ri) => {
          const val = r.key === 'mode' ? mode : diffKey;
          const cur = r.opts.find((o) => o[0] === val);
          return h('div', { class: 'su-row' + (ri === row ? ' focus' : '') },
            h('div', { class: 'su-label' }, r.label),
            h('div', { class: 'seg' }, r.opts.map(([k, label]) => h('button', {
              class: k === val ? 'on' : '',
              onclick: (e) => { e.stopPropagation(); row = ri; if (r.key === 'mode') mode = k; else diffKey = k; SND.cursor(); render(); },
            }, label))),
            h('div', { class: 'su-hint dim' }, cur ? cur[2] : ''));
        }),
        h('div', { class: 'su-foot' },
          h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); SND.cancel(); popWin(); } }, '返回'),
          h('button', { class: 'act primary start', onclick: (e) => { e.stopPropagation(); start(); } }, '出陣')));
    };
    const el = h('div', { class: 'win pop setup-win' }, h('h3', {}, '開局設定'), body);
    const win = { el };
    win.onKey = (e) => {
      const r = rows[row];
      const keys = r.opts.map((o) => o[0]);
      const cur = keys.indexOf(r.key === 'mode' ? mode : diffKey);
      const set = (i) => { if (r.key === 'mode') mode = keys[i]; else diffKey = keys[i]; };
      if (e.key === 'ArrowUp') row = Math.max(0, row - 1);
      else if (e.key === 'ArrowDown') row = Math.min(rows.length - 1, row + 1);
      else if (e.key === 'ArrowLeft') set(Math.max(0, cur - 1));
      else if (e.key === 'ArrowRight') set(Math.min(keys.length - 1, cur + 1));
      else if (e.key === 'Enter' || e.key === ' ') { start(); return true; }
      else if (e.key === 'Escape') { SND.cancel(); popWin(); return true; }
      else return false;
      SND.cursor(); render(); return true;
    };
    render();
    return pushWin(win, { center: true, width: 760, shade: true });
  }

  function slotMenu(saving) {
    const items = [];
    if (!saving) items.push({ label: '自動存檔', hint: meta(AUTO_KEY) || '（空）', off: !meta(AUTO_KEY), act: () => { closeAll(); loadKey(AUTO_KEY); } });
    for (let n = 1; n <= 3; n++) {
      const m = meta(SLOT_KEY(n));
      items.push({
        label: `存檔 ${n}`, hint: m || '（空）', off: !saving && !m,
        act: () => {
          closeAll();
          if (saving) say(null, store(SLOT_KEY(n), JSON.stringify(S)) ? `已存到存檔 ${n}。` : '此瀏覽器無法存檔。');
          else loadKey(SLOT_KEY(n));
        },
      });
    }
    if (hooks.slotItems) hooks.slotItems(items, saving); // 雲端存檔
    menuWin(saving ? '存檔' : '讀檔', items, null, { center: true, width: 640, shade: true });
  }

  // 多人局的存檔讀進來變成單機：其他玩家的勢力交給電腦（統一不列入最佳紀錄與排行榜）
  function toSolo(d) {
    if (!d.mp) return d;
    delete d.mp; delete d.humans;
    d.stats = Object.assign({}, d.stats, { partial: true });
    d.pending = (d.pending || []).filter((p) => (p.to || d.player) === d.player);
    return d;
  }
  function loadKey(key) {
    try {
      const d = JSON.parse(store(key) || 'null');
      if (!d || d.version !== 1) throw new Error('bad');
      if (hooks.leave) hooks.leave();
      S = toSolo(d);
      if (TK.scenarioById) TK.SCENARIO = TK.scenarioById(d.scenario);
      enterGame();
      say(null, `讀取了 ${E.dateStr(S)} 的記錄。`);
      resumeTurn(key === AUTO_KEY);
    } catch (e) { SND.error(); }
  }

  // ---------- 續玩（#67） ----------
  // 自動存檔：月底結算後存一次，抉擇做完、演出結束再各存一次，中途關掉網頁也不會漏掉或重來
  let autoLive = false; // 目前這局就是自動存檔那一局；剛開新局或讀手動存檔時先不蓋掉它，等結束本月再說
  function autosave(start) {
    if (start) autoLive = true;
    if (autoLive && S && !S.mp) store(AUTO_KEY, JSON.stringify(S)); // 多人局的進度在房間裡，不蓋掉單機的自動存檔
  }
  // 開新局時，自動存檔是空的、或那一局已經結束，就立刻接手；還在進行的舊進度先留著，等結束本月才換掉
  function autoFree() {
    try { const d = JSON.parse(store(AUTO_KEY) || 'null'); return !d || !!d.over; } catch (e) { return true; }
  }
  // 讀檔後補上還沒做完的事：這個月的抉擇與外交提議；更早以前漏掉的抉擇已經過時，略過
  async function resumeTurn(auto) {
    autoLive = auto;
    if (S.over) { checkOver(); return; }
    const now = S.year * 12 + S.month - 1;
    const list = (S.choices || []).map((id) => TK.Events.findEvent(S, id)).filter((ev) => ev && ev.choices && now - (S.events_done || {})[ev.id] <= 1);
    S.choices = list.map((ev) => ev.id);
    if (!list.length && !(S.pending || []).length) return;
    busy = true;
    renderCmd();
    try {
      await playEvents(list);
      if (!S.over && typeof proposals === 'function') await proposals();
    } catch (e) { console.error(e); }
    busy = false;
    render();
    autosave();
  }
  // ---------- 續玩結束 ----------

  function newGame(fid, mode, difficulty) {
    autoLive = autoFree();
    S = E.newGame(fid, undefined, mode, difficulty);
    E.addLog(S, `你成為了${S.factions[fid].name}的君主。目標：統一天下！`, 'major', [fid]);
    enterGame();
    const ruler = S.generals[S.factions[fid].ruler];
    busy = true;
    renderCmd(); // 開場對話與事件播放時，指令先鎖住
    holdStatus = true;
    const opening = TK.Events ? TK.Events.run(S) : [];
    autosave();
    banner().then(async () => {
      // 開場對話不擋住操作（不必先點掉訊息才能下指令）
      say(ruler, '天下大亂，正是英雄用武之時。諸位，隨我平定四方！', { wait: true });
      const adv = advisor();
      if (adv && adv !== ruler) say(adv, `主公，請在地圖上點選城市，再按${document.body.classList.contains('mobile') ? '地圖下方' : '右下'}的指令按鈕；武將卡片可以點開看詳細資料。`, { wait: true });
      await playEvents(opening);
      busy = false;
      holdStatus = false;
      render();
    });
  }

  function enterGame() {
    holdStatus = false;
    cityRoster = false;
    setMobileView('all');
    closeAll();
    if (TK.Music) TK.Music.play('domestic');
    $('title').classList.add('hidden');
    $('game').classList.remove('hidden');
    const mine = E.citiesOf(S, S.player);
    const cap = mine.find((c) => E.generalsIn(S, c.id, (g) => g.ruler && g.status === 'active').length) || mine[0];
    selected = cap ? cap.id : Object.keys(S.cities)[0];
    rootMenu = null;
    render();
    rootKey = (e) => {
      if (e.key === 'e' || e.key === 'E') { endMonth(); return true; }
      return $('cmd-win').offsetWidth && rootMenu && rootMenu.onKey(e);
    };
  }

  // ---------- 主畫面繪製 ----------
  function render() {
    if (!S) return;
    renderStatus();
    renderMap();
    renderCity();
    renderCmd();
  }

  // 頂部列：日期、勢力、資源（圖示＋數字）、常用按鈕
  // 下方訊息框可以隱藏，讓地圖往下延伸（設定記在瀏覽器）
  const MSG_KEY = 'qunxiong.nomsg';
  function msgHidden() { return document.body.classList.contains('nomsg'); }
  function applyMsgPref() { try { document.body.classList.toggle('nomsg', localStorage.getItem(MSG_KEY) === '1'); } catch (e) { /* 無法讀取時維持顯示 */ } }
  function toggleMsg() {
    document.body.classList.toggle('nomsg');
    try { localStorage.setItem(MSG_KEY, msgHidden() ? '1' : '0'); } catch (e) { /* 無法儲存就只在這次有效 */ }
    if (S) render();
  }
  applyMsgPref();
  // 手機可單看地圖或專心下令，總覽則同時保留兩區。
  const views = h('nav', { class: 'mobile-views', 'aria-label': '切換畫面' },
    [['all', '總覽'], ['map', '地圖'], ['cmd', '指令']].map(([key, label]) =>
      h('button', { 'data-view': key, onclick: () => {
        setMobileView(key);
        document.body.scrollTop = 0;
        renderMap();
      } }, label)));
  $('map-win').before(views);
  function setMobileView(key) {
    $('game').dataset.view = key;
    for (const btn of views.children) btn.setAttribute('aria-pressed', String(btn.dataset.view === key));
  }
  let showRoads = store('qunxiong.roads') !== '0';
  const roadBtn = h('button', { class: 'road-toggle', 'aria-pressed': String(showRoads), onclick: () => {
    showRoads = !showRoads;
    store('qunxiong.roads', showRoads ? '1' : '0');
    roadBtn.setAttribute('aria-pressed', String(showRoads));
    roadBtn.textContent = showRoads ? '隱藏道路' : '顯示道路';
    renderMap();
  } }, showRoads ? '隱藏道路' : '顯示道路');
  $('map-win').append(roadBtn);
  // 訊息框右上角的「×」隱藏；隱藏後地圖左下角出現「訊息」按鈕可以叫回來
  $('msg-win').append(h('button', { class: 'msg-hide', title: '隱藏訊息框（M）', onclick: (e) => { e.stopPropagation(); toggleMsg(); } }, '×'));
  $('map-win').append(h('button', { class: 'msg-show', title: '顯示訊息框（M）', onclick: (e) => { e.stopPropagation(); toggleMsg(); } }, '訊息 ▴'));

  // 換月結算後、劇情與戰鬥演出完之前，頂部數字維持演出前的樣子（避免先看到結果）
  let holdStatus = false;
  function renderStatus() {
    if (holdStatus && $('status').childElementCount) return;
    const f = S.factions[S.player];
    const p = E.powerOf(S, S.player);
    const hov = hovered && S.cities[hovered];
    const icon = (n) => svgNode(TK.Icons.icon(n));
    const res = (n, v, title) => h('span', { class: 'res', title }, icon(n), h('b', {}, v));
    const strat = E.strategistOf(S, S.player);
    const btn = (label, title, act, cls) => h('button', { class: 'tb ' + (cls || ''), title, onclick: (e) => { e.stopPropagation(); if (busy && cls !== 'snd') return; SND.ok(); act(); } }, label);
    $('status').replaceChildren(
      h('div', { class: 'brand' }, '逐鹿中原'),
      h('div', { class: 'date' }, h('small', {}, `${S.year}年`), h('b', {}, MONTHS[S.month - 1]), h('span', { class: 'season' }, SEASON(S.month))),
      h('div', { class: 'fac' }, h('span', { class: 'seal', style: `background:${f.color}` }, sealChar(f.ruler)), f.name),
      h('div', { class: 'resources' },
        res('city', p.cities, '城數'), res('troops', fmtW(p.troops), '兵力'), res('gold', fmtW(p.gold), '金'), res('food', fmtW(p.food), '糧'), res('general', p.generals, '武將')),
      h('div', { class: 'chips' },
        h('span', { class: 'chip-s' }, E.DIFFICULTY[S.difficulty || 'normal'].label),
        TK.Hegemony && TK.Hegemony.rankOf(S, S.player) ? h('span', { class: 'chip-s', title: '爵位（指令「霸業」）' }, TK.Hegemony.rankTitle(S, S.player)) : null,
        h('span', { class: 'chip-s', title: '軍師：在「任命」指定' }, `軍師 ${strat ? strat.name : '空缺'}`),
        hov ? h('span', { class: 'chip-s hov' }, `${hov.name}・${E.factionName(S, hov.owner)}・兵${fmtW(hov.troops)}`) : null),
      h('div', { class: 'grow' }),
      btn('存檔', '存檔', () => slotMenu(true)),
      btn('讀檔', '讀檔', () => slotMenu(false), 'snd'),
      btn('標題', '回到標題畫面', () => confirmWin(S.mp ? '回到標題畫面？（可從「多人連線 → 回到房間」再回來）' : '回到標題畫面？（每月會自動存檔）', showTitle), 'snd'),
      btn(TK.Music && TK.Music.isOn() ? '♪' : '♪̸', '音樂開關', () => { if (TK.Music) TK.Music.toggle(); renderStatus(); }, 'snd'),
      h('button', { class: 'tb endturn', disabled: busy || !!S.over, title: '結束本月（E）', onclick: (e) => { e.stopPropagation(); endMonth(); } }, '結束本月'));
  }

  function attackTargets() {
    const c = S.cities[selected];
    if (!c || c.owner !== S.player) return [];
    return E.neighbors(S, c.id).filter((id) => S.cities[id].owner !== S.player);
  }

  function renderMap(ghost) {
    if (!$('map').offsetWidth) return;
    MV.render($('map'), ghost || S, { selected, hovered, targets: attackTargets(), blink, color, player: S.player, showRoads });
    seasonFx();
  }
  // 地圖上飄落的雪花、花瓣、落葉（#42）：換季才重建；夏天不飄；系統「減少動態」時由 CSS 關掉
  function seasonFx() {
    const win = $('map-win'), sea = MV.seasonOf ? MV.seasonOf(S.month) : 'spring';
    if (win.dataset.season === sea) return;
    win.dataset.season = sea;
    let fx = win.querySelector('.season-fx');
    if (!fx) { fx = h('div', { class: 'season-fx', 'aria-hidden': 'true' }); win.append(fx); }
    const n = { winter: 30, spring: 16, autumn: 18 }[sea] || 0;
    fx.replaceChildren(...Array.from({ length: n }, (_, i) => h('i', {
      style: `left:${(i * 37 + 11) % 100}%;animation-delay:${-((i * 1.9) % 14).toFixed(1)}s;animation-duration:${9 + (i * 5) % 8}s;--dx:${(i % 5 - 2) * 22}px;--s:${0.7 + (i % 4) * 0.15}`,
    }, h('b'))));
  }

  // ---------- 地圖動畫：行軍、城池易手 ----------
  // 開戰前先用「戰前的歸屬」畫地圖，行軍抵達後再換成新的歸屬並插旗
  function ghostState(owners) {
    const cities = {};
    for (const [id, c] of Object.entries(S.cities)) cities[id] = id in owners ? Object.assign({}, c, { owner: owners[id] }) : c;
    return Object.assign({}, S, { cities });
  }
  // 使用者偏好減少動態，或地圖不在畫面上（手機捲動時）就不演出
  const reduceMotion = () => {
    const m = $('map');
    if (m) { const r = m.getBoundingClientRect(); if (r.bottom < 40 || r.top > innerHeight - 40 || !r.width) return true; }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  };
  // moves：[{ from, to, color, won, newColor, kind: 'attack'|'move' }]
  function animMarch(moves, ghost) {
    const map = $('map');
    if (!moves.length || !map || !MV.toScreen || reduceMotion() || !document.body.animate) { renderMap(); return Promise.resolve(); }
    if (ghost) renderMap(ghost);
    const layer = h('div', { class: 'march-layer' });
    document.body.append(layer);
    const DUR = 900;
    const jobs = moves.map((m, i) => new Promise((resolve) => {
      const a = S.cities[m.from], b = S.cities[m.to];
      const [x0, y0] = MV.toScreen(map, a.x, a.y), [x1, y1] = MV.toScreen(map, b.x, b.y);
      const delay = i * 120;
      // 行軍路線（虛線逐漸畫出）
      const len = Math.hypot(x1 - x0, y1 - y0);
      const line = h('div', { class: 'mline', style: `left:${x0}px;top:${y0}px;width:${len}px;transform:rotate(${Math.atan2(y1 - y0, x1 - x0)}rad);border-color:${m.color}` });
      const army = h('div', { class: 'march ' + (m.kind || 'attack'), style: `left:${x0}px;top:${y0}px` },
        h('span', { class: 'mflag', style: `background:${m.color}` }), h('span', { class: 'mdust' }));
      layer.append(line, army);
      line.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: DUR, delay, easing: 'ease-in-out', fill: 'both' });
      const mv = army.animate([{ transform: 'translate(-50%,-80%) scale(.8)' }, { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-80% + ${y1 - y0}px)) scale(1)` }],
        { duration: DUR, delay, easing: 'ease-in-out', fill: 'forwards' });
      mv.onfinish = () => {
        if (m.kind === 'move') { army.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = resolve; return; }
        // 交鋒：刀光一閃；攻下時插上新旗並擴散光圈
        const clash = h('div', { class: 'mclash', style: `left:${x1}px;top:${y1}px` }, '⚔');
        layer.append(clash);
        clash.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 520 });
        army.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 200, fill: 'forwards' });
        if (!m.won) { setTimeout(resolve, 560); return; }
        const ring = h('div', { class: 'mring', style: `left:${x1}px;top:${y1}px;border-color:${m.newColor || m.color}` });
        const flag = h('div', { class: 'mplant', style: `left:${x1}px;top:${y1}px` }, h('span', { class: 'mflag', style: `background:${m.newColor || m.color}` }));
        layer.append(ring, flag);
        ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 750, delay: 250, easing: 'ease-out' });
        flag.animate([{ transform: 'translate(-50%,-160%)', opacity: 0 }, { transform: 'translate(-50%,-100%)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%,-100%)', opacity: 0 }], { duration: 1100, delay: 250, easing: 'ease-out' })
          .onfinish = resolve;
      };
    }));
    // 中途換上新歸屬（攻下的城在插旗時變色）
    setTimeout(() => renderMap(), DUR + 300 + moves.length * 120);
    return Promise.all(jobs).then(() => { layer.remove(); renderMap(); });
  }
  // 只演出插旗（手動戰鬥打完之後）
  function animCapture(cityId, color) {
    const map = $('map'), c = S.cities[cityId];
    if (!map || !MV.toScreen || reduceMotion() || !document.body.animate) { renderMap(); return Promise.resolve(); }
    const [x, y] = MV.toScreen(map, c.x, c.y);
    const layer = h('div', { class: 'march-layer' });
    const ring = h('div', { class: 'mring', style: `left:${x}px;top:${y}px;border-color:${color}` });
    const flag = h('div', { class: 'mplant', style: `left:${x}px;top:${y}px` }, h('span', { class: 'mflag', style: `background:${color}` }));
    layer.append(ring, flag);
    document.body.append(layer);
    setTimeout(() => renderMap(), 450);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 750, easing: 'ease-out' });
    return new Promise((resolve) => {
      flag.animate([{ transform: 'translate(-50%,-160%)', opacity: 0 }, { transform: 'translate(-50%,-100%)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%,-100%)', opacity: 0 }], { duration: 1100, easing: 'ease-out' })
        .onfinish = () => { layer.remove(); resolve(); };
    });
  }
  const fColor = (fid) => (fid && S.factions[fid] ? S.factions[fid].color : '#8a7a5c');

  // 每月金收支：商業收入減軍餉
  function netGold(c) {
    const net = E.goldIncome(c, S) - E.upkeep(c);
    return h('small', { class: net >= 0 ? 'up' : 'down', title: `收入 ${E.goldIncome(c, S)}，軍餉 ${E.upkeep(c)}` }, ` ${net >= 0 ? '+' : ''}${net}/月`);
  }
  // 數值長條的評語
  function rating(v, max) {
    const r = v / max;
    return r < 0.3 ? '薄弱' : r < 0.55 ? '尚可' : r < 0.8 ? '興盛' : '繁榮';
  }
  const CITY_BARS = [['farm', '農業', 999, '#5b9a5b'], ['commerce', '商業', 999, '#c98a3a'], ['defense', '城防', 999, '#5a6b8a'], ['order', '民心', 100, '#c9a23a'], ['train', '訓練', 100, '#b8503a']];
  const STAT_COLORS = { lead: '#3d6fb0', war: '#b8403a', int: '#7a4fb0', pol: '#3d8a5a', cha: '#c08a2a', loyalty: '#7d7062' };

  // 右側面板：城市概況（長條）＋麾下武將卡片
  function renderCity() {
    const c = S.cities[selected];
    const box = $('city-win');
    if (!c) { box.replaceChildren(); return; }
    const mine = c.owner === S.player;
    const mix = E.mixOf(c);
    const gens = c.owner ? E.officers(S, c.id).slice().sort((a, b) => (b.ruler - a.ruler) || (b.lead + b.war + b.int) - (a.lead + a.war + a.int)) : [];
    const free = E.generalsIn(S, c.id, (g) => g.status === 'free' && !g.hidden);
    const pris = E.generalsIn(S, c.id, (g) => g.status === 'prisoner');
    const gov = c.owner ? E.governorOf(S, c) : null;
    const idle = gens.filter(g => !g.acted).length;
    const tabs = h('div', { class: 'city-tabs' },
      ['城況', '武將 ' + gens.length].map((title, i) => h('button', {
        'aria-pressed': String(cityRoster === !!i), onclick: () => { cityRoster = !!i; renderCity(); },
      }, title)),
      mine ? h('span', { class: idle ? 'green' : 'dim' }, '未行動 ' + idle + ' 人') : null);
    const officers = !gens.length ? h('div', { class: 'dim' }, '無人駐守')
      : cityRoster ? h('div', { class: 'gcards' }, gens.map(g => genCard(g, mine)))
      : h('div', { class: 'officer-strip' }, gens.map(g =>
        h('button', { title: g.name, class: mine && g.acted ? 'acted' : '', onclick: () => generalDetail(g) },
          face(g, 'head', 0, 0, 'mini'), g.name)));
    const bar = ([k, label, max, col]) => h('div', { class: 'cbar' },
      svgNode(TK.Icons.icon(k)), h('span', { class: 'lbl' }, label),
      h('span', { class: 'track' }, h('i', { style: `width:${Math.min(100, 100 * c[k] / max)}%;background:${col}` })),
      h('span', { class: 'val' }, c[k]), h('span', { class: 'rate' }, rating(c[k], max)));
    const res = (icon, label, v) => h('div', { class: 'cres' }, svgNode(TK.Icons.icon(icon)), h('span', { class: 'dim' }, label), h('b', {}, v));
    box.replaceChildren(
      h('div', { class: 'city-head' }, h('span', { class: 'name' }, c.name),
        h('span', { class: 'owner', style: `background:${color(c.owner)}` }, E.factionName(S, c.owner)),
        c.owner ? h('span', { class: 'gov dim' }, `太守 ${gov ? gov.name : '空缺'}${c.delegate && c.owner === S.player ? '・委任中' : ''}`) : null),
      h('div', { class: 'cres-row' },
        res('gold', '金', mine ? h('span', {}, fmt(c.gold), netGold(c)) : fmt(c.gold)), res('food', '糧', fmtW(c.food)),
        res('troops', '兵', mine ? h('span', { title: '可養兵力上限（人口的 12%）' }, fmtW(c.troops), h('small', { class: 'dim' }, `／${fmtW(E.troopCap(c))}`)) : fmtW(c.troops)),
        res('pop', '人口', fmtW(c.pop))),
      h('div', { class: 'mixrow' }, UK.map((k) => h('span', { class: 'mixchip' }, svgNode(TK.Icons.unit(k, color(c.owner))), E.UNITS[k].short, h('b', {}, fmtW(mix[k]))))),
      tabs, h('div', { class: 'city-body' },
      cityRoster ? null : h('div', { class: 'cbars' }, CITY_BARS.map(bar)), officers,
      ...(free.length || pris.length ? [h('div', { class: 'sec' }, '城中人物'),
        h('div', { class: 'others' }, ...free.map((g) => h('span', { class: 'ochip', onclick: () => generalDetail(g) }, face(g, 'head', 0, 0, 'mini'), g.name, h('small', {}, '在野'))),
          ...pris.map((g) => h('span', { class: 'ochip pris', onclick: () => generalDetail(g) }, face(g, 'head', 0, 0, 'mini'), g.name, h('small', {}, '俘虜'))))] : [])));
    if (TK.CityView) TK.CityView.decorate(box, c);
  }

  // 武將卡片：頭像、身分、能力長條（1～100）、兵種適性；點一下看詳細
  function genCard(g, mine) {
    const role = roleOf(g) || PT.classLabel(g, PT.traits(g));
    const stat = (k, label) => h('div', { class: 'gs' }, h('span', { class: 'k' }, label),
      h('span', { class: 'track' }, h('i', { style: `width:${g[k]}%;background:${STAT_COLORS[k]}` })), h('span', { class: 'v' }, g[k]));
    return h('div', { class: 'gcard' + (mine && g.acted ? ' acted' : ''), onclick: () => { SND.ok(); generalDetail(g); } },
      face(g, 'head', 0, 0, 'gc-face'),
      h('div', { class: 'gc-main' },
        h('div', { class: 'gc-name' }, g.name, h('span', { class: 'badge' + (g.ruler ? ' ruler' : '') }, role), g.skill ? h('span', { class: 'badge skill', title: E.skillDesc(g.skill) }, g.skill) : null, ...(g.items || []).map((n) => h('span', { class: 'badge item', title: TK.Treasures ? TK.Treasures.desc(n) : '' }, n)), mine && g.acted ? h('span', { class: 'done' }, '已行動') : null),
        h('div', { class: 'gstats' }, stat('lead', '統'), stat('war', '武'), stat('int', '智'), stat('pol', '政'), stat('cha', '魅'), !g.ruler && g.status === 'active' ? stat('loyalty', '忠') : h('div')),
        h('div', { class: 'apt' }, UK.map((k) => h('span', {}, E.UNITS[k].short, h('b', { class: `g-${E.aptitude(g, k)}` }, E.aptitude(g, k)))))));
  }

  // 指令按鈕：直接點，需要選武將或數量時才跳出視窗
  function renderCmd() {
    const c = S.cities[selected];
    const mine = c && c.owner === S.player && !S.over;
    const items = [];
    if (mine) {
      const idle = E.officers(S, c.id).some((g) => !g.acted);
      const why = '本城的武將本月都已行動了。';
      const adj = E.neighbors(S, c.id);
      const cand = E.generalsIn(S, c.id, (g) => (g.status === 'free' && !g.hidden) || (g.status === 'prisoner' && !g.ruler));
      const pris = E.generalsIn(S, c.id, (g) => g.status === 'prisoner');
      const hasNonRuler = E.officers(S, c.id).some((g) => !g.ruler);
      for (const type of ['farm', 'commerce', 'order', 'defense', 'train']) {
        const d = E.DEV[type];
        items.push({ label: d.label, hint: d.cost ? `金${d.cost}` : '', off: busy || !idle || c.gold < d.cost, why: !idle ? why : '金不足。', act: () => devAct(c, type) });
      }
      items.push({ label: '徵兵', off: busy || !idle, why, act: () => draftFlow(c) });
      items.push({ label: '出征', off: busy || !idle || !adj.some((id) => S.cities[id].owner !== S.player), why: !idle ? why : '附近沒有可進攻的城。', act: () => attackFlow(c) });
      items.push({ label: '移動', off: busy || !idle || !adj.some((id) => S.cities[id].owner === S.player), why: !idle ? why : '沒有相鄰的我方城市。', act: () => moveFlow(c) });
      items.push({ label: '搜索', off: busy || !idle, why, act: () => pickGeneral(c, 'int', '搜索：選擇武將', (g) => run({ type: 'search', city: c.id, general: g.id }, g, searchSpeech)) });
      items.push({ label: '交易', hint: '買賣軍糧', off: busy || !idle || c.commerce < TK.TUNING.trade.minCommerce, why: !idle ? why : `商業需達 ${TK.TUNING.trade.minCommerce} 才能交易。`, act: () => tradeFlow(c) });
      items.push({ label: '登用', off: busy || !idle || !cand.length, why: cand.length ? why : '城中沒有可登用的人才，先搜索看看吧。', act: () => recruitFlow(c, cand) });
      const poachable = adj.filter((id) => S.cities[id].owner && S.cities[id].owner !== S.player).flatMap((id) => E.officers(S, id).filter((g) => !g.ruler));
      const pc = E.poachCost(S, S.player);
      items.push({ label: '挖角', hint: `金${pc}`, off: busy || !idle || !poachable.length || c.gold < pc, why: !idle ? why : !poachable.length ? '相鄰的敵城沒有可以遊說的武將。' : '金不足。', act: () => poachFlow(c, poachable) });
      const fc = E.feastCost(c), feasted = c.feasted === S.year * 12 + S.month;
      items.push({ label: '犒賞', hint: `金${fc}`, off: busy || feasted || c.gold < fc || !c.troops, why: feasted ? '本月已經犒賞過了。' : !c.troops ? '城中沒有士兵。' : '金不足。',
        act: () => run({ type: 'feast', city: c.id }, E.governorOf(S, c) || null, () => '將士們歡聲雷動，士氣大振！') });
      const lordItems = ((S.generals[S.factions[S.player].ruler] || {}).items || []).length;
      items.push({ label: '賞賜', hint: lordItems ? '金100・寶物' : '金100', off: busy || (!lordItems && (c.gold < 100 || !hasNonRuler)), why: c.gold < 100 ? '金不足。' : '沒有可以賞賜的武將。', act: () => rewardFlow(c) });
      items.push({ label: '任命', hint: c.delegate ? '委任中' : '軍師・太守・委任', off: busy, act: () => appointMenu(c) });
      items.push({ label: '俘虜', off: busy || !pris.length, why: '沒有俘虜。', act: () => prisonerFlow(c, pris) });
    }
    if (TK.Hegemony && S.player && S.factions[S.player] && S.factions[S.player].alive) {
      const pi = TK.Hegemony.promoteInfo(S, S.player);
      const Em = TK.Emperor, canW = Em && Em.canWelcome(S, S.player).ok;
      items.push({ label: '霸業', hint: canW ? '可迎天子！' : pi.ok ? '可晉爵！' : TK.Hegemony.rankTitle(S, S.player), off: !!S.over, act: () => hegemonyFlow(c) });
    }
    items.push({ label: '外交', off: busy || !!S.over, act: diplomacyFlow });
    items.push({ label: '情報', act: () => infoMenu(c) });
    items.push({ label: '系統', act: systemMenu });
    const groups = [
      ['內政', '開墾', '商業', '巡察', '築城', '交易'],
      ['軍事', '徵兵', '訓練', '出征', '移動', '犒賞'],
      ['人事', '搜索', '登用', '挖角', '賞賜', '任命'],
      ['政務', '俘虜', '霸業', '外交', '情報', '系統'],
    ];
    const lineup = groups.flatMap(([group, ...labels]) => {
      const row = labels.map(label => items.find(it => it.label === label)).filter(Boolean);
      if (row.length) row[0].group = group;
      return row;
    });
    for (const it of items) if (!lineup.includes(it)) lineup.push(it);
    const keep = rootMenu && rootMenu.items[rootMenu.index]?.label;
    rootMenu = makeMenu(lineup, (it) => it.act(), { cols: Math.min(5, lineup.length) });
    const retained = lineup.findIndex(it => it.label === keep);
    if (retained >= 0) rootMenu.index = retained;
    rootMenu.ul.classList.add('tiles');
    rootMenu.render();
    $('cmd-win').replaceChildren(h('h3', {}, c.name + '・' + (mine ? '指令' : c.owner ? E.factionName(S, c.owner) : '空城'),
      mine ? h('button', { class: 'delegate-link', disabled: busy, onclick: () => delegateFlow(c) }, c.delegate ? '委任中' : '委任管理') : null), rootMenu.ul);
    const et = document.querySelector('#status .endturn');
    if (et) et.disabled = busy || !!S.over;
  }

  // ---------- 武將表 ----------
  const STAT_COLS = [['統', 'lead'], ['武', 'war'], ['智', 'int'], ['政', 'pol'], ['魅', 'cha']];
  function genRows(list, opts) {
    opts = opts || {};
    return list.map((g) => ({
      g, off: opts.off ? opts.off(g) : false, why: opts.why,
      cells: [h('span', { class: 'gname' }, face(g, 'head', 0, 0, 'mini'), g.name + (g.ruler ? '★' : '')), ...STAT_COLS.map(([l, k]) => statCell(l, g[k])),
        g.ruler || g.status !== 'active' ? '－' : statCell('忠', g.loyalty), ...(opts.extra ? opts.extra(g) : [])],
    }));
  }
  const STAT_COLOR = { 統: '#2f6db0', 武: '#c0392b', 智: '#7b4fb0', 政: '#2e8b57', 魅: '#c9962a', 忠: '#7a6a5a' };
  function statCell(l, v) {
    return h('span', { class: 'scell' }, h('b', {}, v), h('i', {}, h('u', { style: `width:${Math.max(0, Math.min(100, v))}%;background:${STAT_COLOR[l]}` })));
  }
  function genCols(hlKey, extra) {
    return [{ label: '武將' }, ...STAT_COLS.map(([l, k]) => ({ label: l, hl: k === hlKey })), { label: '忠' }, ...(extra || []).map((l) => ({ label: l }))];
  }
  function roleOf(g) {
    if (!g || g.status !== 'active' || !g.faction) return '';
    if (E.strategistOf(S, g.faction) === g) return '軍師';
    const c = S.cities[g.city];
    if (c && E.governorOf(S, c) === g) return `${c.name}太守`;
    return '';
  }
  function genSide(r) {
    const g = r.g;
    const apt = UK.map((k) => h('span', { class: `g-${E.aptitude(g, k)}` }, `${E.UNITS[k].short}${E.aptitude(g, k)} `));
    return h('div', {}, face(g, 'head', 36, 36), h('div', { class: 'desc' }, g.name, h('br'), h('span', { class: 'dim' }, [...new Set([roleOf(g), PT.classLabel(g, PT.traits(g))])].filter(Boolean).join('・')), h('br'), apt, g.skill ? h('div', { class: 'skill-line' }, h('b', {}, `特技・${g.skill}`), h('br'), E.skillDesc(g.skill)) : null));
  }

  function pickGeneral(c, statKey, title, cb, opts) {
    opts = opts || {};
    const list = E.officers(S, c.id).filter((g) => !g.acted).sort((a, b) => b[statKey] - a[statKey]);
    if (!list.length) { deny(null, '本城沒有可行動的武將。'); return; }
    tableWin(title, genCols(statKey), genRows(list), (r) => cb(r.g), { side: genSide, width: 800, x: 200, info: opts.info });
  }

  // ---------- 指令 ----------
  const DEV_SPEECH = {
    farm: (n) => `已帶領百姓開墾荒地，農業上升了 ${n}。`,
    commerce: (n) => `已整頓市集、招來商旅，商業上升了 ${n}。`,
    order: (n) => `已巡視城內、安撫百姓，民心上升了 ${n}。`,
    defense: (n) => `城牆已修築完畢，城防上升了 ${n}。`,
    train: (n) => `操練完成，士兵的訓練度上升了 ${n}。`,
  };

  // 多人連線的掛鉤（js/online.js 設定）；沒有連線時都是空的
  const hooks = {};
  // 執行指令：多人連線的非房主由 hooks.exec 送給房主，回傳 { ok, pending, msg }
  function execCmd(fid, cmd) { return (hooks.exec && hooks.exec(fid, cmd)) || E.exec(S, fid, cmd); }
  // 多人連線：指令已送給房主、結果還沒回來。先不演出，等房主回覆（online.js 顯示結果）
  function sent(r) { if (r.pending) { closeAll(); toast(r.msg); } return !!r.pending; }
  function run(cmd, speaker, speech) {
    const r = execCmd(S.player, cmd);
    if (!r.ok) { deny(null, r.msg); return null; }
    if (sent(r)) return r;
    if (!r.battle && !r.live) E.addLog(S, r.msg, 'info', [S.player]);
    closeAll();
    render();
    if (r.battle) {
      const b = r.battle, won = b.result === 'win';
      busy = true;
      animMarch([{ from: b.from, to: b.city, color: fColor(S.player), won: false }], ghostState({ [b.city]: b.def.faction }))
        .then(() => { renderMap(ghostState({ [b.city]: b.def.faction })); return playBattle(b); })
        .then(() => (won ? animCapture(b.city, fColor(S.player)) : null))
        .catch((e) => console.error(e)) // 演出出錯也不能卡死：照樣解除忙碌狀態
        .then(() => { busy = false; render(); rulerCaptiveFlow(checkOver); });
      return r;
    }
    if (cmd.type === 'move') animMarch([{ from: cmd.city, to: cmd.dest, color: fColor(S.player), kind: 'move' }]);
    if (r.live) {
      const ctx = r.live;
      busy = true;
      animMarch([{ from: ctx.atk.from, to: ctx.city.id, color: fColor(S.player), won: false }])
        .then(() => playLive(ctx))
        .then(() => (S.cities[ctx.city.id].owner === S.player ? (renderMap(ghostState({ [ctx.city.id]: ctx.defOwner })), animCapture(ctx.city.id, fColor(S.player))) : null))
        .catch((e) => console.error(e)) // 演出出錯也不能卡死：照樣解除忙碌狀態
        .then(() => { busy = false; render(); rulerCaptiveFlow(checkOver); });
      return r;
    }
    const gain = (r.msg.match(/\+(\d+)/) || [])[1];
    say(speaker || null, speech ? speech(gain, r) : r.msg);
    return r;
  }

  const SUB = { x: 600, y: 360, width: 320 };

  // 交易：選負責武將（政務高價格好）→ 買糧或賣糧 → 數量
  function tradeFlow(c) {
    pickGeneral(c, 'pol', '交易：選擇負責的武將（政務越高，價格越好）', (g) => {
      const q = E.tradeQuote(S, c, g);
      const maxBuy = Math.min(q.max, Math.floor(c.gold * 100 / q.buy));
      const maxSell = Math.min(q.max, c.food);
      menuWin(`${c.name}市集（${q.season}）`, [
        { label: '買糧', hint: `每 100 糧 金${q.buy}`, off: maxBuy < 100, why: '金不足。', act: () => numberWin('買進多少糧？', {
          max: maxBuy, min: 100, value: Math.min(maxBuy, 2000), info: (v) => `花費金 ${Math.ceil(v * q.buy / 100)}（城中有金 ${fmt(c.gold)}）`,
        }, (v) => run({ type: 'trade', city: c.id, general: g.id, mode: 'buy', amount: v }, g, () => `買進了糧 ${fmt(v)}，花了金 ${Math.ceil(v * q.buy / 100)}。`)) },
        { label: '賣糧', hint: `每 100 糧 金${q.sell}`, off: maxSell < 100, why: '糧不足。', act: () => numberWin('賣出多少糧？', {
          max: maxSell, min: 100, value: Math.min(maxSell, 2000), info: (v) => `得到金 ${Math.floor(v * q.sell / 100)}（城中有糧 ${fmt(c.food)}，每月吃 ${Math.ceil(c.troops / TK.TUNING.economy.foodPer)}）`,
        }, (v) => run({ type: 'trade', city: c.id, general: g.id, mode: 'sell', amount: v }, g, () => `賣出了糧 ${fmt(v)}，得到金 ${Math.floor(v * q.sell / 100)}。`)) },
      ], null, { center: true, width: 520, shade: true });
    });
  }

  function devAct(c, type) {
    const d = E.DEV[type];
    pickGeneral(c, d.stat, `${d.label}：選擇武將`, (g) => run({ type, city: c.id, general: g.id }, g, (n) => DEV_SPEECH[type](n)));
  }

  function searchSpeech(n, r) {
    const found = r.msg.match(/「(.+)」/);
    if (found) return `主公，在城中找到一位人才——${found[1]}！`;
    const gold = r.msg.match(/金 (\d+)/);
    if (gold) return `四處搜尋了一番，找到金 ${gold[1]}。`;
    return '四處搜尋了一番，什麼也沒找到……';
  }

  // 官職：軍師（全勢力一位）與太守（本城一位）
  const ROLE_TEXT = {
    strategist: '軍師：每月獻策並估計出征勝算；戰鬥時以軍師的智略施展計略。',
    governor: '太守：依政務增加本城每月金收入；魅力 60 以上時民心每月 +1。',
  };
  function appointMenu(c) {
    const st = E.strategistOf(S, S.player), gov = E.governorOf(S, c);
    const pick = (role) => {
      const list = role === 'strategist'
        ? Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active' && !g.ruler).sort((a, b) => b.int - a.int)
        : E.officers(S, c.id).sort((a, b) => b.pol - a.pol);
      if (!list.length) { deny(null, role === 'strategist' ? '沒有可以擔任軍師的武將。' : '本城沒有武將。'); return; }
      const title = role === 'strategist' ? '任命軍師（依智略排序）' : `任命${c.name}太守（依政務排序）`;
      tableWin(title, genCols(role === 'strategist' ? 'int' : 'pol', ['所在']), genRows(list, { extra: (g) => [g.city] }), (r) => {
        run({ type: 'appoint', role, city: c.id, target: r.g.id }, r.g, () => (role === 'strategist'
          ? `承蒙主公信任，在下必當竭盡所能，為主公運籌帷幄。`
          : `遵命，在下必定好好治理${c.name}。`));
      }, { side: genSide, width: 860, x: 200, info: () => ROLE_TEXT[role] });
    };
    menuWin('任命', [
      { label: '軍師', hint: st ? st.name : '空缺', act: () => pick('strategist') },
      { label: '太守', hint: gov ? gov.name : '空缺', act: () => pick('governor') },
      { label: '委任', hint: c.delegate ? '委任中' : '自己管', act: () => delegateFlow(c) },
      ...(st ? [{ label: '解除軍師', hint: st.name, act: () => run({ type: 'appoint', role: 'strategist', city: c.id, target: null }) }] : []),
    ], null, { x: 640, y: 300, width: 340 });
  }

  function draftFlow(c) {
    pickGeneral(c, 'cha', '徵兵：選擇武將', (g) => {
      // 金、人口或兵力上限不足以徵 100 人的兵種先變灰，並說明缺什麼（#54）
      const lack = (k) => (E.maxDraft(S, c, g, k) >= 100 ? '' : c.gold * 10 < E.UNITS[k].cost ? '金不足' : c.pop < 500 ? '人口不足' : '兵力已達上限');
      menuWin('徵兵：選擇兵種', UK.map((k) => ({
        label: E.UNITS[k].name, hint: `${lack(k) || `金${E.UNITS[k].cost}/千`}　適性${E.aptitude(g, k)}`,
        off: !!lack(k), why: `${c.name}${lack(k)}，無法徵${E.UNITS[k].name}。`,
        act: () => {
          const max = E.maxDraft(S, c, g, k);
          if (max < 100) { deny(g, '金錢或人口不足，無法徵兵。'); return; }
          numberWin(`徵募${E.UNITS[k].name}`, {
            min: 100, max, value: Math.min(3000, max), step: 100, pos: { x: 420, y: 240 },
            // 預覽人口與兵力上限的變化（#20）：徵來的兵從人口扣，上限跟著人口縮小
            info: (v) => {
              const capNow = E.troopCap(c), capAfter = E.troopCap({ pop: c.pop - v });
              return `花費 金${Math.ceil(v * E.UNITS[k].cost / 1000)}　民心 -${Math.ceil(v / 2000)}\n`
                + `人口 ${fmtW(c.pop)} → ${fmtW(c.pop - v)}　兵力 ${fmtW(c.troops)} → ${fmtW(c.troops + v)}（上限 ${fmtW(capNow)} → ${fmtW(capAfter)}）\n${E.UNITS[k].desc}`;
            },
          }, (v) => run({ type: 'draft', city: c.id, general: g.id, unit: k, amount: v }, g, () => `已徵募${E.UNITS[k].name} ${v} 人，即日起開始操練。`));
        },
      })), null, { x: 400, y: 220, width: 560 });
    });
  }

  function verdictOf(u, tm) {
    const fa = E.fractions(u), fd = E.fractions(tm);
    let m = 0;
    for (const a of UK) for (const d of UK) m += fa[a] * fd[d] * E.matchup(a, d);
    return m >= 1.06 ? '兵種佔優' : m <= 0.94 ? '兵種不利' : '兵種相當';
  }

  const iconCache = {};
  function unitIcon(k) {
    const key = `${k}|${S.player}`;
    if (!iconCache[key]) {
      let svg = TK.Icons.unit(k, color(S.player));
      if (!/xmlns=/.test(svg)) svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      iconCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return iconCache[key];
  }

  // 出征前的警告：勝算偏低、城被搬空（新手最常見的兩種滅亡方式）
  function attackWarnings(c, t, n, gens) {
    const B = TK.TUNING.battle, out = [];
    const st = E.strategistOf(S, S.player);
    const odds = TK.AI.estimateFull(S, c, n, t, gens).r;
    if (odds < B.warnOdds) out.push(`${st ? `軍師${st.name}` : '依估計'}：此戰${oddsText(odds)}（已算進援軍），恐怕會損兵折將。`);
    if (gens.length >= E.officers(S, c.id).length) out.push(`${c.name}的武將全部出征，城中沒有人留守。`);
    const risk = afterRisk(c, t, n);
    if (risk.level === '高') out.push(`戰後${c.name}只剩 ${fmt(risk.left)} 兵，鄰近的${risk.foes.join('、')}最多有 ${fmtW(risk.threat)} 兵，可能趁虛而入。`);
    return out;
  }
  // 戰後空虛風險（#20）：留守兵力對比鄰近可進攻我方的敵城最大兵力（不含這次的目標）
  function afterRisk(c, t, n) {
    const left = c.troops - n;
    const foes = E.neighbors(S, c.id).map((id) => S.cities[id])
      .filter((x) => x.owner && x.owner !== S.player && x.id !== t.id && TK.Diplomacy.canAttack(S, x.owner, S.player));
    const threat = foes.reduce((a, x) => Math.max(a, x.troops), 0);
    const level = !foes.length ? '無' : left < threat * 0.6 ? '高' : left < threat ? '中' : '低';
    return { left, threat, level, foes: foes.map((x) => x.name) };
  }

  function attackFlow(c) {
    const targets = E.neighbors(S, c.id).filter((id) => S.cities[id].owner !== S.player).map((id) => S.cities[id]);
    tableWin('出征：選擇目標', [{ label: '城' }, { label: '勢力' }, { label: '兵' }, { label: '含援軍', hl: true }, { label: '槍' }, { label: '騎' }, { label: '弩' }, { label: '城防' }],
      targets.map((t) => { const m = E.mixOf(t); const aid = E.reinforcePlan(S, t, c.id).reduce((a, x) => a + x.troops, 0);
        const peace = t.owner && TK.Diplomacy && !TK.Diplomacy.canAttack(S, S.player, t.owner);
        const rel = peace ? TK.Diplomacy.rel(S, S.player, t.owner) : null;
        return { t, off: !!peace, why: peace ? `與${E.factionName(S, t.owner)}${TK.Diplomacy.STATE_LABEL[rel.state]}中${rel.months ? `（還有 ${rel.months} 個月）` : ''}，不能進攻${t.name}。要先宣戰或等期滿。` : '', cells: [t.name, E.factionName(S, t.owner), fmtW(t.troops), aid ? `${fmtW(t.troops + aid)}` : '—', fmtW(m.spear), fmtW(m.cav), fmtW(m.xbow), t.defense] }; }),
      (row) => {
        const t = row.t;
        const list = E.officers(S, c.id).filter((g) => !g.acted).sort((a, b) => (b.lead + b.war) - (a.lead + a.war));
        tableWin(`出征${t.name}：選擇武將`, genCols('lead', ['槍', '騎', '弩']), genRows(list, { extra: (g) => UK.map((k) => E.aptitude(g, k)) }), (picked) => {
          const gens = picked.map((r) => r.g);
          const mix = E.mixOf(c);
          const cmdr = gens.slice().sort((a, b) => b.lead - a.lead)[0];
          allocWin(`出征${t.name}：派遣兵力`, UK.map((k) => ({ key: k, label: E.UNITS[k].name, max: mix[k], init: Math.floor(mix[k] * 0.7 / 100) * 100, icon: unitIcon(k) })),
            (u) => {
              const n = u.spear + u.cav + u.xbow;
              const st = E.strategistOf(S, S.player);
              const ef = TK.AI.estimateFull(S, c, n, t, gens);
              const sug = ef.suggest ? `建議出兵 ${fmtW(ef.suggest)} 以上` : '本城全軍出動也難有八成勝算';
              const est = st ? `\n軍師${st.name}：${oddsText(ef.r)}（${sug}）` : '\n（任命軍師後可估計勝算與建議兵力）';
              const risk = afterRisk(c, t, n);
              const rk = risk.level === '無' ? `戰後留守 ${fmtW(risk.left)}` : `戰後留守 ${fmtW(risk.left)}・空虛風險：${risk.level}（鄰敵最多 ${fmtW(risk.threat)}）`;
              const w = attackWarnings(c, t, n, gens);
              return `出陣 ${n} 人（軍糧 ${Math.ceil(n / 10)}／城中 ${c.food}）主將 ${cmdr.name}\n守軍 ${fmtW(t.troops)}${ef.aid ? `＋援軍約 ${fmtW(ef.aid)}＝${fmtW(ef.total)}` : '（無援軍）'}：${verdictOf(u, E.mixOf(t))}（槍剋騎・騎剋弩・弩剋槍）${est}\n${rk}${w.length ? '\n⚠ ' + w.join('\n⚠ ') : ''}`;
            },
            (u) => {
              const ids = gens.map((g) => g.id);
              const go = () => { SND.march(); run({ type: 'attack', city: c.id, general: ids[0], generals: ids, target: t.id, units: u, interactive: battleMode !== 'auto' }); };
              const w = attackWarnings(c, t, u.spear + u.cav + u.xbow, gens);
              if (w.length) confirmWin(`${w.join('\n')}\n仍要出陣嗎？`, go, { center: true, width: 520, shade: true });
              else go();
            },
            {
              validate: (u) => u.spear + u.cav + u.xbow >= 1000 && c.food >= Math.ceil((u.spear + u.cav + u.xbow) / 10),
              why: (u) => (u.spear + u.cav + u.xbow < 1000 ? '出陣兵力至少要 1000。' : '軍糧不足。'),
              pos: { x: 320, y: 200 },
            });
        }, { multi: true, all: true, note: `人數不限。走動戰場每人帶一隊，最多 ${TK.TUNING.field.squadsMax} 隊，其餘隨軍，帶隊武將受傷時接替。`, marks: [0], side: genSide, width: 940, x: 160 });
      }, { width: 760, x: 300 });
  }

  function moveFlow(c) {
    const dests = E.neighbors(S, c.id).filter((id) => S.cities[id].owner === S.player);
    menuWin('移動：目的地', dests.map((id) => ({
      label: id, hint: `兵${fmtW(S.cities[id].troops)}`,
      act: () => {
        const list = E.officers(S, c.id).filter((g) => !g.acted);
        tableWin(`移動至${id}：選擇武將`, genCols('lead'), genRows(list), (picked) => {
          const mix = E.mixOf(c);
          const rows = UK.map((k) => ({ key: k, label: E.UNITS[k].name, max: mix[k], init: 0, icon: unitIcon(k) }));
          rows.push({ key: 'gold', label: '金', max: c.gold, init: 0, step: 100 }, { key: 'food', label: '糧', max: c.food, init: 0, step: 1000 });
          allocWin(`移動至${id}：運送`, rows, (v) => `兵 ${v.spear + v.cav + v.xbow}　金 ${v.gold}　糧 ${v.food}`, (v) => {
            const ids = picked.map((r) => r.g.id);
            run({ type: 'move', city: c.id, general: ids[0], generals: ids, dest: id, units: { spear: v.spear, cav: v.cav, xbow: v.xbow }, gold: v.gold, food: v.food },
              picked[0].g, () => `遵命，${picked.map((r) => r.g.name).join('、')}已前往${id}。`);
          }, { pos: { x: 320, y: 140 } });
        }, { multi: true, marks: [0], side: genSide, width: 800, x: 220 });
      },
    })), null, SUB);
  }

  function recruitFlow(c, cand) {
    tableWin('登用：選擇對象', genCols(null, ['身分']), genRows(cand, { extra: (g) => [g.status === 'prisoner' ? '俘虜' : '在野'] }), (r) => {
      const t = r.g;
      pickGeneral(c, 'cha', `登用${t.name}：派遣使者`, (g) => run({ type: 'recruit', city: c.id, general: g.id, target: t.id }, g,
        (n, res) => (res.msg.includes('接受') ? `${t.name}答應加入我軍了！` : `${t.name}婉拒了……改天再試試吧。`)), {
        info: (row) => `成功率約 ${Math.round(E.recruitChance(S, row.g, t) * 100)}%（取決於魅力）`,
      });
    }, { side: genSide, width: 860, x: 200 });
  }

  // 挖角：遊說相鄰敵城的武將來投（忠誠越低越容易）
  function poachFlow(c, list) {
    list = list.slice().sort((a, b) => a.loyalty - b.loyalty);
    tableWin(`挖角：選擇對象（金 ${E.poachCost(S, S.player)}）`, genCols(null, ['所屬']), genRows(list, { extra: (g) => [`${E.factionName(S, g.faction)}・${S.cities[g.city].name}`] }), (r) => {
      const t = r.g;
      pickGeneral(c, 'cha', `挖角${t.name}：派遣說客`, (g) => run({ type: 'poach', city: c.id, general: g.id, target: t.id }, g,
        (n, res) => (res.msg.includes('來投') ? `${t.name}被說動了，已經往我軍這邊來了！` : `${t.name}這次沒答應，不過對我軍多了幾分好感。下次再試試。`)), {
        info: (row) => { const gw = (t.goodwill || {})[S.player] || 0;
          return `成功率約 ${Math.round(E.poachChance(S, row.g, t) * 100)}%（說客魅力對上對方忠誠${gw ? `；已遊說 ${gw} 次，好感加成` : '；失敗也會累積好感'}）`; },
      });
    }, { side: genSide, width: 900, x: 180 });
  }

  function rewardFlow(c) {
    const gold = () => {
      const list = E.officers(S, c.id).filter((g) => !g.ruler).sort((a, b) => a.loyalty - b.loyalty);
      tableWin('賞賜：選擇武將（金 100）', genCols(null), genRows(list), (r) => run({ type: 'reward', city: c.id, target: r.g.id }, r.g, () => '謝主公厚賞！在下必定盡心效力。'), { side: genSide, width: 800, x: 200 });
    };
    const lord = S.generals[S.factions[S.player].ruler];
    const items = (lord && lord.items) || [];
    if (!items.length) return gold();
    // 君主持有寶物：可以改賞寶物（全軍任一武將，不限本城，不花金）
    menuWin('賞賜', [
      { label: '賞金', hint: '金100・本城武將', off: c.gold < 100 || !E.officers(S, c.id).some((g) => !g.ruler), why: '金不足，或本城沒有可以賞賜的武將。', act: gold },
      ...items.map((n) => ({ label: `賞賜${n}`, hint: `${TK.Treasures.KIND[TK.Treasures.BY[n].kind]}・忠誠 +${TK.TUNING.treasure.rewardLoyalty}`, act: () => {
        const list = Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active' && !g.ruler)
          .sort((a, b) => (TK.Treasures.BY[n].kind === 'book' ? b.int - a.int : b.war - a.war));
        tableWin(`賞賜${n}：選擇武將（${TK.Treasures.desc(n)}）`, genCols(TK.Treasures.BY[n].kind === 'book' ? 'int' : 'war', ['所在', '寶物']), genRows(list, { extra: (g) => [g.city, (g.items || []).join('、') || '－'] }),
          (r) => run({ type: 'reward', city: c.id, target: r.g.id, item: n }, r.g, () => `竟能得到${n}！在下願為主公赴湯蹈火。`), { side: genSide, width: 960, x: 160 });
      } })),
    ], null, SUB);
  }

  // 委任：月底由太守自動處理該城的內政、徵兵、訓練（出征與移動仍由玩家決定）
  function delegateFlow(c) {
    const gov = E.governorOf(S, c) || E.officers(S, c.id).sort((a, b) => b.pol - a.pol)[0];
    const others = E.citiesOf(S, S.player).filter((x) => x.id !== c.id);
    const setAll = (on, list) => { for (const x of list) x.delegate = on; closeAll(); render(); };
    menuWin(`委任${c.name}`, [
      { label: c.delegate ? '收回（自己下指令）' : '委任給太守', act: () => {
        c.delegate = !c.delegate; closeAll(); render();
        say(gov || null, c.delegate ? `${c.name}的內政、徵兵與訓練，就交給在下吧。每月底會自動處理，出征與調兵仍聽主公吩咐。` : `遵命，${c.name}的事務請主公親自裁決。`);
      } },
      { label: '委任所有後方城市', hint: '不與敵接壤', off: !others.length, act: () => {
        const back = E.citiesOf(S, S.player).filter((x) => E.neighbors(S, x.id).every((n) => S.cities[n].owner === S.player));
        setAll(true, back); say(null, back.length ? `已委任 ${back.map((x) => x.name).join('、')}。` : '目前沒有不與敵接壤的後方城市。');
      } },
      { label: '全部收回', act: () => { setAll(false, E.citiesOf(S, S.player)); say(null, '所有城市改由主公親自下令。'); } },
      ...[true, false].map(on => {
        const cities = E.citiesOf(S, S.player).filter(x => !!x.delegate !== on);
        const label = on ? '批次委任' : '批次收回';
        return { label, hint: cities.length + ' 城可選', off: !cities.length, why: '沒有符合條件的城市。', act: () =>
          tableWin(label, ['城市', '太守', '未行動', '兵力'].map(label => ({ label })),
            cities.map(x => ({ city: x, cells: [x.name, E.governorOf(S, x)?.name || '空缺', E.officers(S, x.id).filter(g => !g.acted).length, fmtW(x.troops)] })),
            picked => { setAll(on, picked.map(r => r.city)); toast(label + '完成，共 ' + picked.length + ' 城'); },
            { center: true, width: 660, multi: true, maxH: 420 }) };
      }),
    ], null, { x: 620, y: 300, width: 340 });
  }

  // 霸業：爵位、晉爵、遷都、里程碑
  function hegemonyFlow(c) {
    const H = TK.Hegemony, HT = TK.TUNING.hegemony, me = S.player;
    const rank = H.rankOf(S, me), cap = H.capitalOf(S, me), info = H.promoteInfo(S, me);
    const ruler = S.generals[S.factions[me].ruler];
    const pct = (v) => Math.round(v * 100) + '%';
    const done = S.hegemony || {};
    const head = h('div', { class: 'hege' },
      h('div', { class: 'hege-rank' }, h('b', {}, H.rankTitle(S, me)), `　都城：${cap ? cap.name : '－'}`),
      h('div', { class: 'dim' }, `爵位加成：戰力 +${pct(rank * HT.rankPower)}、登用挖角 +${pct(rank * HT.rankRecruit)}；都城守城 ×${HT.capitalDef}、民心每月 +${HT.capitalOrder}`),
      h('ul', { class: 'hege-goals' }, ...H.milestones(S).map((m) => {
        const got = !!done[m.id], n = H.progress(S, me, m);
        return h('li', { class: got ? 'got' : '' }, got ? '✔ ' : '・', m.label, h('small', {}, got ? '　已達成' : n >= m.n ? `　達成！月底發獎金 ${m.gold}` : `　${n}／${m.n}・獎金 ${m.gold}`));
      })));
    const canMove = c && c.owner === me && cap && c !== cap;
    const empItems = emperorItems(me, ruler);
    if (empItems.note) head.appendChild(h('div', { class: 'hege-emp' }, empItems.note));
    menuWin('霸業', [
      { label: info.next ? info.label : '已登帝位', hint: info.next ? `${info.needCities} 城・金${info.needGold}` : '',
        off: busy || !info.ok, why: info.why || '已經是皇帝了。',
        act: () => {
          const r = execCmd(me, { type: 'promote' });
          if (!r.ok) { deny(null, r.msg); return; }
          if (sent(r)) return;
          closeAll(); render();
          const emperor = r.rank === 3, abd = r.kind === 'abdicate', usurp = r.kind === 'usurp';
          const ET = TK.TUNING.emperor;
          playEvents([{ id: 'rand_promote', art: emperor && !abd ? 'emperor' : 'hanzhongwang', title: abd ? '受禪稱帝' : usurp ? '僭號稱帝' : emperor ? '登基稱帝' : r.rank === 2 ? '進位稱王' : '受封為公', scene: 'palace', local: true,
            lines: [
              ...(abd ? [['', `${S.emperor.name}登上受禪台，捧著玉璽，親手交給${ruler ? ruler.name : '主公'}。`], ['', `${TK.Emperor.endText(S)}，就此結束。`]] : []),
              ...(usurp ? [['', `${TK.Emperor.dynasty(S)}天子尚在，主公卻自立為帝——天下人都說這是僭號。（諸侯敵意 ×${ET.usurpEnvy}）`]] : []),
              ['', `${r.msg}！群臣朝賀，百姓歡騰。`],
              ['', `全體武將忠誠 +${HT.rankLoyalty}、各城民心 +${HT.rankOrder}；戰力與登用成功率提升。`],
              ...(r.rank >= HT.envyRank ? [['', emperor ? '天無二日——各路諸侯對我軍敵意大增，恐怕會聯手來犯。' : '樹大招風，各路諸侯對我軍戒心大增。']] : [])] }])
            .then(() => say(ruler, emperor ? '朕當掃平天下，再造太平！' : '天下之事，大有可為。'));
        } },
      ...empItems.items,
      { label: canMove ? `遷都到${c.name}` : '遷都', hint: `金${HT.moveCost}`, off: busy || !canMove || cap.gold < HT.moveCost,
        why: !canMove ? '先在地圖上選擇要遷往的我方城市，再按遷都。' : `都城${cap.name}的金不足 ${HT.moveCost}。`,
        act: () => {
          const r = execCmd(me, { type: 'capital', city: c.id });
          if (!r.ok) { deny(null, r.msg); return; }
          if (sent(r)) return;
          closeAll(); render();
          animMarch([{ from: r.from, to: r.to, color: fColor(me), kind: 'move' }]);
          say(ruler, `${r.msg}。新都城守城較堅、民心安定。`);
        } },
    ], null, { x: 520, y: 140, width: 600, info: head });
  }

  // 霸業視窗的天子部分：說明一行＋勅命（擁天子者）或迎奉（天子流離在附近）
  function emperorItems(me, ruler) {
    const Em = TK.Emperor, ET = TK.TUNING.emperor;
    if (!Em || !Em.present(S)) return { note: S.emperor && S.emperor.abdicated ? `${TK.Emperor.endText(S).slice(0, 2)}已亡（${S.emperor.name}已禪位）。` : '', items: [] };
    const ec = Em.city(S), hd = Em.holder(S), pct = (v) => Math.round(v * 100) + '%';
    if (Em.wandering(S)) {
      const w = Em.canWelcome(S, me);
      return { note: `天子：${S.emperor.name}流離在${ec.name}，等待諸侯迎奉。`, items: [
        { label: '迎奉天子', hint: `金${ET.welcomeGold}`, off: busy || !w.ok, why: w.why + '。',
          act: () => {
            const r = execCmd(me, { type: 'welcome' });
            if (!r.ok) { deny(null, r.msg); return; }
            if (sent(r)) return;
            closeAll(); render();
            animMarch([{ from: r.from, to: r.to, color: fColor(me), kind: 'move' }]);
            playEvents([{ id: 'rand_welcome', art: 'emperor', title: '奉迎天子', scene: 'palace', local: true,
              lines: [['', `${r.msg}。天子的車駕緩緩駛入城門，百姓夾道跪迎。`],
                ['', `從此挾天子以令諸侯：外交 +${pct(ET.diplo)}、登用挖角 +${pct(ET.recruit)}、晉爵花費 ×${ET.promoteDiscount}，還能發勅命。全體武將忠誠 +${ET.welcomeLoyalty}。`]] }])
              .then(() => say(ruler, '奉天子以討不臣，天下誰敢不從！'));
          } }] };
    }
    if (hd !== me) return { note: `天子：${S.emperor.name}在${ec.name}，由${E.factionName(S, hd)}擁立。攻下${ec.name}，天子就歸我方。`, items: [] };
    const ei = Em.edictInfo(S, me);
    const others = Object.values(S.factions).filter((f) => f.alive && f.id !== me);
    const pick = (kind) => {
      const list = others.filter((f) => kind === 'rebel' || TK.Diplomacy.stateOf(S, me, f.id) === 'war');
      menuWin(kind === 'truce' ? '停戰詔：命誰停戰？' : '討逆詔：宣布誰為逆賊？', list.map((f) => ({
        label: f.name, hint: kind === 'truce' ? `服從率 ${pct(Em.obeyChance(S, me, f.id))}` : TK.Diplomacy.STATE_LABEL[TK.Diplomacy.stateOf(S, me, f.id)],
        act: () => {
          const r = execCmd(me, { type: 'edict', kind, target: f.id });
          if (!r.ok) { deny(null, r.msg); return; }
          if (sent(r)) return;
          closeAll(); render();
          playEvents([{ id: 'rand_edict', art: 'emperor', title: kind === 'truce' ? '停戰詔' : '討逆詔', scene: 'palace', local: true,
            lines: [['', `${S.emperor.name}在殿上頒下詔書，使者快馬奔向${f.name}。`], ['', r.msg + '。']] }]);
        } })), null, { x: 560, y: 180, width: 360 });
    };
    const anyWar = others.some((f) => TK.Diplomacy.stateOf(S, me, f.id) === 'war');
    return { note: `天子：${S.emperor.name}在我方的${ec.name}（挾天子以令諸侯：外交 +${pct(ET.diplo)}、登用 +${pct(ET.recruit)}、公王花費 ×${ET.promoteDiscount}）。`, items: [
      { label: '停戰詔', hint: `停戰${ET.truceMonths}月`, off: busy || !ei.ok || !anyWar, why: !ei.ok ? ei.why + '。' : '目前沒有交戰的勢力。', act: () => pick('truce') },
      { label: '討逆詔', hint: '天下共討', off: busy || !ei.ok, why: ei.why + '。', act: () => pick('rebel') },
    ] };
  }

  // 俘虜了敵方君主：當場決定斬首或釋放（不能關押、不能登用）
  function rulerCaptiveFlow(done) {
    const t = E.capturedRulers(S, S.player)[0];
    if (!t) { done(); return; }
    // 名場面（例如白門樓）：演出後由抉擇決定去留
    const special = TK.Events.captive && TK.Events.captive(S, t);
    if (special) { playEvents([special]).then(() => { render(); rulerCaptiveFlow(done); }); return; }
    const f = S.factions[t.formerFaction];
    const heirNote = f && f.alive ? `斬首後，${f.name}將由繼承人接任；釋放則${t.name}回到本國。` : '';
    const decide = (exec) => {
      popWin();
      const msg = E.settleRuler(S, t, exec);
      E.addLog(S, msg, 'info', [S.player]);
      render();
      say(exec ? null : t, exec ? `${msg}。` : '……今日之恩，他日必報。');
      rulerCaptiveFlow(done);
    };
    say(t, `${t.name}被俘了。${heirNote}`);
    menuWin(`處置被俘的君主：${t.name}`, [
      { label: '斬首', act: () => decide(true) },
      { label: '釋放', act: () => decide(false) },
    ], null, { x: 620, y: 300, width: 320, noCancel: true, shade: true });
  }

  function prisonerFlow(c, pris) {
    tableWin('俘虜', genCols(null), genRows(pris), (r) => {
      const t = r.g;
      menuWin(`處置${t.name}`, [
        { label: '登用', off: t.ruler || !E.officers(S, c.id).some((g) => !g.acted), why: t.ruler ? '君主不會投降。' : '沒有可派遣的武將。', act: () => recruitFlow(c, [t]) },
        { label: '釋放', act: () => run({ type: 'release', city: c.id, target: t.id }, t, () => '……這份恩情，我記下了。') },
        { label: '處斬', act: () => confirmWin(`真的要處斬${t.name}嗎？`, () => run({ type: 'execute', city: c.id, target: t.id }, null, () => `${t.name}已被處斬。`)) },
      ], null, { x: 620, y: 300, width: 300 });
    }, { side: genSide, width: 800, x: 200 });
  }

  // ---------- 情報 ----------
  function infoMenu(c) {
    const items = [];
    if (c && c.owner) items.push({ label: `${c.name}的武將`, act: () => cityGenerals(c) });
    items.push({ label: '我方武將', act: allGenerals });
    items.push({ label: '我方城市', act: myCities });
    items.push({ label: '勢力一覽', act: factionList });
    items.push({ label: '記錄', act: logWin });
    if (TK.Treasures) items.push({ label: '寶物圖鑑', act: treasureList });
    menuWin('情報', items, null, SUB);
  }

  function generalDetail(g) {
    const t = PT.traits(g);
    const stat = (label, v) => [h('span', { class: 'dim' }, label), h('span', { class: 'num' }, v), h('span', { style: 'padding-left:10px' }, h('div', { class: 'bar', style: `width:${Math.round(v * 1.7)}px` }))];
    const where = g.status === 'active' ? E.factionName(S, g.faction) : g.status === 'prisoner' ? '俘虜' : '在野';
    infoWin(`${g.name}${t.title ? `「${t.title}」` : ''}`, h('div', { class: 'detail' },
      face(g, 'full', 48, 60),
      h('div', {},
        h('div', {}, `${where}・${PT.classLabel(g, t)}・${g.city || ''}`),
        h('div', { class: 'stats' }, stat('統率', g.lead), stat('武力', g.war), stat('智略', g.int), stat('政務', g.pol), stat('魅力', g.cha), g.status === 'active' && !g.ruler ? stat('忠誠', g.loyalty) : null),
        h('div', { class: 'apt' }, UK.map((k) => h('span', {}, `${E.UNITS[k].name}`, h('b', { class: `g-${E.aptitude(g, k)}` }, E.aptitude(g, k))))),
        g.skill ? h('div', { class: 'skill-line' }, h('b', {}, `特技・${g.skill}`), '　', E.skillDesc(g.skill)) : null,
        itemBlock(g),
        bioBlock(g))), { center: true, width: 760 });
  }

  // 寶物（js/treasures.js）：圖示、名稱、效果
  function itemIcon(name) {
    const t = TK.Treasures && TK.Treasures.BY[name];
    return t ? h('span', { class: 'mi item-ic' }, svgNode(TK.Icons.icon(t.kind === 'seal' ? 'seal' : t.kind))) : null;
  }
  function itemBlock(g) {
    if (!TK.Treasures || !(g.items || []).length) return null;
    return h('div', { class: 'items' }, g.items.map((n) => h('div', { class: 'item-line' },
      itemIcon(n), h('b', {}, n), h('span', { class: 'dim' }, `（${TK.Treasures.KIND[TK.Treasures.BY[n].kind]}）`), '　', TK.Treasures.desc(n))));
  }

  // 寶物圖鑑：每件寶物的下落與效果
  function treasureList() {
    const TR = TK.Treasures;
    const rows = TR.LIST.map((t) => {
      const g = TR.holderOf(S, t.name), at = TR.placeOf(S, t.name);
      const who = g ? `${g.name}（${g.status === 'active' ? E.factionName(S, g.faction) : g.status === 'prisoner' ? '俘虜' : '在野'}）` : at ? `傳聞在${at}` : '下落不明';
      return { t, g, cells: [h('span', { class: 'gname' }, itemIcon(t.name), t.name), TR.KIND[t.kind], who, TR.desc(t.name)] };
    });
    tableWin('寶物圖鑑', [{ label: '寶物' }, { label: '種類' }, { label: '持有者' }, { label: '效果' }], rows, (r) => { if (r.g) generalDetail(r.g); },
      { width: 1040, x: 120, maxH: 540, side: (r) => h('div', { class: 'desc' }, itemIcon(r.t.name), h('b', {}, r.t.name), h('br'), h('span', { class: 'dim' }, r.t.desc)) });
  }

  // 列傳（js/bios.js）
  function bioBlock(g) {
    const b = TK.BIOS && TK.BIOS[g.name];
    if (!b) return null;
    const head = [b.zi ? `字${b.zi}` : '', b.home ? `${b.home}人` : '', b.life].filter(Boolean).join('・');
    return h('div', { class: 'bio' },
      h('div', { class: 'bio-head' }, h('b', {}, '列傳'), h('span', { class: 'dim' }, head)),
      h('p', {}, b.bio),
      b.tale ? h('p', { class: 'tale' }, h('b', {}, '演義'), b.tale) : null);
  }

  function cityGenerals(c) {
    const list = E.officers(S, c.id);
    tableWin(`${c.name}的武將`, genCols(null, ['槍', '騎', '弩']), genRows(list, { extra: (g) => UK.map((k) => E.aptitude(g, k)) }), (r) => generalDetail(r.g), { side: genSide, width: 940, x: 160 });
  }

  function allGenerals() {
    const list = Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active')
      .sort((a, b) => (a.city > b.city ? 1 : a.city < b.city ? -1 : b.lead - a.lead));
    tableWin('我方武將', genCols(null, ['所在', '槍', '騎', '弩', '行動']), genRows(list, { extra: (g) => [g.city, ...UK.map((k) => E.aptitude(g, k)), g.acted ? '已行動' : '未行動'] }), (r) => generalDetail(r.g), { width: 1040, center: true, maxH: 520, roster: true });
  }

  function myCities() {
    const list = E.citiesOf(S, S.player);
    tableWin('我方城市', [{ label: '城' }, { label: '兵' }, { label: '金' }, { label: '糧' }, { label: '農' }, { label: '商' }, { label: '民心' }, { label: '城防' }, { label: '將' }],
      list.map((c) => ({ c, cells: [c.name, fmtW(c.troops), c.gold, fmtW(c.food), c.farm, c.commerce, c.order, c.defense, E.officers(S, c.id).length] })),
      (r) => { closeAll(); selectCity(r.c.id); }, { width: 940, x: 160 });
  }

  function factionList() {
    const rows = Object.values(S.factions).filter((f) => f.alive).map((f) => {
      const p = E.powerOf(S, f.id);
      const rel = f.id === S.player ? '－' : TK.Diplomacy.STATE_LABEL[TK.Diplomacy.stateOf(S, S.player, f.id)];
      return { f, cells: [f.name, f.ruler, p.cities, fmtW(p.troops), p.generals, rel] };
    }).sort((a, b) => b.cells[2] - a.cells[2]);
    tableWin('勢力一覽', [{ label: '勢力' }, { label: '君主' }, { label: '城' }, { label: '兵力' }, { label: '將' }, { label: '關係' }], rows, () => popWin(),
      { width: 800, x: 240, side: (r) => h('div', {}, face(S.generals[r.f.ruler], 'head', 36, 36), h('div', { class: 'desc', style: `color:${r.f.color}` }, `■ ${r.f.name}`)) });
  }

  function logWin() {
    const list = h('div', { style: 'max-height:520px;overflow:auto;line-height:32px' },
      S.log.slice(-60).reverse().map((l) => h('div', { class: l.kind === 'major' ? 'hi' : l.factions.includes(S.player) ? '' : 'dim' }, `${l.date} ${l.text}`)));
    infoWin('記錄', list, { x: 120, y: 90, width: 1040 });
  }

  // 設定：出征時怎麼打——field 走動戰場（#76）、orders 逐段下令、auto 自動（沿用舊設定：以前關掉手動的人維持自動）
  const BATTLE_MODES = [['field', '走動戰場', '自己移動部隊攻城'], ['orders', '逐段下令', '每四回合下一次指令'], ['auto', '自動', '交給武將，直接看結果']];
  let battleMode = store('qunxiong.battleMode') || (store('qunxiong.manualBattle') === '0' ? 'auto' : 'field');
  // 交戰特寫（#77）：mid 我軍出手與重要場面、all 每次攻擊、off 關閉
  const CLOSE_MODES = [['mid', '適中'], ['all', '每次'], ['off', '關閉']];
  const closeMode = () => (CLOSE_MODES.find((m) => m[0] === store('qunxiong.closeup')) || CLOSE_MODES[0]);
  const nextCloseMode = () => store('qunxiong.closeup', CLOSE_MODES[(CLOSE_MODES.indexOf(closeMode()) + 1) % CLOSE_MODES.length][0]);
  function battleModeMenu() {
    menuWin('戰鬥指揮', BATTLE_MODES.map(([k, label, hint]) => ({ label: (k === battleMode ? '● ' : '') + label, hint, act: () => { battleMode = k; store('qunxiong.battleMode', k); popWin(); popWin(); systemMenu(); } })), null, SUB);
  }
  function systemMenu() {
    menuWin('系統', [
      { label: `戰鬥指揮：${BATTLE_MODES.find((m) => m[0] === battleMode)[1]}`, hint: '出征時怎麼打', act: battleModeMenu },
      ...(battleMode === 'field' ? [{ label: `交戰特寫：${closeMode()[1]}`, hint: '適中：我軍出手與重要場面', act: () => { nextCloseMode(); popWin(); systemMenu(); } }] : []),
      { label: '存檔', off: busy, act: () => slotMenu(true) },
      { label: '讀檔', act: () => slotMenu(false) },
      { label: `音效：${SND.isMuted() ? '關' : '開'}`, act: () => { SND.toggle(); popWin(); } },
      { label: `音樂：${TK.Music && TK.Music.isOn() ? '開' : '關'}`, act: () => { if (TK.Music) TK.Music.toggle(); popWin(); systemMenu(); } },
      { label: `地圖配樂：${TK.Music.mapTheme()}`, act: () => { TK.Music.switchMapTheme(); popWin(); systemMenu(); } },
      ...(TK.Voice && TK.Voice.available() ? [{ label: `事件語音：${TK.Voice.isOn() ? '開' : '關'}`, act: () => { TK.Voice.toggle(); popWin(); systemMenu(); } }] : []),
      { label: `其他勢力的劇情：${evFull() ? '完整演出' : '只看摘要'}`, hint: '與我軍無關的歷史事件', act: () => { store(EVFULL_KEY, evFull() ? '0' : '1'); popWin(); systemMenu(); } },
      { label: '聲音診斷', hint: '沒有聲音時用', act: soundCheck },
      { label: '回到標題', act: () => confirmWin(S.mp ? '回到標題畫面？（可從「多人連線 → 回到房間」再回來）' : '回到標題畫面？（每月會自動存檔）', showTitle) },
    ], null, SUB);
  }

  // 聲音診斷：顯示音訊狀態，可播放測試音、重設音訊
  function soundCheck() {
    const body = h('div', { class: 'soundcheck' });
    const render = () => {
      const a = TK.Audio ? TK.Audio.info() : { supported: false, log: [] };
      const row = (k, v, bad) => h('div', {}, h('span', { class: 'dim' }, k + '：'), h('b', { style: bad ? 'color:#b23a2c' : '' }, v));
      body.replaceChildren(
        row('瀏覽器支援', a.supported ? '是' : '否', !a.supported),
        row('音訊狀態', a.state === 'running' ? '運作中' : a.state, a.state !== 'running'),
        row('音訊類型', a.session),
        row('音效', SND.isMuted() ? '關（到系統選單打開）' : '開', SND.isMuted()),
        row('音樂', TK.Music && TK.Music.isOn() ? `開（${TK.Music.current() || '—'}・${{ file: '音檔', synth: '內建合成' }[TK.Music.mode ? TK.Music.mode() : ''] || '載入中'}）` : '關', !(TK.Music && TK.Music.isOn())),
        h('div', { class: 'dim', style: 'margin-top:8px;font-size:.85em;line-height:1.5' }, ...(a.log.length ? a.log : ['（沒有紀錄）']).map((l) => h('div', {}, l))),
        h('div', { style: 'margin-top:10px;display:flex;gap:10px;flex-wrap:wrap' },
          h('button', { class: 'act primary', onclick: (e) => { e.stopPropagation(); TK.Audio.testTone(); setTimeout(render, 300); } }, '播放測試音'),
          h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); TK.Audio.unlock(true); SND.ok(); setTimeout(render, 300); } }, '重設音訊'),
          SND.isMuted() ? h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); SND.toggle(); render(); } }, '打開音效') : null),
        h('div', { class: 'dim', style: 'margin-top:10px;font-size:.85em;line-height:1.6' },
          '聽不到測試音時：電腦請確認瀏覽器分頁沒有被靜音（分頁標籤上的喇叭圖示）、系統音量與輸出裝置（喇叭／耳機）；手機請確認側邊靜音開關與音量鍵。然後按「重設音訊」再試一次。'));
    };
    render();
    infoWin('聲音診斷', body, { x: 300, y: 120, width: 640 });
  }

  // ---------- 城市選擇 ----------
  function selectCity(id) {
    if (!id || !S.cities[id]) return;
    selected = id;
    SND.cursor();
    render();
  }

  // ---------- 外交 ----------
  function diplomacyFlow() {
    const D = TK.Diplomacy;
    const rows = Object.values(S.factions).filter((f) => f.alive && f.id !== S.player).map((f) => {
      const r = D.rel(S, S.player, f.id);
      const p = E.powerOf(S, f.id);
      return { f, cells: [f.name, f.ruler, p.cities, fmtW(p.troops), D.STATE_LABEL[r.state] + (r.state === 'truce' ? `${r.months}月` : ''), (r.rel > 0 ? '+' : '') + r.rel] };
    });
    if (!rows.length) { say(null, '天下已無其他勢力。'); return; }
    tableWin('外交：選擇對象', [{ label: '勢力' }, { label: '君主' }, { label: '城' }, { label: '兵力' }, { label: '關係' }, { label: '友好' }], rows, (row) => {
      const fid = row.f.id;
      const envoys = Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active' && !g.acted);
      const best = envoys.slice().sort((a, b) => b.cha + b.int - a.cha - a.int)[0];
      menuWin(`對${row.f.name}`, Object.entries(D.ACTIONS).map(([k, a]) => {
        const p = best ? D.chance(S, S.player, fid, k, best) : 0;
        return {
          label: a.label, hint: k === 'war' ? '' : k === 'gift' ? (p > 0 ? `友好 ${D.rel(S, S.player, fid).rel}／${TK.TUNING.gift.relMax}` : '不可') : (p > 0 ? `約${Math.round(p * 100)}%　金${a.cost}` : '不可'),
          off: !best || p <= 0, why: !best ? '本月沒有可以出使的武將。' : k === 'gift' ? '交戰中或友好度已經很高，不能送禮。' : `目前無法${a.label}。`,
          act: () => {
            if (k === 'war') { confirmWin(`真的要向${row.f.name}宣戰嗎？`, () => sendEnvoy(fid, k, best)); return; }
            if (k === 'gift') { giftFlow(row.f, envoys); return; }
            tableWin(`${a.label}：選擇使者（金${a.cost}，由使者所在城支出）`, genCols('cha', ['所在', '成功率']),
              genRows(envoys.sort((x, y) => D.chance(S, S.player, fid, k, y) - D.chance(S, S.player, fid, k, x)), {
                extra: (g) => [g.city, `${Math.round(D.chance(S, S.player, fid, k, g) * 100)}%`],
                off: (g) => S.cities[g.city].gold < a.cost, why: '使者所在城的金不足。',
              }), (r2) => offerFlow(fid, k, r2.g), { side: genSide, width: 960, x: 160 });
          },
        };
      }), null, { x: 560, y: 260, width: 420 });
    }, { width: 860, x: 200, side: (r) => h('div', {}, face(S.generals[r.f.ruler], 'head', 36, 36), h('div', { class: 'desc', style: `color:${r.f.color}` }, `■ ${r.f.name}`)) });
  }

  // 送禮：選使者（魅力高效果好）→ 金與糧的數量（由使者所在城支出）
  function giftFlow(f, envoys) {
    const D = TK.Diplomacy;
    tableWin(`送禮給${f.name}：選擇使者（魅力越高效果越好）`, genCols('cha', ['所在', '金', '糧']),
      genRows(envoys.slice().sort((a, b) => b.cha - a.cha), { extra: (g) => [g.city, fmt(S.cities[g.city].gold), fmtW(S.cities[g.city].food)] }), (r) => {
        const g = r.g, c = S.cities[g.city];
        allocWin(`送給${f.name}的禮物（從${c.name}支出）`, [
          { key: 'gold', label: '金', max: c.gold, init: Math.min(c.gold, 300) },
          { key: 'food', label: '糧', max: c.food, init: 0 },
        ], (v) => `友好度 +${D.giftGain(S, S.player, f.id, v.gold, v.food, g)}（目前 ${D.rel(S, S.player, f.id).rel}，送禮最多到 ${TK.TUNING.gift.relMax}）。友好度高，同盟與停戰較容易成功`, (v) => {
          const res = execCmd(S.player, { type: 'diplo', action: 'gift', target: f.id, general: g.id, gold: v.gold, food: v.food });
          closeAll(); render();
          if (!res.ok) { deny(null, res.msg); return; }
          if (sent(res)) return;
          SND.win();
          say(S.generals[f.ruler] || null, '如此厚禮，盛情難卻。');
          say(g, res.msg);
        }, { validate: (v) => v.gold + v.food > 0, why: () => '請選擇要送的金或糧。' });
      }, { side: genSide, width: 900, x: 180 });
  }

  // 獻寶：同盟、停戰時可以附上我方的寶物（成功才送出，失敗原物帶回）
  function offerFlow(fid, action, g) {
    const D = TK.Diplomacy;
    const items = (action === 'alliance' || action === 'truce') && TK.Treasures
      ? Object.values(S.generals).filter((x) => x.faction === S.player && x.status === 'active').flatMap((x) => (x.items || []).map((n) => ({ n, x }))) : [];
    if (!items.length) { sendEnvoy(fid, action, g); return; }
    const pct = (item) => `${Math.round(D.chance(S, S.player, fid, action, g, item) * 100)}%`;
    menuWin(`要附上寶物嗎？（成功才送出）`, [{ label: '不附寶物', hint: pct(null), act: () => sendEnvoy(fid, action, g) }]
      .concat(items.map(({ n, x }) => ({ label: `獻上${n}`, hint: `${x.name}・${pct(n)}`, act: () => sendEnvoy(fid, action, g, n) }))),
    null, { x: 560, y: 220, width: 440 });
  }

  function sendEnvoy(fid, action, g, item) {
    const r = execCmd(S.player, { type: 'diplo', action, target: fid, general: g.id, item: item || undefined });
    closeAll();
    render();
    if (!r.ok) { deny(null, r.msg); return; }
    if (sent(r)) return;
    if (r.asked) { SND.ok(); say(g, r.msg); return; } // 對方是其他玩家：等對方答覆
    const ruler = S.generals[S.factions[fid].ruler];
    if (action === 'war') { SND.march(); say(S.generals[S.factions[S.player].ruler], `${S.factions[fid].name}，戰場上見分曉吧！`); return; }
    if (r.success) { SND.win(); say(ruler || null, action === 'surrender' ? '……罷了，我願歸順。' : action === 'alliance' ? '好，兩家就此結盟，共進退。' : '也罷，暫且休兵吧。'); }
    else { SND.lose(); say(ruler || null, action === 'surrender' ? '要我投降？笑話！' : '此事恕難從命。'); }
    say(g, r.msg);
  }

  // 依序演出歷史事件
  // 事件場景：背景插圖＋說話者立繪＋對話框（Enter／點擊前進，Esc 略過）
  function playScene(ev, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const kind = TK.Scenes ? TK.Scenes.forEvent(ev) : 'palace';
      const prevTrack = TK.Music ? TK.Music.current() : null;
      if (TK.Music) TK.Music.play(['fire', 'night', 'rain'].includes(kind) ? 'tense' : 'event');
      const bg = h('div', { class: 'scene-bg', style: TK.Scenes ? `background-image:url("${TK.Scenes.urlFor(ev)}")` : '' });
      const actors = { left: h('div', { class: 'actor left' }), right: h('div', { class: 'actor right' }) };
      const nameEl = h('div', { class: 'sc-name' }), textEl = h('div', { class: 'sc-text' });
      const root = h('div', { class: 'scene scene-' + kind }, bg, actors.left, actors.right,
        h('div', { class: 'sc-title' }, ev.title),
        h('div', { class: 'sc-box' }, nameEl, textEl, h('div', { class: 'sc-more' }, '▼')),
        h('div', { class: 'sc-skip' },
          h('span', { class: 'sc-keys' }, 'Enter：下一句　Esc：略過'),
          h('button', { class: 'sc-btn', onclick: (e) => { e.stopPropagation(); close(); } }, '略過 ▶▶'),
          opts.more ? h('button', { class: 'sc-btn', onclick: (e) => { e.stopPropagation(); close('all'); } }, `全部略過（還有 ${opts.more} 段）`) : null));
      $('layer').append(root);
      const onStage = { left: null, right: null };
      let lastSide = 'right', i = -1, typingTimer = null, full = '';
      const place = (name) => {
        if (onStage.left === name) return 'left';
        if (onStage.right === name) return 'right';
        const side = !onStage.left ? 'left' : !onStage.right ? 'right' : (lastSide === 'left' ? 'right' : 'left');
        onStage[side] = name;
        // 不在這個劇本名單裡的人物（例如袁術稱帝的閻象），到其他劇本找他的資料來畫頭像
        const g = S.generals[name] || (TK.SCENARIOS || []).reduce((f, sc) => f || (sc.generals || []).find((x) => x.name === name), null);
        actors[side].replaceChildren(g ? face(g, 'full', 0, 0, 'sc-face') : h('div', { class: 'sc-noface' }, name.slice(0, 1)));
        actors[side].classList.remove('enter'); void actors[side].offsetWidth; actors[side].classList.add('enter');
        return side;
      };
      const close = (how) => {
        clearInterval(typingTimer); battleKey = null; root.remove();
        if (TK.Voice) TK.Voice.stop();
        if (TK.Music) TK.Music.play(prevTrack === 'battle' || !prevTrack ? 'domestic' : prevTrack);
        resolve(how === 'all' ? 'all' : 'done');
      };
      const next = () => {
        if (typingTimer) { clearInterval(typingTimer); typingTimer = null; textEl.textContent = full; return; }
        i++;
        if (i >= ev.lines.length) { close(); return; }
        const [sp, text] = ev.lines[i];
        let side = null;
        if (sp) { side = place(sp); lastSide = side; }
        for (const k of ['left', 'right']) actors[k].classList.toggle('on', k === side);
        root.classList.toggle('narration', !sp);
        nameEl.textContent = sp || '';
        nameEl.style.display = sp ? '' : 'none';
        full = text;
        if (TK.Voice) TK.Voice.speak(text, sp ? S.generals[sp] : null);
        let n = 0;
        textEl.textContent = '';
        typingTimer = setInterval(() => {
          n += 1;
          textEl.textContent = full.slice(0, n);
          if (n % 2) SND.type();
          if (n >= full.length) { clearInterval(typingTimer); typingTimer = null; }
        }, 28);
      };
      root.addEventListener('click', next);
      battleKey = (e) => {
        if (e.key === 'Enter' || e.key === ' ') { next(); return true; }
        if (e.key === 'Escape') { close(); return true; }
        return false;
      };
      SND.event();
      setTimeout(next, 450);
    });
  }

  // 事件和玩家有沒有關係（#20）：條件或效果裡提到的勢力有玩家、由玩家抉擇、或畫面自己產生的事件。
  // 完全沒提到任何勢力的（例如天下大旱）算有關。
  function concernsPlayer(ev) {
    if (ev.local || ev.captive || (S.choices || []).includes(ev.id) || ev.chooser === S.player) return true;
    // 天下共討、天子的動向影響所有勢力
    if ((ev.effects || []).some((e) => /^(coalition|emperor)/.test(e.do))) return true;
    const fs = new Set();
    const c = ev.cond || {};
    for (const f of c.alive || []) fs.add(f);
    for (const f of Object.values(c.general_faction || {})) fs.add(f);
    for (const f of Object.keys(c.owns || {})) fs.add(f);
    for (const f of Object.values(c.general_among || {}).flat()) if (f) fs.add(f);
    for (const e of ev.effects || []) for (const k of ['faction', 'a', 'b', 'into']) if (e[k]) fs.add(e[k]);
    for (const ch of ev.choices || []) for (const e of ch.effects || []) for (const k of ['faction', 'a', 'b', 'into']) if (e[k]) fs.add(e[k]);
    // 效果裡的城或武將屬於玩家也算
    for (const e of ev.effects || []) {
      if (e.city && S.cities[e.city] && S.cities[e.city].owner === S.player) return true;
      if (e.general && S.generals[e.general] && S.generals[e.general].faction === S.player) return true;
    }
    return !fs.size || fs.has(S.player);
  }
  const EVFULL_KEY = 'qunxiong.evfull';
  const evFull = () => store(EVFULL_KEY) === '1';
  async function playEvents(list) {
    let skipRest = false;
    // 和玩家無關的事件只在訊息框留一行摘要（系統選單可改成完整演出）
    if (!evFull()) {
      const others = list.filter((ev) => !concernsPlayer(ev));
      if (others.length) {
        list = list.filter((ev) => !others.includes(ev));
        say(null, `天下大事：${others.map((ev) => `【${ev.title}】${ev.lines[ev.lines.length - 1][1]}`).join('　')}`);
      }
    }
    for (let k = 0; k < list.length; k++) {
      const ev = list[k];
      // 「全部略過」後：劇情不播，但抉擇照樣要問
      if (!skipRest) skipRest = (await playScene(ev, { more: list.length - 1 - k })) === 'all';
      if (S.choices && S.choices.includes(ev.id)) await askChoice(ev);
      else say(null, `【${ev.title}】${ev.lines[ev.lines.length - 1][1]}`);
    }
    if (list.length) render();
  }
  // 抉擇事件：讓玩家選，再演出選擇後的台詞
  function askChoice(ev) {
    return new Promise((resolve) => {
      menuWin(ev.title, ev.choices.map((c, i) => ({
        label: c.label, hint: c.desc,
        act: async () => {
          closeAll();
          const picked = TK.Events.choose(S, ev.id, i);
          autosave();
          if (picked) await playScene({ id: ev.id + '_' + i, art: ev.art, title: ev.title, scene: picked.scene || ev.scene, lines: picked.lines });
          render();
          checkOver();
          resolve();
        },
      })), null, { center: true, width: 680, shade: true, cls: 'choice' });
      stack[stack.length - 1].onKey = ((orig) => (e) => (e.key === 'Escape' ? true : orig(e)))(stack[stack.length - 1].onKey);
    });
  }

  function proposals() {
    return new Promise((resolve) => {
      const list = TK.Diplomacy.proposalsFor(S, S.player);
      const answer = (p, accept) => {
        const r = execCmd(S.player, { type: 'respond', from: p.from, accept });
        if (!r.pending) say(null, r.msg);
        render(); next();
      };
      const next = () => {
        const p = list.shift();
        if (!p) { resolve(); return; }
        const f = S.factions[p.from];
        if (!f || !f.alive) { next(); return; }
        const label = p.kind === 'alliance' ? '同盟' : '停戰（一年）';
        SND.event();
        // 選單直接跳出，不等下方訊息被點掉（否則沒點訊息就會卡住）
        say(S.generals[f.ruler] || null, `${f.name}派使者前來，提議兩家${label}。`);
        menuWin(`${f.name}派使者前來，提議兩家${label}`, [
          { label: '接受', act: () => { popWin(); answer(p, true); } },
          { label: '拒絕', act: () => { popWin(); answer(p, false); } },
        ], () => answer(p, false), { center: true, width: 520, shade: true }); // 按 Esc 視同拒絕，遊戲才不會卡住
      };
      next();
    });
  }

  // ---------- 換月 ----------
  function banner() {
    const b = $('banner');
    b.replaceChildren(h('div', { class: 'win' }, h('div', { class: 'y' }, `${S.year}年`), h('div', { class: 'm' }, `${MONTHS[S.month - 1]}・${SEASON(S.month)}`)));
    b.classList.remove('hidden');
    SND.month();
    return wait(1400).then(() => b.classList.add('hidden'));
  }

  function advisor() {
    const st = E.strategistOf(S, S.player);
    if (st) return st;
    const gens = Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active' && !g.ruler);
    gens.sort((a, b) => b.int - a.int);
    return gens[0] || S.generals[S.factions[S.player].ruler];
  }

  // 軍師獻策：找出勝算最高的進攻目標與最大的威脅
  function strategistAdvice() {
    const st = E.strategistOf(S, S.player);
    if (!st || !TK.AI.estimate) return [];
    const out = [];
    let best = null;
    for (const c of E.citiesOf(S, S.player)) {
      if (!E.officers(S, c.id).length || c.troops < 3000) continue;
      for (const n of E.neighbors(S, c.id)) {
        const t = S.cities[n];
        if (t.owner === S.player || (t.owner && !TK.Diplomacy.canAttack(S, S.player, t.owner))) continue;
        const r = TK.AI.estimateFull(S, c, c.troops * 0.85, t).r;
        if (!best || r > best.r) best = { r, from: c, t };
      }
    }
    // 智略越高，判斷越準：低智略的軍師估計會有偏差
    const fuzz = (r) => r * (1 + (100 - st.int) / 250 * (S.month % 2 ? 1 : -1));
    if (best) {
      const r = fuzz(best.r);
      const owner = best.t.owner ? E.factionName(S, best.t.owner) : '無主的';
      if (r >= 1.25) out.push(`依在下之見，${owner}${best.t.name}可取。自${best.from.name}出兵，${oddsText(r)}。`);
      else out.push(`眼下沒有十足把握的目標。最好的是${best.t.name}（${oddsText(r)}），不妨先從鄰城移兵到${best.from.name}集結。`);
    }
    return out;
  }
  function oddsText(r) {
    // 文字對應實測勝率（AI.estimateFull，算進援軍與特技；以 4850 場模擬校準）
    return r >= 1.6 ? '勝算極大' : r >= 1.25 ? '約有八、九成勝算' : r >= 1.05 ? '約有六成勝算' : r >= 0.85 ? '勝算偏低（約三成）' : '幾無勝算';
  }

  function tips() {
    const out = strategistAdvice();
    const mine = E.citiesOf(S, S.player);
    if (S.month === 8) out.push('秋收已過，各城的糧倉都充實了。');
    for (const c of mine) {
      if (c.troops > 0 && c.food < c.troops / TK.TUNING.economy.foodPer * 3) { out.push(`${c.name}的糧食只夠撐三個月，請盡快運糧或開墾。`); break; }
    }
    for (const c of mine) {
      if (E.goldIncome(c, S) < E.upkeep(c) && c.gold < E.upkeep(c) * 6) { out.push(`${c.name}的軍餉比收入還多，金庫快見底了。發展商業，或把兵移到別城吧。`); break; }
    }
    let warned = false;
    for (const x of S.intel || []) {
      if (warned || !S.factions[x.fid].alive || S.cities[x.target].owner !== S.player || S.cities[x.staging].owner !== x.fid) continue;
      out.unshift(`探馬來報：${E.factionName(S, x.fid)}正在${S.cities[x.staging].name}集結兵馬，目標恐怕是${S.cities[x.target].name}！快從鄰城調兵增援。`);
      warned = true;
    }
    for (const c of mine) {
      for (const n of E.neighbors(S, c.id)) {
        const o = S.cities[n];
        if (!warned && o.owner && o.owner !== S.player && (!TK.Diplomacy || TK.Diplomacy.canAttack(S, o.owner, S.player)) && o.troops > c.troops * 1.5 && o.troops > 8000) {
          out.push(`${E.factionName(S, o.owner)}在${o.name}屯兵${fmtW(o.troops)}，${c.name}恐有危險。`);
          warned = true;
        }
      }
    }
    const shaky = Object.values(S.generals).filter((g) => g.faction === S.player && g.status === 'active' && !g.ruler && g.loyalty < 55).sort((a, b) => a.loyalty - b.loyalty)[0];
    if (shaky) out.push(`${shaky.name}的忠誠只剩 ${shaky.loyalty}，恐怕會被敵方挖角或出奔，不妨賞賜安撫。`);
    for (const c of mine) {
      const free = E.generalsIn(S, c.id, (g) => g.status === 'free' && !g.hidden);
      if (free.length) { out.push(`${c.name}有在野人才${free[0].name}，不妨派人登用。`); break; }
    }
    if (!out.length) out.push(['主公，請下令。', '天下局勢瞬息萬變，不可大意。', '兵貴神速，若有良機，當一鼓作氣。', '百姓安居，方能長治久安。'][S.month % 4]);
    return out.slice(0, 2);
  }

  async function endMonth(force) {
    if (busy || S.over) return;
    if (!force && hooks.endMonth && hooks.endMonth()) return; // 多人連線：等所有玩家都結束這個月
    busy = true;
    closeAll();
    renderCmd();
    const battles = [], all = [];
    const owners0 = {};
    for (const [id, c] of Object.entries(S.cities)) owners0[id] = c.owner;
    E.onBattle = (r) => { all.push(r); if (r.atk.faction === S.player || r.def.faction === S.player) battles.push(r); };
    let fired = [];
    holdStatus = true;
    try { fired = E.endTurn(S) || []; } finally { E.onBattle = null; }
    if (hooks.afterTurn) hooks.afterTurn(all); // 多人連線：房主把新局面與戰報傳給大家
    // 地圖上演出本月各勢力的行軍與攻城（同一座城只演一次，最多 8 場）
    const seen = new Set();
    const marches = all.filter((r) => !seen.has(r.city) && seen.add(r.city)).slice(0, 8).map((r) => ({
      from: r.from, to: r.city, color: fColor(r.atk.faction), won: r.result === 'win' && S.cities[r.city].owner === r.atk.faction, newColor: fColor(r.atk.faction),
    }));
    autosave(true);
    if (S.cities[selected].owner !== S.player) {
      const c = E.citiesOf(S, S.player)[0];
      if (c) selected = c.id;
    }
    render();
    // 演出出錯也不能卡死：記下錯誤後照樣進入下個月
    try {
      await banner();
      await animMarch(marches, ghostState(owners0));
      for (const r of battles.slice(0, 3)) await playBattle(r);
      if (battles.length > 3) say(null, `另有 ${battles.length - 3} 場戰事，詳見記錄。`);
      await playEvents(fired);
      if (!S.over) await proposals();
    } catch (e) { console.error(e); }
    busy = false;
    holdStatus = false;
    render();
    autosave();
    if (checkOver()) return;
    const adv = advisor();
    for (const t of tips()) say(adv, t);
  }

  function checkOver() {
    if (!S.over) return false;
    const win = S.over.result === 'win';
    if (win) SND.win(); else SND.lose();
    const ruler = S.generals[S.factions[S.player].ruler];
    say(ruler, win ? '天下終於平定了。從今以後，百姓可以安居樂業了。' : '……大勢已去。只恨未能完成大業。');
    const r = E.report(S);
    // 最佳紀錄（存在這台瀏覽器）：同劇本、同勢力、統一花的年數越少越好
    const key = `${S.scenario || '190'}|${S.player}`;
    let recs = {};
    try { recs = JSON.parse(store('qunxiong.records') || '{}') || {}; } catch (e) { recs = {}; }
    const best = recs[key];
    const isNew = win && !r.partial && (!best || r.months < best.months);
    if (isNew) { recs[key] = { months: r.months, grade: r.grade, difficulty: S.difficulty }; store('qunxiong.records', JSON.stringify(recs)); }
    if (hooks.over) hooks.over(win, r); // 排行榜
    const yy = (m) => `${Math.floor(m / 12)} 年 ${m % 12} 個月`;
    const cell = (k, v) => h('div', { class: 'rp-cell' }, h('small', {}, k), h('b', {}, v));
    const sc = (TK.SCENARIOS || []).find((x) => x.id === (S.scenario || '190'));
    const body = h('div', { class: 'report' },
      h('div', { class: 'rp-head' },
        h('div', { class: 'rp-grade g-' + r.grade }, r.grade),
        h('div', {},
          h('div', { class: 'rp-title' }, `${E.factionName(S, S.player)}・${sc ? sc.title : ''}`),
          h('div', { class: 'dim' }, `${E.DIFFICULTY[S.difficulty || 'normal'].label}・${win ? '統一天下' : '勢力覆滅'}・歷時 ${yy(r.months)}${r.partial ? '（舊存檔，從讀檔後開始計）' : ''}`),
          isNew ? h('div', { class: 'rp-new' }, '★ 新紀錄！') : best ? h('div', { class: 'dim' }, `最佳紀錄：${yy(best.months)}（評價 ${best.grade}）`) : null)),
      h('div', { class: 'rp-grid' },
        cell('最多城數', r.peak), cell('勝仗', `${r.battlesWon}（攻 ${r.atkWin}・守 ${r.defWin}）`), cell('敗仗', r.battlesLost),
        cell('擊破敵兵', fmtW(r.kills)), cell('單挑', `${r.duelWin} 勝 ${r.duelLose} 敗`), cell('登用・挖角', `${r.recruited} 人`),
        cell('麾下武將', `${r.generals} 人`), cell('爵位', TK.Hegemony ? TK.Hegemony.rankTitle(S, S.player) : '－')));
    menuWin(win ? '天下統一' : '勢力覆滅', [{ label: '回到標題', act: showTitle }, { label: '查看地圖', act: () => popWin() }], null, { center: true, width: 620, shade: true, info: body });
    return true;
  }

  // ---------- 戰鬥 ----------

  // ---------- 3D 觀戰：把三國算好的單挑交給 3D 一騎討場（duel3d/，烽火三國）演出 ----------
  // 只在桌機、瀏覽器支援 WebGL 2、找得到 duel3d/ 時提供；載入失敗或逾時就改回平面單挑。
  // 位置：預覽版 docs/preview/ → ../duel3d/preview/；正式版 docs/ → duel3d/；開發時 sangoku/ → ../duel3d/
  const DUEL3D_KEY = 'sangoku.duel3d';
  const DUEL3D_WAIT = 25000; // 等 3D 場景載入的上限（毫秒），超過就改回平面單挑
  const duel3dBase = () => {
    if (location.protocol === 'file:') return null; // 單檔版沒有 3D
    const p = location.pathname;
    if (/\/preview\/(index\.html)?$/.test(p)) return '../duel3d/preview/';
    if (/\/sangoku\/(index\.html)?$/.test(p)) return '../duel3d/';
    return 'duel3d/';
  };
  let duel3dOk = null; // null：還沒檢查；true／false：可不可以用
  function duel3dCheck() {
    if (duel3dOk !== null) return Promise.resolve(duel3dOk);
    const base = duel3dBase();
    let gl = !!window.__duel3dForce; // 測試用：無頭瀏覽器沒有 WebGL 2
    if (!gl) try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { gl = false; }
    if (!base || !gl || typeof fetch !== 'function') return Promise.resolve(duel3dOk = false);
    return fetch(base + 'duel.js', { method: 'HEAD' }).then((r) => (duel3dOk = r.ok)).catch(() => (duel3dOk = false));
  }
  const duel3dOn = () => store(DUEL3D_KEY) !== '0';
  // 手機：直式版面，或只有手指可用的裝置（橫拿手機時版面和桌機相同）
  const onPhone = () => document.body.classList.contains('mobile') || matchMedia('(hover: none) and (pointer: coarse)').matches;
  // 親自出戰：手機也可以（觸控操作，#45）；觀戰只在桌機用 3D，手機用平面演出（省流量、不用等載入）
  const duel3dPlayable = () => duel3dOk && duel3dOn();
  const duel3dUsable = () => duel3dOk && duel3dOn() && !onPhone();
  // 開啟 3D 一騎討場（全畫面 iframe）。回傳 Promise：
  //   { ok: true, result }：演完或打完（result＝duel3d-result，可能沒有）
  //   { ok: true, quit: true }：玩家中途離開或按「跳過／交給電腦」
  //   { ok: false }：載入失敗或逾時
  // play＝true 時是親自出戰：Esc 等按鍵交給 3D 場景，不會直接關掉
  function openDuel3D(params, setKey, play) {
    if (onPhone()) params.set('touch', '1');
    return new Promise((resolve) => {
      const frame = h('iframe', { class: 'duel3d-frame', src: duel3dBase() + '?' + params, allow: 'autoplay; fullscreen', title: play ? '3D 親自出戰' : '3D 觀戰' });
      const wait = h('div', { class: 'duel3d-wait' }, `3D ${play ? '一騎討' : '觀戰'}載入中……　${params.get('a')} 對 ${params.get('b')}`);
      let ended = false, ready = false, result = null;
      const end = (r) => {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        removeEventListener('message', onMsg);
        wrap.remove();
        setKey(null);
        resolve(r);
      };
      const skip = h('button', { class: 'duel3d-skip', onclick: (e) => { e.stopPropagation(); end(result ? { ok: true, result } : { ok: true, quit: true }); } }, play ? '交給電腦決定 ▶▶' : '跳過 ▶▶');
      const wrap = h('div', { class: 'duel3d' + (play && onPhone() ? ' phone' : '') }, wait, frame, skip);
      const onMsg = (e) => {
        if (e.source !== frame.contentWindow) return;
        const m = e.data || {};
        if (m.type === 'duel3d-ready') { ready = true; clearTimeout(timer); wait.remove(); wrap.classList.add('ready'); frame.focus(); }
        else if (m.type === 'duel3d-result') { result = m; skip.textContent = '返回戰場 ▶'; }
        else if (m.type === 'duel3d-close') end({ ok: true, result });
        else if (m.type === 'duel3d-quit') end({ ok: true, quit: true });
        else if (m.type === 'duel3d-error') end({ ok: false });
      };
      addEventListener('message', onMsg);
      const timer = setTimeout(() => { if (!ready) end({ ok: false }); }, DUEL3D_WAIT);
      // 觀戰：Esc、Enter、空白鍵跳過；親自出戰：按鍵都交給 3D 場景（點回場景就能繼續操作）
      setKey((e) => {
        if (!play && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { end({ ok: true, quit: true }); return true; }
        if (play) frame.focus();
        return true;
      });
      document.body.append(wrap);
    });
  }
  // 觀戰：把三國算好的每回合結果交給 3D 演出
  function playDuel3D(f, setKey) {
    const name = (k) => (S.generals[f.duel[k]] || { name: f.duel[k] }).name;
    const watch = f.bouts.map((b) => (b.who === 'a' ? 'a' : 'd') + b.dmg + (b.crit ? '!' : '')).join('.');
    return openDuel3D(new URLSearchParams({ a: name(0), b: name(1), watch, w: f.winner === 'a' ? 'a' : 'd' }), setKey, false).then((r) => r.ok);
  }
  duel3dCheck();

  // ---------- 一騎討動畫：兩名武將立繪互相衝刺出招，體力條遞減，敗者倒下 ----------
  function playDuel(el, f, timers) {
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const ga = S.generals[f.duel[0]], gd = S.generals[f.duel[1]];
    // 上方名牌：頭像、名字、武力、體力條；下方戰場：兩位武將騎馬對衝（騎兵姿勢圖依勢力換色，沒有圖時用立繪）
    const mounted = TK.Sprite && TK.Sprite.hasPose && (TK.Sprite.hasPose('general') || TK.Sprite.hasPose('cav'));
    const fighter = (g, right) => {
      const col = color(g.faction);
      const hp = h('div', { class: 'dhp-fill', style: `background:${col}` });
      const card = h('div', { class: 'dcard' + (right ? ' right' : ''), style: `--c:${col}` },
        face(g, 'head', 0, 0, 'dhead'),
        h('div', { class: 'dinfo' },
          h('div', { class: 'dname' }, g.name, h('small', {}, `武力 ${g.war}`)),
          h('div', { class: 'dhp' }, hp)));
      const rider = mounted ? leaderSprite(g, col, right) : face(g, 'full', 0, 0, 'dface');
      if (mounted) rider.classList.remove('march');
      const body = h('div', { class: 'dbody' + (mounted ? ' mounted' : '') }, rider);
      const root = h('div', { class: 'fighter' + (right ? ' right' : '') }, body);
      return { root, body, hp, card, rider };
    };
    const A = fighter(ga, false), D = fighter(gd, true);
    const fx = h('div', { class: 'dfx' });
    const caption = h('div', { class: 'dcap' }, '一騎討');
    el.replaceChildren(h('div', { class: 'dtop' }, A.card, caption, D.card), h('div', { class: 'arena' + (mounted ? ' close' : '') }, A.root, fx, D.root));
    el.classList.remove('hidden');
    SND.march();
    const STEP = 620;
    let t = 900;
    f.bouts.forEach((b) => {
      later(t, () => {
        const atk = b.who === 'a' ? A : D, def = b.who === 'a' ? D : A;
        atk.body.classList.remove('lunge'); void atk.body.offsetWidth; atk.body.classList.add('lunge');
        if (mounted) { TK.Sprite.setPose(atk.rider, 'attack'); later(450, () => { if (!atk.root.classList.contains('down')) TK.Sprite.setPose(atk.rider, 'idle'); }); }
        later(230, () => {
          def.body.classList.remove('hit', 'dodge'); void def.body.offsetWidth;
          const pop = h('div', { class: 'dpop' + (b.dmg ? '' : ' miss') + (b.crit ? ' crit' : ''), style: mounted ? (b.who === 'a' ? 'left:56%' : 'right:56%') : (b.who === 'a' ? 'right:22%' : 'left:22%') },
            b.dmg ? (b.crit ? `會心 -${b.dmg}` : `-${b.dmg}`) : '閃');
          fx.append(pop);
          later(800, () => pop.remove());
          if (b.dmg) {
            def.body.classList.add('hit'); SND.clash(); if (b.crit) later(90, SND.clash);
            // 交鋒時加入斬擊光痕與火花，沿用原本戰鬥結果與傷害數值。
            const impact = h('div', { class: 'dimpact' + (b.crit ? ' crit' : '') + (b.who === 'd' ? ' reverse' : '') });
            fx.append(impact); later(460, () => impact.remove());
            const sp = h('div', { class: 'dspark' + (b.crit ? ' crit' : '') }); fx.append(sp); later(450, () => sp.remove());
            if (b.crit) { el.classList.remove('duel-shake'); void el.offsetWidth; el.classList.add('duel-shake'); later(320, () => el.classList.remove('duel-shake')); }
          }
          else { def.body.classList.add('dodge'); SND.cursor(); }
          A.hp.style.width = b.hpA + '%';
          D.hp.style.width = b.hpD + '%';
        });
      });
      t += STEP;
    });
    later(t + 150, () => {
      const win = f.winner === 'a' ? A : D, lose = f.winner === 'a' ? D : A;
      lose.root.classList.add('down');
      lose.card.classList.add('down');
      if (mounted) TK.Sprite.setPose(lose.rider, 'fall');
      win.root.classList.add('victor');
      caption.textContent = `${S.generals[f.duel[f.winner === 'a' ? 0 : 1]].name} 勝！`;
      SND.win();
    });
    later(t + 1700, () => el.classList.add('hidden'));
    return t + 1800;
  }

  // 主將造型（戰場與單挑共用）：沿用騎兵姿勢圖，加上 leader 樣式與姓氏旗；沒有騎兵圖或沒有主將時回傳 null
  const surname = (n) => TK.surname(n);
  function leaderSprite(g, col, right) {
    if (!g || !TK.Sprite || !TK.Sprite.hasPose) return null;
    // 有主將專屬圖（sprites.json 的 general）就用，否則沿用騎兵
    const kind = TK.Sprite.hasPose('general') ? 'general' : TK.Sprite.hasPose('cav') ? 'cav' : null;
    if (!kind) return null;
    const el = TK.Sprite.make(kind, col, right);
    if (kind === 'general') el.classList.add('own');
    el.classList.add('leader');
    el.append(h('span', { class: 'lflag' + (right ? ' right' : ''), style: `background:${col}` }, surname(g.name)));
    return el;
  }

  // 戰場背景依城市地形選擇
  // 玩家手動指揮的戰鬥：把 battleStart 的 ctx 包成戰鬥畫面要的資料
  // 走動戰場（#76）：畫面在 fieldview.js，這裡提供顏色、單挑演出與結算
  function playField(ctx) {
    closeAll();
    $('toast')?.classList.remove('show');
    if (TK.Music) TK.Music.play('battle');
    return TK.FieldView.open({
      s: S, ctx, mine: 'a', colors: { a: color(ctx.atk.faction), d: ctx.defOwner ? color(ctx.defOwner) : '#8a7a5c' }, names: { a: ctx.aName, d: ctx.dName },
      icon: (k, col, flip) => svgNode(TK.Icons.unit(k, col, { flip, cls: `u u-${k} march` })),
      sound: { drum: () => SND.drum(), clash: () => SND.clash(), volley: () => SND.volley(), tick: () => SND.ok() },
      setKey: (fn) => { battleKey = fn; },
      face: (id) => face(S.generals[id], 'head', 96, 96),
      closeup: {
        mode: () => closeMode()[0], label: () => closeMode()[1], next: nextCloseMode,
        bg: (snow) => { const art = TK.SCENE_FILES || {}; return art['field_' + (snow ? 'snow' : E.terrainOf(ctx.city.id))] || art.field_plain; },
        wall: () => { const art = TK.SCENE_FILES || {}; return { img: art.wall, broken: art.wall_damaged || art.wall }; },
      },
      duel: fieldDuel,
      onEnd: () => {
        const r = E.battleEnd(S, ctx), win = r.result === 'win';
        if (win) SND.win(); else SND.lose();
        say(null, r.summary);
        return { text: win ? '勝利' : r.retreated ? '撤退' : '敗退', good: win, summary: r.summary, lines: r.lines.filter((l) => /被俘|逃往|獲救/.test(l)).slice(0, 4) };
      },
    }).then(() => { battleKey = null; if (TK.Music) TK.Music.play('domestic'); });
  }
  // 走動戰場裡的單挑：能用 3D 就問要不要親自打，否則照平面演出。回傳勝方 'a' 或 'd'
  async function fieldDuel(ctx, qa, qd, box, ask) {
    const ga = S.generals[qa.gid], gd = S.generals[qd.gid];
    const me = ga.faction === S.player ? 'a' : 'd';
    let side = null;
    if (duel3dPlayable() && await ask(`單挑！${ga.name}（武力 ${ga.war}）對 ${gd.name}（武力 ${gd.war}）`, [['親自操作（3D）', true, true], ['讓武將自己打', false]])) {
      const [x, y] = me === 'a' ? [ga, gd] : [gd, ga];
      const r = await openDuel3D(new URLSearchParams({ a: x.name, b: y.name, play: '1', wa: E.duelPower(x), wb: E.duelPower(y) }), (k) => { battleKey = k; }, true);
      if (r.ok && r.result) side = (r.result.winner === 'a') === (me === 'a') ? 'a' : 'd';
    }
    if (!side) {
      const d = E.duel(S, ga, gd), art = (TK.SCENE_FILES || {})[S.month % 2 ? 'duel_dusk' : 'duel_day'];
      const duelEl = h('div', { class: 'duel' + (art ? ' art' : ''), style: art ? `--duel-bg:url("${art}")` : '' });
      const wrap = h('div', { class: 'battle fduel' }, duelEl), timers = [];
      box.append(wrap);
      await new Promise((res) => {
        const end = () => { timers.forEach(clearTimeout); wrap.remove(); res(); };
        wrap.addEventListener('click', end); // 點一下略過演出
        timers.push(setTimeout(end, playDuel(duelEl, { duel: [ga.id, gd.id], bouts: d.bouts, winner: d.winner }, timers) + 300));
      });
      side = d.winner;
    }
    E.stat(S, ga.faction, side === 'a' ? 'duelWin' : 'duelLose');
    E.stat(S, gd.faction, side === 'd' ? 'duelWin' : 'duelLose');
    return side;
  }
  function playLive(ctx) {
    if (battleMode === 'field' && TK.FieldView) return playField(ctx);
    const view = {
      city: ctx.city.id, frames: ctx.frames, lines: ctx.lines, result: null, summary: '',
      atk: { faction: ctx.atk.faction, name: ctx.aName, commander: ctx.aCmd, generals: ctx.atk.generals.map((g) => g.name), troops: ctx.A0, units: ctx.aUnits },
      def: { faction: ctx.defOwner, name: ctx.dName, commander: ctx.dCmd, generals: ctx.defGens.map((g) => g.name), troops: ctx.D0, units: ctx.dUnits },
    };
    return playBattle(view, ctx);
  }
  function playBattle(r, live) {
    return new Promise((resolve) => {
      closeAll();
      $('toast')?.classList.remove('show');
      if (TK.Music) TK.Music.play('battle');
      const aCol = color(r.atk.faction), dCol = color(r.def.faction);
      const side = (info, right) => {
        const g = S.generals[info.commander];
        const num = h('div', { class: 'troops' }, fmt(info.troops));
        const bar = h('div', { style: `width:100%;background:${right ? dCol : aCol}` });
        // 兵種數：開戰時依總兵數換算，戰鬥中隨損失一起減少（三項合計＝總兵數）
        const kinds = UK.filter((k) => (info.units || {})[k] > 0);
        const cnt = {};
        const mix = h('div', { class: 'mixline' }, ...kinds.map((k) => {
          cnt[k] = h('span', {});
          return h('span', { class: 'chip' }, svgNode(TK.Icons.unit(k, right ? dCol : aCol)), cnt[k]);
        }));
        const setMix = (cur) => { const m = E.scaleMix(info.units || { spear: cur }, cur); for (const k of kinds) cnt[k].textContent = fmtW(m[k]); };
        setMix(info.troops);
        const el = h('div', { class: 'side' + (right ? ' right' : '') }, g ? face(g, 'head', 36, 36) : h('div', { class: 'face guard', style: `--c:${dCol}` }, '守'),
          h('div', { style: 'flex:1' }, h('div', { class: 'hi' }, `${info.name}${right ? '（守）' : '（攻）'}`), h('div', { class: 'dim' }, info.generals.length ? info.generals.slice(0, 6).join('・') + (info.generals.length > 6 ? `等 ${info.generals.length} 名` : '') : '守軍'), mix, num, h('div', { class: 'hp' }, bar)));
        return { el, num, bar, setMix };
      };
      const A = side(r.atk, false), D = side(r.def, true);
      const resultEl = h('div', { class: 'stamp hidden' });
      const duelArt = (TK.SCENE_FILES || {})[(r.city || '').length % 2 ? 'duel_dusk' : 'duel_day'] || (TK.SCENE_FILES || {}).duel_day;
      const duelEl = h('div', { class: 'duel hidden' + (duelArt ? ' art' : ''), style: duelArt ? `--duel-bg:url("${duelArt}")` : '' });
      const duelTimers = [];
      const evEl = h('div', { class: 'bevent' });
      // 戰場：雙方士兵（騎兵在前、槍兵居中、弩兵在後），守方背後是城牆
      const big = Math.max(r.atk.troops, r.def.troops, 1);
      const army = (info, right, col) => {
        const n = Math.max(5, Math.round(32 * info.troops / big));
        const cnt = E.scaleMix(info.units || { spear: info.troops }, n);
        const list = [];
        for (const k of ['cav', 'spear', 'xbow']) for (let i = 0; i < cnt[k]; i++) list.push(k);
        const units = list.map((k, i) => {
          // 有 sprite sheet（sprites/sprites.json）就用動畫圖，否則用程式畫的士兵
          const sp = TK.Sprite && TK.Sprite.make(k, col, right);
          if (sp) return sp;
          const u = svgNode(TK.Icons.unit(k, col, { flip: right, cls: `u u-${k} march` }));
          u.style.animationDelay = `${(i % 5) * 0.12}s`;
          return u;
        });
        const wrap = h('div', { class: 'units' + (right ? ' right' : '') }, ...(right ? units.slice().reverse() : units));
        return { wrap, units, n: units.length };
      };
      const UA = army(r.atk, false, aCol), UD = army(r.def, true, dCol);
      // 主將：放大的騎兵＋金色光暈＋姓氏旗，站在軍隊最前方帶頭衝鋒（守軍沒有主將）
      UA.leader = leaderSprite(S.generals[r.atk.commander], aCol, false);
      UD.leader = leaderSprite(S.generals[r.def.commander], dCol, true);
      if (UA.leader) UA.wrap.append(UA.leader);
      if (UD.leader) UD.wrap.append(UD.leader);
      const fx = h('div', { class: 'bfx' });
      // 戰場插圖（scenes/field_*.jpg、wall*.png；沒有時用 CSS 畫的背景）
      const art = TK.SCENE_FILES || {};
      const cityObj = S.cities[r.city];
      const terrain = [11, 12].includes(S.month) ? 'snow' : E.terrainOf(r.city);
      const fieldArt = art['field_' + terrain] || art.field_plain;
      const wallArt = cityObj && cityObj.defense < 300 ? (art.wall_damaged || art.wall) : art.wall;
      const wall = h('div', { class: 'bwall' + (wallArt ? ' art' : '') }, wallArt ? h('img', { src: wallArt, alt: '' }) : null,
        h('span', { class: 'bflag', style: `background:${r.def.faction ? dCol : '#8a7a5c'}` }, r.def.faction ? TK.surname(S.factions[r.def.faction].ruler) : '守'));
      const field = h('div', { class: 'battlefield' + (fieldArt ? ' art' : '') + (wallArt ? ' walled' : ''), style: fieldArt ? `background-image:url("${fieldArt}")` : '' }, h('div', { class: 'bsky' }), wall, UA.wrap, UD.wrap, fx);
      // 快轉鈕：演出中按下直接打完；打完後變成「繼續」，按下回到地圖（手機沒有 Esc，一定要有按鈕）
      const ffBtn = h('button', { class: 'btn-ff', onclick: (e) => { e.stopPropagation(); if (done) close(); else finish(); } }, '快轉 ▶▶');
      const ffHint = h('span', { class: 'dim' }, 'Esc：快轉　');
      // 3D 觀戰開關（可以用 3D 時才出現；記在瀏覽器裡）
      const d3Btn = duel3dOk ? h('button', {
        class: 'btn-3d', title: '單挑時用 3D 場景演出（烽火三國）',
        onclick: (e) => { e.stopPropagation(); store(DUEL3D_KEY, duel3dOn() ? '0' : '1'); d3Btn.textContent = d3Label(); if (awaiting) showOrders(true); },
      }) : null;
      const d3Label = () => `3D 單挑：${duel3dOn() ? '開' : '關'}`;
      if (d3Btn) d3Btn.textContent = d3Label();
      const roundLabel = h('span', { class: 'round-label' }, '整軍');
      const box = h('div', { class: 'win battle' }, h('h3', { class: 'btitle' }, `${r.city || ''}攻防戰`, roundLabel), h('div', { class: 'top' }, A.el, h('div', { class: 'vs' }, '對'), D.el), field, evEl, resultEl, duelEl,
        h('div', { class: 'info bskip' }, ...(d3Btn && !onPhone() ? [d3Btn] : []), ffHint, ffBtn));
      const shade = h('div', { class: 'shade' });
      $('layer').append(shade, box);
      // 點戰場不會快轉（容易誤觸）；快轉只能按「快轉」或 Esc

      const apply = (f) => {
        if (f.round) roundLabel.textContent = '第 ' + f.round + ' 回合';
        const setSide = (U, cur, init, ui) => {
          const alive = init > 0 ? Math.ceil(U.n * cur / init) : 0;
          U.units.forEach((u, i) => {
            const fall = i >= alive;
            if (fall && !u.classList.contains('fallen') && u.dataset.k && TK.Sprite) TK.Sprite.die(u);
            u.classList.toggle('fallen', fall);
          });
          ui.num.textContent = fmt(cur);
          ui.setMix(cur);
          ui.bar.style.width = `${init ? Math.max(0, 100 * cur / init) : 0}%`;
        };
        setSide(UA, f.a, r.atk.troops, A);
        setSide(UD, f.d, r.def.troops, D);
      };
      const hit = (U) => { U.wrap.classList.remove('hit'); void U.wrap.offsetWidth; U.wrap.classList.add('hit'); };
      const volley = (dir) => {
        for (let k = 0; k < 12; k++) {
          const ar = h('i', { class: 'arrow ' + (dir > 0 ? 'r' : 'l'), style: `top:${18 + Math.random() * 62}%;animation-delay:${Math.random() * 0.25}s` });
          fx.append(ar);
          setTimeout(() => ar.remove(), 1000);
        }
      };
      // 計略動畫：火攻火焰蔓延、伏兵從上下殺出、混亂冒問號、識破則煙散並蓋上印。回傳演出毫秒數
      const schemeFx = (f) => {
        let t = null, side = null, fail = false;
        if (f.tac) { t = f.tac.type; side = f.tac.side; fail = !f.tac.hit; }
        else if (f.kind === 'scheme-a') { t = 'confuse'; side = 'a'; }
        else if (f.kind === 'scheme-d') { t = 'confuse'; side = 'd'; fail = /識破|被識破/.test(f.ev || ''); }
        else return 0;
        try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0; } catch (e) { /* 舊瀏覽器 */ }
        // 對象：用計一方的敵軍；失敗時煙落在用計一方自己身上
        const userRight = side === 'd';
        const onRight = fail && f.tac ? userRight : !userRight;
        const userCol = userRight ? dCol : aCol;
        const target = onRight ? UD : UA;
        const lay = h('div', { class: 'sfx' + (onRight ? ' on-r' : ' on-l') });
        const rnd = (a, b) => a + Math.random() * (b - a);
        const put = (cls, x, y, delay, extra) => {
          const el = h('i', { class: cls, style: `left:${x}%;top:${y}%;animation-delay:${delay}s;${extra || ''}` });
          lay.append(el); return el;
        };
        const x0 = onRight ? 52 : 6, x1 = onRight ? 94 : 48;
        let word;
        if (fail && f.tac) {
          // 計略被識破：火種／伏兵化成煙散去
          word = '識破';
          for (let k = 0; k < 10; k++) put('smoke', rnd(x0, x1), rnd(35, 75), rnd(0, 0.4));
        } else if (t === 'fire') {
          word = '火計';
          // 火焰由近而遠蔓延：越往敵陣深處越晚點燃
          for (let k = 0; k < 22; k++) {
            const x = rnd(x0, x1), depth = onRight ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0);
            put('flame', x, rnd(40, 82), depth * 0.5 + rnd(0, 0.15), `--s:${rnd(0.7, 1.4).toFixed(2)}`);
          }
          for (let k = 0; k < 14; k++) put('ember', rnd(x0, x1), rnd(50, 85), rnd(0.2, 0.9));
        } else if (t === 'flood') {
          word = '水計';
          // 大水從遠處湧來漫過敵陣：一道浪頭推進，水面上升，浪花飛濺
          put('wave' + (onRight ? ' from-r' : ' from-l'), onRight ? x0 - 4 : x0, 30, 0);
          put('waterbody' + (onRight ? ' from-r' : ' from-l'), onRight ? x0 - 4 : x0, 30, 0.25);
          for (let k = 0; k < 16; k++) put('splash', rnd(x0, x1), rnd(42, 80), rnd(0.3, 0.9));
          target.wrap.classList.remove('flooded'); void target.wrap.offsetWidth; target.wrap.classList.add('flooded');
        } else if (t === 'ambush') {
          word = '伏兵';
          // 伏兵從戰場上下兩側殺向敵陣
          for (let k = 0; k < 12; k++) {
            const top = k % 2 === 0;
            const el = put('ambusher ' + (top ? 'from-top' : 'from-bottom'), rnd(x0 + 3, x1 - 3), top ? 4 : 66, rnd(0, 0.3));
            el.append(svgNode(TK.Icons.unit(k % 3 ? 'spear' : 'cav', userCol, { flip: userRight })));
          }
          for (let k = 0; k < 3; k++) put('abanner', x0 + (x1 - x0) * (k + 0.5) / 3, k % 2 ? 6 : 70, 0.15 * k, `--c:${userCol}`).textContent = '伏';
        } else {
          word = fail ? '識破' : '混亂';
          // 敵兵頭上冒出問號與暈眩的星星，陣形左右搖晃
          for (let k = 0; k < 14; k++) put('qmark', rnd(x0, x1), rnd(30, 60), rnd(0, 0.5)).textContent = k % 3 ? '?' : '✦';
          target.wrap.classList.remove('confused'); void target.wrap.offsetWidth; target.wrap.classList.add('confused');
        }
        const stamp = h('div', { class: 'sfx-stamp' + (word === '識破' ? ' bad' : word === '水計' ? ' water' : '') + (onRight ? ' r' : ' l') }, word);
        lay.append(stamp);
        fx.append(lay);
        setTimeout(() => { lay.remove(); target.wrap.classList.remove('confused', 'flooded'); }, 1700);
        return 1500;
      };
      const flashEv = (t) => { evEl.textContent = t; evEl.classList.remove('flash'); void evEl.offsetWidth; evEl.classList.add('flash'); };
      let advance = 0;

      let i = 1, done = false, timer = null, awaiting = false, offer = null, skip3d = false;
      // 親自出戰（3D）：玩家這一方的猛將（攻方 a／守方 d）；不能單挑或不能用 3D 時是 null
      const mySide = () => {
        if (!live || live.round !== 0 || !live.canDuel || !duel3dPlayable()) return null;
        return live.ahero.faction === S.player ? 'a' : live.dhero.faction === S.player ? 'd' : null;
      };
      // 自己在 3D 單挑；打出的勝負算進戰局，中途離開或載入失敗就交給電腦決定
      const playDuelLive = (mine) => {
        awaiting = false;
        orderBar.classList.add('hidden');
        SND.ok();
        const me = mine === 'a' ? live.ahero : live.dhero, foe = mine === 'a' ? live.dhero : live.ahero;
        const q = new URLSearchParams({ a: me.name, b: foe.name, play: '1', wa: E.duelPower(me), wb: E.duelPower(foe) });
        const keep = battleKey;
        openDuel3D(q, (k) => { battleKey = k || keep; }, true).then((r) => {
          if (done) return;
          if (r.ok && r.result) live.duelForce = { winner: (r.result.winner === 'a') === (mine === 'a') ? 'a' : 'd' };
          else skip3d = true;
          runPhase('duel');
        });
      };
      // 手動指揮：每一段（最多 4 回合）開始前下指令
      const orderBar = h('div', { class: 'orders hidden' });
      box.insertBefore(orderBar, resultEl);
      const endLive = () => { if (live && !r.result) Object.assign(r, E.battleEnd(S, live)); };
      const runPhase = (order) => {
        awaiting = false;
        orderBar.classList.add('hidden');
        box.scrollTop = 0;
        SND.ok();
        // 單挑只打單挑與第一回合，之後再請玩家下令（不會一路自動打完）
        const rounds = order === 'duel' ? 1 : TK.TUNING.battle.phaseRounds;
        for (let k = 0; k < rounds && !live.result; k++) {
          const o = k === 0 ? order : (order === 'assault' || order === 'hold' ? order : 'normal');
          E.battleRound(S, live, o);
          if (o === 'retreat') break;
        }
        timer = setTimeout(step, 150);
      };
      // redraw：只重畫按鈕（切換 3D 開關時），良機不重新擲骰
      const showOrders = (redraw) => {
        awaiting = true;
        roundLabel.textContent = '第 ' + (live.round + 1) + ' 回合';
        const opts = ['normal', 'assault', 'hold', 'scheme', ...(live.round === 0 && live.canDuel ? ['duel'] : []), 'retreat'];
        // 良機：這一段若出現火攻或伏兵的機會，多一個醒目的按鈕（不用就錯過了）
        if (!redraw) offer = E.battleOffer(S, live);
        const offerBtn = offer ? h('button', {
          class: 'obtn o-chance o-' + offer.type, title: E.ORDERS[offer.type].desc,
          onclick: (e) => { e.stopPropagation(); runPhase(offer.type); },
        }, h('b', {}, `${{ fire: '🔥', flood: '🌊' }[offer.type] || '⚔'} ${offer.label}（${offer.who}）`), h('small', {}, `良機！成功率約 ${Math.round(offer.hit * 100)}%・按 7`)) : null;
        orderBar.replaceChildren(
          h('div', { class: 'otitle' }, '請下令',
            offer ? h('span', { class: 'ochance' }, { fire: `　${offer.who}察覺風向有利，可以火攻！`, flood: `　${offer.who}見江水暴漲、敵軍屯於低地，可以決堤水攻！` }[offer.type] || `　${offer.who}發現一處隱蔽山谷，可以設伏！`) : null),
          ...(offerBtn ? [offerBtn] : []),
          h('div', { class: 'obtns' }, ...opts.map((k) => {
            // 單挑：桌機能用 3D 時直接進 3D 一騎討場自己操作（可以跑來跑去）；另有「交給電腦」照舊演出
            const live3d = k === 'duel' && mySide();
            const label = !live3d ? (k === 'duel' ? `${E.ORDERS[k].label}（${live.ahero.name}）` : E.ORDERS[k].label)
              : `${E.ORDERS[k].label}（${(mySide() === 'a' ? live.ahero : live.dhero).name}）3D`;
            return h('button', {
              class: 'obtn o-' + k + (live3d ? ' o-duel3d' : ''), title: live3d ? '用 3D 親自操作武將單挑，打出的勝負算進戰局' : E.ORDERS[k].desc,
              onclick: (e) => { e.stopPropagation(); if (live3d) playDuelLive(mySide()); else runPhase(k); },
            }, h('b', {}, h('kbd', {}, ['normal', 'assault', 'hold', 'scheme', 'duel', 'retreat'].indexOf(k) + 1), label), h('small', {}, live3d ? '親自操作：跑來跑去自己打，勝負算進戰局' : E.ORDERS[k].desc));
          }),
            ...(mySide() ? [h('button', {
              class: 'obtn o-duel-auto', title: '照一般單挑由電腦決定勝負並演出',
              onclick: (e) => { e.stopPropagation(); runPhase('duel'); },
            }, h('b', {}, h('kbd', {}, 8), '單挑交給電腦'), h('small', {}, '不親自操作，看武將自己打'))] : [])),
          // 手機標題列放不下，3D 開關放在指令下面
          ...(d3Btn && onPhone() && live.round === 0 && live.canDuel ? [h('div', { class: 'o3d' }, d3Btn)] : []),
          h('button', { class: 'oauto', onclick: (e) => { e.stopPropagation(); finish(); } }, '快轉 ▶▶（交給部將自動打完）'));
        orderBar.classList.remove('hidden');
        box.scrollTop = 0;
      };
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        battleKey = null;
        if (TK.Music) TK.Music.play('domestic');
        box.remove(); shade.remove();
        resolve();
      };
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        duelTimers.forEach(clearTimeout);
        duelEl.classList.add('hidden');
        orderBar.classList.add('hidden');
        if (live) { while (!live.result) E.battleRound(S, live, 'normal'); endLive(); }
        apply(r.frames[r.frames.length - 1]);
        roundLabel.textContent = '戰報';
        box.scrollTop = 0;
        const me = S.player, atkWon = r.result === 'win';
        let text, good = true;
        if (r.atk.faction === me) { text = atkWon ? '勝利' : r.retreated ? '撤退' : '敗退'; good = atkWon; }
        else if (r.def.faction === me) { text = atkWon ? '失守' : '守住'; good = !atkWon; }
        else text = atkWon ? '攻陷' : '擊退';
        resultEl.textContent = text;
        // 敗方主將落馬退走
        const loserLeader = atkWon ? UD.leader : UA.leader;
        if (loserLeader) { TK.Sprite.setPose(loserLeader, 'fall'); loserLeader.classList.add('rout'); }
        resultEl.className = 'stamp ' + (good ? 'win' : 'lose');
        flashEv(r.summary);
        if (good) SND.win(); else SND.lose();
        const extra = r.lines.filter((l) => /被俘|逃往|獲救/.test(l)).slice(0, 3).join('　');
        say(null, r.summary + (extra ? `\n${extra}` : ''));
        ffBtn.textContent = '繼續 ▶';
        ffBtn.classList.add('primary');
        ffHint.textContent = '';
        battleKey = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { close(); return true; } return false; };
        setTimeout(() => box.addEventListener('click', close), 200);
      };
      const step = () => {
        if (done) return;
        if (i >= r.frames.length) {
          if (live && !live.result) { showOrders(); return; }
          finish();
          return;
        }
        const prev = r.frames[i - 1], f = r.frames[i];
        apply(f);
        if (f.a < prev.a) hit(UA);
        if (f.d < prev.d) hit(UD);
        // sprite 士兵：造成傷害的一方揮兵器
        if (TK.Sprite) {
          if (f.d < prev.d) UA.units.forEach((u) => TK.Sprite.attack(u, Math.random() * 220));
          if (f.a < prev.a) UD.units.forEach((u) => TK.Sprite.attack(u, Math.random() * 220));
          if (f.d < prev.d && UA.leader) TK.Sprite.attack(UA.leader, 0);
          if (f.a < prev.a && UD.leader) TK.Sprite.attack(UD.leader, 0);
        }
        const fw = field.clientWidth || 1160;
        advance = Math.min(advance + fw * 0.012, fw * 0.13);
        UA.wrap.style.transform = `translateX(${advance}px)`;
        let delay = 520;
        if (f.kind === 'duel') {
          say(null, `單挑！${f.ev}`);
          if (f.manual) {
            // 親自出戰：剛在 3D 打完，不再重播
            flashEv(f.ev);
            delay = 1400;
          } else if (skip3d) {
            // 親自出戰中途離開：交給電腦決定，用平面演出
            skip3d = false;
            delay = playDuel(duelEl, f, duelTimers) + 300;
          } else if (duel3dUsable()) {
            // 3D 觀戰：演完再接著打；載入失敗改回平面單挑
            const keep = battleKey;
            i++;
            playDuel3D(f, (k) => { battleKey = k || keep; }).then((ok) => {
              if (done) return;
              timer = setTimeout(step, ok ? 200 : playDuel(duelEl, f, duelTimers) + 300);
            });
            return;
          } else delay = playDuel(duelEl, f, duelTimers) + 300;
        } else {
          const sfx = schemeFx(f);
          if (f.kind === 'fire' || f.kind === 'ambush' || f.kind === 'flood') {
            SND.volley();
            field.classList.remove('fx-fire', 'fx-ambush', 'fx-flood'); void field.offsetWidth; field.classList.add('fx-' + f.kind);
          } else if (sfx) SND.drum();
          else if (/volley/.test(f.kind || '')) {
            SND.volley();
            volley(f.kind === 'volley-d' ? -1 : 1);
          } else if (i % 2) SND.drum(); else SND.clash();
          if (f.ev) { say(null, f.ev); flashEv(f.ev); delay = Math.max(950, sfx); }
        }
        i++;
        timer = setTimeout(step, delay);
      };
      battleKey = (e) => {
        if (e.key === 'Escape') { finish(); return true; }
        if (awaiting) {
          const keys = { 1: 'normal', 2: 'assault', 3: 'hold', 4: 'scheme', 5: 'duel', 6: 'retreat' };
          if (e.key === '7' && offer) { runPhase(offer.type); return true; }
          if (e.key === '5' && mySide()) { playDuelLive(mySide()); return true; }
          if (e.key === '8' && mySide()) { runPhase('duel'); return true; }
          if (keys[e.key] && (keys[e.key] !== 'duel' || (live.round === 0 && live.canDuel))) { runPhase(keys[e.key]); return true; }
          if (e.key === 'Enter' || e.key === ' ') { runPhase('normal'); return true; }
          return false;
        }
        return e.key === 'Enter' || e.key === ' '; // 演出中按 Enter 不快轉，以免連按誤觸
      };
      apply(r.frames[0]);
      say(null, r.lines[0]);
      timer = setTimeout(step, live ? 300 : 900);
    });
  }

  // ---------- 綁定 ----------
  function bind() {
    // 音訊的建立與喚醒在 js/audio.js；這裡只確保音樂在使用者操作後開始
    const unlock = () => { if (TK.Music) TK.Music.unlock(); };
    for (const ev of ['click', 'touchend', 'keydown']) document.addEventListener(ev, unlock);
    fit();
    addEventListener('resize', fit);
    const map = $('map');
    map.addEventListener('click', (e) => {
      if (!S || stack.length || battleKey) return;
      const id = MV.cityAt(S, map, e.clientX, e.clientY);
      if (id) selectCity(id);
    });
    map.addEventListener('mousemove', (e) => {
      if (!S) return;
      const id = MV.cityAt(S, map, e.clientX, e.clientY);
      if (id !== hovered) { hovered = id; map.style.cursor = id ? 'pointer' : 'default'; renderStatus(); renderMap(); }
    });
    $('msg-win').addEventListener('click', advanceMsg);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && S && !$('game').classList.contains('hidden') && !stack.length && !battleKey) {
        e.preventDefault();
        const list = e.altKey ? Object.values(S.cities) : E.citiesOf(S, S.player);
        if (!list.length) return;
        const idx = list.findIndex((c) => c.id === selected);
        selectCity(list[(idx + (e.shiftKey ? -1 : 1) + list.length) % list.length].id);
      }
    });
    setInterval(() => { blink = !blink; if (S && !$('game').classList.contains('hidden')) renderMap(); }, 450);
    // 首次互動時播放標題音樂（瀏覽器限制自動播放）
    let played = false;
    const firstPlay = () => { if (!played && !S) { played = true; SND.title(); } };
    addEventListener('pointerdown', firstPlay, { once: true });
    addEventListener('keydown', firstPlay, { once: true });
  }

  bind();
  // 供自動測試直接播放戰鬥畫面
  // 測試用：從 from 城派指定武將與兵力手動進攻 to 城
  function testBattle(from, to, names, troops) {
    const c = S.cities[from];
    const atk = { faction: S.player, from, generals: names.map((n) => S.generals[n]), troops, train: c.train, units: E.scaleMix(E.mixOf(c), troops) };
    return playLive(E.battleStart(S, atk, to, { interactive: true }));
  }
  TK.UI = { concernsPlayer: (ev) => concernsPlayer(ev), selectCity: (id) => selectCity(id), playBattle, testBattle, rulerCaptiveFlow, animMarch, ghostState, render: () => render(), state: () => S };
  // 給 js/online.js（多人連線、帳號、排行榜）用的工具與掛鉤
  TK.UI.hooks = hooks;
  TK.UI.kit = {
    h, toast, say, menuWin, pushWin, popWin, closeAll, cardsWin, face, svgNode, sealChar, fmtW, store, SND, banner, showTitle, enterGame,
    refreshTitle: () => { if (!S && !$('title').classList.contains('hidden')) titleMenu(); },
    endMonth: () => endMonth(true),
    checkOver: () => checkOver(),
    proposals: () => proposals(),
    toSolo: (d) => toSolo(d),
    playBattle: (r) => playBattle(r),
    openDuel3D: (params, play) => (duel3dOk ? openDuel3D(params, () => {}, play) : Promise.resolve({ ok: false })),
    duel3dCheck: () => duel3dCheck(),
    render: () => render(),
    setState: (s) => { S = s; if (s && TK.scenarioById) TK.SCENARIO = TK.scenarioById(s.scenario); },
    busy: () => busy, setBusy: (b) => { busy = b; renderCmd(); },
    setRootKey: (fn) => { rootKey = fn; },
    hideTitle: () => $('title').classList.add('hidden'),
  };
  // 字型載入較慢時，online.js 可能已經先畫好標題、玩家也已經打開視窗或開局：這時不能整個重來（#69）
  const start = () => { if (S) return; if (stack.length) titleMenu(); else showTitle(); };
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('24px Kai'), document.fonts.load('16px Body')]).then(start, start);
  else start();
})(globalThis.TK = globalThis.TK || {});
