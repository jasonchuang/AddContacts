/* 蒙古帝國的歷史事件。史實依《元朝秘史》《元史》《聖武親征錄》《史集》；各書年份與細節不一時，採《元朝秘史》的說法並盡量註明。
 * 戰爭中的屠殺與處決如實寫出，不美化也不做成玩家的指令。對白為本作創作。 */
(function (TK) {
  'use strict';
  const N = '';
  const lose = (faction, city, ratio) => ({ do: 'lose', faction, city, ratio }), morale = (faction, mult) => ({ do: 'morale', faction, mult }), arrive = (faction, general, city) => ({ do: 'arrive', faction, general, city }), defect = (faction, general, from) => ({ do: 'defect', faction, general, from });
  const riders = { cav: 0.85, inf: 0.15 }, troops = (faction, city, amount, mix) => ({ do: 'troops', faction, city, amount, mix: mix || riders }), gold = (faction, amount) => ({ do: 'gold', faction, amount }), renown = (faction, amount) => ({ do: 'rule', call: 'renownAdd', faction, amount }), order = (faction, amount) => ({ do: 'order', faction, amount });

  TK.EVENTS_1189 = [
    { id: 'khan', title: '推舉鐵木真', scene: 'steppe', cond: { from: [1189, 4], until: [1189, 6] },
      lines: [['博爾朮', '我們推你為汗。打仗時我們衝在前頭，搶來的好馬先給你；若是違了令，就把我們丟在沒有主人的地方。'], ['鐵木真', '你們在我只有影子作伴的時候來到我身邊。這句話，我記著。'], ['札木合', '讓他當吧。替我傳句話：你們當初為什麼不趁我們還在一起的時候推舉他呢？']] },
    { id: 'wings', title: '十三翼之戰', scene: 'valley', cond: { from: [1190, 4], until: [1192, 12], fighting: ['mongol', 'jadaran'], active: ['紿察兒'] }, chooser: 'mongol', aiChoice: 0,
      effects: [{ do: 'die', general: '紿察兒' }],
      lines: [[N, '札木合的弟弟紿察兒搶走鐵木真部下的馬群，被追上來的馬主一箭射死。札木合集合十三個部，號稱三萬人，翻山而來。'], ['木惕客', '（連夜派人）他們已經過了阿剌兀惕山，快起來！'], ['鐵木真', '把人分成十三個營圈。母親帶一個，我帶一個，其他的各隨首領。'], ['博爾朮', '他們人多。要在原野上硬拚，還是退進斡難河邊的哲列捏峽谷？']],
      choices: [
        { label: '退進峽谷，保住部眾', desc: '桑沽兒河損兵 15%，眾望 +16；兀魯兀、忙兀兩部來投（史實）', effects: [lose('mongol', '桑沽兒河', 0.15), renown('mongol', 16), renown('jadaran', -12), defect('mongol', '主兒扯歹', 'jadaran'), defect('mongol', '畏答兒', 'jadaran'), arrive('mongol', '蒙力克'), troops('mongol', '曲雕阿蘭', 5000)],
          lines: [['札木合', '他逃進峽谷了。把抓到的人帶上來。'], [N, '札木合用七十口大鍋處死俘虜，又砍下捏兀歹部首領的頭拖在馬尾上。看見這一幕的人，一個接一個離開了他。'], ['主兒扯歹', '打贏的是他，可是跟著他的人心都冷了。兀魯兀部願意跟你走。'], ['畏答兒', '忙兀部也來了。']] },
        { label: '在原野上決戰', desc: '雙方各損兵 30%；部眾不會來投', effects: [lose('mongol', '桑沽兒河', 0.3), lose('mongol', '曲雕阿蘭', 0.3), lose('jadaran', '豁兒豁納', 0.3), lose('jadaran', '海剌兒', 0.3), renown('mongol', 4), arrive('mongol', '蒙力克')],
          lines: [['合撒兒', '我的箭袋空了三次。'], [N, '兩邊從日出打到日落，誰也沒有退。草原上多了許多失去父親的帳篷。']] },
      ] },
    { id: 'subutai', title: '鐵匠的兒子', scene: 'camp', cond: { from: [1192, 4], until: [1198, 12], fighting: ['mongol'], active: ['者勒蔑'] }, effects: [arrive('mongol', '速不台')],
      lines: [['者勒蔑', '這是我弟弟，叫速不台。讓他看守帳門吧。'], ['速不台', '我願像鼴鼠一樣替你收著東西，像烏鴉一樣替你搬回散落的，像蓋氈一樣替你擋風。']] },
    { id: 'ulja', title: '斡里札河', scene: 'river', cond: { from: [1196, 4], until: [1196, 12], fighting: ['tatar'], neutral: ['jin'] }, effects: [lose('tatar', '捕魚兒海', 0.35), lose('tatar', '闊連海子', 0.35), gold('mongol', 500), gold('kereit', 700), renown('mongol', 5), renown('kereit', 5), arrive('mongol', '失吉忽禿忽')],
      lines: [['完顏襄', '塔塔兒背約劫掠，被我軍一路趕到斡里札河。誰能堵住他們的退路，朝廷自有封賞。'], ['鐵木真', '塔塔兒人毒死了我父親。機會自己送上門了，去請王罕一起來。'], [N, '兩面夾擊之下，蔑兀真笑里徒兵敗身亡。金朝封脫斡鄰為王，從此人們稱他王罕；鐵木真得到「札兀惕忽里」的官號。'], ['訶額侖', '營地裡撿到一個戴金環的小男孩？抱來給我，就當是第六個兒子。']] },
    { id: 'ulja_death', title: '塔塔兒換了首領', historical: true, scene: 'camp', cond: { after: ['ulja'], until: [1197, 12], fighting: ['tatar'], active: ['蔑兀真笑里徒', '札鄰不合'], not_player: 'tatar' }, effects: [{ do: 'ruler', faction: 'tatar', heir: '札鄰不合', status: 'dead', why: '蔑兀真笑里徒死於斡里札河，札鄰不合收攏塔塔兒的殘部。' }],
      lines: [['札鄰不合', '金朝人走了，可是乞顏部的人還在。把散開的營地都叫回來。']] },
    { id: 'jurkin', title: '門限裡的奴僕', scene: 'camp', cond: { from: [1197, 1], until: [1200, 12], fighting: ['mongol'] }, effects: [arrive('mongol', '木華黎'), arrive('mongol', '博爾忽'), renown('mongol', 3)],
      lines: [[N, '同族的主兒乞部趁鐵木真出征，搶了他的老營。鐵木真回師，處死了兩位首領，把他們的百姓收歸己有。'], ['木華黎', '父親把我留在您的門限裡。若是離開，就挑斷我的腳筋。'], ['訶額侖', '他們又撿回一個孩子，叫博爾忽。我白天是他的眼睛，晚上是他的耳朵。']] },
    { id: 'baidarag', title: '夜裡的營火', scene: 'night', cond: { from: [1199, 1], until: [1200, 12], fighting: ['mongol', 'kereit', 'naiman'], active: ['可克薛兀'] }, chooser: 'mongol', aiChoice: 0,
      lines: [[N, '王罕與鐵木真一起攻打乃蠻，在杭海山口遇上了可克薛兀。兩軍約好天亮再戰。半夜，王罕的營地裡火光通明，人卻已經悄悄走光了。'], ['札木合', '（在王罕耳邊）鐵木真早就和乃蠻有來往。我是常在的白翎雀，他是會飛走的告天雀啊。'], [N, '可克薛兀沒有追鐵木真，反而追上王罕，擄走了他一半的百姓與糧食。王罕派人來求援。']],
      choices: [
        { label: '派四傑去救他', desc: '克烈只損兵 15%；眾望 +8（史實）', effects: [lose('kereit', '回鶻故城', 0.15), lose('naiman', '塔米兒河', 0.2), renown('mongol', 8), lose('mongol', '桑沽兒河', 0.05)],
          lines: [['博爾朮', '您的家當，我們都奪回來了。'], ['王罕', '也速該救過我一次，他的兒子又救了我一次。我老了，將來誰來管這些百姓呢？讓鐵木真也當我的兒子吧。'], ['桑昆', '（低聲）父親又說這種話。']] },
        { label: '他先丟下我們的', desc: '克烈損兵 35%；眾望 -6', effects: [lose('kereit', '回鶻故城', 0.35), lose('kereit', '黑林', 0.2), renown('mongol', -6)],
          lines: [['鐵木真', '把我當成燒飯時多餘的東西丟在那裡，現在又來找我？'], [N, '王罕獨力逃回黑林。這件事，兩邊都沒有忘記。']] },
      ] },
    { id: 'gurkhan', title: '十一部的古兒汗', scene: 'kurultai', cond: { from: [1201, 1], until: [1202, 6], fighting: ['jadaran', 'mongol'] }, effects: [troops('jadaran', '海剌兒', 7000), troops('jadaran', '豁兒豁納', 4000), morale('jadaran', 1.05), renown('jadaran', 8)],
      lines: [[N, '合答斤、撒勒只兀惕、塔塔兒、蔑兒乞、泰赤烏等十一部在刊河洲聚會，斬馬立誓，推札木合為「古兒汗」，意思是眾人之汗。'], ['札木合', '誰洩漏了誓言，就像這河岸一樣崩塌，像這樹枝一樣折斷。'], ['鐵木真', '有人連夜來報信了。看來崩塌的河岸不止一處。']] },
    { id: 'koyiten', title: '闊亦田的風雪', scene: 'storm', cond: { after: ['gurkhan'], later: ['gurkhan'], from: [1201, 7], until: [1203, 3], fighting: ['jadaran', 'mongol', 'kereit'] }, effects: [lose('jadaran', '海剌兒', 0.3), lose('jadaran', '豁兒豁納', 0.2), lose('tayichiud', '斡難河曲', 0.25), renown('jadaran', -14), morale('jadaran', 0.94)],
      lines: [[N, '乃蠻的不亦魯黑汗與斡亦剌的忽都合別乞會用札答石召喚風雨。大雪來了，卻迎面吹回他們自己的陣地。'], ['忽都合別乞', '上天不要我們了！'], [N, '聯軍人馬墜入溝壑，各自逃散。札木合撤退時，順手搶了推舉他為汗的那些部眾。']] },
    { id: 'jebe', title: '射馬的人', scene: 'camp', cond: { from: [1200, 7], until: [1204, 12], fighting: ['mongol'], active: ['者別'] }, effects: [defect('mongol', '者別', 'tayichiud'), defect('mongol', '赤老溫', 'tayichiud'), defect('mongol', '鎖兒罕失剌', 'tayichiud'), renown('mongol', 5)],
      lines: [['鐵木真', '那天從山嶺上射斷我黃馬頸骨的，是誰？'], ['者別', '是我。大汗要殺，不過弄髒巴掌大的一塊地；若是饒我，我願為您把深水截斷，把堅石衝碎。'], ['鐵木真', '敵人總是隱瞞自己做過的事，這個人卻不隱瞞，可以作伴。你以後就叫者別，做我的箭。'], ['鎖兒罕失剌', '我們一家也來了。當年藏在羊毛車裡的孩子，長這麼大了。']] },
    { id: 'tatar_end', title: '塔塔兒的覆亡', scene: 'river', cond: { from: [1202, 7], until: [1206, 12], gone: ['tatar'], fighting: ['mongol'] }, effects: [morale('mongol', 1.03), order('mongol', -3)],
      lines: [[N, '出征前鐵木真下令：打勝之前誰都不許停下來搶東西，戰利品由大家一起分。違令的三位親族，搶來的馬群全被沒收。'], [N, '戰後的會議決定為父祖報仇，身高超過車轄的塔塔兒男子都被處死，婦女與孩子分給各營。消息走漏後，塔塔兒人死守營寨，雙方又死傷許多人。'], ['別勒古台', '是我說溜了嘴。'], ['鐵木真', '以後商量大事，你就在外面管爭吵和偷竊的案子吧。']] },
    { id: 'break', title: '王罕的抉擇', scene: 'camp', cond: { from: [1203, 1], until: [1204, 12], fighting: ['kereit', 'mongol'], active: ['桑昆', '王罕'], not_flags: ['oath'] }, chooser: 'kereit', aiChoice: 0,
      lines: [['鐵木真', '（託使者）請把妹妹嫁給我的兒子朮赤，我們親上加親。'], ['桑昆', '我們的人去他家，只能站在門後；他們的人來我家，卻坐在正位。這門親不結。'], ['札木合', '他名義上叫您父親，心裡卻在和乃蠻往來。您若不先動手，將來這百姓未必由桑昆來管。'], ['王罕', '他救過我的命……我鬍子都白了，只想好好安睡。你們不肯聽嗎？']],
      choices: [
        { label: '依了桑昆', desc: '與鐵木真決裂，轉而加入札木合聯盟；突襲合蘭真沙陀（史實）', effects: [{ do: 'flag', name: 'break' }, { do: 'join_war', faction: 'kereit', side: 'B', force: true, why: '王罕與鐵木真決裂' }, lose('mongol', '桑沽兒河', 0.3), lose('mongol', '曲雕阿蘭', 0.25), lose('kereit', '黑林', 0.12), renown('kereit', -8), renown('mongol', 4)],
          lines: [['王罕', '……你們做得到，就去做吧。'], [N, '假意答應的婚宴是個陷阱。兩個牧馬人連夜報信，鐵木真丟下帳篷東走，在合蘭真沙陀與克烈軍血戰一日。'], ['畏答兒', '我把大纛插到他們背後的山崗上。我若回不來，孩子請您照顧。'], [N, '桑昆臉上中箭，克烈軍才停了下來。博爾忽帶著頸部中箭的窩闊台最後回營，嘴角都是血。鐵木真看著他們，流下了眼淚。']] },
        { label: '守住誓約', desc: '仍與鐵木真同盟；桑昆不滿，民心 -5', effects: [{ do: 'flag', name: 'oath' }, order('kereit', -5), renown('kereit', 10)],
          lines: [['王罕', '我和他父親在黑林裡立過誓。有毒蛇挑撥，也要當面說清楚才能相信。'], ['桑昆', '（甩開帳門走了）'], [N, '札木合連夜離開了克烈的營地。史實中，王罕沒有做這個選擇。']] },
      ] },
    { id: 'baljuna', title: '班朱尼河的渾水', scene: 'lake', cond: { flags: ['break'], until: [1204, 6], fighting: ['mongol', 'kereit'], later: ['break'] }, effects: [morale('mongol', 1.08), renown('mongol', 8), defect('mongol', '鎮海', 'kereit'), troops('mongol', '桑沽兒河', 6000)],
      lines: [[N, '跟在鐵木真身邊的只剩下幾千人。他們退到班朱尼，河水幾乎乾了，只能從泥裡擠出水來喝。'], ['鐵木真', '若能成就大事，我與你們同甘共苦。違了這句話，就像這河水一樣。'], ['鎮海', '（捧起渾水喝下）我記住了。'], [N, '在場的人信的神各不相同，有蒙古人、克烈人、契丹人，也有遠來的穆斯林商人。後來，「同飲班朱尼水」成為最高的榮譽。']] },
    { id: 'jejeer', title: '金帳的宴會', scene: 'night', cond: { after: ['baljuna'], later: ['baljuna'], from: [1203, 7], until: [1204, 12], fighting: ['mongol', 'kereit'] }, chooser: 'mongol', aiChoice: 0,
      lines: [['合撒兒', '我的妻兒還在王罕手裡。讓我的人去說：我找不到哥哥的蹤影，枕著土塊看星星，只想回父親那裡去。'], ['者勒蔑', '王罕正搭起金帳擺宴，沒有防備。'], ['木華黎', '日夜不停地走，三天就能到。但是一去就不能回頭。']],
      choices: [
        { label: '用合撒兒詐降，連夜奔襲', desc: '黑林守軍損失 55%，者折額兒損失 40%；我軍桑沽兒河損兵 8%（史實）', effects: [lose('kereit', '黑林', 0.55), lose('kereit', '者折額兒', 0.4), lose('mongol', '桑沽兒河', 0.08), morale('kereit', 0.92), renown('mongol', 5)],
          lines: [[N, '大軍圍住了王罕的營地，打了三天三夜。'], ['合答黑', '我想讓正主走得遠些，才守到現在。要殺就殺吧。'], ['鐵木真', '不肯丟下主君的人，是好漢。留下他。'], [N, '克烈的主力在這一夜瓦解。']] },
        { label: '先休養人馬', desc: '桑沽兒河增兵 6000', effects: [troops('mongol', '桑沽兒河', 6000)], lines: [['鐵木真', '馬還瘦，人也還沒有回來。等草長高再說。'], [N, '王罕也趁這段時間，把散開的營地都收攏了。']] },
      ] },
    { id: 'ongkhan_end', title: '王罕之死', scene: 'river', cond: { gone: ['kereit'], flags: ['break'], fighting: ['mongol'] }, effects: [defect('mongol', '合答黑'), defect('mongol', '札合敢不'), renown('mongol', 5)],
      lines: [[N, '王罕逃到乃蠻的邊界，下馬喝水時被哨兵抓住。他說自己是王罕，哨兵不信，殺了他。'], ['古兒別速', '那是從前的老王啊。把他的頭拿來，若真是他，就該祭一祭。'], ['札合敢不', '我的女兒們嫁進了你家，我也來了。'], [N, '克烈的百姓被分散編入各部。札合敢不的女兒唆魯禾帖尼嫁給拖雷，後來是蒙哥、忽必烈、旭烈兀的母親。']] },
    { id: 'thousand', title: '千戶與怯薛', scene: 'kurultai', cond: { from: [1204, 1], until: [1205, 12], fighting: ['mongol', 'naiman'] }, effects: [morale('mongol', 1.06), troops('mongol', '曲雕阿蘭', 4000, { guard: 0.5, cav: 0.5 }), arrive('mongol', '朮赤')],
      lines: [['鐵木真', '從今天起，十人一個十戶，百人一個百戶，千人一個千戶。不分你是哪一部的人。'], ['木華黎', '再選八十個宿衛、七十個散班，日夜守在帳前。'], [N, '以部族為單位的舊軍隊，第一次照人數重新編排。']] },
    { id: 'naqu', title: '納忽崖', scene: 'mountain', cond: { after: ['thousand'], later: ['thousand'], from: [1204, 4], until: [1206, 6], fighting: ['mongol', 'naiman'], active: ['太陽汗'] }, effects: [morale('naiman', 0.92), lose('naiman', '塔米兒河', 0.35), lose('naiman', '按台山', 0.2), renown('mongol', 5), renown('naiman', -8)],
      lines: [[N, '蒙古軍人馬疲憊，便叫每個人夜裡點五堆火。乃蠻的哨兵回報：敵人的營火比星星還多。'], ['太陽汗', '那邊像狼趕羊群一樣衝過來的，是什麼人？'], ['札木合', '是我安答用人肉養大的四條狗：者別、忽必來、者勒蔑、速不台。後面像餓鷹一樣撲來的，就是他自己。'], [N, '太陽汗一步步往山上退。當天晚上，乃蠻人想從納忽崖上逃走，許多人墜下山谷。'], ['豁里速別赤', '你父親從不讓敵人看見後背。你怎麼怕成這樣？']] },
    { id: 'seal', title: '抱著印章的人', scene: 'camp', cond: { gone: ['naiman'], fighting: ['mongol'] }, effects: [defect('mongol', '塔塔統阿'), gold('mongol', 600)],
      lines: [['鐵木真', '乃蠻的土地百姓都是我的了，你抱著這東西要去哪裡？'], ['塔塔統阿', '這是臣的職責，想找到舊主交還給他。'], ['鐵木真', '忠孝之人。這印章是做什麼用的？'], ['塔塔統阿', '收支錢糧、任用人才，每件事都以它為憑信。'], [N, '從這一天起，蒙古語有了文字。']] },
    { id: 'anda', title: '最後的安答', scene: 'winter', cond: { gone: ['jadaran'], fighting: ['mongol'], player: 'mongol' }, effects: [renown('mongol', 5)],
      lines: [[N, '札木合只剩五個隨從。他們趁他吃飯時把他綁起來，送到鐵木真面前。'], ['鐵木真', '抓自己主人的人，怎麼能留？在他面前把這些人殺了。安答，我們再像從前一樣，做車上的兩根轅吧。'], ['札木合', '天上只有一個太陽。我活著，你夜裡睡不安穩。讓我快些走，不要流血；把我的骨頭埋在高處，我會護佑你的子孫。'], [N, '鐵木真依他的意思，以貴族之禮安葬了他。這是《元朝秘史》的說法；《史集》則說他死得並不平靜。']] },
  ];
  TK.EVENT_LIB = TK.EVENTS_1189;
})(globalThis.TK = globalThis.TK || {});
