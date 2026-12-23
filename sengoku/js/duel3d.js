// 3D 一騎討（#46）：把 duel3d/（三國共用的 3D 場）嵌進戰鬥畫面。
// 原始檔在發行分支的 games/duel3d.js，各遊戲分支的 js/duel3d.js 是它的複本，要改請改原始檔再複製。
(function (TK) {
  'use strict';
  const WAIT = 25000; // 等 3D 場景載入的上限（毫秒），超過就改回平面單挑
  // h：建立元素；store：讀寫瀏覽器設定；game：遊戲代號（資料夾名稱）
  TK.Duel3D = (h, store, game) => {
    const KEY = game + '.duel3d';
    // 正式版 docs/<遊戲>/ → ../duel3d/；預覽版 docs/<遊戲>/preview/ → ../../duel3d/preview/
    const base = () => {
      if (location.protocol === 'file:') return null; // 單檔版沒有 3D
      return /\/preview\/(index\.html)?$/.test(location.pathname) ? '../../duel3d/preview/' : '../duel3d/';
    };
    let ok = null; // null：還沒檢查
    const check = () => {
      if (ok !== null) return Promise.resolve(ok);
      let gl = !!window.__duel3dForce; // 測試用：強制當作支援
      if (!gl) try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { gl = false; }
      if (!base() || !gl || typeof fetch !== 'function') return Promise.resolve(ok = false);
      return fetch(base() + 'duel.js', { method: 'HEAD' }).then((r) => (ok = r.ok)).catch(() => (ok = false));
    };
    const on = () => store(KEY) !== '0';
    // 手機：直式版面，或只有手指可用的裝置
    const phone = () => document.body.classList.contains('mobile') || matchMedia('(hover: none) and (pointer: coarse)').matches;
    // 開啟 3D 場（全畫面）。回傳 Promise：{ok, result, quit}；ok＝false 表示載入失敗
    function open(params, setKey, play) {
      params.set('theme', game);
      if (phone()) params.set('touch', '1');
      return new Promise((resolve) => {
        const frame = h('iframe', { class: 'duel3d-frame', src: base() + '?' + params, allow: 'autoplay; fullscreen', title: play ? '3D 親自出戰' : '3D 觀戰' });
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
        const wrap = h('div', { class: 'duel3d' + (play && phone() ? ' phone' : '') }, wait, frame, skip);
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
        const timer = setTimeout(() => { if (!ready) end({ ok: false }); }, WAIT);
        // 觀戰：Esc、Enter、空白鍵跳過；親自出戰：按鍵都交給 3D 場
        setKey((e) => {
          if (!play && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { end({ ok: true, quit: true }); return true; }
          if (play) frame.focus();
          return true;
        });
        document.body.append(wrap);
      });
    }
    check();
    return {
      check, phone, open,
      playable: () => !!ok && on(),              // 親自出戰（電腦、手機）
      watchable: () => !!ok && on() && !phone(), // 觀戰：只在桌機用 3D
      // 觀戰：把遊戲算好的每回合結果交給 3D 演出
      watch(f, info, setKey) {
        const script = f.bouts.map((b) => (b.who === 'a' ? 'a' : 'd') + b.dmg + (b.crit ? '!' : '')).join('.');
        return open(new URLSearchParams({ ...info, watch: script, w: f.winner === 'a' ? 'a' : 'd' }), setKey, false).then((r) => r.ok);
      },
      // 「3D 單挑：開／關」按鈕；切換後呼叫 changed()
      toggle(changed) {
        if (!ok) return null;
        const label = () => `3D 單挑：${on() ? '開' : '關'}`;
        const b = h('button', { class: 'btn-3d', title: '單挑時用 3D 場景（烽火三國）', onclick: (e) => { e.stopPropagation(); store(KEY, on() ? '0' : '1'); b.textContent = label(); changed(); } }, label());
        return b;
      },
    };
  };
})(globalThis.TK = globalThis.TK || {});
