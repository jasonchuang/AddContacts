/* 蒙古帝國劇本：1189 統一草原。兵力為本作自行設定；草原劇本一回合是一季（step: 3）。 */
(function (TK) {
  'use strict';
  TK.COLORS = {
    mongol: '#2f6aa0', kereit: '#7a3f8a', jadaran: '#a83a32', tayichiud: '#77773a', tatar: '#c07a28', merkit: '#3f7f78', naiman: '#46589c',
    song: '#a5423a', kidan: '#6a7f3a', hawar: '#2f8a5a', qarluq: '#c07a28', kipchak: '#8a6f2f', georgia: '#a83a5a',
    bulgar: '#2f8a6a', ryazan: '#8a4f8a', vladimir: '#a83a32', novgorod: '#4a6fae', chernigov: '#b06a3a', galicia: '#c09a28', poland: '#b8486a', hungary: '#3f7f4a', bohemia: '#7a6aa8', austria: '#8a8a80',
    armenia: '#b06a3a', rum: '#4a8a9a', mosul: '#8a8a4a', ismaili: '#5a8a3a', abbasid: '#3a3a3a', syria: '#c09a28', mamluk: '#b0862a', antioch: '#5a6aa8', acre: '#a84a4a', dali: '#4a8a7a', annam: '#c0603a',
    onggirat: '#b8567a', ongut: '#5c8f52', oirat: '#5a8a3a', jin: '#b08d2a', xia: '#8a64a8', uighur: '#2f8a8a',
  };
  const F = (id, name, side, ruler, o) => ({ [id]: [name, side, ruler, Object.assign({ core: [] }, o)] });
  const rider = { cav: 0.82, inf: 0.18, guard: 0 }, kingly = { cav: 0.74, inf: 0.16, guard: 0.1 }, foot = { inf: 0.62, cav: 0.18, guard: 0.2 };
  const army = { cav: 0.7, inf: 0.16, guard: 0.14 }, nomad = { cav: 0.85, inf: 0.15, guard: 0 }, fort = { inf: 0.68, cav: 0.16, guard: 0.13, art: 0.03 }, knight = { inf: 0.6, cav: 0.08, guard: 0.32 };
  const river = { inf: 0.6, cav: 0.08, guard: 0.08, art: 0.04, navy: 0.2 };
  TK.DEFS = [
    {
      id: '1189', map: 'steppe', title: '統一草原', year: 1189, month: 4, limit: [1206, 12], step: 3, tag: '鐵木真的崛起・從十三翼到斡難河大會', sides: { A: '乞顏與克烈', B: '札木合聯盟' },
      mix: { mongol: rider, kereit: kingly, jadaran: rider, tayichiud: rider, tatar: rider, merkit: rider, naiman: kingly, onggirat: rider, oirat: rider, ongut: foot, jin: foot, xia: foot, uighur: foot },
      desc: '草原上的部族彼此搶馬、搶人、結仇，仇恨一代傳一代。1189 年，曾經被族人拋棄的鐵木真被推為乞顏部的汗，三次與他結為兄弟的札木合則在一旁冷眼看著。東邊有塔塔兒，北邊有蔑兒乞，西邊的乃蠻最強大，而他唯一的靠山，是父親的老朋友王罕。',
      factions: Object.assign({}, F('mongol', '蒙古', 'A', '鐵木真', { core: ['桑沽兒河'], major: true, hard: 3, quitTo: '各自散去', quit: '蒙古部的部眾失去了首領，各自投奔新的主人。' }), F('kereit', '克烈', 'A', '王罕', { core: ['黑林'], major: true, hard: 2, quitTo: '歸附勝利者', quit: '黑林的金帳易主，克烈部的百姓被分給各部。' }),
        F('jadaran', '札答蘭', 'B', '札木合', { core: ['豁兒豁納'], major: true, hard: 3, quitTo: '各自散去', quit: '札木合的聯盟瓦解，他帶著幾個隨從逃進了山裡。' }), F('naiman', '乃蠻', 'B', '太陽汗', { core: ['按台山'], major: true, hard: 2, quitTo: '歸附勝利者', quit: '乃蠻的汗庭覆亡，殘部翻過阿爾泰山向西逃去。' }),
        F('tayichiud', '泰赤烏', 'B', '塔兒忽台', { core: ['斡難河曲'], hard: 5, quit: '泰赤烏部潰散，屬民各自尋找新的首領。' }), F('tatar', '塔塔兒', 'B', '蔑兀真笑里徒', { core: ['捕魚兒海'], hard: 4, quit: '塔塔兒各部瓦解，倖存的人被分散到各營。' }), F('merkit', '蔑兒乞', 'B', '脫黑脫阿', { core: ['不兀剌川'], hard: 4, quit: '蔑兒乞部離開薛涼格河，殘部遠走西方。' }),
        F('onggirat', '弘吉剌', null, '德薛禪', { core: ['答兒海子'], lean: 'A' }), F('ongut', '汪古', null, '阿剌兀思', { core: ['淨州'], lean: 'A' }), F('oirat', '斡亦剌', null, '忽都合別乞', { core: ['失黑失惕'], lean: 'B' }), F('jin', '金', null, '完顏襄', { core: ['桓州'] }), F('xia', '西夏', null, '嵬名令公', { core: ['黑水城'] }), F('uighur', '高昌回鶻', null, '巴而朮', { core: ['北庭'] })),
      cities: {
        mongol: '不兒罕山:9000 桑沽兒河:15000 曲雕阿蘭:9000', kereit: '黑林:20000 回鶻故城:13000 杭海嶺:9000 汪吉河:8000 者折額兒:8000',
        jadaran: '豁兒豁納:17000 額爾古涅:9000 犍河:6000 海剌兒:10000', tayichiud: '斡難河曲:12000 迭里溫:8000 班朱尼:5000', tatar: '捕魚兒海:14000 闊連海子:9000 答蘭捏木:8000 兀勒灰河:9000', merkit: '不兀剌川:12000 薛涼格河:9000 巴兒忽真:5000',
        naiman: '按台山:18000 塔米兒河:14000 匝盆河:8000 兀魯塔:9000 橫相乙兒:7000 黑辛八石:8000 也兒的石:8000 霍博:7000',
        onggirat: '答兒海子:14000', ongut: '淨州:12000', oirat: '失黑失惕:11000', jin: '桓州:24000 臨潢府:24000', xia: '黑水城:15000', uighur: '北庭:14000',
      },
      people: {
        mongol: { 桑沽兒河: '鐵木真 博爾朮 訶額侖 孛兒帖', 不兒罕山: '合撒兒 者勒蔑', 曲雕阿蘭: '別勒古台 忽必來' },
        kereit: { 黑林: '王罕 桑昆 必勒格 鎮海', 回鶻故城: '札合敢不', 汪吉河: '合答黑' },
        jadaran: { 豁兒豁納: '札木合 主兒扯歹 木惕客', 海剌兒: '紿察兒 畏答兒', 額爾古涅: '阿兒孩' },
        tayichiud: { 斡難河曲: '塔兒忽台 者別 赤老溫 鎖兒罕失剌', 迭里溫: '脫朵延 沆忽阿兀出' },
        tatar: { 捕魚兒海: '蔑兀真笑里徒', 闊連海子: '札鄰不合', 兀勒灰河: '也客扯連' }, merkit: { 不兀剌川: '脫黑脫阿 忽都', 薛涼格河: '答亦兒兀孫', 巴兒忽真: '合阿台' },
        naiman: { 按台山: '太陽汗 古兒別速 塔塔統阿 屈出律', 塔米兒河: '可克薛兀', 匝盆河: '豁里速別赤', 兀魯塔: '不亦魯黑汗' },
        onggirat: { 答兒海子: '德薛禪 按陳' }, ongut: { 淨州: '阿剌兀思' }, oirat: { 失黑失惕: '忽都合別乞' }, jin: { 桓州: '完顏襄' }, xia: { 黑水城: '嵬名令公' }, uighur: { 北庭: '巴而朮' },
      },
      waiting: '蒙力克 木華黎 博爾忽 速不台 失吉忽禿忽 朮赤',
      strategists: { mongol: '孛兒帖', kereit: '札合敢不', naiman: '可克薛兀' },
      halt: [[[1189, 4], [1198, 12], 'kereit', 'naiman'], [[1189, 4], [1190, 6], 'mongol', 'jadaran']],
      plan: [[1196, 4, 'kereit', '捕魚兒海 闊連海子'], [1196, 4, 'mongol', '闊連海子 捕魚兒海'], [1200, 4, 'mongol', '斡難河曲 迭里溫'], [1202, 4, 'mongol', '答蘭捏木 兀勒灰河 捕魚兒海'], [1203, 4, 'mongol', '黑林 者折額兒'], [1204, 4, 'mongol', '塔米兒河 按台山'], [1190, 1, 'jadaran', '斡難河曲 桑沽兒河']],
      get events() { return TK.EVENTS_1189; },
    },
    {
      id: '1211', map: 'jin', title: '攻金', year: 1211, month: 2, limit: [1215, 12], tag: '野狐嶺・中都・貞祐南遷', sides: { A: '大蒙古國', B: '大金' },
      mix: { mongol: army, jin: fort, xia: fort, kidan: nomad, song: { inf: 0.7, cav: 0.1, guard: 0.05, navy: 0.15 } },
      desc: '草原統一了，大蒙古國的騎兵第一次集體轉向南方。金朝有百萬戶口、連綿的界壕和高大的城牆，但是新皇帝不得人心，邊境的契丹人與汪古人各有打算。騎兵能在野地上打垮任何軍隊，卻打不下一座像樣的城，除非先得到會造砲的工匠。',
      factions: Object.assign({}, F('mongol', '蒙古', 'A', '成吉思汗', { core: ['漠北大營'], major: true, hard: 2, quitTo: '退回漠北深處', quit: '大營失守，蒙古軍退回克魯倫河以北，數年之內無力南下。' }), F('jin', '金', 'B', '完顏永濟', { core: ['中都', '開封府'], major: true, hard: 3, quit: '兩座都城都已陷落，金朝的官員開城納降。' }),
        F('xia', '西夏', 'A', '李遵頊', { core: ['中興府'], hard: 3, quit: '西夏向金朝稱臣，退出了戰爭。' }), F('kidan', '契丹', null, '耶律留哥', { core: ['泰州'], lean: 'A' }), F('song', '南宋', null, '趙方', { core: ['襄陽府'] })),
      cities: {
        mongol: '漠北大營:52000 汪吉河:22000 魚兒泊:28000 淨州:14000', xia: '中興府:26000 夏州:14000 兀剌海:12000 西涼府:9000 甘州:9000', kidan: '泰州:14000', song: '襄陽府:30000 楚州:22000',
        jin: '桓州:14000 撫州:26000 宣德州:20000 居庸關:16000 中都:46000 西京:26000 東勝州:9000 臨潢府:10000 大定府:18000 平州:9000 咸平府:12000 遼陽府:16000 河間府:12000 真定府:14000 太原府:16000 平陽府:10000 潞州:8000 大名府:12000 濟南府:10000 益都府:14000 東平府:10000 開封府:30000 河南府:14000 京兆府:20000 延安府:14000 鳳翔府:14000 臨洮府:12000 徐州:14000',
      },
      people: {
        mongol: { 漠北大營: '成吉思汗 木華黎 拖雷 失吉忽禿忽', 魚兒泊: '合撒兒 者別', 汪吉河: '察合台 窩闊台 速不台', 淨州: '朮赤 阿剌兀思' }, xia: { 中興府: '李遵頊', 夏州: '嵬名令公' }, kidan: { 泰州: '耶律留哥' }, song: { 襄陽府: '趙方', 楚州: '崔與之' },
        jin: { 中都: '完顏永濟 徒單鎰 完顏承暉 耶律楚材 朮虎高琪', 撫州: '獨吉思忠 石抹明安', 宣德州: '完顏承裕 郭寶玉', 西京: '胡沙虎 劉伯林', 真定府: '完顏珣 史天倪', 平州: '完顏合達', 太原府: '抹撚盡忠' },
      },
      waiting: '苗道潤 武仙 張榮', strategists: { mongol: '木華黎', jin: '徒單鎰' },
      plan: [[1211, 2, 'mongol', '桓州 撫州 宣德州'], [1211, 9, 'mongol', '居庸關 中都 西京 東勝州'], [1213, 7, 'mongol', '居庸關 中都 河間府 真定府 太原府 濟南府'], [1214, 10, 'mongol', '中都 大定府 遼陽府'], [1211, 2, 'xia', '延安府 臨洮府']],
      guard: { 中都: 30000, 開封府: 20000 },
      get events() { return TK.EVENTS_1211; },
    },
    {
      id: '1219', map: 'khwarazm', title: '西征花剌子模', year: 1219, month: 9, limit: [1224, 6], tag: '訛答剌・撒馬爾罕・申河躍馬', sides: { A: '蒙古與哈剌魯', B: '花剌子模' },
      mix: { mongol: { cav: 0.62, inf: 0.12, guard: 0.14, art: 0.12 }, qarluq: nomad, hawar: { inf: 0.52, cav: 0.3, guard: 0.16, art: 0.02 }, kipchak: nomad, georgia: knight },
      desc: '四百五十人的商隊在訛答剌被當作間諜處死，前去理論的使者也被殺。成吉思汗登上不兒罕山祈禱三天三夜，隨後集合十萬大軍西行。花剌子模的摩訶末擁兵更多，卻不信任自己的將領，把軍隊分散在各座城裡。',
      factions: Object.assign({}, F('mongol', '蒙古', 'A', '成吉思汗', { core: ['也兒的石'], major: true, hard: 1, quitTo: '退回草原', quit: '也兒的石河邊的大營失守，西征軍東返。' }), F('hawar', '花剌子模', 'B', '摩訶末', { core: ['玉龍傑赤', '撒馬爾罕', '哥疾寧'], major: true, hard: 4, quit: '最後的都城陷落，花剌子模沙的旗幟不再升起。' }),
        F('qarluq', '哈剌魯', 'A', '阿兒思蘭汗', { core: ['海押立'], hard: 4 }), F('kipchak', '欽察', 'B', '忽灘', { core: ['欽察草原'], hard: 4, quit: '欽察各部拔營西去。' }), F('georgia', '谷兒只', null, '吉奧爾基', { core: ['第比利斯'] })),
      cities: {
        mongol: '也兒的石:60000 阿力麻里:30000 虎思斡耳朵:26000 可失哈兒:16000 忽炭:8000', qarluq: '海押立:14000',
        hawar: '訛答剌:24000 氈的:9000 養吉干:7000 察赤:10000 忽氈:9000 撒馬爾罕:52000 不花剌:26000 玉龍傑赤:46000 馬魯:16000 巴里黑:14000 範延:9000 八魯灣:6000 哥疾寧:24000 申河渡口:6000 也里:15000 你沙不兒:15000 禡拶答而:7000 剌夷:12000 哈馬丹:9000 桃里寺:14000 起兒漫:8000 伊斯法罕:12000',
        kipchak: '欽察草原:18000 康里牧地:14000', georgia: '第比利斯:26000 打耳班:8000',
      },
      people: {
        mongol: { 也兒的石: '成吉思汗 拖雷 耶律楚材 忽必來 張榮 博爾朮', 阿力麻里: '察合台 窩闊台 鎮海', 虎思斡耳朵: '朮赤 速不台 脫忽察兒 耶律阿海 牙剌瓦赤', 可失哈兒: '者別 曷思麥里 郭寶玉', 忽炭: '失吉忽禿忽 巴而朮' }, qarluq: { 海押立: '阿兒思蘭汗' },
        hawar: { 撒馬爾罕: '摩訶末', 玉龍傑赤: '禿兒罕可敦 忽馬兒 札蘭丁', 訛答剌: '海兒汗', 忽氈: '帖木兒滅里', 也里: '汗滅里', 哥疾寧: '阿黑剌黑' }, kipchak: { 欽察草原: '忽灘' }, georgia: { 第比利斯: '吉奧爾基' },
      },
      waiting: '', strategists: { mongol: '耶律楚材', hawar: '札蘭丁' },
      plan: [[1219, 9, 'mongol', '訛答剌 氈的 察赤 忽氈'], [1220, 2, 'mongol', '不花剌 撒馬爾罕'], [1220, 9, 'mongol', '玉龍傑赤 馬魯 你沙不兒 巴里黑'], [1221, 6, 'mongol', '範延 哥疾寧 申河渡口 也里']],
      guard: { 撒馬爾罕: 26000, 玉龍傑赤: 24000 },
      get events() { return TK.EVENTS_1219; },
    },
    {
      id: '1236', map: 'rus', title: '拔都西征', year: 1236, month: 9, limit: [1242, 4], tag: '羅斯諸國・列格尼卡・穆希', sides: { A: '長子西征軍', B: '東歐諸國' }, peace: [1240, 11],
      mix: { mongol: { cav: 0.64, inf: 0.1, guard: 0.15, art: 0.11 }, bulgar: fort, kipchak: nomad, ryazan: { inf: 0.62, cav: 0.1, guard: 0.28 }, vladimir: { inf: 0.62, cav: 0.1, guard: 0.28 }, novgorod: knight, chernigov: { inf: 0.62, cav: 0.1, guard: 0.28 }, galicia: { inf: 0.6, cav: 0.12, guard: 0.28 }, poland: knight, hungary: { inf: 0.5, cav: 0.2, guard: 0.3 }, bohemia: knight, austria: knight },
      desc: '窩闊台下令，各家的長子都要出征。拔都為主帥，七十歲還沒到的速不台為先鋒，大軍渡過押亦河。面前是伏爾加河上的商業城邦、欽察人的草原，還有彼此爭鬥了一百年的羅斯諸公。再往西，波蘭與匈牙利的君主們只聽說東方有災難，卻不知道那是什麼。',
      factions: Object.assign({}, F('mongol', '蒙古', 'A', '拔都', { core: ['押亦河'], major: true, hard: 1, quitTo: '東返', quit: '押亦河的大營失守，諸王各自帶兵東返。' }), F('vladimir', '弗拉基米爾', 'B', '尤里二世', { core: ['弗拉基米爾'], major: true, hard: 4, quit: '弗拉基米爾陷落，東北羅斯向拔都稱臣納貢。' }), F('hungary', '匈牙利', 'B', '貝拉四世', { core: ['佩斯'], major: true, calm: true, hard: 3, quit: '佩斯陷落，貝拉四世逃往海上的小島。' }),
        F('bulgar', '不里阿耳', 'B', '伊勒哈姆', { core: ['不里阿耳'], hard: 5 }), F('kipchak', '欽察', 'B', '八赤蠻', { core: ['撒哈辛', '頓河草原', '第聶伯草原'], hard: 4, quit: '欽察草原的各部，有的歸順，有的逃往匈牙利。' }), F('ryazan', '梁贊', 'B', '英格瓦列維奇', { core: ['梁贊'], hard: 5 }), F('novgorod', '諾夫哥羅德', 'B', '亞歷山大', { core: ['諾夫哥羅德'], hard: 3, quit: '諾夫哥羅德同意納貢，城門沒有打開，也沒有被攻破。' }),
        F('chernigov', '切爾尼戈夫', 'B', '米哈伊爾', { core: ['切爾尼戈夫', '基輔'], hard: 4 }), F('galicia', '加利奇－沃倫', 'B', '丹尼洛', { core: ['加利奇', '沃倫'], calm: true, hard: 4 }), F('poland', '波蘭', 'B', '亨利二世', { core: ['克拉科夫', '列格尼卡'], calm: true, hard: 4 }),
        F('bohemia', '波西米亞', null, '瓦茨拉夫一世', { core: ['布拉格'], lean: 'B' }), F('austria', '奧地利', null, '腓特烈', { core: ['維也納'] })),
      cities: {
        mongol: '押亦河:120000', bulgar: '不里阿耳:18000 莫爾多瓦:6000', kipchak: '撒哈辛:16000 頓河草原:14000 第聶伯草原:14000 蘇達克:7000 馬加斯:10000', ryazan: '梁贊:14000', vladimir: '弗拉基米爾:24000 莫斯科:8000 特維爾:8000', novgorod: '諾夫哥羅德:20000',
        chernigov: '切爾尼戈夫:14000 科澤利斯克:5000 佩列亞斯拉夫:9000 基輔:16000', galicia: '加利奇:18000 沃倫:12000', poland: '克拉科夫:16000 桑多梅日:10000 列格尼卡:20000', hungary: '佩斯:36000 穆希:14000 瓦拉丁:12000 塞本:10000 斯普利特:8000', bohemia: '布拉格:30000', austria: '維也納:20000',
      },
      people: {
        mongol: { 押亦河: '拔都 速不台 蒙哥 貴由 斡兒答 昔班 拜答兒 合丹 兀良合台' }, bulgar: { 不里阿耳: '伊勒哈姆' }, kipchak: { 撒哈辛: '八赤蠻', 頓河草原: '忽灘' }, ryazan: { 梁贊: '英格瓦列維奇 科洛夫拉特' }, vladimir: { 弗拉基米爾: '尤里二世 雅羅斯拉夫' }, novgorod: { 諾夫哥羅德: '亞歷山大' },
        chernigov: { 切爾尼戈夫: '米哈伊爾' }, galicia: { 加利奇: '丹尼洛', 沃倫: '德米特里' }, poland: { 列格尼卡: '亨利二世', 克拉科夫: '弗瓦季米日', 桑多梅日: '博萊斯瓦夫五世' }, hungary: { 佩斯: '貝拉四世 科洛曼 烏格林' }, bohemia: { 布拉格: '瓦茨拉夫一世' }, austria: { 維也納: '腓特烈' },
      },
      waiting: '', strategists: { mongol: '速不台', vladimir: '雅羅斯拉夫', hungary: '烏格林' },
      plan: [[1236, 9, 'mongol', '不里阿耳 莫爾多瓦 撒哈辛'], [1237, 11, 'mongol', '梁贊 莫斯科 弗拉基米爾 特維爾'], [1238, 6, 'mongol', '科澤利斯克 頓河草原 馬加斯 第聶伯草原 蘇達克'], [1239, 3, 'mongol', '佩列亞斯拉夫 切爾尼戈夫 基輔'], [1240, 12, 'mongol', '沃倫 加利奇 桑多梅日 克拉科夫 列格尼卡 穆希 佩斯']],
      guard: { 押亦河: 26000 },
      get events() { return TK.EVENTS_1236; },
    },
    {
      id: '1256', map: 'persia', title: '旭烈兀西征', year: 1256, month: 1, limit: [1260, 12], tag: '阿剌模忒・報達・艾因札魯特', sides: { A: '旭烈兀西征軍', B: '西亞諸國' }, peace: [1257, 10],
      mix: { mongol: { cav: 0.58, inf: 0.12, guard: 0.15, art: 0.15 }, armenia: knight, georgia: knight, rum: fort, mosul: fort, ismaili: { inf: 0.9, cav: 0.08, guard: 0, art: 0.02 }, abbasid: { inf: 0.6, cav: 0.25, guard: 0.13, art: 0.02 }, syria: { inf: 0.48, cav: 0.3, guard: 0.2, art: 0.02 }, mamluk: { inf: 0.3, cav: 0.28, guard: 0.4, art: 0.02 }, antioch: knight, acre: knight },
      desc: '蒙哥把西方交給弟弟旭烈兀。沿途的草場提前兩年就禁止放牧，一千戶漢地砲手帶著弩砲與投石機隨軍西行。第一個目標是山頂上的亦思馬因諸堡，接著是報達的哈里發，再往後是敘利亞與埃及。各國的君主有的送來厚禮，有的送來戰書。',
      factions: Object.assign({}, F('mongol', '蒙古', 'A', '旭烈兀', { core: ['不花剌', '撒馬爾罕'], major: true, hard: 1, quitTo: '退回河中', quit: '河中失守，西征軍失去了後路。' }), F('mamluk', '馬穆魯克', 'B', '艾伊貝格', { core: ['開羅'], major: true, calm: true, hard: 2, quit: '開羅陷落，馬穆魯克的將領們各自散去。' }),
        F('abbasid', '阿拔斯', 'B', '謨斯塔辛', { core: ['報達'], major: true, calm: true, hard: 4, quit: '報達陷落，阿拔斯王朝的哈里發走出城門投降。' }), F('ismaili', '亦思馬因', 'B', '忽兒沙', { core: ['阿剌模忒'], hard: 5, quit: '教主下山投降，命令各地的城堡打開大門。' }), F('syria', '敘利亞', 'B', '納綏爾', { core: ['大馬士革', '阿勒坡'], calm: true, hard: 4 }),
        F('armenia', '小亞美尼亞', 'A', '海屯一世', { core: ['西斯'], hard: 4 }), F('georgia', '谷兒只', 'A', '大衛七世', { core: ['第比利斯'], hard: 4 }), F('rum', '羅姆', 'A', '凱考斯二世', { core: ['科尼亞'], hard: 4 }), F('mosul', '摩蘇爾', null, '盧盧', { core: ['摩蘇爾'], lean: 'A' }), F('antioch', '安條克', null, '博希蒙德', { core: ['安條克'], lean: 'A' }), F('acre', '阿卡', null, '塞爾吉訥', { core: ['阿卡'], lean: 'B' })),
      cities: {
        mongol: '不花剌:30000 撒馬爾罕:52000 馬魯:14000 徒思:16000 也里:10000 起兒漫:6000 設拉子:7000 伊斯法罕:8000 剌夷:12000 哈馬丹:18000 桃里寺:24000 蔑剌合:10000', armenia: '西斯:14000', georgia: '第比利斯:18000', rum: '科尼亞:14000 開塞利:9000 額兒哲魯木:8000', mosul: '摩蘇爾:14000', antioch: '安條克:10000', acre: '阿卡:16000',
        ismaili: '阿剌模忒:14000 吉兒都怯:7000 忽希斯坦:9000', abbasid: '報達:44000 巴士拉:9000', syria: '大馬士革:26000 阿勒坡:22000 哈蘭:7000 艾因札魯特:4000 加薩:9000', mamluk: '開羅:56000 杜姆亞特:14000 庫斯:9000',
      },
      people: {
        mongol: { 撒馬爾罕: '旭烈兀 阿八哈 脫古思可敦 志費尼', 徒思: '怯的不花 郭侃', 桃里寺: '拜住' }, armenia: { 西斯: '海屯一世' }, georgia: { 第比利斯: '大衛七世' }, rum: { 科尼亞: '凱考斯二世' }, mosul: { 摩蘇爾: '盧盧' }, antioch: { 安條克: '博希蒙德' }, acre: { 阿卡: '塞爾吉訥' },
        ismaili: { 阿剌模忒: '忽兒沙 納速剌丁', 忽希斯坦: '馬赫塔沙姆' }, abbasid: { 報達: '謨斯塔辛 伊本阿勒卡米 達瓦達爾' }, syria: { 大馬士革: '納綏爾 拜巴爾斯' }, mamluk: { 開羅: '艾伊貝格 忽都思' },
      },
      waiting: '', strategists: { mongol: '志費尼', abbasid: '伊本阿勒卡米', ismaili: '納速剌丁' },
      plan: [[1256, 1, 'mongol', '忽希斯坦 吉兒都怯 阿剌模忒'], [1257, 10, 'mongol', '報達 巴士拉'], [1259, 9, 'mongol', '哈蘭 阿勒坡 大馬士革 艾因札魯特 加薩'], [1260, 7, 'mamluk', '加薩 艾因札魯特 大馬士革']],
      guard: { 開羅: 26000, 報達: 20000 },
      get events() { return TK.EVENTS_1256; },
    },
    {
      id: '1268', map: 'song', title: '忽必烈滅宋', year: 1268, month: 9, limit: [1279, 3], step: 3, tag: '襄陽・臨安・崖山', sides: { A: '大元', B: '大宋' },
      names: { 昇龍: '昇龍' }, mix: { mongol: { cav: 0.42, inf: 0.32, guard: 0.13, art: 0.08, navy: 0.05 }, song: river, dali: fort, annam: river },
      desc: '忽必烈平定了弟弟的反叛，把目光轉向南方。宋朝守了三十多年的防線上，襄陽是長江的門戶。騎兵在水網與山城之間施展不開，降將劉整獻上一策：先造戰船，練水軍，圍住襄陽，不要急著攻。臨安城裡，賈似道把前線的壞消息都壓了下來。',
      factions: Object.assign({}, F('mongol', '元', 'A', '忽必烈', { core: ['大都', '上都'], major: true, hard: 2, quitTo: '退回漠北', quit: '兩座都城失守，忽必烈率部退回草原。' }), F('song', '南宋', 'B', '趙禥', { core: ['臨安', '福州', '廣州'], major: true, hard: 3, quit: '最後的行宮陷落，宋朝三百二十年的國祚結束。' }), F('dali', '大理', 'A', '段實', { core: ['大理'], hard: 4 }), F('annam', '安南', null, '陳國峻', { core: ['昇龍'], lean: 'B' })),
      cities: {
        mongol: '上都:20000 大都:46000 太原:14000 京兆:24000 洛陽:26000 開封:44000 益都:20000 徐州:16000 利州:14000 成都:16000', dali: '大理:24000', annam: '昇龍:30000',
        song: '襄陽:40000 郢州:20000 江陵:22000 鄂州:26000 淮安:20000 揚州:38000 廬州:20000 安慶:14000 建康:26000 常州:12000 臨安:40000 江州:10000 隆興:12000 慶元:9000 溫州:6000 福州:10000 泉州:10000 潮州:5000 贛州:9000 潭州:12000 靜江:12000 廣州:10000 崖山:3000 瓊州:4000 釣魚城:16000 重慶:24000 瀘州:10000 夔州:12000',
      },
      people: {
        mongol: { 大都: '忽必烈 劉秉忠 史天澤 郭守敬', 開封: '阿朮 劉整 阿里海牙 張弘範 郭侃', 益都: '董文炳', 京兆: '賽典赤 李恆' }, dali: { 大理: '段實' }, annam: { 昇龍: '陳國峻' },
        song: { 臨安: '趙禥 賈似道 謝道清 陳宜中 范文虎', 襄陽: '呂文煥 牛富', 揚州: '李庭芝 姜才 陸秀夫', 廬州: '夏貴', 鄂州: '張世傑', 建康: '汪立信', 潭州: '李芾', 靜江: '馬塈', 重慶: '張珏', 釣魚城: '王立', 泉州: '蒲壽庚' },
      },
      waiting: '伯顏 文天祥 張貴', strategists: { mongol: '劉秉忠', song: '李庭芝' },
      plan: [[1268, 9, 'mongol', '襄陽 郢州'], [1274, 6, 'mongol', '郢州 鄂州 江州 安慶 建康 常州 臨安'], [1276, 3, 'mongol', '揚州 潭州 靜江 福州 廣州 重慶 釣魚城'], [1278, 1, 'mongol', '崖山 潮州 瓊州']],
      halt: [[[1268, 9], [1274, 12], 'song', 'dali']],
      guard: { 襄陽: 24000, 揚州: 18000, 臨安: 18000 },
      get events() { return TK.EVENTS_1268; },
    },
  ];
})(globalThis.TK = globalThis.TK || {});
