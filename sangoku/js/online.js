'use strict';
// ---------- 帳號、雲端存檔、排行榜、多人連線（#37～#40） ----------
// 資料（js/net.js 的路徑）：
//   users/{uid}            名字、雲端存檔 save:{at,label,data}
//   boards/{劇本}/{uid}_{勢力}  排行榜：統一花的月數
//   rooms/{房號}/info       種類 kind（game 三國／duel 單挑）、劇本、房主 host、狀態 status（lobby／play／over）
//               /players/{uid}  名字、勢力 faction（或單挑武將 hero）
//               /online/{uid}   在線
//               /ready/{uid}    已按「結束這個月」的月份
//               /state          房主廣播的局面 {rev, data}
//               /news           換月時各玩家要看的戰鬥 {key, battles:{勢力:[戰報]}}
//               /cmds、/replies 非房主的指令與房主的回覆
// 多人三國由房主的瀏覽器負責計算（房主權威）：非房主的指令送給房主執行，房主把新局面傳給大家。
(function (TK) {
  const Net = TK.Net, E = TK.Engine;
  const NT = () => TK.TUNING.net;
  const ROOM_KEY = 'tknet.lastRoom';
  let K = null, me = null, room = null;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 無法儲存就算了 */ } };
  const monthKey = (s) => s.year * 12 + s.month;
  const state = () => TK.UI.state();
  const yy = (m) => `${Math.floor(m / 12)} 年 ${m % 12} 個月`;
  const jsonSafe = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; } };

  function init() {
    K = TK.UI.kit;
    const hk = TK.UI.hooks;
    const resumed = Net.resume().then((u) => { if (u) { me = u; if (!state() && !room) K.refreshTitle(); } }).catch(() => {});
    hk.titleItems = titleItems;
    hk.slotItems = slotItems;
    hk.over = onOver;
    hk.leave = () => { if (room) leaveRoom(false); }; // 回標題、讀檔：離開房間（房號留著，可再回來）
    // 多人連線：非房主的指令送給房主；房主自己執行後廣播
    hk.exec = (fid, cmd) => {
      if (!room || !room.playing) return null;
      if (room.isHost) { setTimeout(() => publish(), 60); return null; }
      return guestExec(cmd);
    };
    hk.endMonth = () => (room && room.playing && room.info.kind === 'game' ? mpEndMonth() : false);
    hk.afterTurn = (all) => { if (room && room.playing && room.isHost) hostAfterTurn(all); };
    // 標題畫面可能在這個檔案載入前就畫好了（字型已快取時）：重畫一次才有多人連線等選項
    const title = document.getElementById('title');
    if (!state() && title && !title.classList.contains('hidden')) K.refreshTitle();
    // 網址帶 ?room=房號：登入後直接加入
    const q = new URLSearchParams(location.search).get('room');
    // 等恢復登入的結果出來再決定要不要請人登入
    if (q) Promise.all([resumed, new Promise((ok) => setTimeout(ok, 600))]).then(() => needLogin(() => joinRoom(q.toUpperCase())));
  }

  // ---------- 標題畫面 ----------
  function titleItems(items) {
    const i = Math.max(0, items.findIndex((x) => x.label === '更多遊戲'));
    items.splice(i, 0,
      { label: '多人連線', hint: Net.mode() === 'local' ? '本機測試模式' : '和朋友一起玩', cls: 't-online', act: () => needLogin(mpMenu) },
      { label: '排行榜', hint: '各劇本最快統一', cls: 't-online', act: boardMenu },
      { label: me ? me.name : '登入', hint: me ? '帳號・雲端存檔' : (Net.mode() === 'local' ? '本機測試模式' : 'Google 帳號'), cls: 't-online', act: accountMenu });
  }

  // ---------- 帳號 ----------
  function needLogin(then) { if (me) then(); else loginMenu(then); }
  function loginMenu(then) {
    const local = Net.mode() === 'local';
    // 先載入連線套件：按下登入時才能馬上開視窗（等太久瀏覽器會當成彈出廣告擋掉）
    if (!local) Net.ready().catch(() => {});
    // 線上：只用 Google 帳號登入（存檔與紀錄跟著帳號走）；本機測試模式：輸入名字區分玩家
    const items = local
      ? [{
        label: '輸入名字登入', hint: '本機測試：不同名字＝不同玩家',
        act: () => ask('登入', '你的名字（顯示在房間與排行榜）', lsGet('tknet.name') || '').then((nm) => { if (nm) doLogin('guest', nm, then); }),
      }]
      : [{ label: 'Google 帳號登入', hint: '存檔與紀錄跟著帳號走', act: () => doLogin('google', null, then) }];
    const note = local
      ? '目前是「本機測試模式」：資料只存在這個瀏覽器。開兩個分頁、用不同名字登入，就能自己測試多人房間。'
      : '用 Google 帳號登入後，可以雲端存檔、上排行榜、開多人房間。第一次登入時請取一個暱稱，房間與排行榜只顯示暱稱，不顯示 Google 帳號的名字。';
    K.menuWin('登入', items, null, { center: true, width: 540, shade: true, info: K.h('div', { class: 'dim mp-note' }, note) });
  }
  async function doLogin(kind, name, then) {
    try {
      me = await Net.signIn(kind, name);
      lsSet('tknet.name', me.name);
      K.closeAll();
      if (me.fresh) await rename('歡迎！取一個暱稱', '房間與排行榜上會公開顯示，不要用真實姓名');
      K.toast(`歡迎，${me.name}`);
      if (!state()) K.showTitle();
      if (then) then();
    } catch (e) {
      console.error(e);
      K.SND.error();
      const why = loginError(e);
      K.toast('登入失敗：' + why);
      K.say(null, '登入失敗：' + why + '（' + (e.code || e.message) + '）');
    }
  }
  // Firebase 的錯誤代碼 → 中文說明（告訴設定的人要去哪裡改）
  function loginError(e) {
    const c = String(e.code || e.message || '');
    if (/unauthorized-domain/.test(c)) return '這個網址還沒授權。請到 Firebase 主控台 → Authentication → 設定 → 已授權網域，加入 ' + location.hostname;
    if (/operation-not-allowed|admin-restricted-operation/.test(c)) return '這種登入方式還沒啟用。請到 Firebase 主控台 → Authentication → 登入方式，啟用「Google」';
    if (/configuration-not-found/.test(c)) return 'Authentication 還沒開始使用。請到 Firebase 主控台 → Authentication 按「開始使用」，再啟用「Google」';
    if (/popup-blocked/.test(c)) return '瀏覽器擋住了登入視窗，請允許這個網站的彈出式視窗後再試一次';
    if (/popup-closed|cancelled-popup/.test(c)) return '登入視窗被關掉了';
    if (/network-request-failed|無法載入/.test(c)) return '連不上 Firebase，請檢查網路';
    if (/PERMISSION_DENIED|permission/i.test(c)) return '資料庫拒絕寫入。請到 Firebase 主控台 → Realtime Database → 規則，貼上 sangoku/firebase/database.rules.json 的內容並按「發布」';
    return e.message || c;
  }
  // 改暱稱：取消就沿用原本的
  async function rename(title, label) {
    const nm = await ask(title, label, me.name);
    if (!nm || nm === me.name) return;
    try { me = await Net.rename(nm); } catch (e) { K.SND.error(); K.toast('改暱稱失敗：' + e.message); }
  }
  function accountMenu() {
    if (!me) { loginMenu(null); return; }
    K.menuWin(`帳號：${me.name}`, [
      { label: '改暱稱', hint: '房間與排行榜上顯示的名字', act: async () => { await rename('改暱稱', '新的暱稱（之後的紀錄與房間使用）'); K.closeAll(); K.showTitle(); } },
      { label: '登出', act: async () => { await Net.signOut(); me = null; K.closeAll(); K.showTitle(); } },
    ], null, { center: true, width: 460, shade: true, info: K.h('div', { class: 'dim mp-note' }, `${Net.modeLabel()}・${me.kind === 'google' ? 'Google 帳號' : '本機測試'}`) });
  }
  // 輸入框（名字、房號）
  function ask(title, label, value) {
    return new Promise((ok) => {
      const input = K.h('input', { class: 'mp-input', maxlength: '16' });
      input.value = value || '';
      let done = false;
      const finish = (v) => { if (done) return; done = true; K.popWin(); ok(v); };
      const el = K.h('div', { class: 'win pop mp-ask' }, K.h('h3', {}, title), K.h('div', { class: 'dim' }, label), input,
        K.h('div', { class: 'su-foot' },
          K.h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); finish(null); } }, '取消'),
          K.h('button', { class: 'act primary', onclick: (e) => { e.stopPropagation(); finish(input.value.trim()); } }, '確定')));
      K.pushWin({ el, onKey: (e) => {
        if (e.key === 'Escape') { finish(null); return true; }
        if (e.key === 'Enter') { finish(input.value.trim()); return true; }
        return false;
      } }, { center: true, width: 420, shade: true });
      setTimeout(() => input.focus(), 30);
    });
  }

  // ---------- 排行榜 ----------
  function boardMenu() {
    const list = TK.SCENARIOS || [TK.SCENARIO];
    K.menuWin('排行榜：選擇劇本', list.map((sc) => ({ label: `${sc.year} ${sc.title}`, act: () => showBoard(sc) })), null, { center: true, width: 560, shade: true });
  }
  async function showBoard(sc) {
    let rows = [];
    try { rows = Object.entries((await Net.get('boards/' + sc.id)) || {}).map(([k, r]) => Object.assign({ mine: !!me && k.startsWith(me.uid + '_') }, r)); } catch (e) { K.toast('讀取失敗：' + e.message); return; }
    rows.sort((a, b) => a.months - b.months || a.at - b.at);
    rows = rows.slice(0, NT().boardSize);
    const diffLabel = (k) => (E.DIFFICULTY[k] || E.DIFFICULTY.normal).label;
    const body = rows.length
      ? K.h('table', { class: 'mp-board' },
        K.h('tr', {}, ...['名次', '玩家', '勢力', '統一花費', '評價', '難易度'].map((t) => K.h('th', {}, t))),
        ...rows.map((r, i) => K.h('tr', { class: r.mine ? 'me' : '' },
          K.h('td', {}, String(i + 1)), K.h('td', {}, r.name), K.h('td', {}, r.fname), K.h('td', {}, yy(r.months)), K.h('td', {}, r.grade), K.h('td', {}, diffLabel(r.difficulty)))))
      : K.h('div', { class: 'dim mp-note' }, '還沒有人統一這個劇本。登入後統一天下，就會登上排行榜！');
    K.menuWin(`排行榜：${sc.year} ${sc.title}`, [{ label: '返回', act: () => K.popWin() }], null, { center: true, width: 680, shade: true, info: body });
  }
  async function onOver(win, r) {
    const S = state();
    if (!S || S.mp || !win || r.partial) return;
    if (!me) { K.toast('登入後再統一天下，紀錄就會登上排行榜'); return; }
    const key = `boards/${S.scenario || '190'}/${me.uid}_${S.player}`;
    try {
      const old = await Net.get(key);
      if (old && old.months <= r.months) return;
      await Net.set(key, { name: me.name, faction: S.player, fname: E.factionName(S, S.player), months: r.months, grade: r.grade, difficulty: S.difficulty || 'normal', at: Date.now() });
      K.toast('已登上排行榜！');
    } catch (e) { console.error(e); }
  }

  // ---------- 雲端存檔 ----------
  function slotItems(items, saving) {
    const S = state();
    items.push({
      label: '雲端存檔', hint: me ? `${me.name}・${Net.modeLabel()}` : '請先登入',
      off: !!(saving && S && S.mp), why: '多人連線的進度由房間保存',
      act: () => needLogin(() => (saving ? cloudSave() : cloudLoad())),
    });
  }
  async function cloudSave() {
    const S = state();
    K.closeAll();
    try {
      await Net.set(`users/${me.uid}/save`, { at: Date.now(), label: `${E.dateStr(S)} ${E.factionName(S, S.player)}`, data: JSON.stringify(S) });
      K.say(null, '已存到雲端。換電腦登入同一個帳號就能接著玩。');
    } catch (e) { K.SND.error(); K.say(null, '雲端存檔失敗：' + e.message); }
  }
  async function cloudLoad() {
    K.closeAll();
    try {
      const v = await Net.get(`users/${me.uid}/save`);
      if (!v) { K.toast('雲端還沒有存檔。'); return; }
      const d = JSON.parse(v.data);
      if (!d || d.version !== 1) throw new Error('存檔格式不對');
      if (room) leaveRoom(false);
      K.setState(K.toSolo(d));
      K.enterGame();
      K.say(null, `從雲端讀取了 ${E.dateStr(d)} 的記錄。`);
    } catch (e) { K.SND.error(); K.toast('雲端讀檔失敗：' + e.message); }
  }

  // ---------- 多人連線：房間 ----------
  function mpMenu() {
    const last = lsGet(ROOM_KEY);
    const items = [
      { label: '建立房間', hint: '一起玩三國，各選一個勢力', act: () => {
        const list = TK.SCENARIOS || [TK.SCENARIO];
        K.menuWin('建立房間：選擇劇本', list.map((sc) => ({ label: `${sc.year} ${sc.title}`, hint: sc.tag || '', act: () => createRoom('game', sc.id) })), null, { center: true, width: 560, shade: true });
      } },
      { label: '建立單挑房間', hint: '兩人 3D 一騎討（電腦、手機都可以）', act: () => createRoom('duel', null) },
      { label: '輸入房號加入', act: async () => { const c = await ask('加入房間', '輸入 6 碼房號', ''); if (c) joinRoom(c.toUpperCase().replace(/\s/g, '')); } },
    ];
    if (last) items.push({ label: `回到房間 ${last}`, hint: '斷線或重新整理後回來', act: () => joinRoom(last) });
    const note = Net.mode() === 'local'
      ? '本機測試模式：房間只在這個瀏覽器的分頁之間共用。設定 Firebase 後就能和其他電腦連線。'
      : '建立房間後把房號（或連結）傳給朋友。';
    K.menuWin(`多人連線（${Net.modeLabel()}）`, items, null, { center: true, width: 560, shade: true, info: K.h('div', { class: 'dim mp-note' }, note) });
  }
  async function createRoom(kind, scenario) {
    try {
      let code = Net.roomCode();
      for (let i = 0; i < 5 && (await Net.get(`rooms/${code}/info`)); i++) code = Net.roomCode();
      await Net.set('rooms/' + code, {
        info: { kind, scenario: scenario || null, mode: 'historical', host: me.uid, status: 'lobby', created: Date.now() },
        players: { [me.uid]: { name: me.name, joined: Date.now() } },
      });
      enterRoom(code);
    } catch (e) { K.SND.error(); K.toast('建立房間失敗：' + e.message); }
  }
  async function joinRoom(code) {
    try {
      const info = await Net.get(`rooms/${code}/info`);
      if (!info) { K.SND.error(); K.toast('找不到房間 ' + code); lsSet(ROOM_KEY, null); return; }
      const players = (await Net.get(`rooms/${code}/players`)) || {};
      if (!players[me.uid]) {
        if (info.status !== 'lobby') { K.SND.error(); K.toast('這個房間的遊戲已經開始了'); return; }
        if (Object.keys(players).length >= (info.kind === 'duel' ? 2 : NT().maxPlayers)) { K.SND.error(); K.toast('房間已滿'); return; }
        await Net.update(`rooms/${code}/players/${me.uid}`, { name: me.name, joined: Date.now() });
      }
      enterRoom(code);
    } catch (e) { K.SND.error(); K.toast('加入房間失敗：' + e.message); }
  }
  function enterRoom(code) {
    leaveRoom(false);
    lsSet(ROOM_KEY, code);
    room = { code, info: null, players: {}, online: {}, ready: {}, offs: [], rev: 0, playing: false };
    const base = 'rooms/' + code;
    room.offs.push(Net.presence(`${base}/online/${me.uid}`));
    room.offs.push(Net.on(`${base}/info`, (v) => { if (!room || !v) return; room.info = v; onRoomChange(); }));
    room.offs.push(Net.on(`${base}/players`, (v) => { if (!room) return; room.players = v || {}; onRoomChange(); }));
    room.offs.push(Net.on(`${base}/online`, (v) => { if (!room) return; room.online = v || {}; onRoomChange(); }));
    room.offs.push(Net.on(`${base}/ready`, (v) => { if (!room) return; room.ready = v || {}; onRoomChange(); }));
    // 本機測試模式的在線靠心跳：定時重畫，離線的人才會顯示出來
    const t = setInterval(() => onRoomChange(), NT().beatMs);
    room.offs.push(() => clearInterval(t));
    K.closeAll();
  }
  function leaveRoom(removeMe) {
    if (!room) return;
    const r = room;
    room = null;
    r.offs.forEach((f) => { try { f(); } catch (e) { /* 忽略 */ } });
    if (removeMe && r.info && r.info.status === 'lobby') {
      Net.remove(`rooms/${r.code}/players/${me.uid}`);
      if (r.info.host === me.uid) Net.remove('rooms/' + r.code); // 房主離開就解散
    }
    if (removeMe) lsSet(ROOM_KEY, null);
    renderBar(null);
  }
  const isOn = (uid) => uid === me.uid || Net.isOnline(room.online[uid]);
  function onRoomChange() {
    if (!room || !room.info) return;
    room.isHost = room.info.host === me.uid;
    // 房主解散或我被移出
    if (room.info.status === 'lobby' && room.players && Object.keys(room.players).length && !room.players[me.uid]) { leaveRoom(true); K.toast('你已離開房間'); return; }
    if (room.info.status === 'lobby') { room.playing = false; renderLobby(); return; }
    if (!room.players[me.uid]) return; // 玩家名單還沒讀到：先不開始，不然不知道自己是哪個勢力
    if (room.info.kind === 'duel') { duelChange(); return; }
    if (!room.playing) startPlaying();
    renderBar();
    if (room.isHost) checkMonth();
  }

  // ---------- 等候室 ----------
  function renderLobby() {
    const info = room.info;
    const players = Object.entries(room.players || {}).sort((a, b) => a[1].joined - b[1].joined);
    const mine = room.players[me.uid] || {};
    const sc = info.kind === 'game' && TK.scenarioById ? TK.scenarioById(info.scenario) : null;
    const taken = new Set(players.filter(([uid]) => uid !== me.uid).map(([, p]) => p.faction || p.hero));
    const pickPath = `rooms/${room.code}/players/${me.uid}/${info.kind === 'duel' ? 'hero' : 'faction'}`;
    const choices = info.kind === 'duel'
      ? duelHeroes().map((g) => ({ id: g.name, label: g.name, sub: `武力 ${g.war}`, color: '#8a5a2a' }))
      : sc.factions.map((f) => ({ id: f.id, label: f.name, sub: `君主 ${f.ruler}`, color: f.color }));
    const ready = players.length >= (info.kind === 'duel' ? 2 : 1) && players.every(([, p]) => p.faction || p.hero);
    const link = location.origin + location.pathname + '?room=' + room.code;
    const body = K.h('div', { class: 'mp-lobby' },
      K.h('div', { class: 'mp-code' }, K.h('small', {}, '房號'), K.h('b', {}, room.code),
        K.h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); copy(link); } }, '複製邀請連結')),
      K.h('div', { class: 'dim' }, info.kind === 'duel' ? '3D 單挑：兩人各選一位武將' : `劇本：${sc.year} ${sc.title}・${Net.modeLabel()}`),
      K.h('ul', { class: 'mp-players' }, ...players.map(([uid, p]) => {
        const pick = p.faction ? (sc.factions.find((f) => f.id === p.faction) || {}).name : p.hero;
        return K.h('li', { class: isOn(uid) ? '' : 'off' },
          K.h('span', { class: 'mp-dot' + (isOn(uid) ? ' on' : '') }), uid === info.host ? '👑 ' : '', p.name, uid === me.uid ? '（你）' : '',
          K.h('span', { class: 'mp-pick' }, pick || '選擇中…'));
      })),
      K.h('div', { class: 'mp-choices' }, ...choices.map((c) => K.h('button', {
        class: 'mp-choice' + ((mine.faction || mine.hero) === c.id ? ' on' : ''), style: `--c:${c.color}`, disabled: taken.has(c.id) ? '' : null,
        onclick: (e) => { e.stopPropagation(); K.SND.ok(); Net.set(pickPath, c.id); },
      }, K.h('b', {}, c.label), K.h('small', {}, taken.has(c.id) ? '已被選走' : c.sub)))),
      K.h('div', { class: 'su-foot' },
        K.h('button', { class: 'act', onclick: (e) => { e.stopPropagation(); leaveRoom(true); K.closeAll(); K.showTitle(); } }, room.isHost ? '解散房間' : '離開房間'),
        room.isHost
          ? K.h('button', { class: 'act primary mp-start', disabled: ready ? null : '', onclick: (e) => { e.stopPropagation(); hostStart(); } }, ready ? '開始' : '等待大家選好')
          : K.h('span', { class: 'dim' }, '等待房主開始…')));
    // 等候室視窗：沿用同一個視窗，只換內容
    if (room.lobbyEl && room.lobbyEl.isConnected) room.lobbyEl.replaceChildren(K.h('h3', {}, '多人連線・等候室'), body);
    else {
      K.closeAll();
      room.lobbyEl = K.h('div', { class: 'win pop mp-win' }, K.h('h3', {}, '多人連線・等候室'), body);
      K.pushWin({ el: room.lobbyEl, onKey: (e) => e.key === 'Escape' }, { center: true, width: 760, shade: true, noCancel: true });
    }
  }
  function copy(text) {
    const done = () => K.toast('已複製邀請連結');
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => K.toast(text));
    else K.toast(text);
  }
  // 單挑可選的武將：第一個劇本裡武力最高的 24 位
  function duelHeroes() {
    const sc = (TK.SCENARIOS || [TK.SCENARIO])[0];
    return sc.generals.slice().sort((a, b) => b.war - a.war).slice(0, 24);
  }
  async function hostStart() {
    if (room.info.kind === 'duel') { await Net.update(`rooms/${room.code}/info`, { status: 'play', round: Date.now() }); return; }
    const sc = TK.scenarioById(room.info.scenario);
    TK.SCENARIO = sc;
    const players = Object.values(room.players).sort((a, b) => a.joined - b.joined);
    const myF = room.players[me.uid].faction;
    const S = E.newGame(myF, undefined, room.info.mode || 'historical', 'normal');
    const humans = players.map((p) => p.faction);
    S.mp = { code: room.code, humans, names: Object.fromEntries(players.map((p) => [p.faction, p.name])) };
    S.humans = humans.slice();
    for (const p of players) E.addLog(S, `${p.name}成為了${S.factions[p.faction].name}的君主。目標：統一天下！`, 'major', [p.faction]);
    K.setState(S);
    await publish(true);
    await Net.update(`rooms/${room.code}/info`, { status: 'play' });
  }

  // ---------- 多人三國 ----------
  function startPlaying() {
    room.playing = true;
    room.fid = (room.players[me.uid] || {}).faction;
    const base = 'rooms/' + room.code;
    if (room.isHost) {
      // 房主：開始或重新整理後回來（從房間的局面接續）
      const go = (S) => {
        S.player = room.fid;
        K.setState(S);
        K.closeAll();
        K.enterGame();
        welcome(S);
        room.offs.push(Net.on(`${base}/cmds`, (cmds) => { for (const [k, c] of Object.entries(cmds || {})) hostCmd(k, c); }));
        const t = setInterval(() => publish(), 1500);
        room.offs.push(() => clearInterval(t));
        renderBar();
      };
      const S = state();
      if (S && S.mp && S.mp.code === room.code) go(S);
      else Net.get(`${base}/state`).then((st) => { if (st && st.data) { room.rev = st.rev; go(JSON.parse(st.data)); } });
    } else {
      room.entered = false;
      room.offs.push(Net.on(`${base}/state`, (st) => applyState(st)));
      const t = setInterval(() => { if (room && room.queued && !K.busy()) { const q = room.queued; room.queued = null; applyState(q); } }, 400);
      room.offs.push(() => clearInterval(t));
    }
  }
  // 房主：把局面廣播給大家（內容沒變就不送）
  async function publish(force) {
    const S = state();
    if (!room || !room.isHost || !room.playing && !force || !S || !S.mp) return;
    const data = JSON.stringify(S);
    if (!force && data === room.sent) return;
    room.sent = data;
    room.rev = Math.max((room.rev || 0) + 1, Date.now()); // 一定比上一次大，非房主才不會漏掉
    try { await Net.set(`rooms/${room.code}/state`, { rev: room.rev, data, by: me.uid }); }
    catch (e) { console.error(e); if (room) room.sent = null; } // 沒送成功：下次定時再送
  }
  // 房主：執行非房主送來的指令
  function hostCmd(key, c) {
    room.done = room.done || new Set();
    if (room.done.has(key)) return;
    room.done.add(key);
    Net.remove(`rooms/${room.code}/cmds/${key}`);
    const S = state();
    const p = room.players[c.uid];
    let r;
    if (!S || !p || p.faction !== c.fid || !S.factions[c.fid] || !S.factions[c.fid].alive) r = { ok: false, msg: '無法執行：不是你的勢力' };
    else if (S.over) r = { ok: false, msg: '遊戲已經結束了。' };
    else {
      const cmd = Object.assign({}, unpack(c.cmd), { interactive: false });
      try { r = E.exec(S, c.fid, cmd); } catch (e) { console.error(e); r = { ok: false, msg: '指令出錯：' + e.message }; }
      if (r.ok && !r.battle && !r.live) E.addLog(S, r.msg, 'info', [c.fid]);
    }
    Net.set(`rooms/${room.code}/replies/${c.uid}/${c.id}`, { ok: !!r.ok, msg: r.msg || '', battle: r.battle ? JSON.stringify(jsonSafe(r.battle)) : null });
    if (!K.busy()) K.render();
    publish(true);
  }
  // 指令、戰報整包轉成文字傳送（Firebase 會丟掉空陣列、空物件，也不接受 undefined）
  const unpack = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  // 非房主：把指令送給房主，結果稍後回來
  function guestExec(cmd) {
    const id = Math.random().toString(36).slice(2, 10);
    const clean = jsonSafe(cmd) || {};
    delete clean.interactive;
    const base = `rooms/${room.code}`;
    Net.push(`${base}/cmds`, { uid: me.uid, fid: room.fid, id, cmd: JSON.stringify(clean) });
    let off = null;
    const t = setTimeout(() => { if (off) off(); K.toast('房主沒有回應，指令可能沒有執行。'); }, NT().replyWaitMs);
    off = Net.on(`${base}/replies/${me.uid}/${id}`, (r) => {
      if (!r) return;
      off(); clearTimeout(t);
      Net.remove(`${base}/replies/${me.uid}/${id}`);
      if (!r.ok) { K.SND.error(); K.toast(r.msg); K.say(null, r.msg); return; }
      if (r.battle) { room.battles = (room.battles || []).concat([unpack(r.battle)]); playQueued(); } else K.say(null, r.msg);
    });
    return { ok: true, pending: true, msg: '指令已送給房主……' };
  }
  // 非房主：收到房主廣播的局面
  async function applyState(st) {
    if (!room || room.isHost || !st || !st.data) return;
    if (st.rev <= room.rev) return;
    if (K.busy()) { room.queued = st; return; }
    room.rev = st.rev;
    const S = JSON.parse(st.data);
    const prev = state();
    S.player = room.fid;
    S.stats = (S.mp.stats || {})[room.fid] || { startYear: S.stats && S.stats.startYear, startMonth: S.stats && S.stats.startMonth }; // 自己的戰績
    if (S.over) S.over.result = S.over.faction === room.fid ? 'win' : 'lose';
    K.setState(S);
    if (!room.entered) { room.entered = true; K.closeAll(); K.enterGame(); renderBar(); welcome(S); return; }
    K.render();
    renderBar();
    // 換月：演出與自己有關的戰鬥
    if (prev && monthKey(prev) !== monthKey(S)) {
      const news = await Net.get(`rooms/${room.code}/news`);
      K.setBusy(true);
      try {
        await K.banner();
        const mine = (news && news.key === monthKey(S) && news.battles && news.battles[room.fid]) || [];
        for (const r of mine.slice(0, 3)) await K.playBattle(unpack(r));
        if (mine.length > 3) K.say(null, `另有 ${mine.length - 3} 場戰事，詳見記錄。`);
        if (room && !S.over) await K.proposals(); // 使者來訪：由本人決定
      } catch (e) { console.error(e); }
      K.setBusy(false);
      if (!room) return;
      K.render();
    }
    if (S.over) K.checkOver();
    playQueued();
  }
  // 進入多人局：說明怎麼換月；有還沒答覆的使者就接著問
  function welcome(S) {
    const f = S.factions[room.fid];
    K.say(f && S.generals[f.ruler], '多人對戰開始！各自下完指令後按「結束本月」，所有人都按了才會進入下個月。');
    if (TK.Diplomacy.proposalsFor(S, room.fid).length) K.proposals();
  }
  async function playQueued() {
    if (!room || !room.battles || !room.battles.length || K.busy()) return;
    const list = room.battles;
    room.battles = [];
    K.setBusy(true);
    try { for (const r of list) await K.playBattle(r); } catch (e) { console.error(e); }
    K.setBusy(false);
    K.render();
  }
  // 結束這個月：等所有在線玩家都按了才換月
  function mpEndMonth() {
    const S = state();
    Net.set(`rooms/${room.code}/ready/${me.uid}`, monthKey(S));
    room.ready[me.uid] = monthKey(S);
    const w = waiting();
    K.toast(w.length ? `等待其他玩家結束這個月：${w.join('、')}` : '所有人都結束了，換月中……');
    renderBar();
    if (room.isHost) checkMonth();
    return true;
  }
  const aliveF = (S, fid) => S.factions[fid] && S.factions[fid].alive;
  function waiting() {
    const S = state();
    if (!S) return [];
    return Object.entries(room.players).filter(([uid, p]) => aliveF(S, p.faction) && isOn(uid) && room.ready[uid] !== monthKey(S)).map(([, p]) => p.name);
  }
  // 房主：所有在線、還活著的玩家都結束了就換月；離線的玩家這個月由電腦代管
  function checkMonth() {
    const S = state();
    if (!S || S.over || !room.playing || room.turning || K.busy()) return;
    if (room.ready[me.uid] !== monthKey(S) && aliveF(S, room.fid)) return;
    if (waiting().length) return;
    room.turning = true;
    S.humans = Object.entries(room.players).filter(([uid, p]) => isOn(uid) && aliveF(S, p.faction)).map(([, p]) => p.faction);
    if (!S.humans.includes(S.player)) S.humans.push(S.player);
    Promise.resolve(K.endMonth()).catch((e) => console.error(e)).then(() => { room && (room.turning = false); renderBar(); });
  }
  // 房主：換月結算後，把新局面與各玩家的戰報傳出去
  function hostAfterTurn(all) {
    const S = state();
    const humans = S.mp.humans;
    const battles = {};
    for (const r of all) {
      for (const f of new Set([r.atk.faction, r.def.faction])) {
        if (f && f !== S.player && humans.includes(f)) (battles[f] = battles[f] || []).push(JSON.stringify(jsonSafe(r)));
      }
    }
    Net.set(`rooms/${room.code}/news`, { key: monthKey(S), battles }).then(() => publish(true));
    if (S.over) Net.update(`rooms/${room.code}/info`, { status: 'over' });
  }
  // 上方的房間狀態列：房號、每位玩家（✓ 已結束本月、離線）
  function renderBar(force) {
    let bar = document.querySelector('.mp-bar');
    if (force === null || !room || !room.playing || room.info.kind !== 'game') { if (bar) bar.remove(); return; }
    const S = state();
    if (!S) return;
    if (!bar) { bar = K.h('div', { class: 'mp-bar' }); document.body.append(bar); }
    const items = Object.entries(room.players).sort((a, b) => a[1].joined - b[1].joined).map(([uid, p]) => {
      const f = S.factions[p.faction] || {};
      const st = !aliveF(S, p.faction) ? '覆滅' : !isOn(uid) ? '離線（電腦代管）' : room.ready[uid] === monthKey(S) ? '✓' : '…';
      return K.h('span', { class: 'mp-who', style: `--c:${f.color || '#888'}` }, uid === room.info.host ? '👑' + p.name : p.name, K.h('small', {}, st));
    });
    const hostOff = !isOn(room.info.host);
    bar.replaceChildren(...[K.h('b', {}, '房間 ' + room.code), ...items, hostOff ? K.h('span', { class: 'mp-warn' }, '房主離線，等待重新連線') : null].filter(Boolean));
  }

  // ---------- 3D 單挑線上對戰 ----------
  function duelChange() {
    if (room.info.status !== 'play' || room.duelRound === room.info.round) return;
    room.duelRound = room.info.round;
    const players = Object.entries(room.players).sort((a, b) => a[1].joined - b[1].joined);
    const mine = players.findIndex(([uid]) => uid === me.uid);
    if (mine < 0 || players.length < 2) return;
    const opp = players[1 - mine][1], my = players[mine][1];
    const war = (n) => (duelHeroes().find((g) => g.name === n) || { war: 85 }).war;
    const q = new URLSearchParams({ a: my.hero, b: opp.hero, wa: war(my.hero), wb: war(opp.hero), online: room.code, side: mine === 0 ? 'a' : 'b', round: room.info.round, uid: me.uid, ride: '1' });
    if (Net.mode() === 'local') q.set('net', 'local'); // 3D 場用同一種連線模式
    K.closeAll();
    K.duel3dCheck().then((ok) => {
      if (!ok) { K.toast('這台裝置不能使用 3D 單挑（瀏覽器不支援 WebGL 2）'); return; }
      return K.openDuel3D(q, true);
    }).then((r) => {
      if (!room) return;
      if (r && r.result) K.toast(r.result.winner === 'a' ? '你贏了！' : '你輸了……');
      // 打完回到等候室，可以再來一場
      if (room.isHost) Net.update(`rooms/${room.code}/info`, { status: 'lobby' });
      renderLobby();
    });
  }

  if (TK.UI && TK.UI.kit) init();
  TK.Online = { me: () => me, room: () => room, leave: () => leaveRoom(true) };
})(globalThis.TK = globalThis.TK || {});
