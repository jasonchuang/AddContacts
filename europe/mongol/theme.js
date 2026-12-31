/* 蒙古帝國：名稱、兵種、旗號（專屬規則在 khan.js，數字在 tuning.js） */
(function (TK) {
  'use strict';
  // 專屬頭像與通用圖到位前：草原與西域人物先用名字牌；漢地的文武官員用系列的古代通用插畫（檔案由 build 從三國複製）
  const HAN = [];
  TK.THEME = {
    id: 'mongol', name: '蒙古帝國', brand: '蒙古帝國天驕鐵騎', seal: ['天', '驕'], sub: '從斡難河邊的孤兒，到橫跨歐亞的帝國', pick: '選一個時刻，在草原上登場',
    advisorHello: '請在地圖上點選營地或城池，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: '草原上沒有兩個太陽。諸位，把馬備好。',
    generic: '通用_蒙古', nameTile: (n) => !HAN.includes(n),
    genericOf: () => '',
    brick: false, sail: 'junk', siegeIcon: true, ancient: true,
    land: ['inf', 'cav', 'guard', 'art'],
    counters: { inf: 'cav', cav: 'guard', guard: 'inf' },
    chargeFail: '撞上密集的弓弩與車陣', breakText: '乘勝追擊，',
    battleText: { feint: '詐敗', feintDesc: '假裝敗退，把敵軍引出陣形再回頭圍射。依謀略與騎射的比例決定成功率；失敗會變成真的敗退', volleyA: '投石機齊發！', volleyD: '守軍的投石機還擊！', navyA: '戰船逼近城下！', navyD: '港內戰船出擊！', charge: '馳射' },
    facility: { arsenal: '工匠營' }, labels: { commerce: '商貿', farm: '農牧', defense: '守備' },
    words: { move: '行軍調動', depart: '隊伍已經上路' },
    // 共用介面用詞換成這個時代的說法
    terms: { 參謀本部: '帳下諸將', 參謀長: '謀臣', 總督: '鎮守', 元首: '君主', 各國: '各方', 國家: '勢力', 我國: '我們', 國土: '土地', 敵國: '敵方', 首相: '丞相', 停戰: '收兵', 砲聲停了: '戰事告一段落', 工事: '守備', 農業: '農牧', 海軍: '水軍', 步兵師: '步兵', 經交換回國: '贖回' },
    devSpeech: {
      farm: (n) => `牛羊趕到了新的草場，農牧上升了 ${n}。`,
      commerce: (n) => `商隊願意在這裡停下來，商貿上升了 ${n}。`,
      order: (n) => `我一家一家走過，喝了他們的馬奶酒，民心上升了 ${n}。`,
      defense: (n) => `營盤四周多挖了壕，守備上升了 ${n}。`,
    },
    units: {
      cav: { name: '騎射', short: '騎', cost: 130, start: 0.3, desc: '一人數馬的輕騎弓手，草原各部的主力。適合詐敗誘敵、放箭牽制重騎；比例夠高時破營後可再行動一次' },
      guard: { name: '重騎', short: '重', cost: 300, start: 0.05, needs: 'arsenal', desc: '人馬披甲的長矛騎兵，在騎射打亂敵陣後衝鋒，剋制步兵。只有設工匠營的地方能徵' },
      inf: { name: '步兵', short: '步', cost: 90, start: 0.6, desc: '步行的弓弩手與長槍兵，守城的主力，耐打；密集放箭剋制騎射' },
      art: { name: '投石機', short: '砲', cost: 260, needs: 'arsenal', from: [1211, 1], desc: '工匠操作的攻城器械，比例越高，城牆越擋不住；野戰時幫助不大。只有設工匠營的地方能徵' },
      navy: { name: '水軍', short: '船', cost: 220, needs: 'port', start: 0.08, desc: '攻守沿江沿海的城池時支援；渡海進攻必備。只有港口能徵' },
    },
    beats: '步剋騎射・騎射剋重騎・重騎剋步',
    idle: ['請下令。', '馬要養肥了再走，草要等雨下了再長。', '折斷一枝箭容易，折斷一束箭難。', '投奔我們的人，給他肉吃，給他馬騎。', '別只看著眼前的營火，遠處也有人在看著我們。'],
    cityNames: {},
    // 圖樣為本作自訂的示意旗，不代表史實旗幟
    flags: {
      mongol: ['tug', '#2f6aa0', '#f4efe0'], kereit: ['cross', '#7a3f8a', '#f2dca0'], jadaran: ['tug', '#8a2f2a', '#f0dcae'], tayichiud: ['tug', '#6a6a34', '#f0e6c4'], tatar: ['tug', '#b06a1f', '#f6ead0'], merkit: ['tug', '#3f6f6a', '#efe6cc'], naiman: ['tug', '#3a4a86', '#e8c860'],
      onggirat: ['tug', '#b8567a', '#fbeedc'], ongut: ['cross', '#4f7f4a', '#f3e8cc'], oirat: ['tug', '#4d7a34', '#f3ead2'], jin: ['plain', '#a8862a', '#f7efd2'], xia: ['plain', '#7f5a9a', '#f3e6cf'], uighur: ['crescent', '#2f8a8a', '#f6ecd0'],
    },
    epilogue: '',
    scenes: {
      steppe: 'field_plain', camp: 'field_plain', river: 'field_river', valley: 'field_mountain', storm: 'field_snow', lake: 'field_river', mountain: 'field_mountain', night: 'field_mountain', kurultai: 'field_plain', winter: 'field_snow',
    },
    tense: ['valley', 'storm', 'night', 'mountain'],
    // 天候事件（取代歐洲各款的歉收、豐收）
    common: [
      { id: 'badharvest', title: '白災', historical: false, repeat: true, cooldown: 36, cond: { month: 4, chance: 0.12 }, effects: [{ do: 'harvest_mult', mult: 0.6 }], lines: [['', '去年冬天雪下得太厚，牲口刨不開雪吃草，凍死了一大半。今年的收成恐怕只有往年的六成。']] },
      { id: 'goodharvest', title: '好草年', historical: false, repeat: true, cooldown: 36, cond: { month: 4, chance: 0.12 }, effects: [{ do: 'harvest_mult', mult: 1.4 }], lines: [['', '春雨來得早，草長到了馬膝。今年的牛羊會特別肥，田裡的收成也好。']] },
    ],
    rules: {},
  };
  TK.THEME.HAN = HAN;
})(globalThis.TK = globalThis.TK || {});
