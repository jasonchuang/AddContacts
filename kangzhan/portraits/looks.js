(function portraits(TK) {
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
})(globalThis.TK);
