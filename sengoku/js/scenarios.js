/* 日本戰國的劇本：這裡是 1560 年「桶狹間」與共用的建置程式；1570、1582、1600 寫在 js/scn1570.js、scn1582.js、scn1600.js（先載入，放進 TK.SCN）。
 * 人物、地名與事件取自《信長公記》《甲陽軍鑑》《三河物語》等公有領域史料；能力值、兵力與對話皆為本作自行設定。 */
(function (TK) {
  'use strict';
  const D = TK.WORLD;

  const COL = { oda: '#c9a227', tokugawa: '#2f7f86', imagawa: '#7a4aa0', takeda: '#b3261e', uesugi: '#3667b0', hojo: '#d9771f', saito: '#5b7a34', azai: '#1f8f5f', asakura: '#8a5a2b',
    rokkaku: '#8c6d8f', ashikaga: '#a8893a', miyoshi: '#4b5a78', honganji: '#c2557a', mori: '#b0522d', amago: '#5a4632', chosokabe: '#7d8f1c', otomo: '#3f9ac0', ryuzoji: '#6b3a3a',
    shimazu: '#2f3a4a', satake: '#4f8a8a', ashina: '#94603f', date: '#27406e',
    akechi: '#4c8ec7', hashiba: '#7b3fa0', toyotomi: '#7b3fa0', shibata: '#7a2f22', ishida: '#3b3f8f', fukushima: '#e0872b', ukita: '#2a6f4f', kobayakawa: '#a3344a', maeda: '#4f6db0', hori: '#8a7a3a', kuroda: '#30343c',
    hachisuka: '#4aa37a', nabeshima: '#6b3a3a', sanada: '#c22a2a' };

  const DEFS = [
    {
      id: '1560', title: '桶狹間', year: 1560, month: 4, tag: '織田 對 今川・兩萬五千大軍壓境',
      desc: '永祿三年。將軍的號令早已出不了京都，各地大名互相攻伐。東海道最強的大名今川義元，率領兩萬五千大軍向西進發，擋在路上的只有尾張的年輕當主——被鄉里笑稱「大傻瓜」的織田信長。',
      factions: [['oda', '織田', '織田信長'], ['tokugawa', '德川', '德川家康'], ['imagawa', '今川', '今川義元', '今川氏真'], ['takeda', '武田', '武田信玄', '武田義信'],
        ['uesugi', '上杉', '上杉謙信', '長尾政景'], ['hojo', '北條', '北條氏康', '北條氏政', '北條氏照'], ['saito', '齋藤', '齋藤義龍', '齋藤龍興'], ['azai', '淺井', '淺井長政', '淺井久政'],
        ['asakura', '朝倉', '朝倉義景', '朝倉景鏡'], ['rokkaku', '六角', '六角義賢', '六角義治'], ['ashikaga', '足利', '足利義輝', '足利義昭'], ['miyoshi', '三好', '三好長慶', '三好義繼'],
        ['honganji', '本願寺', '本願寺顯如', '下間賴廉'], ['mori', '毛利', '毛利元就', '毛利隆元', '小早川隆景'], ['amago', '尼子', '尼子晴久', '尼子義久'], ['chosokabe', '長宗我部', '長宗我部元親', '香宗我部親泰'],
        ['otomo', '大友', '大友宗麟'], ['ryuzoji', '龍造寺', '龍造寺隆信', '鍋島直茂'], ['shimazu', '島津', '島津貴久', '島津義久', '島津義弘'], ['satake', '佐竹', '佐竹義昭', '佐竹義重'],
        ['ashina', '蘆名', '蘆名盛氏'], ['date', '伊達', '伊達晴宗', '伊達輝宗']],
      cities: { 清洲: ['oda', 24000], 岡崎: ['tokugawa', 15000], 駿府: ['imagawa', 32000], 濱松: ['imagawa', 26000], 甲府: ['takeda', 32000], 海津: ['takeda', 18000],
        春日山: ['uesugi', 34000], 箕輪: ['uesugi', 14000], 小田原: ['hojo', 34000], 江戶: ['hojo', 18000], 稻葉山: ['saito', 28000], 小谷: ['azai', 20000], 一乘谷: ['asakura', 27000],
        觀音寺: ['rokkaku', 26000], 京都: ['ashikaga', 12000], 飯盛山: ['miyoshi', 28000], 多聞山: ['miyoshi', 16000], 勝瑞: ['miyoshi', 18000],
        石山: ['honganji', 26000], 雜賀: ['honganji', 14000], 金澤: ['honganji', 18000], 吉田郡山: ['mori', 28000], 山口: ['mori', 16000], 月山富田: ['amago', 28000],
        岡豐: ['chosokabe', 20000], 府內: ['otomo', 32000], 佐嘉: ['ryuzoji', 22000], 鹿兒島: ['shimazu', 26000], 太田: ['satake', 24000], 黑川: ['ashina', 24000], 米澤: ['date', 24000] },
      people: {
        oda: { 清洲: '織田信長 羽柴秀吉 柴田勝家 丹羽長秀 前田利家 佐久間信盛 瀧川一益' }, tokugawa: { 岡崎: '德川家康 酒井忠次 石川數正 本多忠勝 服部半藏' },
        imagawa: { 駿府: '今川義元 今川氏真', 濱松: '朝比奈泰朝 岡部元信' }, takeda: { 甲府: '武田信玄 武田義信 山縣昌景 馬場信春 內藤昌豐', 海津: '高坂昌信 山本勘助 真田幸隆' },
        uesugi: { 春日山: '上杉謙信 長尾政景 宇佐美定滿 柿崎景家 直江景綱 甘粕景持', 箕輪: '長野業正 上泉信綱' }, hojo: { 小田原: '北條氏康 北條氏政 北條綱成 北條幻庵', 江戶: '北條氏照 遠山綱景' },
        saito: { 稻葉山: '齋藤義龍 齋藤龍興 竹中半兵衛 稻葉一鐵 安藤守就 氏家卜全' }, azai: { 小谷: '淺井長政 淺井久政 磯野員昌 遠藤直經' }, asakura: { 一乘谷: '朝倉義景 朝倉景鏡 真柄直隆 山崎吉家' },
        rokkaku: { 觀音寺: '六角義賢 六角義治 蒲生賢秀' }, ashikaga: { 京都: '足利義輝 足利義昭 細川藤孝' }, miyoshi: { 飯盛山: '三好長慶 三好義繼 三好長逸', 多聞山: '松永久秀', 勝瑞: '三好實休 十河一存' },
        honganji: { 石山: '本願寺顯如 下間賴廉', 雜賀: '雜賀孫市', 金澤: '七里賴周' }, mori: { 吉田郡山: '毛利元就 毛利隆元 小早川隆景', 山口: '吉川元春' }, amago: { 月山富田: '尼子晴久 尼子義久 山中鹿介 宇山久兼' },
        chosokabe: { 岡豐: '長宗我部元親 香宗我部親泰 吉田孝賴' }, otomo: { 府內: '大友宗麟 立花道雪 臼杵鑑速' }, ryuzoji: { 佐嘉: '龍造寺隆信 鍋島直茂' },
        shimazu: { 鹿兒島: '島津貴久 島津義久 島津義弘 島津歲久 島津家久' }, satake: { 太田: '佐竹義昭 佐竹義重' }, ashina: { 黑川: '蘆名盛氏' }, date: { 米澤: '伊達晴宗 伊達輝宗 鬼庭良直' },
      },
      share: { takeda: { spear: 0.4, cav: 0.45, xbow: 0.15 }, uesugi: { spear: 0.4, cav: 0.4, xbow: 0.2 }, oda: { spear: 0.55, cav: 0.15, xbow: 0.2, gun: 0.1 }, honganji: { spear: 0.45, cav: 0.05, xbow: 0.3, gun: 0.2 },
        shimazu: { spear: 0.45, cav: 0.15, xbow: 0.25, gun: 0.15 }, otomo: { spear: 0.45, cav: 0.15, xbow: 0.28, gun: 0.12 } },
      free: { 一乘谷: '明智光秀', 姬路: '黑田官兵衛', 多聞山: '島左近', 石山: '千利休' },
      strategists: { takeda: '山本勘助', uesugi: '宇佐美定滿', saito: '竹中半兵衛', hojo: '北條幻庵', mori: '小早川隆景', ryuzoji: '鍋島直茂', chosokabe: '吉田孝賴', miyoshi: '松永久秀', ashikaga: '細川藤孝', shimazu: '島津歲久' },
      // 甲相駿三國同盟（1554）、德川（松平）從屬今川、淺井與朝倉的舊誼
      relations: [['oda', 'imagawa', 'war'], ['imagawa', 'tokugawa', 'alliance', 36], ['takeda', 'hojo', 'alliance', 60], ['takeda', 'imagawa', 'alliance', 60], ['hojo', 'imagawa', 'alliance', 60],
        ['takeda', 'uesugi', 'war'], ['uesugi', 'hojo', 'war'], ['azai', 'asakura', 'alliance', 96], ['azai', 'rokkaku', 'war'], ['mori', 'amago', 'war'], ['oda', 'saito', 'war'], ['uesugi', 'honganji', 'war'],
        // 將軍的威信：周邊大名五年內不對京都動手（永祿之變在 1565 年）
        ['ashikaga', 'miyoshi', 'truce', 61], ['ashikaga', 'asakura', 'alliance', 61], ['ashikaga', 'rokkaku', 'alliance', 61], ['ashikaga', 'azai', 'truce', 61], ['ashikaga', 'honganji', 'truce', 61]],
      events: [
        {
          id: 'yoshimoto', title: '東海道大軍', scene: 'camp',
          cond: { from: [1560, 4], alive: ['oda', 'imagawa'], general_faction: { 今川義元: 'imagawa' } },
          effects: [],
          chooser: 'imagawa', aiChoice: 0,
          lines: [['', '永祿三年初夏，今川家的軍勢塞滿了東海道。前鋒是年輕的松平元康——日後的德川家康。'],
            ['今川義元', '尾張那個大傻瓜，兵不過數千。先拿下大高、鳴海，再慢慢收拾他。'],
            ['岡部元信', '前方探子回報：桶狹間是狹長的窪地，本陣若要在那裡休息，兩側得留人看守。']],
          choices: [
            { label: '在桶狹間紮營休息', desc: '依照史實：大軍連勝，士氣正高', effects: [],
              lines: [['今川義元', '連破兩砦，織田軍已經嚇破膽了。擺酒，讓大家歇一歇。']] },
            { label: '分兵警戒，本陣不停留', desc: '改變歷史：織田的奇襲會撲空', effects: [{ do: 'flag', flag: 'alert' }],
              lines: [['今川義元', '天色不對，像是要下大雨。本陣連夜前進，兩側山頭都派人守著。'], ['岡部元信', '遵命！']] },
          ],
        },
        {
          id: 'okehazama', title: '桶狹間之戰', scene: 'rain',
          cond: { from: [1560, 5], alive: ['oda', 'imagawa'], general_faction: { 今川義元: 'imagawa', 織田信長: 'oda' }, owns: { oda: ['清洲'] }, after: ['yoshimoto'], no_flag: ['alert'] },
          effects: [],
          chooser: 'oda', aiChoice: 0,
          lines: [['', '五月十九日天未亮，丸根、鷲津兩砦陷落的消息傳進清洲城。'],
            ['柴田勝家', '敵軍十倍於我，除了守城，別無他法！'],
            ['織田信長', '（起身舞了一段《敦盛》）人生五十年，比起天界，不過夢幻一場。……拿我的甲來！'],
            ['', '此時西風捲著暴雨，正往桶狹間的方向撲去。']],
          choices: [
            { label: '冒雨突擊桶狹間', desc: '依照史實：直取今川義元的本陣',
              effects: [{ do: 'die', general: '今川義元' }, { do: 'troops_scale', city: '濱松', mult: 0.6 }, { do: 'troops_scale', city: '駿府', mult: 0.7 }, { do: 'loyalty', faction: 'imagawa', amount: -15 }, { do: 'loyalty', faction: 'oda', amount: 10 }],
              lines: [['', '大雨遮住了馬蹄聲。雨一停，織田軍從山坡上直衝而下。'], ['織田信長', '目標只有一個——義元的本陣！別的首級一概不要！'],
                ['今川義元', '外頭吵什麼？……是織田的旗號！'], ['', '混戰之中，今川義元被討取。兩萬五千大軍一日之間瓦解，天下第一次記住了織田信長這個名字。']] },
            { label: '死守清洲城', desc: '改變歷史：義元活著，但城防與兵力增加',
              effects: [{ do: 'city_add', city: '清洲', field: 'defense', amount: 200 }, { do: 'troops', city: '清洲', unit: 'spear', amount: 8000 }],
              lines: [['織田信長', '好，就讓他們來。把各砦的兵都收回來，深溝高壘。'], ['今川義元', '縮進城裡了？也罷，慢慢圍。']] },
          ],
        },
        {
          id: 'okehazama_miss', title: '撲空的奇襲', scene: 'okehazama',
          cond: { from: [1560, 5], alive: ['oda', 'imagawa'], general_faction: { 今川義元: 'imagawa', 織田信長: 'oda' }, flag: ['alert'] },
          effects: [{ do: 'troops_scale', city: '清洲', mult: 0.8 }, { do: 'loyalty', faction: 'imagawa', amount: 5 }],
          lines: [['', '暴雨初歇，織田信長率精兵衝下桶狹間，窪地裡卻只剩幾頂空帳。'], ['織田信長', '……中計了，撤！'], ['今川義元', '果然來了。傳令前鋒，追擊！']],
        },
        {
          id: 'okazaki', title: '重返岡崎城', scene: 'castle',
          cond: { from: [1560, 6], alive: ['tokugawa', 'imagawa'], general_dead: ['今川義元'], general_faction: { 德川家康: 'tokugawa' }, owns: { tokugawa: ['岡崎'] } },
          effects: [],
          chooser: 'tokugawa', aiChoice: 0,
          lines: [['', '義元戰死，今川軍連夜撤回駿河。當了十二年人質的松平元康，終於踏進了祖先的岡崎城。'],
            ['酒井忠次', '主公，三河的老臣們等這一天，等得頭髮都白了。'], ['石川數正', '不過夫人與若君還在駿府……要自立，得先想清楚。']],
          choices: [
            { label: '脫離今川，獨立三河', desc: '依照史實：與今川開戰，與織田停戰',
              effects: [{ do: 'relation', a: 'tokugawa', b: 'imagawa', state: 'war' }, { do: 'relation', a: 'tokugawa', b: 'oda', state: 'truce', months: 24 }, { do: 'loyalty', faction: 'tokugawa', amount: 8 }, { do: 'troops', city: '岡崎', unit: 'spear', amount: 5000 }],
              lines: [['德川家康', '今川的恩，我用十二年還完了。從今天起，三河由三河人自己守。']] },
            { label: '繼續效忠今川', desc: '改變歷史：同盟延長，並得到軍費',
              effects: [{ do: 'relation', a: 'tokugawa', b: 'imagawa', state: 'alliance', months: 60 }, { do: 'gold', faction: 'tokugawa', amount: 1200 }],
              lines: [['德川家康', '趁人之危，非武士所為。替義元公報仇，才是當務之急。'], ['今川氏真', '元康……今川家不會忘記你。']] },
          ],
        },
        {
          id: 'haruhisa', title: '尼子晴久猝逝', scene: 'hall',
          cond: { from: [1561, 1], alive: ['amago', 'mori'], general_faction: { 尼子晴久: 'amago' } },
          effects: [{ do: 'ruler_dies', faction: 'amago' }, { do: 'loyalty', faction: 'amago', amount: -6 }, { do: 'gold', faction: 'mori', amount: 800 }],
          lines: [['', '出雲的尼子晴久在月山富田城內突然去世，年輕的義久繼位。'], ['毛利元就', '晴久一死，石見的銀山就守不住了。不急著打，先寫信。'], ['小早川隆景', '父親的信，比一萬兵還可怕。']],
        },
        {
          id: 'kanto', title: '關東管領', scene: 'castle',
          cond: { from: [1561, 3], alive: ['uesugi', 'hojo'], general_faction: { 上杉謙信: 'uesugi', 北條氏康: 'hojo' }, owns: { hojo: ['小田原'], uesugi: ['箕輪'] } },
          effects: [{ do: 'relation', a: 'uesugi', b: 'hojo', state: 'war' }, { do: 'troops', city: '箕輪', unit: 'cav', amount: 8000 }, { do: 'city_scale', city: '小田原', field: 'farm', mult: 0.9 }, { do: 'loyalty', faction: 'uesugi', amount: 5 }],
          lines: [['', '長尾景虎越過三國嶺南下，關東的武士紛紛來投，大軍一路圍到小田原城下。'], ['北條氏康', '關上城門就好。越後的人，雪一來總得回家。'],
            ['', '圍城一月不下。景虎轉往鎌倉，在鶴岡八幡宮前繼承上杉家名，就任關東管領——後世稱他「上杉謙信」。']],
        },
        {
          id: 'yoshitatsu', title: '齋藤義龍病逝', scene: 'hall',
          cond: { from: [1561, 5], alive: ['saito'], general_faction: { 齋藤義龍: 'saito' } },
          effects: [{ do: 'ruler_dies', faction: 'saito' }, { do: 'loyalty', faction: 'saito', amount: -8 }],
          lines: [['', '擋了信長多年的美濃之主齋藤義龍，三十多歲便病死。繼位的龍興，年僅十四。'], ['稻葉一鐵', '新主公身邊，盡是些只會奉承的人……'], ['織田信長', '美濃，該是我的了。']],
        },
        {
          id: 'kawanakajima', title: '川中島之戰', scene: 'night',
          cond: { from: [1561, 9], alive: ['takeda', 'uesugi'], general_faction: { 武田信玄: 'takeda', 上杉謙信: 'uesugi', 山本勘助: 'takeda' }, owns: { takeda: ['海津'], uesugi: ['春日山'] } },
          effects: [],
          chooser: 'takeda', aiChoice: 0,
          lines: [['', '上杉軍登上妻女山，俯視海津城。兩軍對峙十餘日，誰也不先動手。'],
            ['山本勘助', '啄木鳥啄樹，蟲子受驚就從另一頭跑出來。請分一萬二千人夜襲妻女山，主公率八千人在八幡原等著。'],
            ['高坂昌信', '可是……城裡今晚的炊煙太多了，對方會不會看出來？']],
          choices: [
            { label: '採用啄木鳥戰法', desc: '依照史實：兩敗俱傷，山本勘助戰死',
              effects: [{ do: 'die', general: '山本勘助' }, { do: 'troops_scale', city: '海津', mult: 0.7 }, { do: 'troops_scale', city: '春日山', mult: 0.72 }, { do: 'loyalty', faction: 'takeda', amount: 5 }],
              lines: [['', '九月十日清晨，八幡原的濃霧散開，眼前竟是整整齊齊的上杉大軍。'], ['山本勘助', '……是我算錯了。這條命，賠給主公！'],
                ['', '一騎白馬武者衝入武田本陣，揮刀三次砍向信玄。信玄用軍配團扇擋下——後人說，那就是謙信本人。'], ['武田信玄', '好一個上杉謙信。']] },
            { label: '堅守海津，不分兵', desc: '改變歷史：損失輕微，勘助活著，但士氣下滑',
              effects: [{ do: 'troops_scale', city: '海津', mult: 0.95 }, { do: 'troops_scale', city: '春日山', mult: 0.95 }, { do: 'loyalty', faction: 'takeda', amount: -4 }],
              lines: [['武田信玄', '對手是謙信，分兵就是送他勝仗。按兵不動，等他糧盡。'], ['上杉謙信', '信玄不上當……回越後吧。']] },
          ],
        },
        {
          id: 'kiyosu', title: '清洲同盟', scene: 'hall',
          cond: { from: [1562, 1], alive: ['oda', 'tokugawa'], general_faction: { 織田信長: 'oda', 德川家康: 'tokugawa' }, general_dead: ['今川義元'] },
          effects: [],
          chooser: 'oda', aiChoice: 0,
          lines: [['', '德川家康（當時仍叫松平元康）帶著少數隨從來到清洲城。'], ['織田信長', '小時候在尾張當人質的竹千代，都長這麼大了。'], ['德川家康', '從今以後，織田殿下往西，德川往東，彼此的背後互相託付。']],
          choices: [
            { label: '締結盟約', desc: '依照史實：與德川結為長期同盟',
              effects: [{ do: 'relation', a: 'oda', b: 'tokugawa', state: 'alliance', months: 240 }, { do: 'loyalty', faction: 'oda', amount: 3 }, { do: 'loyalty', faction: 'tokugawa', amount: 3 }],
              lines: [['織田信長', '好！誰先取得天下，另一個就到他馬前效命。'], ['', '這個盟約維持了二十年——在背叛如家常便飯的時代，幾乎是奇蹟。']] },
            { label: '婉拒，三河也要', desc: '改變歷史：不結盟，得到一筆軍費', effects: [{ do: 'gold', faction: 'oda', amount: 1000 }],
              lines: [['織田信長', '盟約這種東西，紙一張。你回去把城牆修高一點吧。'], ['德川家康', '……告辭。']] },
          ],
        },
        {
          id: 'ichiryo', title: '一領具足', scene: 'harvest',
          cond: { from: [1562, 5], alive: ['chosokabe'], owns: { chosokabe: ['岡豐'] }, general_faction: { 長宗我部元親: 'chosokabe' } },
          effects: [{ do: 'troops', city: '岡豐', unit: 'spear', amount: 7000 }, { do: 'loyalty', faction: 'chosokabe', amount: 5 }],
          lines: [['', '土佐的農夫下田時，總把長槍插在田埂上，槍上掛著一套鎧甲與草鞋。號角一響，丟下鋤頭就上戰場。'], ['長宗我部元親', '兵不在多，在於一聲令下就能到齊。']],
        },
        {
          id: 'mitsuya', title: '三支箭', scene: 'hall',
          cond: { from: [1562, 7], alive: ['mori'], general_faction: { 毛利元就: 'mori', 毛利隆元: 'mori', 吉川元春: 'mori', 小早川隆景: 'mori' } },
          effects: [{ do: 'loyalty_of', generals: ['毛利隆元', '吉川元春', '小早川隆景'], value: 100 }, { do: 'loyalty', faction: 'mori', amount: 5 }],
          lines: [['毛利元就', '一支箭，輕輕一折就斷。三支箭綁在一起，你們試試看。'], ['吉川元春', '……折不斷。'], ['毛利元就', '你們兄弟三人，就是這三支箭。'], ['', '這是後世流傳的故事；元就真正留下的，是一封長長的〈三子教訓狀〉。']],
        },
        {
          id: 'mikawa_ikki', title: '三河一向一揆', scene: 'night',
          cond: { from: [1563, 9], alive: ['tokugawa'], owns: { tokugawa: ['岡崎'] }, general_faction: { 德川家康: 'tokugawa' } },
          effects: [],
          chooser: 'tokugawa', aiChoice: 0,
          lines: [['', '三河的寺院與家康因徵糧起了衝突，信徒舉起草蓆做的旗幟，連不少家臣也站到了寺院那一邊。'], ['石川數正', '拿著刀對著我們的，昨天還一起吃飯啊……']],
          choices: [
            { label: '親自出陣鎮壓', desc: '損失一些兵力，家臣事後都得到寬恕', effects: [{ do: 'troops_scale', city: '岡崎', mult: 0.85 }, { do: 'loyalty', faction: 'tokugawa', amount: 6 }],
              lines: [['德川家康', '回來的人，既往不咎。'], ['', '半年後一揆平息。寬恕換來的，是日後最忠誠的三河武士。']] },
            { label: '退還糧食，與寺院和解', desc: '花費金與糧，保住兵力', effects: [{ do: 'gold', faction: 'tokugawa', amount: -500 }, { do: 'city_scale', city: '岡崎', field: 'food', mult: 0.7 }],
              lines: [['德川家康', '跟自己的百姓打仗，贏了也是輸。把糧食還回去。']] },
          ],
        },
        {
          id: 'hanbei', title: '十六人奪城', scene: 'castle',
          cond: { from: [1564, 2], alive: ['saito'], owns: { saito: ['稻葉山'] }, general_faction: { 竹中半兵衛: 'saito', 齋藤龍興: 'saito' } },
          effects: [{ do: 'loyalty', faction: 'saito', amount: -12 }, { do: 'troops_scale', city: '稻葉山', mult: 0.85 }, { do: 'leave', general: '竹中半兵衛' }],
          lines: [['', '竹中半兵衛藉口探病，把兵器藏在箱子裡，只帶十六個人，一夜之間奪下號稱難攻不落的稻葉山城。'], ['齋藤龍興', '你……你想要什麼！'],
            ['竹中半兵衛', '什麼也不要。只想讓主公知道，這座城有多容易丟。'], ['', '半年後他把城還給龍興，自己隱居山中。']],
        },
        {
          id: 'miyoshi_dies', title: '天下人之死', scene: 'hall',
          cond: { from: [1564, 7], alive: ['miyoshi'], general_faction: { 三好長慶: 'miyoshi' } },
          effects: [{ do: 'ruler_dies', faction: 'miyoshi' }, { do: 'loyalty', faction: 'miyoshi', amount: -10 }],
          lines: [['', '控制京都十餘年的三好長慶，在接連失去弟弟與兒子之後病逝於飯盛山城。'], ['松永久秀', '樹倒了。接下來，就看誰撿得到最粗的樹枝。']],
        },
        {
          id: 'hanbei_join', title: '栗原山的草庵', scene: 'cottage',
          cond: { from: [1564, 10], alive: ['oda'], general_free: ['竹中半兵衛'], general_faction: { 羽柴秀吉: 'oda' }, chance: 0.3 },
          effects: [{ do: 'join', general: '竹中半兵衛', faction: 'oda' }],
          lines: [['羽柴秀吉', '（在雪中站了大半天）在下木下藤吉郎！先生不出來，我就在這裡站到開春！'], ['竹中半兵衛', '……進來喝碗熱湯吧。'], ['竹中半兵衛', '信長公的為人我不敢說。但替你出主意，似乎很有意思。']],
        },
        {
          id: 'eiroku', title: '永祿之變', scene: 'night',
          cond: { from: [1565, 5], alive: ['ashikaga', 'miyoshi'], general_faction: { 足利義輝: 'ashikaga', 松永久秀: 'miyoshi' }, owns: { ashikaga: ['京都'] } },
          effects: [{ do: 'relation', a: 'ashikaga', b: 'miyoshi', state: 'war' }],
          chooser: 'ashikaga', aiChoice: 0,
          lines: [['', '五月十九日清晨，三好家的一萬兵馬以「參拜清水寺」為名進京，團團圍住二條御所。'], ['細川藤孝', '將軍，西門還沒被封死，現在走還來得及！']],
          choices: [
            { label: '拔刀死戰', desc: '依照史實：足利義輝戰死，由弟弟義昭繼承', effects: [{ do: 'ruler_dies', faction: 'ashikaga' }, { do: 'troops_scale', city: '京都', mult: 0.6 }],
              lines: [['足利義輝', '把家裡的名刀全拔出來，插在榻榻米上。砍鈍一把，就換一把。'], ['', '劍豪將軍力戰而死。遁入佛門的弟弟義昭在細川藤孝護衛下脫逃，日後遇見了織田信長。']] },
            { label: '從西門突圍', desc: '改變歷史：將軍活著，但京都人心渙散', effects: [{ do: 'troops_scale', city: '京都', mult: 0.5 }, { do: 'city_scale', city: '京都', field: 'commerce', mult: 0.8 }],
              lines: [['足利義輝', '……留得性命，才能重整幕府。藤孝，帶路！']] },
          ],
        },
        {
          id: 'shikanosuke', title: '七難八苦', scene: 'night',
          cond: { from: [1565, 8], alive: ['amago'], general_faction: { 山中鹿介: 'amago' }, owns: { amago: ['月山富田'] } },
          effects: [{ do: 'loyalty_of', generals: ['山中鹿介'], value: 100 }, { do: 'troops', city: '月山富田', unit: 'spear', amount: 6000 }],
          lines: [['山中鹿介', '（對著山頂的三日月合掌）願上天賜我七難八苦——只要能讓尼子家再興。']],
        },
        {
          id: 'sunomata', title: '墨俁築城', scene: 'river',
          cond: { from: [1566, 9], alive: ['oda', 'saito'], general_faction: { 羽柴秀吉: 'oda' }, owns: { oda: ['清洲'], saito: ['稻葉山'] } },
          effects: [{ do: 'city_scale', city: '稻葉山', field: 'defense', mult: 0.7 }, { do: 'troops', city: '清洲', unit: 'xbow', amount: 6000 }],
          lines: [['織田信長', '墨俁是美濃的門口。佐久間、柴田都沒築成，還有誰敢去？'], ['羽柴秀吉', '交給猴子我！木頭先在上游砍好、鑿好，順著河漂下來，到了就能拼。'], ['', '傳說中，一座城寨就這樣幾天之內出現在齋藤軍的眼前。']],
        },
        {
          id: 'tenkafubu', title: '天下布武', scene: 'castle',
          cond: { from: [1567, 8], alive: ['oda'], owns: { oda: ['稻葉山', '清洲'] }, general_faction: { 織田信長: 'oda' } },
          effects: [{ do: 'gold', faction: 'oda', amount: 1500 }, { do: 'loyalty', faction: 'oda', amount: 6 }, { do: 'city_add', city: '稻葉山', field: 'commerce', amount: 120 }, { do: 'rename', city: '稻葉山', name: '岐阜' }],
          lines: [['', '信長把居城遷到稻葉山，取周文王「鳳鳴岐山」的典故，改名岐阜。'], ['織田信長', '樂市樂座，誰都可以來做生意。還有，刻一顆新印章。'], ['丹羽長秀', '印文要刻什麼？'], ['織田信長', '天下布武。']],
        },
      ],
    },
  ].concat(TK.SCN || []);

  function build(d) {
    const owner = {};
    const cities = D.cities.map((c0) => {
      const c = JSON.parse(JSON.stringify(c0));
      const o = d.cities[c.id];
      c.owner = o ? o[0] : null;
      c.troops = o ? o[1] : 6000;
      if (o && o[2]) Object.assign(c, o[2]);
      if (d.names && d.names[c.id]) c.name = d.names[c.id]; // 後來改過名的城
      c.smith = D.SMITHS.concat(d.smiths || []).includes(c.id); // 能不能徵鐵砲足輕
      if (c.owner && (d.share || {})[c.owner]) c.share = d.share[c.owner];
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
    for (const [n, city] of Object.entries(d.kings || {})) {
      const g = generals.find((x) => x.name === n);
      if (!g || owner[city] !== g.faction) throw new Error(`劇本 ${d.title}：${n} 不能封於 ${city}`);
      g.king = city;
    }
    const factions = d.factions.map(([id, name, ruler, ...heirs]) => {
      const r = generals.find((g) => g.name === ruler);
      if (!r || r.faction !== id) throw new Error(`劇本 ${d.title}：${name} 的君主 ${ruler} 不在勢力中`);
      r.ruler = true;
      r.loyalty = 100;
      const st = (d.strategists || {})[id];
      return { id, name: `${name}`, ruler, color: COL[id], heirs, strategist: st || null };
    });
    for (const f of factions) if (!cities.some((c) => c.owner === f.id)) throw new Error(`劇本 ${d.title}：${f.name} 沒有城`);
    // sides：東西兩軍之類的陣營，同陣營結盟、不同陣營交戰；relations 可再個別覆寫
    const rel = [];
    (d.sides || []).forEach((a, i) => a.forEach((x, k) => {
      for (const y of a.slice(k + 1)) rel.push([x, y, 'alliance', d.sideMonths || 24]);
      for (const b of d.sides.slice(i + 1)) for (const y of b) rel.push([x, y, 'war']);
    }));
    return { id: d.id, tag: d.tag, title: d.title, year: d.year, month: d.month, desc: d.desc, aptitude: D.aptitude,
      factions, cities, roads: D.roads, generals, relations: rel.concat(d.relations || []), events: (d.events || []).map((e) => Object.assign({ historical: true }, e)) };
  }

  TK.SCENARIOS = DEFS.map(build);
  TK.SCENARIO = TK.SCENARIOS[0];
  TK.scenarioById = (id) => TK.SCENARIOS.find((s) => s.id === id) || TK.SCENARIOS[0];
})(globalThis.TK = globalThis.TK || {});
