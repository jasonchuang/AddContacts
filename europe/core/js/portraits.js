/* 頭像：只用真人照片或卡通插畫，不用程式畫人像（#52）。
 * portraits/<姓名>.jpg 與 <姓名>_head.jpg 是專屬圖；沒有的用該款 theme.generic 指定的通用插畫（君主、文官、武將各一），theme.genericOf 可以逐人指定。 */
(function (TK) {
  'use strict';
  const civil = (n) => TK.PEOPLE.civil.includes(n);
  const rulerLike = (g) => g.ruler && !civil(g.name);
  function traits(g) { return { title: TK.PEOPLE.title[g.name] || '', hair: '', age: '' }; }
  const classLabel = (g) => TK.PEOPLE.title[g.name] || '將領';
  const genericKind = (g) => (rulerLike(g) ? '君主' : civil(g.name) ? '文官' : '武將');
  // 名字牌：通用圖明顯不合身分的人（原住民、女性、黑人等）在專屬圖到位前只顯示名字，不用不相干的臉
  function nameTile(g) {
    const n = g.name.length <= 2 ? g.name : g.name.slice(0, 1), col = (TK.COLORS || {})[g.faction || g.formerFaction] || '#6a5a48', size = n.length > 1 ? 92 : 130;
    const text = [...n].map((c, i) => `<text x="120" y="${n.length > 1 ? 118 + i * 102 : 170}" font-size="${size}" text-anchor="middle" fill="#fff6e0" font-family="Kai,'LXGW WenKai TC','Noto Serif TC',serif">${c}</text>`).join('');
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 250"><rect width="240" height="250" fill="${col}"/><rect x="10" y="10" width="220" height="230" fill="none" stroke="#fff6e0" stroke-opacity=".5" stroke-width="3"/>${text}</svg>`)}`;
  }
  function art(g, mode) {
    const F = TK.PORTRAIT_FILES || {}, pick = (k) => (mode === 'head' && F[k + '_head']) || F[k] || null;
    const tile = TK.THEME.nameTile && TK.THEME.nameTile(g.name);
    const own = TK.THEME.genericOf && TK.THEME.genericOf(g.name); // 逐人指定的通用圖（例：美國統一的原住民領袖、二戰的日本將領）
    return pick(g.name) || (own && pick(own)) || (tile && nameTile(g)) || pick((TK.THEME.generic || '_通用近代') + genericKind(g)) || pick('_通用近代' + genericKind(g)); // 本款通用圖還沒到位時先用近代的
  }
  TK.Portrait = { art, genericKind, traits, classLabel };
})(globalThis.TK = globalThis.TK || {});
