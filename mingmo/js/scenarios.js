/* 《明末 天下》的劇本（1592～1681）。
 * 人物、地名與事件取自《明史》《清史稿》《朝鮮王朝實錄》等公有領域史料；能力值、兵力與對話皆為本作自行設定。
 * 語氣以史實為本、保持中性，不美化或醜化任何人物與民族。 */
(function (TK) {
  'use strict';
  const W = TK.WORLD;

  const COL = { ming: '#c0392b', joseon: '#2e6fd8', japan: '#8e2c48', jianzhou: '#c8a200', houjin: '#c8a200', qing: '#c8a200',
    yehe: '#2f8a57', chahar: '#7a5230', chuang: '#8e44ad', daxi: '#e07b24', guanning: '#1f8a8a', zheng: '#2f8a57',
    wu: '#1f8a8a', geng: '#3a6ee8', shang: '#b0703a', wangf: '#6a9a5a' };

  // 兵種組成：依比例產生（城市的第三個欄位）。tank＝騎兵、art＝火器
  const mix = (n, r, extra) => {
    const m = { inf: 0, tank: 0, art: 0, air: 0, navy: 0 };
    let left = n;
    for (const k of ['tank', 'art', 'navy']) { m[k] = Math.round(n * (r[k] || 0)); left -= m[k]; }
    m.inf = Math.max(0, left);
    return Object.assign({ mix: m }, extra || {});
  };
  const JP = { art: 0.45, tank: 0.05, navy: 0.1 };      // 日軍：鐵砲隊為主
  const KNAVY = { navy: 0.5, art: 0.2 };                 // 朝鮮水軍：龜船與板屋船
  const BANNER = { tank: 0.55, art: 0.05 };              // 八旗：騎射為主
  const LIAO = { tank: 0.3, art: 0.3 };                  // 關寧軍：鐵騎與紅夷大砲
  const MONGOL = { tank: 0.7 };
  const FLEET = { navy: 0.45, art: 0.15 };
  const REBEL = { tank: 0.2, art: 0.05 };
  const LOCK = { locked: true };
  // 不在這個劇本爭霸範圍內的城（無主、不能進攻）
  const SOUTH = ['襄陽', '武昌', '長沙', '南昌', '鳳陽', '南京', '揚州', '杭州', '福州', '泉州', '廣州', '桂林', '貴陽', '昆明', '成都', '重慶', '台灣'];
  const JAPAN = ['對馬', '名護屋'];
  const KOREA = ['義州', '平壤', '漢城', '麗水', '釜山'];
  const locks = (list) => Object.fromEntries(list.map((c) => [c, [null, 3000, LOCK]]));

  /* 劇本定義：
   *  factions: [id, 名稱, 首領, 繼承人...]
   *  cities:   { 城: [勢力, 兵力, {mix 等額外欄位}] }（勢力可為 null；未列出的城為無主，守軍 6000）
   *  people:   { 勢力: { 城: '人物 人物 …' } }；free：在野人物 { 城: '…' }
   *  rise:     尚未起兵的勢力 { 勢力: { cities: {城: 兵力}, from, when, people } }（起兵事件觸發；玩家選了就開局起兵）
   *  relations: [[甲, 乙, 狀態, 月數]]
   *  events:   歷史事件（只在歷史劇本模式發生） */

  // ---------- 遼東之戰（1616、1619 共用）----------
  const SARHU = {
    id: 'sarhu', title: '薩爾滸之戰', scene: 'snow',
    cond: { from: [1619, 2], alive: ['houjin', 'ming'], general_faction: { 楊鎬: 'ming', 努爾哈赤: 'houjin' } },
    effects: [{ do: 'relation', a: 'houjin', b: 'ming', state: 'war' }],
    chooser: 'ming', aiChoice: 0,
    lines: [['楊鎬', '大軍號稱四十七萬，分四路並進：杜松出撫順，馬林出開原，李如柏出清河，劉綎會同朝鮮兵出寬甸，約定三月初二會師赫圖阿拉。'],
      ['努爾哈赤', '憑爾幾路來，我只一路去。'],
      ['', '偵騎回報：西路杜松求功心切，已經搶先渡過渾河。'], ['', '要照原計畫四路分進，還是收攏兵力合為一路？']],
    choices: [
      { label: '四路分進', desc: '依照史實：四路軍各自進兵，被後金集中兵力各個擊破',
        effects: [{ do: 'die', general: '杜松' }, { do: 'die', general: '潘宗顏' }, { do: 'die', general: '劉綎' },
          { do: 'troops_scale', city: '瀋陽', mult: 0.4 }, { do: 'troops_scale', city: '開原', mult: 0.55 }, { do: 'troops_scale', city: '遼陽', mult: 0.65 },
          { do: 'join', general: '姜弘立', faction: 'houjin', force: true }, { do: 'loyalty', faction: 'houjin', amount: 10 }, { do: 'loyalty', faction: 'ming', amount: -10 }],
        lines: [['', '三月初一，杜松在薩爾滸山被八旗主力包圍，中箭陣亡。次日，馬林在尚間崖兵敗逃走。'],
          ['劉綎', '（深入三百里，不知西路已敗）……前方是哪一路的兵馬？'], ['', '劉綎力戰而死。朝鮮都元帥姜弘立率部投降。李如柏奉命撤回，倖免於難。'],
          ['', '五天之內，明軍四路喪其三，文武將吏死者三百餘人。遼東的攻守之勢從此逆轉。']] },
      { label: '合兵一路', desc: '收攏四路兵力，穩紮穩打',
        effects: [{ do: 'troops_scale', city: '赫圖阿拉', mult: 0.75 }, { do: 'troops_scale', city: '瀋陽', mult: 0.85 }, { do: 'loyalty', faction: 'ming', amount: 5 }],
        lines: [['楊鎬', '傳令各路：不得冒進，全軍在撫順會合，結營而進。'], ['杜松', '……末將遵命。'],
          ['', '明軍火器與兵力合在一處，後金騎兵幾次衝陣都被擊退。雙方在渾河兩岸相持，後金損失不小。']] },
    ],
  };
  const LIAO_EVENTS = [
    SARHU,
    {
      id: 'kaiyuan', title: '開原陷落', scene: 'fire',
      cond: { from: [1619, 6], after: ['sarhu'], alive: ['houjin', 'ming'], owns: { ming: ['開原'] }, adjacent_factions: ['houjin', 'ming'] },
      effects: [{ do: 'die', general: '馬林' }, { do: 'seize', city: '開原', faction: 'houjin' }],
      lines: [['', '六月，努爾哈赤突襲開原。總兵馬林戰死，城中軍民死傷甚重。'], ['努爾哈赤', '開原一下，葉赫就孤立了。']],
    },
    {
      id: 'xiong', title: '熊廷弼經略遼東', scene: 'camp',
      cond: { from: [1619, 7], alive: ['ming'], general_faction: { 熊廷弼: 'ming' }, owns: { ming: ['遼陽'] } },
      effects: [{ do: 'relocate', general: '熊廷弼', city: '遼陽' }, { do: 'troops', city: '遼陽', unit: 'inf', amount: 20000, faction: 'ming' },
        { do: 'city_add', city: '遼陽', field: 'defense', amount: 150 }],
      lines: [['熊廷弼', '遼東軍心已散。先修城池、整器械、練士卒，守得住，才談得上進攻。'], ['', '他冒雪巡視邊境，招集流亡，修築城堡，遼東人心漸漸安定。']],
    },
    {
      id: 'yehe_fall', title: '葉赫滅亡', scene: 'fire',
      cond: { from: [1619, 8], after: ['sarhu'], alive: ['houjin', 'yehe'], ai: ['yehe'], general_faction: { 努爾哈赤: 'houjin' } },
      effects: [{ do: 'die', general: '金台石' }, { do: 'absorb', faction: 'yehe', into: 'houjin' }],
      lines: [['', '八月，後金大軍包圍葉赫東西二城。明朝的援兵沒有到。'], ['金台石', '我寧可燒死，也不出降！'],
        ['', '東城貝勒金台石登上高台自焚未成被殺，西城貝勒布揚古出降。海西女真四部至此全歸建州。']],
    },
    {
      id: 'wanli_dies', title: '萬曆帝駕崩', scene: 'palace',
      cond: { from: [1620, 7], alive: ['ming'], general_faction: { 萬曆帝: 'ming' } },
      effects: [{ do: 'die', general: '萬曆帝' }],
      lines: [['', '萬曆四十八年七月，在位四十八年的萬曆帝駕崩。他多年不上朝，朝中官缺大半無人補上。'],
        ['', '繼位的泰昌帝在位只有一個月就病逝，由十六歲的皇長子朱由校即位，是為天啟帝。']],
    },
    {
      id: 'shenliao', title: '瀋遼之戰', scene: 'fire',
      cond: { from: [1621, 3], alive: ['houjin', 'ming'], owns: { ming: ['瀋陽', '遼陽'] }, general_faction: { 努爾哈赤: 'houjin' }, adjacent_factions: ['houjin', 'ming'] },
      effects: [{ do: 'troops_scale', city: '瀋陽', mult: 0.4 }, { do: 'troops_scale', city: '遼陽', mult: 0.6 }, { do: 'die', general: '賀世賢' }],
      lines: [['', '熊廷弼被罷免後，接任的袁應泰為人寬厚，大量收容蒙古饑民入城。'], ['', '後金大軍壓境，城中降人裡應外合，瀋陽城門被打開，總兵賀世賢戰死。'],
        ['努爾哈赤', '瀋陽、遼陽一下，遼河以東就都是我們的了。']],
    },
    {
      id: 'mao_pidao', title: '毛文龍據皮島', scene: 'river',
      cond: { from: [1621, 7], alive: ['ming'], general_faction: { 毛文龍: 'ming' } },
      effects: [{ do: 'give_city', city: '皮島', faction: 'ming', units: { inf: 5000, navy: 3000 } }, { do: 'relocate', general: '毛文龍', city: '皮島' }],
      lines: [['毛文龍', '率兩百人渡海，夜襲鎮江城得手。如今據守皮島，招集遼東難民，從背後牽制後金。'], ['', '明朝在皮島設東江鎮，毛文龍成了插在後金背後的一根刺。']],
    },
    {
      id: 'guangning', title: '廣寧之潰', scene: 'snow',
      cond: { from: [1622, 1], alive: ['houjin', 'ming'], owns: { ming: ['廣寧'] }, general_faction: { 王化貞: 'ming', 熊廷弼: 'ming' } },
      effects: [{ do: 'troops_scale', city: '廣寧', mult: 0.4 }, { do: 'loyalty', faction: 'ming', amount: -8 }, { do: 'die', general: '熊廷弼' }],
      lines: [['王化貞', '只要六萬兵，一舉就能蕩平後金！'], ['熊廷弼', '兵力不足，應當堅守。你這是輕敵！'],
        ['', '經略與巡撫不和。後金渡過遼河，廣寧守軍不戰而潰，四十萬軍民逃入山海關。'], ['', '戰後兩人都被問罪。熊廷弼被處死，傳首九邊。']],
    },
  ];

  // ---------- 寧遠到崇禎（1626、1629 共用）----------
  const LATE_EVENTS = [
    {
      id: 'yuan_return', title: '平臺召對', scene: 'palace',
      cond: { from: [1628, 4], alive: ['ming'], general_faction: { 崇禎帝: 'ming', 袁崇煥: 'ming' } },
      effects: [{ do: 'loyalty_of', generals: ['袁崇煥'], value: 100 }, { do: 'relocate', general: '袁崇煥', city: '寧遠' }, { do: 'troops', city: '寧遠', unit: 'tank', amount: 10000, faction: 'ming' }],
      lines: [['崇禎帝', '建州跳梁十年，卿有什麼方略？'], ['袁崇煥', '陛下若給臣便宜行事之權，五年之內，全遼可復。'], ['崇禎帝', '好！五年復遼，朕不吝封侯之賞。']],
    },
    {
      id: 'mao_dies', title: '斬毛文龍', scene: 'camp',
      cond: { from: [1629, 6], alive: ['ming'], general_faction: { 袁崇煥: 'ming', 毛文龍: 'ming' } },
      effects: [],
      chooser: 'ming', aiChoice: 0,
      lines: [['袁崇煥', '（雙島閱兵）毛文龍虛報兵額、擅開馬市、不受節制，十二條大罪！'], ['毛文龍', '督師要殺我？我在海外牽制建州八年——'],
        ['', '要以尚方寶劍處斬毛文龍，還是收回兵權留他一命？']],
      choices: [
        { label: '當場處斬', desc: '依照史實：以尚方寶劍斬毛文龍，東江軍心從此離散',
          effects: [{ do: 'die', general: '毛文龍' }, { do: 'troops_scale', city: '皮島', mult: 0.7 }, { do: 'loyalty', faction: 'ming', amount: -5 }],
          lines: [['', '袁崇煥請出尚方寶劍，斬毛文龍於帳前。'], ['', '東江諸將人人自危。毛文龍的部將孔有德、耿仲明、尚可喜，日後都投向了後金。']] },
        { label: '收回兵權', desc: '剝奪兵權、改由朝廷派員節制',
          effects: [{ do: 'loyalty_of', generals: ['毛文龍'], value: 60 }],
          lines: [['袁崇煥', '念你海外辛苦，暫且免死。東江兵馬，從今由朝廷派員節制。'], ['毛文龍', '……謝督師不殺之恩。']] },
      ],
    },
    {
      id: 'jisi', title: '己巳之變', scene: 'snow',
      cond: { from: [1629, 10], alive: ['houjin', 'ming'], general_faction: { 皇太極: 'houjin' }, owns: { ming: ['北京'] } },
      effects: [{ do: 'troops_scale', city: '北京', mult: 0.8 }, { do: 'troops_scale', city: '宣府', mult: 0.8 }, { do: 'relocate', general: '袁崇煥', city: '北京' },
        { do: 'relation', a: 'houjin', b: 'ming', state: 'war' }],
      lines: [['皇太極', '寧遠、錦州有袁崇煥，正面打不進去。那就借道蒙古喀喇沁，從長城的龍井關、大安口繞過去！'],
        ['', '十月，後金大軍破長城入塞，攻陷遵化，兵臨北京城下。京師戒嚴。'], ['袁崇煥', '（率關寧鐵騎晝夜兼程）兩天兩夜趕到廣渠門外，不許一騎進城！']],
    },
    {
      id: 'fanjian', title: '反間計', scene: 'night',
      cond: { from: [1629, 12], after: ['jisi'], alive: ['ming', 'houjin'], general_faction: { 袁崇煥: 'ming', 崇禎帝: 'ming' } },
      effects: [],
      chooser: 'ming', aiChoice: 0,
      lines: [['范文程', '大汗，抓來的兩個太監就關在帳旁。讓看守的將領故意在他們面前耳語，說袁崇煥與我們早有密約。'],
        ['', '當夜，一名楊姓太監「趁看守不備」逃回北京，把聽到的話一字不漏報給了皇上。'], ['崇禎帝', '……'],
        ['', '城中流言四起，說是袁崇煥引敵入關。要怎麼處置？']],
      choices: [
        { label: '下獄問罪', desc: '依照史實：袁崇煥被捕，次年處以磔刑，祖大壽率部出走',
          effects: [{ do: 'die', general: '袁崇煥' }, { do: 'loyalty_of', generals: ['祖大壽'], value: 50 }, { do: 'loyalty', faction: 'ming', amount: -10 }],
          lines: [['', '崇禎召袁崇煥入城議餉，當場下令逮捕。祖大壽驚懼之下，率關寧兵東返。'],
            ['', '崇禎三年八月，袁崇煥被處死於西市。'], ['', '直到清朝修《明史》，世人才知道這是皇太極的反間計。']] },
        { label: '識破反間', desc: '查明流言來源，仍讓袁崇煥統兵',
          effects: [{ do: 'loyalty_of', generals: ['袁崇煥', '祖大壽'], value: 95 }, { do: 'loyalty', faction: 'ming', amount: 5 }, { do: 'troops_scale', city: '廣寧', mult: 0.85 }],
          lines: [['崇禎帝', '兩個太監怎麼這麼巧逃回來？朕不上這個當。袁卿，京畿交給你了。'], ['袁崇煥', '臣必不負陛下！'],
            ['', '關寧鐵騎與勤王各軍合力，把後金逼出了長城。']] },
      ],
    },
    {
      id: 'kong', title: '吳橋兵變', scene: 'fire',
      cond: { from: [1632, 1], alive: ['ming', 'houjin'], general_faction: { 孔有德: 'ming' } },
      effects: [{ do: 'join', general: '孔有德', faction: 'houjin', force: true }, { do: 'join', general: '耿仲明', faction: 'houjin', force: true },
        { do: 'troops', city: '瀋陽', unit: 'art', amount: 8000, faction: 'houjin' }, { do: 'troops', city: '登州', unit: 'art', amount: -3000, faction: 'ming' }],
      lines: [['孔有德', '奉命援遼，走到吳橋，糧餉一文沒發，弟兄們連飯都吃不上！反了！'],
        ['', '叛軍回師攻陷登州，帶走了孫元化苦心練成的紅夷大砲與砲手，最後渡海投降後金。'], ['皇太極', '（親自出城十里迎接）有了這些大砲，就不怕寧遠的城牆了。']],
    },
    {
      id: 'chahar_falls', title: '林丹汗之死', scene: 'snow',
      cond: { from: [1634, 8], alive: ['chahar', 'houjin'], ai: ['chahar'] },
      effects: [{ do: 'die', general: '林丹汗' }, { do: 'absorb', faction: 'chahar', into: 'houjin' }],
      lines: [['', '林丹汗被後金一路追擊，西走青海，病死在大草灘。'], ['', '他的兒子額哲帶著部眾投降，獻上元朝傳下來的傳國玉璽。漠南蒙古盡歸後金。']],
    },
    {
      id: 'daqing', title: '大清', scene: 'palace',
      cond: { from: [1636, 4], alive: ['houjin'], general_faction: { 皇太極: 'houjin' } },
      effects: [{ do: 'rename', faction: 'houjin', name: '清' }, { do: 'loyalty', faction: 'houjin', amount: 5 }],
      lines: [['皇太極', '滿、蒙、漢諸臣共推，朕即皇帝位。改國號為「大清」，改元崇德。'], ['范文程', '從今以後，我們不只是女真人的國，而是天下人的國了。']],
    },
    {
      id: 'bingzi', title: '丙子之役', scene: 'snow',
      cond: { from: [1636, 12], after: ['daqing'], alive: ['houjin', 'joseon'], ai: ['joseon'] },
      effects: [{ do: 'troops_scale', city: '漢城', mult: 0.5 }, { do: 'relation', a: 'houjin', b: 'joseon', state: 'alliance' }],
      lines: [['', '朝鮮拒絕向大清稱臣。皇太極親率十二萬大軍渡過鴨綠江，十天就兵臨漢城。'],
        ['金尚憲', '寧可玉碎，不可瓦全！'], ['', '仁祖困守南漢山城四十五天，最後出城，在三田渡向皇太極行三跪九叩之禮。朝鮮從此奉清為宗主。']],
    },
  ];

  // ---------- 明亡與清初（1641、1644 共用）----------
  const FALL_EVENTS = [
    {
      id: 'jiashen', title: '甲申之變', scene: 'night',
      cond: { from: [1644, 3], alive: ['chuang', 'ming'], general_faction: { 崇禎帝: 'ming' }, owns: { ming: ['北京'] }, cities_at_least: { chuang: 6 } },
      effects: [{ do: 'die', general: '崇禎帝' }, { do: 'seize', city: '北京', faction: 'chuang' }],
      lines: [['', '三月十八日，大順軍攻破北京外城。崇禎帝鳴鐘召集百官，竟然沒有一個人來。'],
        ['崇禎帝', '朕非亡國之君，諸臣皆亡國之臣……'], ['', '十九日黎明，崇禎帝在煤山的一棵槐樹上自縊，身邊只有太監王承恩。衣襟上寫著：「任賊分裂朕屍，勿傷百姓一人。」'],
        ['李自成', '（騎馬進入承天門，張弓向門匾射了一箭）……大順，就從今天開始。']],
    },
    {
      id: 'dashun', title: '大順建國', scene: 'palace',
      cond: { from: [1644, 1], alive: ['chuang'], general_faction: { 李自成: 'chuang' }, cities_at_least: { chuang: 3 } },
      effects: [{ do: 'rename', faction: 'chuang', name: '大順' }, { do: 'loyalty', faction: 'chuang', amount: 5 }],
      lines: [['李岩', '「迎闖王，不納糧」——百姓就是為了這句話跟著我們的。'], ['李自成', '在西安稱王，國號大順。下一步，直取北京！']],
    },
    {
      id: 'tifa', title: '剃髮令', scene: 'palace',
      cond: { from: [1645, 7], alive: ['qing'], owns: { qing: ['南京'] } },
      effects: [{ do: 'city_scale', city: '南京', field: 'order', mult: 0.6 }, { do: 'city_scale', city: '杭州', field: 'order', mult: 0.7 },
        { do: 'city_scale', city: '揚州', field: 'order', mult: 0.7 }],
      lines: [['多爾袞', '傳令天下：十日之內，一律剃髮。'], ['', '「留頭不留髮，留髮不留頭。」江南各地反抗四起，江陰軍民守城八十一天。']],
    },
    {
      id: 'zhang_dies', title: '張獻忠之死', scene: 'field',
      cond: { from: [1647, 1], alive: ['daxi', 'qing'], general_faction: { 張獻忠: 'daxi' } },
      effects: [{ do: 'die', general: '張獻忠' }],
      lines: [['', '清軍由豪格率領入川。張獻忠在西充鳳凰山親自出營察看，被清軍一箭射中，當場陣亡。'], ['孫可望', '父王……我們南下雲貴，從頭再來。']],
    },
    {
      id: 'kewang', title: '聯明抗清', scene: 'palace',
      cond: { from: [1652, 1], alive: ['daxi', 'ming'], ai: ['daxi'], general_dead: ['張獻忠'] },
      effects: [{ do: 'absorb', faction: 'daxi', into: 'ming' }, { do: 'loyalty_of', generals: ['李定國'], value: 98 }],
      lines: [['李定國', '我們本是流寇，如今國破家亡，只有扶保明室，才能號召天下。'], ['', '大西軍奉南明永曆帝為正朔。李定國出兵廣西，兩蹶名王，天下震動。']],
    },
  ];

  const DEFS = [
    // =====================================================================
    {
      id: '1592', title: '壬辰倭亂', year: 1592, month: 4, tag: '豐臣秀吉・李舜臣・明軍東征',
      desc: '統一日本的豐臣秀吉野心勃勃，要「假道入明」，派十五萬大軍在對馬集結，準備渡海攻打朝鮮。朝鮮承平兩百年，軍備鬆弛；明朝將如何回應藩屬的求援？遼東的建州女真努爾哈赤也在悄悄壯大。',
      factions: [['japan', '豐臣', '豐臣秀吉', '宇喜多秀家'], ['joseon', '朝鮮', '宣祖', '光海君'], ['ming', '明', '萬曆帝'],
        ['jianzhou', '建州', '努爾哈赤', '舒爾哈齊'], ['yehe', '葉赫', '納林布祿', '布寨']],
      cities: Object.assign(locks(SOUTH.concat(['察哈爾', '宣府', '大同', '太原', '延安', '西安', '洛陽', '開封'])), {
        名護屋: ['japan', 40000, mix(40000, JP)], 對馬: ['japan', 60000, mix(60000, JP)],
        釜山: ['joseon', 8000], 麗水: ['joseon', 12000, mix(12000, KNAVY)], 漢城: ['joseon', 22000], 平壤: ['joseon', 12000], 義州: ['joseon', 8000],
        北京: ['ming', 50000], 遼陽: ['ming', 30000, mix(30000, LIAO)], 廣寧: ['ming', 16000], 山海關: ['ming', 14000], 寧遠: ['ming', 8000], 錦州: ['ming', 10000],
        瀋陽: ['ming', 12000], 撫順: ['ming', 6000], 開原: ['ming', 10000], 登州: ['ming', 12000, mix(12000, FLEET)], 濟南: ['ming', 10000],
        赫圖阿拉: ['jianzhou', 14000, mix(14000, BANNER)], 葉赫: ['yehe', 12000, mix(12000, BANNER)], 皮島: [null, 2000],
      }),
      people: {
        japan: { 對馬: '小西行長 宗義智 加藤清正 黑田長政 九鬼嘉隆 脇坂安治 藤堂高虎 立花宗茂', 名護屋: '豐臣秀吉 宇喜多秀家 石田三成 小早川隆景 島津義弘 毛利輝元' },
        joseon: { 漢城: '宣祖 光海君 柳成龍 金命元 申砬 李元翼 權慄', 麗水: '李舜臣 李億祺', 釜山: '元均 金時敏' },
        ming: { 北京: '萬曆帝 宋應昌 沈惟敬', 遼陽: '李如松 李如柏 李如梅 祖承訓 查大受', 登州: '陳璘 鄧子龍', 濟南: '吳惟忠 駱尚志 劉綎', 廣寧: '麻貴 楊鎬' },
        jianzhou: { 赫圖阿拉: '努爾哈赤 舒爾哈齊 褚英 代善 額亦都 費英東 何和禮 安費揚古 扈爾漢' },
        yehe: { 葉赫: '納林布祿 布寨 金台石 布揚古' },
      },
      free: { 釜山: '郭再祐', 遼陽: '李成梁' },
      loyalty: { 元均: 70, 沈惟敬: 66 },
      strategists: { japan: '石田三成', joseon: '柳成龍', ming: '宋應昌' },
      relations: [['japan', 'joseon', 'war'], ['ming', 'joseon', 'truce', 8], ['jianzhou', 'yehe', 'war'], ['ming', 'jianzhou', 'truce', 24], ['ming', 'yehe', 'truce', 24], ['ming', 'japan', 'truce', 8]],
      events: [
        {
          id: 'busan', title: '釜山陷落', scene: 'fire',
          cond: { from: [1592, 4], alive: ['japan', 'joseon'], owns: { joseon: ['釜山'] } },
          effects: [{ do: 'troops_scale', city: '釜山', mult: 0.3 }],
          lines: [['宗義智', '（在釜山城下）我們要借道去打明國。讓開道路，就不攻城。'], ['', '釜山僉使鄭撥回答：「戰死易，假道難。」'],
            ['', '四月十三日，日軍七百艘船渡海登陸。鐵砲齊射之下，釜山鎮一天就被攻破——七年戰爭從此開始。']],
        },
        {
          id: 'chungju', title: '彈琴台之戰', scene: 'river',
          cond: { from: [1592, 5], alive: ['japan', 'joseon'], owns: { japan: ['釜山'] }, general_faction: { 申砬: 'joseon' } },
          effects: [{ do: 'die', general: '申砬' }, { do: 'troops_scale', city: '漢城', mult: 0.55 }, { do: 'relocate', general: '宣祖', city: '平壤' }, { do: 'loyalty', faction: 'joseon', amount: -8 }],
          lines: [['申砬', '在忠州彈琴台背水列陣，用騎兵衝垮倭軍！'], ['', '日軍鐵砲三段齊射，朝鮮騎兵在稻田泥濘中衝不起來，全軍覆沒。申砬投水而死。'],
            ['宣祖', '……漢城守不住了。往平壤去吧。'], ['', '國王出奔，漢城百姓憤而焚燒宮殿。']],
        },
        {
          id: 'hansan', title: '閑山島大捷', scene: 'river',
          cond: { from: [1592, 7], alive: ['japan', 'joseon'], general_faction: { 李舜臣: 'joseon' } },
          effects: [{ do: 'troops_scale', city: '對馬', mult: 0.8 }, { do: 'loyalty_of', generals: ['李舜臣'], value: 100 }, { do: 'loyalty', faction: 'joseon', amount: 8 }],
          lines: [['李舜臣', '見乃梁海峽太窄，龜船施展不開。先派幾艘船佯敗，把倭船引到閑山島外的開闊海面。'],
            ['李舜臣', '全軍展開鶴翼陣——左右合圍，火砲齊發！'], ['', '脇坂安治的艦隊七十餘艘幾乎全滅。從此日軍不敢再從海路運糧北上。']],
        },
        {
          id: 'ming_aid', title: '明軍東征', scene: 'camp',
          cond: { from: [1592, 12], alive: ['ming', 'joseon', 'japan'] },
          effects: [{ do: 'relation', a: 'ming', b: 'joseon', state: 'alliance' }, { do: 'relation', a: 'ming', b: 'japan', state: 'war' },
            { do: 'troops', city: '遼陽', unit: 'tank', amount: 15000, faction: 'ming' }, { do: 'troops', city: '遼陽', unit: 'art', amount: 8000, faction: 'ming' }],
          lines: [['柳成龍', '（在義州）國王已到鴨綠江邊，朝鮮八道幾乎全失。只能向天朝求援了。'],
            ['萬曆帝', '朝鮮是我朝藩籬，藩籬失則門戶危。命宋應昌經略、李如松提督，發兵四萬東征！'], ['李如松', '末將帶來了虎蹲砲、佛郎機砲。倭奴的鐵砲雖利，射不過大砲。']],
        },
        {
          id: 'pyongyang', title: '平壤大捷', scene: 'fire',
          cond: { from: [1593, 1], alive: ['ming', 'japan'], owns: { japan: ['平壤'] }, general_faction: { 李如松: 'ming' } },
          effects: [{ do: 'troops_scale', city: '平壤', mult: 0.35 }],
          lines: [['李如松', '大砲轟開七星門，騎兵從牡丹峰殺上去！'], ['', '明朝與朝鮮聯軍收復平壤，小西行長連夜南逃。']],
        },
        {
          id: 'haengju', title: '幸州大捷', scene: 'castle',
          cond: { from: [1593, 2], alive: ['japan', 'joseon'], general_faction: { 權慄: 'joseon' } },
          effects: [{ do: 'troops', city: '漢城', unit: 'inf', amount: 6000, faction: 'joseon' }, { do: 'loyalty', faction: 'joseon', amount: 5 }],
          lines: [['權慄', '幸州山城只有兩千多人，倭兵來了三萬。守住，就能斷了他們回漢城的路！'],
            ['', '城中婦女用圍裙兜著石塊送上城牆。日軍九次衝鋒都被打退，宇喜多秀家負傷。'], ['', '日軍不久放棄漢城，退往南部沿海。']],
        },
        {
          id: 'gulesan', title: '古勒山之戰', scene: 'field',
          cond: { from: [1593, 9], alive: ['jianzhou', 'yehe'], general_faction: { 努爾哈赤: 'jianzhou', 布寨: 'yehe' } },
          effects: [{ do: 'die', general: '布寨' }, { do: 'troops_scale', city: '葉赫', mult: 0.6 }, { do: 'loyalty', faction: 'jianzhou', amount: 10 }],
          lines: [['納林布祿', '努爾哈赤一天天壯大，九部聯軍三萬人，一起去踏平建州！'], ['努爾哈赤', '他們人多而雜，只要殺掉一兩個頭目，其餘自然潰散。'],
            ['', '葉赫貝勒布寨的戰馬被木樁絆倒，被建州兵當場斬殺。九部聯軍大亂而逃。']],
        },
        {
          id: 'talks', title: '議和', scene: 'palace',
          cond: { from: [1593, 6], alive: ['ming', 'japan'], general_faction: { 豐臣秀吉: 'japan' } },
          effects: [],
          chooser: 'japan', aiChoice: 0,
          lines: [['沈惟敬', '（往來於兩軍之間）太閤只要明國冊封，就肯撤兵。'], ['小西行長', '（低聲）沈先生，太閤提的七個條件，明國一條都不會答應……'],
            ['', '雙方的使者都在騙自己的主君。要接受議和嗎？']],
          choices: [
            { label: '接受議和', desc: '依照史實：休戰三年，日軍退守釜山一帶',
              effects: [{ do: 'relation', a: 'ming', b: 'japan', state: 'truce', months: 36 }, { do: 'relation', a: 'joseon', b: 'japan', state: 'truce', months: 36 }],
              lines: [['豐臣秀吉', '好，等明國的冊封使來。'], ['', '戰事暫停。日軍在朝鮮南部沿海築起一座座倭城，等待和談結果。']] },
            { label: '拒絕議和', desc: '繼續作戰',
              effects: [{ do: 'loyalty', faction: 'japan', amount: -5 }],
              lines: [['豐臣秀吉', '要和，就割讓朝鮮南部四道！明國不答應，就打到答應為止。']] },
          ],
        },
        {
          id: 'jeongyu', title: '丁酉再亂', scene: 'palace',
          cond: { from: [1597, 1], alive: ['japan', 'joseon'], general_faction: { 豐臣秀吉: 'japan' }, chose: { talks: 0 } },
          effects: [{ do: 'relation', a: 'japan', b: 'joseon', state: 'war' }, { do: 'relation', a: 'japan', b: 'ming', state: 'war' },
            { do: 'troops', city: '對馬', unit: 'art', amount: 30000, faction: 'japan' }],
          lines: [['', '明朝冊封使在大阪宣讀詔書：「茲特封爾為日本國王。」'], ['豐臣秀吉', '（撕碎冊書）我已經掌握日本，要做國王，還用得著明國來封？！'],
            ['', '1597 年，十四萬日軍再度渡海。']],
        },
        {
          id: 'chilcheon', title: '漆川梁之敗', scene: 'night',
          cond: { from: [1597, 7], alive: ['japan', 'joseon'], general_faction: { 元均: 'joseon' } },
          effects: [{ do: 'die', general: '元均' }, { do: 'troops_scale', city: '麗水', mult: 0.35 }],
          lines: [['', '李舜臣遭人誣陷下獄，元均接任三道水軍統制使。'], ['元均', '倭船在釜山外海，全軍出擊！'],
            ['', '朝鮮水軍在漆川梁被日軍夜襲，幾乎全軍覆沒，元均戰死。只有十二艘船逃了出來。'], ['宣祖', '……重新起用李舜臣。']],
        },
        {
          id: 'myeongnyang', title: '鳴梁海戰', scene: 'river',
          cond: { from: [1597, 9], alive: ['japan', 'joseon'], general_faction: { 李舜臣: 'joseon' }, after: ['chilcheon'] },
          effects: [{ do: 'troops_scale', city: '對馬', mult: 0.75 }, { do: 'troops', city: '麗水', unit: 'navy', amount: 4000, faction: 'joseon' }],
          lines: [['李舜臣', '今臣戰船尚有十二。出死力拒戰，則猶可為也。'], ['', '鳴梁海峽水流湍急。十三艘板屋船迎戰一百三十艘日艦。'],
            ['李舜臣', '必死則生，必生則死！'], ['', '潮水轉向，日艦互相撞擊，被擊沉三十一艘。日軍水路北上的計畫徹底失敗。']],
        },
        {
          id: 'hideyoshi', title: '秀吉之死', scene: 'night',
          cond: { from: [1598, 8], alive: ['japan'], general_faction: { 豐臣秀吉: 'japan' } },
          effects: [{ do: 'die', general: '豐臣秀吉' }],
          chooser: 'japan', aiChoice: 0,
          lines: [['豐臣秀吉', '（病榻上）露落露消，我身亦如是。浪速之事，猶如夢中之夢……'], ['石田三成', '太閤遺命：秘不發喪，在朝鮮的軍隊全部撤回。'],
            ['', '要遵照遺命撤軍，還是繼續作戰？']],
          choices: [
            { label: '遵遺命撤軍', desc: '依照史實：日軍全部撤出朝鮮（本勢力退出戰場）',
              effects: [{ do: 'withdraw', faction: 'japan', garrison: 3000 }],
              lines: [['', '日軍陸續從各倭城撤退，登船返回日本。'], ['', '兩年後，日本爆發關原之戰，豐臣家的天下落入德川家康手中。']] },
            { label: '繼續作戰', desc: '由宇喜多秀家接掌全軍（士氣大跌）',
              effects: [{ do: 'loyalty', faction: 'japan', amount: -15 }],
              lines: [['宇喜多秀家', '太閤的遺志不能半途而廢！'], ['', '然而諸將各懷心思，軍中人心浮動。']] },
          ],
        },
        {
          id: 'noryang', title: '露梁海戰', scene: 'night',
          cond: { from: [1598, 11], alive: ['joseon'], after: ['hideyoshi'], general_faction: { 李舜臣: 'joseon' } },
          effects: [{ do: 'die', general: '李舜臣' }, { do: 'die', general: '鄧子龍' }, { do: 'loyalty', faction: 'joseon', amount: 10 }],
          lines: [['', '島津義弘率五百艘船西來，要救援被困在順天的小西行長。明將陳璘、鄧子龍與李舜臣在露梁海峽截擊。'],
            ['', '激戰到黎明，日艦被焚毀兩百餘艘。七十歲的鄧子龍跳上敵船力戰而死。'],
            ['李舜臣', '（中彈倒下）戰方急，慎勿言我死。'], ['', '戰鬥結束後，眾人才知道統制使已經陣亡。七年戰爭就此落幕。']],
        },
      ],
    },
    // =====================================================================
    {
      id: '1616', title: '後金建國', year: 1616, month: 1, tag: '努爾哈赤・七大恨',
      desc: '建州女真的努爾哈赤用三十年統一了女真各部，創立八旗制度。1616 年正月，他在赫圖阿拉稱汗，國號「金」，史稱後金。明朝的萬曆帝已經二十多年不上朝，遼東邊備廢弛。只剩葉赫部還在明朝的支持下抵抗。',
      factions: [['houjin', '後金', '努爾哈赤', '代善', '皇太極'], ['ming', '明', '萬曆帝', '天啟帝'], ['yehe', '葉赫', '金台石', '布揚古'],
        ['joseon', '朝鮮', '光海君'], ['chahar', '察哈爾', '林丹汗']],
      cities: Object.assign(locks(SOUTH.concat(JAPAN)), {
        赫圖阿拉: ['houjin', 60000, mix(60000, BANNER, { gold: 9000, food: 90000, farm: 600 })],
        撫順: ['ming', 8000], 開原: ['ming', 12000], 瀋陽: ['ming', 24000], 遼陽: ['ming', 30000, mix(30000, LIAO)], 廣寧: ['ming', 20000], 錦州: ['ming', 10000],
        寧遠: ['ming', 8000], 山海關: ['ming', 15000], 北京: ['ming', 50000], 宣府: ['ming', 15000], 大同: ['ming', 15000], 太原: ['ming', 12000], 延安: ['ming', 8000],
        西安: ['ming', 15000], 洛陽: ['ming', 12000], 開封: ['ming', 15000], 濟南: ['ming', 12000], 登州: ['ming', 10000, mix(10000, FLEET)], 皮島: [null, 2000],
        葉赫: ['yehe', 18000, mix(18000, BANNER)], 察哈爾: ['chahar', 26000, mix(26000, MONGOL)],
        義州: ['joseon', 8000], 平壤: ['joseon', 14000], 漢城: ['joseon', 22000], 麗水: ['joseon', 8000, mix(8000, KNAVY)], 釜山: ['joseon', 8000],
      }),
      people: {
        houjin: { 赫圖阿拉: '努爾哈赤 代善 阿敏 莽古爾泰 皇太極 岳託 額亦都 費英東 何和禮 安費揚古 扈爾漢' },
        ming: { 北京: '萬曆帝 天啟帝 魏忠賢 熊廷弼 孫承宗 徐光啟 楊鎬', 撫順: '李永芳 張承胤', 遼陽: '李如柏 毛文龍 潘宗顏', 瀋陽: '杜松 賀世賢', 開原: '馬林',
          廣寧: '王化貞', 寧遠: '祖大壽', 宣府: '滿桂', 延安: '趙率教', 西安: '劉綎' },
        yehe: { 葉赫: '金台石 布揚古' }, joseon: { 漢城: '光海君 李元翼 金尚憲', 義州: '姜弘立', 平壤: '林慶業' }, chahar: { 察哈爾: '林丹汗 宰賽' },
      },
      free: { 撫順: '范文程', 遼陽: '佟養性' },
      loyalty: { 李永芳: 62, 楊鎬: 76 },
      strategists: { houjin: '何和禮', ming: '徐光啟' },
      relations: [['houjin', 'yehe', 'war'], ['ming', 'yehe', 'alliance'], ['ming', 'joseon', 'alliance'], ['houjin', 'ming', 'truce', 30], ['houjin', 'joseon', 'truce', 36], ['chahar', 'ming', 'truce', 24], ['chahar', 'houjin', 'truce', 12]],
      events: [
        {
          id: 'jianguo', title: '天命建元', scene: 'palace',
          cond: { from: [1616, 1], alive: ['houjin'], general_faction: { 努爾哈赤: 'houjin' } },
          effects: [{ do: 'loyalty', faction: 'houjin', amount: 8 }],
          lines: [['額亦都', '大汗以十三副遺甲起兵，三十多年統一了女真各部。'], ['努爾哈赤', '今天在赫圖阿拉即汗位，國號「金」，建元天命。'],
            ['', '每三百人為一牛錄，五牛錄為一甲喇，五甲喇為一固山。黃、白、紅、藍四色，正、鑲各一，是為八旗。']],
        },
        {
          id: 'qidahen', title: '七大恨', scene: 'camp',
          cond: { from: [1618, 4], alive: ['houjin', 'ming'], general_faction: { 努爾哈赤: 'houjin' }, owns: { ming: ['撫順'] } },
          effects: [{ do: 'relation', a: 'houjin', b: 'ming', state: 'war' }, { do: 'die', general: '張承胤' }, { do: 'join', general: '李永芳', faction: 'houjin', force: true },
            { do: 'seize', city: '撫順', faction: 'houjin' }],
          lines: [['努爾哈赤', '我的祖父、父親無罪被明軍所殺，此第一恨……明朝偏袒葉赫，此又一恨……'], ['努爾哈赤', '以此七大恨，告於皇天，興兵伐明！'],
            ['', '後金軍扮成商人混入撫順。守將李永芳開城投降，成為第一個降金的明朝將領。']],
        },
        {
          id: 'yanghao', title: '楊鎬經略', scene: 'camp',
          cond: { from: [1618, 7], after: ['qidahen'], alive: ['ming'], general_faction: { 楊鎬: 'ming' }, owns: { ming: ['瀋陽'] } },
          effects: [{ do: 'relocate', general: '楊鎬', city: '瀋陽' }, { do: 'troops', city: '瀋陽', unit: 'inf', amount: 30000, faction: 'ming' },
            { do: 'troops', city: '遼陽', unit: 'art', amount: 16000, faction: 'ming' }, { do: 'relocate', general: '劉綎', city: '遼陽' }],
          lines: [['萬曆帝', '撫順失陷，朝野震動。命楊鎬為遼東經略，加派遼餉，調集各地兵馬出關。'], ['楊鎬', '二十萬大軍集結瀋陽，明年開春，一舉蕩平赫圖阿拉。']],
        },
        ...LIAO_EVENTS,
      ],
    },
    // =====================================================================
    {
      id: '1619', title: '薩爾滸之戰', year: 1619, month: 2, tag: '四路出師・一路破敵',
      desc: '撫順失陷後，明朝調集全國精兵與朝鮮援軍，由遼東經略楊鎬統率，號稱四十七萬，分四路直撲後金都城赫圖阿拉。努爾哈赤手下的八旗兵只有六萬。這是決定遼東命運的一戰。',
      factions: [['houjin', '後金', '努爾哈赤', '代善', '皇太極'], ['ming', '明', '萬曆帝', '天啟帝'], ['yehe', '葉赫', '金台石', '布揚古'],
        ['joseon', '朝鮮', '光海君'], ['chahar', '察哈爾', '林丹汗']],
      cities: Object.assign(locks(SOUTH.concat(JAPAN)), {
        赫圖阿拉: ['houjin', 60000, mix(60000, BANNER, { gold: 8000, food: 80000, farm: 600 })], 撫順: ['houjin', 20000, mix(20000, BANNER, { gold: 3000, food: 30000 })],
        瀋陽: ['ming', 44000, mix(44000, { tank: 0.25, art: 0.2 })], 開原: ['ming', 20000], 遼陽: ['ming', 40000, mix(40000, LIAO)], 廣寧: ['ming', 15000], 錦州: ['ming', 10000],
        寧遠: ['ming', 8000], 山海關: ['ming', 15000], 北京: ['ming', 45000], 宣府: ['ming', 15000], 大同: ['ming', 15000], 太原: ['ming', 12000], 延安: ['ming', 8000],
        西安: ['ming', 15000], 洛陽: ['ming', 12000], 開封: ['ming', 15000], 濟南: ['ming', 12000], 登州: ['ming', 10000, mix(10000, FLEET)], 皮島: [null, 2000],
        葉赫: ['yehe', 18000, mix(18000, BANNER)], 察哈爾: ['chahar', 26000, mix(26000, MONGOL)],
        義州: ['joseon', 13000], 平壤: ['joseon', 12000], 漢城: ['joseon', 20000], 麗水: ['joseon', 8000, mix(8000, KNAVY)], 釜山: ['joseon', 8000],
      }),
      people: {
        houjin: { 赫圖阿拉: '努爾哈赤 代善 阿敏 莽古爾泰 皇太極 岳託 額亦都 費英東 范文程', 撫順: '何和禮 安費揚古 扈爾漢 李永芳' },
        ming: { 北京: '萬曆帝 天啟帝 魏忠賢 熊廷弼 孫承宗 徐光啟', 瀋陽: '楊鎬 杜松 賀世賢', 開原: '馬林 潘宗顏', 遼陽: '李如柏 劉綎 毛文龍',
          廣寧: '王化貞', 寧遠: '祖大壽', 宣府: '滿桂', 延安: '趙率教' },
        yehe: { 葉赫: '金台石 布揚古' }, joseon: { 漢城: '光海君 李元翼 金尚憲', 義州: '姜弘立', 平壤: '林慶業' }, chahar: { 察哈爾: '林丹汗 宰賽' },
      },
      free: { 遼陽: '佟養性' },
      loyalty: { 楊鎬: 76, 姜弘立: 66 },
      strategists: { houjin: '范文程', ming: '徐光啟' },
      relations: [['houjin', 'ming', 'war'], ['houjin', 'yehe', 'war'], ['houjin', 'joseon', 'war'], ['ming', 'yehe', 'alliance'], ['ming', 'joseon', 'alliance'],
        ['chahar', 'ming', 'truce', 24], ['chahar', 'houjin', 'truce', 12]],
      events: LIAO_EVENTS.slice(),
    },
    // =====================================================================
    {
      id: '1626', title: '寧遠之戰', year: 1626, month: 1, tag: '袁崇煥・紅夷大砲',
      desc: '後金已經奪下瀋陽、遼陽、廣寧，把都城遷到瀋陽（盛京）。明朝在關外只剩寧遠、錦州幾座孤城，朝中由太監魏忠賢把持。六十八歲的努爾哈赤親率十三萬大軍渡過遼河——寧遠城上，袁崇煥架起了從澳門運來的紅夷大砲。',
      factions: [['houjin', '後金', '努爾哈赤', '皇太極', '代善'], ['ming', '明', '天啟帝', '崇禎帝'], ['joseon', '朝鮮', '仁祖'], ['chahar', '察哈爾', '林丹汗'],
        ['chuang', '闖', '李自成', '李過'], ['daxi', '大西', '張獻忠', '孫可望']],
      cities: Object.assign(locks(SOUTH.filter((c) => c !== '襄陽').concat(JAPAN)), {
        瀋陽: ['houjin', 50000, mix(50000, BANNER)], 赫圖阿拉: ['houjin', 12000, mix(12000, BANNER)], 撫順: ['houjin', 14000, mix(14000, BANNER)],
        遼陽: ['houjin', 28000, mix(28000, BANNER)], 開原: ['houjin', 14000, mix(14000, BANNER)], 葉赫: ['houjin', 12000, mix(12000, BANNER)], 廣寧: ['houjin', 42000, mix(42000, BANNER)],
        錦州: ['ming', 15000, mix(15000, LIAO)], 寧遠: ['ming', 20000, mix(20000, { tank: 0.2, art: 0.4 }, { defense: 920 })], 山海關: ['ming', 25000, mix(25000, LIAO)],
        北京: ['ming', 50000], 皮島: ['ming', 15000, mix(15000, FLEET)], 登州: ['ming', 12000, mix(12000, FLEET)], 宣府: ['ming', 15000], 大同: ['ming', 15000],
        太原: ['ming', 12000], 延安: ['ming', 8000], 西安: ['ming', 15000], 洛陽: ['ming', 12000], 開封: ['ming', 15000], 濟南: ['ming', 12000], 襄陽: ['ming', 10000],
        義州: ['joseon', 10000], 平壤: ['joseon', 14000], 漢城: ['joseon', 20000], 麗水: ['joseon', 6000, mix(6000, KNAVY)], 釜山: ['joseon', 8000],
        察哈爾: ['chahar', 30000, mix(30000, MONGOL)],
      }),
      people: {
        houjin: { 瀋陽: '努爾哈赤 皇太極 代善 莽古爾泰 范文程 寧完我 佟養性', 廣寧: '阿敏 多爾袞 多鐸 阿濟格 岳託 豪格', 遼陽: '濟爾哈朗 李永芳' },
        ming: { 北京: '天啟帝 崇禎帝 魏忠賢 孫承宗 徐光啟 楊嗣昌', 寧遠: '袁崇煥 滿桂 祖大壽', 錦州: '趙率教', 山海關: '高第 吳襄', 皮島: '毛文龍 孔有德 耿仲明 尚可喜',
          登州: '孫元化', 延安: '洪承疇', 濟南: '盧象昇', 宣府: '曹變蛟' },
        joseon: { 漢城: '仁祖 金尚憲 李元翼', 義州: '林慶業' }, chahar: { 察哈爾: '林丹汗' },
      },
      rise: {
        chuang: { cities: { 延安: 12000 }, from: 'ming', when: [1630, 1], mix: { tank: 0.25 }, people: '李自成 劉宗敏 李過 高一功 田見秀 郝搖旗' },
        daxi: { cities: { 洛陽: 10000 }, from: 'ming', when: [1633, 1], mix: { tank: 0.25 }, people: '張獻忠 孫可望 劉文秀 艾能奇 李定國' },
      },
      free: { 太原: '孫傳庭', 寧遠: '吳三桂' },
      loyalty: { 毛文龍: 72, 孔有德: 66, 耿仲明: 66, 尚可喜: 70, 高第: 70 },
      strategists: { houjin: '范文程', ming: '孫承宗' },
      relations: [['houjin', 'ming', 'war'], ['houjin', 'chahar', 'war'], ['ming', 'joseon', 'alliance'], ['ming', 'chahar', 'alliance'], ['houjin', 'joseon', 'truce', 12]],
      events: [
        {
          id: 'ningyuan', title: '寧遠大捷', scene: 'snow',
          cond: { from: [1626, 1], alive: ['houjin', 'ming'], owns: { ming: ['寧遠'] }, general_faction: { 袁崇煥: 'ming', 努爾哈赤: 'houjin' } },
          effects: [{ do: 'troops_scale', city: '廣寧', mult: 0.6 }, { do: 'loyalty', faction: 'ming', amount: 10 }],
          lines: [['高第', '關外守不住，寧遠、錦州的兵民全部撤進山海關！'], ['袁崇煥', '我是寧前道，官守在此，死也死在這裡，絕不撤！'],
            ['', '袁崇煥刺血為書，與將士誓死守城，把城外的房屋燒光，讓後金無處藏身。'],
            ['', '後金兵頂著牛皮車鑿城。城頭的十一門紅夷大砲同時開火，一砲打出，糜爛一片。'],
            ['努爾哈赤', '朕自二十五歲征伐以來，戰無不勝，攻無不克。為什麼獨獨寧遠一城打不下來……']],
        },
        {
          id: 'nurhaci_dies', title: '努爾哈赤病逝', scene: 'night',
          cond: { from: [1626, 8], alive: ['houjin'], after: ['ningyuan'], general_faction: { 努爾哈赤: 'houjin' } },
          effects: [{ do: 'die', general: '努爾哈赤' }],
          lines: [['', '寧遠之敗後，努爾哈赤鬱鬱不樂，背上生了毒瘡，八月在返回瀋陽的路上去世，享年六十八歲。'],
            ['代善', '八弟皇太極才德兼備，眾望所歸，應當繼承汗位。'], ['皇太極', '……我必定完成父汗的遺志。']],
        },
        {
          id: 'dingmao', title: '丁卯之役', scene: 'snow',
          cond: { from: [1627, 1], alive: ['houjin', 'joseon'], general_faction: { 阿敏: 'houjin' } },
          effects: [{ do: 'troops_scale', city: '義州', mult: 0.4 }, { do: 'troops_scale', city: '平壤', mult: 0.6 }, { do: 'relation', a: 'houjin', b: 'joseon', state: 'truce', months: 36 }],
          lines: [['皇太極', '朝鮮親明，又收留毛文龍，是我們背後的隱患。阿敏，你率三萬兵去教訓他們。'],
            ['', '後金軍渡過鴨綠江，連破義州、安州、平壤。仁祖逃到江華島。'], ['', '雙方在江華島訂立盟約，約為兄弟之國。']],
        },
        {
          id: 'ningjin', title: '寧錦大捷', scene: 'castle',
          cond: { from: [1627, 5], alive: ['houjin', 'ming'], owns: { ming: ['寧遠', '錦州'] }, general_faction: { 袁崇煥: 'ming', 皇太極: 'houjin' } },
          effects: [{ do: 'troops_scale', city: '廣寧', mult: 0.8 }, { do: 'loyalty', faction: 'ming', amount: 5 }],
          lines: [['袁崇煥', '憑堅城、用大砲——這就是我們的打法。'], ['', '皇太極猛攻錦州二十四天，又轉攻寧遠，都被擊退，只好撤兵。']],
        },
        {
          id: 'tianqi_dies', title: '天啟帝駕崩', scene: 'palace',
          cond: { from: [1627, 8], alive: ['ming'], general_faction: { 天啟帝: 'ming' } },
          effects: [{ do: 'die', general: '天啟帝' }],
          lines: [['', '喜歡做木工的天啟帝落水受驚，又服用所謂的「仙藥」，八月病逝，年僅二十三歲。'], ['', '他的弟弟信王朱由檢即位，是為崇禎帝。']],
        },
        {
          id: 'wei_dies', title: '魏忠賢伏誅', scene: 'night',
          cond: { from: [1627, 11], alive: ['ming'], general_faction: { 崇禎帝: 'ming', 魏忠賢: 'ming' } },
          effects: [{ do: 'die', general: '魏忠賢' }, { do: 'loyalty', faction: 'ming', amount: 8 }],
          lines: [['崇禎帝', '魏忠賢權傾天下，各地為他建生祠，稱他九千歲。這樣的人，留著做什麼？'], ['', '魏忠賢被貶往鳳陽守陵。走到阜城，聽說皇上要派人來抓他，在客棧自縊身亡。']],
        },
        ...LATE_EVENTS,
        {
          id: 'chuang_rise', title: '闖王起兵', scene: 'rain',
          cond: { from: [1630, 1], dormant: ['chuang'] },
          effects: [{ do: 'rise', faction: 'chuang' }],
          lines: [['', '陝北連年大旱，赤地千里。朝廷為了遼餉一再加稅，又裁撤驛站。'],
            ['李自成', '我本是銀川驛的驛卒，驛站裁了，連飯都吃不上。與其餓死，不如反了！'], ['', '饑民紛紛加入。後來，他們叫他「闖王」。']],
        },
        {
          id: 'daxi_rise', title: '八大王', scene: 'rain',
          cond: { from: [1633, 1], dormant: ['daxi'] },
          effects: [{ do: 'rise', faction: 'daxi' }],
          lines: [['張獻忠', '我在延安當過捕快，也當過邊兵。這天下，不是姓朱的一家的！'], ['', '張獻忠號稱「八大王」，率部轉戰河南、湖廣。']],
        },
      ],
    },
    // =====================================================================
    {
      id: '1629', title: '己巳之變', year: 1629, month: 10, tag: '皇太極入塞・反間計',
      desc: '崇禎帝即位，剷除魏忠賢，重新起用袁崇煥督師薊遼，限期五年復遼。新任大汗皇太極避開寧遠、錦州，率大軍借道蒙古，從長城的缺口殺入關內，直逼北京。陝北的饑民也開始揭竿而起。',
      factions: [['houjin', '後金', '皇太極', '代善', '豪格'], ['ming', '明', '崇禎帝'], ['joseon', '朝鮮', '仁祖'], ['chahar', '察哈爾', '林丹汗'],
        ['chuang', '闖', '李自成', '李過'], ['daxi', '大西', '張獻忠', '孫可望']],
      cities: Object.assign(locks(SOUTH.filter((c) => c !== '襄陽').concat(JAPAN)), {
        瀋陽: ['houjin', 40000, mix(40000, BANNER)], 赫圖阿拉: ['houjin', 10000, mix(10000, BANNER)], 撫順: ['houjin', 12000, mix(12000, BANNER)],
        遼陽: ['houjin', 24000, mix(24000, BANNER)], 開原: ['houjin', 12000, mix(12000, BANNER)], 葉赫: ['houjin', 12000, mix(12000, BANNER)], 廣寧: ['houjin', 60000, mix(60000, BANNER)],
        錦州: ['ming', 18000, mix(18000, LIAO)], 寧遠: ['ming', 24000, mix(24000, { tank: 0.25, art: 0.35 }, { defense: 920 })], 山海關: ['ming', 25000, mix(25000, LIAO)],
        北京: ['ming', 45000], 皮島: ['ming', 12000, mix(12000, FLEET)], 登州: ['ming', 12000, mix(12000, FLEET)], 宣府: ['ming', 14000], 大同: ['ming', 15000],
        太原: ['ming', 12000], 延安: ['ming', 8000], 西安: ['ming', 15000], 洛陽: ['ming', 12000], 開封: ['ming', 15000], 濟南: ['ming', 14000], 襄陽: ['ming', 10000],
        義州: ['joseon', 10000], 平壤: ['joseon', 14000], 漢城: ['joseon', 20000], 麗水: ['joseon', 6000, mix(6000, KNAVY)], 釜山: ['joseon', 8000],
        察哈爾: ['chahar', 26000, mix(26000, MONGOL)],
      }),
      people: {
        houjin: { 瀋陽: '代善 莽古爾泰 范文程 寧完我 佟養性 李永芳', 廣寧: '皇太極 阿敏 多爾袞 多鐸 阿濟格 岳託 豪格 濟爾哈朗' },
        ming: { 北京: '崇禎帝 袁崇煥 祖大壽 滿桂 徐光啟 楊嗣昌', 寧遠: '吳三桂 吳襄', 錦州: '曹變蛟', 山海關: '孫承宗', 皮島: '孔有德 耿仲明 尚可喜',
          登州: '孫元化', 延安: '洪承疇', 濟南: '盧象昇' },
        joseon: { 漢城: '仁祖 金尚憲 李元翼', 義州: '林慶業' }, chahar: { 察哈爾: '林丹汗' },
      },
      rise: {
        chuang: { cities: { 延安: 12000 }, from: 'ming', when: [1630, 1], mix: { tank: 0.25 }, people: '李自成 劉宗敏 李過 高一功 田見秀 郝搖旗' },
        daxi: { cities: { 洛陽: 10000 }, from: 'ming', when: [1633, 1], mix: { tank: 0.25 }, people: '張獻忠 孫可望 劉文秀 艾能奇 李定國' },
      },
      free: { 太原: '孫傳庭' },
      loyalty: { 孔有德: 62, 耿仲明: 62, 尚可喜: 68 },
      strategists: { houjin: '范文程', ming: '孫承宗' },
      relations: [['houjin', 'ming', 'war'], ['houjin', 'chahar', 'war'], ['ming', 'joseon', 'alliance'], ['ming', 'chahar', 'alliance'], ['houjin', 'joseon', 'truce', 24]],
      events: [
        ...LATE_EVENTS.filter((e) => !['yuan_return', 'mao_dies'].includes(e.id)).map((e) => (e.id === 'jisi' ? Object.assign({}, e, { effects: e.effects.filter((x) => x.do !== 'relocate') }) : e)),
        {
          id: 'chuang_rise', title: '闖王起兵', scene: 'rain',
          cond: { from: [1630, 1], dormant: ['chuang'] },
          effects: [{ do: 'rise', faction: 'chuang' }],
          lines: [['', '陝北連年大旱，朝廷為了遼餉一再加稅，又裁撤驛站。'], ['李自成', '驛站裁了，連飯都吃不上。與其餓死，不如反了！']],
        },
        {
          id: 'daxi_rise', title: '八大王', scene: 'rain',
          cond: { from: [1633, 1], dormant: ['daxi'] },
          effects: [{ do: 'rise', faction: 'daxi' }],
          lines: [['張獻忠', '這天下，不是姓朱的一家的！'], ['', '張獻忠號稱「八大王」，率部轉戰河南、湖廣。']],
        },
      ],
    },
    // =====================================================================
    {
      id: '1641', title: '松錦之戰', year: 1641, month: 3, tag: '洪承疇・闖王・大西',
      desc: '清軍包圍錦州，祖大壽困守孤城。崇禎帝命薊遼總督洪承疇率八位總兵、十三萬大軍出關救援。關內，李自成剛攻下洛陽，喊出「迎闖王，不納糧」；張獻忠奪了襄陽。大明腹背受敵。',
      factions: [['qing', '清', '皇太極', '多爾袞'], ['ming', '明', '崇禎帝', '朱由崧', '朱聿鍵', '朱由榔'], ['chuang', '闖', '李自成', '李過'], ['daxi', '大西', '張獻忠', '孫可望'],
        ['joseon', '朝鮮', '仁祖']],
      cities: Object.assign(locks(JAPAN.concat(['台灣'])), {
        瀋陽: ['qing', 46000, mix(46000, BANNER)], 赫圖阿拉: ['qing', 10000, mix(10000, BANNER)], 撫順: ['qing', 10000, mix(10000, BANNER)], 遼陽: ['qing', 24000, mix(24000, BANNER)],
        開原: ['qing', 12000, mix(12000, BANNER)], 葉赫: ['qing', 12000, mix(12000, BANNER)], 廣寧: ['qing', 60000, mix(60000, { tank: 0.5, art: 0.15 })],
        察哈爾: ['qing', 24000, mix(24000, MONGOL)], 皮島: ['qing', 8000, mix(8000, FLEET)],
        義州: ['joseon', 8000], 平壤: ['joseon', 12000], 漢城: ['joseon', 18000], 麗水: ['joseon', 6000, mix(6000, KNAVY)], 釜山: ['joseon', 8000],
        錦州: ['ming', 18000, mix(18000, LIAO, { defense: 900 })], 寧遠: ['ming', 64000, mix(64000, LIAO)], 山海關: ['ming', 20000, mix(20000, LIAO)],
        北京: ['ming', 40000], 宣府: ['ming', 14000], 大同: ['ming', 14000], 太原: ['ming', 14000], 延安: ['ming', 8000], 西安: ['ming', 20000],
        開封: ['ming', 26000, { defense: 760 }], 濟南: ['ming', 12000], 登州: ['ming', 10000, mix(10000, FLEET)], 鳳陽: ['ming', 12000], 南京: ['ming', 30000],
        揚州: ['ming', 15000], 杭州: ['ming', 15000], 南昌: ['ming', 14000], 武昌: ['ming', 30000], 長沙: ['ming', 14000], 福州: ['ming', 12000],
        泉州: ['ming', 20000, mix(20000, FLEET)], 廣州: ['ming', 15000], 桂林: ['ming', 10000], 貴陽: ['ming', 10000], 昆明: ['ming', 14000],
        成都: ['ming', 18000], 重慶: ['ming', 14000],
        洛陽: ['chuang', 40000, mix(40000, REBEL)], 襄陽: ['daxi', 30000, mix(30000, REBEL)],
      }),
      people: {
        qing: { 瀋陽: '皇太極 代善 濟爾哈朗 范文程 寧完我 福臨', 廣寧: '多爾袞 多鐸 阿濟格 豪格 岳託 鰲拜 孔有德 耿仲明 尚可喜', 皮島: '佟養性' },
        ming: { 北京: '崇禎帝', 寧遠: '洪承疇 吳三桂 曹變蛟 王樸 白廣恩 唐通 馬科 楊國柱 王廷臣', 錦州: '祖大壽', 山海關: '吳襄', 南京: '史可法 馬士英',
          鳳陽: '朱由崧 黃得功 劉良佐', 武昌: '左良玉', 揚州: '高傑', 泉州: '鄭芝龍 鄭成功 甘輝', 福州: '朱聿鍵', 桂林: '瞿式耜 朱由榔', 長沙: '何騰蛟' },
        chuang: { 洛陽: '李自成 劉宗敏 李過 高一功 牛金星 李岩 宋獻策 田見秀 郝搖旗' },
        daxi: { 襄陽: '張獻忠 孫可望 劉文秀 艾能奇 李定國' },
        joseon: { 漢城: '仁祖 金尚憲', 義州: '林慶業' },
      },
      free: { 北京: '孫傳庭' },
      loyalty: { 王樸: 66, 白廣恩: 70, 唐通: 66, 左良玉: 72, 高傑: 70, 鄭芝龍: 74, 洪承疇: 84, 祖大壽: 80 },
      strategists: { qing: '范文程', ming: '史可法', chuang: '牛金星' },
      relations: [['qing', 'ming', 'war'], ['chuang', 'ming', 'war'], ['daxi', 'ming', 'war'], ['qing', 'joseon', 'alliance'], ['chuang', 'daxi', 'truce', 12], ['qing', 'chuang', 'truce', 24]],
      events: [
        {
          id: 'songshan', title: '松山之戰', scene: 'field',
          cond: { from: [1641, 8], alive: ['qing', 'ming'], owns: { ming: ['寧遠'] }, general_faction: { 洪承疇: 'ming', 皇太極: 'qing' } },
          effects: [{ do: 'troops_scale', city: '寧遠', mult: 0.35 }, { do: 'loyalty', faction: 'ming', amount: -10 }, { do: 'relocate', general: '吳三桂', city: '山海關' }],
          lines: [['洪承疇', '應當步步為營，且戰且守，不可冒進。'], ['', '朝廷催戰甚急。洪承疇只好推進到松山，與清軍決戰。'],
            ['皇太極', '（帶病晝夜兼程趕到）挖壕溝截斷他們的歸路，奪下筆架山的糧草！'],
            ['', '明軍糧道被斷，軍心大亂。王樸率先夜遁，各總兵爭相奔逃，自相踐踏，死者數萬。']],
        },
        {
          id: 'hong_surrender', title: '洪承疇降清', scene: 'palace',
          cond: { from: [1642, 3], after: ['songshan'], alive: ['qing', 'ming'], general_faction: { 洪承疇: 'ming', 皇太極: 'qing' } },
          effects: [{ do: 'die', general: '曹變蛟' }, { do: 'die', general: '王廷臣' }, { do: 'join', general: '洪承疇', faction: 'qing', force: true }, { do: 'loyalty_of', generals: ['洪承疇'], value: 72 }],
          lines: [['', '松山城被困半年後被攻破。曹變蛟、王廷臣被殺，洪承疇被俘。'], ['', '洪承疇起初絕食求死。有一天，屋梁上落下灰塵，他輕輕撣去衣服上的灰。'],
            ['范文程', '（回報）大汗，他連衣服都捨不得弄髒，怎麼捨得死呢？'], ['皇太極', '（脫下自己的貂裘，披在洪承疇身上）先生不冷嗎？'], ['洪承疇', '……真命世之主也。']],
        },
        {
          id: 'zu_surrender', title: '錦州開城', scene: 'castle',
          cond: { from: [1642, 4], after: ['hong_surrender'], alive: ['qing', 'ming'], owns: { ming: ['錦州'] }, general_faction: { 祖大壽: 'ming' } },
          effects: [{ do: 'join', general: '祖大壽', faction: 'qing', force: true }, { do: 'seize', city: '錦州', faction: 'qing' }],
          lines: [['祖大壽', '城中糧盡，人相食……援軍不會來了。'], ['', '祖大壽開城投降。關外只剩寧遠一座孤城，由吳三桂鎮守。']],
        },
        {
          id: 'sun_back', title: '孫傳庭出獄', scene: 'palace',
          cond: { from: [1642, 2], alive: ['ming'], general_free: ['孫傳庭'] },
          effects: [{ do: 'join', general: '孫傳庭', faction: 'ming', force: true }, { do: 'relocate', general: '孫傳庭', city: '西安' }, { do: 'troops', city: '西安', unit: 'inf', amount: 15000, faction: 'ming' }],
          lines: [['崇禎帝', '流寇越剿越多……把孫傳庭從獄中放出來，督師陝西！'], ['孫傳庭', '秦兵新練，還打不了仗。請再給臣一點時間。']],
        },
        {
          id: 'kaifeng', title: '水淹開封', scene: 'rain',
          cond: { from: [1642, 9], alive: ['chuang', 'ming'], owns: { ming: ['開封'] }, adjacent_factions: ['chuang', 'ming'] },
          effects: [{ do: 'troops_scale', city: '開封', mult: 0.25 }, { do: 'city_scale', city: '開封', field: 'pop', mult: 0.3 }],
          lines: [['', '李自成第三次圍攻開封，城中糧盡。'], ['', '九月，黃河決堤，滔滔大水灌入開封。全城三十七萬人，倖存者不過數萬。']],
        },
        {
          id: 'tongguan', title: '潼關失守', scene: 'field',
          cond: { from: [1643, 10], alive: ['chuang', 'ming'], general_faction: { 孫傳庭: 'ming' }, adjacent_factions: ['chuang', 'ming'] },
          effects: [{ do: 'die', general: '孫傳庭' }, { do: 'troops_scale', city: '西安', mult: 0.4 }],
          lines: [['崇禎帝', '為什麼還不出關剿賊？！'], ['孫傳庭', '（嘆息）奈何！我固知往而不返也。'],
            ['', '孫傳庭被迫出關，在郟縣遭遇連綿秋雨，糧車陷在泥裡。大順軍趁勢反擊，孫傳庭戰死潼關。'], ['', '時人說：「傳庭死，而明亡矣。」']],
        },
        {
          id: 'huangtaiji_dies', title: '皇太極駕崩', scene: 'night',
          cond: { from: [1643, 8], alive: ['qing'], general_faction: { 皇太極: 'qing' } },
          effects: [{ do: 'die', general: '皇太極' }],
          lines: [['', '八月，皇太極在盛京清寧宮端坐而逝，沒有留下傳位遺詔。'], ['豪格', '……'], ['多爾袞', '立先帝的九子福臨為帝，由我與濟爾哈朗共同輔政。']],
        },
        ...FALL_EVENTS,
        {
          id: 'chongguan', title: '衝冠一怒', scene: 'castle',
          cond: { from: [1644, 4], after: ['jiashen'], alive: ['qing', 'chuang', 'ming'], ai: ['ming'], owns: { ming: ['山海關'] }, general_faction: { 吳三桂: 'ming' } },
          effects: [{ do: 'join', general: '吳三桂', faction: 'qing', force: true }, { do: 'seize', city: '山海關', faction: 'qing' }, { do: 'relation', a: 'qing', b: 'chuang', state: 'war' }],
          lines: [['', '大順軍入北京後拷掠百官、追贓助餉，吳三桂的父親吳襄被抓，愛妾陳圓圓被劉宗敏奪走。'],
            ['吳三桂', '大丈夫不能保一女子，有何面目見人！'], ['', '吳三桂向多爾袞借兵，打開了山海關。']],
        },
      ],
    },
    // =====================================================================
    {
      id: '1644', title: '甲申之變', year: 1644, month: 3, tag: '闖王入京・山海關・南明',
      desc: '1644 年三月，李自成的大順軍從西安一路東進，兵臨北京。崇禎帝走投無路；山海關的吳三桂手握四萬關寧鐵騎，成了天下的關鍵——大順、大清，他要倒向哪一邊？江南的明朝宗室、四川的張獻忠、福建的鄭家，都在等待時機。',
      factions: [['chuang', '大順', '李自成', '李過'], ['ming', '明', '崇禎帝', '朱由崧', '朱聿鍵', '朱由榔'], ['qing', '清', '多爾袞', '多鐸'],
        ['guanning', '關寧', '吳三桂', '吳襄'], ['daxi', '大西', '張獻忠', '孫可望'], ['zheng', '鄭氏', '鄭成功']],
      cities: Object.assign(locks(JAPAN.concat(KOREA)), {
        台灣: [null, 4000],
        西安: ['chuang', 50000, mix(50000, REBEL)], 延安: ['chuang', 15000, mix(15000, REBEL)], 太原: ['chuang', 30000, mix(30000, REBEL)], 大同: ['chuang', 20000, mix(20000, REBEL)],
        宣府: ['chuang', 30000, mix(30000, REBEL)], 洛陽: ['chuang', 25000, mix(25000, REBEL)], 開封: ['chuang', 12000], 襄陽: ['chuang', 20000, mix(20000, REBEL)],
        北京: ['ming', 15000], 濟南: ['ming', 12000], 登州: ['ming', 10000, mix(10000, FLEET)], 鳳陽: ['ming', 18000], 南京: ['ming', 40000], 揚州: ['ming', 25000],
        杭州: ['ming', 15000], 南昌: ['ming', 15000], 武昌: ['ming', 35000], 長沙: ['ming', 15000], 福州: ['ming', 15000], 泉州: ['ming', 20000, mix(20000, FLEET)],
        廣州: ['ming', 15000], 桂林: ['ming', 12000], 貴陽: ['ming', 10000], 昆明: ['ming', 15000], 成都: ['ming', 20000],
        山海關: ['guanning', 45000, mix(45000, { tank: 0.45, art: 0.2 })],
        瀋陽: ['qing', 40000, mix(40000, BANNER)], 赫圖阿拉: ['qing', 8000, mix(8000, BANNER)], 撫順: ['qing', 8000, mix(8000, BANNER)], 遼陽: ['qing', 20000, mix(20000, BANNER)],
        開原: ['qing', 10000, mix(10000, BANNER)], 葉赫: ['qing', 10000, mix(10000, BANNER)], 廣寧: ['qing', 30000, mix(30000, BANNER)], 錦州: ['qing', 25000, mix(25000, BANNER)],
        寧遠: ['qing', 40000, mix(40000, { tank: 0.5, art: 0.2 })], 察哈爾: ['qing', 24000, mix(24000, MONGOL)], 皮島: ['qing', 8000, mix(8000, FLEET)],
        重慶: ['daxi', 30000, mix(30000, REBEL)],
      }),
      people: {
        chuang: { 宣府: '李自成 劉宗敏 李過 牛金星 李岩 宋獻策', 太原: '高一功 田見秀', 西安: '郝搖旗', 大同: '唐通 白廣恩' },
        ming: { 北京: '崇禎帝', 南京: '史可法 朱由崧 馬士英', 揚州: '高傑', 鳳陽: '黃得功 劉良佐', 武昌: '左良玉', 長沙: '何騰蛟', 泉州: '鄭芝龍 施琅', 福州: '朱聿鍵',
          桂林: '瞿式耜 朱由榔' },
        qing: { 寧遠: '多爾袞 多鐸 阿濟格 鰲拜 洪承疇 范文程 孔有德', 瀋陽: '福臨 濟爾哈朗 代善 豪格', 錦州: '祖大壽 耿仲明 尚可喜' },
        guanning: { 山海關: '吳三桂 吳襄 吳國貴 胡國柱 夏國相 王屏藩' },
        daxi: { 重慶: '張獻忠 孫可望 劉文秀 艾能奇 李定國' },
      },
      rise: { zheng: { cities: { 泉州: 18000, 台灣: 8000 }, from: 'qing', when: [1646, 12], mix: FLEET, people: '鄭成功 甘輝' } },
      free: {},
      loyalty: { 左良玉: 70, 高傑: 70, 鄭芝龍: 70, 唐通: 66, 白廣恩: 66, 施琅: 72 },
      strategists: { chuang: '李岩', ming: '史可法', qing: '范文程' },
      relations: [['chuang', 'ming', 'war'], ['qing', 'ming', 'war'], ['qing', 'chuang', 'truce', 2], ['guanning', 'chuang', 'truce', 2], ['guanning', 'qing', 'war'],
        ['ming', 'guanning', 'alliance'], ['daxi', 'ming', 'war'], ['daxi', 'chuang', 'truce', 12]],
      events: [
        ...FALL_EVENTS,
        {
          id: 'wu_choice', title: '衝冠一怒', scene: 'castle',
          cond: { from: [1644, 4], after: ['jiashen'], alive: ['guanning', 'chuang', 'qing'], general_faction: { 吳三桂: 'guanning' } },
          effects: [],
          chooser: 'guanning', aiChoice: 0,
          lines: [['', '崇禎帝的死訊傳到山海關。李自成派人送來四萬兩犒軍銀，還有吳襄的親筆信，勸兒子投降。'],
            ['', '接著又傳來消息：大順軍在北京拷掠百官，吳襄被抓，陳圓圓被劉宗敏奪走。'],
            ['吳三桂', '大丈夫不能保一女子，有何面目見人……'], ['多爾袞', '（來信）若率眾來歸，必封以故土，晉為藩王。'],
            ['', '關前是大順的二十萬大軍，關後是大清的八旗。要倒向哪一邊？']],
          choices: [
            { label: '借清兵入關', desc: '依照史實：與清軍聯手擊敗大順（之後併入清，封平西王）',
              effects: [{ do: 'relation', a: 'guanning', b: 'qing', state: 'alliance' }, { do: 'relation', a: 'guanning', b: 'chuang', state: 'war' },
                { do: 'relation', a: 'qing', b: 'chuang', state: 'war' }],
              lines: [['吳三桂', '開關！請攝政王入關，為先帝報仇！'], ['', '吳三桂剃髮易服，與多爾袞在山海關前歃血為盟。']] },
            { label: '投降大順', desc: '接受李自成的招降，聯手抵抗清軍',
              effects: [{ do: 'relation', a: 'guanning', b: 'chuang', state: 'alliance' }, { do: 'relation', a: 'guanning', b: 'qing', state: 'war' },
                { do: 'loyalty', faction: 'guanning', amount: -10 }, { do: 'troops', city: '山海關', unit: 'inf', amount: 10000, faction: 'guanning' }],
              lines: [['吳三桂', '……先帝已經不在了。為了父親，降順吧。'], ['', '關寧鐵騎守住山海關，八旗兵被擋在關外。']] },
            { label: '自立門戶', desc: '誰也不降，兩面作戰',
              effects: [{ do: 'relation', a: 'guanning', b: 'chuang', state: 'war' }, { do: 'relation', a: 'guanning', b: 'qing', state: 'war' }, { do: 'loyalty', faction: 'guanning', amount: 8 }],
              lines: [['吳三桂', '我吳家世代鎮守遼東，憑什麼要向流寇或者韃子低頭？關寧兵，只聽我的！']] },
          ],
        },
        {
          id: 'yipianshi', title: '一片石之戰', scene: 'field',
          cond: { from: [1644, 4], chose: { wu_choice: 0 }, alive: ['qing', 'chuang', 'guanning'], owns: { chuang: ['北京'] } },
          effects: [{ do: 'die', general: '吳襄' }, { do: 'troops_scale', city: '北京', mult: 0.45 }, { do: 'seize', city: '北京', faction: 'qing' }],
          lines: [['', '李自成親率大軍東征山海關。吳三桂在一片石與大順軍血戰，八旗兵從兩翼突然殺出。'], ['李自成', '韃子兵來了！撤！'],
            ['', '李自成退回北京，殺了吳襄，匆匆在武英殿即皇帝位，第二天就放火焚燒宮殿，退出北京。'], ['多爾袞', '進北京。迎接皇上入關。']],
        },
        {
          id: 'pingxi', title: '平西王', scene: 'palace',
          cond: { from: [1644, 10], chose: { wu_choice: 0 }, alive: ['qing', 'guanning'], ai: ['guanning'] },
          effects: [{ do: 'absorb', faction: 'guanning', into: 'qing' }, { do: 'loyalty_of', generals: ['吳三桂'], value: 80 }],
          lines: [['', '順治帝在北京即位。吳三桂被封為平西王，率部隨清軍西征大順。']],
        },
        {
          id: 'hongguang', title: '南京監國', scene: 'palace',
          cond: { from: [1644, 5], alive: ['ming'], general_dead: ['崇禎帝'], general_faction: { 朱由崧: 'ming' } },
          effects: [{ do: 'set_ruler', faction: 'ming', general: '朱由崧' }, { do: 'relocate', general: '朱由崧', city: '南京' }, { do: 'rename', faction: 'ming', name: '南明' }],
          lines: [['馬士英', '福王是神宗皇帝的親孫，論倫序最近，應當立福王。'], ['史可法', '……國不可一日無君。'], ['', '五月，福王朱由崧在南京即位，改元弘光。']],
        },
        {
          id: 'yangzhou', title: '揚州十日', scene: 'fire',
          cond: { from: [1645, 4], alive: ['qing', 'ming'], owns: { ming: ['揚州'] }, adjacent_factions: ['qing', 'ming'], general_faction: { 史可法: 'ming' } },
          effects: [{ do: 'die', general: '史可法' }, { do: 'troops_scale', city: '揚州', mult: 0.2 }, { do: 'city_scale', city: '揚州', field: 'pop', mult: 0.4 }],
          lines: [['多鐸', '史可法，你若投降，必定重用。'], ['史可法', '城存與存，城亡與亡。我頭可斷，而志不可屈！'],
            ['', '清軍以紅衣大砲轟城，揚州城破，史可法殉國。清軍屠城十日。']],
        },
        {
          id: 'li_dies', title: '九宮山', scene: 'rain',
          cond: { from: [1645, 6], alive: ['chuang'], general_faction: { 李自成: 'chuang' } },
          effects: [{ do: 'die', general: '李自成' }],
          lines: [['', '大順軍一路敗退。李自成率少數隨從經過湖北通山的九宮山，遭當地鄉勇襲擊身亡，年三十九歲。'], ['李過', '叔父……大順的弟兄，跟我走。']],
        },
        {
          id: 'zhongzhen', title: '忠貞營', scene: 'camp',
          cond: { from: [1646, 1], alive: ['chuang', 'ming'], ai: ['chuang'], general_dead: ['李自成'] },
          effects: [{ do: 'absorb', faction: 'chuang', into: 'ming' }],
          lines: [['何騰蛟', '大順的殘部還有幾十萬人。與其互相殘殺，不如一起抗清。'], ['李過', '好！從今以後，我們就是忠貞營。']],
        },
        {
          id: 'zhilong', title: '鄭芝龍降清', scene: 'palace',
          cond: { from: [1646, 9], alive: ['qing', 'ming'], general_faction: { 鄭芝龍: 'ming' } },
          effects: [{ do: 'exile', general: '鄭芝龍', city: '北京' }],
          lines: [['鄭芝龍', '大明氣數已盡。洪承疇答應我閩粵總督，降了吧。'], ['鄭成功', '父親！虎不可離山，魚不可脫淵！'],
            ['', '鄭芝龍北上降清，隨即被軟禁。他的兒子鄭成功到孔廟焚燒儒服：「昔為孺子，今為孤臣。」']],
        },
        {
          id: 'zheng_rise', title: '國姓爺起兵', scene: 'river',
          cond: { from: [1646, 12], dormant: ['zheng'] },
          effects: [{ do: 'rise', faction: 'zheng' }],
          lines: [['鄭成功', '我受隆武帝賜姓朱、封忠孝伯。父親降了，我不降！'], ['', '鄭成功在南澳招兵，轉戰閩南沿海，日後以廈門、金門為根據地。']],
        },
      ],
    },
    // =====================================================================
    {
      id: '1673', title: '三藩之亂', year: 1673, month: 12, tag: '少年康熙・吳三桂',
      desc: '清朝入關三十年，雲南的平西王吳三桂、廣東的平南王尚可喜、福建的靖南王耿精忠，擁兵自重，耗去天下一半的錢糧。二十歲的康熙帝決定撤藩。1673 年冬，吳三桂在昆明起兵，自稱「天下都招討兵馬大元帥」——各地紛紛響應。',
      factions: [['qing', '清', '康熙帝'], ['wu', '吳周', '吳三桂', '吳世璠'], ['zheng', '東寧', '鄭經'], ['geng', '靖南', '耿精忠'], ['wangf', '陝西', '王輔臣'],
        ['shang', '平南', '尚之信'], ['chahar', '察哈爾', '布爾尼']],
      cities: Object.assign(locks(JAPAN.concat(KOREA)), {
        昆明: ['wu', 52000, mix(52000, { tank: 0.2, art: 0.2 })], 貴陽: ['wu', 30000, mix(30000, { tank: 0.15, art: 0.15 })],
        台灣: ['zheng', 24000, mix(24000, FLEET)],
        北京: ['qing', 50000, mix(50000, BANNER)], 瀋陽: ['qing', 15000, mix(15000, BANNER)], 赫圖阿拉: ['qing', 6000], 撫順: ['qing', 6000], 遼陽: ['qing', 10000],
        開原: ['qing', 6000], 葉赫: ['qing', 6000], 廣寧: ['qing', 8000], 錦州: ['qing', 8000], 寧遠: ['qing', 8000], 山海關: ['qing', 14000], 皮島: ['qing', 4000],
        察哈爾: ['qing', 12000], 宣府: ['qing', 14000], 大同: ['qing', 14000], 太原: ['qing', 15000], 延安: ['qing', 12000], 西安: ['qing', 30000, mix(30000, { tank: 0.35 })],
        洛陽: ['qing', 14000], 開封: ['qing', 15000], 濟南: ['qing', 15000], 登州: ['qing', 10000, mix(10000, FLEET)], 襄陽: ['qing', 18000], 武昌: ['qing', 35000],
        長沙: ['qing', 12000], 南昌: ['qing', 20000], 鳳陽: ['qing', 12000], 南京: ['qing', 30000], 揚州: ['qing', 15000], 杭州: ['qing', 25000],
        福州: ['qing', 16000], 泉州: ['qing', 14000, mix(14000, FLEET)], 廣州: ['qing', 20000], 桂林: ['qing', 14000], 成都: ['qing', 16000], 重慶: ['qing', 14000],
      }),
      people: {
        qing: { 北京: '康熙帝 明珠 索額圖 周培公 圖海 施琅', 武昌: '勒爾錦 蔡毓榮', 南昌: '岳樂', 杭州: '傑書 李之芳 姚啟聖', 西安: '張勇 王進寶 趙良棟', 廣州: '尚可喜' },
        wu: { 昆明: '吳三桂 吳世璠 夏國相 胡國柱 吳國貴', 貴陽: '馬寶 王屏藩 吳應麒' },
        zheng: { 台灣: '鄭經 陳永華 劉國軒 馮錫範' },
      },
      rise: {
        geng: { cities: { 福州: 30000, 泉州: 14000 }, from: 'qing', when: [1674, 3], people: '耿精忠 曾養性' },
        wangf: { cities: { 延安: 22000 }, from: 'qing', when: [1674, 12], mix: { tank: 0.4 }, people: '王輔臣' },
        chahar: { cities: { 察哈爾: 15000 }, from: 'qing', when: [1675, 3], mix: MONGOL, people: '布爾尼' },
        shang: { cities: { 廣州: 26000 }, from: 'qing', when: [1676, 2], people: '尚之信' },
      },
      free: {},
      loyalty: { 尚可喜: 90, 施琅: 80, 周培公: 84 },
      strategists: { qing: '明珠', wu: '夏國相', zheng: '陳永華' },
      relations: [['qing', 'wu', 'war'], ['qing', 'zheng', 'war'], ['wu', 'zheng', 'truce', 24]],
      events: [
        {
          id: 'chefan', title: '撤藩', scene: 'palace',
          cond: { from: [1673, 12], alive: ['qing', 'wu'], general_faction: { 康熙帝: 'qing', 吳三桂: 'wu' } },
          effects: [{ do: 'loyalty', faction: 'wu', amount: 5 }],
          lines: [['索額圖', '撤藩必反。不如讓他們世守其地。'], ['康熙帝', '撤亦反，不撤亦反。不如先發制之。'],
            ['吳三桂', '（在昆明穿上明朝衣冠，祭拜永曆帝陵）……我起兵，是要恢復漢家天下！'], ['', '吳三桂自稱「天下都招討兵馬大元帥」，蓄髮易服，傳檄天下。']],
        },
        {
          id: 'sichuan', title: '四川響應', scene: 'camp',
          cond: { from: [1674, 1], alive: ['wu', 'qing'], owns: { qing: ['成都', '重慶'] } },
          effects: [{ do: 'seize', city: '成都', faction: 'wu' }, { do: 'seize', city: '重慶', faction: 'wu' }],
          lines: [['', '四川巡撫羅森、提督鄭蛟麟響應吳三桂，四川全省倒向吳軍。'], ['吳三桂', '天府之國到手，糧餉不愁了。']],
        },
        {
          id: 'guangxi', title: '廣西響應', scene: 'camp',
          cond: { from: [1674, 2], alive: ['wu', 'qing'], owns: { qing: ['桂林'] } },
          effects: [{ do: 'seize', city: '桂林', faction: 'wu' }],
          lines: [['', '廣西將軍孫延齡殺了都統，舉兵響應。南方半壁，烽火連天。']],
        },
        {
          id: 'geng_rise', title: '耿精忠起兵', scene: 'castle',
          cond: { from: [1674, 3], dormant: ['geng'] },
          effects: [{ do: 'rise', faction: 'geng' }],
          lines: [['耿精忠', '朝廷撤平西王，下一個就是我。福建響應！'], ['', '耿精忠囚禁福建總督范承謨，自稱總統兵馬大將軍。']],
        },
        {
          id: 'zheng_west', title: '鄭經西征', scene: 'river',
          cond: { from: [1674, 5], alive: ['zheng', 'qing'], general_faction: { 鄭經: 'zheng' } },
          effects: [{ do: 'troops', city: '台灣', unit: 'navy', amount: 8000, faction: 'zheng' }, { do: 'relation', a: 'zheng', b: 'qing', state: 'war' }],
          lines: [['陳永華', '三藩起兵，正是重返閩南的大好時機。'], ['鄭經', '出兵廈門！父王的基業，由我收回。']],
        },
        {
          id: 'wangf_rise', title: '王輔臣兵變', scene: 'fire',
          cond: { from: [1674, 12], dormant: ['wangf'] },
          effects: [{ do: 'rise', faction: 'wangf' }],
          lines: [['王輔臣', '我王輔臣在吳三桂麾下待過，皇上待我不薄……可是經略莫洛處處刁難，如今又逼得弟兄們活不下去！'], ['', '王輔臣在寧羌殺了經略莫洛，陝甘震動。']],
        },
        {
          id: 'chahar_rise', title: '布爾尼之亂', scene: 'snow',
          cond: { from: [1675, 3], dormant: ['chahar'] },
          effects: [{ do: 'rise', faction: 'chahar' }],
          lines: [['布爾尼', '林丹汗是我的祖父！趁清朝大軍南下，京師空虛，奪回察哈爾的榮光！']],
        },
        {
          id: 'chahar_end', title: '圖海平察哈爾', scene: 'snow',
          cond: { from: [1675, 5], alive: ['chahar', 'qing'], ai: ['chahar'], general_faction: { 圖海: 'qing' } },
          effects: [{ do: 'die', general: '布爾尼' }],
          lines: [['康熙帝', '京城的兵都派到南方去了……'], ['圖海', '請把八旗家奴編成一軍，臣來帶。'], ['', '圖海率數萬家奴兵出塞，一戰擊潰布爾尼。']],
        },
        {
          id: 'shang_rise', title: '尚之信響應', scene: 'castle',
          cond: { from: [1676, 2], dormant: ['shang'] },
          effects: [{ do: 'rise', faction: 'shang' }],
          lines: [['尚之信', '父王老病，廣東由我做主。響應吳王！'], ['尚可喜', '（病榻上）我受國恩深重……逆子……']],
        },
        {
          id: 'pingliang', title: '平涼招撫', scene: 'camp',
          cond: { from: [1676, 6], alive: ['wangf', 'qing'], ai: ['wangf'], general_faction: { 圖海: 'qing' } },
          effects: [{ do: 'absorb', faction: 'wangf', into: 'qing' }, { do: 'loyalty_of', generals: ['王輔臣'], value: 70 }],
          lines: [['圖海', '攻下虎山墩，斷了平涼的水源。'], ['周培公', '（單騎入城）將軍，皇上說了，只要歸順，既往不咎。'], ['王輔臣', '……我降。']],
        },
        {
          id: 'geng_surrender', title: '耿精忠歸降', scene: 'palace',
          cond: { from: [1676, 10], alive: ['geng', 'qing'], ai: ['geng'], general_faction: { 傑書: 'qing' } },
          effects: [{ do: 'absorb', faction: 'geng', into: 'qing' }],
          lines: [['傑書', '大軍已過仙霞嶺，福建無險可守。'], ['耿精忠', '……鄭經在背後搶我的地盤，吳三桂又遠在湖南。降吧。']],
        },
        {
          id: 'shang_surrender', title: '尚之信歸降', scene: 'palace',
          cond: { from: [1677, 5], alive: ['shang', 'qing'], ai: ['shang'] },
          effects: [{ do: 'absorb', faction: 'shang', into: 'qing' }],
          lines: [['尚之信', '耿精忠都降了……廣東，歸順朝廷。']],
        },
        {
          id: 'wu_emperor', title: '衡州稱帝', scene: 'palace',
          cond: { from: [1678, 3], alive: ['wu'], general_faction: { 吳三桂: 'wu' } },
          effects: [{ do: 'rename', faction: 'wu', name: '周' }, { do: 'loyalty', faction: 'wu', amount: 5 }],
          lines: [['', '吳三桂在衡州即皇帝位，國號「周」。登基那天大雨傾盆，倉促搭起的殿瓦來不及塗上黃漆，只好刷了黃粉。'], ['吳三桂', '……']],
        },
        {
          id: 'wu_dies', title: '吳三桂病逝', scene: 'night',
          cond: { from: [1678, 8], alive: ['wu'], general_faction: { 吳三桂: 'wu' } },
          effects: [{ do: 'die', general: '吳三桂' }],
          lines: [['', '稱帝五個月後，六十七歲的吳三桂在衡州病逝。'], ['吳世璠', '（從雲南趕來即位）……我只是個孩子。'], ['', '吳軍群龍無首，節節敗退。']],
        },
        {
          id: 'shilang', title: '施琅攻台', scene: 'river',
          cond: { from: [1683, 6], alive: ['zheng', 'qing'], ai: ['zheng'], general_faction: { 施琅: 'qing' }, cities_at_least: { qing: 34 } },
          effects: [{ do: 'absorb', faction: 'zheng', into: 'qing' }],
          lines: [['施琅', '澎湖一戰，鄭軍主力盡沒。'], ['', '鄭克塽率眾歸降。台灣納入清朝版圖。']],
        },
      ],
    },
  ];

  function build(d) {
    const owner = {};
    const cities = W.cities.map((c0) => {
      const c = JSON.parse(JSON.stringify(c0));
      const o = d.cities[c.id] || null;
      c.owner = o ? o[0] : null;
      c.troops = o ? o[1] : 6000;
      c.train = c.owner ? 55 : 40;
      c.gold = c.owner ? Math.max(800, Math.round(c.troops / 250 * 12)) : 400;
      c.food = Math.max(6000, Math.round(c.troops * 0.5));
      if (o && o[2]) Object.assign(c, o[2]); // 額外欄位（兵種組成、城防、金糧）最後套用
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
    for (const [fid, byCity] of Object.entries(d.people)) {
      for (const [city, names] of Object.entries(byCity)) {
        for (const n of split(names)) {
          if (owner[city] !== fid) throw new Error(`劇本 ${d.title}：${n} 所在的 ${city} 不屬於 ${fid}`);
          add(n, fid, city, 'active');
        }
      }
    }
    for (const [city, names] of Object.entries(d.free || {})) for (const n of split(names)) add(n, null, city, 'free');
    // 尚未起兵的勢力：人物先以「預備」身分待在起兵地，起兵時才加入
    for (const [fid, r] of Object.entries(d.rise || {})) {
      const first = Object.keys(r.cities)[0];
      for (const n of split(r.people)) {
        add(n, null, first, 'reserve');
        Object.assign(generals[generals.length - 1], { reserveOf: fid, hidden: false });
      }
    }
    const factions = d.factions.map(([id, name, ruler, ...heirs]) => {
      const r = generals.find((g) => g.name === ruler);
      const rise = (d.rise || {})[id];
      const okRuler = r && (rise ? r.reserveOf === id : r.faction === id);
      if (!okRuler) throw new Error(`劇本 ${d.title}：${name} 的首領 ${ruler} 不在勢力中`);
      r.ruler = true;
      r.loyalty = 100;
      const f = { id, name, ruler, color: COL[id], strategist: (d.strategists || {})[id] || null,
        heirs: heirs.filter((h) => generals.some((g) => g.name === h && (g.faction === id || g.reserveOf === id))) };
      if (rise) Object.assign(f, { dormant: true, rise: { cities: rise.cities, from: rise.from || null, when: rise.when || null, mix: rise.mix ? Object.assign({ inf: Math.max(0, 1 - Object.values(rise.mix).reduce((a, b) => a + b, 0)) }, rise.mix) : null } });
      return f;
    });
    for (const f of factions) if (!f.dormant && !cities.some((c) => c.owner === f.id)) throw new Error(`劇本 ${d.title}：${f.name} 沒有城`);
    for (const c of cities) if (c.locked && c.owner) throw new Error(`劇本 ${d.title}：鎖定的 ${c.id} 不能有勢力`);
    return { id: d.id, tag: d.tag, title: d.title, year: d.year, month: d.month, desc: d.desc, aptitude: W.aptitude,
      factions, cities, roads: W.roads, generals, relations: d.relations || [], events: (d.events || []).map((e) => Object.assign({ historical: true }, e)) };
  }

  TK.SCENARIOS = DEFS.slice().sort((a, b) => a.year - b.year).map(build);
  TK.SCENARIO = TK.SCENARIOS[0];
  TK.scenarioById = (id) => TK.SCENARIOS.find((s) => s.id === id) || TK.SCENARIOS[0];
})(globalThis.TK = globalThis.TK || {});
