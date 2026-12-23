/* 歷史事件：依條件觸發，執行效果並以對話演出。事件文字為本作原創。
 * 自由模式只會發生非歷史事件（蝗災、豐年）。 */
(function (TK) {
  'use strict';
  const E = () => TK.Engine;
  const D = () => TK.Diplomacy;

  const EVENTS = [
    {
      id: 'coalition', title: '反董卓聯盟', historical: true,
      cond: { from: [190, 1], until: [190, 3], alive: ['dong'] },
      effects: [{ do: 'coalition_against', faction: 'dong' }],
      lines: [['曹操', '董卓廢立天子、焚掠百姓，天下共憤。各路諸侯，願同舉義兵！'], ['袁紹', '我袁家四世三公，願為盟主，號令諸軍討賊。'], ['', '十八路諸侯會盟於酸棗。董卓派大將華雄出關迎戰，聯軍接連折損數員大將。'], ['關羽', '小將願往，斬華雄之頭，獻於帳下！'], ['袁術', '一個弓手也敢在這裡亂說？給我打出去！'], ['曹操', '公路息怒。此人既出大言，必有勇略。……來，先飲一杯熱酒再上馬。'], ['關羽', '酒且斟下，某去便來。'], ['', '帳外鼓聲大振，喊聲大舉，如天摧地塌。不一會兒，鸞鈴響處，關羽提著華雄的首級擲於地上——那杯酒還是溫的。']],
    },
    {
      id: 'sanying', title: '三英戰呂布', art: 'coalition', historical: true,
      cond: { from: [190, 2], until: [190, 8], alive: ['dong', 'liu'], after: ['coalition'], general_faction: { 呂布: 'dong', 劉備: 'liu', 關羽: 'liu', 張飛: 'liu' }, owns: { dong: ['虎牢關'] } },
      effects: [{ do: 'loyalty', faction: 'liu', amount: 5 }, { do: 'troops_scale', city: '虎牢關', mult: 0.8 }, { do: 'gold', faction: 'liu', amount: 300 }],
      lines: [['', '虎牢關前，呂布頭戴紫金冠，身披百花袍，騎赤兔馬，手持方天畫戟，連敗聯軍數將，無人敢擋。'], ['', '人中呂布，馬中赤兔——各路諸侯看得面面相覷。'],
        ['張飛', '三姓家奴休走！燕人張飛在此！'], ['', '張飛挺丈八蛇矛迎上，兩人連鬥五十餘合，不分勝負。'],
        ['關羽', '三弟，我來助你！'], ['', '關羽舞青龍偃月刀夾攻，三匹馬丁字兒廝殺，又戰了三十合，仍然拿不下呂布。'],
        ['劉備', '二位賢弟，為兄來也！'], ['', '劉備掣雙股劍加入，三人圍住呂布，轉燈兒般廝殺。八路諸侯都看得呆了。'],
        ['呂布', '（虛刺劉備一戟，撥馬便走）……今日就到此為止！'], ['', '呂布退入關內。劉關張三兄弟從此名震天下。']],
    },
    {
      id: 'oath', title: '桃園之誓', historical: true,
      cond: { from: [190, 1], until: [190, 3], alive: ['liu'], general_faction: { 關羽: 'liu', 張飛: 'liu' } },
      effects: [{ do: 'loyalty_of', generals: ['關羽', '張飛'], value: 100 }, { do: 'loyalty', faction: 'liu', amount: 5 }],
      lines: [['', '涿郡的桃園裡，桃花盛開。三人備下烏牛白馬，焚香再拜。'], ['劉備', '念劉備、關羽、張飛，雖然異姓，既結為兄弟，則同心協力，救困扶危；上報國家，下安黎庶。'], ['關羽', '不求同年同月同日生——'], ['張飛', '只願同年同月同日死！皇天后土，實鑒此心，背義忘恩，天人共戮！'], ['劉備', '從今以後，我為兄，雲長次之，翼德為弟。']],
    },
    {
      id: 'capital_move', title: '遷都長安', historical: true,
      cond: { from: [190, 3], until: [191, 12], alive: ['dong'], owns: { dong: ['洛陽', '長安'] } },
      effects: [{ do: 'city_scale', city: '洛陽', field: 'commerce', mult: 0.5 }, { do: 'city_scale', city: '洛陽', field: 'pop', mult: 0.6 }, { do: 'city_add', city: '長安', field: 'gold', amount: 1500 }, { do: 'emperor_move', city: '長安' }],
      lines: [['李儒', '關東諸侯勢大，洛陽難守。不如遷都長安，依山河之險。'], ['董卓', '好！把洛陽的財寶全運走，百姓也一併遷去！']],
    },
    {
      id: 'seal', title: '傳國玉璽', historical: true,
      cond: { from: [190, 6], alive: ['sun'], near: ['sun', '洛陽'], city_owner_not: { 洛陽: 'dong' }, chance: 0.3 },
      effects: [{ do: 'gold', faction: 'sun', amount: 500 }, { do: 'loyalty', faction: 'sun', amount: 5 }],
      lines: [['程普', '主公，在宮中井裡撈出一方玉印，上面刻著篆字……'], ['孫堅', '這是傳國玉璽！此事萬萬不可外傳。']],
    },
    {
      id: 'dong_falls', title: '董卓之死', historical: true,
      cond: { from: [192, 4], alive: ['dong'], general_faction: { 董卓: 'dong', 呂布: 'dong' } },
      effects: [{ do: 'ruler_dies', faction: 'dong' }, { do: 'leave', general: '呂布' }, { do: 'leave', general: '張遼' }],
      lines: [['', '董卓專橫殘暴，朝野敢怒不敢言。司徒王允暗中與呂布結交。'], ['', '呂布曾因小事觸怒董卓，董卓拔出手戟擲向他，呂布閃過才保住性命；又與董卓的侍婢私通，日夜擔心事情敗露。'], ['呂布', '我與董卓是父子之情啊……'], ['', '王允：「君自姓呂，本非骨肉。如今憂死不暇，還談什麼父子？擲戟之時，他可有父子之情？」'], ['', '四月，天子病癒，在未央殿大會群臣。董卓入宮時，被埋伏的兵士以戟刺之。'], ['董卓', '呂布何在？！'], ['呂布', '有詔討賊臣！'], ['', '呂布一矛刺死董卓。長安士民歡騰，賣掉珠玉衣裝買酒肉慶祝，塞滿了街道。']],
    },
    {
      id: 'qingzhou', title: '收編青州兵', historical: true,
      cond: { from: [192, 1], until: [193, 12], alive: ['cao'], owns: { cao: ['濮陽'] } },
      effects: [{ do: 'troops', city: '濮陽', unit: 'spear', amount: 12000 }],
      lines: [['荀彧', '黃巾餘黨數十萬已歸降，可挑選精壯編為一軍。'], ['曹操', '就稱他們為「青州兵」吧，好好操練。']],
    },
    {
      id: 'xuzhou', title: '陶謙讓徐州', historical: true,
      cond: { from: [194, 1], until: [196, 12], alive: ['liu'], neutral_city: '下邳', near: ['liu', '下邳'] },
      effects: [{ do: 'give_city', city: '下邳', faction: 'liu', units: { spear: 5000, xbow: 3000 } }, { do: 'join', general: '糜竺', faction: 'liu' }],
      lines: [['糜竺', '陶使君臨終前再三囑咐，徐州非劉玄德不能保全。'], ['劉備', '既然百姓相託，劉備只能勉力承擔。']],
    },
    {
      id: 'sun_ce', title: '孫策渡江', historical: true, also: ['194'],
      // 周瑜在野或仍在袁術帳下都會來投（史實：周瑜辭別袁術，帶兵渡江投孫策）。#21
      cond: { from: [195, 1], alive: ['sun'], general_faction: { 孫策: 'sun' }, general_among: { 周瑜: [null, 'yuanshu'] } },
      effects: [{ do: 'join', general: '周瑜', faction: 'sun', force: true }, { do: 'gold', faction: 'sun', amount: 500 }, { do: 'troops_capital', faction: 'sun', unit: 'spear', amount: 3000 }],
      lines: [['', '周瑜辭別袁術，帶著兵馬與船隻、糧草渡過長江，在歷陽與孫策會合。'], ['周瑜', '伯符，江東之地正待英雄。我願率部相助！'], ['孫策', '有公瑾在，何愁大事不成！']],
    },
    {
      id: 'lusu_joins', title: '指囷相贈', art: 'sun_ce', historical: true, also: ['194'],
      cond: { from: [196, 6], alive: ['sun'], general_faction: { 周瑜: 'sun' }, general_among: { 魯肅: [null, 'yuanshu'] } },
      effects: [{ do: 'join', general: '魯肅', faction: 'sun', force: true }, { do: 'gold', faction: 'sun', amount: 400 }],
      lines: [['', '當年周瑜缺糧時去向魯肅借，魯肅指著家中兩座糧倉，把其中一座整整三千斛都送給了他。'],
        ['周瑜', '子敬，袁公路不足成事。江東的孫家禮賢下士，跟我走吧！'], ['魯肅', '……好。我早就看出袁術必敗。'], ['', '魯肅帶著家人投奔江東，孫家又得一位奇才。']],
    },
    {
      // 天子東歸：李傕、郭汜內鬨，天子逃出長安回到殘破的洛陽；洛陽無主就流離在外，等諸侯迎奉
      id: 'emperor_east', title: '天子東歸', art: 'emperor', historical: true, also: ['194'],
      cond: { from: [195, 7], emperor_in: '長安', city_owner_not: { 長安: null } },
      effects: [{ do: 'emperor_move', city: '洛陽' }],
      lines: [['', '長安城中，李傕、郭汜為了爭權互相攻殺，連天子都被劫來劫去。'], ['', '天子趁亂東逃，一路缺糧少衣，百官只能採野菜充飢。'], ['', '回到洛陽時，宮室早已燒成廢墟，公卿只能在斷牆殘壁間棲身。'], ['', '──天子在等待，看哪一路諸侯肯來迎奉。']],
    },
    {
      id: 'emperor', title: '奉迎天子', historical: true, also: ['194'],
      cond: { from: [196, 1], alive: ['cao'], emperor_near: 'cao' },
      effects: [{ do: 'emperor_welcome', faction: 'cao' }, { do: 'gold', faction: 'cao', amount: 1000 }, { do: 'loyalty', faction: 'cao', amount: 8 }],
      lines: [['荀彧', '天子流離在外，主公若能迎奉至許昌，便可號令天下。'], ['曹操', '正合我意。即刻派兵迎駕！']],
    },
    {
      id: 'heroes', title: '煮酒論英雄', historical: true, also: ['194', '197'],
      cond: { from: [196, 6], until: [199, 12], alive: ['cao', 'liu'], general_faction: { 曹操: 'cao', 劉備: 'liu' }, not_state: ['cao', 'liu', 'war'], adjacent_factions: ['cao', 'liu'], chance: 0.2 },
      effects: [{ do: 'relation', a: 'cao', b: 'liu', state: 'truce', months: 6 }, { do: 'gold', faction: 'liu', amount: 300 }],
      lines: [['曹操', '（指著青梅煮的酒）玄德，你遊歷四方，當世英雄是誰？'], ['劉備', '淮南袁術，兵糧足備，可為英雄？'], ['曹操', '冢中枯骨，我早晚擒之。'], ['劉備', '河北袁紹，四世三公？'], ['曹操', '色厲膽薄，好謀無斷，幹大事而惜身，見小利而忘命，不是英雄。'], ['曹操', '今天下英雄，唯使君與操耳。'], ['', '劉備大吃一驚，手中的筷子掉在地上。這時正好天上打雷。'], ['劉備', '（拾起筷子）聖人說「迅雷風烈必變」，一聲雷竟嚇成這樣……']],
    },
    {
      id: 'guandu', title: '官渡對峙', historical: true,
      cond: { from: [199, 6], alive: ['cao', 'yuans'], adjacent_factions: ['cao', 'yuans'] },
      effects: [{ do: 'relation', a: 'cao', b: 'yuans', state: 'war' }, { do: 'gold', faction: 'yuans', amount: 800 }],
      lines: [['袁紹', '曹阿瞞不過一介宦官之後，我率大軍南下，定叫他灰飛煙滅！'], ['沮授', '主公，曹軍糧少而精，宜持久消耗，不可急戰。']],
    },
    {
      id: 'return', title: '千里尋兄', historical: true,
      cond: { from: [190, 6], alive: ['liu'], general_elsewhere: { 關羽: 'liu' } },
      effects: [{ do: 'join', general: '關羽', faction: 'liu', force: true }],
      lines: [['張遼', '雲長，曹公待你如此之厚，你為何還念著要走？'], ['關羽', '我深知曹公待我厚。然而我受劉將軍厚恩，誓以共死，不可背之。我終究不會留下，但要立功報答曹公之後才去。'], ['', '關羽封存所有賞賜，掛印留書，護著兩位嫂嫂，一路過五關、斬六將，千里尋兄。'], ['曹操', '各為其主，勿追也。'], ['關羽', '大哥！關某總算找到你了。']],
    },
    {
      id: 'three_visits', title: '三顧茅廬', historical: true,
      cond: { from: [195, 1], alive: ['liu'], general_free: ['諸葛亮'], near: ['liu', '襄陽'] },
      chooser: 'liu', aiChoice: 0,
      lines: [['徐庶', '諸葛孔明，臥龍也。將軍可願見他？此人只可親自去見，不可召他前來。'], ['', '劉備冒著風雪，兩次來到隆中草廬，都沒見到人。'],
        ['', '第三次去時，童子說：「先生在堂上午睡，還沒醒。」'], ['張飛', '這村夫好大的架子！我去屋後放一把火，看他起不起來！']],
      choices: [
        { label: '站在階下靜候（史實）', desc: '諸葛亮出山，獻隆中對',
          effects: [{ do: 'join', general: '諸葛亮', faction: 'liu' }, { do: 'loyalty_of', generals: ['諸葛亮'], value: 100 }],
          lines: [['', '劉備拱手站在階下，等了一個多時辰。'], ['諸葛亮', '（醒來）……將軍久等了。'], ['劉備', '漢室傾頹，奸臣竊命。我不自量力，想伸張大義於天下，然而智術短淺，至今一事無成。請先生指教。'], ['諸葛亮', '曹操擁百萬之眾，挾天子以令諸侯，不可與爭鋒；孫權據有江東已歷三世，可以為援而不可圖。'], ['諸葛亮', '荊州用武之國，益州天府之土。將軍若跨有荊、益，保其巖阻，西和諸戎，南撫夷越，外結孫權，內修政理——則霸業可成，漢室可興。'], ['劉備', '善！……孤之有孔明，猶魚之有水也。']] },
        { label: '讓張飛去叫醒他', desc: '諸葛亮婉拒出山（之後仍可自行登用，但很難）',
          effects: [],
          lines: [['張飛', '（衝進堂內大喊）先生！我家哥哥都等半天了！'], ['諸葛亮', '（慢慢坐起）……山野之人，不堪大任。將軍請回吧。'], ['', '臥龍閉門謝客，再也不見劉備。']] },
      ],
    },
    {
      id: 'zilong', title: '子龍來投', historical: true,
      cond: { from: [191, 6], alive: ['liu'], general_free: ['趙雲'], chance: 0.25 },
      effects: [{ do: 'join', general: '趙雲', faction: 'liu' }],
      lines: [['趙雲', '常山趙子龍，久仰劉使君仁德，特來投效！'], ['劉備', '得子龍相助，如虎添翼！']],
    },
    {
      id: 'taishi', title: '太史慈歸吳', historical: true, also: ['194'],
      cond: { from: [194, 1], alive: ['sun'], general_free: ['太史慈'], general_faction: { 孫策: 'sun' }, chance: 0.3 },
      effects: [{ do: 'join', general: '太史慈', faction: 'sun' }],
      lines: [['孫策', '你我一場惡戰不分勝負，正是英雄相惜。可願助我？'], ['太史慈', '大丈夫生於亂世，當立不世之功。願隨將軍！']],
    },
    {
      id: 'liubiao_dies', title: '劉表病逝', historical: true, also: ['201'],
      cond: { from: [207, 1], alive: ['liubiao'], general_faction: { 劉表: 'liubiao' }, chance: 0.15 },
      effects: [{ do: 'ruler_dies', faction: 'liubiao' }],
      lines: [['蒯越', '主公病重不起……荊州今後該何去何從？']],
    },
    {
      id: 'alliance', title: '孫劉同盟', historical: true, also: ['201'],
      cond: { from: [205, 1], alive: ['cao', 'sun', 'liu'], cities_at_least: { cao: 9 } },
      effects: [{ do: 'relation', a: 'sun', b: 'liu', state: 'alliance' }],
      lines: [['魯肅', '北方強敵壓境，孫劉兩家唯有聯手，方能自保。'], ['諸葛亮', '正是。兩家同心，必能以少勝多。']],
    },
    {
      // 白門樓：玩家俘虜了呂布時演出並讓玩家抉擇（由 captive() 觸發，不在每月檢查中）
      id: 'baimen', title: '白門樓', art: 'xuzhou', historical: true, captive: '呂布', chooser: 'player',
      lines: [['', '城破了。呂布登上白門樓，見四面圍得水洩不通，只好讓左右把自己綁了下樓投降。'],
        ['呂布', '綁得太緊了，鬆一點吧！'], ['', '「縛虎不得不急。」'],
        ['呂布', '明公所憂慮的不過是我呂布。如今我已經降服了——讓我帶騎兵、明公帶步兵，天下不足平定！'],
        ['', '陳宮也被押了上來，昂首不跪。'],
        ['陳宮', '只恨此人不聽我的話，否則今日未必被擒。……我請就刑，以明軍法。老母妻兒，就託付給明公了。'],
        ['', '有人在旁低聲說：「明公不見丁建陽、董太師之事乎？」——呂布先後殺了兩位義父。']],
      choices: [
        { label: '斬呂布（史實）', desc: '呂布、陳宮就刑；張遼歸順',
          effects: [{ do: 'captive_ruler', general: '呂布', execute: true }, { do: 'captive_die', general: '陳宮' }, { do: 'captive_join', general: '張遼' }, { do: 'captive_join', general: '高順' }],
          lines: [['呂布', '大耳兒！最是無信之人！'], ['', '呂布被縊殺於白門樓下。陳宮自己走向刑場，頭也不回，眾人無不落淚。'],
            ['張遼', '（被押上來）……要殺便殺！'], ['', '有人求情：「文遠忠義，可惜了。」張遼的綁繩被親手解開，從此成為一代名將。']] },
        { label: '收呂布為將（改寫歷史）', desc: '呂布忠誠很低，隨時可能反叛；陳宮仍不肯降',
          effects: [{ do: 'captive_ruler', general: '呂布', execute: false, loyalty: 40 }, { do: 'captive_free', general: '陳宮' }, { do: 'captive_join', general: '張遼' }, { do: 'captive_join', general: '高順' }],
          lines: [['', '主公親手解開了呂布的綁繩。'], ['呂布', '……明公大度！布願效犬馬之勞！'],
            ['陳宮', '（冷笑）養虎為患，明公好自為之。'], ['', '陳宮拂袖而去。張遼、高順也隨呂布一同歸順。'], ['', '只是，這頭猛虎能留多久呢？']] },
      ],
    },
    {
      id: 'locusts', title: '蝗災', historical: false, repeat: true, cooldown: 24,
      cond: { month: 6, chance: 0.1 },
      effects: [{ do: 'harvest_mult', mult: 0.5 }],
      lines: [['', '各地蝗蟲蔽天，今年秋收恐怕只有往年的一半。']],
    },
    {
      id: 'bumper', title: '豐年', historical: false, repeat: true, cooldown: 24,
      cond: { month: 6, chance: 0.1 },
      effects: [{ do: 'harvest_mult', mult: 1.4 }],
      lines: [['', '風調雨順，今年各地可望豐收。']],
    },
  ];

  const ym = (y, m) => y * 12 + m - 1;
  const alive = (s, f) => s.factions[f] && s.factions[f].alive;
  function near(s, fid, city) {
    if (s.cities[city].owner === fid) return true;
    return E().neighbors(s, city).some((n) => s.cities[n].owner === fid);
  }
  function adjacent(s, a, b) {
    return E().citiesOf(s, a).some((c) => E().neighbors(s, c.id).some((n) => s.cities[n].owner === b));
  }

  function check(s, cond) {
    const now = ym(s.year, s.month);
    if (cond.from && now < ym(...cond.from)) return false;
    if (cond.until && now > ym(...cond.until)) return false;
    if (cond.month && s.month !== cond.month) return false;
    if ((cond.alive || []).some((f) => !alive(s, f))) return false;
    for (const [f, cs] of Object.entries(cond.owns || {})) if (cs.some((c) => !s.cities[c] || s.cities[c].owner !== f)) return false;
    if (cond.near && !near(s, cond.near[0], cond.near[1])) return false;
    if (cond.neutral_city && s.cities[cond.neutral_city].owner) return false;
    for (const [c, f] of Object.entries(cond.city_owner_not || {})) if (s.cities[c].owner === f) return false;
    for (const [n, f] of Object.entries(cond.general_faction || {})) {
      const g = s.generals[n];
      if (!g || g.status !== 'active' || g.faction !== f) return false;
    }
    for (const n of cond.general_free || []) {
      const g = s.generals[n];
      if (!g || g.status !== 'free') return false;
    }
    // 武將在野（null）或在這幾個勢力麾下（非君主）：例如周瑜在野或仍在袁術帳下
    for (const [n, fs] of Object.entries(cond.general_among || {})) {
      const g = s.generals[n];
      if (!g || g.ruler) return false;
      const ok = (g.status === 'free' && fs.includes(null)) || (g.status === 'active' && fs.includes(g.faction));
      if (!ok) return false;
    }
    for (const [n, f] of Object.entries(cond.general_elsewhere || {})) {
      const g = s.generals[n];
      if (!g || g.status === 'dead' || g.status === 'free' || g.ruler) return false;
      if (g.status === 'active' && g.faction === f) return false;
    }
    for (const [f, n] of Object.entries(cond.cities_at_least || {})) if (E().citiesOf(s, f).length < n) return false;
    if (cond.adjacent_factions && !adjacent(s, cond.adjacent_factions[0], cond.adjacent_factions[1])) return false;
    for (const [c, n] of Object.entries(cond.troops_below || {})) if (s.cities[c].troops >= n) return false;
    // 某些事件發生之後才會觸發；某些武將已經死亡
    for (const id of cond.after || []) if (!(s.events_done || {})[id] && (s.events_done || {})[id] !== 0) return false;
    for (const n of cond.general_dead || []) if (!s.generals[n] || s.generals[n].status !== 'dead') return false;
    // 某事件發生後至少隔 n 個月（三顧茅廬的三次拜訪）
    for (const [id, n] of Object.entries(cond.after_gap || {})) { const d = (s.events_done || {})[id]; if (d === undefined || now - d < n) return false; }
    // 天子：在某城、由某勢力擁立、流離在某勢力附近
    const Em = TK.Emperor;
    if (cond.emperor_in && !(Em && Em.present(s) && s.emperor.city === cond.emperor_in)) return false;
    if (cond.emperor_holder && !(Em && Em.isHolder(s, cond.emperor_holder))) return false;
    if (cond.emperor_near && !(Em && Em.welcomeCandidates(s).includes(cond.emperor_near))) return false;
    // 玩家不是某勢力（避免事件直接吞掉玩家）；兩家不是某種關係；某勢力城數不超過
    if ((cond.player_not || []).includes(s.player)) return false;
    if (cond.not_state && D().stateOf(s, cond.not_state[0], cond.not_state[1]) === cond.not_state[2]) return false;
    for (const [f, n] of Object.entries(cond.cities_at_most || {})) if (E().citiesOf(s, f).length > n) return false;
    // 某個抉擇事件選了第幾個選項（choose 會記在 s.event_choice）
    for (const [id, i] of Object.entries(cond.chose || {})) if ((s.event_choice || {})[id] !== i) return false;
    if (cond.chance && E().rand(s) >= cond.chance) return false;
    return true;
  }

  function capital(s, fid) {
    const r = s.generals[s.factions[fid].ruler];
    if (r && r.status === 'active' && s.cities[r.city] && s.cities[r.city].owner === fid) return r.city;
    const cs = E().citiesOf(s, fid);
    return cs.length ? cs[0].id : null;
  }

  function join(s, name, fid, force) {
    const g = s.generals[name];
    if (!g || g.status === 'dead' || g.ruler || !alive(s, fid)) return;
    if (!force && g.status !== 'free') return;
    let dest = null;
    if (s.cities[g.city] && s.cities[g.city].owner === fid) dest = g.city;
    else if (s.cities[g.city]) dest = E().neighbors(s, g.city).find((n) => s.cities[n].owner === fid) || null;
    dest = dest || capital(s, fid);
    if (!dest) return;
    Object.assign(g, { faction: fid, status: 'active', hidden: false, loyalty: 90, formerFaction: null, city: dest });
  }

  function apply(s, e) {
    if (e.city && !s.cities[e.city]) return; // 加城以前的舊存檔沒有這座城（#47）
    switch (e.do) {
      case 'captive_ruler': { // 被俘的君主：斬首，或收為部將（原勢力由繼承人接任）
        const t = s.generals[e.general];
        if (!t || t.status !== 'prisoner') break;
        if (e.execute) { E().settleRuler(s, t, true); break; }
        const city = t.city, fid = t.formerFaction, f = s.factions[fid], to = s.cities[city] && s.cities[city].owner;
        if (!to) break;
        if (f && f.alive && f.ruler === t.name) E().rulerDies(s, fid, `${t.name}投降了。`);
        Object.assign(t, { faction: to, status: 'active', hidden: false, loyalty: e.loyalty || 50, formerFaction: null, ruler: false, city });
        break;
      }
      case 'captive_die': { const g = s.generals[e.general]; if (g && g.status === 'prisoner') Object.assign(g, { status: 'dead', city: null }); break; }
      case 'captive_free': { const g = s.generals[e.general]; if (g && g.status === 'prisoner') Object.assign(g, { status: 'free', faction: null, hidden: false }); break; }
      case 'captive_join': { // 一同被俘的部將歸順俘虜他的勢力
        const g = s.generals[e.general];
        if (!g || g.status !== 'prisoner' || !s.cities[g.city] || !s.cities[g.city].owner) break;
        Object.assign(g, { faction: s.cities[g.city].owner, status: 'active', hidden: false, loyalty: 80, formerFaction: null });
        break;
      }
      case 'emperor_name': // 天子換人（靈帝駕崩、少帝被廢）
        if (TK.Emperor && TK.Emperor.present(s)) s.emperor.name = e.name;
        break;
      case 'emperor_move': // 天子移駕（禪讓後無效）
        if (TK.Emperor && TK.Emperor.present(s) && s.cities[e.city]) s.emperor.city = e.city;
        break;
      case 'emperor_welcome': { // 迎奉到該勢力的都城（事件版不花金）
        if (!TK.Emperor || !TK.Emperor.present(s) || !alive(s, e.faction)) break;
        const cap = TK.Hegemony ? TK.Hegemony.capitalOf(s, e.faction) : null;
        const to = cap ? cap.id : capital(s, e.faction);
        if (to) s.emperor.city = to;
        break;
      }
      case 'rank': // 爵位（霸業）：只升不降
        if (s.factions[e.faction]) s.factions[e.faction].rank = Math.max(s.factions[e.faction].rank || 0, e.rank);
        break;
      case 'coalition_against':
        for (const f of Object.values(s.factions)) if (f.alive && f.id !== e.faction) D().setState(s, f.id, e.faction, 'war');
        break;
      case 'loyalty':
        for (const g of Object.values(s.generals)) if (g.faction === e.faction && g.status === 'active' && !g.ruler) g.loyalty = Math.max(0, Math.min(100, g.loyalty + e.amount));
        break;
      case 'loyalty_of':
        for (const n of e.generals) if (s.generals[n] && s.generals[n].status === 'active') s.generals[n].loyalty = e.value;
        break;
      case 'gold': {
        const cap = capital(s, e.faction);
        if (cap) s.cities[cap].gold += e.amount;
        break;
      }
      case 'city_scale': s.cities[e.city][e.field] = Math.round(s.cities[e.city][e.field] * e.mult); break;
      case 'city_add': s.cities[e.city][e.field] += e.amount; break;
      case 'troops': {
        const c = s.cities[e.city];
        const m = E().mixOf(c);
        m[e.unit] += e.amount;
        c.troops += e.amount;
        break;
      }
      case 'give_city': {
        const c = s.cities[e.city];
        if (!c.owner && alive(s, e.faction)) {
          c.owner = e.faction;
          c.mix = Object.assign({ spear: 0, cav: 0, xbow: 0 }, e.units);
          c.troops = c.mix.spear + c.mix.cav + c.mix.xbow;
        }
        break;
      }
      case 'join': join(s, e.general, e.faction, e.force); break;
      case 'leave': {
        const g = s.generals[e.general];
        if (g && g.status === 'active' && !g.ruler) Object.assign(g, { faction: null, status: 'free', hidden: false });
        break;
      }
      case 'ruler_dies': E().rulerDies(s, e.faction); break;
      case 'relation': if (alive(s, e.a) && alive(s, e.b)) D().setState(s, e.a, e.b, e.state, e.months); break;
      case 'harvest_mult': s.harvest_mult = e.mult; break;
      case 'relocate': {
        const g = s.generals[e.general];
        if (!g || g.status !== 'active') break;
        const dest = s.cities[e.city] && s.cities[e.city].owner === g.faction ? e.city : (E().citiesOf(s, g.faction)[0] || {}).id;
        if (dest) g.city = dest;
        break;
      }
      case 'troops_scale': {
        const c = s.cities[e.city];
        c.troops = Math.round(c.troops * e.mult);
        E().mixOf(c);
        break;
      }
      case 'die': {
        const g = s.generals[e.general];
        if (!g || g.status === 'dead') break;
        if (g.ruler && g.status === 'active') E().rulerDies(s, g.faction);
        else {
          if (TK.Treasures) TK.Treasures.bequeath(s, g, null, g.city);
          Object.assign(g, { status: 'dead', city: null, ruler: false });
        }
        break;
      }
      case 'treasure': { // 寶物轉手（例：李肅送赤兔馬給呂布）
        const g = s.generals[e.general];
        if (TK.Treasures && g && g.status !== 'dead') TK.Treasures.give(s, e.item, g);
        break;
      }
      case 'turn': { // 城池連同城中守將一起改投（政變後各地歸附）
        const c = s.cities[e.city], old = c.owner;
        if (!alive(s, e.faction) || !old || old === e.faction) break;
        for (const g of Object.values(s.generals)) {
          if (g.city === c.id && g.faction === old && g.status === 'active' && !g.ruler) Object.assign(g, { faction: e.faction, loyalty: Math.min(g.loyalty, 75) });
        }
        // 君主在城中就退往本國其他城
        const back = E().citiesOf(s, old).find((x) => x.id !== c.id);
        for (const g of Object.values(s.generals)) if (g.city === c.id && g.faction === old && g.status === 'active' && back) g.city = back.id;
        c.owner = e.faction;
        if (!back) E().destroyFaction(s, old);
        break;
      }
      case 'troops_capital': { // 兵力加到勢力的都城（隨武將來投的部曲）
        const cap = alive(s, e.faction) && capital(s, e.faction);
        if (!cap) break;
        const c = s.cities[cap], m = E().mixOf(c);
        m[e.unit] += e.amount; c.troops += e.amount;
        break;
      }
      case 'rename': if (s.factions[e.faction]) s.factions[e.faction].name = e.name; break;
      case 'absorb': if (alive(s, e.faction) && alive(s, e.into)) D().absorb(s, e.into, e.faction); break;
      case 'seize': {
        // 城池易主：原守將退往本國其他城
        const c = s.cities[e.city], old = c.owner;
        if (!alive(s, e.faction) || old === e.faction) break;
        c.owner = e.faction;
        if (old) {
          const back = E().citiesOf(s, old).find((x) => x.id !== c.id);
          for (const g of Object.values(s.generals)) {
            if (g.city === c.id && g.faction === old && g.status === 'active') {
              if (back) g.city = back.id; else Object.assign(g, { status: 'free', faction: null });
            }
          }
          if (!back) E().destroyFaction(s, old);
        }
        break;
      }
      default: break;
    }
  }

  // 每月檢查一次，回傳觸發的事件
  function run(s) {
    s.events_done = s.events_done || {};
    const historical = (s.mode || 'historical') === 'historical';
    const now = ym(s.year, s.month);
    const fired = [];
    // 190 劇本的歷史事件只在 190 劇本發生；其他劇本有各自的事件
    const sid = s.scenario || '190';
    const own = TK.scenarioById ? TK.scenarioById(sid).events || [] : [];
    // 劇本自己的事件先播（例如宛城之變），通用事件在後
    for (const ev of own.concat(EVENTS)) {
      if (ev.historical && !historical) continue;
      if (ev.historical && sid !== '190' && !own.includes(ev) && !(ev.also || []).includes(sid)) continue;
      if (ev.captive) continue;
      const last = s.events_done[ev.id];
      if (last !== undefined && (!ev.repeat || now - last < (ev.cooldown || 12))) continue;
      if (!check(s, ev.cond)) continue;
      s.events_done[ev.id] = now;
      for (const e of ev.effects || []) apply(s, e);
      // 抉擇事件：由玩家決定（存入 s.choices，畫面詢問後呼叫 choose）；電腦勢力依 aiChoice 自動選
      if (ev.choices) {
        if (ev.chooser === s.player) { s.choices = s.choices || []; s.choices.push(ev.id); }
        else choose(s, ev.id, ev.aiChoice || 0, true);
      }
      E().addLog(s, `【${ev.title}】${ev.lines[0][1]}`, 'major', []);
      fired.push(ev);
    }
    coalition(s, fired);
    local(s, fired);
    return fired;
  }

  // ---------- 地方隨機事件與包圍網 ----------
  // 每月最多一件；落在玩家城市時以場景演出，其他勢力只記錄。art：沿用的插圖 id
  const LOCAL = [
    { kind: 'plague', title: '瘟疫', scene: 'field', art: 'flood', w: 2, apply: (s, c) => {
      c.pop = Math.round(c.pop * 0.9); const lost = Math.round(c.troops * 0.1); E().takeUnits(c, E().scaleMix(E().mixOf(c), lost));
      return [`${c.name}爆發瘟疫，百姓與士兵病倒了不少（人口與兵力各減一成，損失 ${lost} 兵）。`]; } },
    { kind: 'refugees', title: '流民來投', scene: 'field', art: 'return', w: 2, apply: (s, c) => {
      const n = 10000 + Math.round(E().rand(s) * 20000); c.pop += n; c.order = Math.max(0, c.order - 5);
      return [`戰亂中的流民 ${n} 人湧入${c.name}，人口增加了，但治安有些混亂（民心 −5）。`]; } },
    { kind: 'donation', title: '豪族獻金', scene: 'palace', w: 2, apply: (s, c) => {
      const n = 300 + Math.round(E().rand(s) * 500); c.gold += n;
      return [`${c.name}的地方豪族前來拜見，獻上金 ${n}，希望得到庇護。`]; } },
    { kind: 'scholar', title: '名士來訪', scene: 'palace', art: 'three_visits', w: 2, ok: (s, c) => E().generalsIn(s, c.id, (g) => g.status === 'free' && g.hidden).length > 0, apply: (s, c) => {
      const g = E().generalsIn(s, c.id, (x) => x.status === 'free' && x.hidden)[0]; g.hidden = false;
      return [`聽聞${c.name}招賢納士，名士${g.name}前來拜訪。`, `趁此機會「登用」，或許能收為己用。`]; } },
    { kind: 'bandits', title: '山賊作亂', scene: 'night', w: 2, apply: (s, c) => {
      if (c.troops >= 12000) { c.train = Math.min(100, c.train + 5); return [`${c.name}附近有山賊作亂，守軍出城剿滅，順便練了兵（訓練 +5）。`]; }
      const lost = Math.min(c.troops, 500 + Math.round(E().rand(s) * 1500)); E().takeUnits(c, E().scaleMix(E().mixOf(c), lost)); c.order = Math.max(0, c.order - 10); c.gold = Math.max(0, c.gold - 100);
      return [`${c.name}一帶山賊作亂，劫掠村莊（兵 −${lost}、民心 −10、金 −100）。多留些兵就能鎮住他們。`]; } },
    { kind: 'flood', title: '洪水', scene: 'river', art: 'flood', w: 1, apply: (s, c) => {
      c.farm = Math.round(c.farm * 0.85); c.defense = Math.round(c.defense * 0.92);
      return [`連日暴雨，${c.name}一帶河水氾濫，農田與城牆受損（農業 −15%、城防 −8%）。`]; } },
    { kind: 'caravan', title: '商隊雲集', scene: 'palace', w: 1, apply: (s, c) => {
      c.commerce = Math.min(E().MAX.commerce || 999, c.commerce + 40); c.gold += 150;
      return [`西域與江南的商隊聚集在${c.name}，市集熱鬧非凡（商業 +40、金 +150）。`]; } },
    { kind: 'horses', title: '良馬入城', scene: 'field', w: 1, apply: (s, c) => {
      E().addUnits(c, { spear: 0, cav: 1500, xbow: 0 }, c.train);
      return [`北方馬商帶來大批良馬，${c.name}編成騎兵 1500。`]; } },
  ];
  function local(s, fired) {
    const W = TK.TUNING.world, Eg = E();
    if (Eg.rand(s) >= W.randomChance) return;
    const mine = s.player ? Eg.citiesOf(s, s.player) : [];
    const pool = mine.length && Eg.rand(s) < W.playerBias ? mine : Object.values(s.cities).filter((c) => c.owner);
    if (!pool.length) return;
    const c = pool[Math.floor(Eg.rand(s) * pool.length)];
    const opts = LOCAL.filter((x) => !x.ok || x.ok(s, c));
    let r = Eg.rand(s) * opts.reduce((a, x) => a + x.w, 0), t = opts[0];
    for (const x of opts) { if ((r -= x.w) <= 0) { t = x; break; } }
    const msgs = t.apply(s, c);
    Eg.addLog(s, `【${t.title}】${msgs[0]}`, c.owner === s.player ? 'major' : 'info', [c.owner]);
    if (c.owner === s.player) fired.push({ id: `rand_${t.kind}`, art: t.art || null, title: t.title, scene: t.scene, local: true, lines: msgs.map((m) => ['', m]) });
  }
  // 包圍網：玩家太強時，其餘勢力互結同盟、一起對玩家宣戰
  // 多人連線：針對城最多的真人；其他真人不會被強迫加入
  function coalition(s, fired) {
    const W = TK.TUNING.world, Eg = E();
    const lead = Eg.playersOf(s).filter((id) => alive(s, id)).sort((a, b) => Eg.citiesOf(s, b).length - Eg.citiesOf(s, a).length)[0];
    if (!lead || !D()) return;
    const total = Object.keys(s.cities).length, mine = Eg.citiesOf(s, lead).length;
    const now = ym(s.year, s.month);
    if (mine < total * W.coalitionShare || (s.coalitionAt !== undefined && now - s.coalitionAt < W.coalitionCooldown) || Eg.rand(s) >= W.coalitionChance * (TK.Hegemony && TK.Hegemony.rankOf(s, lead) >= 3 ? TK.TUNING.hegemony.emperorCoalition : 1)) return;
    const others = Object.values(s.factions).filter((f) => f.alive && f.id !== lead && !Eg.isHuman(s, f.id));
    if (others.length < 2) return;
    s.coalitionAt = now;
    for (const a of others) {
      D().setState(s, a.id, lead, 'war');
      for (const b of others) if (a.id < b.id) D().setState(s, a.id, b.id, 'alliance');
    }
    const names = others.map((f) => f.name).join('、');
    Eg.addLog(s, `【包圍網】${names}結成同盟，共同對抗${Eg.factionName(s, lead)}！`, 'major', [lead]);
    if (lead !== s.player) return;
    fired.push({ id: 'rand_coalition', art: 'coalition', title: '包圍網', scene: 'palace', local: true,
      lines: [['', `${Eg.factionName(s, s.player)}勢力日盛，天下諸侯人人自危。`], ['', `${names}結成同盟，同時向我軍宣戰！`], ['', '同盟期間他們不會互相攻打。穩住前線，或用外交拉攏其中一家。']] });
  }

  function findEvent(s, id) {
    const own = TK.scenarioById ? TK.scenarioById(s.scenario).events || [] : [];
    return EVENTS.concat(own).find((e) => e.id === id) || null;
  }
  // 套用抉擇；回傳所選的選項（含要演出的台詞）
  // 玩家俘虜了名將君主（例如呂布）：有專屬演出就回傳事件並排入抉擇
  function captive(s, t) {
    if ((s.mode || 'historical') !== 'historical' || !t) return null;
    s.events_done = s.events_done || {};
    const ev = EVENTS.find((e) => e.captive === t.name && s.events_done[e.id] === undefined);
    if (!ev) return null;
    s.events_done[ev.id] = ym(s.year, s.month);
    s.choices = s.choices || [];
    s.choices.push(ev.id);
    E().addLog(s, `【${ev.title}】${ev.lines[0][1]}`, 'major', []);
    return ev;
  }

  function choose(s, id, idx, auto) {
    const ev = findEvent(s, id);
    if (!ev || !ev.choices || !ev.choices[idx]) return null;
    if (!auto) s.choices = (s.choices || []).filter((x) => x !== id);
    const c = ev.choices[idx];
    s.event_choice = s.event_choice || {};
    s.event_choice[id] = idx;
    for (const e of c.effects || []) apply(s, e);
    E().addLog(s, `【${ev.title}】${c.label}：${c.lines[c.lines.length - 1][1]}`, 'major', []);
    return c;
  }

  TK.Events = { EVENTS, run, check, apply, choose, captive, findEvent };
})(globalThis.TK = globalThis.TK || {});
