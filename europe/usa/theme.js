/* 美國統一：名稱、兵種、旗號（專屬規則在 frontier.js，數字在 tuning.js） */
(function (TK) {
  'use strict';
  const NATIVE = '布蘭特 特庫姆塞 先知 黑鷹 約翰羅斯 塞闊雅 梅傑里奇 薩卡加維亞 水牛背 紅雲 坐牛 瘋馬 黑壺 鈍刀 科奇斯 傑羅尼莫 約瑟夫酋長 夸納'.split(' '), TILE = ['維多利亞女王', '塔布曼', '道格拉斯', '卡美哈梅哈五世', '胡亞雷斯'];
  // 專屬圖到位前的通用圖：北軍制服只給北方將領；1775～1846 年的軍官、各國君主用拿破崙時代的服裝，南方將領穿便服
  const GENERIC = {
    通用_原住民領袖: NATIVE.filter((n) => !['薩卡加維亞', '約翰羅斯'].includes(n)), // 薩卡加維亞是女性，先用名字牌；羅斯平常穿西式外套
    通用_拿破崙時代武將: '喬治華盛頓 格林 諾克斯 瓊斯 阿諾德 蓋茨 摩根 馬里恩 羅傑斯克拉克 劉易斯 威廉克拉克 哈里森 安德魯傑克森 斯科特 泰勒 羅尚博 德格拉斯 加爾維斯 拉法葉 施托伊本 威廉豪 柯林頓 伯戈因 卡爾頓 布洛克 康瓦利斯 塔爾頓 帕雷德斯 阿里斯塔 安普迪亞 聖塔安納 維多利亞總統'.split(' '),
    通用_拿破崙時代君主: '喬治三世 路易十六 亞歷山大二世 拿破崙 卡洛斯四世'.split(' '),
    通用_拿破崙時代文官: ['諾斯勳爵'],
    通用_美國文官: '約翰羅斯 李 約瑟夫約翰斯頓 石牆傑克森 斯圖亞特 朗斯崔特 博雷加德 布拉格 福雷斯特 胡德'.split(' '),
  };
  TK.THEME = {
    id: 'usa', name: '美國統一', brand: '美國統一合眾為一', seal: ['合', '眾'], sub: '從十三州到五十顆星・一個國家的來路與代價', pick: '獨立戰爭、西部拓荒、美墨戰爭、南北戰爭、鐵路時代：選一個時刻登場',
    advisorHello: '請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: '這塊大陸要走向哪裡，就看我們接下來的決定。',
    generic: '通用_美國',
    nameTile: (n) => NATIVE.includes(n) || TILE.includes(n),
    genericOf: (n) => Object.keys(GENERIC).find((k) => GENERIC[k].includes(n)) || '',
    brick: false, sail: true,
    land: ['inf', 'cav', 'art', 'guard'],
    counters: { inf: 'cav', cav: 'art', art: 'inf' },
    chargeFail: '撞上密集的步槍火網', breakText: '騎兵追擊，',
    facility: { arsenal: '軍械局' }, labels: { commerce: '商業' },
    words: { move: '行軍調動', depart: '隊伍已經上路' },
    devSpeech: {
      farm: (n) => `犁與種子都分下去了，農業上升了 ${n}。`,
      commerce: (n) => `碼頭與市集熱鬧起來，商業上升了 ${n}。`,
      order: (n) => `我走訪了鎮上的教堂與議事廳，民心上升了 ${n}。`,
      defense: (n) => `木柵與土壘都加固了，工事上升了 ${n}。`,
    },
    units: {
      inf: { name: '步兵', short: '步', cost: 100, start: 0.7, desc: '線列步兵與民兵，戰場的主體，耐打；密集火網剋制騎兵' },
      cav: { name: '騎兵', short: '騎', cost: 200, start: 0.12, desc: '偵察、襲擊與追擊：剋制砲兵；比例夠高時破城後可再行動一次。平原各族最擅長' },
      art: { name: '砲兵', short: '砲', cost: 200, start: 0.12, desc: '開戰齊射、削弱城防；剋制密集的步兵' },
      guard: { name: '獵兵', short: '獵', cost: 320, needs: 'arsenal', desc: '使用線膛槍的精銳射手，戰力最高，不受剋制關係影響。只有設軍械局的城能徵' },
      navy: { name: '艦隊', short: '艦', cost: 280, needs: 'port', start: 0.08, desc: '攻守港口時艦砲支援；渡海登陸必備。只有港口城能徵' },
    },
    beats: '步剋騎・騎剋砲・砲剋步',
    idle: ['請下令。', '別忘了軍糧和軍餉，士兵也有家要養。', '地圖上的空白處，其實早就有人住了。', '港口在誰手上，補給就在誰手上。', '訓練好的隊伍，一個抵兩個。'],
    cityNames: {},
    // 星數由 frontier.js 依目前的州數計算；邦聯與原住民各族用中性的圖樣，不使用歷史上的戰旗
    flags: {
      usa: (s) => ['canton', TK.USA ? TK.USA.stars(s && TK.SCENARIO && s.scenario === TK.SCENARIO.id ? s : null) : 13],
      britain: ['union'], france: (s) => (((s && s.scenario) || (TK.SCENARIO || {}).id) === '1775' ? ['plain', '#f4f0e2', '#c9a13b'] : ['v', '#26408b', '#ffffff', '#d8303c']), spain: (s) => (s && s.flags && s.flags.mexico ? ['v', '#1f7a4a', '#ffffff', '#c8202c'] : ['h', '#c8202c', '#f6c93c', '#c8202c']),
      mexico: ['v', '#1f7a4a', '#ffffff', '#c8202c'], russia: ['h', '#ffffff', '#2456a6', '#d52b1e'], hawaii: ['h', '#ffffff', '#c8202c', '#2456a6'], kentucky: ['plain', '#2f5a8a', '#d9c07a'],
      csa: ['h2', '#8c8f94', '#5c5f66'],
      iroquois: ['four', '#4b3a7a', '#efe6d0'], shawnee: ['four', '#8a3a2a', '#f0d9a0'], cherokee: ['four', '#2f6b4a', '#f0d9a0'], lakota: ['four', '#a83232', '#f3ead2'], cheyenne: ['four', '#2f5f8a', '#f3ead2'], apache: ['four', '#9a5a22', '#f3ead2'], comanche: ['four', '#7a2f5a', '#f0d9a0'], nezperce: ['four', '#2f6f78', '#f3ead2'],
    },
    epilogue: '國旗上的星一顆一顆增加，每一顆都有人歡慶，也有人因此失去家園或自由。',
    scenes: {
      lexington: 'field_plain', harbor: 'sea', delaware: 'field_snow', valleyforge: 'field_snow', saratoga: 'field_plain', forest: 'field_mountain', yorktown: 'coast', seabattle: 'sea', prairie: 'field_plain', river: 'field_river', mountains: 'field_mountain', trail: 'field_snow', plaza: 'field_plain', desert: 'field_mountain', siege: 'field_river',
      gettysburg: 'field_plain', railroad: 'field_plain', bighorn: 'field_plain', wounded: 'field_snow', fort: 'field_plain',
    },
    tense: ['lexington', 'delaware', 'saratoga', 'yorktown', 'seabattle', 'trail', 'siege', 'gettysburg', 'bighorn', 'wounded'],
    rules: {},
  };
})(globalThis.TK = globalThis.TK || {});
