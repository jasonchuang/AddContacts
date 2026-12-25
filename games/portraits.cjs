// 七款遊戲的頭像規則：只用真人照片或卡通插畫，不用程式畫人像（使用者決定，#52）。
// 有專屬圖的人用專屬圖；沒有的用卡通通用插畫（portraits/_通用君主、_通用文官、_通用武將）。
// 原始碼的取圖函式遇到外國人或原住民會退回程式畫的 Q 版，這裡一律改用通用插畫。
// 台灣橫跨古今：1874 年以後的外國軍人與文官、以及歐洲人，用近代服裝的通用插畫。
function portraits(TK) {
  const files = TK.PORTRAIT_FILES || {}, art = TK.Portrait.art, modern = new Map();
  const pick = (key, mode) => (mode === 'head' && files[key + '_head']) || files[key] || null;
  if (files['_通用近代武將']) {
    for (const sc of TK.SCENARIOS) for (const g of sc.generals) {
      const kind = TK.Portrait.genericKind(g), west = ['red', 'brown'].includes(TK.Portrait.traits(g).hair);
      if (west) modern.set(g.name, kind === '文官' ? '文官' : '君主');
      else if (sc.year >= 1874 && (kind === '文官' || ['japan', 'france'].includes(g.faction))) modern.set(g.name, kind);
    }
  }
  TK.Portrait.art = function (g, mode) {
    if (!files[g.name] && modern.has(g.name)) return pick('_通用近代' + modern.get(g.name), mode);
    return art.apply(this, arguments) || pick('_通用' + TK.Portrait.genericKind(g), mode);
  };
}

module.exports = portraits;
module.exports.source = () => '(' + portraits + ')(globalThis.TK);\n';
