/* 事件場景背景：scenes/<場景>.jpg（公有領域照片或系列插圖，來源見各款 CREDITS.md）。
 * 事件用 scene 指定場景；THEME.scenes 可把場景對應到現有圖檔；都沒有時用單色的天空漸層。 */
(function (TK) {
  'use strict';
  const files = () => TK.SCENE_FILES || {};
  const forEvent = (ev) => ev.scene || 'plain';
  function fileFor(ev) {
    const F = files(), k = forEvent(ev), alias = (TK.THEME.scenes || {})[k];
    return F[ev.id] || F[String(ev.id).replace(/_\d+$/, '')] || F[k] || F[alias] || null;
  }
  const SKY = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6470"/><stop offset=".62" stop-color="#b9aa8e"/><stop offset=".63" stop-color="#5a4f40"/><stop offset="1" stop-color="#2e281f"/></linearGradient></defs><rect width="1280" height="800" fill="url(#g)"/></svg>');
  // ev.flag：以那個國家目前的旗幟為背景（例：新州加入聯邦）
  const flagBg = (fid) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TK.Flags.svg(fid).replace('viewBox="0 0 30 20"', 'viewBox="0 0 30 20" preserveAspectRatio="xMinYMin slice"').replace(/ (class|aria-hidden)="[^"]*"/g, ''));
  const urlFor = (ev) => (ev.flag ? flagBg(ev.flag) : fileFor(ev) || SKY);
  TK.Scenes = { urlFor, fileFor, forEvent };
})(globalThis.TK = globalThis.TK || {});
