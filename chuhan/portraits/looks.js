/* 系列肖像：沒有插畫的人物，以內建肖像繪製器加上各自的長相特徵（來源 games/art/looks.json）。 */
(function drawProfiles(TK, profiles) {
    const files = TK.PORTRAIT_FILES = TK.PORTRAIT_FILES || {};
    if (!TK.Anime || !TK.Portrait) return;
    for (const [name, { color, ...traits }] of Object.entries(profiles)) {
      if (files[name]) continue; // 日後加入同名插畫時，以插畫優先
      const person = { name };
      const style = { ...TK.Portrait.traits(person), ...traits };
      // 讓內建肖像的冷灰底色接近遊戲的暖紙色
      const svg = TK.Anime.svg(person, color, 'full', style)
        .replace('#eef2f8', '#fff2d9').replace('#b9c6d8', '#c4ac8c');
      // 原本的小框會切到下巴，改從同一張半身像取較大的正方形
      const head = svg.replace('width="200" height="250" viewBox="0 0 200 250"',
        'width="148" height="148" viewBox="26 24 148 148"');
      const uri = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      files[name] = uri(svg);
      files[name + '_head'] = files[name + '_head'] || uri(head);
    }
  })(globalThis.TK = globalThis.TK || {}, {
  "秦始皇": {"color":"#383744","jaw":"square","eyes":"fierce","beard":"long","hat":"crown"},
  "陳勝": {"color":"#99472e","band":"#a03321","hat":"headband","beard":"short","skin":"tan"},
  "劉邦": {"color":"#814232","hat":"crown","beard":"long","eyes":"calm","hair":"brown"},
  "項梁": {"color":"#5a4244","hat":"helmet","beard":"long","age":"old","hair":"grey"},
  "武臣": {"color":"#83632c","hat":"helmet","jaw":"square","beard":"full","eyes":"fierce"},
  "田儋": {"color":"#246764","hat":"scholar","beard":"mustache","eyes":"sly"},
  "韓廣": {"color":"#57405d","hat":"headband","band":"#36535b","beard":"none","eyes":"calm"},
  "魏咎": {"color":"#684037","hat":"crown","jaw":"square","beard":"goatee","age":"old","hair":"grey"},
  "項羽": {"color":"#683236","hat":"helmet","beard":"none","eyes":"fierce","jaw":"square"},
  "韓信": {"color":"#315c6a","hat":"helmet","beard":"none","eyes":"calm","age":"young"},
  "胡亥": {"color":"#493647","hat":"crown","robe":true,"fringe":"part","beard":"none","eyes":"sly","age":"young","skin":"fair"},
  "趙歇": {"color":"#7b5929","hat":"crown","robe":true,"fringe":"swept","beard":"mustache","eyes":"calm","fat":true,"weapon":"scroll"},
  "田榮": {"color":"#2b655e","hat":"headband","band":"#237066","beard":"short","eyes":"fierce","jaw":"square","fringe":"swept"},
  "章邯": {"color":"#475268","hat":"helmet","beard":"long","eyes":"calm","age":"old","hair":"grey","skin":"normal","jaw":"square"},
  "司馬欣": {"color":"#645374","hat":"scholar","robe":true,"beard":"goatee","eyes":"sly","skin":"fair","fringe":"part","weapon":"scroll"},
  "董翳": {"color":"#8a522c","hat":"helmet","beard":"full","eyes":"calm","hair":"brown","fat":true,"skin":"tan"},
  "魏豹": {"color":"#75354b","hat":"crown","beard":"full","eyes":"fierce","skin":"tan","jaw":"square","fringe":"part","hair":"brown"},
  "申陽": {"color":"#3e646b","hat":"scholar","robe":true,"beard":"long","eyes":"calm","age":"old","hair":"white","weapon":"scroll"},
  "鄭昌": {"color":"#584632","hat":"helmet","beard":"mustache","eyes":"sly","skin":"normal","jaw":"square"},
  "臧荼": {"color":"#4a394e","hat":"headband","band":"#49314b","beard":"goatee","eyes":"calm","hair":"grey","age":"old","fringe":"part"},
  "英布": {"color":"#7c442e","hat":"headband","band":"#b08037","beard":"full","eyes":"fierce","skin":"dark","fat":true,"fringe":"spiky"},
  "共敖": {"color":"#456440","hat":"scholar","robe":true,"beard":"none","eyes":"fierce","skin":"tan","jaw":"round","fringe":"swept","weapon":"none"},
  "夏說": {"color":"#805434","hat":"helmet","beard":"short","eyes":"sly","age":"old","hair":"grey"},
  "田廣": {"color":"#246863","hat":"crown","robe":true,"beard":"none","eyes":"calm","skin":"fair","age":"young","fringe":"spiky","weapon":"none"},
});
