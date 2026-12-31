/* 蒙古帝國劇本：1189 統一草原。兵力為本作自行設定；草原劇本一回合是一季（step: 3）。 */
(function (TK) {
  'use strict';
  TK.COLORS = {
    mongol: '#2f6aa0', kereit: '#7a3f8a', jadaran: '#a83a32', tayichiud: '#77773a', tatar: '#c07a28', merkit: '#3f7f78', naiman: '#46589c',
    onggirat: '#b8567a', ongut: '#5c8f52', oirat: '#5a8a3a', jin: '#b08d2a', xia: '#8a64a8', uighur: '#2f8a8a',
  };
  const F = (id, name, side, ruler, o) => ({ [id]: [name, side, ruler, Object.assign({ core: [] }, o)] });
  const rider = { cav: 0.82, inf: 0.18, guard: 0 }, kingly = { cav: 0.74, inf: 0.16, guard: 0.1 }, foot = { inf: 0.62, cav: 0.18, guard: 0.2 };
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
  ];
})(globalThis.TK = globalThis.TK || {});
