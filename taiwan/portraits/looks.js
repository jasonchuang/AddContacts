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
  "鄭成功": {"color":"#31594c","hat":"helmet","beard":"mustache","eyes":"fierce"},
  "揆一": {"color":"#623e2f","hat":"brim","beard":"goatee","hair":"red","eyes":"sly"},
  "李率泰": {"color":"#5a4360","hat":"scholar","beard":"long","eyes":"calm","hair":"grey","age":"old"},
  "何斌": {"color":"#42576b","hat":"scholar","robe":true,"beard":"short","eyes":"calm","weapon":"scroll"},
  "周全斌": {"color":"#3d6457","hat":"helmet","beard":"short","eyes":"fierce","jaw":"square"},
  "施琅": {"color":"#613731","hat":"helmet","beard":"full","eyes":"calm","skin":"tan"},
  "莫那魯道": {"color":"#713b2e","hat":"headband","band":"#a12a20","beard":"none","skin":"tan","eyes":"fierce","robe":true,"weapon":"none"},
  "鄭克塽": {"color":"#336252","hat":"crown","robe":true,"beard":"none","age":"young","eyes":"calm","skin":"fair","fringe":"part","weapon":"none"},
  "姚啟聖": {"color":"#51455c","hat":"none","robe":true,"beard":"long","eyes":"sly","hair":"grey","age":"old","fringe":"swept","weapon":"scroll"},
  "林爽文": {"color":"#783829","hat":"headband","band":"#a22f27","robe":true,"beard":"none","eyes":"fierce","fringe":"spiky","weapon":"none"},
  "莊大田": {"color":"#345b54","hat":"headband","band":"#315854","robe":true,"beard":"full","eyes":"calm","jaw":"square","skin":"tan","fringe":"part","weapon":"none"},
  "常青": {"color":"#4c4758","hat":"none","robe":true,"beard":"short","eyes":"fierce","age":"old","hair":"grey","fringe":"swept","weapon":"scroll"},
  "阿祿古": {"color":"#514035","hat":"headband","band":"#1f1f1f","robe":true,"beard":"none","eyes":"calm","jaw":"square","fringe":"swept","weapon":"none"},
  "西鄉從道": {"color":"#344a5a","hat":"none","robe":true,"beard":"mustache","eyes":"fierce","fat":true,"fringe":"part","weapon":"none"},
  "沈葆楨": {"color":"#3a5061","hat":"none","robe":true,"beard":"long","eyes":"calm","age":"old","hair":"grey","fringe":"swept","weapon":"none"},
  "唐景崧": {"color":"#3d5752","hat":"none","robe":true,"beard":"goatee","eyes":"calm","fringe":"part","weapon":"none"},
  "樺山資紀": {"color":"#30394d","hat":"none","robe":true,"beard":"full","eyes":"fierce","age":"old","hair":"grey","jaw":"square","fringe":"swept","weapon":"none"},
  "石塚英藏": {"color":"#393d4a","hat":"none","robe":true,"beard":"mustache","eyes":"calm","age":"old","hair":"grey","fringe":"part","weapon":"none"},
  "韋特": {"color":"#d0762a","hat":"brim","beard":"mustache","hair":"brown","eyes":"calm","weapon":"none"},
  "瓦德斯": {"color":"#5b3f6e","hat":"brim","beard":"goatee","hair":"brown","eyes":"fierce","jaw":"square"},
  "鄭芝龍": {"color":"#2d6c66","hat":"headband","band":"#1f4d49","beard":"mustache","eyes":"sly","skin":"tan","weapon":"none"},
  "熊文燦": {"color":"#8a3a33","hat":"scholar","robe":true,"beard":"long","eyes":"calm","age":"old","hair":"grey","weapon":"scroll"},
  "甘仔轄": {"color":"#6a4b32","hat":"headband","band":"#8c2f24","robe":true,"beard":"none","eyes":"fierce","skin":"tan","fringe":"spiky","weapon":"none"},
});
