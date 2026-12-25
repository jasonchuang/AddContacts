/* 清末劇本（1853～1901）：人物、當年才有的城與航線、四個劇本與事件。
 * 人物與史事取自公開史料；能力值、兵力與對話為本作自行設定，不代表對任何人物或國家的評價。
 * 1911 年以後的劇本不受這個檔案影響。載入順序：data.js → qing.js → scenarios.js */
(function (TK) {
  'use strict';

  // 人物：統率, 武力（作戰）, 智略, 政務, 魅力
  TK.QING_STATS = {
    // 清廷
    咸豐帝: [44, 30, 60, 58, 62], 慈禧太后: [50, 20, 88, 78, 76], 光緒帝: [40, 24, 66, 68, 70], 奕訢: [50, 30, 82, 88, 74], 奕譞: [54, 40, 58, 60, 60],
    肅順: [44, 30, 80, 82, 50], 桂良: [36, 20, 64, 72, 58], 官文: [52, 42, 58, 62, 58], 琦善: [50, 32, 58, 64, 40], 葉名琛: [34, 20, 52, 66, 44],
    向榮: [70, 70, 58, 50, 54], 和春: [66, 66, 50, 46, 48], 張國樑: [78, 88, 54, 40, 60], 僧格林沁: [85, 88, 54, 46, 66], 勝保: [62, 64, 46, 48, 42],
    袁甲三: [66, 54, 64, 64, 58], 江忠源: [78, 74, 74, 68, 74], 駱秉章: [52, 30, 76, 88, 80],
    // 湘軍、淮軍
    曾國藩: [84, 40, 92, 92, 90], 胡林翼: [80, 50, 88, 90, 84], 左宗棠: [90, 62, 92, 88, 78], 李鴻章: [80, 48, 90, 92, 82], 彭玉麟: [82, 76, 74, 72, 80],
    楊岳斌: [80, 80, 62, 56, 66], 羅澤南: [80, 72, 80, 66, 76], 塔齊布: [78, 88, 50, 44, 66], 李續賓: [82, 80, 64, 56, 72], 曾國荃: [84, 78, 66, 58, 62],
    鮑超: [82, 93, 48, 36, 62], 多隆阿: [84, 86, 62, 46, 62], 沈葆楨: [60, 40, 82, 90, 80], 程學啟: [80, 86, 62, 44, 54], 劉銘傳: [82, 84, 74, 74, 70],
    華爾: [72, 80, 62, 40, 62], 戈登: [84, 78, 78, 64, 72],
    // 太平天國
    洪秀全: [60, 50, 66, 50, 92], 楊秀清: [86, 60, 90, 82, 70], 韋昌輝: [68, 66, 66, 56, 38], 石達開: [94, 88, 90, 84, 95], 秦日綱: [72, 74, 50, 44, 50],
    林鳳祥: [82, 86, 66, 46, 64], 李開芳: [80, 84, 66, 46, 62], 羅大綱: [80, 82, 68, 50, 64], 陳玉成: [90, 94, 80, 62, 82], 李秀成: [92, 82, 88, 82, 88],
    李世賢: [84, 82, 66, 54, 64], 洪仁玕: [46, 30, 86, 90, 78], 譚紹光: [78, 82, 62, 52, 62], 賴文光: [82, 80, 78, 56, 70], 蒙得恩: [40, 36, 56, 58, 46],
    傅善祥: [20, 20, 82, 84, 76], 洪天貴福: [20, 20, 40, 40, 50], 楊輔清: [74, 74, 56, 46, 54], 劉麗川: [64, 66, 58, 46, 64],
    // 捻軍
    張樂行: [74, 74, 60, 52, 76], 龔得樹: [76, 82, 62, 44, 58], 張宗禹: [84, 84, 76, 50, 68], 任化邦: [86, 92, 58, 36, 68], 苗沛霖: [72, 66, 78, 56, 38],
    // 英國
    包令: [44, 30, 72, 76, 56], 額爾金: [66, 40, 84, 84, 70], 巴夏禮: [50, 52, 80, 72, 54], 西馬糜各厘: [82, 66, 74, 60, 64], 何伯: [78, 74, 66, 54, 60],
    格蘭特: [84, 74, 78, 60, 74], 威妥瑪: [36, 30, 82, 76, 62], 納皮爾: [80, 72, 74, 62, 66], 卜魯斯: [40, 28, 74, 74, 58],
    竇納樂: [70, 64, 72, 70, 62], 西摩爾: [78, 70, 70, 60, 68], 蓋斯利: [82, 72, 76, 60, 66], 赫德: [40, 20, 84, 92, 78],
    // 法國
    布爾布隆: [40, 28, 74, 74, 58], 葛羅: [60, 34, 82, 82, 68], 蒙托邦: [84, 76, 74, 58, 60], 沙內: [80, 70, 72, 60, 62], 科林諾: [74, 78, 60, 46, 56],
    畢盛: [44, 30, 76, 78, 62], 福里: [78, 72, 70, 54, 60], 華倫: [76, 68, 68, 56, 58],
    // 日本
    伊藤博文: [66, 40, 90, 92, 80], 陸奧宗光: [40, 24, 90, 84, 62], 山縣有朋: [84, 58, 80, 82, 64], 大山巖: [88, 70, 82, 66, 82], 伊東祐亨: [86, 74, 78, 58, 74],
    乃木希典: [76, 76, 62, 54, 78], 野津道貫: [80, 78, 66, 48, 62], 立見尚文: [86, 84, 74, 44, 68], 川上操六: [82, 60, 90, 68, 66], 桂太郎: [74, 60, 76, 82, 62],
    東鄉平八郎: [84, 76, 80, 56, 76], 山地元治: [80, 82, 62, 44, 58], 大島義昌: [76, 74, 62, 48, 56],
    福島安正: [80, 70, 88, 64, 72], 山口素臣: [80, 72, 72, 54, 64], 秋山好古: [82, 84, 70, 48, 72], 柴五郎: [76, 72, 80, 62, 78],
    // 俄、美、德、義、奧
    阿列克謝耶夫: [74, 54, 70, 72, 52], 利涅維奇: [82, 76, 68, 52, 64], 斯特塞爾: [70, 70, 54, 46, 50], 格里布斯基: [70, 66, 54, 50, 44],
    沙飛: [82, 78, 74, 58, 72], 康格: [44, 40, 72, 74, 64], 利斯庫姆: [70, 80, 58, 44, 68], 巴特勒: [66, 86, 56, 36, 70],
    瓦德西: [80, 58, 78, 66, 60], 葉世克: [68, 58, 66, 74, 56], 萊塞爾: [76, 70, 66, 50, 54], 穆默: [36, 24, 74, 76, 58],
    薩爾瓦葛: [48, 40, 72, 72, 66], 加里奧尼: [74, 72, 64, 50, 60], 蒙特庫科利: [76, 64, 70, 62, 62], 特拉普: [64, 78, 62, 40, 66],
    // 甲午、庚子的清廷文武
    翁同龢: [36, 20, 74, 82, 66], 丁汝昌: [76, 70, 62, 58, 70], 鄧世昌: [76, 86, 66, 50, 88], 劉步蟾: [80, 76, 76, 54, 60], 林泰曾: [74, 66, 70, 54, 62],
    林永升: [70, 76, 62, 48, 70], 方伯謙: [62, 54, 66, 48, 36], 左寶貴: [80, 86, 58, 48, 78], 葉志超: [48, 44, 42, 40, 30], 聶士成: [86, 84, 74, 54, 78],
    衛汝貴: [50, 56, 40, 34, 28], 馬玉崑: [80, 82, 60, 46, 66], 宋慶: [76, 74, 58, 52, 68], 依克唐阿: [74, 80, 54, 48, 64], 徐邦道: [78, 82, 58, 44, 64],
    吳大澂: [44, 34, 58, 74, 60], 張蔭桓: [30, 20, 78, 82, 58], 康有為: [30, 24, 82, 74, 76], 漢納根: [70, 66, 74, 46, 52],
    張之洞: [66, 34, 84, 92, 78], 劉坤一: [76, 58, 78, 84, 78], 盛宣懷: [40, 24, 88, 92, 62], 榮祿: [70, 50, 76, 74, 60], 載漪: [40, 44, 38, 40, 36],
    剛毅: [44, 40, 40, 58, 40], 董福祥: [80, 84, 50, 40, 60], 羅榮光: [78, 78, 58, 50, 74], 裕祿: [40, 34, 46, 60, 48], 李秉衡: [52, 46, 48, 66, 58],
    壽山: [68, 72, 52, 52, 66], 增祺: [48, 40, 50, 58, 44], 許景澄: [30, 20, 84, 82, 76], 袁昶: [30, 20, 80, 80, 74],
    曹福田: [58, 72, 40, 28, 62], 張德成: [54, 66, 46, 26, 64], 唐才常: [50, 48, 76, 66, 78], 鄭士良: [66, 70, 66, 48, 72],
  };

  // 適性（沒列出的都是 B）
  Object.assign(TK.WORLD.aptitude, {
    僧格林沁: { tank: 'S', inf: 'B' }, 多隆阿: { tank: 'S', inf: 'A' }, 鮑超: { inf: 'S' }, 曾國藩: { navy: 'A', inf: 'A' }, 彭玉麟: { navy: 'S' }, 楊岳斌: { navy: 'S' },
    左宗棠: { inf: 'S', art: 'A' }, 李鴻章: { art: 'A', inf: 'A', navy: 'A' }, 劉銘傳: { inf: 'S', art: 'A' }, 曾國荃: { inf: 'S' }, 程學啟: { inf: 'A', art: 'S' },
    戈登: { art: 'S', inf: 'A' }, 華爾: { inf: 'A', art: 'A' }, 石達開: { inf: 'S', navy: 'A' }, 陳玉成: { inf: 'S', tank: 'A' }, 李秀成: { inf: 'S', art: 'A' },
    羅大綱: { navy: 'A', inf: 'A' }, 林鳳祥: { inf: 'S' }, 李開芳: { inf: 'A' }, 賴文光: { tank: 'A', inf: 'A' }, 張宗禹: { tank: 'S' }, 任化邦: { tank: 'S' }, 龔得樹: { tank: 'A' }, 張樂行: { tank: 'A' },
    西馬糜各厘: { navy: 'S' }, 何伯: { navy: 'S' }, 格蘭特: { inf: 'S', art: 'S' }, 納皮爾: { inf: 'A', art: 'A' }, 蒙托邦: { inf: 'S', art: 'A' }, 沙內: { navy: 'S' }, 科林諾: { inf: 'A' },
    伊東祐亨: { navy: 'S' }, 東鄉平八郎: { navy: 'S' }, 大山巖: { inf: 'S', art: 'A' }, 立見尚文: { inf: 'S' }, 乃木希典: { inf: 'A' }, 秋山好古: { tank: 'S' }, 福島安正: { inf: 'A' }, 山口素臣: { inf: 'A', art: 'A' },
    丁汝昌: { navy: 'A' }, 鄧世昌: { navy: 'S' }, 劉步蟾: { navy: 'S' }, 林泰曾: { navy: 'A' }, 林永升: { navy: 'A' }, 聶士成: { inf: 'S', art: 'A' }, 左寶貴: { inf: 'A', art: 'A' }, 馬玉崑: { inf: 'A' },
    依克唐阿: { tank: 'A' }, 董福祥: { tank: 'A', inf: 'A' }, 羅榮光: { art: 'S' }, 漢納根: { art: 'A', navy: 'A' },
    西摩爾: { navy: 'S' }, 蓋斯利: { inf: 'S' }, 利涅維奇: { inf: 'S', tank: 'A' }, 沙飛: { inf: 'A', tank: 'A' }, 巴特勒: { inf: 'A' }, 福里: { inf: 'A', art: 'A' }, 瓦德西: { inf: 'A' }, 蒙特庫科利: { navy: 'A' }, 特拉普: { navy: 'A' }, 加里奧尼: { inf: 'A' },
  });

  Object.assign(TK.WORLD.looks, {
    曾國藩: { title: '湘軍統帥' }, 左宗棠: { title: '左季高' }, 李鴻章: { title: '淮軍統帥' }, 慈禧太后: { title: '垂簾聽政' }, 光緒帝: { title: '維新之君' }, 奕訢: { title: '恭親王' },
    僧格林沁: { title: '科爾沁親王' }, 洪秀全: { title: '天王' }, 楊秀清: { title: '東王' }, 韋昌輝: { title: '北王' }, 石達開: { title: '翼王' }, 李秀成: { title: '忠王' }, 陳玉成: { title: '英王' },
    洪仁玕: { title: '干王' }, 傅善祥: { title: '天國女狀元' }, 張樂行: { title: '捻軍盟主' }, 張宗禹: { title: '小閻王' }, 鄧世昌: { title: '致遠艦管帶' }, 丁汝昌: { title: '北洋水師提督' },
    伊藤博文: { title: '內閣總理' }, 大山巖: { title: '第二軍司令' }, 伊東祐亨: { title: '聯合艦隊司令' }, 額爾金: { title: '英國全權代表' }, 葛羅: { title: '法國全權代表' }, 瓦德西: { title: '聯軍統帥' },
    西摩爾: { title: '英國海軍中將' }, 戈登: { title: '常勝軍統領' }, 華爾: { title: '洋槍隊統領' }, 張之洞: { title: '湖廣總督' }, 劉坤一: { title: '兩江總督' }, 盛宣懷: { title: '電報與輪船' }, 赫德: { title: '總稅務司' },
    彭玉麟: { title: '湘軍水師' }, 聶士成: { title: '武衛前軍' }, 羅榮光: { title: '大沽守將' }, 左寶貴: { title: '玄武門守將' }, 康有為: { title: '公車上書' }, 柴五郎: { title: '使館守將' },
  });

  TK.QING_COL = { taiping: '#c0392b', nian: '#5f6f7a', gb: '#b0304a', fr: '#2c5fa8', jp: '#d06a7c', ru: '#2f7d57', us: '#3f7fb5', de: '#4d4d4d', it: '#5c9a3c', at: '#a56b2a', dongnan: '#7a4fa3' };
  // 外國首領：開局畫面與通用插畫用近代軍裝
  TK.QING_WEST = ['包令', '額爾金', '布爾布隆', '葛羅', '伊藤博文', '山縣有朋', '竇納樂', '畢盛', '阿列克謝耶夫', '沙飛', '葉世克', '薩爾瓦葛', '蒙特庫科利'];

  // 外國人物與留洋軍官以外的人，一律用古裝通用插畫（名單給 portraits.js 用）
  TK.QING_FOREIGN = ('包令 額爾金 巴夏禮 西馬糜各厘 何伯 格蘭特 威妥瑪 納皮爾 卜魯斯 竇納樂 西摩爾 蓋斯利 赫德 布爾布隆 葛羅 蒙托邦 沙內 科林諾 畢盛 福里 華倫 華爾 戈登 漢納根 '
    + '伊藤博文 陸奧宗光 山縣有朋 大山巖 伊東祐亨 乃木希典 野津道貫 立見尚文 川上操六 桂太郎 東鄉平八郎 山地元治 大島義昌 福島安正 山口素臣 秋山好古 柴五郎 '
    + '阿列克謝耶夫 利涅維奇 斯特塞爾 格里布斯基 沙飛 康格 利斯庫姆 巴特勒 瓦德西 葉世克 萊塞爾 穆默 薩爾瓦葛 加里奧尼 蒙特庫科利 特拉普').split(' ');

  // ---------- 當年才有的城 ----------
  const SPOT = {
    安慶: { id: '安慶', x: 748, y: 535, pop: 260000, farm: 520, commerce: 380, defense: 560, port: true },
    亳州: { id: '亳州', x: 715, y: 405, pop: 240000, farm: 480, commerce: 240, defense: 420 },
    大沽: { id: '大沽', x: 837, y: 191, pop: 90000, farm: 160, commerce: 260, defense: 780, port: true },
    旅順: { id: '旅順', x: 893, y: 180, pop: 80000, farm: 140, commerce: 260, defense: 820, port: true },
    威海衛: { id: '威海衛', x: 955, y: 254, pop: 90000, farm: 180, commerce: 240, defense: 760, port: true },
    平壤: { id: '平壤', x: 990, y: 102, pop: 200000, farm: 380, commerce: 260, defense: 520, port: true },
  };
  // 海上艦隊、海外基地：不能進攻、不能發展，兵與補給由本國送來
  const fleet = (id, x, y, extra) => Object.assign({ id, x, y, tag: id.replace('艦隊', ''), pop: 10000, farm: 0, commerce: 0, defense: 600, order: 80, train: 75, port: true, sea: true, locked: true }, extra);
  // 航線：第四個欄位是中途點，讓航線走在海上
  const sail = (a, b, via) => [a, b, 'sea', via || []];

  const all = (list, n, extra) => Object.fromEntries(list.split(' ').map((c) => [c, ['qing', n, Object.assign({}, extra)]]));
  const say = (n, t) => [n, t];

  // ============================================================
  // 一、太平天國（1853）
  // ============================================================
  const TAIPING = {
    id: '1853', title: '太平天國', year: 1853, month: 3, tag: '天京定都・湘軍出山', era: 'qing', old: true,
    desc: '1851 年洪秀全在廣西金田起義，兩年之間從永安、長沙、武昌一路東下。1853 年 3 月，太平軍攻下南京，改名「天京」，定為都城。清廷在江南江北各設大營圍困；淮河一帶的捻軍也趁勢而起。清廷的八旗與綠營久未征戰，在籍侍郎曾國藩正在湖南招募鄉勇……可以選清廷、太平天國或捻軍，統一天下。',
    opening: '天京既立，天下震動。諸位，是成是敗，就看這幾年了！',
    factions: [['qing', '清廷', '咸豐帝', '奕訢'], ['taiping', '太平天國', '洪秀全', '石達開', '洪仁玕'], ['nian', '捻軍', '張樂行', '張宗禹']],
    extra: [SPOT.安慶, SPOT.亳州],
    cities: Object.assign(all('張家口 承德 大同 包頭 延安 蘭州 西安 太原 洛陽 青島 宜昌 貴陽 昆明 成都 重慶 桂林 南寧 福州 廣州 天津 保定 瀋陽', 7000, { train: 30 }), {
      北京: ['qing', 24000, { train: 38 }], 濟南: ['qing', 8000, { train: 32 }], 鄭州: ['qing', 9000, { train: 32 }],
      徐州: ['qing', 14000, { train: 38 }], 杭州: ['qing', 13000, { train: 40 }], 上海: ['qing', 8000, { train: 34 }], 合肥: ['qing', 6000, { train: 32 }], 安慶: ['qing', 4000, { train: 28 }],
      南昌: ['qing', 8000, { train: 36 }], 武漢: ['qing', 9000, { train: 32 }], 長沙: ['qing', 14000, { train: 46 }],
      南京: ['taiping', 52000, { train: 66, gold: 9000, food: 60000, defense: 860 }],
      亳州: ['nian', 16000, { train: 48, gold: 2600, food: 16000 }],
    }),
    roads: [['安慶', '南京'], ['安慶', '武漢'], ['安慶', '合肥'], ['安慶', '南昌'], ['亳州', '徐州'], ['亳州', '合肥'], ['亳州', '鄭州']],
    people: {
      qing: { 北京: '咸豐帝 奕訢 肅順 桂良 僧格林沁', 徐州: '琦善 勝保', 杭州: '向榮 張國樑 和春', 鄭州: '袁甲三', 南昌: '江忠源', 武漢: '官文', 長沙: '曾國藩 駱秉章 塔齊布 羅澤南', 貴陽: '胡林翼', 廣州: '葉名琛' },
      taiping: { 南京: '洪秀全 楊秀清 韋昌輝 石達開 秦日綱 林鳳祥 李開芳 羅大綱 陳玉成 李秀成 傅善祥 蒙得恩' },
      nian: { 亳州: '張樂行 龔得樹 張宗禹 任化邦' },
    },
    free: { 長沙: '左宗棠 彭玉麟 楊岳斌 李續賓 曾國荃', 合肥: '李鴻章 劉銘傳', 亳州: '苗沛霖', 福州: '沈葆楨', 上海: '劉麗川' },
    loyalty: { 韋昌輝: 62, 石達開: 88, 楊秀清: 90, 曾國藩: 95, 張國樑: 88, 傅善祥: 88 },
    strategists: { qing: '曾國藩', taiping: '楊秀清' },
    relations: [['qing', 'taiping', 'war'], ['qing', 'nian', 'war'], ['taiping', 'nian', 'truce', 24]],
    events: [
      { id: 'tp_capital', title: '定都天京', scene: 'palace', cond: { from: [1853, 3], alive: ['taiping'] },
        effects: [{ do: 'loyalty', faction: 'taiping', amount: 6 }],
        lines: [say('', '太平軍三月攻克南京，洪秀全由水西門入城，改南京為天京。'), say('洪秀全', '天父天兄助我，此城從今天起就叫天京！'),
          say('楊秀清', '清妖在城外紮下江南、江北兩座大營。我們守得住，也該打出去。'), say('', '兩年前從金田出發時不過兩萬人，如今號稱百萬。')] },
      { id: 'tp_north', title: '北伐與西征', scene: 'camp', cond: { from: [1853, 5], until: [1853, 12], alive: ['taiping'], owns: { taiping: ['南京'] } }, chooser: 'taiping', aiChoice: 0,
        lines: [say('楊秀清', '兵分兩路，還是一路？北上直取京師，西上收復安慶、武昌，都有人主張。'), say('林鳳祥', '給我兩萬精兵，我和李開芳一路打到北京城下！'), say('羅大綱', '孤軍北上，沒有後援，太險了。先取上游才穩。')],
        choices: [
          { label: '兩路並進', desc: '北方各城清軍受損、西征拿下安慶，但南京少兩萬兵', effects: [{ do: 'troops', city: '南京', unit: 'inf', amount: -16000, owner: 'taiping' }, { do: 'troops_scale', city: '保定', mult: 0.5, owner: 'qing' }, { do: 'troops_scale', city: '天津', mult: 0.6, owner: 'qing' }, { do: 'troops_scale', city: '鄭州', mult: 0.7, owner: 'qing' }, { do: 'troops_scale', city: '北京', mult: 0.8, owner: 'qing' }, { do: 'seize', city: '安慶', faction: 'taiping' }, { do: 'troops', city: '安慶', unit: 'inf', amount: 9000, owner: 'taiping' }, { do: 'relocate', general: '石達開', city: '安慶' }],
            lines: [say('', '北伐軍連破數省，一度逼近天津，京師戒嚴；西征軍重佔安慶，溯江而上。'), say('李開芳', '天氣冷了，援軍在哪裡？'), say('', '北伐軍缺少冬衣與後援，最後被僧格林沁圍困。')] },
          { label: '專心西征', desc: '拿下安慶並全力經營上游', effects: [{ do: 'seize', city: '安慶', faction: 'taiping' }, { do: 'troops', city: '南京', unit: 'inf', amount: -8000, owner: 'taiping' }, { do: 'troops', city: '安慶', unit: 'inf', amount: 10000, owner: 'taiping' }, { do: 'relocate', general: '石達開', city: '安慶' }],
            lines: [say('石達開', '上游在手，天京才睡得安穩。北京的事，等根基穩了再說。')] },
        ] },
      { id: 'tp_beifa_end', title: '北伐軍覆沒', scene: 'field', cond: { from: [1855, 3], until: [1856, 12], chose: { tp_north: 0 } },
        effects: [{ do: 'die', general: '林鳳祥' }, { do: 'die', general: '李開芳' }, { do: 'troops', city: '北京', unit: 'tank', amount: 5000, owner: 'qing' }],
        lines: [say('', '僧格林沁引水灌城，北伐軍苦守連鎮、馮官屯。'), say('林鳳祥', '從金田打到直隸，我這輩子值了。'), say('', '林鳳祥、李開芳先後被俘，在北京就義，太平軍再也沒有越過黃河北上。')] },
      { id: 'tp_xiang', title: '曾國藩練湘軍', scene: 'camp', cond: { from: [1853, 9], alive: ['qing'], owns: { qing: ['長沙'] }, general_faction: { 曾國藩: 'qing' } },
        effects: [{ do: 'troops', city: '長沙', unit: 'inf', amount: 10000 }, { do: 'troops', city: '長沙', unit: 'navy', amount: 3000 }, { do: 'city_add', city: '長沙', field: 'train', amount: 18 }, { do: 'join', general: '彭玉麟', faction: 'qing' }, { do: 'join', general: '楊岳斌', faction: 'qing' }, { do: 'join', general: '李續賓', faction: 'qing' }, { do: 'join', general: '曾國荃', faction: 'qing' }],
        lines: [say('曾國藩', '綠營敗不相救，不如從頭練一支新軍。選樸實的農夫，用讀書人帶兵，兵為將所招，將為我所用。'), say('彭玉麟', '長江上沒有船，什麼都是空談。水師交給我。'), say('', '湘軍水陸一萬七千人在衡州成軍。往後十年，它會改變這場戰爭，也會改變朝廷與地方的關係。')] },
      { id: 'tp_xiaodao', title: '上海小刀會', scene: 'night', cond: { from: [1853, 9], until: [1853, 12], alive: ['qing'], owns: { qing: ['上海'] } },
        effects: [{ do: 'troops_scale', city: '上海', mult: 0.5 }, { do: 'city_add', city: '上海', field: 'order', amount: -20 }],
        lines: [say('劉麗川', '上海縣城，小刀會要了！'), say('', '小刀會佔據上海縣城十七個月，上海道台逃進租界。英、法、美三國趁機接管江海關的關稅，外人管理海關從此開始。')] },
      { id: 'tp_zuo', title: '左宗棠入幕', scene: 'palace', cond: { from: [1854, 3], alive: ['qing'], owns: { qing: ['長沙'] }, general_free: ['左宗棠'] },
        effects: [{ do: 'join', general: '左宗棠', faction: 'qing' }, { do: 'city_add', city: '長沙', field: 'commerce', amount: 60 }, { do: 'gold', faction: 'qing', amount: 1500 }],
        lines: [say('駱秉章', '季高，湖南的錢糧兵馬，都託付給你了。'), say('左宗棠', '身無半畝，心憂天下。這件差事，我接。')] },
      { id: 'tp_hukou', title: '湖口之戰', scene: 'river', cond: { from: [1855, 1], until: [1855, 6], alive: ['qing', 'taiping'], owns: { taiping: ['安慶'] }, general_faction: { 石達開: 'taiping', 曾國藩: 'qing' } },
        effects: [{ do: 'troops_scale', city: '長沙', mult: 0.8, owner: 'qing' }, { do: 'troops_scale', city: '武漢', mult: 0.7, owner: 'qing' }, { do: 'loyalty', faction: 'taiping', amount: 5 }],
        lines: [say('石達開', '把他們的小船放進鄱陽湖，再封住湖口。大船沒有小船護著，就是活靶。'), say('', '湘軍水師被截成兩半，戰船被焚百餘艘。曾國藩憤而投水，被部下救起。'), say('曾國藩', '……屢敗，屢戰。')] },
      { id: 'tp_nian', title: '捻軍會盟', scene: 'camp', cond: { from: [1855, 8], until: [1857, 12], alive: ['nian', 'taiping'] }, chooser: 'nian', aiChoice: 0,
        lines: [say('張樂行', '五旗會盟，大家推我做盟主。天京那邊派人來，要我們受封。'), say('龔得樹', '受封可以，聽調不聽宣。我們的馬隊，自己帶。')],
        choices: [
          { label: '與太平天國結盟', desc: '與太平天國長期同盟', effects: [{ do: 'relation', a: 'nian', b: 'taiping', state: 'alliance', months: 72 }, { do: 'troops', city: '亳州', unit: 'tank', amount: 4000, owner: 'nian' }], lines: [say('', '捻軍蓄髮受封，與太平軍並肩作戰，但始終保持自己的隊伍。')] },
          { label: '不受封，自己打', desc: '保持獨立，捻軍士氣提高', effects: [{ do: 'loyalty', faction: 'nian', amount: 12 }, { do: 'troops', city: '亳州', unit: 'tank', amount: 7000, owner: 'nian' }], lines: [say('張樂行', '兩淮的事，兩淮人自己做主。')] },
        ] },
      { id: 'tp_dayying', title: '擊破江南大營', scene: 'field', cond: { from: [1856, 6], until: [1856, 8], alive: ['qing', 'taiping'], owns: { taiping: ['南京'], qing: ['杭州'] } },
        effects: [{ do: 'troops_scale', city: '杭州', mult: 0.55 }, { do: 'die', general: '向榮' }, { do: 'city_add', city: '南京', field: 'food', amount: 12000 }],
        lines: [say('', '太平軍四面合擊，圍困天京三年的江南大營一戰而潰。'), say('向榮', '三年心血，毀於一旦……'), say('', '向榮退到丹陽後病逝。天國在軍事上達到了全盛。')] },
      { id: 'tp_infight', title: '天京事變', scene: 'night', cond: { from: [1856, 9], alive: ['taiping'], owns: { taiping: ['南京'] }, general_faction: { 楊秀清: 'taiping', 韋昌輝: 'taiping' } }, chooser: 'taiping', aiChoice: 0,
        lines: [say('', '東王楊秀清權勢日重，逼天王封他為「萬歲」。'), say('韋昌輝', '天王密詔在此。今夜，誅東王！'), say('洪秀全', '（沉默良久）……')],
        choices: [
          { label: '下密詔除東王', desc: '東王、北王皆死，軍心大傷，南京損失慘重', effects: [{ do: 'die', general: '楊秀清' }, { do: 'die', general: '韋昌輝' }, { do: 'die', general: '秦日綱' }, { do: 'troops_scale', city: '南京', mult: 0.55, owner: 'taiping' }, { do: 'loyalty', faction: 'taiping', amount: -18 }], lines: [say('', '東王府一夜之間被血洗，牽連死者兩萬餘人。北王殺得性起，連石達開的家人也沒放過，最後天王又下令處死北王。'), say('石達開', '自己人殺自己人，天國的氣數，被自己砍掉一半。')] },
          { label: '忍讓東王，壓下密詔', desc: '保住兵力，但天王威信受損', effects: [{ do: 'loyalty', faction: 'taiping', amount: -12 }, { do: 'die', general: '韋昌輝' }], lines: [say('洪秀全', '大敵當前，不能自相殘殺。北王擅自調兵，依天法處置。'), say('楊秀清', '……天王既有此心，我自當收斂。'), say('', '（若是如此，天京事變就不會發生。這是虛構的走向。）')] },
        ] },
      { id: 'tp_shi_leaves', title: '石達開出走', scene: 'camp', cond: { from: [1857, 6], chose: { tp_infight: 0 }, general_faction: { 石達開: 'taiping' } }, chooser: 'taiping', aiChoice: 0,
        lines: [say('石達開', '回京輔政半年，天王處處猜忌，把大權交給兩位兄長。再留下去，不過是另一個東王。'), say('李秀成', '翼王若走，人心就散了！')],
        choices: [
          { label: '由他離去', desc: '石達開下野，帶走安慶、南京部分兵力', effects: [{ do: 'leave', general: '石達開' }, { do: 'troops_scale', city: '南京', mult: 0.8, owner: 'taiping' }, { do: 'troops_scale', city: '安慶', mult: 0.7, owner: 'taiping' }], lines: [say('', '石達開率十餘萬人遠走，轉戰七省，六年後在大渡河畔兵敗就義。')] },
          { label: '罷免兄長，留住翼王', desc: '花 2500 金安撫，石達開留下', effects: [{ do: 'gold', faction: 'taiping', amount: -2500 }, { do: 'loyalty_of', generals: ['石達開'], value: 90 }], lines: [say('洪秀全', '安王、福王的印，朕收回。翼王，軍國大事都交給你。'), say('石達開', '好。那就從收復上游開始。')] },
        ] },
      { id: 'tp_young', title: '後起之秀', scene: 'camp', cond: { from: [1857, 9], alive: ['taiping'], general_faction: { 李秀成: 'taiping', 陳玉成: 'taiping' } },
        effects: [{ do: 'loyalty', faction: 'taiping', amount: 14 }, { do: 'troops', city: '南京', unit: 'inf', amount: 10000, owner: 'taiping' }, { do: 'troops', city: '安慶', unit: 'inf', amount: 6000, owner: 'taiping' }],
        lines: [say('陳玉成', '老的一輩不在了，還有我們。我守上游！'), say('李秀成', '我守天京。各路將領約定，一處有事，處處來救。'), say('', '兩位二十多歲的將領，把搖搖欲墜的天國又撐了七年。')] },
      { id: 'tp_sanhe', title: '三河之戰', scene: 'field', cond: { from: [1858, 11], until: [1859, 6], alive: ['qing', 'taiping'], general_faction: { 陳玉成: 'taiping', 李續賓: 'qing' }, general_dead: [] },
        effects: [{ do: 'die', general: '李續賓' }, { do: 'troops_scale', city: '武漢', mult: 0.75, owner: 'qing' }, { do: 'troops_scale', city: '合肥', mult: 0.7, owner: 'qing' }],
        lines: [say('', '大霧之中，陳玉成與李秀成合圍三河鎮。'), say('李續賓', '六千湘勇，沒有一個投降的！'), say('胡林翼', '（聞訊嘔血）四年招募訓練的精銳，一天就沒了。')] },
      { id: 'tp_rengan', title: '洪仁玕與《資政新篇》', scene: 'palace', cond: { from: [1859, 4], alive: ['taiping'], owns: { taiping: ['南京'] } }, chooser: 'taiping', aiChoice: 1,
        lines: [say('', '天王的族弟洪仁玕從香港輾轉來到天京，獻上《資政新篇》：修鐵路、辦銀行、設報館、准民間開礦。'), say('洪仁玕', '外國富強，靠的是法度與工商。天國若要長久，也該如此。')],
        choices: [
          { label: '推行新政', desc: '花 2000 金，南京商業大增', effects: [{ do: 'gold', faction: 'taiping', amount: -2000 }, { do: 'city_add', city: '南京', field: 'commerce', amount: 160 }, { do: 'city_add', city: '南京', field: 'order', amount: 10 }], lines: [say('洪秀全', '「是。」都批下去，先從天京做起。')] },
          { label: '先打仗，新政緩行', desc: '洪仁玕加入，專心軍務', effects: [{ do: 'loyalty', faction: 'taiping', amount: 4 }], lines: [say('李秀成', '敵軍就在城外，鐵路要鋪到哪裡去？'), say('', '《資政新篇》是當時中國最完整的近代化方案，但在戰火中幾乎沒有實行。')] },
        ],
        effects: [{ do: 'appear', general: '洪仁玕', city: '南京', faction: 'taiping' }] },
      { id: 'tp_east', title: '李秀成東征蘇杭', scene: 'field', cond: { from: [1860, 5], until: [1861, 12], alive: ['qing', 'taiping'], owns: { taiping: ['南京'], qing: ['杭州'] }, general_faction: { 李秀成: 'taiping' } },
        effects: [{ do: 'troops_scale', city: '杭州', mult: 0.45 }, { do: 'troops_scale', city: '上海', mult: 0.7, owner: 'qing' }, { do: 'die', general: '張國樑' }, { do: 'die', general: '和春' }, { do: 'troops', city: '南京', unit: 'inf', amount: 9000 }],
        lines: [say('李秀成', '圍魏救趙。佯攻杭州，等江南大營分兵來救，回頭一擊！'), say('', '江南大營第二次崩潰，和春、張國樑戰死，蘇南的大門敞開了。')] },
      { id: 'tp_zeng_gov', title: '曾國藩總督兩江', scene: 'palace', cond: { from: [1860, 6], alive: ['qing'], general_faction: { 曾國藩: 'qing' } },
        effects: [{ do: 'gold', faction: 'qing', amount: 4000 }, { do: 'troops', city: '武漢', unit: 'inf', amount: 8000, owner: 'qing' }, { do: 'troops', city: '長沙', unit: 'inf', amount: 8000, owner: 'qing' }, { do: 'troops', city: '南昌', unit: 'inf', amount: 6000, owner: 'qing' }, { do: 'appear', general: '鮑超', city: '武漢', faction: 'qing' }, { do: 'appear', general: '多隆阿', city: '武漢', faction: 'qing' }],
        lines: [say('肅順', '江南大營沒了，朝廷只剩湘軍可用。滿漢之見，該放下了。'), say('曾國藩', '結硬寨，打呆仗。先取安慶，再下天京。')] },
      { id: 'tp_foreign', title: '英法聯軍入京', scene: 'night', cond: { from: [1860, 9], until: [1860, 12], alive: ['qing'], owns: { qing: ['北京', '天津'] } },
        effects: [{ do: 'troops_scale', city: '北京', mult: 0.6 }, { do: 'troops_scale', city: '天津', mult: 0.5 }, { do: 'gold', faction: 'qing', amount: -3000 }, { do: 'city_add', city: '北京', field: 'order', amount: -20 }, { do: 'loyalty', faction: 'qing', amount: -6 }],
        lines: [say('', '清廷與太平軍苦戰的同時，英法聯軍攻陷大沽、天津，在八里橋擊敗僧格林沁，進入北京，火燒圓明園。'), say('奕訢', '賠款、開埠、割地……條約我來簽，罵名我來背。'), say('', '（這場戰爭可以在「英法聯軍」劇本中親自經歷。）')] },
      { id: 'tp_xinyou', title: '辛酉政變', scene: 'palace', cond: { from: [1861, 11], alive: ['qing'], general_faction: { 咸豐帝: 'qing' } },
        effects: [{ do: 'appear', general: '慈禧太后', city: '北京', faction: 'qing' }, { do: 'set_ruler', faction: 'qing', general: '慈禧太后' }, { do: 'die', general: '咸豐帝' }, { do: 'die', general: '肅順' }],
        lines: [say('', '咸豐帝在熱河病逝，遺命肅順等八大臣輔佐六歲的幼主。'), say('慈禧太后', '回鑾之日，就是拿人之時。恭親王，京裡都安排好了？'), say('奕訢', '都安排好了。'), say('', '肅順被斬於菜市口，兩宮太后垂簾聽政。但對曾國藩等漢臣的重用，一點也沒有改變。')] },
      { id: 'tp_huai', title: '李鴻章與淮軍', scene: 'river', cond: { from: [1862, 4], alive: ['qing'], owns: { qing: ['上海'] } },
        effects: [{ do: 'join', general: '李鴻章', faction: 'qing' }, { do: 'join', general: '劉銘傳', faction: 'qing' }, { do: 'appear', general: '程學啟', city: '上海', faction: 'qing' }, { do: 'relocate', general: '李鴻章', city: '上海' }, { do: 'relocate', general: '劉銘傳', city: '上海' }, { do: 'troops', city: '上海', unit: 'inf', amount: 12000 }, { do: 'troops', city: '上海', unit: 'art', amount: 4000 }, { do: 'city_add', city: '上海', field: 'train', amount: 15 }],
        lines: [say('', '上海士紳雇了七艘輪船到安慶，把李鴻章新練的淮軍接到上海。'), say('李鴻章', '洋人笑我們穿得像乞丐。不要緊，把他們的槍砲學過來，再讓他們看看。')] },
      { id: 'tp_ever', title: '常勝軍', scene: 'camp', cond: { from: [1862, 7], until: [1864, 5], alive: ['qing', 'taiping'], owns: { qing: ['上海'] } }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '美國人華爾在上海組織洋槍隊，雇外國軍官訓練中國士兵，朝廷賜名「常勝軍」。'), say('李鴻章', '餉銀貴得嚇人，但打起仗來確實有用。')],
        choices: [
          { label: '出餉雇用', desc: '花 3000 金，上海得精兵與華爾、戈登', effects: [{ do: 'gold', faction: 'qing', amount: -3000 }, { do: 'appear', general: '華爾', city: '上海', faction: 'qing' }, { do: 'appear', general: '戈登', city: '上海', faction: 'qing' }, { do: 'troops', city: '上海', unit: 'inf', amount: 4000 }, { do: 'troops', city: '上海', unit: 'art', amount: 4000 }], lines: [say('戈登', '給我炮艇和攻城砲，蘇州的城牆不是問題。'), say('', '華爾在慈谿陣亡，英國軍官戈登接手指揮。')] },
          { label: '不用外國軍官', desc: '自己仿造槍砲，上海商業提升', effects: [{ do: 'city_add', city: '上海', field: 'commerce', amount: 40 }, { do: 'troops', city: '上海', unit: 'art', amount: 2500 }], lines: [say('李鴻章', '師其所長可以，兵權不能給人。槍砲我們自己造。')] },
        ] },
      { id: 'tp_siege', title: '湘軍圍天京', scene: 'field', cond: { from: [1862, 10], until: [1864, 12], alive: ['qing', 'taiping'], owns: { taiping: ['南京'], qing: ['合肥'] }, general_faction: { 曾國荃: 'qing' } },
        effects: [{ do: 'city_add', city: '南京', field: 'food', amount: -15000 }, { do: 'troops_scale', city: '南京', mult: 0.75 }, { do: 'city_add', city: '南京', field: 'defense', amount: -200 }],
        lines: [say('曾國荃', '就在雨花台紮營，挖壕溝。城不破，我不走。'), say('李秀成', '請天王讓城別走，另闢根基！'), say('洪秀全', '朕奉天父之命坐鎮天京，哪裡也不去。')] },
      { id: 'tp_fall', title: '天京陷落', scene: 'night', cond: { from: [1854, 1], held_by: { 南京: ['qing'] } },
        effects: [{ do: 'loyalty', faction: 'qing', amount: 8 }, { do: 'loyalty', faction: 'taiping', amount: -20 }],
        lines: [say('', '火藥炸開城牆，清軍湧入天京。大火燒了好幾天，城中軍民死傷無數。'), say('李秀成', '我把馬給了幼主……跑不動了。'), say('', '這場前後十四年的戰爭波及十餘省，死者以千萬計，江南的城鎮許久才恢復元氣。')] },
      { id: 'tp_arsenal', title: '江南製造局', scene: 'river', cond: { from: [1865, 9], alive: ['qing'], owns: { qing: ['上海'] } },
        effects: [{ do: 'city_add', city: '上海', field: 'commerce', amount: 80 }, { do: 'troops', city: '上海', unit: 'art', amount: 4000 }],
        lines: [say('李鴻章', '買槍砲不如造槍砲，造槍砲不如造「造槍砲的機器」。'), say('', '江南製造局開辦，福州船政局、輪船招商局隨後設立。這就是「洋務運動」。')] },
      { id: 'tp_seng', title: '高樓寨之戰', scene: 'field', cond: { from: [1865, 5], alive: ['qing', 'nian'], general_faction: { 僧格林沁: 'qing', 張宗禹: 'nian' } },
        effects: [{ do: 'die', general: '僧格林沁' }, { do: 'troops_scale', city: '濟南', mult: 0.6, owner: 'qing' }, { do: 'loyalty', faction: 'nian', amount: 8 }],
        lines: [say('張宗禹', '牽著他跑。一天一百里，跑到他的馬都站不穩。'), say('', '僧格林沁窮追捻軍，在山東曹州的高樓寨中伏陣亡，朝廷震動。')] },
    ],
  };

  // ============================================================
  // 二、英法聯軍（1856～1860）
  // ============================================================
  const SEA_N = [[868, 716], [912, 672], [948, 604], [984, 500], [974, 330], [987, 260], [930, 214]]; // 由南海北上，繞過山東半島進渤海
  const YINGFA = {
    id: '1856', title: '英法聯軍', year: 1856, month: 10, tag: '亞羅號・八里橋・圓明園', era: 'qing', old: true,
    desc: '1856 年 10 月，廣州水師登上停在珠江的「亞羅號」搜捕海盜，英國領事巴夏禮指控中國人侮辱英國國旗，英國以此開戰；法國隨後以傳教士馬賴被處死為由加入。此時清廷正與太平天國苦戰，南北都要兵。英、法從海上來，目標不是佔領全國，而是打到北京，逼清廷簽約。',
    opening: '這一仗有期限，先看清楚目標是哪幾座城，再決定兵往哪裡放。',
    factions: [['qing', '清廷', '咸豐帝', '奕訢'], ['gb', '英國', '包令', '額爾金', '格蘭特'], ['fr', '法國', '布爾布隆', '葛羅', '蒙托邦'], ['taiping', '太平天國', '洪秀全', '石達開', '李秀成']],
    extra: [SPOT.安慶, SPOT.大沽, fleet('法國艦隊', 790, 738)],
    cities: Object.assign(all('張家口 承德 大同 包頭 延安 蘭州 西安 太原 洛陽 青島 宜昌 貴陽 昆明 成都 重慶 桂林 南寧 福州 保定 濟南', 7000, { train: 32 }), {
      北京: ['qing', 26000, { train: 44 }], 天津: ['qing', 9000, { train: 38 }], 大沽: ['qing', 8000, { train: 42 }], 瀋陽: ['qing', 9000, { train: 36 }], 鄭州: ['qing', 9000, { train: 36 }],
      徐州: ['qing', 14000, { train: 42 }], 合肥: ['qing', 10000, { train: 40 }], 杭州: ['qing', 15000, { train: 42 }], 上海: ['qing', 9000, { train: 38 }], 南昌: ['qing', 13000, { train: 50 }], 長沙: ['qing', 24000, { train: 58 }],
      廣州: ['qing', 7000, { train: 28 }],
      香港: ['gb', 5000, { sea: true, shore: true, train: 78, food: 30000, gold: 6000, pop: 80000, commerce: 300 }], 法國艦隊: ['fr', 2500, { food: 20000, gold: 4000 }],
      南京: ['taiping', 44000, { train: 64, gold: 6000, food: 45000, defense: 860 }], 安慶: ['taiping', 26000, { train: 62, food: 22000 }], 武漢: ['taiping', 13000, { train: 54, food: 12000 }],
    }),
    roads: [['安慶', '南京'], ['安慶', '武漢'], ['安慶', '合肥'], ['安慶', '南昌'], ['大沽', '天津'], sail('法國艦隊', '廣州', [[690, 742]]), sail('法國艦隊', '香港')],
    people: {
      qing: { 北京: '咸豐帝 奕訢 肅順 桂良', 大沽: '僧格林沁', 徐州: '勝保 袁甲三', 杭州: '和春 張國樑', 廣州: '葉名琛', 長沙: '曾國藩 駱秉章 胡林翼 左宗棠', 南昌: '李續賓 彭玉麟 楊岳斌 曾國荃 鮑超' },
      gb: { 香港: '包令 巴夏禮 西馬糜各厘 威妥瑪' }, fr: { 法國艦隊: '布爾布隆 沙內' },
      taiping: { 南京: '洪秀全 韋昌輝 秦日綱 李秀成 蒙得恩 傅善祥', 安慶: '石達開 陳玉成', 武漢: '李世賢 楊輔清' },
    },
    free: { 合肥: '李鴻章 劉銘傳', 福州: '沈葆楨' },
    loyalty: { 韋昌輝: 50, 石達開: 74, 葉名琛: 90, 巴夏禮: 95, 西馬糜各厘: 95, 威妥瑪: 95, 沙內: 95 },
    strategists: { qing: '曾國藩', taiping: '石達開', gb: '巴夏禮', fr: '沙內' },
    stars: { qing: 3, gb: 2, fr: 3, taiping: 4 },
    relations: [['gb', 'fr', 'alliance'], ['qing', 'taiping', 'war'], ['qing', 'gb', 'war'], ['qing', 'fr', 'truce', 13], ['gb', 'taiping', 'truce', 240], ['fr', 'taiping', 'truce', 240]],
    rules: {
      fixed: true, humane: true, sides: { 聯軍: ['gb', 'fr'] }, until: [1860, 12],
      reinforce: [{ city: '香港', faction: 'gb', troops: 350, gold: 500, food: 2200, cap: 26000 }, { city: '法國艦隊', faction: 'fr', troops: 200, gold: 350, food: 1500, cap: 16000 }],
      goals: {
        gb: { type: 'take', keys: ['廣州', '大沽', '天津', '北京'], capital: '北京', text: '1860 年底以前，英法聯軍合力拿下廣州、大沽、天津、北京。由英軍攻進北京評為甲等。',
          win: '聯軍進入北京，《北京條約》簽訂：開放天津、割讓九龍半島南端、賠款八百萬兩', end: '期限已到，英國國會不願再撥款，雙方議和收兵' },
        fr: { type: 'take', keys: ['廣州', '大沽', '天津', '北京'], capital: '北京', text: '1860 年底以前，英法聯軍合力拿下廣州、大沽、天津、北京。由法軍攻進北京評為甲等。',
          win: '聯軍進入北京，《北京條約》簽訂：准許傳教、賠款八百萬兩', end: '期限已到，巴黎決定收兵議和' },
        qing: { type: 'hold', keys: ['廣州', '大沽', '天津', '北京'], lose: ['北京'], text: '守到 1860 年底：廣州、大沽、天津、北京守住越多，評等越高。北京失陷就失敗。',
          win: '外國軍隊未能進京，清廷以對等的條件重訂條約', end: '戰事拖到年底，雙方議和，失去的口岸只能在條約裡談', fall: '北京失陷，圓明園被焚，咸豐帝逃往熱河，清廷簽下《北京條約》' },
        taiping: { type: 'hold', keys: ['南京', '安慶', '杭州', '上海'], lose: ['南京', '安慶'], text: '趁清廷兩面作戰，到 1860 年底握有南京、安慶、杭州、上海；南京與安慶都丟就失敗。',
          win: '天國握有長江下游與最富庶的口岸，與清廷分庭抗禮', end: '外國人與清廷議和，天國將獨自面對湘軍', fall: '天京與安慶都失守，天國的根本動搖' },
      },
    },
    events: [
      { id: 'yf_arrow', title: '亞羅號事件', scene: 'river', cond: { from: [1856, 10] },
        effects: [{ do: 'city_add', city: '廣州', field: 'order', amount: -8 }],
        lines: [say('', '10 月 8 日，廣州水師在珠江登上華人所有、掛過英國旗的「亞羅號」，帶走十二名水手。'), say('巴夏禮', '船上的英國國旗被扯下來了，這是對女王的侮辱！必須道歉、放人！'),
          say('葉名琛', '船是中國人的，執照也早就過期。人可以還，歉不能道。'), say('', '英國軍艦隨即砲轟廣州。')] },
      { id: 'yf_infight', title: '天京事變', scene: 'night', cond: { from: [1856, 11], alive: ['taiping'], general_faction: { 韋昌輝: 'taiping' } },
        effects: [{ do: 'die', general: '韋昌輝' }, { do: 'die', general: '秦日綱' }, { do: 'troops_scale', city: '南京', mult: 0.8, owner: 'taiping' }],
        lines: [say('', '兩個月前，北王韋昌輝率兵殺了東王楊秀清與部屬兩萬餘人。石達開起兵問罪，天王處死北王。'), say('石達開', '大仗還沒打完，自己先流乾了血。')] },
      { id: 'yf_factory', title: '十三行大火', scene: 'night', cond: { from: [1856, 12], until: [1857, 2], owns: { qing: ['廣州'] } },
        effects: [{ do: 'city_scale', city: '廣州', field: 'commerce', mult: 0.85 }],
        lines: [say('', '12 月 14 日深夜，廣州城外的外國商館起火，繁華一百多年的十三行化為灰燼。'), say('西馬糜各厘', '兵力不夠，守不住城。先退回艦上，等本國援軍。')] },
      { id: 'yf_elgin', title: '額爾金與葛羅東來', scene: 'river', cond: { from: [1857, 10] },
        effects: [{ do: 'appear', general: '額爾金', city: '香港', faction: 'gb' }, { do: 'set_ruler', faction: 'gb', general: '額爾金' }, { do: 'appear', general: '葛羅', city: '法國艦隊', faction: 'fr' }, { do: 'set_ruler', faction: 'fr', general: '葛羅' },
          { do: 'land', city: '香港', faction: 'gb', amount: 13000 }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 6000 }, { do: 'relation', a: 'qing', b: 'fr', state: 'war' }],
        lines: [say('', '英國派額爾金為全權代表，途中因印度發生起事，分兵救援而延誤。法國以馬賴神父在廣西被處死為由，派葛羅率軍同行。'), say('額爾金', '（日記）為這樣一件事開戰，我覺得羞愧。但命令就是命令。'), say('葛羅', '先取廣州，再北上找皇帝談。')] },
      { id: 'yf_shi', title: '石達開出走', scene: 'camp', cond: { from: [1857, 6], not_player: 'taiping', general_faction: { 石達開: 'taiping' } },
        effects: [{ do: 'leave', general: '石達開' }, { do: 'troops_scale', city: '安慶', mult: 0.75, owner: 'taiping' }],
        lines: [say('石達開', '天王疑我，我走。願意留的，跟著英王、忠王守好這片地方。')] },
      { id: 'yf_shi_player', title: '翼王的去留', scene: 'camp', cond: { from: [1857, 6], player: 'taiping', general_faction: { 石達開: 'taiping' } }, chooser: 'taiping', aiChoice: 0,
        lines: [say('石達開', '天王處處防我，把大權交給兩位兄長。再留下去，不過是另一個東王。')],
        choices: [
          { label: '由他離去', desc: '石達開下野，安慶兵力減少', effects: [{ do: 'leave', general: '石達開' }, { do: 'troops_scale', city: '安慶', mult: 0.75, owner: 'taiping' }], lines: [say('', '石達開率軍遠走，從此沒有再回天京。')] },
          { label: '罷免兄長，留住翼王', desc: '花 2500 金，石達開留下', effects: [{ do: 'gold', faction: 'taiping', amount: -2500 }, { do: 'loyalty_of', generals: ['石達開'], value: 90 }], lines: [say('洪秀全', '安王、福王的印，朕收回。軍國大事都交給你。')] },
        ] },
      { id: 'yf_canton', title: '廣州陷落', scene: 'night', cond: { from: [1857, 11], held_by: { 廣州: ['gb', 'fr'] }, general_elsewhere: {} },
        effects: [{ do: 'die', general: '葉名琛' }, { do: 'loyalty', faction: 'qing', amount: -4 }],
        lines: [say('', '聯軍砲轟一晝夜後登上廣州城牆。葉名琛不戰、不和、不守，在副都統衙門被俘。'), say('葉名琛', '帶我去見你們的女王，我要當面說理。'), say('', '他被送往加爾各答，自備的糧食吃完後絕食而死。聯軍佔領廣州近四年。')] },
      { id: 'yf_north', title: '聯軍北上', scene: 'river', cond: { from: [1858, 4], alive: ['gb', 'fr'] },
        effects: [{ do: 'road', road: sail('香港', '大沽', SEA_N) }, { do: 'road', road: sail('法國艦隊', '大沽', SEA_N) }, { do: 'land', city: '香港', faction: 'gb', amount: 14000 }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 9000 }],
        lines: [say('額爾金', '在廣州談不出結果。艦隊北上，直接到白河口去談。'), say('', '（從現在起，英法艦隊可以經海路直接攻打大沽。）')] },
      { id: 'yf_tianjin', title: '天津條約', scene: 'palace', cond: { from: [1858, 5], until: [1859, 3], held_by: { 大沽: ['gb', 'fr'], 北京: ['qing'] }, not_player: 'gb' },
        effects: [{ do: 'withdraw', cities: ['大沽', '天津'], base: { gb: '香港', fr: '法國艦隊' }, to: 'qing', garrison: 7000 }, { do: 'relation', a: 'qing', b: 'gb', state: 'truce', months: 14 }, { do: 'relation', a: 'qing', b: 'fr', state: 'truce', months: 14 }, { do: 'gold', faction: 'qing', amount: -1500 }],
        lines: [say('', '大沽砲台失守，聯軍進抵天津。桂良奉命議和，簽下《天津條約》：增開口岸、公使駐京、賠款。'), say('桂良', '條約不過是一張紙，先讓他們退兵再說。'), say('', '俄國趁機以《璦琿條約》取得黑龍江以北六十多萬平方公里土地。聯軍依約退出大沽。')] },
      { id: 'yf_tianjin_gb', title: '天津條約', scene: 'palace', cond: { from: [1858, 5], until: [1859, 3], held_by: { 大沽: ['gb', 'fr'], 北京: ['qing'] }, player: 'gb' }, chooser: 'gb', aiChoice: 0,
        lines: [say('桂良', '增開口岸、公使駐京、賠款，都可以談。請貴軍先退出大沽。'), say('額爾金', '目的已經達到了嗎？')],
        choices: [
          { label: '簽約撤軍', desc: '退出大沽、停戰一年，香港得 4000 金', effects: [{ do: 'withdraw', cities: ['大沽', '天津'], base: { gb: '香港', fr: '法國艦隊' }, to: 'qing', garrison: 7000 }, { do: 'relation', a: 'qing', b: 'gb', state: 'truce', months: 14 }, { do: 'relation', a: 'qing', b: 'fr', state: 'truce', months: 14 }, { do: 'gold', faction: 'gb', amount: 4000 }], lines: [say('', '《天津條約》簽訂，一年後到北京換約。')] },
          { label: '繼續進兵', desc: '不停戰，但清廷調來援兵', effects: [{ do: 'troops', city: '北京', unit: 'tank', amount: 8000, owner: 'qing' }, { do: 'troops', city: '天津', unit: 'inf', amount: 6000, owner: 'qing' }], lines: [say('額爾金', '到北京城下再談。'), say('僧格林沁', '那就戰場上見！')] },
        ] },
      { id: 'yf_seng', title: '僧格林沁整頓大沽', scene: 'camp', cond: { from: [1858, 9], owns: { qing: ['大沽'] }, general_faction: { 僧格林沁: 'qing' } },
        effects: [{ do: 'troops', city: '大沽', unit: 'inf', amount: 7000 }, { do: 'troops', city: '大沽', unit: 'art', amount: 6000 }, { do: 'city_add', city: '大沽', field: 'defense', amount: 180 }, { do: 'city_add', city: '大沽', field: 'train', amount: 22 }, { do: 'relocate', general: '僧格林沁', city: '大沽' }],
        lines: [say('僧格林沁', '去年砲台後面沒有防備，被人一抄就垮。重修！河口要下三道鐵樁。')] },
      { id: 'yf_dagu2', title: '第二次大沽口之戰', scene: 'river', cond: { from: [1859, 6], until: [1859, 12], owns: { qing: ['大沽', '北京'] }, chose: {}, alive: ['gb', 'fr'] }, chooser: 'qing', aiChoice: 0,
        lines: [say('卜魯斯', '我們要經大沽進京換約，清除河口的障礙！'), say('桂良', '請由北塘登岸，朝廷已備好車馬。'), say('僧格林沁', '他們帶著十幾艘軍艦來「換約」，讓不讓？')],
        choices: [
          { label: '開砲攔阻', desc: '大勝一場，但戰爭重啟，聯軍明年大舉而來', effects: [{ do: 'relation', a: 'qing', b: 'gb', state: 'war' }, { do: 'relation', a: 'qing', b: 'fr', state: 'war' }, { do: 'troops_scale', city: '香港', mult: 0.8, owner: 'gb' }, { do: 'loyalty', faction: 'qing', amount: 10 }], lines: [say('', '6 月 25 日，英艦強闖河口，大沽砲台開火，擊沉擊傷英艦多艘，英軍死傷四百餘人，艦隊司令何伯受傷。'), say('僧格林沁', '二十年來，頭一回把洋船打回去！'), say('', '消息傳到倫敦與巴黎，兩國決定派出更大的遠征軍。')] },
          { label: '請使節進京換約', desc: '依約開放，戰爭提前結束並評等', effects: [{ do: 'gold', faction: 'qing', amount: -2000 }, { do: 'settle' }], lines: [say('奕訢', '換了約，南邊的長毛才有兵去打。忍一時吧。'), say('', '（若是如此，就不會有後來的八里橋與圓明園。這是虛構的走向。）')] },
        ], effects: [{ do: 'appear', general: '卜魯斯', city: '香港', faction: 'gb' }, { do: 'appear', general: '何伯', city: '香港', faction: 'gb' }] },
      { id: 'yf_east', title: '李秀成東征', scene: 'field', cond: { from: [1860, 5], alive: ['taiping'], owns: { taiping: ['南京'], qing: ['杭州'] }, general_faction: { 李秀成: 'taiping' } },
        effects: [{ do: 'troops_scale', city: '杭州', mult: 0.5 }, { do: 'troops_scale', city: '上海', mult: 0.7, owner: 'qing' }, { do: 'troops', city: '南京', unit: 'inf', amount: 8000 }],
        lines: [say('', '太平軍再破江南大營，蘇南震動。'), say('李秀成', '上海有洋人，暫時不要招惹；先把蘇州、杭州拿下來。')] },
      { id: 'yf_1860', title: '萬艦東來', scene: 'river', cond: { from: [1860, 5], alive: ['gb', 'fr'], state: ['qing', 'gb', 'war'] },
        effects: [{ do: 'appear', general: '格蘭特', city: '香港', faction: 'gb' }, { do: 'appear', general: '納皮爾', city: '香港', faction: 'gb' }, { do: 'appear', general: '蒙托邦', city: '法國艦隊', faction: 'fr' }, { do: 'appear', general: '科林諾', city: '法國艦隊', faction: 'fr' },
          { do: 'land', city: '香港', faction: 'gb', amount: 38000 }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 24000 }, { do: 'troops_scale', city: '大沽', mult: 0.6, owner: 'qing' }],
        lines: [say('格蘭特', '不走河口。從北塘登陸，繞到砲台背後。'), say('蒙托邦', '新式的線膛砲打得又遠又準，砲台撐不了多久。'), say('', '英軍一萬餘人、法軍七千人、軍艦與運輸船兩百艘集結在渤海。')] },
      { id: 'yf_parkes', title: '通州談判破裂', scene: 'night', cond: { from: [1860, 7], held_by: { 天津: ['gb', 'fr'], 北京: ['qing'] } }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '聯軍佔領天津，雙方在通州談判。巴夏禮堅持使節面見皇帝不行跪拜禮。'), say('肅順', '此人屢次無禮，不如先扣下來。')],
        choices: [
          { label: '扣押談判代表', desc: '北京士氣上升，但聯軍加派兵力', effects: [{ do: 'city_add', city: '北京', field: 'train', amount: 8 }, { do: 'land', city: '香港', faction: 'gb', amount: 5000 }], lines: [say('巴夏禮', '你們會後悔的！'), say('', '巴夏禮等三十九人被扣押，其中二十一人死在獄中。聯軍以此為由進攻北京，後來又以此為由焚燒圓明園。')] },
          { label: '接受條件，就此議和', desc: '戰爭結束，依守住的城評等', effects: [{ do: 'settle' }], lines: [say('奕訢', '面子事小，京師事大。簽吧。')] },
        ] },
      { id: 'yf_bali', title: '八里橋', scene: 'field', cond: { from: [1860, 7], held_by: { 天津: ['gb', 'fr'], 北京: ['qing'] }, after: ['yf_parkes'], general_faction: { 僧格林沁: 'qing' } },
        effects: [{ do: 'troops_scale', city: '北京', mult: 0.8 }],
        lines: [say('僧格林沁', '蒙古馬隊，跟我衝！'), say('', '9 月 21 日，數萬騎兵在八里橋一次又一次衝向聯軍的方陣，倒在排槍與霰彈之下。'), say('蒙托邦', '他們很勇敢。但勇敢擋不住砲彈。'), say('', '通往北京的路，打開了。')] },
      { id: 'yf_yuanming', title: '火燒圓明園', scene: 'night', cond: { from: [1857, 1], held_by: { 北京: ['gb', 'fr'] } },
        effects: [{ do: 'city_scale', city: '北京', field: 'commerce', mult: 0.7 }, { do: 'city_add', city: '北京', field: 'order', amount: -25 }],
        lines: [say('', '咸豐帝逃往熱河。法軍與英軍先後闖入圓明園，搶走一百五十年的收藏；10 月 18 日，額爾金下令縱火，大火燒了三天。'), say('', '法國作家雨果後來寫道：「有一天，兩個強盜闖進了圓明園，一個搶劫，一個放火。」'), say('奕訢', '……拿筆來。')] },
      { id: 'yf_beijing', title: '北京條約', scene: 'palace', cond: { from: [1857, 1], player: 'taiping', after: ['yf_yuanming'] },
        effects: [{ do: 'withdraw', cities: ['北京', '天津', '大沽'], base: { gb: '香港', fr: '法國艦隊' }, to: 'qing', garrison: 9000 }, { do: 'relation', a: 'qing', b: 'gb', state: 'truce', months: 240 }, { do: 'relation', a: 'qing', b: 'fr', state: 'truce', months: 240 }],
        lines: [say('', '清廷與英、法簽訂《北京條約》，聯軍撤出北京。外國人拿到了想要的條件，開始覺得清廷比天國更值得扶持。'), say('洪仁玕', '洋人的船砲，接下來會對著誰？')] },
    ],
  };

  // ============================================================
  // 三、甲午戰爭（1894～1895）
  // ============================================================
  const SEA_JP = [[987, 270], [944, 212]];
  const JIAWU = {
    id: '1894', title: '甲午戰爭', year: 1894, month: 7, tag: '平壤・黃海・馬關', era: 'qing', old: true, aside: '各省觀望',
    desc: '1894 年春，朝鮮爆發東學黨起事，中日兩國先後出兵，事後日本拒絕撤軍，並於 7 月 25 日在豐島海面擊沉運兵的「高陞號」。北洋大臣李鴻章苦心經營二十年的海陸軍，要面對明治維新後的新式軍隊。這場仗在朝鮮、黃海與遼東進行；南方各省多半觀望，被說成是「李鴻章一個人的戰爭」。',
    opening: '海權決定一切。先看制海權在誰手上，再看哪幾座城會先被打。',
    factions: [['qing', '清廷', '光緒帝', '奕訢'], ['jp', '日本', '伊藤博文', '山縣有朋', '大山巖']],
    extra: [SPOT.大沽, SPOT.旅順, SPOT.威海衛, SPOT.平壤, fleet('日本艦隊', 960, 366)],
    cities: {
      北京: ['qing', 22000, { train: 42 }], 天津: ['qing', 14000, { train: 56 }], 大沽: ['qing', 6000, { train: 56 }], 保定: ['qing', 8000, { train: 44 }], 瀋陽: ['qing', 14000, { train: 50 }], 承德: ['qing', 5000, { train: 36 }], 張家口: ['qing', 5000, { train: 36 }],
      濟南: ['qing', 8000, { train: 42 }], 青島: ['qing', 5000, { train: 42 }], 旅順: ['qing', 13000, { train: 46, food: 14000 }], 威海衛: ['qing', 14000, { train: 60, food: 14000, mix: { inf: 5000, tank: 0, art: 3000, air: 0, navy: 6000 } }],
      平壤: ['qing', 9000, { train: 36, food: 9000 }],
      日本艦隊: ['jp', 30000, { food: 50000, gold: 9000 }],
    },
    roads: [['大沽', '天津'], ['平壤', '瀋陽'], ['旅順', '瀋陽'], ['威海衛', '濟南'], ['威海衛', '青島'], sail('威海衛', '旅順', [[950, 226], [922, 200]]), sail('大沽', '旅順', [[866, 200]]), sail('日本艦隊', '平壤', [[986, 262], [980, 180]])],
    people: {
      qing: { 北京: '光緒帝 慈禧太后 翁同龢 奕訢 張蔭桓', 天津: '李鴻章 袁世凱 漢納根', 大沽: '羅榮光', 瀋陽: '依克唐阿 宋慶 聶士成', 旅順: '徐邦道', 威海衛: '丁汝昌 鄧世昌 劉步蟾 林泰曾 林永升 方伯謙', 平壤: '葉志超 左寶貴 衛汝貴 馬玉崑', 濟南: '李秉衡' },
      jp: { 日本艦隊: '伊藤博文 陸奧宗光 川上操六 山縣有朋 大山巖 伊東祐亨 野津道貫 立見尚文 大島義昌 東鄉平八郎 乃木希典 山地元治 桂太郎' },
    },
    free: { 北京: '康有為 梁啟超', 保定: '吳大澂' },
    loyalty: { 葉志超: 55, 衛汝貴: 55, 方伯謙: 60, 鄧世昌: 100, 左寶貴: 100 },
    strategists: { qing: '李鴻章', jp: '川上操六' },
    stars: { qing: 5, jp: 2 },
    relations: [['qing', 'jp', 'war']],
    rules: {
      fixed: true, humane: true, until: [1895, 6], income: { qing: TK.TUNING.foreign.qingIncome },
      reinforce: [{ city: '日本艦隊', faction: 'jp', troops: 2300, gold: 1200, food: 7000, cap: 34000 }],
      goals: {
        jp: { type: 'take', keys: ['平壤', '旅順', '威海衛'], fast: [1895, 3], text: '1895 年 6 月以前拿下平壤、旅順、威海衛；3 月以前完成評為甲等。拖得越久，列強越可能插手。',
          win: '北洋海軍覆滅，清廷派李鴻章赴馬關議和，簽訂《馬關條約》', end: '戰費用盡，列強出面調停，兩國停戰' },
        qing: { type: 'hold', keys: ['平壤', '旅順', '威海衛', '瀋陽'], lose: ['旅順', '威海衛'], text: '守到 1895 年 6 月：平壤、旅順、威海衛、瀋陽守住越多，評等越高。旅順與威海衛都失守就失敗。',
          win: '日軍久攻不下，列強調停，兩國各自撤出朝鮮', end: '戰爭拖到夏天，兩國議和，朝鮮的地位重新商定', fall: '旅順、威海衛相繼失守，北洋海軍覆滅，李鴻章在馬關簽約：割讓遼東、台灣、澎湖，賠款二億兩' },
      },
    },
    epilogue: [{ title: '戰後', scene: 'palace', lines: [say('', '《馬關條約》簽訂後六天，俄、德、法三國出面干涉，日本交還遼東，清廷再付三千萬兩。台灣官民不願割讓，抵抗了五個月。'), say('康有為', '拒和、遷都、變法！一千三百名舉人，聯名上書！'), say('', '「公車上書」沒有送到皇帝手上，但變法的聲音再也壓不住了。')] }],
    events: [
      { id: 'jw_start', title: '豐島海戰', scene: 'river', cond: { from: [1894, 7] },
        effects: [{ do: 'troops', city: '平壤', unit: 'inf', amount: -1000, owner: 'qing' }],
        lines: [say('', '7 月 25 日清晨，日艦在豐島海面攻擊北洋海軍，隨後擊沉運兵船「高陞號」，八百多名清兵遇難。'), say('東鄉平八郎', '「浪速」艦長，對這件事負全部責任。'), say('', '8 月 1 日，兩國同時宣戰。')] },
      { id: 'jw_policy', title: '主戰與主和', scene: 'palace', cond: { from: [1894, 8], alive: ['qing', 'jp'], owns: { qing: ['平壤'] } }, chooser: 'qing', aiChoice: 0,
        lines: [say('翁同龢', '小小島國，竟敢如此！皇上，朝野都主戰！'), say('李鴻章', '北洋的船多年沒有添過一門新砲，陸軍分散各地。能拖一天，就多一天準備。'), say('光緒帝', '……')],
        choices: [
          { label: '增兵朝鮮，決一死戰', desc: '平壤增兵 5000，天津、瀋陽兵力減少', effects: [{ do: 'troops', city: '平壤', unit: 'inf', amount: 5000 }, { do: 'troops', city: '天津', unit: 'inf', amount: -2000, owner: 'qing' }, { do: 'troops', city: '瀋陽', unit: 'inf', amount: -3000, owner: 'qing' }], lines: [say('左寶貴', '奉命守平壤，人在城在。')] },
          { label: '退守鴨綠江，鞏固旅威', desc: '平壤只留少數兵，旅順、瀋陽、威海衛加強', effects: [{ do: 'troops', city: '平壤', unit: 'inf', amount: -7000, owner: 'qing' }, { do: 'troops', city: '旅順', unit: 'inf', amount: 5000 }, { do: 'troops', city: '瀋陽', unit: 'inf', amount: 4000 }, { do: 'city_add', city: '威海衛', field: 'defense', amount: 100 }, { do: 'loyalty', faction: 'qing', amount: -4 }], lines: [say('李鴻章', '朝鮮可以再爭，旅順、威海丟了，海軍就沒有家了。')] },
        ] },
      { id: 'jw_yellow', title: '黃海海戰', scene: 'river', cond: { from: [1894, 9], owns: { qing: ['威海衛'] }, alive: ['jp'] }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '9 月 17 日，北洋艦隊護送援軍後，在大東溝海面與日本聯合艦隊相遇。'), say('丁汝昌', '敵艦十二艘，航速比我們快，砲也比我們新。'), say('鄧世昌', '我輩從軍衛國，早把生死置之度外。')],
        choices: [
          { label: '全隊迎戰', desc: '威海衛水師損失過半、日本艦隊也受創；日軍取得制海權', effects: [{ do: 'troops', city: '威海衛', unit: 'navy', amount: -3500, owner: 'qing' }, { do: 'troops', city: '日本艦隊', unit: 'navy', amount: -1500, owner: 'jp' }, { do: 'die', general: '鄧世昌' }, { do: 'die', general: '林永升' }, { do: 'leave', general: '方伯謙' }, { do: 'road', road: sail('日本艦隊', '旅順', SEA_JP) }, { do: 'road', road: sail('日本艦隊', '威海衛', [[982, 290]]) }],
            lines: [say('', '激戰五小時。「致遠」彈藥將盡，艦身傾斜。'), say('鄧世昌', '倭艦專恃「吉野」，沉了它，就能奪敵之氣！全速撞上去！'), say('', '「致遠」中雷沉沒，全艦二百餘人只有七人生還。北洋艦隊失去五艦，退回旅順，從此讓出了制海權。')] },
          { label: '避戰保船', desc: '水師全數保留在威海衛，但日軍可自由登陸', effects: [{ do: 'road', road: sail('日本艦隊', '旅順', SEA_JP) }, { do: 'road', road: sail('日本艦隊', '威海衛', [[982, 290]]) }, { do: 'land', city: '日本艦隊', faction: 'jp', amount: 4000 }, { do: 'loyalty', faction: 'qing', amount: -5 }], lines: [say('李鴻章', '有船在，敵人就不敢放手登陸。「猛虎在山」之勢，不可輕動。'), say('', '海面讓給了對方。日本運兵船開始往遼東集結。')] },
        ] },
      { id: 'jw_pyongyang', title: '平壤失守', scene: 'field', cond: { from: [1894, 8], held_by: { 平壤: ['jp'] } },
        effects: [{ do: 'die', general: '左寶貴' }, { do: 'leave', general: '葉志超' }],
        lines: [say('左寶貴', '（穿上御賜的黃馬褂，登上玄武門）我在這裡，看誰敢退！'), say('', '左寶貴中砲陣亡。主帥葉志超掛起白旗，趁夜棄城，一路退過鴨綠江。')] },
      { id: 'jw_birthday', title: '太后六旬萬壽', scene: 'palace', cond: { from: [1894, 10], alive: ['qing'], owns: { qing: ['北京'] } }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '慈禧太后六十大壽將至，從頤和園到紫禁城沿途要搭建彩棚戲台，花費數百萬兩。'), say('翁同龢', '前線缺餉缺彈，慶典可否停辦？'), say('慈禧太后', '今日令我不歡者，我亦將令彼終身不歡。')],
        choices: [
          { label: '照常慶祝', desc: '北京金 −2000，太后與朝臣忠誠不變', effects: [{ do: 'city_scale', city: '北京', field: 'gold', mult: 0.5 }], lines: [say('', '頤和園的戲還沒唱完，旅順失守的電報就到了。')] },
          { label: '停辦，經費撥給前線', desc: '旅順、威海衛得錢糧與援兵，朝中不滿', effects: [{ do: 'city_add', city: '旅順', field: 'gold', amount: 1500 }, { do: 'city_add', city: '威海衛', field: 'gold', amount: 1500 }, { do: 'troops', city: '旅順', unit: 'art', amount: 2500, owner: 'qing' }, { do: 'troops', city: '威海衛', unit: 'art', amount: 2500, owner: 'qing' }, { do: 'loyalty_of', generals: ['慈禧太后', '奕訢'], value: 60 }], lines: [say('光緒帝', '前方將士在流血，朕不能在這裡看戲。')] },
        ] },
      { id: 'jw_second', title: '第二軍出征', scene: 'river', cond: { from: [1894, 10], alive: ['jp'] },
        effects: [{ do: 'land', city: '日本艦隊', faction: 'jp', amount: 22000 }],
        lines: [say('大山巖', '第二軍兩萬五千人，目標旅順。'), say('陸奧宗光', '打得越快越好。英、俄都在看，拖下去就會有人來勸架。')] },
      { id: 'jw_shandong', title: '山東作戰', scene: 'river', cond: { from: [1895, 1], alive: ['jp'], after: ['jw_yellow'] },
        effects: [{ do: 'land', city: '日本艦隊', faction: 'jp', amount: 14000 }],
        lines: [say('', '日軍在山東半島東端的榮成灣登陸，從陸路包抄威海衛。'), say('伊東祐亨', '艦隊封住海口。陸上的砲台一落，港裡的船就沒有地方躲了。')] },
      { id: 'jw_lushun', title: '旅順陷落', scene: 'night', cond: { from: [1894, 9], held_by: { 旅順: ['jp'] } },
        effects: [{ do: 'city_scale', city: '旅順', field: 'pop', mult: 0.3 }, { do: 'city_add', city: '旅順', field: 'order', amount: -40 }],
        lines: [say('', '號稱「東洋第一堡壘」的旅順，守軍各自逃散，只有徐邦道率部力戰。'), say('', '日軍進城後連續數日殺害平民，外國記者把見聞寫成報導，各國震驚。遇難者以千計，當地至今有「萬忠墓」。')] },
      { id: 'jw_wei', title: '威海衛的最後', scene: 'river', cond: { from: [1894, 9], held_by: { 威海衛: ['jp'] } },
        effects: [{ do: 'die', general: '丁汝昌' }, { do: 'die', general: '劉步蟾' }, { do: 'die', general: '林泰曾' }],
        lines: [say('', '日軍從背後攻下岸上砲台，用北洋自己的大砲轟擊港內的軍艦。'), say('伊東祐亨', '（勸降信）大廈將傾，獨木難支。請閣下東渡，以待來日。'), say('丁汝昌', '我知事必出此，然我必先死，斷不能坐睹此事。'), say('', '丁汝昌、劉步蟾先後自盡。亞洲第一的艦隊，至此全軍覆沒。')] },
      { id: 'jw_peace', title: '李鴻章請和', scene: 'palace', cond: { from: [1895, 1], player: 'qing', lost_keys: 1 }, chooser: 'qing', aiChoice: 1,
        lines: [say('張蔭桓', '戰場上討不回來的，談判桌上也討不回來。但現在談，總比京師被圍時談好。'), say('李鴻章', '皇上若決定議和，這趟差事只有我能去。')],
        choices: [
          { label: '派使議和', desc: '戰爭結束，依目前守住的城評等', effects: [{ do: 'settle' }], lines: [say('李鴻章', '七十三歲的人了，還要飄洋過海去受辱。走吧。')] },
          { label: '繼續作戰', desc: '全國輿論支持，忠誠上升', effects: [{ do: 'loyalty', faction: 'qing', amount: 6 }, { do: 'troops', city: '天津', unit: 'inf', amount: 5000, owner: 'qing' }], lines: [say('翁同龢', '敵人戰線拉長，兵餉也快用完了。撐下去！')] },
        ] },
      { id: 'jw_peace_jp', title: '列強調停', scene: 'palace', cond: { from: [1895, 4], player: 'jp' }, chooser: 'jp', aiChoice: 1,
        lines: [say('陸奧宗光', '俄、德、法的公使都來過了。國庫也撐不了幾個月。')],
        choices: [
          { label: '見好就收', desc: '戰爭結束，依目前拿下的城評等', effects: [{ do: 'settle' }], lines: [say('伊藤博文', '戰爭是為了談判。條件夠了，就停。')] },
          { label: '再打一輪', desc: '本國再送 6000 兵', effects: [{ do: 'land', city: '日本艦隊', faction: 'jp', amount: 6000 }], lines: [say('山縣有朋', '再給前線兩個月。')] },
        ] },
    ],
  };

  // ============================================================
  // 四、八國聯軍（1900～1901）
  // ============================================================
  const BAY = [[987, 262], [930, 212]];
  const LEAGUE = ['jp', 'ru', 'gb', 'fr', 'us', 'de', 'it', 'at'];
  const NAME8 = { jp: '日本', ru: '俄國', gb: '英國', fr: '法國', us: '美國', de: '德國', it: '義大利', at: '奧匈' };
  const goal8 = (id) => ({ type: 'take', keys: ['大沽', '天津', '北京'], capital: '北京',
    text: `1901 年 9 月以前，八國合力拿下大沽、天津、北京，解救使館。由${NAME8[id]}軍隊攻進北京評為甲等，拿下大沽或天津評為乙等。`,
    win: '聯軍進入北京，使館解圍，各國與清廷議定《辛丑和約》', end: '聯軍久戰無功，各國各自撤兵議和' });
  const GENGZI = {
    id: '1900', title: '八國聯軍', year: 1900, month: 5, tag: '義和團・使館之圍・東南互保', era: 'qing', old: true, aside: '各省觀望',
    desc: '甲午之後，列強爭相劃分勢力範圍；1898 年的戊戌變法只維持了一百零三天。山東、直隸連年旱災，教案頻傳，「扶清滅洋」的義和團湧向北京與天津。1900 年 6 月，慈禧太后向各國宣戰，日、俄、英、法、美、德、義、奧八國派兵登陸大沽；而南方的督撫卻與各國約定互不相犯。可以選清廷、東南督撫，或八國中的任何一國。',
    opening: '北方要變天了。先看清楚自己的目標與期限，再想下一步。',
    factions: [['qing', '清廷', '慈禧太后', '光緒帝', '榮祿'], ['dongnan', '東南督撫', '劉坤一', '張之洞', '李鴻章'], ['jp', '日本', '山縣有朋', '福島安正', '山口素臣'], ['ru', '俄國', '阿列克謝耶夫', '利涅維奇'],
      ['gb', '英國', '竇納樂', '西摩爾', '蓋斯利'], ['fr', '法國', '畢盛', '福里'], ['us', '美國', '沙飛', '康格'], ['de', '德國', '葉世克', '瓦德西', '萊塞爾'], ['it', '義大利', '薩爾瓦葛', '加里奧尼'], ['at', '奧匈', '蒙特庫科利', '特拉普']],
    extra: [SPOT.大沽, SPOT.旅順, SPOT.威海衛, fleet('日本艦隊', 938, 332), fleet('美國艦隊', 1006, 340), fleet('法國艦隊', 938, 394), fleet('義國艦隊', 1006, 402), fleet('奧國艦隊', 966, 454), fleet('海參崴', 985, 16, { label: '是俄國遠東的基地，無法進攻', shore: true })],
    cities: {
      北京: ['qing', 20000, { train: 40, food: 34000 }], 天津: ['qing', 9000, { train: 46 }], 大沽: ['qing', 5000, { train: 52 }], 保定: ['qing', 8000, { train: 42 }], 瀋陽: ['qing', 13000, { train: 40 }], 承德: ['qing', 5000, { train: 36 }], 張家口: ['qing', 5000, { train: 36 }],
      太原: ['qing', 7000, { train: 40 }], 西安: ['qing', 7000, { train: 40 }], 鄭州: ['qing', 7000, { train: 40 }], 洛陽: ['qing', 5000, { train: 38 }], 大同: ['qing', 4000, { train: 36 }], 延安: ['qing', 4000, { train: 36 }],
      南京: ['dongnan', 20000, { train: 56 }], 武漢: ['dongnan', 20000, { train: 62 }], 上海: ['dongnan', 9000, { train: 52 }], 廣州: ['dongnan', 14000, { train: 50 }], 濟南: ['dongnan', 16000, { train: 74 }], 杭州: ['dongnan', 8000, { train: 46 }], 長沙: ['dongnan', 8000, { train: 48 }], 合肥: ['dongnan', 6000, { train: 44 }], 南昌: ['dongnan', 6000, { train: 44 }], 福州: ['dongnan', 7000, { train: 46 }], 徐州: ['dongnan', 7000, { train: 46 }],
      旅順: ['ru', 9000, { train: 72, food: 16000, gold: 4000 }], 海參崴: ['ru', 6000, { food: 30000, gold: 4000 }], 威海衛: ['gb', 7000, { train: 74, food: 14000, gold: 5000 }], 青島: ['de', 5000, { train: 74, food: 12000, gold: 4000 }],
      日本艦隊: ['jp', 9000, { food: 26000, gold: 5000 }], 美國艦隊: ['us', 5000, { food: 18000, gold: 5000 }], 法國艦隊: ['fr', 5500, { food: 18000, gold: 4000 }], 義國艦隊: ['it', 3500, { food: 14000, gold: 3000 }], 奧國艦隊: ['at', 3000, { food: 14000, gold: 3000 }],
    },
    roads: [['大沽', '天津'], ['旅順', '瀋陽'], ['威海衛', '濟南'], ['威海衛', '青島'], ['海參崴', '瀋陽'], sail('旅順', '大沽', [[866, 200]]), sail('威海衛', '大沽', [[950, 226], [915, 210]]), sail('威海衛', '旅順', [[950, 226], [922, 200]]), sail('青島', '大沽', [[950, 292], ...BAY]),
      ...['日本艦隊', '美國艦隊', '法國艦隊', '義國艦隊', '奧國艦隊'].map((f) => sail(f, '大沽', BAY))],
    people: {
      qing: { 北京: '慈禧太后 光緒帝 榮祿 載漪 剛毅 董福祥 許景澄 袁昶 奕劻', 天津: '裕祿 聶士成 馬玉崑', 大沽: '羅榮光', 瀋陽: '增祺 壽山', 保定: '宋慶', 太原: '李秉衡' },
      dongnan: { 南京: '劉坤一', 武漢: '張之洞 黎元洪', 上海: '盛宣懷', 廣州: '李鴻章', 濟南: '袁世凱 馮國璋 段祺瑞 王士珍' },
      jp: { 日本艦隊: '山縣有朋 桂太郎 福島安正 山口素臣 秋山好古 東鄉平八郎' }, ru: { 旅順: '阿列克謝耶夫 斯特塞爾', 海參崴: '利涅維奇 格里布斯基' },
      gb: { 威海衛: '竇納樂 西摩爾' }, fr: { 法國艦隊: '畢盛 福里 華倫' }, us: { 美國艦隊: '沙飛 康格 利斯庫姆 巴特勒' }, de: { 青島: '葉世克 萊塞爾 穆默' }, it: { 義國艦隊: '薩爾瓦葛 加里奧尼' }, at: { 奧國艦隊: '蒙特庫科利 特拉普' },
    },
    free: { 天津: '曹福田 張德成', 武漢: '唐才常', 上海: '赫德', 廣州: '鄭士良' },
    loyalty: { 許景澄: 80, 袁昶: 80, 載漪: 95, 羅榮光: 100 },
    strategists: { qing: '榮祿', dongnan: '張之洞', jp: '福島安正', gb: '西摩爾' },
    stars: { qing: 5, dongnan: 2, jp: 2, ru: 2, gb: 2, fr: 3, us: 3, de: 4, it: 5, at: 5 },
    relations: [].concat(...LEAGUE.map((a, i) => LEAGUE.slice(i + 1).map((b) => [a, b, 'alliance']).concat([[a, 'qing', 'truce', 1], [a, 'dongnan', 'truce', 48]])), [['qing', 'dongnan', 'alliance', 48]]),
    rules: {
      fixed: true, humane: true, sides: { 聯軍: LEAGUE }, until: [1901, 9], income: { qing: TK.TUNING.foreign.qingIncome },
      reinforce: [{ city: '日本艦隊', faction: 'jp', troops: 900, gold: 700, food: 4500, cap: 36000, until: [1900, 12] }, { city: '旅順', faction: 'ru', troops: 700, gold: 500, food: 3500, cap: 24000, until: [1900, 12] }, { city: '海參崴', faction: 'ru', troops: 900, gold: 500, food: 4000, cap: 26000, until: [1900, 12] },
        { city: '威海衛', faction: 'gb', troops: 700, gold: 700, food: 3500, cap: 20000, until: [1900, 12] }, { city: '青島', faction: 'de', troops: 500, gold: 600, food: 3000, cap: 20000, until: [1901, 3] }, { city: '法國艦隊', faction: 'fr', troops: 600, gold: 600, food: 3000, cap: 18000, until: [1901, 1] },
        { city: '美國艦隊', faction: 'us', troops: 600, gold: 700, food: 3000, cap: 16000, until: [1900, 10] }, { city: '義國艦隊', faction: 'it', troops: 400, gold: 500, food: 2200, cap: 12000, until: [1901, 1] }, { city: '奧國艦隊', faction: 'at', troops: 350, gold: 500, food: 2000, cap: 10000, until: [1901, 1] }],
      goals: Object.assign(Object.fromEntries(LEAGUE.map((id) => [id, Object.assign(goal8(id), id === 'ru' ? { also: ['瀋陽'] } : {})])), {
        qing: { type: 'hold', keys: ['大沽', '天津', '北京', '瀋陽'], lose: ['北京'], text: '守到 1901 年 9 月：大沽、天津、北京、瀋陽守住越多，評等越高。北京失陷就失敗。',
          win: '聯軍止步於海口，各國以保護僑民為條件議和，清廷保住了京師', end: '戰事停在直隸，雙方議和，賠款與駐軍的條件比辛丑年寬了許多', fall: '北京失陷，兩宮西逃，李鴻章簽下《辛丑和約》：賠款四億五千萬兩，外國在京津駐軍' },
        dongnan: { type: 'guard', keys: ['南京', '武漢', '上海', '廣州', '濟南'], text: '到 1901 年 9 月，南京、武漢、上海、廣州、濟南五城不失；五城平均民心 80 以上評為甲等、65 以上乙等。',
          end: '東南半壁未遭戰火，但朝廷的號令從此出不了直隸' },
      }),
    },
    epilogue: [
      { title: '辛丑之後', scene: 'palace', lines: [say('', '《辛丑和約》賠款四億五千萬兩，正好是當時中國人口的數目。清廷推行新政：練新軍、辦學堂，1905 年廢除了一千三百年的科舉。'), say('張之洞', '科舉一廢，讀書人該往哪裡去？'), say('', '許多人去了日本。同一年，孫中山與黃興在東京成立同盟會。')] },
      { title: '黃花岡', scene: 'night', lines: [say('', '1911 年 4 月 27 日，黃興率領一百多名革命黨人攻打兩廣總督署，激戰一夜後失敗，七十二位烈士合葬在廣州黃花岡。'), say('', '林覺民在起義前三天寫信給妻子：「吾至愛汝，即此愛汝一念，使吾勇於就死也。」'), say('', '半年之後，武昌城頭響起了槍聲……（接續：辛亥革命）')] },
    ],
    next: '1911',
    events: [
      { id: 'gz_wuxu', title: '戊戌變法（回顧）', scene: 'palace', cond: { from: [1900, 5], until: [1900, 5] }, effects: [],
        lines: [say('', '兩年前，光緒帝重用康有為、梁啟超等人，一百零三天裡頒布上百道變法詔令，直到太后重新訓政。'), say('光緒帝', '（瀛台）……鐵路、學堂、報館，本來都要辦的。'), say('', '譚嗣同拒絕逃走：「各國變法，無不從流血而成。今日中國未聞有因變法而流血者，有之，請自嗣同始。」')] },
      { id: 'gz_boxer', title: '義和團進京', scene: 'camp', cond: { from: [1900, 5], owns: { qing: ['北京'] } }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '久旱不雨的直隸，無數農民紮起紅頭巾，練拳燒香，拆鐵路、燒教堂，許多中國教民也遭殺害。'), say('載漪', '義民有神靈護體，刀槍不入，正可以用來對付洋人！'), say('袁昶', '春秋之義，兩國交兵不斬來使；拳匪之術，萬不可恃！')],
        choices: [
          { label: '招撫義和團', desc: '北京、天津各得 6000 民兵，但民心與訓練大降', effects: [{ do: 'troops', city: '北京', unit: 'inf', amount: 6000 }, { do: 'troops', city: '天津', unit: 'inf', amount: 6000, owner: 'qing' }, { do: 'city_add', city: '北京', field: 'train', amount: -10 }, { do: 'city_add', city: '天津', field: 'train', amount: -8 }, { do: 'city_add', city: '北京', field: 'order', amount: -20 }, { do: 'city_add', city: '天津', field: 'order', amount: -20 }, { do: 'join', general: '曹福田', faction: 'qing' }, { do: 'join', general: '張德成', faction: 'qing' }], lines: [say('慈禧太后', '法術不足恃，豈人心亦不足恃乎？'), say('', '數萬團民湧入京城。')] },
          { label: '派兵解散義和團', desc: '兵力略減，京津秩序與訓練上升', effects: [{ do: 'troops', city: '天津', unit: 'inf', amount: -2000, owner: 'qing' }, { do: 'city_add', city: '北京', field: 'order', amount: 8 }, { do: 'city_add', city: '天津', field: 'train', amount: 12 }, { do: 'city_add', city: '北京', field: 'train', amount: 10 }, { do: 'loyalty_of', generals: ['載漪', '剛毅'], value: 45 }, { do: 'loyalty_of', generals: ['聶士成', '許景澄', '袁昶'], value: 98 }], lines: [say('聶士成', '拆鐵路的，不管打什麼旗號，都是亂民。'), say('', '各國仍然不信任朝廷，軍艦繼續往大沽集結。')] },
        ] },
      { id: 'gz_seymour', title: '西摩爾遠征', scene: 'field', cond: { from: [1900, 6], until: [1900, 6], alive: ['gb'], owns: { qing: ['天津'] } },
        effects: [{ do: 'troops', city: '威海衛', unit: 'inf', amount: -800, owner: 'gb' }, { do: 'city_add', city: '天津', field: 'train', amount: 4 }],
        lines: [say('西摩爾', '兩千人搭火車去北京，今天晚上就能到使館吃飯。'), say('', '鐵路被拆，聯軍在廊坊、楊村遭到清軍與義和團夾擊，走了十六天才退回天津。')] },
      { id: 'gz_war', title: '大沽與宣戰', scene: 'palace', cond: { from: [1900, 6], alive: ['qing'] },
        effects: [...LEAGUE.map((f) => ({ do: 'relation', a: f, b: 'qing', state: 'war' })), { do: 'land', city: '日本艦隊', faction: 'jp', amount: 24000 }, { do: 'land', city: '旅順', faction: 'ru', amount: 17000 }, { do: 'land', city: '威海衛', faction: 'gb', amount: 14000 }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 9000 }, { do: 'land', city: '美國艦隊', faction: 'us', amount: 9000 }, { do: 'land', city: '義國艦隊', faction: 'it', amount: 5000 }, { do: 'land', city: '奧國艦隊', faction: 'at', amount: 4500 }],
        lines: [say('', '6 月 17 日，各國海軍發出最後通牒，要求交出大沽砲台。'), say('羅榮光', '守土有責，砲台在，我在！'), say('慈禧太后', '與其苟且圖存，貽羞萬古，孰若大張撻伐，一決雌雄！'), say('', '德國公使克林德在北京街頭被槍殺，清廷於 21 日下詔宣戰。')] },
      { id: 'gz_legation', title: '使館被圍', scene: 'night', cond: { from: [1900, 6], owns: { qing: ['北京'] }, after: ['gz_war'] }, chooser: 'qing', aiChoice: 0,
        lines: [say('', '東交民巷的使館區裡，九百多名外國人與三千多名中國教民躲在沙袋後面。'), say('董福祥', '給我大砲，三天就能踏平！'), say('榮祿', '（低聲）真打下來了，拿什麼跟十一國交代？')],
        choices: [
          { label: '圍而不攻，暗中送糧', desc: '北京糧 −3000，各國態度稍緩', effects: [{ do: 'city_add', city: '北京', field: 'food', amount: -3000 }, { do: 'city_add', city: '北京', field: 'train', amount: 4 }], lines: [say('榮祿', '槍聲要大，砲口要高。西瓜和麵粉，送進去。'), say('柴五郎', '（使館內）又停火了。撐住，援軍一定會到。')] },
          { label: '全力攻打', desc: '北京損兵 5000，各國增派大軍', effects: [{ do: 'troops', city: '北京', unit: 'inf', amount: -5000 }, { do: 'land', city: '日本艦隊', faction: 'jp', amount: 5000 }, { do: 'land', city: '威海衛', faction: 'gb', amount: 3000 }, { do: 'loyalty', faction: 'qing', amount: -4 }], lines: [say('', '猛攻多日，翰林院起火，《永樂大典》等無數古籍焚毀，使館仍然沒有攻下。')] },
        ] },
      { id: 'gz_mutual', title: '東南互保', scene: 'palace', cond: { from: [1900, 6], alive: ['dongnan'], after: ['gz_war'] }, chooser: 'dongnan', aiChoice: 0,
        lines: [say('盛宣懷', '宣戰的詔書到了。若照辦，長江沿岸立刻是戰場。電報都壓在我手上，請諸公定奪。'), say('李鴻章', '此亂命也，粵不奉詔。'), say('劉坤一', '香濤，你怎麼看？'), say('張之洞', '……保東南，才能保朝廷。')],
        choices: [
          { label: '與各國訂約互保', desc: '東南不參戰，五城民心上升', effects: ['南京', '武漢', '上海', '廣州', '濟南'].map((c) => ({ do: 'city_add', city: c, field: 'order', amount: 6 })), lines: [say('', '東南督撫與各國領事議定《東南保護約款》：上海租界歸各國保護，長江內地歸督撫保護，兩不相擾。'), say('', '南方免於戰火，但朝廷的命令，各省可以不聽了。')] },
          { label: '奉詔勤王', desc: '與八國開戰，北京得援軍與錢糧；外國艦隊可攻打上海', effects: [...LEAGUE.map((f) => ({ do: 'relation', a: f, b: 'dongnan', state: 'war' })), { do: 'troops', city: '北京', unit: 'inf', amount: 12000, owner: 'qing' }, { do: 'city_add', city: '北京', field: 'gold', amount: 3000 }, { do: 'troops_scale', city: '南京', mult: 0.7, owner: 'dongnan' }, { do: 'troops_scale', city: '武漢', mult: 0.7, owner: 'dongnan' }, ...['南京', '武漢', '上海', '廣州', '濟南'].map((c) => ({ do: 'city_add', city: c, field: 'order', amount: 14 })), { do: 'road', road: sail('日本艦隊', '上海') }, { do: 'road', road: sail('法國艦隊', '上海') }, { do: 'road', road: sail('美國艦隊', '上海') }], lines: [say('劉坤一', '食君之祿，豈能坐視京師危急？湘軍子弟，北上！'), say('', '（史實中東南督撫並未參戰。這是虛構的走向，上海將首當其衝。）')] },
        ] },
      { id: 'gz_nie', title: '八里台', scene: 'field', cond: { from: [1900, 7], until: [1900, 9], held_by: { 大沽: LEAGUE }, general_faction: { 聶士成: 'qing' }, not_player: 'qing' },
        effects: [{ do: 'die', general: '聶士成' }, { do: 'troops_scale', city: '天津', mult: 0.8, owner: 'qing' }],
        lines: [say('', '聶士成一面抗擊聯軍，一面又被義和團與朝中權貴指為通敵。'), say('聶士成', '這裡就是我的死所，再退一步，不是大丈夫。'), say('', '他在天津八里台身中數彈陣亡。')] },
      { id: 'gz_tianjin', title: '天津陷落', scene: 'night', cond: { from: [1900, 6], held_by: { 天津: LEAGUE } },
        effects: [{ do: 'city_scale', city: '天津', field: 'commerce', mult: 0.7 }, { do: 'city_add', city: '天津', field: 'order', amount: -25 }, { do: 'die', general: '裕祿' }],
        lines: [say('', '聯軍攻破天津南門，城中遭到搶掠，死者枕藉。各國合組「都統衙門」統治天津兩年，拆掉了城牆。'), say('福島安正', '雨季道路泥濘，趁現在進兵，十天可到北京。')] },
      { id: 'gz_march', title: '向北京進兵', scene: 'field', cond: { from: [1900, 8], until: [1901, 3], held_by: { 天津: LEAGUE, 北京: ['qing'] } },
        effects: [{ do: 'troops_scale', city: '北京', mult: 0.62, owner: 'qing' }, { do: 'die', general: '李秉衡' }, { do: 'land', city: '日本艦隊', faction: 'jp', amount: 6000 }, { do: 'land', city: '威海衛', faction: 'gb', amount: 5000 }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 3000 }, { do: 'land', city: '美國艦隊', faction: 'us', amount: 3000 }],
        lines: [say('', '近兩萬聯軍沿北運河進兵，北倉、楊村、通州的清軍接連潰退。'), say('李秉衡', '萬餘人一見敵軍就跑。三十年養兵，養出了什麼！'), say('', '李秉衡在通州自盡。京師門戶大開。')] },
      { id: 'gz_russia', title: '俄軍入東北', scene: 'field', cond: { from: [1900, 7], alive: ['ru'] },
        effects: [{ do: 'land', city: '海參崴', faction: 'ru', amount: 15000 }, { do: 'city_add', city: '瀋陽', field: 'order', amount: -15 }],
        lines: [say('格里布斯基', '黑龍江這一邊，不准再有中國人。'), say('', '俄軍在海蘭泡與江東六十四屯驅趕、殺害數千名中國居民，隨後以保護鐵路為名，十多萬人分路進入東北。'), say('壽山', '黑龍江將軍，與城共存亡。')] },
      { id: 'gz_shen', title: '東三省淪陷', scene: 'night', cond: { from: [1900, 7], held_by: { 瀋陽: ['ru'] } },
        effects: [{ do: 'die', general: '壽山' }],
        lines: [say('', '俄軍佔領瀋陽，壽山自盡殉國。戰後俄軍遲遲不撤，四年後日俄兩國在中國的土地上開戰。')] },
      { id: 'gz_loyal', title: '五大臣', scene: 'palace', cond: { from: [1900, 7], until: [1900, 9], owns: { qing: ['北京'] }, general_faction: { 許景澄: 'qing', 袁昶: 'qing' }, chose: { gz_boxer: 0 } },
        effects: [{ do: 'die', general: '許景澄' }, { do: 'die', general: '袁昶' }],
        lines: [say('許景澄', '攻殺使臣，中外皆無成案。臣不能不言。'), say('', '許景澄、袁昶等五位主張議和的大臣被處死。戰後，朝廷為他們平反。')] },
      { id: 'gz_tang', title: '自立軍', scene: 'night', cond: { from: [1900, 8], until: [1900, 12], alive: ['dongnan'], owns: { dongnan: ['武漢'] } }, chooser: 'dongnan', aiChoice: 0,
        lines: [say('', '唐才常在漢口組織自立軍，打算起兵勤王、擁光緒帝復位，消息走漏。'), say('唐才常', '七尺微軀酬故友，一腔熱血濺荒丘。'), say('張之洞', '（他曾是兩湖書院的學生……）')],
        choices: [
          { label: '依法處置', desc: '武漢民心下降，朝廷放心', effects: [{ do: 'die', general: '唐才常' }, { do: 'city_add', city: '武漢', field: 'order', amount: -10 }], lines: [say('', '唐才常等二十餘人被處死。許多原本相信改良的青年，從此走向革命。')] },
          { label: '暗中放走', desc: '花 1500 金，武漢民心上升', effects: [{ do: 'gold', faction: 'dongnan', amount: -1500 }, { do: 'city_add', city: '武漢', field: 'order', amount: 5 }], lines: [say('張之洞', '今晚江邊有一艘開往上海的船。我什麼都不知道。'), say('', '（這是虛構的走向。）')] },
        ] },
      { id: 'gz_huizhou', title: '惠州起義', scene: 'camp', cond: { from: [1900, 10], until: [1900, 12], owns: { dongnan: ['廣州'] } },
        effects: [{ do: 'city_add', city: '廣州', field: 'order', amount: -8 }, { do: 'troops', city: '廣州', unit: 'inf', amount: -1500 }],
        lines: [say('鄭士良', '孫先生在台灣籌械，我們先在惠州三洲田動手！'), say('', '起義軍一度發展到兩萬人，因軍械接濟斷絕而解散。孫中山說，五年前廣州起義失敗時人人罵他亂臣賊子，這一次，為他惋惜的人多了。')] },
      { id: 'gz_waldersee', title: '瓦德西東來', scene: 'river', cond: { from: [1900, 10], alive: ['de'] },
        effects: [{ do: 'land', city: '青島', faction: 'de', amount: 12000 }, { do: 'appear', general: '瓦德西', city: '青島', faction: 'de' }, { do: 'set_ruler', faction: 'de', general: '瓦德西' }, { do: 'appear', general: '蓋斯利', city: '威海衛', faction: 'gb' }, { do: 'land', city: '法國艦隊', faction: 'fr', amount: 6000 }],
        lines: [say('瓦德西', '奉德皇之命，出任聯軍統帥。戰況如何？'), say('', '各國對誰指揮誰始終意見不一：美、俄想早日撤兵，德國則到處「討伐」。')] },
      { id: 'gz_us', title: '門戶開放', scene: 'palace', cond: { from: [1900, 7], until: [1900, 8], alive: ['us'] },
        effects: [{ do: 'gold', faction: 'us', amount: 1500 }],
        lines: [say('康格', '華盛頓來電：美國的政策是維持中國的領土完整與各國貿易均等。'), say('', '美國國務卿海約翰向各國發出第二次「門戶開放」照會。八年後，美國退還部分賠款，用來辦清華學堂。')] },
      { id: 'gz_peace', title: '李鴻章北上', scene: 'palace', cond: { from: [1900, 8], player: 'qing', lost_keys: 1 }, chooser: 'qing', aiChoice: 1,
        lines: [say('榮祿', '洋人的條件再苛，也比兵臨城下好。請召李鴻章北上。'), say('慈禧太后', '……')],
        choices: [
          { label: '下詔議和', desc: '戰爭結束，依目前守住的城評等', effects: [{ do: 'settle' }], lines: [say('', '李鴻章抱病北上，與各國開議。')] },
          { label: '再戰', desc: '各地勤王軍趕到北京', effects: [{ do: 'troops', city: '北京', unit: 'inf', amount: 8000, owner: 'qing' }, { do: 'loyalty', faction: 'qing', amount: 4 }], lines: [say('李秉衡', '老臣願率勤王之師，拚死一戰！')] },
        ] },
      { id: 'gz_xinchou', title: '辛丑和約', scene: 'palace', cond: { from: [1900, 7], player: 'dongnan', held_by: { 北京: LEAGUE } },
        effects: [{ do: 'withdraw', cities: ['北京', '天津', '大沽', '保定', '承德', '張家口', '太原', '大同', '西安', '鄭州', '洛陽', '延安'], base: { jp: '日本艦隊', ru: '旅順', gb: '威海衛', fr: '法國艦隊', us: '美國艦隊', de: '青島', it: '義國艦隊', at: '奧國艦隊' }, to: 'qing', garrison: 7000 },
          ...LEAGUE.map((f) => ({ do: 'relation', a: f, b: 'qing', state: 'truce', months: 240 })), ...LEAGUE.map((f) => ({ do: 'relation', a: f, b: 'dongnan', state: 'truce', months: 240 })), { do: 'gold', faction: 'dongnan', amount: -3000 }],
        lines: [say('', '北京失陷，慈禧太后帶著光緒帝逃往西安。李鴻章奉命北上，與十一國簽訂和約。'), say('李鴻章', '和議成了，賠款要各省攤派。東南富庶，出得最多。'), say('劉坤一', '（看著帳冊）三十九年，連本帶利九億八千萬兩……')] },
    ],
  };

  TK.QING_DEFS = [TAIPING, YINGFA, JIAWU, GENGZI];
})(globalThis.TK = globalThis.TK || {});
