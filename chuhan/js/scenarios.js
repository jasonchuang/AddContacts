/* 楚漢相爭的劇本。年份以「負數」表示西元前（-206 = 西元前 206 年），畫面上顯示為「前206年」。
 * 人物、地名與事件取自《史記》《漢書》等公有領域史料；能力值、兵力與對話皆為本作自行設定。 */
(function (TK) {
  'use strict';
  const D = TK.CHUHAN;

  const COL = { qin: '#3c3c46', zhangchu: '#e07a1c', han: '#e8382c', chu: '#3a3a8a', yong: '#8a6a3a', sai: '#b0703a', zhai: '#c8a050', wei: '#9a48e0', henan: '#6a9a5a',
    hann: '#1cc0c8', zhao: '#e8c020', dai: '#c8b060', yan: '#e858b0', qi: '#3a6ee8', jiujiang: '#2fb84a', linjiang: '#2b7a78' };

  // 秦亡到鴻門宴：沙丘之變與鉅鹿之戰共用的事件
  const QIN_END = [
    {
      id: 'polu', title: '破釜沉舟', scene: 'river',
      cond: { from: [-207, 12], alive: ['chu', 'qin'], general_faction: { 項羽: 'chu', 王離: 'qin' }, owns: { qin: ['鉅鹿'] } },
      effects: [{ do: 'die', general: '王離' }, { do: 'troops_scale', city: '鉅鹿', mult: 0.35 }, { do: 'loyalty', faction: 'qin', amount: -15 },
        { do: 'loyalty', faction: 'chu', amount: 10 }],
      lines: [['項羽', '全軍渡河！渡河之後，把船都鑿沉，把鍋碗都打破，營帳全部燒掉。每人只帶三天乾糧。'],
        ['項羽', '此戰不勝，沒有一個人回得去。'], ['', '楚軍以一當十，呼聲動天。九次交戰，大破秦軍，俘虜王離。'],
        ['', '戰後項羽召見諸侯將領。諸將進入轅門，無不膝行而前，不敢抬頭仰視。']],
    },
    {
      id: 'zhanghan', title: '章邯降楚', scene: 'camp',
      cond: { from: [-207, 7], alive: ['chu', 'qin'], after: ['polu'], general_faction: { 章邯: 'qin', 項羽: 'chu' } },
      effects: [{ do: 'join', general: '章邯', faction: 'chu', force: true }, { do: 'join', general: '司馬欣', faction: 'chu', force: true },
        { do: 'join', general: '董翳', faction: 'chu', force: true }],
      lines: [['司馬欣', '趙高在朝中專權，我回咸陽求見，三天都不得見。打勝了，趙高嫉妒我們的功；打敗了，免不了一死。'],
        ['陳餘', '（書信）白起、蒙恬為秦立下大功，最後都被賜死。將軍在外三年，損兵十數萬，為什麼不和諸侯約定，共分秦地為王？'],
        ['章邯', '……罷了。我率二十萬秦軍，降楚。']],
    },
    {
      id: 'zhilu', title: '指鹿為馬', scene: 'palace',
      cond: { from: [-207, 8], alive: ['qin'], general_faction: { 胡亥: 'qin', 趙高: 'qin', 子嬰: 'qin' } },
      effects: [{ do: 'set_ruler', faction: 'qin', general: '子嬰' }, { do: 'die', general: '胡亥' }, { do: 'die', general: '趙高' }],
      lines: [['趙高', '（牽來一頭鹿）陛下，臣獻上一匹馬。'], ['胡亥', '丞相說錯了吧？這明明是鹿。'],
        ['', '左右有人沉默，有人說是馬來討好趙高，也有人說是鹿——說鹿的人後來都被趙高暗中治罪。'],
        ['', '不久，趙高逼二世自殺於望夷宮，改立子嬰。子嬰即位後五日，就在齋宮刺殺了趙高，夷其三族。']],
    },
    {
      id: 'yuefa', title: '約法三章', scene: 'palace',
      cond: { from: [-208, 1], alive: ['han'], owns: { han: ['咸陽'] } },
      effects: [{ do: 'city_add', city: '咸陽', field: 'order', amount: 25 }, { do: 'loyalty', faction: 'han', amount: 10 }],
      lines: [['樊噲', '沛公，秦宮裡的珍寶、美女多得數不清……'], ['張良', '秦為無道，沛公才能到這裡。如今剛入秦就想享樂，這就是所謂「助桀為虐」。忠言逆耳利於行，良藥苦口利於病。'],
        ['劉邦', '……封存府庫，還軍霸上。'], ['劉邦', '父老苦秦苛法久矣。我與父老約法三章：殺人者死，傷人及盜抵罪。其餘秦法，全部廢除！'],
        ['', '秦人大喜，爭著拿牛羊酒食來犒勞軍士。']],
    },
    {
      id: 'wuguan', title: '智取嶢關', scene: 'field',
      cond: { from: [-207, 8], alive: ['han', 'qin'], owns: { han: ['宛'], qin: ['咸陽'] }, general_faction: { 張良: 'han' } },
      effects: [{ do: 'troops_scale', city: '咸陽', mult: 0.6 }, { do: 'loyalty', faction: 'qin', amount: -10 }],
      lines: [['劉邦', '宛城已下，從武關直取關中！嶢關的秦軍還很強，要硬攻嗎？'],
        ['張良', '我聽說守將是屠夫的兒子，商人容易用利益打動。請派酈食其帶著重金去收買他，再在山上多插旗幟作為疑兵。'],
        ['', '秦將果然願意講和。張良卻說：「只是將領想叛，士卒未必聽從，不如趁他們鬆懈時進攻。」漢軍繞過嶢關，大破秦軍於藍田。']],
    },
    {
      id: 'ziying', title: '子嬰出降', scene: 'castle',
      cond: { from: [-207, 9], alive: ['han', 'qin'], ai: ['qin'], owns: { han: ['咸陽'] }, general_faction: { 子嬰: 'qin' } },
      effects: [{ do: 'absorb', faction: 'qin', into: 'han' }],
      lines: [['', '漢軍到了霸上。秦王子嬰脖子上繫著絲帶，乘著白馬素車，捧著皇帝的玉璽和符節，在軹道旁投降。'],
        ['樊噲', '沛公，殺了他吧！'], ['劉邦', '懷王派我西來，就是因為我能寬容。何況人家已經投降了，殺降不祥。'],
        ['', '秦朝自始皇稱帝，傳到子嬰，只有十五年。']],
    },
    {
      id: 'hongmen', title: '鴻門宴', scene: 'palace',
      cond: { from: [-207, 10], alive: ['han', 'chu'], owns: { han: ['咸陽'] }, general_faction: { 劉邦: 'han', 項羽: 'chu' } },
      effects: [],
      chooser: 'chu', aiChoice: 0,
      lines: [['', '項羽率四十萬大軍入關，駐紮鴻門；沛公只有十萬人，駐在霸上。曹無傷派人密告：「沛公想在關中稱王。」'],
        ['項羽', '明天一早犒賞士卒，給我擊破沛公的軍隊！'], ['項伯', '（連夜趕到漢營）子房，快跟我走，別跟著一起送死！'],
        ['劉邦', '（隔天親赴鴻門謝罪）臣與將軍戮力攻秦，將軍戰河北，臣戰河南，沒想到能先入關破秦，在這裡再見到將軍。如今有小人之言，使將軍與臣有隙……'],
        ['范增', '（三度舉起玉玦，示意動手）'], ['項莊', '軍中無以為樂，請以劍舞助興！'], ['項伯', '一人舞劍不好看，我也來。（以身體護住沛公）'],
        ['樊噲', '（持盾闖入帳中）秦王有虎狼之心，天下皆叛之。沛公先破秦入咸陽，毫毛不敢有所近，封閉宮室，還軍霸上，以待大王來。勞苦而功高如此，未有封侯之賞，而聽細說，欲誅有功之人！'],
        ['', '要放沛公一馬，還是照亞父的計策，就在宴上除掉他？']],
      choices: [
        { label: '放走沛公', desc: '依照史實：項羽不忍下手，沛公藉故離席逃回霸上，交出咸陽',
          effects: [{ do: 'seize', city: '咸陽', faction: 'chu' }, { do: 'relation', a: 'han', b: 'chu', state: 'truce', months: 6 }],
          lines: [['劉邦', '（藉口如廁）……樊噲，我們走。'], ['張良', '沛公已經走了。留下白璧一雙獻給大王，玉斗一雙獻給亞父。'],
            ['范增', '（拔劍擊碎玉斗）唉！豎子不足與謀！奪項王天下者，必沛公也！'], ['', '數日後，項羽引兵入咸陽，殺子嬰、燒秦宮室，大火三月不滅。']] },
        { label: '宴上誅殺沛公', desc: '聽亞父之計，就地除掉劉邦（諸侯將因此心寒）',
          effects: [{ do: 'die', general: '劉邦' }, { do: 'seize', city: '咸陽', faction: 'chu' }, { do: 'relation', a: 'han', b: 'chu', state: 'war' },
            { do: 'loyalty', faction: 'chu', amount: -12 }],
          lines: [['項羽', '……項莊！'], ['', '劍光一閃。樊噲怒吼著衝上前，卻被楚軍甲士團團圍住。'],
            ['范增', '大王做得對。天下，再沒有人能和大王相爭了。'], ['', '消息傳出，諸侯將領人人自危。沛公的部眾在霸上擁立新主，誓報此仇。']] },
      ],
    },
    {
      id: 'fenfeng', title: '分封諸侯', scene: 'palace',
      cond: { from: [-207, 11], alive: ['han', 'chu'], after: ['hongmen'], chose: { hongmen: 0 }, general_faction: { 劉邦: 'han', 項羽: 'chu' } },
      effects: [{ do: 'rename', faction: 'han', name: '漢' }, { do: 'rename', faction: 'chu', name: '西楚' }, { do: 'relation', a: 'han', b: 'chu', state: 'truce', months: 6 }],
      lines: [['范增', '巴、蜀道路險阻，秦朝遷徙的人都住在那裡。巴蜀也是關中之地，就封沛公在那裡吧。'],
        ['項羽', '尊懷王為義帝。我自立為西楚霸王，王梁、楚九郡，都彭城。封沛公為漢王，王巴、蜀、漢中。'],
        ['項羽', '富貴不歸故鄉，如衣繡夜行，誰知之者！'], ['劉邦', '（燒毀身後的棧道，表示不再東歸）……'], ['張良', '大王忍一時之辱。燒了棧道，項王就不會再提防我們了。']],
    },
    {
      id: 'xin_flee', title: '韓信歸漢', scene: 'night',
      cond: { from: [-206, 3], alive: ['han', 'chu'], general_faction: { 韓信: 'chu', 蕭何: 'han' } },
      effects: [{ do: 'leave', general: '韓信' }, { do: 'join', general: '韓信', faction: 'han', force: true }, { do: 'loyalty_of', generals: ['韓信'], value: 95 }],
      lines: [['韓信', '我在項王帳下只是個執戟郎中，屢次獻策都不被採用。'], ['', '韓信離開楚軍，投奔漢營。一天夜裡，他又不告而別。'],
        ['蕭何', '（來不及稟報，連夜騎馬追趕）'], ['劉邦', '丞相也逃了？！……你追的是誰？'],
        ['蕭何', '韓信。諸將易得耳，至如信者，國士無雙。大王若要爭天下，非信無可與計事者。']],
    },
  ];

  const DEFS = [
    {
      id: '-210', title: '沙丘之變', year: -210, month: 7, tag: '始皇駕崩・天下大亂',
      desc: '秦始皇第五次出巡，病倒在沙丘。遺詔要長子扶蘇回咸陽主持喪事，卻落在中車府令趙高手中。一年後，戍卒陳勝在大澤鄉揭竿而起，六國舊地紛紛響應——楚、漢、趙、齊、燕、魏，誰能收拾這片天下？',
      factions: [['qin', '秦', '秦始皇', '胡亥'], ['zhangchu', '張楚', '陳勝', '吳廣'], ['han', '沛公', '劉邦'], ['chu', '楚', '項梁', '項羽'],
        ['zhao', '趙', '武臣', '趙歇'], ['qi', '齊', '田儋', '田榮', '田橫'], ['yan', '燕', '韓廣', '臧荼'], ['wei', '魏', '魏咎', '魏豹']],
      cities: (() => {
        // 全國皆屬秦；關中與北軍兵多，關東各郡守備薄弱、民心浮動
        const east = { order: 32 };
        const o = { 咸陽: ['qin', 40000, { order: 70 }], 櫟陽: ['qin', 18000], 廢丘: ['qin', 14000], 隴西: ['qin', 9000], 高奴: ['qin', 32000],
          南鄭: ['qin', 8000], 成都: ['qin', 9000], 江州: ['qin', 6000], 函谷: ['qin', 12000], 洛陽: ['qin', 16000], 安邑: ['qin', 10000],
          滎陽: ['qin', 14000], 宛: ['qin', 10000], 晉陽: ['qin', 9000], 鉅鹿: ['qin', 18000] };
        for (const [c, t] of [['井陘', 5000], ['邯鄲', 9000], ['薊', 7000], ['無終', 4000], ['臨淄', 9000], ['歷下', 6000], ['即墨', 4000],
          ['定陶', 7000], ['彭城', 9000], ['沛', 5000], ['陳', 7000], ['陽翟', 7000], ['六', 5000], ['江陵', 7000], ['吳', 7000],
          ['會稽', 5000], ['垓下', 4000], ['烏江', 3000]]) o[c] = ['qin', t, east];
        return o;
      })(),
      people: {
        qin: { 鉅鹿: '秦始皇 胡亥 趙高 李斯 蒙毅', 咸陽: '馮去疾 子嬰 章邯 司馬欣 董翳', 高奴: '扶蘇 蒙恬 王離 涉間 蘇角', 洛陽: '李由' },
      },
      // 尚未起兵的勢力：when 是史實起兵的時間（由事件觸發）
      rise: {
        zhangchu: { cities: { 陳: 26000 }, from: 'qin', when: [-209, 7], people: '陳勝 吳廣 周文 葛嬰' },
        zhao: { cities: { 邯鄲: 16000 }, from: 'qin', when: [-209, 8], people: '武臣 張耳 陳餘 趙歇 李左車 夏說' },
        han: { cities: { 沛: 12000 }, from: 'qin', when: [-209, 9], people: '劉邦 蕭何 曹參 樊噲 周勃 夏侯嬰 盧綰 紀信 周苛' },
        chu: { cities: { 會稽: 14000, 吳: 10000 }, from: 'qin', when: [-209, 9], people: '項梁 項羽 項伯 項莊 項聲 桓楚 季布 鍾離昧 龍且 虞子期 曹咎 宋義' },
        qi: { cities: { 臨淄: 18000, 即墨: 7000 }, from: 'qin', when: [-209, 9], people: '田儋 田榮 田橫 田廣 田既 田解' },
        yan: { cities: { 薊: 16000, 無終: 8000 }, from: 'qin', when: [-209, 9], people: '韓廣 臧荼' },
        wei: { cities: { 定陶: 12000 }, from: 'qin', when: [-209, 12], people: '魏咎 魏豹 周市 柏直 馮敬' },
      },
      free: { 彭城: '張良 韓信 陸賈', 陽翟: '陳平 隨何', 滎陽: '酈食其', 定陶: '彭越', 六: '英布 范增 吳芮', 吳: '熊心', 薊: '蒯通', 宛: '王陵', 江陵: '共敖' },
      loyalty: { 李斯: 70, 章邯: 80, 司馬欣: 72, 董翳: 72 },
      strategists: { qin: '李斯', chu: '項梁', zhao: '李左車' },
      relations: [],
      events: [
        {
          id: 'shaqiu', title: '沙丘之變', scene: 'night',
          cond: { from: [-210, 7], alive: ['qin'], general_faction: { 秦始皇: 'qin', 扶蘇: 'qin' } },
          effects: [],
          chooser: 'qin', aiChoice: 0,
          lines: [['', '沙丘行宮，夜。始皇帝病重，命趙高寫下詔書：「以兵屬蒙恬，與喪會咸陽而葬。」詔書還沒送出，始皇帝已經駕崩。'],
            ['趙高', '（壓低聲音）丞相，如今詔書和玉璽都在胡亥公子手上。扶蘇即位，必用蒙恬為丞相，丞相還能懷著通侯之印回鄉嗎？'],
            ['李斯', '……這是亡國之言，不是人臣該說的話。'], ['趙高', '安危在丞相一念之間。'],
            ['', '要依遺詔迎立扶蘇，還是隨趙高改立胡亥？']],
          choices: [
            { label: '改立胡亥', desc: '依照史實：偽造詔書，賜死扶蘇與蒙恬',
              effects: [{ do: 'die', general: '秦始皇' }, { do: 'die', general: '扶蘇' }, { do: 'die', general: '蒙恬' }, { do: 'die', general: '蒙毅' },
                { do: 'loyalty', faction: 'qin', amount: -15 }],
              lines: [['李斯', '（仰天長嘆，垂淚）……生逢亂世，既然不能以死相諫，又能把性命寄託在哪裡呢？'],
                ['', '假詔書送到上郡：扶蘇「為人子不孝」，蒙恬「為人臣不忠」，皆賜死。'], ['扶蘇', '父親要兒子死，兒子哪敢再請求什麼？'],
                ['', '扶蘇自殺，蒙恬吞藥而死。胡亥即位，是為秦二世。']] },
            { label: '迎立扶蘇', desc: '遵照遺詔，由長子扶蘇即位，誅趙高',
              effects: [{ do: 'set_ruler', faction: 'qin', general: '扶蘇' }, { do: 'die', general: '秦始皇' }, { do: 'die', general: '趙高' },
                { do: 'relocate', general: '扶蘇', city: '咸陽' }, { do: 'loyalty', faction: 'qin', amount: 10 }],
              lines: [['李斯', '先帝遺命清清楚楚，誰敢更改！來人，拿下趙高！'],
                ['扶蘇', '天下苦秦久矣。從今以後，輕徭薄賦，寬刑省法，與民休息。'], ['蒙恬', '臣率長城三十萬將士，誓死護衛陛下。']] },
          ],
        },
        {
          id: 'dazexiang', title: '大澤鄉起義', scene: 'rain',
          cond: { from: [-209, 7], dormant: ['zhangchu'] },
          effects: [{ do: 'rise', faction: 'zhangchu' }],
          lines: [['', '九百名戍卒前往漁陽戍邊，在大澤鄉遇上連日大雨，道路斷絕。按秦法，誤期當斬。'],
            ['陳勝', '如今逃亡也是死，起義也是死。同樣是死，為國而死可以嗎？'], ['吳廣', '天下苦秦已久，眾人都聽你的！'],
            ['陳勝', '壯士不死則已，死即舉大名耳！王侯將相，寧有種乎！'], ['', '戍卒斬木為兵，揭竿為旗，攻下陳縣。陳勝自立為王，號「張楚」。']],
        },
        {
          id: 'lishan', title: '驪山刑徒', scene: 'camp',
          cond: { from: [-209, 9], alive: ['qin'], general_faction: { 章邯: 'qin' }, owns: { qin: ['咸陽'] } },
          effects: [{ do: 'troops', city: '咸陽', unit: 'spear', amount: 30000 }, { do: 'relocate', general: '章邯', city: '咸陽' }, { do: 'loyalty_of', generals: ['章邯'], value: 95 }],
          lines: [['', '張楚大將周文率數十萬人殺到戲水，離咸陽只有百里。朝廷上下一片驚慌。'],
            ['章邯', '賊兵已到，徵發附近縣的兵已經來不及了。驪山修陵的刑徒很多，請赦免他們，發給兵器去迎擊！'],
            ['', '數十萬刑徒披甲上陣。少府章邯從此成為秦朝最後的柱石。']],
        },
        {
          id: 'wuchen_rise', title: '武臣自立', scene: 'castle',
          cond: { from: [-209, 8], dormant: ['zhao'] },
          effects: [{ do: 'rise', faction: 'zhao' }],
          lines: [['張耳', '將軍以三千人攻下趙地數十城，卻只是陳王的部將。陳王聽信讒言，諸將回去多半遭禍。'],
            ['陳餘', '不如自立為王。趙國本來就是一國，陳王也不能拿將軍怎樣。'], ['武臣', '好！我就是趙王了。']],
        },
        {
          id: 'peigong', title: '沛縣起兵', scene: 'castle',
          cond: { from: [-209, 9], dormant: ['han'] },
          effects: [{ do: 'rise', faction: 'han' }],
          lines: [['蕭何', '縣令想反悔，關了城門要殺我們。季兄，城中父老都等著你。'],
            ['劉邦', '（把帛書射上城頭）天下苦秦久矣！父老若為沛令守城，諸侯並起，必屠沛。不如一起殺了縣令，擇子弟可立者立之。'],
            ['', '沛縣父老殺了縣令，打開城門迎接劉季，推他為沛公。'], ['樊噲', '沛公！我這把殺狗的刀，從今往後跟著你殺秦兵！']],
        },
        {
          id: 'kuaiji', title: '會稽起兵', scene: 'palace',
          cond: { from: [-209, 9], dormant: ['chu'] },
          effects: [{ do: 'rise', faction: 'chu' }],
          lines: [['', '會稽郡守殷通找來項梁商議：「江西都反了，這是天要亡秦。我想起兵，請你和桓楚當將軍。」'],
            ['項梁', '（走出門外，對項羽低聲說）可以動手了。'], ['', '項羽拔劍斬下郡守的頭。府中上下驚亂，項羽一人擊殺數十百人，全府伏地不敢起。'],
            ['項梁', '召集吳中豪傑，得精兵八千！江東子弟，隨我渡江！']],
        },
        {
          id: 'tiandan', title: '田儋自立', scene: 'palace',
          cond: { from: [-209, 9], dormant: ['qi'] },
          effects: [{ do: 'rise', faction: 'qi' }],
          lines: [['田儋', '諸侯都反秦自立了。齊是古國，我田儋是田氏後人，當為齊王！'], ['田榮', '兄長稱王，我兄弟二人全力輔佐。'], ['田橫', '齊地七十餘城，一定替兄長拿回來。']],
        },
        {
          id: 'hanguang', title: '燕王韓廣', scene: 'castle',
          cond: { from: [-209, 9], dormant: ['yan'] },
          effects: [{ do: 'rise', faction: 'yan' }],
          lines: [['', '趙王武臣派部將韓廣北上攻略燕地。燕地豪傑勸韓廣自立。'], ['韓廣', '我的母親還在趙國……'],
            ['', '燕人：「趙國西邊要擔心秦，南邊要擔心楚，哪有力氣管我們？以楚之強，都不敢害趙王將相的家人，趙又怎敢害將軍的家人？」'],
            ['韓廣', '……好，我就做這個燕王。']],
        },
        {
          id: 'weijiu', title: '魏咎復國', scene: 'palace',
          cond: { from: [-209, 12], dormant: ['wei'] },
          effects: [{ do: 'rise', faction: 'wei' }],
          lines: [['', '張楚大將周市攻下魏地，諸侯想立他為魏王。'], ['周市', '天下昏亂，忠臣才能顯現。如今天下共叛秦，按道義應當立魏王的後人。'],
            ['', '周市派人五次往返陳縣，終於迎回魏國公子魏咎，立為魏王。']],
        },
        {
          id: 'zhangliang', title: '張良來投', scene: 'field',
          cond: { from: [-208, 1], alive: ['han'], general_free: ['張良'], general_faction: { 劉邦: 'han' } },
          effects: [{ do: 'join', general: '張良', faction: 'han', force: true }, { do: 'loyalty_of', generals: ['張良'], value: 98 }],
          lines: [['張良', '我曾經在博浪沙用鐵椎狙擊始皇帝，又在下邳橋上得黃石公傳授兵法。拿這些道理說給別人聽，沒有一個人懂。'],
            ['劉邦', '說來聽聽。'], ['', '張良說的兵法，沛公一聽就懂，而且常常採用他的計策。'], ['張良', '沛公殆天授。']],
        },
        {
          id: 'chensheng', title: '陳勝之死', scene: 'night',
          cond: { from: [-208, 1], alive: ['zhangchu', 'chu'], ai: ['zhangchu'], general_faction: { 陳勝: 'zhangchu' } },
          effects: [{ do: 'die', general: '吳廣' }, { do: 'absorb', faction: 'zhangchu', into: 'chu' }, { do: 'die', general: '陳勝' }],
          lines: [['', '章邯大軍東出，張楚諸將相繼敗亡。假王吳廣圍滎陽不下，被部將田臧假託王命殺害。'],
            ['', '陳王兵敗逃到下城父，車夫莊賈殺了陳王，投降秦軍。'], ['項梁', '陳王已死，張楚的將士暫歸我楚軍統領。這反秦的大旗，楚來扛！'],
            ['', '陳勝起事只有六個月。然而他所遣的王侯將相，終於滅了秦朝。']],
        },
        {
          id: 'huaiwang', title: '立楚懷王', scene: 'palace',
          cond: { from: [-208, 6], alive: ['chu'], general_faction: { 項梁: 'chu' }, general_free: ['熊心'] },
          effects: [{ do: 'join', general: '熊心', faction: 'chu', force: true }, { do: 'join', general: '范增', faction: 'chu', force: true },
            { do: 'loyalty', faction: 'chu', amount: 10 }],
          lines: [['范增', '秦滅六國，楚最無罪。自從懷王入秦不返，楚人至今憐之。所以說「楚雖三戶，亡秦必楚」。'],
            ['范增', '陳勝不立楚後而自立，所以勢不長久。將軍世代為楚將，應當立楚王的後人。'],
            ['', '項梁在民間找到為人牧羊的楚懷王之孫熊心，仍立為「楚懷王」，以順民望。']],
        },
        {
          id: 'wuchen_dies', title: '李良之亂', scene: 'fire',
          cond: { from: [-208, 11], alive: ['zhao'], general_faction: { 武臣: 'zhao', 趙歇: 'zhao' } },
          effects: [{ do: 'die', general: '武臣' }],
          lines: [['', '趙將李良的姊姊外出，醉酒的隨從沒有讓路。李良以為受辱，率兵襲殺了趙王武臣。'],
            ['張耳', '我們二人是外地人，想在趙地立足，只有擁立趙王的後代。'], ['', '張耳、陳餘收拾殘兵，立戰國趙王的後人趙歇為趙王。']],
        },
        {
          id: 'dingtao', title: '定陶之戰', scene: 'night',
          cond: { from: [-208, 9], alive: ['chu', 'qin'], general_faction: { 項梁: 'chu', 章邯: 'qin' }, cities_at_least: { qin: 6 } },
          effects: [{ do: 'die', general: '項梁' }, { do: 'loyalty', faction: 'chu', amount: -5 }],
          lines: [['宋義', '連勝之後將驕卒惰，必敗。秦兵日益增多，臣為武信君擔心。'], ['項梁', '章邯不過是驪山刑徒的頭子，有什麼好怕的。'],
            ['', '秦朝傾全國之兵增援章邯。章邯趁夜銜枚突襲定陶，楚軍大敗。'], ['項羽', '叔父！……此仇不報，我項籍誓不為人！']],
        },
        {
          id: 'xin_chu', title: '韓信從軍', scene: 'field',
          cond: { from: [-208, 2], alive: ['chu'], general_free: ['韓信'], general_faction: { 項梁: 'chu' } },
          effects: [{ do: 'join', general: '韓信', faction: 'chu', force: true }, { do: 'loyalty_of', generals: ['韓信'], value: 55 }],
          lines: [['', '淮陰少年韓信，家貧無行，曾受胯下之辱。項梁渡淮北上時，他仗劍從軍。'],
            ['項梁', '你就跟在軍中吧。'], ['韓信', '（只是個無名小卒……也罷，總有一天。）']],
        },
        ...QIN_END,
      ],
    },
    {
      id: '-207', title: '鉅鹿之戰', year: -207, month: 1, tag: '破釜沉舟・先入關中者王之',
      desc: '秦將章邯擊殺項梁，又北渡黃河攻破邯鄲，王離率長城軍團把趙王圍在鉅鹿。楚懷王與諸將約定：「先入關中者王之。」項羽斬了按兵不動的宋義，率楚軍北上救趙；沛公劉邦則率另一路人馬西進，直指咸陽。',
      factions: [['qin', '秦', '胡亥', '子嬰'], ['chu', '楚', '項羽'], ['han', '沛公', '劉邦'], ['zhao', '趙', '趙歇'], ['qi', '齊', '田榮', '田橫'], ['yan', '燕', '韓廣', '臧荼']],
      cities: { 咸陽: ['qin', 45000, { order: 45 }], 櫟陽: ['qin', 16000], 廢丘: ['qin', 12000], 隴西: ['qin', 8000], 高奴: ['qin', 12000],
        南鄭: ['qin', 8000], 成都: ['qin', 9000], 江州: ['qin', 6000], 函谷: ['qin', 14000], 洛陽: ['qin', 16000], 安邑: ['qin', 12000],
        滎陽: ['qin', 16000], 宛: ['qin', 14000], 晉陽: ['qin', 9000], 江陵: ['qin', 8000], 井陘: ['qin', 8000], 邯鄲: ['qin', 62000],
        鉅鹿: ['zhao', 20000, { defense: 760 }], 歷下: ['chu', 42000], 定陶: ['chu', 15000], 彭城: ['chu', 24000], 陳: ['chu', 12000], 垓下: ['chu', 6000],
        烏江: ['chu', 4000], 吳: ['chu', 12000], 會稽: ['chu', 8000], 六: ['chu', 12000], 陽翟: ['han', 22000], 沛: ['han', 8000],
        臨淄: ['qi', 26000], 即墨: ['qi', 10000], 薊: ['yan', 15000], 無終: ['yan', 8000] },
      people: {
        qin: { 咸陽: '胡亥 趙高 子嬰', 邯鄲: '章邯 王離 司馬欣 董翳 涉間 蘇角', 滎陽: '章平' },
        chu: { 歷下: '項羽 范增 英布 龍且 季布 鍾離昧 項莊 虞子期 桓楚 韓信', 彭城: '熊心 項伯 項聲', 陳: '曹咎 丁公 共敖', 定陶: '魏豹 周蘭 項它', 吳: '周殷' },
        han: { 陽翟: '劉邦 張良 樊噲 曹參 周勃 夏侯嬰 灌嬰 酈商 靳歙 紀信 酈食其 傅寬', 沛: '蕭何 盧綰 周苛' },
        zhao: { 鉅鹿: '趙歇 張耳 陳餘 李左車 夏說' }, qi: { 臨淄: '田榮 田橫 田廣 田既 田解' }, yan: { 薊: '韓廣 臧荼' },
      },
      free: { 定陶: '彭越 陳平', 薊: '蒯通', 宛: '王陵', 洛陽: '申陽', 彭城: '隨何 陸賈', 六: '吳芮' },
      loyalty: { 韓信: 55, 章邯: 70, 司馬欣: 65, 董翳: 65, 英布: 78 },
      strategists: { chu: '范增', han: '張良', zhao: '李左車' },
      relations: [['chu', 'han', 'alliance'], ['chu', 'zhao', 'alliance'], ['zhao', 'yan', 'alliance'], ['chu', 'qi', 'truce', 12], ['han', 'qi', 'truce', 12],
        ['qin', 'chu', 'war'], ['qin', 'han', 'war'], ['qin', 'zhao', 'war'], ['qin', 'yan', 'war'], ['qin', 'qi', 'war']],
      events: [
        {
          id: 'yuanzhao', title: '諸侯觀望', scene: 'camp',
          cond: { from: [-207, 1], alive: ['chu', 'qin', 'zhao'], owns: { zhao: ['鉅鹿'] } },
          effects: [],
          lines: [['', '鉅鹿城中兵少糧盡。各國來救的援軍在城北紮了十幾座營，卻沒有一國敢出戰。'],
            ['張耳', '陳餘！你我是刎頸之交，如今我旦暮將死，你擁兵數萬卻不肯相救，當年的誓言在哪裡？'],
            ['陳餘', '我估計兵力不足以救趙，只是白白送死……'], ['項羽', '（遙望鉅鹿）諸侯都在作壁上觀。也好，讓他們看看楚軍是怎麼打仗的。']],
        },
        ...QIN_END.map((e) => (e.id === 'polu' ? Object.assign({}, e, { cond: Object.assign({}, e.cond, { from: [-207, 2], owns: { qin: ['邯鄲'] } }),
          effects: [{ do: 'die', general: '王離' }, { do: 'troops_scale', city: '邯鄲', mult: 0.45 }, { do: 'loyalty', faction: 'qin', amount: -15 },
            { do: 'loyalty', faction: 'chu', amount: 10 }] }) : e)),
      ],
    },
    {
      id: '-206', title: '漢王之國', year: -206, month: 4, tag: '劉邦 對 項羽・三秦',
      desc: '鴻門宴後，項羽分封十八諸侯，把劉邦封到偏遠的漢中，又讓秦降將章邯等三人據守關中，堵住漢軍的出路。蕭何月下追回了韓信，漢王拜他為大將。',
      factions: [['han', '漢', '劉邦'], ['chu', '西楚', '項羽'], ['yong', '雍', '章邯'], ['sai', '塞', '司馬欣'], ['zhai', '翟', '董翳'],
        ['wei', '西魏', '魏豹'], ['henan', '河南', '申陽'], ['hann', '韓', '鄭昌'], ['zhao', '趙', '趙歇'], ['yan', '燕', '臧荼'],
        ['qi', '齊', '田榮', '田橫'], ['jiujiang', '九江', '英布'], ['linjiang', '臨江', '共敖']],
      cities: { 南鄭: ['han', 30000], 江州: ['han', 12000], 成都: ['han', 20000],
        廢丘: ['yong', 30000], 隴西: ['yong', 14000], 櫟陽: ['sai', 22000], 高奴: ['zhai', 15000],
        彭城: ['chu', 60000], 定陶: ['chu', 30000], 吳: ['chu', 25000], 會稽: ['chu', 14000], 宛: ['chu', 20000], 陽翟: ['hann', 15000],
        安邑: ['wei', 25000], 洛陽: ['henan', 20000], 函谷: ['henan', 8000], 邯鄲: ['zhao', 30000], 晉陽: ['zhao', 18000], 井陘: ['zhao', 8000], 鉅鹿: ['zhao', 16000],
        薊: ['yan', 25000], 無終: ['yan', 10000], 臨淄: ['qi', 35000], 歷下: ['qi', 20000], 即墨: ['qi', 15000],
        六: ['jiujiang', 30000], 江陵: ['linjiang', 18000], 咸陽: ['yong', 12000], 陳: ['chu', 15000], 沛: ['chu', 10000] },
      people: {
        han: { 南鄭: '劉邦 韓信 張良 樊噲 曹參 周勃 夏侯嬰 灌嬰 酈商 靳歙 盧綰 紀信 傅寬', 成都: '蕭何 周苛', 江州: '王陵' },
        chu: { 彭城: '項羽 范增 龍且 季布 項莊 項伯 項聲 虞子期', 定陶: '鍾離昧 曹咎 丁公', 吳: '周殷 桓楚', 宛: '周蘭' },
        yong: { 廢丘: '章邯 章平' }, sai: { 櫟陽: '司馬欣' }, zhai: { 高奴: '董翳' },
        wei: { 安邑: '魏豹 柏直 馮敬 項它' }, henan: { 洛陽: '申陽' }, hann: { 陽翟: '鄭昌' },
        zhao: { 邯鄲: '趙歇 陳餘 李左車', 晉陽: '夏說' }, yan: { 薊: '臧荼 韓廣' },
        qi: { 臨淄: '田榮 田橫 田廣', 歷下: '田既 田解' }, jiujiang: { 六: '英布' }, linjiang: { 江陵: '共敖' },
      },
      free: { 滎陽: '陳平 酈食其', 鉅鹿: '張耳', 定陶: '彭越', 臨淄: '蒯通', 陽翟: '隨何 陸賈' },
      loyalty: { 英布: 70, 魏豹: 80 },
      strategists: { han: '張良', chu: '范增', zhao: '李左車' },
      relations: [['chu', 'qi', 'war'], ['han', 'chu', 'truce', 4]],
      events: [
        {
          id: 'hongmen', title: '鴻門宴', scene: 'palace',
          cond: { from: [-206, 4], alive: ['han', 'chu'] },
          effects: [],
          lines: [['', '（數月前・鴻門）'], ['范增', '（三度舉起玉玦，示意項王動手。）'], ['項羽', '……'],
            ['項莊', '軍中無以為樂，請以劍舞助興！'], ['項伯', '一人舞劍不好看，我也來。（以身體護住沛公）'],
            ['樊噲', '（持盾闖入帳中）秦王有虎狼之心，殺人如不能舉，天下皆叛之。沛公先入咸陽，秋毫不敢有所近，還軍霸上以待大王來——'],
            ['張良', '沛公已經走了。留下白璧一雙獻給大王，玉斗一雙獻給亞父。'], ['范增', '唉！豎子不足與謀！奪項王天下者，必沛公也！']],
        },
        {
          id: 'baijiang', title: '拜將', scene: 'camp',
          cond: { from: [-206, 4], alive: ['han'], general_faction: { 韓信: 'han' } },
          effects: [{ do: 'loyalty_of', generals: ['韓信'], value: 100 }],
          lines: [['', '漢王的駐地南鄭，蕭何正向劉邦力薦韓信。'], ['蕭何', '諸將易得耳。至如信者，國士無雙。大王若要爭天下，非信無可與計事者。'], ['劉邦', '好！擇良辰、設壇場，拜韓信為大將！'],
            ['韓信', '項王雖霸天下，卻不能任屬賢將，此匹夫之勇；三秦之民怨章邯入骨。大王東進，三秦可傳檄而定。']],
        },
        {
          id: 'chencang', title: '暗渡陳倉', scene: 'field',
          cond: { from: [-206, 8], alive: ['han', 'yong'], general_faction: { 韓信: 'han' }, owns: { han: ['南鄭'] } },
          effects: [{ do: 'troops_scale', city: '廢丘', mult: 0.5 }, { do: 'troops_scale', city: '隴西', mult: 0.6 }, { do: 'relation', a: 'han', b: 'yong', state: 'war' }],
          lines: [['韓信', '派人大張旗鼓修復棧道，讓章邯以為我軍要從棧道出兵。'], ['韓信', '主力卻從故道悄悄繞到陳倉。'], ['章邯', '什麼？漢軍已到陳倉？棧道明明還沒修好！']],
        },
        {
          id: 'pengcheng', title: '彭城之戰', scene: 'fire',
          cond: { from: [-205, 4], alive: ['han', 'chu'], owns: { han: ['彭城'] }, chance: 0.5 },
          effects: [{ do: 'troops_scale', city: '彭城', mult: 0.3 }, { do: 'relation', a: 'han', b: 'chu', state: 'war' }],
          lines: [['項羽', '劉邦趁我北擊齊國，竟敢取我彭城！三萬精騎，隨我回師！'], ['', '楚軍黎明突襲，漢軍大亂，睢水為之不流。'], ['劉邦', '撤！快撤！']],
        },
      ],
    },
    {
      id: '-205', title: '韓信北伐', year: -205, month: 8, tag: '韓信 橫掃 魏・趙・燕・齊',
      desc: '彭城大敗後，漢王在滎陽與項羽相持。魏王豹叛漢歸楚，趙、代、燕、齊各據一方。漢王撥兵給韓信，命他從北路開闢第二戰場——國士無雙的傳奇就此展開。',
      factions: [['han', '漢', '劉邦'], ['chu', '西楚', '項羽'], ['wei', '西魏', '魏豹'], ['dai', '代', '夏說'], ['zhao', '趙', '趙歇'],
        ['yan', '燕', '臧荼'], ['qi', '齊', '田廣', '田橫'], ['jiujiang', '九江', '英布'], ['linjiang', '臨江', '共敖']],
      cities: { 南鄭: ['han', 12000], 江州: ['han', 10000], 成都: ['han', 18000], 隴西: ['han', 10000], 廢丘: ['han', 12000],
        櫟陽: ['han', 38000], 高奴: ['han', 12000], 函谷: ['han', 10000], 洛陽: ['han', 20000], 滎陽: ['han', 40000], 陽翟: ['han', 15000],
        彭城: ['chu', 60000], 定陶: ['chu', 40000], 宛: ['chu', 22000], 吳: ['chu', 22000], 會稽: ['chu', 12000],
        安邑: ['wei', 32000], 晉陽: ['dai', 22000], 井陘: ['zhao', 20000], 邯鄲: ['zhao', 36000], 鉅鹿: ['zhao', 16000],
        薊: ['yan', 28000], 無終: ['yan', 10000], 臨淄: ['qi', 40000], 歷下: ['qi', 26000], 即墨: ['qi', 15000],
        六: ['jiujiang', 30000], 江陵: ['linjiang', 18000], 咸陽: ['han', 15000], 陳: ['chu', 15000], 沛: ['chu', 10000] },
      people: {
        han: { 櫟陽: '韓信 曹參 灌嬰 傅寬 靳歙 蕭何', 滎陽: '劉邦 張良 陳平 樊噲 周勃 夏侯嬰 紀信 周苛 酈食其', 洛陽: '王陵 酈商', 南鄭: '盧綰', 函谷: '隨何', 成都: '陸賈' },
        chu: { 彭城: '項羽 范增 季布 項莊 項伯 虞子期', 定陶: '鍾離昧 曹咎 丁公 項聲', 宛: '周殷', 吳: '桓楚', 會稽: '周蘭' },
        wei: { 安邑: '魏豹 柏直 馮敬 項它' }, dai: { 晉陽: '夏說' }, zhao: { 邯鄲: '趙歇 陳餘', 井陘: '李左車' },
        yan: { 薊: '臧荼', 無終: '韓廣' }, qi: { 臨淄: '田廣 田橫 蒯通', 歷下: '田既 田解' },
        jiujiang: { 六: '英布' }, linjiang: { 江陵: '共敖' },
      },
      free: { 定陶: '彭越', 鉅鹿: '張耳', 彭城: '龍且' },
      loyalty: { 英布: 60 },
      strategists: { han: '張良', chu: '范增', zhao: '李左車', qi: '蒯通' },
      relations: [['han', 'chu', 'war'], ['han', 'wei', 'war'], ['han', 'zhao', 'war'], ['zhao', 'dai', 'alliance'], ['chu', 'wei', 'alliance'], ['chu', 'qi', 'truce', 12]],
      events: [
        {
          id: 'mufou', title: '木罌渡河', scene: 'river',
          cond: { from: [-205, 9], alive: ['han', 'wei'], general_faction: { 韓信: 'han' }, owns: { han: ['櫟陽'], wei: ['安邑'] } },
          effects: [{ do: 'troops_scale', city: '安邑', mult: 0.45 }, { do: 'loyalty', faction: 'wei', amount: -20 }],
          lines: [['韓信', '魏軍重兵守在臨晉渡口。我們在對岸排滿船隻，裝作要從這裡渡河。'], ['曹參', '那主力呢？'],
            ['韓信', '用木罌綁成筏子，從夏陽偷渡，直取安邑。'], ['魏豹', '漢軍怎麼會從背後殺出來？！']],
        },
        {
          id: 'beishui', title: '背水一戰', scene: 'river',
          cond: { from: [-204, 10], alive: ['han', 'zhao'], general_faction: { 韓信: 'han', 陳餘: 'zhao' }, adjacent_factions: ['han', 'zhao'] },
          effects: [{ do: 'troops_scale', city: '井陘', mult: 0.35 }, { do: 'troops_scale', city: '邯鄲', mult: 0.6 }, { do: 'die', general: '陳餘' }],
          lines: [['李左車', '井陘道路狹窄，車不能並行。給我三萬兵從小路截斷漢軍糧道，不出十日，韓信的首級就能送到麾下。'],
            ['陳餘', '我們是義兵，不用詐謀奇計。韓信兵少又疲憊，正面擊破就是。'],
            ['韓信', '派兩千輕騎，每人帶一面漢軍赤旗，埋伏在山中。其餘一萬人，背水列陣。'], ['曹參', '背水列陣？這是兵家大忌啊！'],
            ['韓信', '置之死地而後生。士卒無路可退，人人都會死戰。'], ['', '趙軍傾營出擊，久攻不下；回頭一看，營壘上已插滿兩千面漢軍赤旗。趙軍大亂。']],
        },
        {
          id: 'guangwu', title: '師事廣武君', scene: 'palace',
          cond: { from: [-204, 11], alive: ['han'], owns: { han: ['邯鄲'] }, general_faction: { 韓信: 'han' } },
          effects: [{ do: 'join', general: '李左車', faction: 'han', force: true }, { do: 'loyalty_of', generals: ['李左車'], value: 95 }],
          lines: [['韓信', '有誰能生擒廣武君，賞千金。……先生請上座，韓信願以師禮相待。'], ['李左車', '敗軍之將，不可以言勇；亡國之大夫，不可以圖存。'],
            ['韓信', '若當初成安君聽先生之計，今日被擒的就是我了。請先生指教：北攻燕、東伐齊，該怎麼做？'],
            ['李左車', '將軍連戰之兵已疲。不如按兵休士，派一名辯士帶書信去燕國，燕必不敢不聽。']],
        },
        {
          id: 'yan_surrender', title: '燕國歸降', scene: 'castle',
          cond: { from: [-204, 12], alive: ['han', 'yan'], owns: { han: ['邯鄲'] }, general_faction: { 李左車: 'han' } },
          effects: [{ do: 'absorb', faction: 'yan', into: 'han' }],
          lines: [['臧荼', '趙國二十萬大軍一日之間就敗了……燕國豈能抵擋？'], ['臧荼', '傳令下去，燕國歸附漢王。']],
        },
        {
          id: 'weishui', title: '濰水之戰', scene: 'rain',
          cond: { from: [-203, 10], alive: ['han', 'qi'], general_faction: { 韓信: 'han' }, adjacent_factions: ['han', 'qi'] },
          effects: [{ do: 'die', general: '龍且' }, { do: 'troops_scale', city: '臨淄', mult: 0.45 },
            { do: 'troops_scale', city: '歷下', mult: 0.5 }],
          lines: [['龍且', '我素知韓信為人，容易對付。他曾受胯下之辱，有什麼可怕的？'],
            ['韓信', '連夜做一萬多個沙囊，堵住濰水上游。'], ['韓信', '明日佯敗渡河退走。等龍且追到河中，就把沙囊挖開。'],
            ['', '大水奔騰而下，楚軍過河的不到一半。龍且戰死，齊楚聯軍潰散。']],
        },
        {
          id: 'qiwang', title: '假齊王', scene: 'palace',
          cond: { from: [-203, 2], alive: ['han'], owns: { han: ['臨淄'] }, general_faction: { 韓信: 'han' } },
          effects: [{ do: 'loyalty_of', generals: ['韓信'], value: 80 }, { do: 'troops', city: '臨淄', unit: 'spear', amount: 15000 }],
          lines: [['韓信', '齊國多變詐、反覆無常，南邊又鄰楚國。請立臣為假齊王，以鎮撫齊地。'], ['劉邦', '我被困在這裡，日夜盼他來助我，他倒想自立為王——'],
            ['張良', '（低聲）大王，我軍不利，難道能禁止韓信稱王嗎？不如順勢立他，讓他好好守齊。'],
            ['劉邦', '……大丈夫平定諸侯，要做就做真王，做什麼假王！立韓信為齊王！'], ['蒯通', '（將軍，如今天下之勢，在你一念之間……）']],
        },
        {
          id: 'gaixia', title: '四面楚歌', scene: 'night',
          cond: { from: [-202, 10], alive: ['han', 'chu'], general_faction: { 韓信: 'han', 項羽: 'chu' }, cities_at_least: { han: 18 } },
          effects: [{ do: 'loyalty', faction: 'chu', amount: -25 }, { do: 'troops_scale', city: '彭城', mult: 0.6 }],
          lines: [['韓信', '在垓下佈下十面埋伏。夜裡讓漢軍四面唱楚歌。'], ['項羽', '漢軍已經全部攻佔楚地了嗎？為什麼楚人這麼多？'],
            ['項羽', '力拔山兮氣蓋世，時不利兮騅不逝……'], ['虞子期', '大王……']],
        },
      ],
    },
    {
      id: '-202', title: '垓下之戰', year: -202, month: 12, tag: '十面埋伏・四面楚歌',
      desc: '鴻溝之約後，漢軍背約追擊。韓信、彭越、英布三路大軍會師垓下，把項羽層層包圍。楚軍兵少糧盡，夜裡四面響起了楚歌……',
      factions: [['han', '漢', '劉邦'], ['chu', '西楚', '項羽'], ['linjiang', '臨江', '共敖']],
      cities: { 南鄭: ['han', 10000], 江州: ['han', 8000], 成都: ['han', 15000], 隴西: ['han', 10000], 廢丘: ['han', 12000], 櫟陽: ['han', 25000],
        高奴: ['han', 10000], 函谷: ['han', 10000], 安邑: ['han', 15000], 洛陽: ['han', 20000], 滎陽: ['han', 25000], 陽翟: ['han', 15000],
        宛: ['han', 18000], 晉陽: ['han', 12000], 井陘: ['han', 8000], 邯鄲: ['han', 20000], 鉅鹿: ['han', 12000], 薊: ['han', 15000], 無終: ['han', 8000],
        歷下: ['han', 20000], 臨淄: ['han', 40000], 即墨: ['han', 12000], 定陶: ['han', 50000], 彭城: ['han', 110000], 六: ['han', 45000],
        垓下: ['chu', 70000], 烏江: ['chu', 4000], 吳: ['chu', 20000], 會稽: ['chu', 12000], 江陵: ['linjiang', 15000],
        咸陽: ['han', 15000], 陳: ['han', 15000], 沛: ['han', 10000] },
      people: {
        han: { 彭城: '劉邦 韓信 張良 陳平 曹參 灌嬰 周勃 樊噲 夏侯嬰 靳歙 呂馬童', 定陶: '彭越', 六: '英布 周殷', 滎陽: '王陵 酈商',
          櫟陽: '蕭何', 臨淄: '傅寬 蒯通', 洛陽: '盧綰', 邯鄲: '張耳', 薊: '臧荼', 歷下: '李左車', 陽翟: '隨何 陸賈' },
        chu: { 垓下: '項羽 季布 鍾離昧 虞子期 項莊 項伯 項聲', 吳: '項纏 桓楚', 會稽: '丁公' }, linjiang: { 江陵: '共敖' },
      },
      free: {},
      loyalty: { 韓信: 72, 彭越: 70, 英布: 74, 臧荼: 70, 項伯: 55, 丁公: 60 },
      kings: { 韓信: '臨淄', 彭越: '定陶', 英布: '六' },
      strategists: { han: '張良' },
      relations: [['han', 'chu', 'war']],
      events: [
        {
          id: 'simian', title: '四面楚歌', scene: 'night',
          cond: { from: [-202, 12], alive: ['han', 'chu'], general_faction: { 項羽: 'chu' } },
          effects: [{ do: 'loyalty', faction: 'chu', amount: -20 }, { do: 'troops_scale', city: '垓下', mult: 0.8 }],
          lines: [['張良', '讓軍中會唱楚歌的人，今夜圍著楚營四面高唱。'], ['', '夜深了，四面八方傳來家鄉的歌聲。楚營中，士卒一個接一個悄悄逃走。'],
            ['項羽', '漢軍已經全部攻佔楚地了嗎？為什麼楚人這麼多？'], ['項羽', '力拔山兮氣蓋世，時不利兮騅不逝。騅不逝兮可奈何，虞兮虞兮奈若何！'],
            ['虞子期', '大王……（帳中，虞姬和歌而舞，左右皆泣，莫能仰視）']],
        },
        {
          id: 'wujiang', title: '烏江', scene: 'river',
          cond: { from: [-202, 12], alive: ['chu'], general_faction: { 項羽: 'chu' }, city_owner_not: { 垓下: 'chu' } },
          effects: [],
          chooser: 'chu', aiChoice: 1,
          lines: [['', '項羽率八百騎突圍南逃，到了烏江邊，身邊只剩二十八騎。'],
            ['烏江亭長', '江東雖小，地方千里，眾數十萬人，亦足王也。願大王急渡。今獨臣有船，漢軍至，無以渡。']],
          choices: [
            { label: '渡江・捲土重來', desc: '退回江東，保住性命再圖天下',
              effects: [{ do: 'relocate', general: '項羽', city: '吳' }, { do: 'troops', city: '吳', unit: 'spear', amount: 8000 }, { do: 'loyalty', faction: 'chu', amount: 15 }],
              lines: [['項羽', '……好。江東子弟，隨我捲土重來！'], ['', '一葉扁舟載著霸王渡過烏江。勝敗兵家事不期，包羞忍恥是男兒——楚漢之爭，還沒有結束。']] },
            { label: '自刎烏江', desc: '依照史實，霸王不肯過江東',
              effects: [{ do: 'die', general: '項羽' }, { do: 'absorb', faction: 'chu', into: 'han' }],
              lines: [['項羽', '天之亡我，我何渡為！且籍與江東子弟八千人渡江而西，今無一人還，縱江東父兄憐而王我，我何面目見之？'],
                ['項羽', '我知你是長者。這匹烏騅馬跟我五年，所向無敵，曾一日千里，不忍殺它，送給你吧。'], ['', '霸王拔劍自刎於烏江。楚地盡降，天下歸漢。']] },
          ],
        },
        {
          id: 'xin_doubt', title: '韓信的抉擇', scene: 'palace',
          cond: { from: [-201, 3], alive: ['han'], general_faction: { 韓信: 'han' } },
          effects: [{ do: 'loyalty_of', generals: ['韓信'], value: 62 }],
          lines: [['蒯通', '將軍貴為齊王，功高震主。如今項羽已亡，狡兔死，走狗烹，漢王還容得下你嗎？'],
            ['韓信', '漢王待我甚厚，載我以其車，衣我以其衣，食我以其食。我豈可見利而忘義？'], ['蒯通', '（唉……）'],
            ['', '（齊王韓信的忠誠下降了。受封的王忠誠過低時可能自立——記得賞賜或安撫。）']],
        },
      ],
    },
  ];

  function build(d) {
    const owner = {};
    const cities = D.cities.map((c0) => {
      const c = JSON.parse(JSON.stringify(c0));
      const o = d.cities[c.id];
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
      const st = D.STATS[name];
      if (!st) throw new Error(`劇本 ${d.title}：找不到武將 ${name}`);
      if (!D.cities.some((c) => c.id === city)) throw new Error(`劇本 ${d.title}：找不到城市 ${city}`);
      if (generals.some((g) => g.name === name)) throw new Error(`劇本 ${d.title}：武將重複 ${name}`);
      const loy = (d.loyalty && d.loyalty[name]) || 88;
      generals.push({ id: name, name, faction, city, lead: st[0], war: st[1], int: st[2], pol: st[3], cha: st[4],
        loyalty: faction ? loy : 0, status, hidden: status === 'free', ruler: false, skill: D.skills[name] || null });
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
    // 尚未起兵的勢力：武將先以「預備」身分待在起兵地，起兵時才加入
    for (const [fid, r] of Object.entries(d.rise || {})) {
      const first = Object.keys(r.cities)[0];
      for (const n of split(r.people)) {
        add(n, null, first, 'reserve');
        generals[generals.length - 1].reserveOf = fid;
        generals[generals.length - 1].hidden = false;
      }
    }
    for (const [n, city] of Object.entries(d.kings || {})) {
      const g = generals.find((x) => x.name === n);
      if (!g || owner[city] !== g.faction) throw new Error(`劇本 ${d.title}：${n} 不能封於 ${city}`);
      g.king = city;
    }
    const factions = d.factions.map(([id, name, ruler, ...heirs]) => {
      const r = generals.find((g) => g.name === ruler);
      const rise = (d.rise || {})[id];
      if (rise) {
        if (!r || r.reserveOf !== id) throw new Error(`劇本 ${d.title}：${name} 的君主 ${ruler} 不在起兵名單中`);
        r.ruler = true;
        r.loyalty = 100;
        return { id, name, ruler, color: COL[id], heirs, strategist: (d.strategists || {})[id] || null, dormant: true,
          rise: { cities: rise.cities, from: rise.from || null, war: rise.war || null, when: rise.when || null } };
      }
      if (!r || r.faction !== id) throw new Error(`劇本 ${d.title}：${name} 的君主 ${ruler} 不在勢力中`);
      r.ruler = true;
      r.loyalty = 100;
      const st = (d.strategists || {})[id];
      return { id, name: `${name}`, ruler, color: COL[id], heirs, strategist: st || null };
    });
    for (const f of factions) if (!f.dormant && !cities.some((c) => c.owner === f.id)) throw new Error(`劇本 ${d.title}：${f.name} 沒有城`);
    return { id: d.id, tag: d.tag, title: d.title, year: d.year, month: d.month, desc: d.desc, aptitude: D.aptitude,
      factions, cities, roads: D.roads, generals, relations: d.relations || [], events: (d.events || []).map((e) => Object.assign({ historical: true }, e)) };
  }

  TK.SCENARIOS = DEFS.map(build);
  TK.SCENARIO = TK.SCENARIOS[0];
  TK.scenarioById = (id) => TK.SCENARIOS.find((s) => s.id === id) || TK.SCENARIOS[0];
})(globalThis.TK = globalThis.TK || {});
