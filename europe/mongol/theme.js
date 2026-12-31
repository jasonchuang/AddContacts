/* 蒙古帝國：名稱、兵種、旗號（專屬規則在 khan.js，數字在 tuning.js） */
(function (TK) {
  'use strict';
  // 專屬頭像與通用圖到位前：草原與西域人物先用名字牌；漢地的文武官員用系列的古代通用插畫（檔案由 build 從三國複製）
  // 開局時君主說的第一句話；沒列的用陣營的通用句
  const HELLO = {
    1211: { mongol: '金朝的皇帝釘死過我的族人。這筆帳，該去討了。', jin: '界壕修了三千里，總該擋得住吧。諸位，各守其職。', xia: '我們既然稱了臣，就只好跟著出兵。小心別把自己賠進去。' },
    1219: { mongol: '他們殺了我的使者。從今天起，日出到日落的地方都要聽見馬蹄聲。', hawar: '他們不過是東方的牧人，搶夠了就會走。守好各城！', qarluq: '我們跟著大汗，他們不會放過我們，也不會虧待我們。' },
    1236: { mongol: '叔叔們把最好的孩子都交給了我。諸位，往日落的地方去。', hungary: '東邊的山口要有人守。諸位，趁還沒打起來，快準備。', poland: '各公國吵了一百年，現在該坐下來談談了。', galicia: '迦勒迦河的教訓，我身上還有傷疤。快修城牆。' },
    1256: { mongol: '從阿姆河到埃及，順從的善待，反抗的叫他們知道後果。出發。', abbasid: '從日出到日落，信徒都聽我的號令……大概吧。', mamluk: '敘利亞擋不了多久。諸位，把馬和劍都備好。', ismaili: '祖先選了這些山頂，就是為了今天。' },
    1268: { mongol: '南方不能只靠騎兵。先造船，再過江。', song: '（賈似道在旁說：前線無事。）……諸卿，真的無事嗎？', dali: '蒼山洱海已經換過一次旗號，這一次，我們選對邊。' },
  };
  const HAN = '石抹明安 劉伯林 郭寶玉 史天倪 張榮 耶律楚材 完顏永濟 完顏珣 朮虎高琪 胡沙虎 完顏承裕 獨吉思忠 徒單鎰 完顏承暉 抹撚盡忠 完顏合達 武仙 苗道潤 趙方 崔與之 李遵頊 嵬名令公 完顏襄 郭侃 史天澤 張弘範 劉整 劉秉忠 董文炳 李恆 郭守敬 趙禥 謝道清 賈似道 李庭芝 姜才 張世傑 陸秀夫 文天祥 陳宜中 呂文煥 范文虎 夏貴 張珏 王立 李芾 馬塈 張貴 牛富 汪立信 陳國峻 段實'.split(' '), HAN_RULER = ['完顏永濟', '完顏珣', '李遵頊', '趙禥'];
  TK.THEME = {
    id: 'mongol', name: '蒙古帝國', brand: '蒙古帝國天驕鐵騎', seal: ['天', '驕'], sub: '從斡難河邊的孤兒，到橫跨歐亞的帝國', pick: '選一個時刻，在草原上登場',
    advisorHello: '請在地圖上點選營地或城池，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: (s) => ((HELLO[s.scenario] || {})[s.player] || (s.scenario === '1189' ? '草原上沒有兩個太陽。諸位，把馬備好。' : s.factions[s.player].side === 'A' ? '長生天看著我們。諸位，出發吧。' : '他們的騎兵很快就到。諸位，守住我們的城。')),
    generic: '通用_蒙古', nameTile: (n) => !HAN.includes(n) || n === '謝道清',
    genericOf: (n) => (!HAN.includes(n) || n === '謝道清' ? '' : HAN_RULER.includes(n) ? '_通用君主' : TK.PEOPLE.civil.includes(n) ? '_通用文官' : '_通用武將'),
    brick: false, sail: 'junk', siegeIcon: true, ancient: true,
    land: ['inf', 'cav', 'guard', 'art'],
    counters: { inf: 'cav', cav: 'guard', guard: 'inf' },
    chargeFail: '撞上密集的弓弩與車陣', breakText: '乘勝追擊，',
    battleText: { feint: '詐敗', feintDesc: '假裝敗退，把敵軍引出陣形再回頭圍射。依謀略與騎射的比例決定成功率；失敗會變成真的敗退', volleyA: '投石機齊發！', volleyD: '守軍的投石機還擊！', navyA: '戰船逼近城下！', navyD: '港內戰船出擊！', charge: '馳射' },
    facility: { arsenal: '工匠營' }, labels: { commerce: '商貿', farm: '農牧', defense: '守備' },
    words: { move: '行軍調動', depart: '隊伍已經上路' },
    // 共用介面用詞換成這個時代的說法
    terms: { 參謀本部: '帳下諸將', 參謀長: '謀臣', 總督: '鎮守', 元首: '君主', 各國: '各方', 國家: '勢力', 我國: '我們', 國土: '土地', 敵國: '敵方', 首相: '丞相', 停戰: '收兵', 砲聲停了: '戰事告一段落', 工事: '守備', 農業: '農牧', 海軍: '水軍', 渡海: '渡水', 步兵師: '步兵', 經交換回國: '贖回' },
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
      onggirat: ['tug', '#b8567a', '#fbeedc'], ongut: ['cross', '#4f7f4a', '#f3e8cc'], oirat: ['tug', '#4d7a34', '#f3ead2'], jin: ['plain', '#a8862a', '#f7efd2'], song: ['plain', '#a5423a', '#fbeecb'], kidan: ['tug', '#6a7f3a', '#f1ead0'], hawar: ['crescent', '#2f7f52', '#f3ecd2'], qarluq: ['crescent', '#b06a1f', '#f6ead0'], kipchak: ['tug', '#8a6f2f', '#f3e8c8'], georgia: ['cross', '#f4efe4', '#a8323f'],
      bulgar: ['crescent', '#2f7f68', '#f3ecd2'], ryazan: ['cross', '#7a4583', '#f0dfae'], vladimir: ['cross', '#a83a32', '#f2dca0'], novgorod: ['cross', '#3f64a4', '#f3ead2'], chernigov: ['cross', '#a8602f', '#f6e6c4'], galicia: ['cross', '#2f5f9a', '#e8c04a'], poland: ['h2', '#f3ede0', '#b8384a'], hungary: ['h', '#a8323f', '#f3ede0', '#a8323f'], bohemia: ['h2', '#f3ede0', '#8a3a4a'], austria: ['h', '#b03a3a', '#f3ede0', '#b03a3a'],
      armenia: ['cross', '#a85a2f', '#f6e6c4'], rum: ['crescent', '#3f7f8f', '#f3ecd2'], mosul: ['crescent', '#7f7f3f', '#f3ecd2'], ismaili: ['plain', '#4f7f34', '#f0ead0'], abbasid: ['crescent', '#2f2f2f', '#f0e6cc'], syria: ['crescent', '#a8862a', '#fbf3dc'], mamluk: ['crescent', '#c0982e', '#fbf3dc'], antioch: ['cross', '#3f5a9a', '#f0dfae'], acre: ['cross', '#f4efe4', '#a8323f'], dali: ['plain', '#3f7f70', '#f0ead0'], annam: ['plain', '#b85a34', '#f6e6c4'], xia: ['plain', '#7f5a9a', '#f3e6cf'], uighur: ['crescent', '#2f8a8a', '#f6ecd0'],
    },
    epilogue: '',
    scenes: {
      steppe: 'field_plain', camp: 'field_plain', river: 'field_river', valley: 'field_mountain', storm: 'field_snow', lake: 'field_river', mountain: 'field_mountain', night: 'field_mountain', kurultai: 'field_plain', winter: 'field_snow', siege: 'field_plain', court: 'field_plain', sea: 'sea', harbor: 'coast', desert: 'field_plain', forest: 'field_snow',
    },
    tense: ['valley', 'storm', 'night', 'mountain', 'siege', 'sea'],
    // 天候事件（取代歐洲各款的歉收、豐收）
    common: [
      { id: 'badharvest', title: '荒年', historical: false, repeat: true, cooldown: 36, cond: { month: 4, chance: 0.12 }, effects: [{ do: 'harvest_mult', mult: 0.6 }], lines: [['', '有的地方大雪封住了草場，牲口凍死一大半；有的地方鬧旱蝗。今年的收成恐怕只有往年的六成。']] },
      { id: 'goodharvest', title: '豐年', historical: false, repeat: true, cooldown: 36, cond: { month: 4, chance: 0.12 }, effects: [{ do: 'harvest_mult', mult: 1.4 }], lines: [['', '春雨來得早，草長到了馬膝，麥子也抽了穗。今年的牛羊會特別肥，田裡的收成也好。']] },
    ],
    rules: {},
  };
  TK.THEME.HAN = HAN;
})(globalThis.TK = globalThis.TK || {});
