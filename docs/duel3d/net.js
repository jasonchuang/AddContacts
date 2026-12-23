'use strict';
// ---------- 連線後端（多人連線、帳號、雲端存檔、排行榜） ----------
// 兩種後端，介面相同（路徑式的樹狀資料，像 Firebase Realtime Database）：
//   firebase：TK.NET_CONFIG（js/netconfig.js）有設定時使用；需要網路，從 gstatic 載入 Firebase SDK。
//   local   ：本機測試模式。資料放在 localStorage，同一個瀏覽器的分頁之間共用（storage 事件通知），
//             用名字區分玩家：開兩個分頁、用不同名字登入，就能自己測試多人房間。
// 介面：ready、signIn、signOut、user、get、set、update、remove、push、on（回傳取消函式）、presence、isOnline、roomCode
(function (TK) {
  const NT = () => (TK.TUNING && TK.TUNING.net) || { beatMs: 2000, offlineMs: 7000 };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const parts = (path) => String(path).split('/').filter(Boolean);
  const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

  // ---- 本機測試後端 ----
  // 每個葉節點各存一個 localStorage 鍵（tknet:路徑），不同路徑的寫入不會互相蓋掉（分頁各自寫入也安全）
  function localBackend(storage, win) {
    const P = 'tknet:';
    const listeners = new Set();
    const allKeys = () => { const ks = []; for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith(P)) ks.push(k.slice(P.length)); } return ks; };
    const norm = (path) => parts(path).join('/');
    // 讀取：完全相符的鍵 → 上層的鍵（取其中一段）→ 組合底下的鍵
    const readPath = (path) => {
      const n = norm(path), ks = allKeys();
      if (ks.includes(n)) return JSON.parse(storage.getItem(P + n));
      const anc = ks.filter((k) => n.startsWith(k + '/')).sort((x, y) => y.length - x.length)[0];
      if (anc) return clone(parts(n.slice(anc.length + 1)).reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), JSON.parse(storage.getItem(P + anc))));
      let out;
      for (const k of ks) {
        if (n !== '' && !k.startsWith(n + '/')) continue;
        const rel = n === '' ? parts(k) : parts(k.slice(n.length + 1));
        out = out || {};
        let o = out;
        for (const r of rel.slice(0, -1)) { if (!o[r] || typeof o[r] !== 'object') o[r] = {}; o = o[r]; }
        o[rel[rel.length - 1]] = JSON.parse(storage.getItem(P + k));
      }
      return out === undefined ? null : out;
    };
    // 寫入：整個值存成一個鍵（一次寫完，別的分頁不會讀到寫一半的資料）。
    // 要寫的路徑在某個鍵的裡面時，先把那個鍵拆成下一層的鍵（先寫子鍵、再刪上層，讀的人不會看到空檔）
    const writePath = (path, val) => {
      const n = norm(path);
      for (;;) {
        const anc = allKeys().filter((k) => n.startsWith(k + '/')).sort((x, y) => x.length - y.length)[0];
        if (!anc) break;
        const v = JSON.parse(storage.getItem(P + anc));
        if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) storage.setItem(P + anc + '/' + k, JSON.stringify(x));
        storage.removeItem(P + anc);
      }
      // 先寫新值再刪底下的舊鍵（讀取時完全相符的鍵優先），別的分頁不會在中間讀到「不見了」
      if (val !== null && val !== undefined) storage.setItem(P + n, JSON.stringify(val));
      else storage.removeItem(P + n);
      for (const k of allKeys()) if (k.startsWith(n + '/')) storage.removeItem(P + k);
    };
    const notify = () => {
      for (const l of listeners) {
        const v = readPath(l.path);
        const sig = JSON.stringify(v);
        if (sig !== l.sig) { l.sig = sig; try { l.cb(v); } catch (e) { console.error(e); } }
      }
    };
    if (win && win.addEventListener) win.addEventListener('storage', (e) => { if (!e.key || e.key.startsWith(P)) notify(); });
    let seq = 0;
    return {
      kind: 'local',
      get: (path) => Promise.resolve(readPath(path)),
      set: (path, val) => { writePath(path, val); notify(); return Promise.resolve(); },
      update: (path, obj) => { for (const [k, v] of Object.entries(obj)) writePath(norm(path) + '/' + k, v); notify(); return Promise.resolve(); },
      remove: (path) => { writePath(path, null); notify(); return Promise.resolve(); },
      push: (path, val) => {
        const key = Date.now().toString(36) + (seq++).toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);
        writePath(norm(path) + '/' + key, val);
        notify();
        return Promise.resolve(key);
      },
      on: (path, cb) => {
        const l = { path, cb, sig: undefined };
        listeners.add(l);
        // 第一次一定要回報（即使是空的），之後有變化才回報
        const v = readPath(path);
        l.sig = JSON.stringify(v);
        setTimeout(() => { if (listeners.has(l)) cb(v); }, 0);
        return () => listeners.delete(l);
      },
      // 在線：每隔一段時間寫入時間戳記；超過 offlineMs 沒更新就算離線
      presence: (path) => {
        const beat = () => { writePath(path, Date.now()); notify(); };
        beat();
        const t = setInterval(beat, NT().beatMs);
        const bye = () => { clearInterval(t); writePath(path, false); notify(); };
        if (win && win.addEventListener) win.addEventListener('pagehide', bye);
        return bye;
      },
      isOnline: (v) => typeof v === 'number' && Date.now() - v < NT().offlineMs,
      _reset: () => { for (const k of allKeys()) storage.removeItem(P + k); },
    };
  }

  // ---- Firebase 後端 ----
  function loadScript(src) {
    return new Promise((ok, fail) => {
      const el = document.createElement('script');
      el.src = src; el.onload = ok; el.onerror = () => fail(new Error('無法載入 ' + src));
      document.head.append(el);
    });
  }
  async function firebaseBackend(cfg) {
    if (!globalThis.firebase) {
      await loadScript(SDK + 'firebase-app-compat.js');
      await Promise.all([loadScript(SDK + 'firebase-auth-compat.js'), loadScript(SDK + 'firebase-database-compat.js')]);
    }
    const fb = globalThis.firebase;
    if (!fb.apps.length) fb.initializeApp(cfg);
    const db = fb.database(), auth = fb.auth();
    const ref = (p) => db.ref(parts(p).join('/'));
    return {
      kind: 'firebase', fb, auth,
      get: (p) => ref(p).get().then((s) => s.val()),
      // 寫入前先去掉 undefined（Firebase 遇到 undefined 會直接報錯）
      set: (p, v) => ref(p).set(clone(v)),
      update: (p, o) => ref(p).update(clone(o)),
      remove: (p) => ref(p).remove(),
      push: (p, v) => { const r = ref(p).push(); return r.set(clone(v)).then(() => r.key); },
      on: (p, cb) => { const r = ref(p); const fn = (s) => cb(s.val()); r.on('value', fn); return () => r.off('value', fn); },
      presence: (p) => {
        const r = ref(p);
        const conn = db.ref('.info/connected');
        const fn = (s) => { if (s.val()) r.onDisconnect().set(false).then(() => r.set(true)); };
        conn.on('value', fn);
        return () => { conn.off('value', fn); r.set(false); };
      },
      isOnline: (v) => v === true,
    };
  }

  // 有 Firebase 設定就連線；自動測試（window.__netLocal）或網址加 ?net=local 時改用本機測試模式（不碰正式資料庫）
  function useFirebase() {
    const cfg = TK.NET_CONFIG;
    if (!cfg || !cfg.apiKey || globalThis.__netLocal) return false;
    try { if (/[?&]net=local\b/.test(globalThis.location.search)) return false; } catch (e) { /* 沒有網址（node） */ }
    return true;
  }
  // ---- 對外介面 ----
  let backend = null, pending = null, me = null;
  // 記住登入：線上模式記在瀏覽器（關掉再開不用重新登入）；本機測試模式只記在這個分頁（每個分頁是不同玩家）
  function remember() {
    try {
      const v = JSON.stringify(Object.assign({}, me, { fresh: undefined }));
      sessionStorage.setItem('tknet.me', v);
      if (backend && backend.kind === 'firebase') localStorage.setItem('tknet.me', v);
    } catch (e) { /* 無法儲存就每次重新登入 */ }
  }
  const Net = {
    // 後端：有 Firebase 設定就用 Firebase，否則本機測試模式
    ready() {
      if (backend) return Promise.resolve(backend);
      if (pending) return pending;
      const cfg = useFirebase() ? TK.NET_CONFIG : null;
      pending = (cfg ? firebaseBackend(cfg) : Promise.resolve(localBackend(globalThis.localStorage, globalThis)))
        .then((b) => { backend = b; return b; })
        .catch((e) => { pending = null; throw e; });
      return pending;
    },
    mode: () => (useFirebase() ? 'firebase' : 'local'),
    modeLabel: () => (Net.mode() === 'firebase' ? '線上' : '本機測試模式'),
    user: () => me,
    // 登入：kind＝google（只有 Firebase）或 guest（訪客）；name＝顯示名稱（本機測試模式用名字區分玩家）
    async signIn(kind, name) {
      const b = await Net.ready();
      if (b.kind === 'firebase') {
        const cred = kind === 'google'
          ? await b.auth.signInWithPopup(new b.fb.auth.GoogleAuthProvider())
          : await b.auth.signInAnonymously();
        const u = cred.user;
        // 用過的暱稱優先；第一次登入（fresh）由畫面請使用者取暱稱，預設不用 Google 的真實姓名
        const nick = await b.get(`users/${u.uid}/name`);
        me = { uid: u.uid, name: name || nick || '玩家' + u.uid.slice(0, 4), kind: kind === 'google' ? 'google' : 'guest', fresh: !nick };
      } else {
        const nm = (name || '').trim() || '訪客' + Math.floor(1000 + Math.random() * 9000);
        me = { uid: 'L' + hash(nm), name: nm, kind: 'local' };
      }
      await b.update('users/' + me.uid, { name: me.name, seen: Date.now() });
      remember();
      return me;
    },
    // 改暱稱
    async rename(name) {
      const b = await Net.ready();
      await b.update('users/' + me.uid, { name });
      me = Object.assign({}, me, { name, fresh: false });
      remember();
      return me;
    },
    // 重新整理後恢復登入（Firebase 會記住登入；本機測試模式記在這個分頁）
    async resume() {
      if (me) return me;
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem('tknet.me') || (useFirebase() && localStorage.getItem('tknet.me')) || 'null'); } catch (e) { saved = null; }
      if (!saved) return null;
      const b = await Net.ready();
      if (b.kind === 'firebase') {
        const u = await new Promise((ok) => { const off = b.auth.onAuthStateChanged((x) => { off(); ok(x); }); });
        if (!u || u.uid !== saved.uid) return null;
      }
      me = Object.assign({}, saved, { fresh: false });
      return me;
    },
    async signOut() {
      const b = await Net.ready();
      if (b.kind === 'firebase') await b.auth.signOut();
      me = null;
      try { sessionStorage.removeItem('tknet.me'); localStorage.removeItem('tknet.me'); } catch (e) { /* 忽略 */ }
    },
    get: (p) => Net.ready().then((b) => b.get(p)),
    set: (p, v) => Net.ready().then((b) => b.set(p, v)),
    update: (p, o) => Net.ready().then((b) => b.update(p, o)),
    remove: (p) => Net.ready().then((b) => b.remove(p)),
    push: (p, v) => Net.ready().then((b) => b.push(p, v)),
    // 監聽：同步回傳取消函式（後端還沒準備好時，準備好才開始監聽）
    on(p, cb) {
      let off = null, dead = false;
      Net.ready().then((b) => { if (!dead) off = b.on(p, cb); });
      return () => { dead = true; if (off) off(); };
    },
    presence(p) {
      let off = null, dead = false;
      Net.ready().then((b) => { if (!dead) off = b.presence(p); });
      return () => { dead = true; if (off) off(); };
    },
    isOnline: (v) => (backend ? backend.isOnline(v) : false),
    // 6 碼房號（不用 0、1、I、O 以免看錯）
    roomCode(rnd) {
      const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let c = '';
      for (let i = 0; i < 6; i++) c += A[Math.floor((rnd || Math.random)() * A.length)];
      return c;
    },
    _local: localBackend, // 測試用
    _use(b) { backend = b; pending = null; me = null; }, // 測試用：換後端
  };
  // 名字 → 穩定的代號（本機測試模式的 uid）
  function hash(s) {
    let x = 2166136261;
    for (const ch of s) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; }
    return x.toString(36);
  }
  TK.Net = Net;
})(globalThis.TK = globalThis.TK || {});
