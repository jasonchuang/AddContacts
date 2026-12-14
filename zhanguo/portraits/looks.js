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
  "嬴稷": {"color":"#343443","hat":"crown","beard":"long","hair":"grey","age":"old","eyes":"fierce"},
  "趙丹": {"color":"#95622a","hat":"crown","beard":"none","age":"young","eyes":"calm"},
  "魏圉": {"color":"#693f60","hat":"crown","beard":"full","jaw":"square","skin":"tan","eyes":"sly"},
  "韓然": {"color":"#37665b","hat":"scholar","beard":"mustache","hair":"grey","eyes":"calm"},
  "熊完": {"color":"#982f25","hat":"crown","beard":"goatee","eyes":"sly","hair":"brown"},
  "姬喜": {"color":"#693a2a","hat":"crown","beard":"short","skin":"tan","eyes":"fierce","jaw":"square"},
  "田建": {"color":"#315c77","hat":"scholar","beard":"long","eyes":"calm","skin":"fair"},
  "白起": {"color":"#3d444c","hat":"helmet","beard":"short","eyes":"fierce","jaw":"square"},
  "廉頗": {"color":"#764936","hat":"helmet","beard":"full","age":"old","hair":"grey","eyes":"fierce"},
  "李牧": {"color":"#44575f","hat":"helmet","beard":"long","eyes":"calm"},
  "嬴政": {"color":"#2f354a","hat":"crown","robe":true,"beard":"long","eyes":"fierce","jaw":"square","fringe":"swept","hair":"black","skin":"fair","age":"young","weapon":"none"},
  "趙遷": {"color":"#8f5f2b","hat":"crown","robe":true,"beard":"none","eyes":"sly","age":"young","fringe":"part","skin":"fair","weapon":"none"},
  "魏增": {"color":"#684268","hat":"scholar","robe":true,"beard":"goatee","eyes":"fierce","hair":"brown","fringe":"spiky","weapon":"scroll"},
  "韓安": {"color":"#376354","hat":"scholar","robe":true,"beard":"full","eyes":"calm","age":"old","hair":"grey","fat":true,"weapon":"scroll"},
  "熊悍": {"color":"#983627","hat":"crown","robe":true,"beard":"mustache","eyes":"calm","hair":"brown","fringe":"swept","weapon":"none"},
  "熊負芻": {"color":"#8d342e","hat":"crown","beard":"full","eyes":"sly","hair":"brown","fringe":"part","fat":true},
  "趙嘉": {"color":"#4a565f","hat":"helmet","beard":"none","eyes":"calm","age":"young","skin":"fair"},
});
