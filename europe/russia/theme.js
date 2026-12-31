/* 俄羅斯帝國：名稱、兵種、旗號（專屬規則在 tsar.js，數字在 tuning.js） */
(function (TK) {
  'use strict';
  // 開局時君主說的第一句話；沒列的用陣營的通用句
  const HELLO = {
    1700: { russia: '我們只有一扇冬天會結冰的窗。諸位，去開一扇面向大海的窗。', sweden: '他們三個人以為我只有十八歲。好，一個一個來。', poland: '薩克森的兵、波蘭的王冠，再加上里加，就完美了。', hetman: '沙皇要人、要糧、要馬。諸位，我們先聽著，也先想著。', denmark: '特拉文達爾的和約，不會永遠有效。', ottoman: '北邊的事先看看。亞速，總有一天要拿回來。', prussia: '讓別人先流血。我們只要在對的時候伸手。' },
  };
  // 鄂圖曼與克里米亞的人物還沒有專屬通用圖，先用名字牌
  const TILE = '艾哈邁德三世 穆斯塔法二世 巴爾塔奇 德夫萊特格萊 戈爾季延科 帕利'.split(' ');
  TK.THEME = {
    id: 'russia', name: '俄羅斯 雙頭鷹', brand: '俄羅斯雙頭鷹', seal: ['雙', '鷹'], sub: '從莫斯科到四面的海', pick: '選一個時刻，走進冬宮的長廊',
    advisorHello: '陛下，請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: (s) => ((HELLO[s.scenario] || {})[s.player] || '國家興亡，就看接下來的決定。諸位，各就各位！'),
    generic: '通用_拿破崙時代', nameTile: (n) => TILE.includes(n),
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
      russia: ['h', '#ffffff', '#2456a6', '#d52b1e'], sweden: ['cross', '#2a5ca8', '#f6cf2c'], poland: ['h2', '#f3ede0', '#c8283c'], denmark: ['cross', '#c8202c', '#ffffff'], prussia: ['h', '#1c1c1c', '#ffffff', '#1c1c1c'], ottoman: ['crescent', '#c8202c', '#ffffff'], hetman: ['tug', '#8a3f6a', '#f3e3b0'],
    },
    epilogue: '',
    scenes: {
      winter: 'field_snow', plain: 'field_plain', river: 'field_river', mountain: 'field_mountain', sea: 'sea', harbor: 'coast', court: 'field_plain', siege: 'field_plain', camp: 'field_plain', steppe: 'field_plain', forest: 'field_snow',
    },
    tense: ['winter', 'siege', 'sea', 'plain'],
  };
})(globalThis.TK = globalThis.TK || {});
