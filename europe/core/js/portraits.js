/* 頭像：只用真人照片或卡通插畫，不用程式畫人像（#52）。
 * portraits/<姓名>.jpg 與 <姓名>_head.jpg 是專屬圖；沒有的用通用插畫（_通用近代君主、_通用近代文官、_通用近代武將）。 */
(function (TK) {
  'use strict';
  const civil = (n) => TK.PEOPLE.civil.includes(n);
  const rulerLike = (g) => g.ruler && !civil(g.name);
  function traits(g) { return { title: TK.PEOPLE.title[g.name] || '', hair: '', age: '' }; }
  const classLabel = (g) => TK.PEOPLE.title[g.name] || '將領';
  const genericKind = (g) => (rulerLike(g) ? '君主' : civil(g.name) ? '文官' : '武將');
  function art(g, mode) {
    const F = TK.PORTRAIT_FILES || {}, pick = (k) => (mode === 'head' && F[k + '_head']) || F[k] || null;
    return pick(g.name) || pick((TK.THEME.generic || '_通用近代') + genericKind(g)) || pick('_通用近代' + genericKind(g)); // 本款通用圖還沒到位時先用近代的
  }
  TK.Portrait = { art, genericKind, traits, classLabel };
})(globalThis.TK = globalThis.TK || {});
