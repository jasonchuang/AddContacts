/* 《台灣 風雲》的劇本（1661～1895）。
 * 人物、地名與事件取自公開史料；能力值、兵力與對話皆為本作自行設定。
 * 語氣以史實為本、保持中性，不美化或醜化任何人物與族群。 */
(function (TK) {
  'use strict';
  const W = TK.WORLD;

  const COL = { zheng: '#2f8a57', voc: '#e07b24', qing: '#c8a200', dongning: '#2f8a57', lin: '#8e44ad', zhuang: '#c0392b',
    minzhu: '#2e6fd8', japan: '#b0303a', paiwan: '#7a5230', seediq: '#8e2c48' };

  // 兵種組成：依比例產生（城市的第三個欄位，例如荷蘭軍以鳥銃與砲為主）
  const mix = (n, r) => {
    const m = { inf: 0, tank: 0, art: 0, air: 0, navy: 0 };
    let left = n;
    for (const k of ['tank', 'art', 'navy']) { m[k] = Math.round(n * (r[k] || 0)); left -= m[k]; }
    m.inf = Math.max(0, left);
    return { mix: m };
  };
  const DUTCH = { tank: 0.45, art: 0.3, navy: 0.15 };
  const JAPAN = { tank: 0.65, art: 0.2, navy: 0.1 };
  const FLEET = { tank: 0.1, art: 0.1, navy: 0.5 };
  const LOCK = { locked: true };

  /* 劇本定義：
   *  factions: [id, 名稱, 首領, 繼承人...]
   *  cities:   { 城: [勢力, 兵力, {mix 等額外欄位}] }（勢力可為 null；未列出的城為無主，守軍 6000）
   *  people:   { 勢力: { 城: '人物 人物 …' } }；free：在野人物 { 城: '…' }
   *  relations: [[甲, 乙, 狀態, 月數]]
   *  events:   歷史事件（只在歷史劇本模式發生） */
  const DEFS = [
    {
      id: '1661', title: '鄭成功攻台', year: 1661, month: 4, tag: '鹿耳門・熱蘭遮城',
      desc: '南京一役失利後，鄭成功退守廈門、金門，清軍步步進逼。熟悉台灣水道的何斌獻上地圖，建議東取台灣作為根據地。1661 年春，鄭成功在金門料羅灣集結戰船兩萬五千人，準備橫渡台灣海峽，挑戰荷蘭東印度公司經營了三十七年的熱蘭遮城。',
      factions: [['zheng', '鄭氏', '鄭成功', '鄭經'], ['voc', '荷蘭', '揆一'], ['qing', '清廷', '李率泰']],
      cities: {
        廈門: ['zheng', 24000, mix(24000, FLEET)], 金門: ['zheng', 16000, mix(16000, FLEET)], 銅山: ['zheng', 7000],
        台南: ['voc', 6000, Object.assign(mix(6000, DUTCH), { defense: 900 })], 雞籠: ['voc', 1500, mix(1500, DUTCH)], 淡水: ['voc', 1500, mix(1500, DUTCH)],
        福州: ['qing', 26000], 泉州: ['qing', 18000], 漳州: ['qing', 15000],
        澎湖: [null, 2000], 打狗: [null, 3000], 諸羅: [null, 3000], 鹿港: [null, 3000], 彰化: [null, 4000], 新竹: [null, 3000], 艋舺: [null, 3000],
        噶瑪蘭: [null, 3000], 花蓮: [null, 2500], 卑南: [null, 2500], 恆春: [null, 2500], 埔里: [null, 2500],
      },
      people: {
        zheng: { 金門: '鄭成功 馬信 周全斌 陳澤 楊英 何斌 黃安', 廈門: '鄭經 陳永華 洪旭 劉國軒', 銅山: '鄭泰' },
        voc: { 台南: '揆一 描難實叮 拔鬼仔' },
        qing: { 福州: '李率泰 耿繼茂', 泉州: '施琅', 漳州: '黃梧' },
      },
      free: { 雞籠: '卡烏' },
      loyalty: { 施琅: 70, 黃梧: 75 },
      strategists: { zheng: '陳永華', qing: '黃梧' },
      relations: [['zheng', 'qing', 'war'], ['voc', 'qing', 'neutral']],
      events: [
        {
          id: 'luermen', title: '鹿耳門', scene: 'river',
          cond: { from: [1661, 4], alive: ['zheng', 'voc'] },
          effects: [{ do: 'give_city', city: '澎湖', faction: 'zheng', units: { inf: 5000, navy: 5000 } }, { do: 'relocate', general: '鄭成功', city: '澎湖' },
            { do: 'relocate', general: '馬信', city: '澎湖' }, { do: 'relocate', general: '陳澤', city: '澎湖' }, { do: 'relocate', general: '何斌', city: '澎湖' },
            { do: 'relation', a: 'zheng', b: 'voc', state: 'war' }],
          lines: [['何斌', '鹿耳門水道淺窄，荷蘭人以為大船進不來。但每逢大潮，水深足以通行。'],
            ['鄭成功', '台灣沃野千里，正好作為根本之地。傳令：全軍東渡！'],
            ['', '1661 年 4 月，艦隊經澎湖東進。4 月 30 日清晨，漲潮正高，戰船魚貫通過鹿耳門，駛入台江內海。'],
            ['揆一', '（在熱蘭遮城頭）他們……是從鹿耳門進來的？']],
        },
        {
          id: 'beixianwei', title: '北線尾之戰', scene: 'river',
          cond: { from: [1661, 5], alive: ['zheng', 'voc'], general_faction: { 拔鬼仔: 'voc' } },
          effects: [{ do: 'die', general: '拔鬼仔' }, { do: 'troops_scale', city: '台南', mult: 0.85 }],
          lines: [['拔鬼仔', '中國人只要聽到槍聲就會逃走，我帶兩百四十人就夠了。'],
            ['陳澤', '從側翼包抄，截斷他們的退路！'],
            ['', '荷軍在北線尾沙洲上被包圍，拔鬼仔戰死。海上的荷蘭大船赫克托號也在砲戰中爆炸沉沒。'],
            ['', '不久，赤崁的普羅民遮城開城投降，荷蘭人只剩熱蘭遮城一座孤堡。']],
        },
        {
          id: 'qianjie', title: '遷界令', scene: 'palace',
          cond: { from: [1661, 8], alive: ['qing'] },
          effects: [], chooser: 'qing', aiChoice: 0,
          lines: [['黃梧', '鄭氏的糧餉、軍器，全靠沿海百姓接濟。只要把百姓遷離海岸，鄭軍不戰自困。'],
            ['李率泰', '沿海三十里的村莊都要焚毀，百姓流離失所……']],
          choices: [
            { label: '頒布遷界令', desc: '依照史實：沿海居民內遷，閩南各城商業大減，鄭氏的貿易也斷了來源',
              effects: [{ do: 'city_scale', city: '泉州', field: 'commerce', mult: 0.75 }, { do: 'city_scale', city: '漳州', field: 'commerce', mult: 0.75 },
                { do: 'city_scale', city: '福州', field: 'commerce', mult: 0.85 }, { do: 'city_scale', city: '廈門', field: 'commerce', mult: 0.7 },
                { do: 'city_scale', city: '金門', field: 'commerce', mult: 0.7 }],
              lines: [['', '自山東至廣東，沿海居民一律內遷。界外的房屋田園盡數焚毀，片板不許下海。'], ['', '廈門、金門的商船，從此難以出港。']] },
            { label: '不遷界', desc: '保住沿海民生，但鄭氏可以繼續從大陸取得糧餉',
              effects: [{ do: 'loyalty', faction: 'qing', amount: 3 }],
              lines: [['李率泰', '百姓是國家的根本，不能為了一個鄭成功毀掉整個海疆。'], ['', '沿海的漁村照常出海。']] },
          ],
        },
        {
          id: 'caeuw', title: '巴達維亞援軍', scene: 'river',
          cond: { from: [1661, 8], alive: ['voc'], owns: { voc: ['台南'] } },
          effects: [{ do: 'join', general: '卡烏', faction: 'voc', force: true }, { do: 'relocate', general: '卡烏', city: '台南' },
            { do: 'troops', city: '台南', unit: 'navy', amount: 1500, faction: 'voc' }, { do: 'troops', city: '台南', unit: 'tank', amount: 1000, faction: 'voc' }],
          lines: [['', '巴達維亞的東印度公司總部接到消息，派卡烏率領十二艘船、七百名士兵前來救援。'],
            ['揆一', '援軍到了！守住熱蘭遮城，等待反攻的機會。']],
        },
        {
          id: 'caeuw_flees', title: '卡烏離去', scene: 'river',
          cond: { from: [1661, 12], alive: ['voc'], general_faction: { 卡烏: 'voc' } },
          effects: [{ do: 'exile', general: '卡烏', city: '雞籠' }, { do: 'loyalty', faction: 'voc', amount: -10 }],
          lines: [['卡烏', '我奉命去和清軍商議聯手……（率船駛離，一去不回）'], ['揆一', '他就這樣走了？'], ['', '城中守軍的士氣一落千丈。']],
        },
        {
          id: 'zeelandia', title: '熱蘭遮城', scene: 'palace',
          cond: { from: [1662, 1], alive: ['voc', 'zheng'], owns: { voc: ['台南'] }, near: ['zheng', '台南'] },
          effects: [], chooser: 'voc', aiChoice: 0,
          lines: [['', '熱蘭遮城被圍九個月。城外的烏特勒支堡被鄭軍砲火攻陷，城內的水井也開始不夠用。'],
            ['鄭成功', '台灣本是中國的土地，你們借居多年。如今歸還，城中財物任你帶走。'],
            ['描難實叮', '長官，再守下去，只是讓更多人死在這裡。']],
          choices: [
            { label: '締約開城', desc: '依照史實：1662 年 2 月 1 日雙方締約，荷蘭人撤出台南',
              effects: [{ do: 'seize', city: '台南', faction: 'zheng' }, { do: 'relation', a: 'voc', b: 'zheng', state: 'truce', months: 24 }],
              lines: [['揆一', '……我們撤離。'], ['', '荷蘭人帶著自己的財物登船離去。鄭成功改熱蘭遮城為安平鎮，以赤崁為承天府。'],
                ['', '荷蘭在台灣三十八年的統治，到此結束。']] },
            { label: '死守到底', desc: '拒絕締約；城中糧水日少，守軍折損',
              effects: [{ do: 'troops_scale', city: '台南', mult: 0.8 }, { do: 'loyalty', faction: 'voc', amount: -8 }],
              lines: [['揆一', '公司的城堡，不能就這樣交出去。'], ['', '圍城繼續。']] },
          ],
        },
        {
          id: 'tuntian', title: '寓兵於農', scene: 'camp',
          cond: { from: [1662, 3], alive: ['zheng'], owns: { zheng: ['台南'] } },
          effects: [{ do: 'city_add', city: '台南', field: 'farm', amount: 120 }, { do: 'city_add', city: '諸羅', field: 'farm', amount: 60 }],
          lines: [['鄭成功', '各鎮兵士分赴各地開墾，有警則戰，無事則耕。'], ['', '從此許多地名都帶著當年軍營的名字：新營、柳營、林鳳營、左營……']],
        },
        {
          id: 'chenggong_dies', title: '鄭成功病逝', scene: 'palace',
          cond: { from: [1662, 6], alive: ['zheng'], general_faction: { 鄭成功: 'zheng' } },
          effects: [{ do: 'die', general: '鄭成功' }, { do: 'loyalty', faction: 'zheng', amount: -6 }],
          lines: [['', '收復台灣才四個月，壞消息接連傳來：父親鄭芝龍在北京被殺，世子鄭經在廈門又惹出家醜。'],
            ['鄭成功', '……我有何面目見先帝於地下。'], ['', '1662 年 6 月 23 日，鄭成功病逝於台灣，年僅三十九歲。由世子鄭經繼位。']],
        },
        {
          id: 'shilang_navy', title: '福建水師提督', scene: 'camp',
          cond: { from: [1662, 8], alive: ['qing'], general_faction: { 施琅: 'qing' } },
          effects: [{ do: 'troops', city: '泉州', unit: 'navy', amount: 5000, faction: 'qing' }, { do: 'loyalty_of', generals: ['施琅'], value: 90 }],
          lines: [['', '清廷任命施琅為福建水師提督，專門對付海上的鄭軍。'], ['施琅', '鄭家殺了我的父親與弟弟。這筆帳，總要在海上算清楚。']],
        },
        {
          id: 'zhengtai', title: '鄭泰之死', scene: 'night',
          cond: { from: [1663, 6], alive: ['zheng'], general_faction: { 鄭泰: 'zheng' } },
          effects: [{ do: 'die', general: '鄭泰' }, { do: 'troops_scale', city: '金門', mult: 0.6 }, { do: 'loyalty', faction: 'zheng', amount: -5 }],
          lines: [['', '鄭經懷疑掌管財貨的堂叔鄭泰另有異心，將他誘捕下獄。鄭泰在獄中自盡。'],
            ['', '鄭泰的弟弟鄭鳴駿帶著部眾與船隻投降清廷，金門的守軍一下子少了一大半。']],
        },
        {
          id: 'qing_dutch', title: '清荷聯軍', scene: 'river',
          cond: { from: [1663, 10], alive: ['qing', 'voc', 'zheng'] },
          effects: [{ do: 'relation', a: 'qing', b: 'voc', state: 'alliance', months: 24 }],
          lines: [['', '荷蘭人不甘心失去台灣，派出艦隊與清軍聯手，進攻金門與廈門。'], ['施琅', '有荷蘭的大砲船助陣，金廈指日可下。']],
        },
        {
          id: 'kongmiao', title: '全台首學', scene: 'palace',
          cond: { from: [1665, 9], alive: ['zheng'], general_faction: { 陳永華: 'zheng' }, owns: { zheng: ['台南'] } },
          effects: [{ do: 'city_add', city: '台南', field: 'order', amount: 15 }, { do: 'city_add', city: '台南', field: 'commerce', amount: 40 }],
          lines: [['陳永華', '開闢之初，更要興學。建聖廟，設學校，讓台灣的子弟也能讀書應試。'], ['', '1666 年，台南孔廟落成，後人稱為「全台首學」。']],
        },
        {
          id: 'sanfan', title: '三藩之亂', scene: 'camp',
          cond: { from: [1674, 4], alive: ['zheng', 'qing'] },
          effects: [{ do: 'relation', a: 'zheng', b: 'qing', state: 'war' }, { do: 'loyalty', faction: 'qing', amount: -5 }],
          lines: [['', '吳三桂、耿精忠、尚之信相繼起兵反清，史稱三藩之亂。'], ['鄭經', '機不可失！西渡閩南，收復故土。']],
        },
      ],
    },
    {
      id: '1683', title: '澎湖海戰', year: 1683, month: 6, tag: '施琅渡海・東寧降清',
      desc: '三藩之亂平定後，清廷全力對付台灣。鄭經已在兩年前去世，十二歲的鄭克塽繼位，權臣馮錫範掌政。名將劉國軒率兩萬精兵扼守澎湖，以為夏季颱風頻繁、清軍不敢出海。對岸的銅山港，施琅已經集結了三百艘戰船。',
      factions: [['dongning', '東寧', '鄭克塽', '馮錫範'], ['qing', '清廷', '姚啟聖', '施琅']],
      cities: {
        澎湖: ['dongning', 20000, Object.assign(mix(20000, FLEET), { defense: 700 })], 台南: ['dongning', 14000], 打狗: ['dongning', 5000], 諸羅: ['dongning', 5000],
        鹿港: ['dongning', 4000], 彰化: ['dongning', 4000], 雞籠: ['dongning', 4000], 淡水: ['dongning', 3000],
        銅山: ['qing', 26000, mix(26000, { navy: 0.55, art: 0.1, tank: 0.1 })], 福州: ['qing', 24000], 泉州: ['qing', 15000], 漳州: ['qing', 12000],
        廈門: ['qing', 16000, mix(16000, FLEET)], 金門: ['qing', 9000],
        新竹: [null, 3000], 艋舺: [null, 3000], 噶瑪蘭: [null, 3000], 花蓮: [null, 2500], 卑南: [null, 2500], 恆春: [null, 2500], 埔里: [null, 2500],
      },
      people: {
        dongning: { 台南: '鄭克塽 馮錫範 朱術桂', 澎湖: '劉國軒 邱輝 江勝', 雞籠: '何祐' },
        qing: { 福州: '姚啟聖 吳興祚', 銅山: '施琅 藍理 朱天貴', 泉州: '萬正色' },
      },
      free: {},
      loyalty: { 朱天貴: 70, 何祐: 70 },
      strategists: { dongning: '馮錫範', qing: '姚啟聖' },
      relations: [['dongning', 'qing', 'war']],
      events: [
        {
          id: 'zhuanzheng', title: '專征之權', scene: 'palace',
          cond: { from: [1683, 6], alive: ['qing'], general_faction: { 施琅: 'qing' } },
          effects: [], chooser: 'qing', aiChoice: 0,
          lines: [['施琅', '水師的事，請讓臣一人調度。兩個人指揮，海上只會誤事。'],
            ['姚啟聖', '我籌措糧餉、招撫鄭軍將領多年，總督與提督同往，才是穩當的做法。'],
            ['李光地', '（在北京上奏）施琅熟悉海上情勢，又與鄭家有深仇，可以專任。']],
          choices: [
            { label: '施琅專征', desc: '依照史實：施琅全權指揮水師，姚啟聖留在廈門負責後勤',
              effects: [{ do: 'loyalty_of', generals: ['施琅'], value: 100 }, { do: 'troops', city: '銅山', unit: 'navy', amount: 6000, faction: 'qing' }],
              lines: [['', '康熙皇帝下旨：攻台之事，由施琅一人專征。'], ['施琅', '七月出海，乘南風直取澎湖。']] },
            { label: '總督提督同往', desc: '兩人共同指揮，水師擴充較少，施琅心有不滿',
              effects: [{ do: 'loyalty_of', generals: ['施琅'], value: 60 }, { do: 'troops', city: '銅山', unit: 'navy', amount: 2500, faction: 'qing' }],
              lines: [['施琅', '……臣遵旨。'], ['', '兩位主帥在出兵的時機上爭執不下。']] },
          ],
        },
        {
          id: 'set_sail', title: '施琅出海', scene: 'river',
          cond: { from: [1683, 7], alive: ['qing', 'dongning'], owns: { dongning: ['澎湖'] } },
          effects: [{ do: 'loyalty', faction: 'dongning', amount: -4 }],
          lines: [['', '1683 年 7 月 8 日，施琅率戰船兩百餘艘、兵兩萬餘人，從銅山出海。'],
            ['劉國軒', '（在澎湖）六月盛夏，颱風隨時會來，清軍竟敢出海？'], ['邱輝', '來得正好，我們在媽宮港外等著他們！']],
        },
        {
          id: 'penghu_falls', title: '澎湖陷落', scene: 'river',
          cond: { from: [1683, 7], alive: ['qing', 'dongning'], owns: { qing: ['澎湖'] } },
          effects: [{ do: 'die', general: '邱輝' }, { do: 'relocate', general: '劉國軒', city: '台南' }, { do: 'loyalty', faction: 'dongning', amount: -10 }],
          lines: [['', '清軍以五船圍攻一船，激戰一整天。東寧水師的戰船沉的沉、燒的燒。'],
            ['', '猛將邱輝點燃自己的座船火藥，與登船的清兵同歸於盡。'], ['劉國軒', '（乘小船逃回台南）……澎湖一失，台灣再也守不住了。']],
        },
        {
          id: 'jiangqing', title: '東寧降清', scene: 'palace',
          cond: { from: [1683, 8], alive: ['qing', 'dongning'], after: ['penghu_falls'] },
          effects: [], chooser: 'dongning', aiChoice: 0,
          lines: [['馮錫範', '不如率領全軍，乘船南下呂宋，另起爐灶。'], ['劉國軒', '軍心已散，船也燒得差不多了。到了海上，恐怕會先自相殘殺。'],
            ['鄭克塽', '……']],
          choices: [
            { label: '奉表投降', desc: '依照史實：東寧上表降清，所有城池歸清廷，寧靖王朱術桂自盡',
              effects: [{ do: 'die', general: '朱術桂' }, { do: 'absorb', faction: 'dongning', into: 'qing' }],
              lines: [['朱術桂', '艱辛避海外，總為幾莖髮。於今事畢矣，祖宗應容納。'], ['', '明朝在台灣的最後一位宗室寧靖王，與五位妃子一同自盡。'],
                ['', '1683 年 9 月，鄭克塽剃髮降清。鄭氏三代在台灣二十二年，到此結束。']] },
            { label: '死守台灣', desc: '拒絕投降，與清軍決戰；劉國軒並不贊成',
              effects: [{ do: 'loyalty_of', generals: ['劉國軒'], value: 50 }, { do: 'loyalty', faction: 'dongning', amount: 5 }],
              lines: [['馮錫範', '台灣還有十幾萬軍民，未必沒有一戰之力！'], ['劉國軒', '……既然如此，我就再守一次。']] },
          ],
        },
        {
          id: 'qiliu', title: '台灣棄留之爭', scene: 'palace',
          cond: { from: [1684, 1], alive: ['qing'], owns: { qing: ['台南'] } },
          effects: [], chooser: 'qing', aiChoice: 0,
          lines: [['', '朝中有不少大臣主張：台灣是海外孤島，只要把人遷回大陸，留下一片空地就好。'],
            ['施琅', '（上〈恭陳台灣棄留疏〉）台灣沃野千里，又是東南沿海的屏障。今日棄之，明日必為外人所據。']],
          choices: [
            { label: '留台設府', desc: '依照史實：設台灣府與台灣、鳳山、諸羅三縣，隸屬福建省',
              effects: [{ do: 'city_add', city: '台南', field: 'order', amount: 15 }, { do: 'city_add', city: '諸羅', field: 'order', amount: 10 }, { do: 'city_add', city: '打狗', field: 'order', amount: 10 }],
              lines: [['', '1684 年，清廷在台灣設一府三縣，台灣正式納入版圖。'], ['', '但為了防範，渡台的人只准單身前往，不得攜帶家眷。']] },
            { label: '遷民棄地', desc: '把軍民遷回大陸；台灣的人口與商業大減',
              effects: [{ do: 'city_scale', city: '台南', field: 'commerce', mult: 0.5 }, { do: 'city_scale', city: '台南', field: 'pop', mult: 0.6 },
                { do: 'city_scale', city: '諸羅', field: 'pop', mult: 0.6 }, { do: 'city_scale', city: '打狗', field: 'pop', mult: 0.6 }],
              lines: [['', '台灣的漢人被成批遷回大陸，田園重新荒蕪。'], ['施琅', '……老臣只怕日後追悔莫及。']] },
          ],
        },
      ],
    },
    {
      id: '1786', title: '林爽文事件', year: 1786, month: 12, tag: '天地會起事・諸羅之圍',
      desc: '1786 年冬，台灣知府派兵搜捕天地會，在彰化大里杙一帶焚燒村莊。天地會首領林爽文決定起事，接連攻下彰化縣城與竹塹；南路的莊大田在鳳山響應。台灣的清軍兵力分散，只能固守府城、諸羅與鹿港，等待對岸的援軍。',
      factions: [['lin', '天地會', '林爽文'], ['zhuang', '南路天地會', '莊大田', '莊錫舍'], ['qing', '清廷', '常青']],
      cities: {
        彰化: ['lin', 16000], 新竹: ['lin', 6000],
        打狗: ['zhuang', 11000],
        台南: ['qing', 10000], 諸羅: ['qing', 7000], 鹿港: ['qing', 5000], 淡水: ['qing', 4000], 雞籠: ['qing', 3000], 艋舺: ['qing', 5000], 澎湖: ['qing', 5000],
        福州: ['qing', 24000], 泉州: ['qing', 14000], 漳州: ['qing', 11000], 廈門: ['qing', 14000, mix(14000, FLEET)], 金門: ['qing', 6000], 銅山: ['qing', 5000],
        埔里: [null, 3000], 噶瑪蘭: [null, 3000], 花蓮: [null, 2500], 卑南: [null, 2500], 恆春: [null, 2500],
      },
      people: {
        lin: { 彰化: '林爽文', 新竹: '王作' },
        zhuang: { 打狗: '莊大田 莊錫舍' },
        qing: { 福州: '常青 李侍堯', 泉州: '黃仕簡 任承恩', 諸羅: '柴大紀' },
      },
      free: { 福州: '福康安 海蘭察' },
      loyalty: { 莊錫舍: 60, 黃仕簡: 70 },
      strategists: { qing: '李侍堯' },
      relations: [['lin', 'qing', 'war'], ['zhuang', 'qing', 'war'], ['lin', 'zhuang', 'alliance', 60]],
      events: [
        {
          id: 'shuntian', title: '大里杙起事', scene: 'night',
          cond: { from: [1786, 12], alive: ['lin'] },
          effects: [{ do: 'loyalty', faction: 'lin', amount: 10 }],
          lines: [['', '官府為了搜捕天地會，派兵到大里杙一帶，焚燒民房、四處拘捕。'],
            ['林爽文', '橫豎都是一死，不如起來拚一場！'], ['', '林爽文被推為盟主大元帥，建元「順天」。數日之內攻下彰化縣城，北路的王作也佔了竹塹。'],
            ['莊大田', '（在鳳山）北路已經起事，南路也動手！']],
        },
        {
          id: 'reinforce', title: '黃仕簡渡海', scene: 'river',
          cond: { from: [1787, 1], alive: ['qing'] },
          effects: [{ do: 'relocate', general: '黃仕簡', city: '台南' }, { do: 'relocate', general: '任承恩', city: '鹿港' },
            { do: 'troops', city: '台南', unit: 'inf', amount: 5000, faction: 'qing' }, { do: 'troops', city: '台南', unit: 'tank', amount: 2000, faction: 'qing' },
            { do: 'troops', city: '鹿港', unit: 'inf', amount: 3000, faction: 'qing' }],
          lines: [['', '福建水師提督黃仕簡、陸路提督任承恩率兵渡海，分別在府城與鹿港登陸。'], ['黃仕簡', '先守住府城再說，賊勢太大，不宜輕進。']],
        },
        {
          id: 'yimin', title: '竹塹義民', scene: 'camp',
          cond: { from: [1787, 2], alive: ['qing', 'lin'], owns: { lin: ['新竹'] } },
          effects: [{ do: 'seize', city: '新竹', faction: 'qing' }, { do: 'die', general: '王作' }],
          lines: [['', '竹塹一帶的鄉民組成「義民」，與官兵一起反攻，奪回了竹塹城。'],
            ['', '這場戰事也撕裂了台灣社會：不同祖籍、不同村莊的人，各自選了不同的一邊。']],
        },
        {
          id: 'zhuluo_siege', title: '諸羅之圍', scene: 'night',
          cond: { from: [1787, 5], alive: ['qing', 'lin'], owns: { qing: ['諸羅'] } },
          effects: [{ do: 'troops_scale', city: '諸羅', mult: 0.85 }, { do: 'city_add', city: '諸羅', field: 'order', amount: 10 }],
          lines: [['柴大紀', '城裡還有四萬軍民。糧吃完了就吃番薯，番薯吃完了就吃油粕。'], ['', '天地會的大軍把諸羅縣城團團圍住。城中軍民同心守城，一守就是好幾個月。']],
        },
        {
          id: 'breakout', title: '突圍之詔', scene: 'palace',
          cond: { from: [1787, 8], alive: ['qing', 'lin'], owns: { qing: ['諸羅'] } },
          effects: [], chooser: 'qing', aiChoice: 0,
          lines: [['', '乾隆皇帝下旨：諸羅孤城難守，柴大紀可帶兵突圍，退往府城。'],
            ['柴大紀', '（上奏）城中義民四萬，若棄城而去，全城百姓都會遭到屠戮。臣不忍。']],
          choices: [
            { label: '堅守諸羅', desc: '依照史實：柴大紀拒絕突圍，與全城軍民死守待援',
              effects: [{ do: 'loyalty_of', generals: ['柴大紀'], value: 100 }, { do: 'city_add', city: '諸羅', field: 'order', amount: 15 }],
              lines: [['乾隆', '（讀奏摺）……柴大紀忠義可嘉！'], ['', '皇帝改變心意，下令援軍無論如何都要解諸羅之圍。']] },
            { label: '突圍撤退', desc: '放棄諸羅，保全兵力退往府城',
              effects: [{ do: 'seize', city: '諸羅', faction: 'lin' }, { do: 'troops', city: '台南', unit: 'inf', amount: 3000, faction: 'qing' }],
              lines: [['柴大紀', '……遵旨。'], ['', '官兵趁夜出城，諸羅落入天地會手中。']] },
          ],
        },
        {
          id: 'fukang', title: '福康安渡海', scene: 'river',
          cond: { from: [1787, 11], alive: ['qing'] },
          effects: [{ do: 'join', general: '福康安', faction: 'qing', force: true }, { do: 'join', general: '海蘭察', faction: 'qing', force: true },
            { do: 'set_ruler', faction: 'qing', general: '福康安' }, { do: 'relocate', general: '福康安', city: '鹿港' }, { do: 'relocate', general: '海蘭察', city: '鹿港' },
            { do: 'troops', city: '鹿港', unit: 'tank', amount: 5000, faction: 'qing' }, { do: 'troops', city: '鹿港', unit: 'inf', amount: 4000, faction: 'qing' }],
          lines: [['', '戰事拖了一年，乾隆改派協辦大學士福康安為將軍，率領四川、湖南、廣西等地的精兵近萬人渡海。'],
            ['福康安', '在鹿港登陸，先解諸羅之圍，再直搗大里杙。'], ['海蘭察', '把那些人交給我。']],
        },
        {
          id: 'jiayi', title: '嘉義', scene: 'palace',
          cond: { from: [1787, 12], alive: ['qing'], after: ['fukang'], owns: { qing: ['諸羅'] } },
          effects: [{ do: 'city_add', city: '諸羅', field: 'order', amount: 20 }, { do: 'loyalty', faction: 'qing', amount: 5 }],
          lines: [['', '援軍抵達，諸羅之圍終於解除。'], ['', '乾隆皇帝嘉獎城中軍民的忠義，把「諸羅」改名為「嘉義」，取「嘉其忠義」之意。這個地名一直用到今天。']],
        },
        {
          id: 'xishe', title: '莊錫舍歸降', scene: 'camp',
          cond: { from: [1788, 1], alive: ['qing', 'zhuang'], general_faction: { 莊錫舍: 'zhuang' } },
          effects: [{ do: 'join', general: '莊錫舍', faction: 'qing', force: true }, { do: 'troops_scale', city: '打狗', mult: 0.75 }],
          lines: [['莊錫舍', '大勢已去……我帶部眾投向官軍。'], ['莊大田', '連你也走了？']],
        },
        {
          id: 'chai_executed', title: '柴大紀之死', scene: 'night',
          cond: { from: [1788, 7], alive: ['qing'], after: ['fukang'], general_faction: { 柴大紀: 'qing' } },
          effects: [{ do: 'die', general: '柴大紀' }],
          lines: [['', '柴大紀見到福康安時，沒有行跪迎之禮。'], ['', '福康安上奏彈劾他守城期間縱兵、貪污。曾被皇帝稱讚「忠義可嘉」的柴大紀，最後被押解北京處死。']],
        },
      ],
    },
    {
      id: '1895', title: '乙未戰爭', year: 1895, month: 5, tag: '台灣民主國・抗日',
      desc: '甲午戰敗，清廷在馬關條約中把台灣、澎湖割讓給日本，日軍已先佔領澎湖；對岸的閩南不在這場戰爭的範圍內。消息傳到台灣，士紳群情激憤，決定成立「台灣民主國」，推巡撫唐景崧為總統，以藍地黃虎旗為國旗。黑旗軍名將劉永福坐鎮台南，新竹一帶的客家子弟也正在組織義勇。',
      factions: [['minzhu', '台灣民主國', '唐景崧', '劉永福'], ['japan', '日本', '樺山資紀', '北白川宮能久']],
      cities: {
        艋舺: ['minzhu', 14000, mix(14000, { tank: 0.35, art: 0.1 })], 雞籠: ['minzhu', 7000, mix(7000, { tank: 0.3, art: 0.2 })], 淡水: ['minzhu', 5000],
        新竹: ['minzhu', 5000], 彰化: ['minzhu', 7000], 鹿港: ['minzhu', 4000], 諸羅: ['minzhu', 6000],
        台南: ['minzhu', 15000, mix(15000, { tank: 0.35, art: 0.1 })], 打狗: ['minzhu', 7000], 恆春: ['minzhu', 3000], 噶瑪蘭: ['minzhu', 4000],
        埔里: ['minzhu', 2500], 花蓮: ['minzhu', 2500], 卑南: ['minzhu', 2500],
        澎湖: ['japan', 14000, mix(14000, { tank: 0.45, art: 0.15, navy: 0.35 })],
        // 對岸屬於清朝，割台後不在爭霸範圍內
        福州: [null, 12000, LOCK], 泉州: [null, 8000, LOCK], 漳州: [null, 8000, LOCK], 廈門: [null, 8000, LOCK], 金門: [null, 4000, LOCK], 銅山: [null, 4000, LOCK],
      },
      people: {
        minzhu: { 艋舺: '唐景崧 林維源', 新竹: '丘逢甲', 彰化: '林朝棟 黎景嵩', 台南: '劉永福 吳彭年' },
        japan: { 澎湖: '樺山資紀 北白川宮能久 川村景明 山根信成 比志島義輝' },
      },
      free: { 新竹: '吳湯興 姜紹祖 徐驤', 澎湖: '乃木希典', 艋舺: '廖添丁' },
      strategists: { minzhu: '丘逢甲', japan: '川村景明' },
      relations: [['minzhu', 'japan', 'war']],
      events: [
        {
          id: 'minzhuguo', title: '台灣民主國', scene: 'palace',
          cond: { from: [1895, 5] },
          effects: [{ do: 'loyalty', faction: 'minzhu', amount: 8 }],
          lines: [['丘逢甲', '朝廷已經棄我台灣，我們只能自己救自己！'],
            ['', '1895 年 5 月 25 日，台灣民主國成立，年號「永清」，以藍地黃虎旗為國旗。'],
            ['唐景崧', '（接下總統印信）……台灣的事，就交給我們台灣人自己。'], ['劉永福', '黑旗軍守台南。日本人來了，就讓他們嘗嘗黑旗的厲害。']],
        },
        {
          id: 'aodi', title: '澳底登陸', scene: 'river',
          cond: { from: [1895, 6], alive: ['japan', 'minzhu'], owns: { minzhu: ['雞籠'] } },
          effects: [{ do: 'troops_scale', city: '雞籠', mult: 0.25 }, { do: 'seize', city: '雞籠', faction: 'japan' },
            { do: 'troops', city: '雞籠', unit: 'tank', amount: 9000, faction: 'japan' }, { do: 'troops', city: '雞籠', unit: 'art', amount: 2500, faction: 'japan' },
            { do: 'relocate', general: '北白川宮能久', city: '雞籠' }, { do: 'relocate', general: '川村景明', city: '雞籠' }],
          lines: [['', '5 月 29 日，日本近衛師團在東北角的澳底登陸，翻越三貂嶺，6 月 3 日攻下基隆。'],
            ['北白川宮能久', '向台北前進。']],
        },
        {
          id: 'tang_flees', title: '唐景崧內渡', scene: 'night',
          cond: { from: [1895, 6], alive: ['minzhu', 'japan'], after: ['aodi'], general_faction: { 唐景崧: 'minzhu' } },
          effects: [{ do: 'set_ruler', faction: 'minzhu', general: '劉永福' }, { do: 'exile', general: '唐景崧', city: '廈門' },
            { do: 'exile', general: '丘逢甲', city: '泉州' }, { do: 'exile', general: '林維源', city: '廈門' }, { do: 'exile', general: '林朝棟', city: '泉州' },
            { do: 'troops_scale', city: '艋舺', mult: 0.3 }, { do: 'seize', city: '艋舺', faction: 'japan' }, { do: 'troops', city: '艋舺', unit: 'tank', amount: 4000, faction: 'japan' },
            { do: 'troops_scale', city: '淡水', mult: 0.4 }, { do: 'seize', city: '淡水', faction: 'japan' }],
          lines: [['', '基隆失守的消息傳回台北，潰兵四處搶掠，城中大亂。'], ['', '6 月 6 日，總統唐景崧換上便服，搭乘德國商船從淡水內渡廈門。丘逢甲、林維源等人也相繼離台。'],
            ['', '6 月 7 日，城中士紳派人前往基隆，請日軍入城。台灣民主國成立才十二天。'],
            ['劉永福', '（在台南）總統走了，我不走。南部的仗，由我來打。']],
        },
        {
          id: 'yiyong', title: '新竹義勇', scene: 'camp',
          cond: { from: [1895, 6], alive: ['minzhu'] },
          effects: [{ do: 'join', general: '吳湯興', faction: 'minzhu', force: true }, { do: 'join', general: '姜紹祖', faction: 'minzhu', force: true },
            { do: 'join', general: '徐驤', faction: 'minzhu', force: true }, { do: 'troops', city: '新竹', unit: 'inf', amount: 5000, faction: 'minzhu' }],
          lines: [['吳湯興', '官員可以走，我們的家在這裡，走不了。'], ['姜紹祖', '我散盡家財招募子弟兵，保衛鄉土！'],
            ['', '新竹、苗栗一帶的客家鄉勇組成義軍，在山林田野間與日軍周旋。']],
        },
        {
          id: 'jiang_dies', title: '姜紹祖殉難', scene: 'night',
          cond: { from: [1895, 7], alive: ['japan'], general_faction: { 姜紹祖: 'minzhu' }, owns: { japan: ['艋舺'] } },
          effects: [{ do: 'die', general: '姜紹祖' }, { do: 'loyalty', faction: 'minzhu', amount: 5 }],
          lines: [['', '姜紹祖在新竹一帶的戰鬥中被俘。'], ['姜紹祖', '邊戍孤軍自一枝，九迴腸斷事可知。'], ['', '他在獄中服毒自盡，年僅十九歲。']],
        },
        {
          id: 'baguashan', title: '八卦山之役', scene: 'camp',
          cond: { from: [1895, 8], alive: ['japan', 'minzhu'], owns: { japan: ['新竹'] } },
          effects: [{ do: 'die', general: '吳湯興' }, { do: 'die', general: '吳彭年' }, { do: 'troops_scale', city: '彰化', mult: 0.6 }],
          lines: [['', '8 月 28 日，日軍猛攻彰化城外的八卦山。'], ['吳彭年', '黑旗軍在此，寸土不讓！'],
            ['', '這是乙未戰爭中最激烈的一戰。吳湯興、吳彭年先後戰死，八卦山失守。']],
        },
        {
          id: 'nogi', title: '乃木登陸', scene: 'river',
          cond: { from: [1895, 10], alive: ['japan'] },
          effects: [{ do: 'join', general: '乃木希典', faction: 'japan', force: true }, { do: 'troops', city: '澎湖', unit: 'tank', amount: 8000, faction: 'japan' }],
          lines: [['', '日本增派第二師團，由乃木希典率領，分別在布袋嘴與枋寮登陸，從南北兩面夾擊台南。']],
        },
        {
          id: 'yongfu', title: '劉永福內渡', scene: 'night',
          cond: { from: [1895, 10], alive: ['minzhu', 'japan'], general_faction: { 劉永福: 'minzhu' }, owns: { japan: ['諸羅'] } },
          effects: [], chooser: 'minzhu', aiChoice: 0,
          lines: [['', '嘉義失守，台南被三路日軍包圍，糧餉斷絕，向大陸求援也毫無回音。'], ['劉永福', '……再打下去，台南城裡的百姓怎麼辦？']],
          choices: [
            { label: '內渡大陸', desc: '依照史實：劉永福搭船離台，台南開城，台灣民主國結束',
              effects: [{ do: 'absorb', faction: 'minzhu', into: 'japan' }],
              lines: [['', '10 月 19 日夜，劉永福化裝搭乘英國商船離開安平。10 月 21 日，日軍進入台南。'],
                ['', '台灣民主國結束。但此後二十年，各地的武裝抗日仍然此起彼落。']] },
            { label: '死戰到底', desc: '號召台南軍民堅守；兵源增加，但已無退路',
              effects: [{ do: 'loyalty', faction: 'minzhu', amount: 10 }, { do: 'troops', city: '台南', unit: 'inf', amount: 4000, faction: 'minzhu' }],
              lines: [['劉永福', '黑旗軍從來沒有不戰而退的道理！'], ['', '台南城中的百姓紛紛拿起武器。']] },
          ],
        },
        {
          id: 'xuxiang', title: '徐驤戰死', scene: 'camp',
          cond: { from: [1895, 10], alive: ['japan'], owns: { japan: ['諸羅'] }, general_faction: { 徐驤: 'minzhu' } },
          effects: [{ do: 'die', general: '徐驤' }],
          lines: [['徐驤', '丈夫為國死，可以無憾。'], ['', '徐驤從新竹一路轉戰到曾文溪，在最後的防線上中彈陣亡。']],
        },
        {
          id: 'nengjiu', title: '能久親王病逝', scene: 'palace',
          cond: { from: [1895, 11], alive: ['japan'], general_faction: { 北白川宮能久: 'japan' } },
          effects: [{ do: 'die', general: '北白川宮能久' }],
          lines: [['', '率領近衛師團一路南下的北白川宮能久親王，在台南染上瘧疾病逝。日軍在這場戰爭中，病死的人遠比戰死的多。']],
        },
        {
          id: 'luhaodong', title: '同一年的乙未', scene: 'night',
          cond: { from: [1895, 11], until: [1895, 12] },
          effects: [],
          lines: [['', '同一年的十月，海峽對岸的廣州，興中會也在籌畫起義。'],
            ['', '事機洩漏，陸皓東本已脫身，卻折回去銷毀黨人的名冊，因而被捕。'],
            ['', '他受盡酷刑不肯供出同志，11 月 7 日就義，年僅二十七歲。他設計的青天白日旗，後來成為中華民國的國旗。']],
        },
        {
          id: 'liao_tianding', title: '義賊廖添丁', scene: 'night',
          cond: { from: [1907, 1], until: [1908, 12] },
          effects: [{ do: 'city_add', city: '艋舺', field: 'gold', amount: -500 }, { do: 'city_add', city: '艋舺', field: 'order', amount: -6 }],
          lines: [['', '台北街頭流傳著一個名字：廖添丁。'], ['', '有人說他專偷日本官員與富商，把錢分給窮人；也有人說他只是個身手矯健的竊賊。'],
            ['廖添丁', '（翻過牆頭）今晚，又該去哪一家？'], ['', '警察四處張貼他的畫像，卻怎麼也抓不到他。']],
        },
        {
          id: 'liao_dies', title: '廖添丁之死', scene: 'night',
          cond: { from: [1909, 11], until: [1910, 2] },
          effects: [{ do: 'die', general: '廖添丁' }],
          lines: [['', '1909 年 11 月，廖添丁在八里的山中被昔日同伴擊殺，年僅二十六歲。'],
            ['', '他的故事後來被編成戲曲、歌仔戲與電影，成了台灣人記憶中的「義賊」。']],
        },
      ],
    },
    // ==================== 1874 牡丹社事件 ====================
    {
      id: '1874', title: '牡丹社事件', year: 1874, month: 5, tag: '日軍出兵・沈葆楨來台',
      desc: '1871 年，一艘琉球船在颱風中漂到恆春半島，上岸的船民有五十多人在牡丹社一帶遇害。三年後，日本以此為由，派西鄉從道率三千六百人在瑯嶠的社寮登陸，準備攻打牡丹社、高士佛社等排灣族部落。清廷急派船政大臣沈葆楨來台籌防。這個劇本只在台灣南部進行：恆春是日軍登陸的瑯嶠平原，卑南代表南部山區的部落。',
      factions: [['paiwan', '瑯嶠諸社', '阿祿古', '朱雷'], ['japan', '日本', '西鄉從道', '谷干城'], ['qing', '清廷', '沈葆楨']],
      cities: {
        恆春: ['japan', 5000, mix(5000, { tank: 0.6, art: 0.15, navy: 0.15 })],
        卑南: ['paiwan', 4500, { defense: 300, farm: 120, commerce: 60 }],
        台南: ['qing', 8000, mix(8000, { tank: 0.3, art: 0.15 })], 打狗: ['qing', 4000, mix(4000, { navy: 0.3 })], 諸羅: ['qing', 4000],
        花蓮: ['qing', 2000, LOCK],
        // 其餘各地屬於清朝，但不在這場衝突的範圍內
        澎湖: ['qing', 2000, LOCK], 鹿港: ['qing', 2000, LOCK], 彰化: ['qing', 2000, LOCK], 埔里: ['qing', 2000, LOCK], 新竹: ['qing', 2000, LOCK],
        艋舺: ['qing', 2000, LOCK], 淡水: ['qing', 2000, LOCK], 雞籠: ['qing', 2000, LOCK], 噶瑪蘭: ['qing', 2000, LOCK],
        福州: ['qing', 2000, LOCK], 泉州: ['qing', 2000, LOCK], 漳州: ['qing', 2000, LOCK], 廈門: ['qing', 2000, LOCK], 金門: ['qing', 2000, LOCK], 銅山: ['qing', 2000, LOCK],
      },
      people: {
        paiwan: { 卑南: '阿祿古 朱雷' },
        japan: { 恆春: '西鄉從道 谷干城 佐久間左馬太 赤松則良 樺山資紀' },
        qing: { 台南: '沈葆楨 潘霨', 打狗: '唐定奎', 諸羅: '羅大春' },
      },
      free: {},
      strategists: { japan: '谷干城', qing: '潘霨' },
      relations: [['paiwan', 'japan', 'war']],
      skipLocal: ['mudan'],
      events: [
        {
          id: 'sheliao', title: '社寮登陸', scene: 'river',
          cond: { from: [1874, 5] },
          effects: [],
          lines: [['', '1874 年 5 月，日本軍艦載著三千多名士兵，在瑯嶠灣的社寮登陸，紮下營寨。'],
            ['西鄉從道', '這次出兵，是為了討伐殺害琉球漂民的部落。'],
            ['阿祿古', '外人帶著槍來到我們的山下……族人們，守住石門。']],
        },
        {
          id: 'shimen', title: '石門之役', scene: 'field',
          cond: { from: [1874, 5], alive: ['paiwan', 'japan'], general_faction: { 阿祿古: 'paiwan' } },
          effects: [{ do: 'die', general: '阿祿古' }, { do: 'troops_scale', city: '卑南', mult: 0.8 }],
          lines: [['', '5 月 22 日，日軍攻打通往牡丹社的隘口「石門」。牡丹社的勇士憑著險峻的地勢抵抗。'],
            ['', '日軍攀上兩側山壁居高射擊，牡丹社頭目阿祿古父子在這一戰中陣亡。'],
            ['朱雷', '頭目走了，但部落還在。我們退進深山，他們追不上。']],
        },
        {
          id: 'three_roads', title: '三路進兵', scene: 'fire',
          cond: { from: [1874, 6], alive: ['paiwan', 'japan'] },
          effects: [{ do: 'troops_scale', city: '卑南', mult: 0.85 }, { do: 'city_add', city: '卑南', field: 'order', amount: -15 }],
          lines: [['', '6 月，日軍兵分三路深入山區，焚燒牡丹社、高士佛社、女仍社的家屋。'],
            ['', '部落的族人避入深山。到了 7 月，部分部落與日軍議和。']],
        },
        {
          id: 'shen_arrives', title: '沈葆楨來台', scene: 'palace',
          cond: { from: [1874, 6], alive: ['qing'] },
          effects: [{ do: 'troops', city: '台南', unit: 'tank', amount: 5000, faction: 'qing' }, { do: 'troops', city: '台南', unit: 'art', amount: 1000, faction: 'qing' },
            { do: 'loyalty', faction: 'qing', amount: 8 }],
          lines: [['', '清廷任命船政大臣沈葆楨為欽差大臣，帶著福建水師與洋槍隊來台。'],
            ['沈葆楨', '日本人藉口討番，其實是試探我們對台灣有沒有決心。先把兵備好，再跟他們講道理。'],
            ['潘霨', '我去日營跟西鄉談。'], ['', '淮軍名將唐定奎的部隊也從大陸渡海而來，駐紮在鳳山一帶。']],
        },
        {
          id: 'malaria', title: '瘴癘', scene: 'rain',
          cond: { from: [1874, 8], alive: ['japan'], owns: { japan: ['恆春'] } },
          effects: [{ do: 'troops_scale', city: '恆春', mult: 0.6 }, { do: 'loyalty', faction: 'japan', amount: -10 }],
          lines: [['', '夏秋之際，瘧疾在日軍營中蔓延。'],
            ['', '這次出兵，日軍戰死的只有十多人，病死的卻超過五百人。'], ['谷干城', '再拖下去，不用打仗，我們也要撐不住了。']],
        },
        {
          id: 'beijing_treaty', title: '北京專約', scene: 'palace',
          cond: { from: [1874, 10], alive: ['japan', 'qing'], owns: { japan: ['恆春'] } },
          effects: [], chooser: 'japan', aiChoice: 0,
          lines: [['', '日本派大久保利通到北京談判。英國公使從中斡旋，雙方在 10 月 31 日簽下《北京專約》。'],
            ['', '清廷付給日本五十萬兩，換取日軍撤出台灣；條約中也寫下「日本國此次所辦，原為保民義舉」。']],
          choices: [
            { label: '撤兵', desc: '依照史實：12 月日軍撤出台灣，恆春交給清廷',
              effects: [{ do: 'withdraw', faction: 'japan', to: 'qing', garrison: 2500, city: '澎湖' }, { do: 'relocate', general: '唐定奎', city: '恆春' }],
              lines: [['西鄉從道', '……撤兵吧。'], ['', '12 月，日軍撤離台灣。這件事讓清廷開始重視台灣，也為日本日後併吞琉球埋下伏筆。']] },
            { label: '拒絕撤兵', desc: '繼續留在台灣；清廷視為開戰，軍中的疫病也還沒有平息',
              effects: [{ do: 'relation', a: 'japan', b: 'qing', state: 'war' }, { do: 'troops_scale', city: '恆春', mult: 0.8 }],
              lines: [['西鄉從道', '既然來了，就不能空手回去。'], ['沈葆楨', '那就只好兵戎相見了。']] },
          ],
        },
        {
          id: 'kaishan', title: '開山撫番', scene: 'field',
          cond: { from: [1875, 1], alive: ['qing'] },
          effects: [{ do: 'relation', a: 'qing', b: 'paiwan', state: 'war' }, { do: 'relocate', general: '唐定奎', city: '恆春' }, { do: 'troops', city: '恆春', unit: 'tank', amount: 4000, faction: 'qing' }],
          lines: [['沈葆楨', '台灣後山不能再放著不管。北、中、南三路開路，把前山和後山連起來。'],
            ['羅大春', '北路從蘇澳開到花蓮港，交給我。'], ['', '「開山撫番」從此展開。開路之外，官兵也與沿途的部落多次衝突。']],
        },
        {
          id: 'hengchun_city', title: '恆春築城', scene: 'castle',
          cond: { from: [1875, 3], owns: { qing: ['恆春'] } },
          effects: [{ do: 'city_add', city: '恆春', field: 'defense', amount: 400 }],
          lines: [['', '清廷在瑯嶠設恆春縣，築起磚石城牆。四座城門至今仍然留在恆春。']],
        },
        {
          id: 'shitou', title: '獅頭社之役', scene: 'rain',
          cond: { from: [1875, 4], alive: ['qing', 'paiwan'] },
          effects: [{ do: 'troops_scale', city: '台南', mult: 0.85 }, { do: 'troops_scale', city: '卑南', mult: 0.6 }],
          lines: [['', '1875 年，唐定奎率淮軍進攻內獅頭社、外獅頭社，雙方在山林中纏鬥了兩個多月。'],
            ['唐定奎', '番社不難打，難的是這裡的瘴氣。'], ['', '淮軍病死的人數，遠多於戰死的人數。']],
        },
        {
          id: 'eternal_fort', title: '億載金城', scene: 'castle',
          cond: { from: [1876, 9], owns: { qing: ['台南'] } },
          effects: [{ do: 'city_add', city: '台南', field: 'defense', amount: 400 }],
          lines: [['', '沈葆楨請法國工程師設計的西式砲台在安平完工，城門上題著「億載金城」。']],
        },
      ],
    },
    // ==================== 1930 霧社事件 ====================
    {
      id: '1930', title: '霧社事件', year: 1930, month: 10, tag: '賽德克族抗日',
      desc: '日本統治台灣已經三十五年。中部山區的霧社，賽德克族人長年被派去搬運木材、修築道路，工資被剋扣，族人的傳統也被禁止。馬赫坡社的頭目莫那・魯道，暗中聯絡了附近六個部落。這個劇本只在台灣中部進行，埔里代表霧社山區。',
      factions: [['seediq', '賽德克', '莫那魯道', '達多莫那', '巴索莫那'], ['japan', '台灣總督府', '石塚英藏', '鎌田彌彥']],
      cities: {
        埔里: ['seediq', 5000, { defense: 1500 }],
        彰化: ['japan', 4000, mix(4000, JAPAN)], 鹿港: ['japan', 3000, mix(3000, JAPAN)], 諸羅: ['japan', 3000, mix(3000, JAPAN)],
        新竹: ['japan', 4000, mix(4000, JAPAN)], 花蓮: ['japan', 3000, mix(3000, JAPAN)],
        台南: ['japan', 3000, LOCK], 打狗: ['japan', 2000, LOCK], 恆春: ['japan', 2000, LOCK], 卑南: ['japan', 2000, LOCK], 澎湖: ['japan', 2000, LOCK],
        艋舺: ['japan', 3000, LOCK], 淡水: ['japan', 2000, LOCK], 雞籠: ['japan', 2000, LOCK], 噶瑪蘭: ['japan', 2000, LOCK],
        // 對岸是中華民國，不在範圍內
        福州: [null, 4000, LOCK], 泉州: [null, 4000, LOCK], 漳州: [null, 4000, LOCK], 廈門: [null, 4000, LOCK], 金門: [null, 2000, LOCK], 銅山: [null, 2000, LOCK],
      },
      people: {
        seediq: { 埔里: '莫那魯道 達多莫那 巴索莫那' },
        japan: { 艋舺: '石塚英藏 水越幸一', 彰化: '鎌田彌彥' },
      },
      free: { 彰化: '鐵木瓦力斯' },
      strategists: { japan: '水越幸一' },
      relations: [['seediq', 'japan', 'war']],
      skipLocal: ['wushe'],
      events: [
        {
          id: 'wushe_rise', title: '霧社起事', scene: 'night',
          cond: { from: [1930, 10] },
          effects: [{ do: 'loyalty', faction: 'seediq', amount: 10 }, { do: 'city_add', city: '埔里', field: 'order', amount: 20 }],
          lines: [['', '1930 年 10 月 27 日清晨，霧社公學校正在舉行聯合運動會。'],
            ['莫那魯道', '祖靈在看著我們。今天，我們要以賽德克的方式活下去。'],
            ['', '六個部落三百多名族人同時出擊，襲擊運動會會場與各地的駐在所，奪取槍枝彈藥。'],
            ['達多莫那', '父親，駐在所都拿下了。他們很快就會帶著大軍來。'], ['莫那魯道', '那就退進山裡，讓他們來。']],
        },
        {
          id: 'mobilize', title: '軍警動員', scene: 'camp',
          cond: { from: [1930, 11], alive: ['seediq', 'japan'] },
          effects: [{ do: 'troops', city: '彰化', unit: 'tank', amount: 5000, faction: 'japan' }, { do: 'troops', city: '彰化', unit: 'art', amount: 1500, faction: 'japan' }],
          lines: [['石塚英藏', '立刻調派軍隊與警察，鎮壓霧社。'], ['鎌田彌彥', '台灣守備隊出動。山砲、機槍、飛機，全部帶上。'],
            ['', '總督府動員了兩千多名軍警，另外還有大批的民夫。']],
        },
        {
          id: 'weifang', title: '味方蕃', scene: 'camp',
          cond: { from: [1930, 11], alive: ['japan'], general_free: ['鐵木瓦力斯'] },
          effects: [{ do: 'join', general: '鐵木瓦力斯', faction: 'japan', force: true }, { do: 'troops', city: '彰化', unit: 'inf', amount: 1000, faction: 'japan' }],
          lines: [['', '總督府利用部落之間的舊怨，動員與馬赫坡社有宿仇的道澤群等部落參戰，稱為「味方蕃」。'],
            ['鐵木瓦力斯', '……這是我們和馬赫坡之間的事。']],
        },
        {
          id: 'mountain_war', title: '山林之戰', scene: 'rain',
          cond: { from: [1930, 11], alive: ['seediq', 'japan'], after: ['mobilize'] },
          effects: [{ do: 'troops_scale', city: '埔里', mult: 0.7 }, { do: 'troops_scale', city: '彰化', mult: 0.9 }],
          lines: [['', '族人熟悉山林，在斷崖與密林之間伏擊，日軍死傷不少。'],
            ['', '總督府改用飛機轟炸、山砲轟擊，並投下毒氣彈。'], ['巴索莫那', '……他們連山都要燒掉嗎。']],
        },
        {
          id: 'basso_dies', title: '巴索・莫那之死', scene: 'night',
          cond: { from: [1930, 11], alive: ['seediq'], after: ['mountain_war'], general_faction: { 巴索莫那: 'seediq' } },
          effects: [{ do: 'die', general: '巴索莫那' }],
          lines: [['', '莫那・魯道的次子巴索・莫那在戰鬥中重傷，不願被俘，在山中結束了自己的生命。']],
        },
        {
          id: 'mona_end', title: '馬赫坡岩窟', scene: 'night',
          cond: { from: [1930, 12], alive: ['seediq', 'japan'], general_faction: { 莫那魯道: 'seediq' } },
          effects: [], chooser: 'seediq', aiChoice: 0,
          lines: [['', '12 月，各部落的抵抗漸漸撐不下去，許多婦女為了不拖累戰士，在樹林裡自縊。'],
            ['莫那魯道', '我們已經盡力了。']],
          choices: [
            { label: '依照史實', desc: '莫那・魯道獨自走進深山，不讓敵人找到他的遺體；長子達多・莫那接續抵抗',
              effects: [{ do: 'die', general: '莫那魯道' }],
              lines: [['莫那魯道', '把我的屍骨藏好，不要讓他們找到。'],
                ['', '莫那・魯道在馬赫坡的岩窟附近結束了自己的生命。他的遺骸四年後才被發現，直到 1973 年才回到霧社安葬。']] },
            { label: '繼續抵抗', desc: '帶著剩下的族人退入更深的山裡',
              effects: [{ do: 'loyalty', faction: 'seediq', amount: 10 }, { do: 'troops', city: '埔里', unit: 'inf', amount: 800, faction: 'seediq' }],
              lines: [['莫那魯道', '只要還有一個賽德克人站著，就還沒有結束。']] },
          ],
        },
        {
          id: 'tado_end', title: '達多・莫那', scene: 'night',
          cond: { from: [1930, 12], alive: ['seediq'], after: ['mona_end'], chose: { mona_end: 0 }, general_faction: { 達多莫那: 'seediq' } },
          effects: [{ do: 'die', general: '達多莫那' }],
          lines: [['達多莫那', '（和族人喝下最後一杯酒）我們在祖靈的家見。'], ['', '12 月 8 日前後，達多・莫那與最後的族人在山中自盡。霧社事件的抵抗到此結束。']],
        },
        {
          id: 'second_wushe', title: '第二次霧社事件', scene: 'night',
          cond: { from: [1931, 4], alive: ['japan'] },
          effects: [],
          lines: [['', '1931 年 4 月，倖存的族人被集中在「保護蕃收容所」。道澤群在警方的默許下夜襲收容所，又有兩百多人遇害。']],
        },
        {
          id: 'kawanakajima', title: '遷居川中島', scene: 'field',
          cond: { from: [1931, 5], alive: ['japan'] },
          effects: [],
          lines: [['', '最後倖存的兩百九十八人被強制遷到北港溪畔的「川中島」，也就是今天仁愛鄉的清流部落。'],
            ['', '霧社事件後，總督府調整了對原住民的政策。如今，霧社有紀念碑與莫那・魯道的雕像，紀念這段歷史。']],
        },
      ],
    },
  ];

  /* 地方事件：每個劇本都會加入，依日期觸發（from／until 限定在當月前後，晚開局的劇本不會補發）。
   * 只影響民心等數值，以文字演出。 */
  const LOCAL = [
    {
      id: 'zhu_yigui', title: '朱一貴事件', scene: 'camp',
      cond: { from: [1721, 4], until: [1721, 6] },
      effects: [{ do: 'city_add', city: '台南', field: 'order', amount: -15 }],
      lines: [['', '鳳山的養鴨人朱一貴起事，自稱中興王，一度攻下府城。'], ['', '不到兩個月，清廷從福建派兵渡海平定。台灣有「三年一小反，五年一大亂」的說法。']],
    },
    {
      id: 'wu_sha', title: '吳沙入墾', scene: 'camp',
      cond: { from: [1796, 10], until: [1796, 12] },
      effects: [],
      lines: [['', '漳州人吳沙率領漳、泉、粵三籍的移民，從三貂嶺進入噶瑪蘭平原開墾。'], ['', '這片原本是噶瑪蘭族的土地，此後漸漸成為漢人的聚落，1812 年清廷設噶瑪蘭廳。']],
    },
    {
      id: 'dai_chaochun', title: '戴潮春事件', scene: 'night',
      cond: { from: [1862, 4], until: [1862, 6] },
      effects: [{ do: 'city_add', city: '彰化', field: 'order', amount: -12 }],
      lines: [['', '彰化的八卦會首領戴潮春起事，攻下彰化縣城，與官軍纏鬥將近三年。'], ['', '這是清代台灣歷時最久的民變。']],
    },
    {
      id: 'mudan', title: '牡丹社事件', scene: 'camp',
      cond: { from: [1874, 5], until: [1874, 7] },
      effects: [{ do: 'city_add', city: '恆春', field: 'order', amount: -10 }],
      lines: [['', '幾年前，琉球的船難漂民在恆春半島遇害。日本以此為藉口出兵，在社寮登陸，攻打牡丹社等部落。'],
        ['', '清廷派沈葆楨來台籌防，此後開始重視台灣：開山撫番、增設府縣，並在恆春築城。']],
    },
    {
      id: 'sino_french', title: '清法戰爭', scene: 'river',
      cond: { from: [1884, 8], until: [1884, 10] },
      effects: [{ do: 'city_add', city: '雞籠', field: 'order', amount: -10 }],
      lines: [['', '清法戰爭期間，法國艦隊進攻基隆與淡水。'], ['', '督辦台灣軍務的劉銘傳在淡水的滬尾之役擊退法軍。法軍轉而封鎖台灣海峽、佔領澎湖。']],
    },
    {
      id: 'province', title: '台灣建省', scene: 'palace',
      cond: { from: [1885, 10], until: [1885, 12] },
      effects: [{ do: 'city_add', city: '艋舺', field: 'commerce', amount: 60 }],
      lines: [['', '清廷把台灣從福建分出來，單獨建省，由劉銘傳擔任首任巡撫。'], ['', '劉銘傳在台北興建鐵路、架設電報、設立機器局，台灣的近代化從此展開。']],
    },
    {
      id: 'jiaobanian', title: '噍吧哖事件', scene: 'night',
      cond: { from: [1915, 7], until: [1915, 9] },
      effects: [{ do: 'city_add', city: '台南', field: 'order', amount: -15 }],
      lines: [['', '余清芳以西來庵為據點，聯絡各地群眾，在台南噍吧哖一帶起事，襲擊日本警察駐在所。'],
        ['', '日本軍警大舉鎮壓，牽連的村民極多。這是日治時期最後一次大規模的漢人武裝抗日。']],
    },
    {
      id: 'wushe', title: '霧社事件', scene: 'night',
      cond: { from: [1930, 10], until: [1930, 11] },
      effects: [],
      lines: [['', '霧社地區的賽德克族長年受到強迫勞役與歧視。'],
        ['', '1930 年 10 月 27 日，馬赫坡社頭目莫那・魯道率領族人起事，襲擊運動會會場與駐在所。'],
        ['', '台灣總督府調動軍警，並動用飛機、火砲與毒氣鎮壓，參與起事的部落死傷慘重。'],
        ['', '這是日治時期規模最大的原住民抗日事件，至今仍被人們紀念。']],
    },
  ];

  function build(d) {
    const owner = {};
    const cities = W.cities.map((c0) => {
      const c = JSON.parse(JSON.stringify(c0));
      const o = d.cities[c.id] || null;
      c.owner = o ? o[0] : null;
      c.troops = o ? o[1] : 6000;
      if (o && o[2]) Object.assign(c, o[2]);
      c.train = c.owner ? 55 : 40;
      c.gold = c.owner ? Math.max(800, Math.round(c.troops / 250 * 12)) : 400;
      c.food = Math.max(6000, Math.round(c.troops * 0.5));
      owner[c.id] = c.owner;
      return c;
    });
    const generals = [];
    const add = (name, faction, city, status) => {
      const st = W.STATS[name];
      if (!st) throw new Error(`劇本 ${d.title}：找不到人物 ${name}`);
      if (!W.cities.some((c) => c.id === city)) throw new Error(`劇本 ${d.title}：找不到城市 ${city}`);
      if (generals.some((g) => g.name === name)) throw new Error(`劇本 ${d.title}：人物重複 ${name}`);
      const loy = (d.loyalty && d.loyalty[name]) || 82;
      generals.push({ id: name, name, faction, city, lead: st[0], war: st[1], int: st[2], pol: st[3], cha: st[4],
        loyalty: faction ? loy : 0, status, hidden: status === 'free', ruler: false });
    };
    const split = (s) => (s || '').split(/\s+/).filter(Boolean);
    const people = JSON.parse(JSON.stringify(d.people));
    const free = Object.assign({}, d.free);
    for (const [fid, byCity] of Object.entries(people)) {
      for (const [city, names] of Object.entries(byCity)) {
        for (const n of split(names)) {
          if (owner[city] !== fid) throw new Error(`劇本 ${d.title}：${n} 所在的 ${city} 不屬於 ${fid}`);
          add(n, fid, city, 'active');
        }
      }
    }
    for (const [city, names] of Object.entries(free)) for (const n of split(names)) add(n, null, city, 'free');
    const factions = d.factions.map(([id, name, ruler, ...heirs]) => {
      const r = generals.find((g) => g.name === ruler);
      if (!r || r.faction !== id) throw new Error(`劇本 ${d.title}：${name} 的首領 ${ruler} 不在勢力中`);
      r.ruler = true;
      r.loyalty = 100;
      return { id, name, ruler, color: COL[id], heirs: heirs.filter((h) => generals.some((g) => g.name === h && g.faction === id)), strategist: (d.strategists || {})[id] || null };
    });
    for (const f of factions) if (!cities.some((c) => c.owner === f.id)) throw new Error(`劇本 ${d.title}：${f.name} 沒有城`);
    return { id: d.id, tag: d.tag, title: d.title, year: d.year, month: d.month, desc: d.desc, aptitude: W.aptitude,
      factions, cities, roads: W.roads, generals, relations: d.relations || [], events: (d.events || []).concat(LOCAL.filter((e) => !(d.skipLocal || []).includes(e.id))).map((e) => Object.assign({ historical: true }, e)) };
  }

  TK.SCENARIOS = DEFS.slice().sort((a, b) => a.year - b.year).map(build);
  TK.SCENARIO = TK.SCENARIOS[0];
  TK.scenarioById = (id) => TK.SCENARIOS.find((s) => s.id === id) || TK.SCENARIOS[0];
})(globalThis.TK = globalThis.TK || {});
