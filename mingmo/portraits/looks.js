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
  "豐臣秀吉": {"color":"#86562c","hat":"crown","beard":"mustache","eyes":"sly"},
  "宣祖": {"color":"#79323a","hat":"scholar","beard":"long","eyes":"calm"},
  "萬曆帝": {"color":"#9d6931","hat":"crown","beard":"goatee","jaw":"square","eyes":"calm"},
  "努爾哈赤": {"color":"#51463b","hat":"helmet","beard":"full","jaw":"square","eyes":"fierce","skin":"tan"},
  "納林布祿": {"color":"#365f53","hat":"helmet","beard":"short","eyes":"calm","hair":"brown"},
  "宗義智": {"color":"#493c50","age":"young","hat":"helmet","beard":"none","eyes":"fierce"},
  "金台石": {"color":"#2e665d","hat":"helmet","beard":"long","eyes":"calm","age":"old","hair":"grey"},
  "光海君": {"color":"#703644","hat":"scholar","robe":true,"beard":"short","eyes":"sly","fringe":"part","weapon":"scroll"},
  "林丹汗": {"color":"#3e556f","hat":"helmet","beard":"mustache","eyes":"fierce","skin":"fair","hair":"brown"},
  "天啟帝": {"color":"#a3682b","hat":"crown","robe":true,"beard":"none","eyes":"calm","age":"young","skin":"fair","fringe":"part","weapon":"none"},
  "仁祖": {"color":"#853647","hat":"scholar","robe":true,"beard":"goatee","eyes":"calm","fringe":"swept","weapon":"scroll"},
  "李自成": {"color":"#784331","hat":"headband","band":"#984126","beard":"short","eyes":"fierce","jaw":"square","fringe":"swept"},
  "張獻忠": {"color":"#875f28","hat":"headband","band":"#d29b32","beard":"full","eyes":"sly","fat":true,"skin":"tan","fringe":"spiky"},
  "皇太極": {"color":"#704e2b","hat":"helmet","beard":"full","eyes":"calm","fat":true,"skin":"normal"},
  "崇禎帝": {"color":"#94352b","hat":"crown","robe":true,"beard":"long","eyes":"fierce","fringe":"part","weapon":"scroll","skin":"fair"},
  "多爾袞": {"color":"#425164","hat":"helmet","beard":"none","eyes":"sly","skin":"fair"},
  "吳三桂": {"color":"#654239","hat":"helmet","beard":"long","eyes":"fierce","age":"old","hair":"grey","jaw":"square"},
  "鄭成功": {"color":"#31594c","hat":"helmet","beard":"mustache","eyes":"fierce"},
  "康熙帝": {"color":"#966726","hat":"none","robe":true,"fringe":"part","beard":"none","age":"young","eyes":"calm","skin":"fair","weapon":"none"},
  "鄭經": {"color":"#2e6359","hat":"scholar","robe":true,"beard":"mustache","eyes":"sly","fringe":"swept","weapon":"scroll"},
  "耿精忠": {"color":"#5f4162","hat":"helmet","beard":"goatee","eyes":"calm","skin":"fair"},
  "王輔臣": {"color":"#77462b","hat":"helmet","beard":"full","eyes":"fierce","jaw":"square","skin":"tan","hair":"brown"},
  "尚之信": {"color":"#664036","hat":"scholar","robe":true,"beard":"short","eyes":"calm","fat":true,"hair":"brown","fringe":"part","weapon":"scroll"},
  "布爾尼": {"color":"#3c586f","hat":"helmet","beard":"none","eyes":"fierce","age":"young","skin":"tan"},
});
