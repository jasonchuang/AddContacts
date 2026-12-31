/* 俄羅斯帝國的歷史事件。史實依公開史料；戰爭與改革的代價如實寫出，語氣中性。對白為本作創作（史書有記載的名言除外）。 */
(function (TK) {
  'use strict';
  const N = '';
  const lose = (faction, city, ratio) => ({ do: 'lose', faction, city, ratio }), morale = (faction, mult) => ({ do: 'morale', faction, mult }), arrive = (faction, general, city) => ({ do: 'arrive', faction, general, city }), defect = (faction, general, from) => ({ do: 'defect', faction, general, from });
  const line = { inf: 0.7, cav: 0.18, art: 0.12 }, troops = (faction, city, amount, mix) => ({ do: 'troops', faction, city, amount, mix: mix || line }), gold = (faction, amount) => ({ do: 'gold', faction, amount }), order = (faction, amount) => ({ do: 'order', faction, amount });
  const ruler = (faction, heir, why, status) => ({ do: 'ruler', faction, heir, status: status || 'dead', why }), join = (faction, side, why, force) => ({ do: 'join_war', faction, side, why, force }), die = (general, status) => ({ do: 'die', general, status }), move = (from, to, generals) => ({ do: 'move', from, to, generals });
  const add = (city, field, amount) => ({ do: 'city_add', city, field, amount }), flag = (name) => ({ do: 'flag', name }), call = (name, more) => Object.assign({ do: 'rule', call: name }, more), will = (faction, amount) => call('willAdd', { faction, amount }), cede = (from, faction, cities, garrison, why) => ({ do: 'cede', from, faction, cities, garrison, why });

  // ---------- 大北方戰爭 ----------
  TK.EVENTS_1700 = [
    { id: 'pact', title: '三個鄰居的盟約', scene: 'court', cond: { from: [1700, 9], until: [1700, 11] },
      lines: [[N, '鄂圖曼的和約一送到莫斯科，隔天沙皇就對瑞典宣戰。同一個月，丹麥已經在瑞典軍登陸之後退出了戰爭。'], ['彼得一世', '三個人的約，還沒開打就剩兩個。'], ['戈洛溫', '陛下，我們的步兵有一半沒聽過槍聲。'], ['卡爾十二世', '（在雪橇上看地圖）先是丹麥，現在輪到沙皇。國王說過，從不打不義的仗，但也絕不中途停下。']] },
    { id: 'narva', title: '納爾瓦的風雪', scene: 'winter', cond: { from: [1700, 11], until: [1701, 2], fighting: ['russia', 'sweden'], owner: { 納爾瓦: 'sweden' } }, chooser: 'russia', aiChoice: 0,
      lines: [[N, '三萬多名俄軍圍著納爾瓦，陣地拉得很長。瑞典國王帶著不到一萬人，從雷瓦爾冒雪急行而來。'], ['克羅伊', '偵騎說，他們就在後面。陛下要去諾夫哥羅德催援軍，把指揮權交給我？我連士兵的話都聽不懂。'], ['彼得一世', '……我不在，也得守住。']],
      choices: [
        { label: '照原定部署圍城', desc: '諾夫哥羅德損兵 50%、普斯科夫損兵 20%，砲兵全失，軍心 -8%（史實）', effects: [lose('russia', '諾夫哥羅德', 0.5), lose('russia', '普斯科夫', 0.2), morale('russia', 0.92), morale('sweden', 1.05), die('克羅伊'), die('多爾戈魯科夫', 'away')],
          lines: [[N, '午後，大雪從西邊撲向俄軍的臉。瑞典人跟著雪一起衝了進來。騎兵游過河逃走，橋被人群壓斷。'], ['戈利岑', '近衛軍，用車圍起來，不許退！'], ['彼得一世', '我知道瑞典人會打敗我們很多次。但他們最後會教會我們怎麼打敗他們。']] },
        { label: '解圍後撤，保住軍隊', desc: '諾夫哥羅德損兵 15%；瑞典軍心 +8%，俄軍軍心 -3%', effects: [lose('russia', '諾夫哥羅德', 0.15), morale('sweden', 1.08), morale('russia', 0.97)],
          lines: [['布魯斯', '砲都拖得出來，只是丟了些馬車。'], [N, '歐洲各國的報紙嘲笑沙皇不戰而逃。沙皇把報紙收進抽屜，繼續練兵。']] },
      ] },
    { id: 'bells', title: '教堂的鐘', scene: 'court', cond: { from: [1701, 1], until: [1702, 3], after: ['narva'], fighting: ['russia'] }, chooser: 'russia', aiChoice: 0,
      lines: [['布魯斯', '一門重砲都不剩了。銅不夠，要等外國的船。'], ['彼得一世', '全國的教堂，每四口鐘交一口出來。'], ['戈洛溫', '老人們會說，敵基督坐上了王位。']],
      choices: [
        { label: '收鐘鑄砲', desc: '莫斯科得到砲兵 7000，全國民心 -6（史實）', effects: [troops('russia', '莫斯科', 7000, { art: 1 }), order('russia', -6)], lines: [[N, '一年之內鑄出兩百多門新砲，比納爾瓦丟掉的還多。莫斯科的早晨安靜了許多。']] },
        { label: '向商人借錢買銅', desc: '金 -900，得到砲兵 3500', effects: [gold('russia', -900), troops('russia', '莫斯科', 3500, { art: 1 })], lines: [['布魯斯', '慢一些，但鐘還會響。']] },
      ] },
    { id: 'choice', title: '往東，還是往南', scene: 'camp', cond: { from: [1701, 6], until: [1702, 6], fighting: ['sweden', 'poland'], active: ['卡爾十二世', '倫舍爾德'] }, chooser: 'sweden', aiChoice: 0,
      lines: [['倫舍爾德', '莫斯科的路是開的。俄國人剛被打垮。'], ['派珀', '背後還有奧古斯特。他今天簽和約，明天就會撕掉。'], ['卡爾十二世', '沙皇什麼時候都能打。先把那個不守信用的表哥從王位上拉下來。']],
      choices: [
        { label: '南下波蘭，廢掉奧古斯特', desc: '里加增兵 20000；波蘭米塔損兵 35%（史實）', effects: [troops('sweden', '里加', 20000, { inf: 0.6, cav: 0.3, guard: 0.1 }), lose('poland', '米塔', 0.35), move('sweden', '里加', ['卡爾十二世', '倫舍爾德', '派珀'])], lines: [[N, '瑞典軍渡過道加瓦河，用濕稻草的煙遮住渡船。國王在波蘭一待就是五年，沙皇得到了他最需要的東西：時間。']] },
        { label: '直取莫斯科', desc: '納爾瓦增兵 20000；俄國諾夫哥羅德、普斯科夫損兵 15%', effects: [troops('sweden', '納爾瓦', 20000, { inf: 0.6, cav: 0.3, guard: 0.1 }), lose('russia', '諾夫哥羅德', 0.15), lose('russia', '普斯科夫', 0.15), move('sweden', '納爾瓦', ['卡爾十二世', '倫舍爾德'])], lines: [['卡爾十二世', '趁他們的砲還沒鑄好。'], [N, '史實中，國王沒有選這條路。']] },
      ] },
    { id: 'marta', title: '元帥家的女僕', scene: 'camp', cond: { from: [1702, 9], until: [1704, 6], fighting: ['russia', 'sweden'], active: ['謝列梅捷夫', '緬什科夫'] }, effects: [arrive('russia', '葉卡捷琳娜'), arrive('russia', '鮑爾'), morale('russia', 1.03)],
      lines: [['謝列梅捷夫', '陛下，利夫蘭已經沒有東西可以燒了，也沒有牲口可以趕了。俘虜多得不知道該放在哪裡。'], [N, '利夫蘭的鄉村被有計畫地毀掉，好讓瑞典軍找不到糧食。俘虜中有一個叫瑪爾塔的女僕，後來遇見了沙皇。'], ['葉卡捷琳娜', '（扶住發病的沙皇）躺一會兒。國家不會在兩個鐘頭裡跑掉。']] },
    { id: 'noteburg', title: '這顆堅果很硬', scene: 'siege', cond: { from: [1702, 9], until: [1704, 9], fighting: ['russia', 'sweden'], owner: { 諾特堡: 'sweden' }, active: ['戈利岑'] }, effects: [lose('sweden', '諾特堡', 0.55), add('諾特堡', 'defense', -260), lose('sweden', '尼恩尚茨', 0.35), troops('russia', '拉多加', 14000, { inf: 0.6, art: 0.25, guard: 0.15 }), move('russia', '拉多加', ['戈利岑', '緬什科夫'])],
      lines: [['彼得一世', '傳令，撤下來。傷亡太大了。'], ['戈利岑', '回去告訴沙皇，我現在不屬於他，我屬於上帝。（把小船推離岸邊）'], [N, '十三個鐘頭後，守軍開城，帶著武器與軍旗離開。'], ['彼得一世', '這顆堅果很硬，不過，謝天謝地，總算愉快地咬開了。以後叫它什利謝利堡：鑰匙之城。']] },
    { id: 'petersburg', title: '在沼澤上', scene: 'harbor', cond: { from: [1703, 3], owner: { 尼恩尚茨: 'russia' }, fighting: ['russia'] }, chooser: 'russia', aiChoice: 0,
      lines: [['彼得一世', '（用刺刀割下兩條草皮，擺成十字）這裡要有一座城。'], ['緬什科夫', '這裡？一年有半年淹水，連石頭都沒有。'], ['彼得一世', '那就下令，全國不准再用石頭蓋房子，石頭都運到這裡來。']],
      choices: [
        { label: '建立聖彼得堡', desc: '尼恩尚茨改名聖彼得堡，成為根據地：工事、商業、人口上升，設兵工廠；金 -800，全國民心 -5（史實）', effects: [call('found'), gold('russia', -800), order('russia', -5), flag('petersburg')],
          lines: [[N, '每年徵調數萬名農民來打樁填土。他們住在窩棚裡，許多人死於寒冷、熱病與飢餓，確切的數字沒有人記下來。人們說，這座城蓋在骨頭上。'], ['緬什科夫', '第一艘荷蘭船進港了，載的是鹽和酒。'], ['彼得一世', '（親自去當領港員）免稅，給船長五百金幣！']] },
        { label: '只修一座砲台', desc: '工事 +200，沒有其他代價', effects: [add('尼恩尚茨', 'defense', 200)], lines: [['布魯斯', '夠用了。敵人的船進不來。'], [N, '河口只多了一座木造的砲台。冬天一到，風還是一樣大。']] },
      ] },
    { id: 'sultan', title: '近衛軍的鍋子', scene: 'court', cond: { from: [1703, 8], until: [1704, 6], active: ['穆斯塔法二世'] }, effects: [ruler('ottoman', '艾哈邁德三世', '伊斯坦堡兵變，穆斯塔法二世退位，弟弟艾哈邁德三世即位。', 'retired')],
      lines: [[N, '近衛軍把煮飯的大鍋翻過來，這是要造反的意思。'], ['艾哈邁德三世', '我會記得是誰扶我上來的，也會記得是怎麼扶的。']] },
    { id: 'altranstadt', title: '阿爾特蘭施泰特', scene: 'court', cond: { from: [1706, 9], until: [1707, 6], fighting: ['poland', 'sweden'], active: ['奧古斯特二世', '萊什琴斯基'] }, chooser: 'poland', aiChoice: 0,
      lines: [[N, '瑞典軍開進薩克森，每天要二十五萬塔勒的供養。'], ['弗萊明', '再打下去，德勒斯登連瓷器都要被搬走。'], ['奧古斯特二世', '他們要什麼？'], ['弗萊明', '王冠。還有帕特庫爾。']],
      choices: [
        { label: '交出王冠，退出戰爭', desc: '波蘭－薩克森暫時退出，帕特庫爾被引渡；瑞典得到金 1500（史實）', effects: [die('帕特庫爾'), gold('sweden', 1500), { do: 'truce', factions: ['poland'], restore: ['poland', 'sweden'] }, flag('stanislaw')], lines: [['萊什琴斯基', '（戴上王冠）它比看起來重。'], [N, '帕特庫爾被鎖在車輪上處死。沙皇現在只剩下自己一個人了。']] },
        { label: '帶著軍隊去和沙皇會合', desc: '德勒斯登損兵 45%；明斯克得到 12000 兵；軍心 -8%', effects: [lose('poland', '德勒斯登', 0.45), troops('poland', '明斯克', 12000), morale('poland', 0.92)], lines: [['奧古斯特二世', '薩克森可以再富起來。背叛盟友的名聲，洗不掉。'], [N, '史實中，他選了另一條路。']] },
      ] },
    { id: 'bulavin', title: '頓河的怒火', scene: 'steppe', cond: { from: [1707, 9], until: [1708, 9], fighting: ['russia'], active: ['布拉文'] }, effects: [die('布拉文'), lose('russia', '亞速', 0.3), lose('russia', '沃羅涅日', 0.35), add('沃羅涅日', 'order', -15), add('亞速', 'order', -10), order('russia', -3)],
      lines: [['布拉文', '逃來頓河的人，從來不交還！這是我們祖先的規矩。'], [N, '朝廷的軍官為了追捕逃亡農奴，燒村、割鼻、吊人。哥薩克殺了他們，起事一路蔓延到伏爾加河。鎮壓之後，木筏載著吊死的人順流而下。'], ['彼得一世', '偏偏在瑞典人來的時候。']] },
    { id: 'mazepa', title: '蓋特曼的抉擇', scene: 'steppe', cond: { from: [1708, 9], until: [1709, 5], fighting: ['russia', 'sweden', 'hetman'], active: ['馬澤帕', '奧爾利克'] }, chooser: 'hetman', aiChoice: 0,
      lines: [['馬澤帕', '我請沙皇派一萬人來守烏克蘭。他說，連十個人都派不出來。'], ['奧爾利克', '瑞典國王就在杰斯納河對岸。'], ['馬澤帕', '我七十歲了。要是選錯，會連累所有的人；要是不選，我們遲早變成沙皇的一個省。']],
      choices: [
        { label: '渡河投向瑞典', desc: '哥薩克國加入瑞典；帕利、斯科羅帕茨基留在俄國一方；巴圖林被毀（史實）', effects: [join('hetman', 'B', '馬澤帕轉向瑞典', true), defect('russia', '斯科羅帕茨基', 'hetman'), defect('russia', '帕利', 'hetman'), lose('hetman', '巴圖林', 0.5), add('巴圖林', 'defense', -300), add('巴圖林', 'pop', -60000), lose('hetman', '基輔', 0.4)],
          lines: [['緬什科夫', '趕在瑞典人之前拿下巴圖林。糧倉、砲，一樣都不留給他們。'], [N, '俄軍攻破巴圖林，守軍與居民被殺害，死者數千，城市燒成平地。多數哥薩克團沒有跟著蓋特曼走。'], ['斯科羅帕茨基', '（被指定為新的蓋特曼）……我還能說不嗎？']] },
        { label: '守住對沙皇的誓言', desc: '留在俄國一方；巴圖林增兵 8000，民心 +5', effects: [troops('hetman', '巴圖林', 8000, { cav: 0.7, inf: 0.3 }), order('hetman', 5)],
          lines: [['馬澤帕', '把瑞典人的信燒了。'], [N, '沒有人知道他猶豫了多久。史實中，他在十月底渡過了河。']] },
      ] },
    { id: 'lesnaya', title: '波爾塔瓦之母', scene: 'forest', cond: { from: [1708, 9], until: [1709, 3], fighting: ['russia', 'sweden'], active: ['萊文豪普特', '彼得一世'] }, effects: [lose('sweden', '里加', 0.3), lose('sweden', '莫吉廖夫', 0.3), lose('sweden', '明斯克', 0.3), morale('russia', 1.04), will('sweden', -5)],
      lines: [['萊文豪普特', '七千輛車，陷在泥裡一輛接一輛。國王等不到我們，自己先往南走了。'], ['彼得一世', '騎兵先走，步兵坐在馬後面！'], [N, '打到天黑，雪下了起來。瑞典人燒掉馬車、沉掉大砲，只帶著六千人空手趕到國王面前。彼得後來說，這一仗是波爾塔瓦的母親。']] },
    { id: 'frost', title: '鳥從天上掉下來', scene: 'winter', cond: { from: [1708, 12], until: [1709, 2], fighting: ['russia', 'sweden'] }, effects: [call('frost'), will('sweden', -4), morale('sweden', 0.95)],
      lines: [[N, '那是歐洲五百年來最冷的冬天。威尼斯的潟湖結了冰，酒在桶裡凍裂。行軍的瑞典兵坐在馬鞍上就死了，外科醫生整夜鋸著凍黑的手腳。'], ['派珀', '陛下，回波蘭去吧。'], ['卡爾十二世', '就算天使下來叫我退，我也不退。']] },
    { id: 'poltava', title: '波爾塔瓦', scene: 'plain', cond: { from: [1709, 5], until: [1710, 3], fighting: ['russia', 'sweden'], active: ['卡爾十二世', '倫舍爾德', '彼得一世'] }, chooser: 'sweden', aiChoice: 0,
      lines: [['卡爾十二世', '（腳中了槍，躺在擔架上）明天天亮前出發。'], ['倫舍爾德', '火藥只夠每人幾發，大砲只帶四門。'], ['彼得一世', '士兵們，不要以為你們是在為彼得打仗。是為交付給彼得的國家。至於彼得，要知道他並不珍惜自己的命，只要俄國能活著。']],
      choices: [
        { label: '拂曉衝過稜堡', desc: '瑞典南方各軍損失慘重，軍心 -12%，戰意 -18；倫舍爾德、派珀被俘，萊文豪普特投降（史實）', effects: [flag('poltava'), lose('sweden', '波爾塔瓦', 0.6), lose('sweden', '巴圖林', 0.5), lose('sweden', '莫吉廖夫', 0.5), lose('sweden', '明斯克', 0.4), lose('sweden', '里加', 0.25), lose('sweden', '斯摩棱斯克', 0.5), lose('hetman', '波爾塔瓦', 0.4), lose('hetman', '薩波羅熱', 0.5), morale('sweden', 0.88), morale('russia', 1.1), will('sweden', -18), die('倫舍爾德', 'away'), die('派珀'), die('萊文豪普特')],
          lines: [[N, '瑞典步兵像往常一樣不停步地走進砲火裡，這一次沒有走出來。兩個鐘頭，將近七千人倒下。三天後，剩下的一萬多人在第聶伯河邊投降。'], ['彼得一世', '（舉杯向被俘的將軍們）敬我的老師們！'], ['倫舍爾德', '陛下這樣謝老師，可真是客氣。'], [N, '國王與馬澤帕渡過河，逃進鄂圖曼的本德爾。']] },
        { label: '解圍，退往波蘭', desc: '瑞典南方各軍損兵 20%，戰意 -8，軍心 -4%；主力保住', effects: [lose('sweden', '波爾塔瓦', 0.2), lose('sweden', '巴圖林', 0.2), lose('sweden', '莫吉廖夫', 0.2), morale('sweden', 0.96), will('sweden', -8)],
          lines: [['倫舍爾德', '陛下第一次聽了勸。'], [N, '長長的車隊向西走。沙皇在後面跟著，不急著打。']] },
      ] },
    { id: 'again', title: '同盟復活', scene: 'court', cond: { from: [1709, 9], until: [1711, 6], fighting: ['russia', 'sweden'], later: ['poltava'], flags: ['poltava'] }, effects: [join('poland', 'A', '奧古斯特二世撕毀和約，重返波蘭'), join('denmark', 'A', '丹麥再度對瑞典宣戰'), troops('denmark', '哥本哈根', 12000), arrive('denmark', '托登肖爾德')],
      lines: [['奧古斯特二世', '那份和約？是大臣們越權簽的。'], ['腓特烈四世', '斯科訥，五十年前還是我們的。'], ['彼得一世', '現在盟友又都想起我來了。']] },
    { id: 'clogs', title: '穿木鞋的軍隊', scene: 'plain', cond: { from: [1710, 1], until: [1711, 6], fighting: ['sweden', 'denmark'], active: ['斯滕博克'], owner: { 馬爾默: 'sweden' } }, effects: [troops('sweden', '馬爾默', 14000, { inf: 0.75, cav: 0.25 }), will('sweden', 4)],
      lines: [['斯滕博克', '農民們，靴子不夠，就穿木鞋打。'], [N, '赫爾辛堡城外，剛離開田地的士兵擊退了登陸的丹麥軍。撤退的丹麥人把帶不走的馬全數殺死，全城臭了好幾個月。']] },
    { id: 'plague', title: '黑色的客人', scene: 'siege', cond: { from: [1710, 6], until: [1711, 3], fighting: ['russia', 'sweden'] }, effects: [lose('sweden', '里加', 0.5), lose('sweden', '雷瓦爾', 0.6), lose('sweden', '佩爾瑙', 0.55), lose('sweden', '維堡', 0.35), lose('sweden', '斯德哥爾摩', 0.2), add('里加', 'pop', -120000), add('雷瓦爾', 'pop', -90000), add('斯德哥爾摩', 'pop', -100000)],
      lines: [[N, '瘟疫沿著波羅的海的商路傳開。里加城內的死者來不及掩埋，雷瓦爾一萬多居民只剩下不到兩千人。斯德哥爾摩每三個人就死了一個。'], ['列普寧', '城裡已經沒有人換崗了。'], ['謝列梅捷夫', '告訴他們，貴族的權利、路德會的教堂、德語的法庭，都照舊。']] },
    { id: 'turk', title: '本德爾的客人', scene: 'court', cond: { from: [1710, 11], until: [1711, 6], fighting: ['russia', 'sweden'], neutral: ['ottoman'], active: ['卡爾十二世', '艾哈邁德三世'] }, effects: [join('ottoman', 'B', '蘇丹對俄國宣戰'), troops('ottoman', '本德爾', 30000, { inf: 0.5, cav: 0.38, art: 0.12 })],
      lines: [['卡爾十二世', '（寫給蘇丹）沙皇的艦隊今天在亞速，明天就會到您的窗下。'], ['德夫萊特格萊', '我的人已經上馬了。'], ['艾哈邁德三世', '把俄國大使關進七塔堡。']] },
    { id: 'pruth', title: '普魯特河', scene: 'river', cond: { from: [1711, 6], until: [1712, 6], fighting: ['russia', 'ottoman'], later: ['turk'], active: ['彼得一世', '沙菲羅夫'] }, chooser: 'russia', aiChoice: 0,
      lines: [[N, '沙皇相信巴爾幹的基督徒會起來響應，只帶了幾天的糧就南下。十九萬人把他的三萬八千人圍在河邊，沒有水，也沒有草。'], ['彼得一世', '（整夜在帳中踱步）除了聖彼得堡，什麼都可以給。'], ['葉卡捷琳娜', '（解下首飾）帶去給大宰相。先問問看，總不會更糟。']],
      choices: [
        { label: '派沙菲羅夫去議和', desc: '交還亞速，鄂圖曼退出戰爭（史實）', effects: [cede('russia', 'ottoman', ['亞速'], 12000, '依普魯特和約，俄國交還亞速。'), { do: 'truce', factions: ['ottoman'] }, gold('russia', -400)], lines: [['巴爾塔奇', '沙皇走了，誰來治理他的國家呢？讓他回去吧。'], ['卡爾十二世', '（騎馬狂奔五十里趕到）給我三萬人，我去把他抓回來！……已經放走了？'], ['沙菲羅夫', '我留下當人質。陛下請快走。']] },
        { label: '趁夜突圍', desc: '基輔、別爾哥羅德、莫斯科各損兵 30%，軍心 -8%；戰爭繼續', effects: [lose('russia', '基輔', 0.3), lose('russia', '別爾哥羅德', 0.3), lose('russia', '莫斯科', 0.3), lose('russia', '波爾塔瓦', 0.3), morale('russia', 0.92)], lines: [['彼得一世', '要是我被俘，就不要再把我當沙皇，不要服從我從那裡發出的任何命令。'], [N, '天亮時衝出去的人，不到一半。']] },
      ] },
    { id: 'prussia', title: '士兵王', scene: 'court', cond: { from: [1713, 3], until: [1716, 1], neutral: ['prussia'], active: ['腓特烈一世', '腓特烈威廉一世'] }, effects: [ruler('prussia', '腓特烈威廉一世', '腓特烈一世去世，兒子腓特烈・威廉一世即位。')],
      lines: [['腓特烈威廉一世', '把父親的銀器熔了，侍從減到八個。錢都拿去養兵。'], ['安哈爾特德紹', '步伐要一致，裝彈用鐵的通條。一分鐘三發。']] },
    { id: 'stettin', title: '普魯士的出價', scene: 'court', cond: { from: [1715, 3], until: [1717, 6], neutral: ['prussia'], after: ['prussia'], later: ['prussia'], fighting: ['sweden'] }, effects: [arrive('sweden', '戈茨'), join('prussia', 'A', '普魯士要求取得斯德丁'), will('sweden', -4)],
      lines: [['腓特烈威廉一世', '替瑞典國王保管斯德丁，墊了四十萬塔勒，他一文錢都不肯還。那就不還城。'], ['安哈爾特德紹', '施特拉爾松的水很淺。退潮時，步兵可以從海裡走過去。']] },
    { id: 'gangut', title: '漢科半島', scene: 'sea', cond: { from: [1714, 6], until: [1716, 6], fighting: ['russia', 'sweden'], active: ['阿普拉克辛'] }, effects: [arrive('sweden', '埃倫斯克約爾德', '圖爾庫'), troops('russia', '尼恩尚茨', 12000, { navy: 0.6, inf: 0.4 }), lose('sweden', '圖爾庫', 0.4), lose('sweden', '赫爾辛福斯', 0.35), will('sweden', -5), morale('russia', 1.03)],
      lines: [['阿普拉克辛', '沒有風，瑞典的大船動不了。划槳！從他們的砲口外面繞過去！'], ['埃倫斯克約爾德', '九艘對一百艘。把跳板砍斷，打到甲板沾滿血為止。'], ['彼得一世', '（化名「彼得少將」參戰）第一次在海上贏了瑞典人。這一天要和波爾塔瓦一樣慶祝。'], [N, '俄軍隨後佔領芬蘭八年，焚燒與劫掠留下長久的記憶，當地人稱之為「大憤怒」。']] },
    { id: 'alexei', title: '父與子', scene: 'court', cond: { from: [1718, 3], until: [1719, 3], active: ['阿列克謝', '彼得一世'] }, effects: [die('阿列克謝'), order('russia', -4)],
      lines: [['阿列克謝', '我不要王位。讓我回鄉下去，和我愛的人在一起。'], ['彼得一世', '寧可要一個有用的陌生人，也不要一個沒用的親人。'], [N, '答應赦免後把他騙回來，再審判、拷打。一百二十七名大臣簽字判他死刑，行刑前他死在獄中。第二天，沙皇照常慶祝波爾塔瓦的週年。']] },
    { id: 'fredriksten', title: '戰壕裡的一顆子彈', scene: 'winter', cond: { from: [1718, 11], until: [1719, 6], active: ['卡爾十二世', '烏爾麗卡'], not_player: 'sweden' }, effects: [ruler('sweden', '烏爾麗卡', '卡爾十二世在挪威的戰壕中彈身亡，妹妹烏爾麗卡・埃利諾拉即位。'), die('戈茨'), will('sweden', -14), morale('sweden', 0.94)],
      lines: [[N, '深夜，國王爬上胸牆看工兵挖壕。一顆子彈穿過他的頭。是敵人，還是自己人？三百年後仍然沒有答案。'], ['霍恩', '十八年沒有回過首都的國王，終於要回來了。'], ['烏爾麗卡', '我接受議會的條件。瑞典不要再有那樣的國王了。']] },
    { id: 'raids', title: '燃燒的海岸', scene: 'harbor', cond: { from: [1719, 6], until: [1721, 3], fighting: ['russia', 'sweden'], active: ['阿普拉克辛'], after: ['gangut'] }, effects: [lose('sweden', '斯德哥爾摩', 0.15), add('斯德哥爾摩', 'commerce', -120), add('法倫', 'commerce', -80), add('于默奧', 'commerce', -60), will('sweden', -10)],
      lines: [[N, '俄國划槳艦隊沿著瑞典東岸登陸，燒掉八座城鎮和上千個村莊，逼對方坐上談判桌。'], ['霍恩', '英國艦隊在哪裡？'], [N, '英國人來了，看了看，又回去了。']] },
  ];
  TK.EVENT_LIB = [];
})(globalThis.TK = globalThis.TK || {});
