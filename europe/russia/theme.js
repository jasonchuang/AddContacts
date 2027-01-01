/* 俄羅斯帝國：名稱、兵種、旗號（專屬規則在 tsar.js，數字在 tuning.js） */
(function (TK) {
  'use strict';
  // 開局時君主說的第一句話；沒列的用陣營的通用句
  const HELLO = {
    1700: { russia: '我們只有一扇冬天會結冰的窗。諸位，去開一扇面向大海的窗。', sweden: '他們三個人以為我只有十八歲。好，一個一個來。', poland: '薩克森的兵、波蘭的王冠，再加上里加，就完美了。', hetman: '沙皇要人、要糧、要馬。諸位，我們先聽著，也先想著。', denmark: '特拉文達爾的和約，不會永遠有效。', ottoman: '北邊的事先看看。亞速，總有一天要拿回來。', prussia: '讓別人先流血。我們只要在對的時候伸手。' },
  };
  // 其他劇本的開場白
  Object.assign(HELLO, {
    1581: { ermak: '船輕、火藥乾、欠沙皇的命也還沒還。走吧，往東。', russia: '東邊？朕現在只想知道西邊還守不守得住。', sibir: '石頭山那邊來了一群坐船的人，手裡的棍子會冒煙。派馬麥特庫爾去看看。', pelym: '他們砍我們的神樹。那就燒他們的鹽場。' },
    1685: { russia: '黑龍江？地圖上那是一片空白。告訴督軍，守得住就守，守不住就保住人。', qing: '不必急。糧先到，兵後到。羅剎若肯退回雅庫，朕也不為已甚。' },
    1768: { russia: '諸位，土耳其人幫我們省去了宣戰的麻煩。', ottoman: '他們燒了我的村子，還說是追逃犯。', crimea: '趁河面結冰，騎一人、牽兩馬。這一次要讓整個草原記得。', bar: '為了信仰與自由！國王是外國人派來的，我們不承認。', georgia: '有了俄國的步兵，我們也許不必年年往山裡搬。' },
    1787: { russia: '從基輔到海邊，每一座新城我都看過了。現在有人想要拿回去。', ottoman: '克里米亞的清真寺，不能交給他們。', austria: '我答應過她。希望這是一場短的戰爭。', georgia: '條約上寫著會派兵。我們等著。' },
    1853: { russia: '奧地利會報恩，英國會中立，土耳其是個病人。……應該是這樣吧。', ottoman: '他要當我的臣民的保護人？那我還是蘇丹嗎。', britain: '艦隊停在貝西卡灣，隨時可以進海峽。法國人……我是說，俄國人在哪裡？', france: '皇帝要一場勝利。我的病不要告訴巴黎。', imam: '二十年來沒有人幫過我們。這一次，英國人的船看得見了。' },
    1904: { russia: '日本人不敢開戰的。……你說旅順怎麼了？', japan: '兵只有對方的零頭，錢要向倫敦借。只能打一年，而且每一仗都要贏。' },
    1794: { russia: '華沙在鬧事？叫蘇沃洛夫去。', poland: '我發誓，不用這權力壓迫任何人，只用來保衛國土。', prussia: '這一次可不能讓俄國人先拿到華沙。' },
  });
  // 鄂圖曼、西伯利亞各族、蒙古與清朝的人物，以及女性，還沒有合適的通用圖，先用名字牌
  const TILE = '艾哈邁德三世 穆斯塔法二世 巴爾塔奇 德夫萊特格萊 戈爾季延科 帕利 庫楚姆 馬麥特庫爾 卡拉恰 阿里 賽伊德克 阿布列吉里姆 阿拉奇 沃尼亞 瓦西里奧布多爾斯基 烏魯斯 塔武凱勒 根特木爾 土謝圖汗 哲布尊丹巴 噶爾丹 穆斯塔法三世 阿卜杜勒哈米德一世 塞利姆三世 哈利勒帕夏 穆赫辛扎德 加齊哈桑 科賈優素福 艾多斯魯 克里木格萊 薩希布格萊 康熙 薩布素 彭春 郎坦 林興珠 索額圖 佟國綱 葉卡捷琳娜 葉卡捷琳娜二世 索菲亞 烏爾麗卡 瑪麗亞特蕾莎 奧馬爾帕夏 阿卜杜勒邁吉德 沙米爾 南丁格爾 高宗 袁世凱'.split(' ');
  // 1904 年的人物：俄國人用西洋近代的通用圖，日本人用近代的通用圖（人物本人已有照片，這裡只給沒有照片的人）
  const RUS1904 = '尼古拉二世 庫羅帕特金 阿列克謝耶夫 馬卡洛夫 斯特塞爾 康特拉堅科 維特捷夫特 薩蘇利奇 施塔克爾貝格 米先科 利涅維奇 羅熱斯特文斯基 維特'.split(' ');
  const JAPAN = '桂太郎 大山巖 兒玉源太郎 乃木希典 黑木為楨 奧保鞏 野津道貫 秋山好古 立見尚文 東鄉平八郎 秋山真之 上村彥之丞 小村壽太郎'.split(' ');
  TK.THEME = {
    id: 'russia', name: '俄羅斯 雙頭鷹', brand: '俄羅斯雙頭鷹', seal: ['雙', '鷹'], sub: '從莫斯科到四面的海', pick: '選一個時刻，走進冬宮的長廊',
    advisorHello: '陛下，請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: (s) => ((HELLO[s.scenario] || {})[s.player] || '國家興亡，就看接下來的決定。諸位，各就各位！'),
    generic: '通用_拿破崙時代', nameTile: (n) => TILE.includes(n),
    genericOf: (n) => (JAPAN.includes(n) ? (n === '小村壽太郎' ? '_通用近代文官' : '_通用近代武將') : RUS1904.includes(n) ? `通用_西洋近代${n === '尼古拉二世' ? '君主' : n === '維特' ? '文官' : '武將'}` : ''),
    brick: false, sail: true,
    land: ['inf', 'cav', 'art', 'guard'],
    counters: { inf: 'cav', cav: 'art', art: 'inf' },
    chargeFail: '撞上刺刀與拒馬', breakText: '騎兵追擊，',
    facility: { arsenal: '兵工廠' }, labels: { commerce: '商業' },
    words: { move: '行軍調動', depart: '縱隊已經上路' },
    terms: { 參謀本部: '大本營', 元首: '君主', 首相: '首席大臣' },
    devSpeech: {
      commerce: (n) => `市集重新開張，運河上的貨船也多了，商業上升了 ${n}。`,
      order: (n) => `我聽了農民與教士的抱怨，減了一些攤派，民心上升了 ${n}。`,
      defense: (n) => `土牆外多挖了壕溝，砲台也換了新的木料，工事上升了 ${n}。`,
    },
    units: {
      inf: { name: '步兵', short: '步', cost: 100, start: 0.64, desc: '戰列步兵，會戰的主體，耐打；刺刀與拒馬剋制騎兵' },
      cav: { name: '騎兵', short: '騎', cost: 190, start: 0.2, desc: '龍騎兵與哥薩克：剋制砲兵；比例夠高時破城後可再行動一次，也能襲擾敵軍的補給線' },
      art: { name: '砲兵', short: '砲', cost: 200, start: 0.1, desc: '開戰齊射、削弱城防；剋制密集的步兵' },
      guard: { name: '近衛軍', short: '衛', cost: 360, needs: 'arsenal', desc: '精銳老兵，戰力最高，不受剋制關係影響。只有設兵工廠的城能徵' },
      navy: { name: '艦隊', short: '艦', cost: 280, needs: 'port', start: 0.1, desc: '攻守港口時艦砲支援；渡海登陸必備。只有不封凍的港口能徵' },
    },
    beats: '步（刺刀）剋騎・騎剋砲・砲剋步',
    idle: ['陛下，請下令。', '敗仗也是學校，只是學費貴了些。', '沒有海，國家就只有一隻手。', '冬天是我們的老將軍。', '走得太快的馬車，要留心後面的人跟不跟得上。'],
    cityNames: {},
    flags: {
      russia: ['h', '#ffffff', '#2456a6', '#d52b1e'], sweden: ['cross', '#2a5ca8', '#f6cf2c'], poland: ['h2', '#f3ede0', '#c8283c'], denmark: ['cross', '#c8202c', '#ffffff'], prussia: ['h', '#1c1c1c', '#ffffff', '#1c1c1c'], ottoman: ['crescent', '#c8202c', '#ffffff'], hetman: ['tug', '#8a3f6a', '#f3e3b0'], ermak: ['tug', '#c07a2a', '#f8ecd0'], sibir: ['crescent', '#2f7f7a', '#f3ecd2'], pelym: ['tug', '#7a6a3a', '#f3ead2'], koda: ['tug', '#5f8a3f', '#f3ead2'], obdor: ['tug', '#6f7f9a', '#f3f0e4'], narym: ['tug', '#a0683f', '#f6e6c4'], nogai: ['tug', '#b08a3a', '#f6ead0'], kazakh: ['crescent', '#4f86aa', '#f6e8a8'],
      qing: ['plain', '#d8a820', '#1f4f8a'], khalkha: ['tug', '#4f74a8', '#f3e3b0'], dzungar: ['tug', '#8a3a2f', '#f0dcae'], crimea: ['crescent', '#4f8a4a', '#f3ecd2'], bar: ['cross', '#a83a5a', '#f3ede0'], austria: ['h', '#1c1c1c', '#f0c830', '#f0c830'], georgia: ['cross', '#f4efe4', '#a8323f'], saxony: ['h', '#f3ede0', '#3f8a4a', '#f3ede0'], britain: ['union'], france: ['v', '#2f4f9a', '#ffffff', '#c8283c'], imam: ['crescent', '#2f6a3a', '#ffffff'], japan: ['disc', '#ffffff', '#c8202c'], korea: ['disc', '#ffffff', '#3f5fa0'],
    },
    epilogue: '',
    scenes: {
      winter: 'field_snow', plain: 'field_plain', river: 'field_river', mountain: 'field_mountain', sea: 'sea', harbor: 'coast', court: 'field_plain', siege: 'field_plain', camp: 'field_plain', steppe: 'field_plain', forest: 'field_snow',
    },
    tense: ['winter', 'siege', 'sea', 'plain'],
  };
  TK.THEME.JAPAN = JAPAN;
})(globalThis.TK = globalThis.TK || {});
