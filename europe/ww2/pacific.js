/* 二戰的太平洋：地圖、專屬規則、人物、中途島劇本與事件（#57）。放在歐洲劇本之後載入，併進 TK.DEFS 等資料。
 * 地形與座標在 pacific_geo.js（tools/build_map.js 產生）；數值在 tuning.js 的 pacific、isle。
 * 史實與年月依公開史料，對白為本作原創；語氣中性，不美化侵略。 */
(function (TK) {
  'use strict';
  const T = TK.TUNING, TH = TK.THEME, G = TK.PACIFIC;

  // ---------- 地圖 ----------
  // [島嶼／港口, 人口（萬）, 農業, 工業, 工事, 設施]；設施：a 兵工廠、f 機場、p 港口、i 島嶼（海軍與飛機較強、坦克施展不開）
  const C = [
    ['東京', 320, 460, 940, 760, 'afp'], ['吳', 200, 500, 900, 680, 'afp'], ['沖繩', 60, 420, 260, 620, 'fpi'], ['台灣', 150, 760, 480, 620, 'fpi'], ['硫磺島', 20, 120, 160, 820, 'fpi'], ['塞班', 30, 320, 240, 680, 'fpi'], ['特魯克', 30, 240, 320, 720, 'fpi'],
    ['瓜加林', 20, 160, 180, 520, 'fpi'], ['威克島', 20, 120, 160, 560, 'fpi'], ['拉包爾', 30, 320, 300, 720, 'fpi'], ['瓜達康納爾', 20, 260, 140, 320, 'fpi'], ['荷蘭迪亞', 30, 340, 160, 380, 'fpi'],
    ['馬尼拉', 120, 680, 460, 560, 'fpi'], ['峇里巴板', 60, 480, 620, 460, 'fpi'], ['新加坡', 90, 460, 580, 620, 'fp'], ['幌筵', 20, 140, 160, 560, 'fpi'],
    ['中途島', 20, 100, 160, 600, 'fpi'], ['珍珠港', 90, 560, 700, 900, 'fpi'], ['舊金山', 260, 760, 980, 640, 'afp'], ['荷蘭港', 20, 160, 200, 560, 'fpi'], ['努美亞', 40, 360, 300, 480, 'fpi'],
    ['莫士比港', 30, 260, 220, 520, 'fpi'], ['達爾文', 30, 240, 220, 420, 'fp'], ['布里斯本', 90, 640, 560, 460, 'fp'], ['雪梨', 150, 700, 700, 520, 'afp'],
  ];
  const cities = C.map(([id, pop, farm, commerce, defense, fl]) => ({
    id, name: id, x: G.at[id][0], y: G.at[id][1], owner: null, troops: 6000, gold: 800, food: 8000, pop: pop * 10000, farm, commerce, defense, order: 60, train: 50, trench: 0,
    arsenal: fl.includes('a'), airfield: fl.includes('f'), port: fl.includes('p'), isle: fl.includes('i'), cold: false, locked: false,
  }));
  const pairs = (t) => t.trim().split(/\s+/).map((x) => x.split('-'));
  const LAND = pairs('東京-吳 布里斯本-雪梨 達爾文-布里斯本');
  const SEA = pairs(`東京-硫磺島 東京-幌筵 東京-中途島 吳-沖繩 沖繩-硫磺島 沖繩-馬尼拉 沖繩-台灣 台灣-馬尼拉 硫磺島-塞班 塞班-馬尼拉 塞班-特魯克 塞班-威克島 特魯克-瓜加林 特魯克-拉包爾 瓜加林-威克島 瓜加林-瓜達康納爾 瓜加林-珍珠港
    拉包爾-瓜達康納爾 拉包爾-莫士比港 拉包爾-荷蘭迪亞 荷蘭迪亞-馬尼拉 荷蘭迪亞-莫士比港 荷蘭迪亞-達爾文 馬尼拉-峇里巴板 馬尼拉-新加坡 峇里巴板-新加坡 峇里巴板-達爾文
    威克島-中途島 中途島-珍珠港 中途島-荷蘭港 珍珠港-舊金山 珍珠港-荷蘭港 荷蘭港-幌筵 荷蘭港-舊金山 珍珠港-努美亞 努美亞-瓜達康納爾 努美亞-布里斯本 莫士比港-瓜達康納爾 莫士比港-布里斯本`);
  TK.MAPS.pacific = { cities, roads: LAND.concat(SEA), sea: SEA, terrain: { mountain: ['荷蘭迪亞', '莫士比港'] }, shape: G.shape, isles: true, snowY: 90 };

  // ---------- 專屬規則 ----------
  const years = (s, y, m) => Math.max(0, (s.year - y) + (s.month - m) / 12);
  TH.mapRules = Object.assign(TH.mapRules || {}, {
    pacific: {
      oil: (s) => ['峇里巴板', '新加坡'].filter((id) => s.cities[id].owner !== 'japan').length,
      income(s, fid) {
        const P = T.pacific, E = TK.Engine;
        if (fid === 'japan') {
          const sub = E.active(s.factions.usa) ? Math.min(P.subMax, years(s, ...P.subFrom) * P.subPerYear) : 0;
          return Math.max(P.incomeMin, 1 - this.oil(s) * P.oil - sub);
        }
        return fid === 'usa' ? Math.min(P.usMax, 1 + years(s, ...P.usFrom) * P.usPerYear) : 1;
      },
      // 美國的新艦與新部隊：到了日期後每月抵達珍珠港（失守就到舊金山）
      tick(s) {
        const P = T.pacific, E = TK.Engine, now = E.ymOf(s);
        if (!E.active(s.factions.usa) || now < E.ym(...P.usFrom)) return;
        const to = ['珍珠港', '舊金山'].map((id) => s.cities[id]).find((c) => c.owner === 'usa');
        if (to) E.addUnits(to, E.scaleMix({ inf: 0.4, navy: 0.35, air: 0.25 }, P.usMonthly), 65);
      },
      // 跳島（劇本 front：{ 勢力: { 城: [年, 月] } }）：電腦只打排定的目標，日期到了才動；自己陣營丟掉的城隨時可以奪回
      aiWants(s, fid, t) {
        const E = TK.Engine, f = ((TK.scenarioById(s.scenario) || {}).front || {})[fid];
        return !f || (t.home && E.allied(s, t.home, fid)) || t.home === fid || !!(f[t.id] && E.ymOf(s) >= E.ym(...f[t.id]));
      },
      power: (s, fid) => (TH.rules && TH.rules.power ? TH.rules.power(s, fid) : 1), // 制空權：和歐洲同一套規則
      status(s) {
        const E = TK.Engine, P = T.pacific, out = [], side = s.player && E.sideOf(s, s.player), j = E.active(s.factions.japan) ? this.income(s, 'japan') : 1, u = E.active(s.factions.usa) ? this.income(s, 'usa') : 1;
        if (side && TH.rules && TH.rules.airShare) out.push([`制空 ${Math.round(TH.rules.airShare(s, side) * 100)}%`, `我方陣營的空軍佔全戰場的比例，越高戰力越強：目前戰力 ×${this.power(s, s.player).toFixed(2)}`]);
        if (j < 1) out.push([`日本航運 −${Math.round((1 - j) * 100)}%`, '美國潛艇切斷航線，加上失去峇里巴板、新加坡的油源，日本的收入下降']);
        if (u > 1) out.push([`美國增產 +${Math.round((u - 1) * 100)}%`, `造船廠全力開工：美國收入增加，每月有 ${P.usMonthly} 兵力（含海軍與飛機）抵達珍珠港`]);
        return out;
      },
    },
  });
  TK.COLORS = Object.assign({ usa: '#2f5fa8', japan: '#b8443c', australia: '#3f8f7a' }, TK.COLORS);
  TH.flags = Object.assign({ usa: ['stars'], japan: ['disc', '#ffffff', '#c8303c'], australia: ['southern'] }, TH.flags);
  TH.scenes = Object.assign({ pac_ocean: 'field_river', pac_carrier: 'field_river', pac_burning: 'field_river', pac_code: 'staff', pac_jungle: 'field_river', pac_beach: 'field_river', pac_harbor: 'field_river', pac_volcano: 'field_mountain', pac_tokyo: 'palace', pac_cabinet: 'palace', pac_airfield: 'field_plain', pac_ruin: 'field_plain', pac_surrender: 'field_river' }, TH.scenes);
  TH.tense = (TH.tense || []).concat(['pac_carrier', 'pac_burning', 'pac_jungle', 'pac_beach', 'pac_volcano']);

  // ---------- 人物 ----------
  // 姓名: [統, 戰, 謀, 政, 望, 頭銜, 原文名, 生卒, 小傳]（能力由本作自行設定）
  const P = {
    羅斯福: [58, 25, 86, 94, 94, '美國總統', 'Franklin D. Roosevelt', '1882－1945', '連任四次的美國總統。珍珠港遇襲後率領全國參戰，把龐大的工業產能轉為戰時生產，1945 年 4 月病逝。'],
    杜魯門: [52, 40, 70, 82, 74, '美國總統', 'Harry S. Truman', '1884－1972', '羅斯福病逝後接任總統，戰爭最後階段的重大決定都落在他身上，其中動用原子彈的決定至今仍受爭論。'],
    金恩: [84, 60, 80, 80, 52, '美國海軍軍令部長', 'Ernest King', '1878－1956', '脾氣火爆的海軍首長，在「先歐後亞」的方針下，仍力主早日在太平洋反攻。'],
    尼米茲: [92, 62, 90, 84, 88, '太平洋艦隊司令', 'Chester Nimitz', '1885－1966', '珍珠港事變後接掌太平洋艦隊，相信情報人員的判斷，在中途島設下埋伏，之後指揮中太平洋的跳島作戰。'],
    海爾賽: [82, 86, 62, 56, 84, '南太平洋戰區司令', 'William Halsey', '1882－1959', '人稱「公牛」的航艦指揮官。瓜達康納爾戰局最危急時接掌南太平洋，士氣為之一振。'],
    史普魯恩斯: [90, 72, 88, 66, 74, '第五艦隊司令', 'Raymond Spruance', '1886－1969', '沉靜縝密的將領。海爾賽病倒，由他代為指揮中途島的航艦，之後又率第五艦隊打贏菲律賓海海戰。'],
    弗萊徹: [74, 68, 66, 56, 62, '第十七特遣艦隊司令', 'Frank Jack Fletcher', '1885－1973', '指揮珊瑚海與中途島兩場航艦會戰的將領，座艦約克鎮號重傷後，把指揮權交給史普魯恩斯。'],
    密契爾: [82, 84, 76, 50, 70, '快速航艦特遣艦隊司令', 'Marc Mitscher', '1887－1947', '老資格的海軍飛行員。菲律賓海海戰當晚，他下令全艦隊開燈，讓飛行員在黑夜中找到回家的路。'],
    特納: [78, 74, 70, 58, 48, '兩棲部隊司令', 'Richmond Kelly Turner', '1885－1961', '指揮瓜達康納爾、塔拉瓦、塞班到硫磺島的登陸艦隊，兩棲作戰的方法就在這些海灘上一步步改進。'],
    范德格里夫特: [80, 78, 66, 58, 72, '陸戰隊第一師師長', 'Alexander Vandegrift', '1887－1973', '率陸戰隊登上瓜達康納爾，在補給不足、疫病流行的情況下守住了機場。'],
    麥克阿瑟: [84, 70, 76, 76, 86, '西南太平洋戰區司令', 'Douglas MacArthur', '1880－1964', '1942 年 3 月奉命離開菲律賓時說：「我會回來。」之後從澳洲沿新幾內亞反攻，1945 年在東京灣主持受降。'],
    克魯格: [78, 64, 70, 56, 56, '第六軍團司令', 'Walter Krueger', '1881－1967', '普魯士出生、從列兵升到上將的老將，作風謹慎，指揮新幾內亞到呂宋的登陸作戰。'],
    金凱德: [78, 70, 70, 58, 60, '第七艦隊司令', 'Thomas Kinkaid', '1888－1972', '先在阿留申收復島嶼，後指揮第七艦隊護送麥克阿瑟重返菲律賓，在蘇里高海峽取得勝利。'],
    羅徹福特: [40, 30, 95, 58, 46, '密碼情報站主任', 'Joseph Rochefort', '1900－1976', '在珍珠港的地下室率領密碼破譯小組，判斷出日軍的下一個目標「AF」就是中途島。功勞直到身後才獲正式表揚。'],
    杜立德: [70, 86, 76, 58, 80, '陸軍航空隊將領', 'James Doolittle', '1896－1993', '1942 年 4 月率十六架轟炸機從航艦起飛空襲東京，多數機組迫降中國，獲當地軍民捨命相救。'],
    李梅: [74, 78, 74, 50, 48, '第二十一轟炸機司令部司令', 'Curtis LeMay', '1906－1990', '改用夜間低空燃燒彈轟炸日本城市的指揮官。1945 年 3 月東京一夜之間約有十萬人喪生，做法至今備受爭議。'],
    柯廷: [48, 25, 72, 84, 80, '澳洲總理', 'John Curtin', '1885－1945', '1941 年底公開表示澳洲將轉向美國尋求支援，並堅持把澳洲部隊調回本土防衛，戰爭結束前夕病逝。'],
    布拉梅: [74, 58, 70, 62, 48, '澳洲軍總司令', 'Thomas Blamey', '1884－1951', '澳洲軍總司令，在新幾內亞指揮科科達小徑與之後的反攻，與部下、盟友時有摩擦。'],
    莫斯黑德: [82, 74, 70, 54, 68, '澳洲第二軍軍長', 'Leslie Morshead', '1889－1959', '教師出身，曾率澳洲第九師死守圖卜魯格，回到太平洋後指揮新幾內亞與婆羅洲的作戰。'],
    東條英機: [56, 46, 58, 74, 50, '日本首相', '東條英機', '1884－1948', '陸軍出身的首相，在他任內日本對美英開戰。塞班失守後下台，戰後經遠東國際軍事法庭判處死刑。'],
    小磯國昭: [54, 48, 54, 66, 46, '日本首相', '小磯國昭', '1880－1950', '接替東條出任首相，卻無法掌握軍方，戰局持續惡化，1945 年 4 月總辭。戰後被判無期徒刑。'],
    鈴木貫太郎: [66, 56, 78, 78, 72, '日本首相', '鈴木貫太郎', '1868－1948', '年近八十的退役海軍大將。出任首相後，在主戰派的壓力下設法結束了戰爭。'],
    山本五十六: [88, 62, 88, 70, 86, '聯合艦隊司令長官', '山本五十六', '1884－1943', '開戰前反對與美國為敵，奉命後卻策劃了偷襲珍珠港。中途島失利後，1943 年座機在布干維爾上空遭擊落。'],
    南雲忠一: [72, 64, 54, 48, 58, '第一航空艦隊司令', '南雲忠一', '1887－1944', '指揮珍珠港與中途島的航艦部隊，本行其實是水雷戰。中途島一戰失去四艘航艦，1944 年在塞班自盡。'],
    山口多聞: [82, 84, 80, 54, 74, '第二航空戰隊司令', '山口多聞', '1892－1942', '中途島海戰時主張立刻出擊。三艘友艦起火後，以僅存的飛龍號反擊，最後與艦同沉。'],
    近藤信竹: [72, 64, 62, 58, 58, '第二艦隊司令', '近藤信竹', '1886－1953', '指揮南方作戰的艦隊，之後多次率艦與美軍在瓜達康納爾海域夜戰。'],
    井上成美: [68, 46, 82, 80, 58, '第四艦隊司令', '井上成美', '1889－1975', '主張航空優先、反對與德義結盟的海軍將領。珊瑚海海戰後調任海軍學校校長，戰爭末期為終戰奔走。'],
    古賀峯一: [70, 54, 66, 64, 60, '聯合艦隊司令長官', '古賀峯一', '1885－1944', '山本死後接任聯合艦隊司令長官，1944 年 3 月座機在風暴中失蹤，隨身的作戰計畫落入盟軍手中。'],
    小澤治三郎: [80, 70, 80, 56, 66, '第一機動艦隊司令', '小澤治三郎', '1886－1966', '較早主張把航艦集中使用的將領。菲律賓海海戰慘敗，雷伊泰灣又奉命以空的航艦當誘餌。'],
    栗田健男: [68, 62, 58, 50, 56, '第二艦隊司令', '栗田健男', '1889－1977', '雷伊泰灣海戰中率主力艦隊穿過海峽，卻在即將得手時掉頭離去，原因至今仍有爭論。'],
    今村均: [78, 60, 74, 78, 74, '第八方面軍司令官', '今村均', '1886－1968', '佔領荷屬東印度後駐守拉包爾，率部開墾自給直到終戰。戰後因部下虐待戰俘服刑，主動要求與部下關在一起。'],
    山下奉文: [82, 80, 70, 58, 66, '第十四方面軍司令官', '山下奉文', '1885－1946', '1942 年攻下新加坡，1944 年調往菲律賓。佔領期間部隊殺害平民，戰後在馬尼拉受審處死。'],
    栗林忠道: [86, 68, 84, 60, 72, '小笠原兵團長', '栗林忠道', '1891－1945', '曾駐在美國，深知對手的國力。在硫磺島放棄灘頭決戰，改挖地道長期抵抗，最後戰死。'],
    豐田副武: [68, 52, 64, 60, 54, '聯合艦隊司令長官', '豐田副武', '1885－1957', '1944 年 5 月接任聯合艦隊司令長官，下令在菲律賓海、雷伊泰灣決戰，又派大和號前往沖繩。戰後受審，獲判無罪。'],
    八原博通: [66, 46, 86, 62, 48, '第三十二軍高級參謀', '八原博通', '1902－1981', '沖繩守軍的作戰參謀，主張放棄灘頭、長期抵抗，反對正面反攻。戰役後生還，晚年寫下回憶錄。'],
    島田叡: [40, 20, 66, 82, 78, '沖繩縣知事', '島田叡', '1901－1945', '1945 年 1 月，在別人都不願意去的時候赴任沖繩。設法疏散居民、籌措糧食，也協助軍方動員，今日評價不一。六月在島南失蹤。'],
    巴克納: [74, 66, 60, 60, 62, '第十軍團司令', 'Simon Bolivar Buckner Jr.', '1886－1945', '沖繩地面部隊的總指揮，選擇從正面攻打首里防線。1945 年 6 月 18 日，戰役結束前幾天，在前線中彈身亡。'],
    霍蘭德史密斯: [80, 72, 72, 52, 60, '太平洋艦隊陸戰隊司令', 'Holland M. Smith', '1882－1967', '人稱「狂嘯」的陸戰隊將領，美國兩棲作戰的推手。硫磺島登陸前，一再要求海軍把砲擊的天數加長。'],
    牛島滿: [80, 62, 70, 58, 66, '第三十二軍司令官', '牛島滿', '1887－1945', '沖繩守軍司令。戰役歷時近三個月，當地平民約有四分之一喪生，他最後在洞窟中自盡。'],
  };
  const PEOPLE = TK.PEOPLE;
  for (const [n, [a, b, c, d, e, t, en, life, bio]] of Object.entries(P)) {
    if (PEOPLE.STATS[n]) continue; // 歐洲劇本已經有的人（例：羅斯福、杜魯門）沿用
    PEOPLE.STATS[n] = [a, b, c, d, e]; PEOPLE.title[n] = t; TK.BIOS[n] = { zi: en, home: '', life, bio, tale: '' };
  }
  for (const n of ['羅斯福', '杜魯門', '柯廷', '羅徹福特', '島田叡']) if (!PEOPLE.civil.includes(n)) PEOPLE.civil.push(n);
  const A = PEOPLE.aptitude = PEOPLE.aptitude || {}, apt = (list, o) => list.split(' ').forEach((n) => { A[n] = A[n] || Object.assign({}, o); });
  apt('尼米茲 史普魯恩斯 山口多聞 密契爾 小澤治三郎 山本五十六', { navy: 'S', air: 'S', inf: 'C' });
  apt('海爾賽 弗萊徹 金恩 南雲忠一 古賀峯一 井上成美 金凱德', { navy: 'S', air: 'A', inf: 'C' });
  apt('近藤信竹 栗田健男 豐田副武', { navy: 'S', inf: 'C' });
  apt('特納 范德格里夫特 霍蘭德史密斯', { navy: 'A', inf: 'A' });
  apt('麥克阿瑟 克魯格 布拉梅 莫斯黑德 今村均 山下奉文', { navy: 'B', inf: 'A' });
  apt('杜立德 李梅', { air: 'S', inf: 'C' });
  apt('栗林忠道 牛島滿 八原博通 巴克納', { inf: 'S', art: 'A' });

  // ---------- 事件 ----------
  const N = '', fleet = { inf: 0.2, navy: 0.45, air: 0.35 }, landing = { inf: 0.6, navy: 0.25, air: 0.15 };
  const EVENTS = [
    { id: 'pac_open', title: '半年之後', scene: 'pac_ocean', cond: { from: [1942, 5], until: [1942, 5], fighting: ['japan', 'usa'] }, effects: [],
      lines: [[N, '1941 年 12 月，日軍偷襲珍珠港，隨後佔領菲律賓、馬來亞與荷屬東印度。巴丹投降的美菲戰俘在押送途中大批死去，新加坡也有許多平民遭到殺害。'],
        [N, '1942 年 4 月，十六架美國轟炸機從航空母艦起飛，空襲東京。損害不大，日本軍方卻大受震動。'], ['山本五十六', '只要美國的航空母艦還在，本土就不得安寧。必須把它們引出來。'], ['尼米茲', '我們手上的航艦屈指可數。每一艘，都要用在最要緊的地方。']] },
    { id: 'pac_direction', title: '南進還是東進', scene: 'pac_tokyo', chooser: 'japan', aiChoice: 0, cond: { from: [1942, 5], until: [1942, 5], player: 'japan' },
      lines: [['井上成美', '拿下莫士比港，就能切斷美國與澳洲的聯絡。請撥航艦支援南方。'], ['山本五十六', '真正要緊的是中途島。但兩邊同時動手，兵力就會分散。']],
      choices: [
        { label: '分兵支援南方', desc: '拉包爾增兵 15000（含海軍、飛機）', effects: [{ do: 'troops', faction: 'japan', city: '拉包爾', amount: 15000, mix: landing }], lines: [['井上成美', '登陸船團已經在拉包爾集結，目標是莫士比港。']] },
        { label: '全力準備中途島', desc: '東京增兵 15000（海軍、飛機為主）', effects: [{ do: 'troops', faction: 'japan', city: '東京', amount: 15000, mix: fleet }], lines: [['山本五十六', '那麼，把所有的航艦都帶上。']] },
      ] },
    { id: 'pac_coral', title: '珊瑚海海戰', scene: 'pac_carrier', cond: { from: [1942, 5], until: [1942, 7], fighting: ['japan', 'usa', 'australia'], owner: { 莫士比港: 'australia', 拉包爾: 'japan', 努美亞: 'usa' } },
      effects: [{ do: 'lose', faction: 'japan', city: '拉包爾', ratio: 0.15 }, { do: 'lose', faction: 'usa', city: '努美亞', ratio: 0.15 }, { do: 'morale', faction: 'australia', mult: 1.03 }],
      lines: [['弗萊徹', '敵艦在一百多浬外。這一仗，雙方的軍艦恐怕自始至終都看不到彼此。'], [N, '這是史上第一場完全由艦載機進行的海戰。美國失去列星頓號，日本失去一艘輕型航艦，另一艘重傷。'], ['麥克阿瑟', '進攻莫士比港的船團掉頭了。澳洲可以喘一口氣。']] },
    { id: 'pac_af', title: 'AF 缺水', scene: 'pac_code', chooser: 'usa', aiChoice: 0, cond: { from: [1942, 5], until: [1942, 6], fighting: ['japan', 'usa'], owner: { 中途島: 'usa' }, active: ['羅徹福特', '尼米茲'] },
      lines: [['羅徹福特', '日軍的下一個目標代號是「AF」。我讓中途島用明碼發電，說島上的淡水機故障了。'], ['羅徹福特', '兩天後，日軍電報裡出現了這一句：「AF 缺乏淡水。」'], ['尼米茲', '華盛頓有人認為他們要打的是夏威夷，甚至西岸。你有把握嗎？']],
      choices: [
        { label: '相信破譯，在中途島設伏', desc: '中途島增兵 16000（海軍、飛機為主）', effects: [{ do: 'flag', name: 'ambush' }, { do: 'troops', faction: 'usa', city: '中途島', amount: 16000, mix: fleet }], lines: [['尼米茲', '把約克鎮號修到能出海就好，給你們三天。艦隊在中途島東北方等他們。']] },
        { label: '穩妥起見，守住夏威夷', desc: '珍珠港增兵 16000（海軍、飛機為主）', effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 16000, mix: fleet }], lines: [['尼米茲', '中途島只能靠自己撐住了。艦隊留在珍珠港。']] },
      ] },
    { id: 'pac_nagumo', title: '決定性的五分鐘', scene: 'pac_carrier', chooser: 'japan', aiChoice: 0, cond: { from: [1942, 6], until: [1942, 8], after: ['pac_af'], fighting: ['japan', 'usa'], owner: { 中途島: 'usa', 吳: 'japan' }, active: ['南雲忠一', '山口多聞'] },
      lines: [[N, '6 月 4 日清晨，南雲艦隊空襲中途島。飛機正在換裝炸彈，準備再次攻島，偵察機卻傳來消息：東北方發現美國航艦。'], ['山口多聞', '應該立刻出擊！帶著炸彈去也行。'], ['南雲忠一', '沒有戰鬥機護航，又沒有魚雷……第一波攻擊隊也快沒油了。']],
      choices: [
        { label: '先收容飛機，換裝魚雷', desc: '史實的選擇：甲板上滿是油管與彈藥，艦隊重創', effects: [{ do: 'flag', name: 'midway_lost' }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.4 }, { do: 'lose', faction: 'usa', city: '中途島', ratio: 0.1 }, { do: 'morale', faction: 'japan', mult: 0.94 }, { do: 'morale', faction: 'usa', mult: 1.04 }], lines: [[N, '十點二十分左右，美軍俯衝轟炸機從雲層中落下。五分鐘內，赤城、加賀、蒼龍三艘航空母艦陷入火海。']] },
        { label: '立即以現有炸彈出擊', desc: '雙方都有重大損失', effects: [{ do: 'lose', faction: 'japan', city: '吳', ratio: 0.25 }, { do: 'lose', faction: 'usa', city: '中途島', ratio: 0.3 }], lines: [['山口多聞', '全機出動！'], [N, '兩邊的攻擊隊在空中交錯而過。海面上，雙方的航艦都冒起了黑煙。']] },
        { label: '向西北撤退，重整隊形', desc: '損失輕微，但士氣下降', effects: [{ do: 'lose', faction: 'japan', city: '吳', ratio: 0.08 }, { do: 'morale', faction: 'japan', mult: 0.97 }], lines: [['南雲忠一', '先脫離接觸，保住航艦。'], ['山口多聞', '……機會不會等人。']] },
      ] },
    { id: 'pac_hiryu', title: '飛龍號', scene: 'pac_burning', cond: { from: [1942, 6], until: [1942, 9], flags: ['midway_lost'], active: ['山口多聞'] }, effects: [{ do: 'lose', faction: 'usa', city: '中途島', ratio: 0.1 }, { do: 'die', general: '山口多聞' }],
      lines: [['山口多聞', '三艘友艦都在燃燒，只剩我們了。所有還能飛的，跟我一起反擊。'], [N, '飛龍號的飛機重創約克鎮號，自己也在傍晚中彈起火。山口多聞拒絕離艦。'], ['史普魯恩斯', '不要追得太遠。今天，我們已經做到該做的事。'], [N, '日本失去四艘主力航艦與大批熟練的機組人員，太平洋的攻守之勢從此逆轉。']] },
    { id: 'pac_guadal', title: '瞭望台行動', scene: 'pac_jungle', chooser: 'usa', aiChoice: 0, cond: { from: [1942, 8], until: [1942, 11], fighting: ['japan', 'usa'], owner: { 瓜達康納爾: 'japan' } },
      lines: [['金恩', '日軍在瓜達康納爾修建機場。一旦完工，通往澳洲的航線就在他們的航程之內。'], ['范德格里夫特', '船艦不夠，地圖是舊的，糧食只有預定的一半。不過，我們可以上岸。']],
      choices: [
        { label: '立刻登陸', desc: '努美亞增兵 22000（含海軍）', effects: [{ do: 'troops', faction: 'usa', city: '努美亞', amount: 22000, mix: landing }], lines: [['范德格里夫特', '陸戰隊會守住那座機場，不管要多久。']] },
        { label: '先鞏固夏威夷', desc: '珍珠港增兵 16000、金 +1500', effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 16000, mix: fleet }, { do: 'gold', faction: 'usa', amount: 1500 }], lines: [['金恩', '……那我們就得在更南邊的地方迎戰他們。']] },
      ] },
    { id: 'pac_express', title: '東京快車', scene: 'pac_jungle', chooser: 'japan', aiChoice: 0, cond: { from: [1942, 9], until: [1943, 2], fighting: ['japan', 'usa'], owner: { 瓜達康納爾: 'usa', 拉包爾: 'japan' } },
      lines: [[N, '日軍驅逐艦趁夜把部隊與米糧送上瓜達康納爾，美軍稱它為「東京快車」。島上的士兵大批死於飢餓與瘧疾，管那裡叫「餓島」。'], ['今村均', '再送人上去，也沒有東西可以給他們吃。']],
      choices: [
        { label: '繼續增援奪島', desc: '拉包爾增兵 16000，全國民心 −4', effects: [{ do: 'troops', faction: 'japan', city: '拉包爾', amount: 16000, mix: landing }, { do: 'order', faction: 'japan', amount: -4 }], lines: [['近藤信竹', '艦隊今晚再走一趟。']] },
        { label: '放棄該島，鞏固後方', desc: '特魯克增兵 10000（海軍、飛機為主）', effects: [{ do: 'troops', faction: 'japan', city: '特魯克', amount: 10000, mix: fleet }], lines: [['今村均', '把還活著的人接回來。']] },
      ] },
    { id: 'pac_kokoda', title: '科科達小徑', scene: 'pac_jungle', cond: { from: [1942, 9], until: [1942, 12], fighting: ['japan', 'australia'], owner: { 莫士比港: 'australia' } }, effects: [{ do: 'troops', faction: 'australia', city: '莫士比港', amount: 8000, mix: { inf: 0.8, art: 0.1, air: 0.1 } }],
      lines: [[N, '新幾內亞的山徑又陡又滑，澳洲士兵在雨中一步步後退，又一步步打回去。'], ['莫斯黑德', '抬擔架的是當地的巴布亞人。沒有他們，許多傷兵回不了家。']] },
    { id: 'pac_bismarck', title: '俾斯麥海', scene: 'pac_burning', cond: { from: [1943, 3], until: [1943, 5], fighting: ['japan', 'usa'], owner: { 拉包爾: 'japan', 莫士比港: 'australia' } }, effects: [{ do: 'lose', faction: 'japan', city: '拉包爾', ratio: 0.18 }],
      lines: [[N, '日軍運輸船團從拉包爾駛向新幾內亞，八艘運輸艦全數被盟軍飛機炸沉。'], ['今村均', '從今以後，白天不能再派船了。']] },
    { id: 'pac_yamamoto', title: '前線視察', scene: 'pac_airfield', chooser: 'japan', aiChoice: 0, cond: { from: [1943, 4], until: [1943, 6], fighting: ['japan', 'usa'], owner: { 拉包爾: 'japan' }, active: ['山本五十六'] },
      lines: [['山本五十六', '我想到布干維爾看看飛行員們。行程已經用電報通知各基地。'], [N, '這份電報，美軍也讀到了。']],
      choices: [
        { label: '照行程出發', desc: '史實的選擇：座機遭攔截，士氣下降', effects: [{ do: 'die', general: '山本五十六' }, { do: 'morale', faction: 'japan', mult: 0.96 }, { do: 'strategist', faction: 'japan', general: '古賀峯一' }], lines: [[N, '十多架美軍戰鬥機飛了四百多浬，分秒不差地等在航線上。山本的座機墜入叢林。'], ['古賀峯一', '聯合艦隊，由我接任。']] },
        { label: '取消行程，改換密碼', desc: '全國民心 −3', effects: [{ do: 'order', faction: 'japan', amount: -3 }], lines: [['山本五十六', '也好。這份電報……總覺得走得太遠了。']] },
      ] },
    { id: 'pac_essex', title: '造船廠的浪潮', scene: 'pac_harbor', cond: { from: [1943, 6], until: [1943, 9], fighting: ['japan', 'usa'] }, effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 18000, mix: fleet }],
      lines: [['羅斯福', '新的航空母艦，一艘接一艘從船塢下水。'], ['尼米茲', '去年我手上只有三艘。現在，我得想想該把它們停在哪裡。']] },
    { id: 'pac_zone', title: '絕對國防圈', scene: 'pac_tokyo', chooser: 'japan', aiChoice: 0, cond: { from: [1943, 9], until: [1943, 12], fighting: ['japan', 'usa'], owner: { 塞班: 'japan' }, active: ['東條英機'] },
      lines: [['東條英機', '戰線太長了。千島、小笠原、馬里亞納、新幾內亞西部，這一線絕對不能後退。'], [N, '那麼，線外的守軍怎麼辦？會議上沒有人回答。']],
      choices: [
        { label: '收縮防線', desc: '塞班增兵 14000、硫磺島增兵 10000', effects: [{ do: 'troops', faction: 'japan', city: '塞班', amount: 14000, mix: { inf: 0.6, art: 0.2, air: 0.2 } }, { do: 'troops', faction: 'japan', city: '硫磺島', amount: 10000, mix: { inf: 0.7, art: 0.3 } }], lines: [['東條英機', '其他各島……自行持久作戰。']] },
        { label: '集中艦隊尋求決戰', desc: '特魯克增兵 22000（海軍、飛機為主）', effects: [{ do: 'troops', faction: 'japan', city: '特魯克', amount: 22000, mix: fleet }], lines: [['東條英機', '把飛行員都調上去，訓練時間縮短也在所不惜。']] },
      ] },
    { id: 'pac_tarawa', title: '塔拉瓦', scene: 'pac_beach', cond: { from: [1943, 11], until: [1944, 1], fighting: ['japan', 'usa'], active: ['特納'] }, effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 12000, mix: landing }],
      lines: [[N, '登陸艇擱在珊瑚礁上，陸戰隊員在齊胸的海水裡走了好幾百公尺。七十六小時，一千名美軍與四千多名守軍、勞工死在一座小島上。'], ['特納', '潮汐、火力、登陸車，樣樣都要重新來過。下一座島，不能再這樣打。']] },
    { id: 'pac_truk', title: '冰雹行動', scene: 'pac_harbor', cond: { from: [1944, 2], until: [1944, 4], fighting: ['japan', 'usa'], owner: { 特魯克: 'japan' }, active: ['密契爾'] }, effects: [{ do: 'lose', faction: 'japan', city: '特魯克', ratio: 0.3 }],
      lines: [['密契爾', '特魯克號稱太平洋的直布羅陀。天亮就知道是不是了。'], [N, '兩天的空襲擊沉四十多艘船。美軍沒有登陸，直接繞過這座基地，這種打法叫作「跳島」。']] },
    { id: 'pac_philsea', title: '菲律賓海海戰', scene: 'pac_carrier', cond: { from: [1944, 6], until: [1944, 8], fighting: ['japan', 'usa'], active: ['小澤治三郎', '密契爾'] }, effects: [{ do: 'lose', faction: 'japan', city: '塞班', ratio: 0.2 }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.2 }, { do: 'morale', faction: 'japan', mult: 0.96 }],
      lines: [['小澤治三郎', '飛行員多半只受過幾個月的訓練。我知道，他們自己也知道。'], [N, '日軍損失約六百架飛機與三艘航艦，美軍飛行員把那天的空戰叫作「火雞大獵殺」。'], ['密契爾', '天黑了，他們還在往回飛。把燈全部打開，讓孩子們看得到家。']] },
    { id: 'pac_tojo', title: '東條下台', scene: 'pac_cabinet', cond: { from: [1944, 7], owner: { 塞班: 'usa' }, fighting: ['japan'], active: ['東條英機'] }, effects: [{ do: 'ruler', faction: 'japan', heir: '小磯國昭', why: '塞班失守，東條內閣總辭，由小磯國昭組閣。' }, { do: 'order', faction: 'japan', amount: -5 }],
      lines: [[N, '塞班失守，日本本土進入新型轟炸機的航程。島上許多平民聽信宣傳，從懸崖上跳海。'], ['東條英機', '內閣總辭。'], ['小磯國昭', '我連戰況的真相，都得向軍方一再追問。']] },
    { id: 'pac_return', title: '往哪裡去', scene: 'pac_harbor', chooser: 'usa', aiChoice: 0, cond: { from: [1944, 7], until: [1944, 10], fighting: ['japan', 'usa', 'australia'], owner: { 馬尼拉: 'japan' }, active: ['尼米茲', '麥克阿瑟', '羅斯福', '金恩'] },
      lines: [['麥克阿瑟', '我們對菲律賓人許下過承諾。美國不能繞過他們。'], ['尼米茲', '從中太平洋直取硫磺島與沖繩，更靠近日本本土。'], ['金恩', '還有第三條路：直接拿下台灣，切斷日本往南洋的油路。'], ['羅斯福', '三位，我得做個決定。']],
      choices: [
        { label: '重返菲律賓', desc: '莫士比港增兵 24000（由麥克阿瑟的盟軍指揮）', effects: [{ do: 'troops', faction: 'australia', city: '莫士比港', amount: 24000, mix: landing }], lines: [['麥克阿瑟', '我說過，我會回來。']] },
        { label: '中太平洋優先', desc: '珍珠港增兵 24000（含海軍、飛機）', effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 24000, mix: landing }], lines: [['尼米茲', '史普魯恩斯會帶隊。下一站，小笠原。']] },
        { label: '先取台灣', desc: '珍珠港增兵 16000；台灣若在日本手中，先遭空襲，守軍 −25%', effects: [{ do: 'troops', faction: 'usa', city: '珍珠港', amount: 16000, mix: landing }, { do: 'lose', faction: 'japan', city: '台灣', ratio: 0.25 }], lines: [['金恩', '計畫代號叫「堤道」。兵力和船都很吃緊，但值得一試。'], [N, '史實中，這個計畫因為後勤兵力不足而擱置，美軍改攻呂宋與沖繩。']] },
      ] },
    { id: 'pac_formosa', title: '台灣沖航空戰', scene: 'pac_airfield', chooser: 'japan', aiChoice: 0, cond: { from: [1944, 10], until: [1944, 12], fighting: ['japan', 'usa'], owner: { 台灣: 'japan' }, active: ['海爾賽'] }, effects: [{ do: 'lose', faction: 'japan', city: '台灣', ratio: 0.25 }],
      lines: [[N, '10 月 12 日起，美軍航艦機群連日空襲台灣，高雄、岡山的機場與工廠起火。日軍出動上千架次反擊，損失三百多架飛機。'], [N, '生還的飛行員報告擊沉了十一艘航空母艦。東京張燈慶祝，可是偵察機仍看見美軍艦隊在海上。']],
      choices: [
        { label: '相信大捷，發動決戰', desc: '史實的選擇：全國民心 +3；馬尼拉守軍 −15%', effects: [{ do: 'order', faction: 'japan', amount: 3 }, { do: 'lose', faction: 'japan', city: '馬尼拉', ratio: 0.15 }], lines: [['海爾賽', '第三艦隊「沉沒」的船都已經撈起來了，正高速向敵人撤退。'], [N, '美軍其實一艘船也沒有沉。日軍依據錯誤的戰果，把呂宋的部隊匆匆調往雷伊泰，許多運輸船在途中被炸沉。']] },
        { label: '先查證戰果', desc: '全國民心 −3；馬尼拉兵力不受影響', effects: [{ do: 'order', faction: 'japan', amount: -3 }], lines: [[N, '複查的結果很難看：一艘航艦也沒有擊沉。軍方不得不收回捷報，按兵不動。']] },
      ] },
    { id: 'pac_leyte', title: '雷伊泰灣', scene: 'pac_burning', cond: { from: [1944, 10], until: [1945, 1], fighting: ['japan', 'usa'], not_player: ['usa', 'japan'], active: ['栗田健男', '小澤治三郎', '海爾賽'] }, effects: [{ do: 'lose', faction: 'japan', city: '吳', ratio: 0.25 }, { do: 'lose', faction: 'japan', city: '馬尼拉', ratio: 0.15 }, { do: 'morale', faction: 'japan', mult: 0.96 }],
      lines: [['小澤治三郎', '我的航艦上幾乎沒有飛機。它們只有一個用處：把海爾賽引開。'], [N, '史上規模最大的海戰打了四天。栗田艦隊已經逼近登陸灘頭，卻忽然掉頭離去。'], [N, '日軍開始命令飛行員駕機撞擊軍艦，許多人不過二十歲上下。此後，日本再也沒有完整的艦隊。']] },
    { id: 'pac_iwo', title: '黑色的沙', scene: 'pac_volcano', cond: { from: [1945, 2], until: [1945, 4], fighting: ['japan', 'usa'], not_player: 'usa', owner: { 硫磺島: 'japan', 塞班: 'usa' }, active: ['栗林忠道', '特納'] }, effects: [{ do: 'city_add', city: '硫磺島', field: 'defense', amount: 150 }, { do: 'troops', faction: 'usa', city: '塞班', amount: 14000, mix: landing }],
      lines: [['栗林忠道', '不在灘頭決戰，也不許衝鋒。守在地道裡，讓他們為每一寸土地花時間。'], ['特納', '砲擊了三天，島上看起來什麼都沒有。那才讓人擔心。']] },
    // ---- 太平洋後期的抉擇（#72）：只給玩家；電腦照史實走（pac_leyte、pac_iwo、pac_okinawa）----
    { id: 'pac_halsey', title: '北方的航艦', scene: 'pac_carrier', chooser: 'usa', aiChoice: 0, cond: { from: [1944, 10], until: [1944, 12], player: 'usa', fighting: ['japan', 'usa'], owner: { 馬尼拉: 'japan' }, active: ['栗田健男', '小澤治三郎', '海爾賽'] }, effects: [],
      lines: [[N, '麥克阿瑟的部隊登上雷伊泰島。日本艦隊傾巢而出，從三個方向朝灘頭駛來。'], [N, '10 月 24 日，艦載機在錫布延海炸沉了巨艦武藏號，中央的敵艦掉頭向西。傍晚，北方發現了日本航艦。'], ['海爾賽', '他們最後的航艦就在那裡。錯過今晚，這場戰爭又要多打一年。']],
      choices: [
        { label: '全軍北上，追擊航艦', desc: '史實的選擇：吳的艦隊 −35%；海峽無人看守，塞班的美軍 −8%', effects: [{ do: 'lose', faction: 'japan', city: '吳', ratio: 0.35 }, { do: 'lose', faction: 'usa', city: '塞班', ratio: 0.08 }, { do: 'morale', faction: 'japan', mult: 0.96 }], lines: [[N, '六十多艘軍艦連夜北上，海峽口一艘船也沒有留下。天亮時，日本的戰艦出現在護航航艦面前。'], ['金凱德', '第三十四特遣艦隊在哪裡？'], [N, '幾艘驅逐艦迎著戰艦衝上去，為登陸船團爭取了時間。北方的四艘日本航艦，也在這一天全部沉沒。']] },
        { label: '留下戰艦，守住海峽', desc: '馬尼拉守軍 −20%、吳的艦隊 −20%；美軍沒有損失', effects: [{ do: 'lose', faction: 'japan', city: '馬尼拉', ratio: 0.2 }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.2 }, { do: 'morale', faction: 'japan', mult: 0.96 }], lines: [['海爾賽', '航艦跟我走。戰艦留下來，把門看好。'], [N, '半夜，日本艦隊排成一列駛出海峽，迎面撞上等在外面的戰艦。北方的航艦，有兩艘趁亂脫身。（此為假想情節）']] },
      ] },
    { id: 'pac_kurita', title: '灣口', scene: 'pac_burning', chooser: 'japan', aiChoice: 0, cond: { from: [1944, 10], until: [1944, 12], player: 'japan', fighting: ['japan', 'usa'], owner: { 馬尼拉: 'japan' }, active: ['栗田健男', '小澤治三郎', '海爾賽'] }, effects: [{ do: 'arrive', faction: 'japan', general: '豐田副武', city: '東京' }],
      lines: [[N, '美軍登上雷伊泰島。聯合艦隊把剩下的船分成幾路，要衝進灣裡摧毀登陸船團。'], [N, '前兩天，旗艦愛宕、巨艦武藏先後沉沒。10 月 25 日早晨，栗田艦隊穿過海峽，在薩馬島外撞見一群美國航艦，追了兩個多小時。'], ['栗田健男', '隊形散了，油也不多了。灣口就在前面。']],
      choices: [
        { label: '掉頭，去找北方的敵艦', desc: '史實的選擇：吳的艦隊 −25%、馬尼拉守軍 −15%', effects: [{ do: 'lose', faction: 'japan', city: '吳', ratio: 0.25 }, { do: 'lose', faction: 'japan', city: '馬尼拉', ratio: 0.15 }, { do: 'morale', faction: 'japan', mult: 0.96 }], lines: [[N, '艦隊轉向北方，什麼也沒有找到，當天夜裡從原路離開。小澤的航艦當作誘餌，已經全部沉沒。'], [N, '同一天，日軍開始命令飛行員駕機撞擊軍艦，許多人不過二十歲上下。']] },
        { label: '衝進雷伊泰灣', desc: '荷蘭迪亞的盟軍 −25%；吳的艦隊 −45%、馬尼拉守軍 −5%', effects: [{ do: 'lose', faction: 'australia', city: '荷蘭迪亞', ratio: 0.25 }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.45 }, { do: 'lose', faction: 'japan', city: '馬尼拉', ratio: 0.05 }, { do: 'morale', faction: 'japan', mult: 0.94 }], lines: [[N, '艦隊衝進灣裡，砲彈落在灘頭和還沒離開的運輸船之間。等在另一側的老戰艦與數百架飛機，隨即圍了上來。'], [N, '沒有幾艘船回得去。（此為假想情節）']] },
      ] },
    { id: 'pac_iwo_us', title: '三天，還是十天', scene: 'pac_volcano', chooser: 'usa', aiChoice: 0, cond: { from: [1945, 1], until: [1945, 4], player: 'usa', fighting: ['japan', 'usa'], owner: { 硫磺島: 'japan', 塞班: 'usa' }, active: ['栗林忠道', '特納'] }, effects: [{ do: 'arrive', faction: 'usa', general: '霍蘭德史密斯', city: '塞班' }, { do: 'troops', faction: 'usa', city: '塞班', amount: 14000, mix: landing }],
      lines: [[N, '下一個目標是硫磺島，一座八公里長、冒著硫磺煙的小島，正好在塞班與東京的半路上。'], ['霍蘭德史密斯', '給我十天的艦砲。少一天，就多一批孩子死在沙灘上。'], ['特納', '沖繩的日期已經排定。彈藥和船，沒辦法在這裡停那麼久。']],
      choices: [
        { label: '砲擊三天就登陸', desc: '史實的選擇：硫磺島守軍 −10%、工事 −120；沖繩的作戰照原定日期', effects: [{ do: 'lose', faction: 'japan', city: '硫磺島', ratio: 0.1 }, { do: 'city_add', city: '硫磺島', field: 'defense', amount: -120 }], lines: [[N, '頭幾批人上岸時，島上幾乎沒有還擊。等海灘擠滿了人，砲火才從山上和地底同時落下。'], ['霍蘭德史密斯', '守在這裡的這位將軍，是個聰明的傢伙。']] },
        { label: '堅持砲擊十天', desc: '硫磺島守軍 −18%、工事 −260；沖繩守軍多了時間，兵力 +6000、工事 +80', effects: [{ do: 'lose', faction: 'japan', city: '硫磺島', ratio: 0.18 }, { do: 'city_add', city: '硫磺島', field: 'defense', amount: -260 }, { do: 'troops', faction: 'japan', city: '沖繩', amount: 6000 }, { do: 'city_add', city: '沖繩', field: 'defense', amount: 80 }], lines: [['特納', '十天。之後的每一個日期，都得往後挪。'], [N, '戰艦輪流靠近，一個一個敲掉露出來的砲位。更深的地道裡，人還活著。（此為假想情節）']] },
      ] },
    { id: 'pac_iwo_jp', title: '沙灘與地道', scene: 'pac_volcano', chooser: 'japan', aiChoice: 0, cond: { from: [1944, 11], until: [1945, 1], player: 'japan', fighting: ['japan', 'usa'], owner: { 硫磺島: 'japan', 塞班: 'usa' }, active: ['栗林忠道'] }, effects: [],
      lines: [[N, '塞班失守後，下一個輪到誰，地圖上看得很清楚。硫磺島沒有河，守軍喝的是接來的雨水。'], ['栗林忠道', '我在美國住過。他們的工廠，我親眼看過。這座島守不住，只能讓他們晚一點拿到。']],
      choices: [
        { label: '放棄灘頭，挖地道', desc: '史實的選擇：硫磺島工事 +200、兵力 +3000', effects: [{ do: 'city_add', city: '硫磺島', field: 'defense', amount: 200 }, { do: 'troops', faction: 'japan', city: '硫磺島', amount: 3000, mix: { inf: 0.7, art: 0.3 } }], lines: [[N, '地底溫度超過攝氏四十度，每個人只能挖幾分鐘就得換班。幾個月後，地道連成十幾公里。'], ['栗林忠道', '不許衝鋒，不許輕易去死。活著，才拖得住時間。']] },
        { label: '在沙灘上決戰', desc: '硫磺島兵力 +7000、工事 −60；塞班的美軍 −6%', effects: [{ do: 'troops', faction: 'japan', city: '硫磺島', amount: 7000, mix: { inf: 0.7, art: 0.3 } }, { do: 'city_add', city: '硫磺島', field: 'defense', amount: -60 }, { do: 'lose', faction: 'usa', city: '塞班', ratio: 0.06 }], lines: [[N, '水泥和火砲都送到了灘頭，一排碉堡對著大海。'], ['栗林忠道', '在塞班，這樣的碉堡撐了幾天？（此為假想情節）']] },
      ] },
    { id: 'pac_okinawa', title: '鐵的暴風', scene: 'pac_beach', cond: { from: [1945, 4], until: [1945, 6], fighting: ['japan', 'usa'], not_player: ['usa', 'japan'], owner: { 沖繩: 'japan', 塞班: 'usa' } }, effects: [{ do: 'troops', faction: 'usa', city: '塞班', amount: 16000, mix: landing }, { do: 'lose', faction: 'japan', city: '沖繩', ratio: 0.18 }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.1 }],
      lines: [[N, '4 月 1 日，美軍登上沖繩。巨艦大和號只帶著單程的指望出港，還沒看見島就沉了。'], [N, '島上的人把那三個月叫作「鐵的暴風」。每四個居民，大約有一個沒有活下來。']] },
    { id: 'pac_shuri', title: '首里的山', scene: 'pac_jungle', chooser: 'usa', aiChoice: 0, cond: { from: [1945, 4], until: [1945, 7], player: 'usa', fighting: ['japan', 'usa'], owner: { 沖繩: 'japan', 塞班: 'usa' } }, effects: [{ do: 'arrive', faction: 'usa', general: '巴克納', city: '塞班' }, { do: 'troops', faction: 'usa', city: '塞班', amount: 16000, mix: landing }, { do: 'lose', faction: 'japan', city: '吳', ratio: 0.1 }],
      lines: [[N, '4 月 1 日，登陸沖繩幾乎沒有遇到抵抗，兩座機場當天到手。往南走了一個星期，才撞上真正的防線。'], [N, '海上，自殺飛機一波接一波。巨艦大和號出港的第二天，就沉在九州外海。'], ['巴克納', '他們躲在山的背面。只能一座一座，用火和炸藥清過去。']],
      choices: [
        { label: '從正面突破', desc: '史實的選擇：沖繩守軍 −20%、工事 −150；塞班待命的部隊 −4%', effects: [{ do: 'lose', faction: 'japan', city: '沖繩', ratio: 0.2 }, { do: 'city_add', city: '沖繩', field: 'defense', amount: -150 }, { do: 'lose', faction: 'usa', city: '塞班', ratio: 0.04 }], lines: [[N, '五月的大雨把山谷變成泥沼。同一座小山，有人爬上去過十幾次。'], ['巴克納', '這是一場礦工打的仗。']] },
        { label: '在南岸再登陸一次', desc: '沖繩守軍 −32%、工事 −60；塞班待命的部隊 −10%', effects: [{ do: 'lose', faction: 'japan', city: '沖繩', ratio: 0.32 }, { do: 'city_add', city: '沖繩', field: 'defense', amount: -60 }, { do: 'lose', faction: 'usa', city: '塞班', ratio: 0.1 }], lines: [['巴克納', '灘頭很窄，後面全是山崖。……好，去試。'], [N, '陸戰隊在首里背後上了岸，補給跟得很吃力，但守軍也得回過頭來。（此為假想情節）']] },
      ] },
    { id: 'pac_shuri_jp', title: '首里之後', scene: 'pac_ruin', chooser: 'japan', aiChoice: 0, cond: { from: [1945, 5], until: [1945, 7], player: 'japan', fighting: ['japan', 'usa'], owner: { 沖繩: 'japan', 塞班: 'usa' }, active: ['牛島滿'] }, effects: [{ do: 'arrive', faction: 'japan', general: '八原博通', city: '沖繩' }, { do: 'arrive', faction: 'japan', general: '島田叡', city: '沖繩' }, { do: 'troops', faction: 'usa', city: '塞班', amount: 24000, mix: landing }],
      lines: [[N, '美軍登陸沖繩兩個月了。大和號沒有抵達就沉了，五月初的反攻也失敗了，又少了幾千人。'], [N, '首里城下的防線快要守不住。島的南端是最後的退路，那裡的洞窟裡，擠滿了逃難的居民。'], ['島田叡', '司令官，請不要把戰場帶到他們那裡去。']],
      choices: [
        { label: '退到南端，繼續拖延', desc: '史實的選擇：沖繩守軍 −15%、工事 +60；沖繩民心 −25', effects: [{ do: 'lose', faction: 'japan', city: '沖繩', ratio: 0.15 }, { do: 'city_add', city: '沖繩', field: 'defense', amount: 60 }, { do: 'city_add', city: '沖繩', field: 'order', amount: -25 }], lines: [[N, '部隊冒著大雨南下，路上全是士兵、傷患和居民。要居民避往東邊半島的通知，多半沒有送到。'], [N, '到了南端，有人被趕出洞窟，有人夾在兩軍的砲火之間。從六月起，死去的居民急遽增加。']] },
        { label: '在首里打完最後一仗', desc: '沖繩守軍 −35%；沖繩民心 +5，南部的居民避開了戰火', effects: [{ do: 'lose', faction: 'japan', city: '沖繩', ratio: 0.35 }, { do: 'city_add', city: '沖繩', field: 'order', amount: 5 }], lines: [['牛島滿', '就到這裡為止。'], [N, '司令部留在城下的地道裡。往南的路上，走的只有居民。（此為假想情節）']] },
      ] },
    { id: 'pac_fires', title: '燃燒的夜', scene: 'pac_ruin', cond: { from: [1945, 3], owner: { 塞班: 'usa', 東京: 'japan' }, fighting: ['japan', 'usa'] }, effects: [{ do: 'arrive', faction: 'usa', general: '李梅', city: '塞班' }, { do: 'city_add', city: '東京', field: 'commerce', amount: -200 }, { do: 'order', faction: 'japan', amount: -8 }],
      lines: [[N, '3 月 10 日凌晨，三百架轟炸機低空飛入東京，投下燃燒彈。一夜之間約有十萬人喪生，一百萬人無家可歸，大多數是平民。'], ['李梅', '如果我們輸了這場戰爭，我大概會被當成戰犯受審。']] },
    { id: 'pac_truman', title: '總統病逝', scene: 'pac_cabinet', cond: { from: [1945, 4], fighting: ['usa'], active: ['羅斯福'] }, effects: [{ do: 'ruler', faction: 'usa', heir: '杜魯門', why: '羅斯福總統病逝，副總統杜魯門繼任。' }],
      lines: [[N, '4 月 12 日，羅斯福在喬治亞州病逝。'], ['杜魯門', '我覺得月亮、星星和所有的行星，都掉到了我身上。']] },
    { id: 'pac_taihoku', title: '島上的五月', scene: 'pac_ruin', cond: { from: [1945, 5], until: [1945, 8], owner: { 台灣: 'japan' }, fighting: ['japan', 'usa'] }, effects: [{ do: 'city_add', city: '台灣', field: 'commerce', amount: -120 }, { do: 'city_add', city: '台灣', field: 'order', amount: -10 }],
      lines: [[N, '5 月 31 日，一百多架美軍轟炸機空襲台北，約三千人喪生，總督府也中彈起火。'], [N, '戰爭期間，約二十萬名台灣青年被動員為軍人與軍屬，其中三萬多人沒有回來。']] },
    { id: 'pac_suzuki', title: '老提督', scene: 'pac_cabinet', cond: { from: [1945, 4], fighting: ['japan'], active: ['小磯國昭'] }, effects: [{ do: 'ruler', faction: 'japan', heir: '鈴木貫太郎', why: '小磯內閣總辭，由退役海軍大將鈴木貫太郎組閣。' }],
      lines: [['鈴木貫太郎', '我已經七十七歲，耳朵也不好了。既然推辭不掉，就讓這件事在我手上結束吧。'], [N, '聽到羅斯福的死訊，這位敵國首相向美國人民表達了哀悼。']] },
    { id: 'pac_end', title: '終戰', scene: 'pac_surrender', cond: { from: [1945, 8], not_player: 'japan', owner: { 塞班: 'usa' }, fighting: ['japan', 'usa'] }, effects: [{ do: 'leave_war', faction: 'japan', why: '日本接受波茨坦公告，宣布投降。' }],
      lines: [[N, '8 月 6 日與 9 日，廣島與長崎各遭一枚原子彈轟炸，兩座城市頃刻化為焦土，到年底約有二十萬人死去。其間，蘇聯對日宣戰。'], [N, '東京的會議徹夜不休。主戰的人想在本土再打一場，更多的人知道，拖下去只會死更多的人。'], [N, '8 月 15 日，日本宣布投降。9 月 2 日，降書在東京灣的密蘇里號上簽署。'], ['麥克阿瑟', '願世界從此恢復和平。儀式到此結束。']] },
    { id: 'pac_end_jp', title: '終戰', scene: 'pac_surrender', cond: { from: [1945, 8], player: 'japan', owner: { 塞班: 'usa' }, fighting: ['japan', 'usa'] }, effects: [{ do: 'settle' }],
      lines: [[N, '廣島與長崎相繼毀於原子彈，蘇聯也對日宣戰。'], ['鈴木貫太郎', '該結束了。再拖下去，只會死更多的人。'], [N, '8 月 15 日，日本宣布投降，太平洋的砲聲停了。']] },
  ];

  // ---------- 劇本 ----------
  const sea = { inf: 0.4, art: 0.08, air: 0.22, navy: 0.3 };
  TK.DEFS.push({
    id: 'midway', map: 'pacific', title: '中途島', year: 1942, month: 5, limit: [1945, 9], tag: '太平洋・航艦決戰', sides: { A: '同盟國', B: '軸心國' }, events: EVENTS,
    desc: '珍珠港事變半年之後，日本已經佔領東南亞與西太平洋的大半島嶼。聯合艦隊想用一場決戰消滅美國僅存的航空母艦，目標是一座小小的環礁：中途島。',
    epilogue: '太平洋上的戰爭，奪走了數百萬軍人與更多平民的性命。許多島嶼的居民，在別人的戰爭裡失去了家園。',
    factions: {
      japan: ['日本', 'B', '東條英機', { core: ['東京', '吳'], lifeline: [['塞班', '硫磺島', '沖繩']], major: true }],
      usa: ['美國', 'A', '羅斯福', { core: ['舊金山'], lifeline: [['珍珠港', '中途島', '荷蘭港', '努美亞']], major: true, quitTo: '同意停戰', quit: '太平洋上的據點全部失守，西岸人心惶惶，美國同意停戰談判，退出了太平洋的戰爭。' }],
      australia: ['澳洲', 'A', '柯廷', { core: ['布里斯本', '雪梨'] }],
    },
    cities: {
      japan: '東京:38000 吳:52000 沖繩:12000 台灣:16000 硫磺島:9000 塞班:16000 特魯克:26000 瓜加林:12000 威克島:14000 拉包爾:26000 瓜達康納爾:7000 荷蘭迪亞:10000 馬尼拉:24000 峇里巴板:14000 新加坡:20000 幌筵:12000',
      usa: '中途島:24000 珍珠港:62000 舊金山:46000 荷蘭港:18000 努美亞:24000',
      australia: '莫士比港:18000 達爾文:14000 布里斯本:26000 雪梨:24000',
    },
    mix: { japan: sea, usa: sea, australia: { inf: 0.55, art: 0.12, air: 0.15, navy: 0.18 } },
    people: {
      japan: { 東京: '東條英機 山本五十六 栗林忠道', 吳: '南雲忠一 山口多聞 小澤治三郎 近藤信竹', 特魯克: '井上成美 栗田健男', 拉包爾: '今村均', 馬尼拉: '山下奉文', 新加坡: '古賀峯一', 沖繩: '牛島滿' },
      usa: { 舊金山: '羅斯福 金恩 杜立德 特納', 珍珠港: '尼米茲 史普魯恩斯 羅徹福特 海爾賽', 中途島: '密契爾', 荷蘭港: '金凱德', 努美亞: '弗萊徹 范德格里夫特' },
      australia: { 雪梨: '柯廷', 布里斯本: '麥克阿瑟 克魯格', 莫士比港: '莫斯黑德', 達爾文: '布拉梅' },
    },
    waiting: '杜魯門 李梅 小磯國昭 鈴木貫太郎 豐田副武 八原博通 島田叡 巴克納 霍蘭德史密斯',
    strategists: { japan: '山本五十六', usa: '尼米茲', australia: '麥克阿瑟' },
    guard: { 珍珠港: 42000, 中途島: 18000, 舊金山: 20000, 東京: 24000, 塞班: 16000, 硫磺島: 12000, 沖繩: 12000, 台灣: 12000, 布里斯本: 14000 }, // 電腦在要地至少留下的守軍
    plan: [[1942, 5, 'japan', '中途島 莫士比港'], [1942, 7, 'japan', '努美亞'], [1942, 8, 'usa', '瓜達康納爾 威克島'], [1943, 6, 'australia', '荷蘭迪亞 拉包爾'], [1943, 11, 'usa', '瓜加林 威克島 特魯克'], [1944, 6, 'usa', '塞班 硫磺島 馬尼拉'], [1945, 1, 'usa', '沖繩 硫磺島']],
  }, {
    // 太平洋後期（#72）：1944 年 10 月，美軍重返菲律賓。拉包爾、特魯克、威克島已被繞過，仍由日軍駐守
    id: 'leyte', map: 'pacific', title: '雷伊泰灣', year: 1944, month: 10, limit: [1945, 9], tag: '太平洋・最後一年', sides: { A: '同盟國', B: '軸心國' }, 
    // 終戰的門檻比「中途島」高：至少要再拿下一座（否則美國什麼都不做也算贏）；「往哪裡去」在開局前就決定了
    events: EVENTS.filter((e) => e.id !== 'pac_return').map((e) => (e.id === 'pac_end' ? Object.assign({}, e, { cond: Object.assign({}, e.cond, { hold: ['A', ['硫磺島', '沖繩']] }) }) : e)),
    desc: '塞班失守，日本本土進入轟炸機的航程。1944 年 10 月，麥克阿瑟的部隊正要登上菲律賓，日本海軍把剩下的軍艦全部派了出去。再來是硫磺島，然後是沖繩。',
    epilogue: '太平洋上的戰爭，奪走了數百萬軍人與更多平民的性命。馬尼拉、沖繩與日本的許多城市，在最後一年化為廢墟。',
    factions: {
      japan: ['日本', 'B', '小磯國昭', { core: ['東京', '吳'], lifeline: [['硫磺島', '沖繩']], major: true, hard: 5 }],
      usa: ['美國', 'A', '羅斯福', { core: ['舊金山'], lifeline: [['珍珠港', '中途島', '荷蘭港', '努美亞']], major: true, quitTo: '同意停戰', quit: '太平洋上的據點全部失守，西岸人心惶惶，美國同意停戰談判，退出了太平洋的戰爭。' }],
      australia: ['澳洲', 'A', '柯廷', { core: ['布里斯本', '雪梨'] }],
    },
    cities: {
      japan: '東京:56000 吳:48000 沖繩:26000 台灣:28000 硫磺島:14000 馬尼拉:40000 新加坡:26000 峇里巴板:16000 特魯克:28000 拉包爾:36000 威克島:9000 幌筵:18000',
      usa: '塞班:96000 瓜加林:14000 瓜達康納爾:9000 中途島:14000 珍珠港:46000 舊金山:36000 荷蘭港:14000 努美亞:9000',
      australia: '荷蘭迪亞:98000 莫士比港:14000 達爾文:14000 布里斯本:22000 雪梨:20000',
    },
    mix: { japan: { inf: 0.52, art: 0.14, air: 0.16, navy: 0.18 }, usa: sea, australia: { inf: 0.5, art: 0.12, air: 0.16, navy: 0.22 } },
    people: {
      japan: { 東京: '小磯國昭 豐田副武 井上成美', 吳: '小澤治三郎', 新加坡: '栗田健男', 馬尼拉: '山下奉文', 硫磺島: '栗林忠道', 沖繩: '牛島滿 八原博通', 拉包爾: '今村均' },
      usa: { 舊金山: '羅斯福 金恩 范德格里夫特', 珍珠港: '尼米茲 霍蘭德史密斯', 塞班: '海爾賽 密契爾 史普魯恩斯 特納' },
      australia: { 雪梨: '柯廷', 荷蘭迪亞: '麥克阿瑟 克魯格 金凱德', 布里斯本: '布拉梅', 達爾文: '莫斯黑德' },
    },
    waiting: '杜魯門 李梅 鈴木貫太郎 島田叡 巴克納',
    strategists: { japan: '小澤治三郎', usa: '尼米茲', australia: '麥克阿瑟' },
    guard: { 塞班: 16000, 珍珠港: 16000, 中途島: 10000, 舊金山: 16000, 荷蘭迪亞: 14000, 布里斯本: 12000, 東京: 28000, 吳: 16000, 沖繩: 24000, 台灣: 20000, 硫磺島: 12000, 馬尼拉: 26000 },
    goals: { usa: '硫磺島 沖繩', australia: '馬尼拉 峇里巴板' }, // 兩座都拿下才是甲等；只拿一座是乙等
    front: { usa: { 硫磺島: [1945, 2], 沖繩: [1945, 5] }, australia: { 馬尼拉: [1944, 10], 峇里巴板: [1945, 5] } }, // 拉包爾、特魯克、威克島、台灣照史實繞過去
    plan: [[1944, 10, 'australia', '馬尼拉'], [1945, 5, 'australia', '峇里巴板'], [1945, 2, 'usa', '硫磺島'], [1945, 5, 'usa', '沖繩']],
  });
})(globalThis.TK = globalThis.TK || {});
