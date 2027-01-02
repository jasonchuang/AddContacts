// 由 js/tuning.js 產生 SPEC.md「手感數值」一節的表格，數值永遠以 tuning.js 為準，文件不會跟程式對不上。
// 執行：node sangoku/tools/spec_tables.js          → 更新 SPEC.md
//       node sangoku/tools/spec_tables.js --check  → 只檢查（不一致或有數值沒寫說明時，結束碼為 1）
// build.js 每次打包都會自動執行更新；單元測試會執行檢查。
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SPEC = path.join(root, 'SPEC.md');
const START = '<!-- tuning:start（以下由 tools/spec_tables.js 依 js/tuning.js 產生，請改 tuning.js 或本工具的說明，不要直接改表格） -->';
const END = '<!-- tuning:end -->';

// 每一列：[數值名稱（可多個，用 / 相連）, 意義, 調大會怎樣（可省略）]
const DOCS = [
  { key: 'battle', title: '戰鬥', effect: true, rows: [
    [['lossRate'], '每回合基本傷害係數', '戰鬥更快結束、雙方損失更重'],
    [['wallPerDefense'], '守方戰力 ×(1＋城防/此值)；城防 999 約 ×1.4', '**調小**守城更強'],
    [['wallWearMin', 'wallWearMax'], '每回合城防損耗', '長期圍城更容易破城'],
    [['maxRounds'], '超過即「久攻不下」撤兵', '允許更長的攻城戰'],
    [['routDefender'], '守軍剩不到此比例且少於攻方一半就城破', '城更容易破'],
    [['routAttacker'], '攻方剩不到此比例且少於守方就敗退', '進攻方更早放棄'],
    [['retreatLoss'], '撤退時殿後損失', '撤退代價更高'],
    [['warnOdds', 'warnLeft'], '出征前提醒：估計勝算比低於此值要再確認；城中所剩兵力低於原本此比例且鄰近有敵城時提醒', '提醒更頻繁'],
    [['aiArmy'], '電腦一次出征最多帶幾名武將（玩家不限人數；守城時城中武將全部參與）', '電腦進攻更強、後方武將更少'],
    [['phaseRounds'], '手動指揮時，每下一次指令打幾回合', '下指令的次數變少'],
    [['reinforceShare', 'reinforceKeep'], '城池被攻時，相鄰同勢力城市派出援軍的比例（超過留守量的部分）、至少留守兵數', '守城更容易、後方更空虛'],
  ] },
  { key: 'field', title: '走動戰場', effect: true, rows: [
    [['maxTurns'], '超過這麼多回合還沒攻下就撤兵', '攻方更從容'],
    [['squadsExtra', 'squadsMin', 'squadsMax'], '每方隊數＝出陣武將數＋第一個值，限制在後兩個值之間；沒有武將帶的隊由主將代管', '隊伍更多、每隊更小'],
    [['squadTroops'], '平均每隊至少這麼多兵，兵少就少分幾隊', '兵少時隊數更少'],
    [['lossRate'], '一次攻擊的基本傷害係數', '戰鬥更快分出勝負'],
    [['counter'], '被近身攻擊後反擊的力道', '主動進攻代價更高'],
    [['deputy'], '主將代管的隊、敗將退場後由副將帶的隊，統率與武力打的折扣', '武將多寡的差別變小'],
    [['bow', 'bowMelee'], '弩兵隔空射擊、被貼身時的力道', '弩兵更強'],
    [['gun', 'rider', 'air', 'navy'], '砲兵、騎射、飛機、軍艦遠攻的力道（不會被反擊；三國沒有，其他款使用）', '這些兵種更強'],
    [['range.foot', 'range.horse', 'range.bow', 'range.rider', 'range.gun', 'range.air', 'range.navy'], '步、騎（坦克）、弓弩、騎射、砲、飛機、軍艦的射程（格）', '打得更遠'],
    [['chargeCells', 'charge'], '騎兵走這麼多格以上再攻擊算衝鋒；衝鋒的傷害倍率', '（倍率）騎兵更強'],
    [['move.foot', 'move.horse', 'move.bow', 'move.rider', 'move.gun', 'move.air', 'move.navy'], '步、騎（坦克）、弓弩、騎射、砲、飛機、軍艦每回合可走的步數（樹林、高地 2～3 步，河水 3～4 步）', '推進更快'],
    [['defWood', 'defHill', 'defWater', 'defCity', 'defRubble'], '樹林、高地、河水、城內（守方）、缺口的防禦加成；負數＝更容易受傷', '守在那裡的部隊更耐打'],
    [['gateBase', 'gatePer', 'wallBase', 'wallPer'], '城門、城牆的耐久＝基本＋城防×係數', '更難攻進城'],
    [['siege', 'siegeUnit.foot', 'siegeUnit.horse', 'siegeUnit.bow', 'siegeUnit.rider', 'siegeUnit.gun', 'siegeUnit.air', 'siegeUnit.navy'], '一隊攻擊城門、城牆的基本破壞力；步、騎（坦克）、弓弩、騎射、砲、飛機、軍艦攻城的效率', '更快打破城牆'],
    [['ambush'], '伏擊：回合開始就在樹林裡、沒有移動就出手的傷害倍率（不會被反擊）', '埋伏更划算'],
    [['schemeRange'], '火攻、水攻的距離（格）', '更容易用計'],
    [['fireLoss', 'floodLoss'], '火攻、水攻成功時，目標損失的兵力比例（水攻波及的隊伍減半）', '計略更致命'],
    [['fireDry', 'fireRain'], '秋冬（九月～二月）、夏季（五～七月）火攻成功率增減', '火攻更容易成功'],
    [['floodRain', 'floodDry'], '雨季（六～九月）、冬季（十一～二月）水攻成功率增減', '水攻更容易成功'],
    [['confuseRange', 'confuseHit'], '擾亂：距離（格）、成功率修正；成功後敵隊停止行動一回合、也不會反擊', '更容易讓敵軍停手'],
    [['cheerRange', 'cheer'], '鼓舞：影響幾格內還沒行動的我軍；這回合攻擊與攻城的倍率', '集中突破更有力'],
    [['schemeFailLoss'], '計略被識破時，自己那隊損失的兵力比例', '用計風險更高'],
    [['duelDare'], '對方武力比我方低超過此值就不敢應戰', '更多敵將願意單挑'],
    [['duelLoss'], '單挑落敗的那一隊損失的兵力比例', '單挑影響更大'],
    [['duelCall', 'duelRefuse'], '敵將來到我方武將旁邊時叫陣的機率；拒絕應戰時那一隊損失的兵力比例', '更常被叫陣、拒戰代價更高'],
    [['wallWear'], '城門、城牆受到的破壞，有多少算進戰後的城防損失', '攻城後城防掉更多'],
    [['show.men', 'show.menPhone', 'show.horseMen'], '（只影響演出）桌機、手機每隊畫幾個小兵：最少／最多／每幾個兵畫一個；騎兵隊的人數比例', '畫面更擁擠、手機較吃力'],
    [['show.stepMs', 'show.walkSpeed', 'show.runSpeed'], '（只影響演出）行軍走一格的毫秒數；小兵行軍、衝鋒的速度（格／秒）', '行軍演得更久；小兵跑得更快'],
    [['show.clashMs', 'show.volleyMs', 'show.bodyMs', 'show.sayMs'], '（只影響演出）混戰、箭雨、倒下的小兵消失、武將喊話的毫秒數', '演得更久'],
    [['show.close.ms', 'show.close.men', 'show.close.menPhone'], '（只影響演出）交戰特寫的毫秒數；桌機、手機上人數較多的一方畫幾個小兵', '演得更久；場面更大、手機較吃力'],
    [['show.close.speed', 'show.close.arrows', 'show.close.bodyMs', 'show.close.dust'], '（只影響演出）特寫的衝鋒速度（畫面寬／秒）、每秒幾枝箭、倒下的小兵消失的毫秒數、最多幾團塵土', '更快、更密'],
    [['show.dust'], '（只影響演出）畫面上最多幾團塵土', '塵土更濃、手機較吃力'],
  ] },
  { key: 'treasure', title: '寶物規則', effect: true, rows: [
    [['searchBase', 'searchIntDiv'], '搜索時找到城中無主寶物的機率：基本值＋智略/此值', '寶物更容易被找到'],
    [['rewardLoyalty'], '賞賜寶物時忠誠上升', '寶物更能收買人心'],
    [['aiGiveBelow'], '電腦君主把寶物賞給忠誠低於此值的武將', '電腦更常賞賜寶物'],
    [['offerBonus'], '外交同盟、停戰時附上寶物，成功率加此值（成功才送出，失敗原物帶回）', '獻寶更容易結盟'],
    [['rumorChance'], '每月傳出某件無主寶物下落的機率（每件只傳一次，告訴玩家去哪座城搜索）', '寶物傳聞更常出現'],
  ] },
  { key: 'orders', title: '戰鬥指令', rows: [
    [['assault.dealt', 'assault.taken'], '突擊：對敵傷害、我方損失倍率'],
    [['hold.dealt', 'hold.taken'], '穩守：對敵傷害、我方損失倍率'],
    [['schemeSuccess'], '主動計略成功時對敵傷害倍率'],
    [['schemeFail'], '主動計略失敗時我方損失倍率'],
    [['schemeMin', 'schemeMax'], '主動計略成功率上下限（智略越高越容易成功）'],
    [['passiveScheme'], '智略 75 以上自動用計（攻方，或守方智將主動設計）時的倍率'],
  ] },
  { key: 'units', title: '兵種', rows: [
    [['counter', 'countered'], '兵種相剋（槍剋騎、騎剋弩、弩剋槍）：剋制方、被剋方'],
    [['apt'], '主將對該兵種的適性'],
    [['cavCharge'], '攻方騎兵比例帶來的戰力加成'],
    [['xbowWall'], '守方弩兵比例帶來的戰力加成'],
    [['spearSturdy'], '槍兵比例減少的損失'],
    [['chargeIntoSpear'], '騎兵衝上槍陣（守方槍兵 ≥ 40%）時我方損失倍率'],
  ] },
  { key: 'duel', title: '單挑', rows: [
    [['autoChance'], '電腦戰鬥中，雙方猛將（武力 ≥ 70 與 ≥ 50）自動單挑的機率'],
    [['moraleLoss'], '單挑落敗方的兵力損失'],
    [['hitBase', 'hitDiv', 'hitMin', 'hitMax'], '命中率＝基礎＋武力差/hitDiv，限制在上下限之間'],
    [['dmgBase', 'dmgWar', 'dmgRand'], '每擊傷害＝基礎＋（武力－60）×係數＋0～亂數'],
    [['critBase', 'critMult'], '會心一擊機率與傷害倍率'],
  ] },
  { key: 'economy', title: '經濟', rows: [
    [['commerceGold'], '每點商業的月收入（再乘民心；太守依政務加成）'],
    [['harvestPerFarm'], '七月秋收：每點農業的糧（再乘民心）'],
    [['upkeepPer'], '每多少兵每月付 1 金軍餉'],
    [['foodPer'], '每多少兵每月吃 1 糧'],
    [['troopCapPop', 'troopCapMin'], '一城可養兵力＝人口 × 此值（有最低值）'],
    [['desertUnpaid', 'desertStarve'], '欠餉、缺糧時的逃兵比例'],
  ] },
  { key: 'trade', title: '交易', rows: [
    [['minCommerce'], '商業達到此值的城才能交易'],
    [['buyPrice', 'sellPrice'], '每 100 糧的買價／賣價（金，基準）'],
    [['harvestMult', 'springMult'], '糧價季節倍率：秋收後（7～9 月）便宜、青黃不接（3～5 月）貴'],
    [['polBonus'], '負責武將政務每高於 50 一點，價格好多少'],
    [['maxPerCommerce'], '單次最多交易糧＝商業 × 此值'],
  ] },
  { key: 'gift', title: '外交送禮', rows: [
    [['relPer100'], '每送 100 金，友好度上升多少'],
    [['foodPerGold'], '送糧時幾糧折算 1 金'],
    [['relMax'], '送禮最多把友好度提到此值'],
    [['chaBonus'], '使者魅力每高於 50 一點，效果提高多少'],
  ] },
  { key: 'recruit', title: '登用', rows: [
    [['freeBase', 'freeCha', 'freeMax'], '在野武將：成功率＝基礎＋魅力/100×係數，上限'],
    [['prisonerBase', 'prisonerCha', 'prisonerMax'], '俘虜（再扣忠誠）'],
    [['rulerExecute'], '電腦俘虜敵方君主時斬首的機率（否則釋放回國）；被俘君主不能關押或登用'],
    [['poachCost'], '挖角（遊說相鄰敵城的武將）每次花費的金（六城勢力的價格）'],
    [['poachScaleMin', 'poachScalePer', 'poachScaleMax'], '挖角費用倍率＝城數×每城，夾在最小與最大之間（弱小勢力較便宜）'],
    [['poachGoodwill', 'poachGoodwillMax'], '挖角失敗累積好感：每次失敗，對同一武將下次成功率加此值，最多加到上限'],
    [['hintChance'], '搜索沒找到人時，打聽到兩城內在野名將下落的機率'],
    [['poachBase', 'poachCha', 'poachMax'], '挖角成功率＝基礎＋(魅力－對方忠誠)/100×係數，對方君主魅力 70 以上再扣；上限'],
    [['aiPoach'], '電腦勢力每月嘗試挖角的機率'],
  ] },
  { key: 'surrender', title: '勸降', rows: [
    [['sizePenalty'], '對方每多一座城（第二座起），勸降成功率減少'],
    [['recentPenalty', 'recentMonths'], '近期（月數）內每勸降成功一次，下次勸降成功率減少（諸侯警惕）'],
  ] },
  { key: 'underdog', title: '弱勢翻盤', rows: [
    [['maxCities'], '玩家只剩此數以下的城時視為弱勢'],
    [['chance', 'cooldown'], '弱勢時每月有在野名將慕名來投的機率；兩次來投至少間隔的月數'],
    [['loyalty'], '慕名來投武將的忠誠'],
  ] },
  { key: 'record', title: '結局評價', rows: [
    [['gradeYears'], '統一天下花的年數不超過此值：S／A／B／C，超過為 D（困難升一級、容易降一級）'],
    [['losePeak'], '覆滅時：曾據有此數以上的城評 C，否則 D'],
  ] },
  { key: 'emperor', title: '漢獻帝（天子）', rows: [
    [['diplo', 'recruit'], '擁天子者（天子所在城的城主）：外交成功率加值、登用挖角成功率加值'],
    [['promoteDiscount'], '擁天子者晉爵為公、王的花費倍率（天子冊封）'],
    [['abdicateEnvy', 'usurpEnvy'], '稱帝時其他勢力友好度下降的倍率：受禪（擁天子者稱帝，天子退位）、僭號（天子仍在卻自行稱帝）'],
    [['edictCooldown', 'truceMonths'], '勅命冷卻月數；停戰詔的停戰月數'],
    [['obey', 'obeyRank', 'obeyMin'], '停戰詔服從率＝基礎－對方爵位×係數，下限'],
    [['defyRelation', 'rebelRelation'], '抗旨、被宣布為逆賊時，其他勢力對其友好度下降'],
    [['welcomeGold', 'welcomeLoyalty'], '迎奉流離的天子：都城花費的金、全體武將忠誠上升'],
    [['aiWelcome', 'aiEdict'], '電腦每月迎奉相鄰流離天子的機率；擁天子的電腦每月發討逆詔的機率'],
  ] },
  { key: 'hegemony', title: '霸業（爵位、都城、里程碑）', rows: [
    [['rankCities', 'rankGold'], '晉爵為 群雄／公／王／帝 所需城數、都城要花的金'],
    [['rankLoyalty', 'rankOrder'], '晉爵時全體武將忠誠、各城民心上升'],
    [['rankPower', 'rankRecruit'], '每一級爵位的戰力加成、登用挖角成功率加值'],
    [['envyRank', 'envyRelation'], '稱王（含）以上時，其他勢力友好度下降（稱帝再多一倍）'],
    [['emperorCoalition'], '玩家稱帝後包圍網機率倍率'],
    [['capitalDef', 'capitalOrder'], '都城：守城戰力倍率、每月民心上升'],
    [['capitalLoss'], '都城陷落時全體武將忠誠下降'],
    [['moveCost', 'moveOrder'], '遷都花費（舊都城的金）、舊都城民心下降'],
    [['milestoneCities', 'milestoneGenerals', 'milestoneGold', 'milestoneLoyalty'], '霸業里程碑：城數、武將數門檻；第 1～4 個門檻的獎金（入都城）；全體忠誠上升'],
    [['aiChance', 'aiGoldMult'], '電腦達成晉爵條件時每月晉爵的機率；都城金需為花費的幾倍'],
  ] },
  { key: 'tactics', title: '戰中良機（火攻、伏兵、水攻）', rows: [
    [['fireBase', 'ambushBase', 'floodBase'], '每段（phaseRounds 回合）出現良機的基本機率，再加上特技的 fire、ambush、flood'],
    [['floodRiver', 'floodPlain', 'floodRain', 'floodDry'], '水攻良機倍率：沿江城市、不沿江城市、雨季（六～九月）、冬季（十一～二月）'],
    [['floodDealt', 'floodWall'], '水攻成功：該回合對敵傷害倍率；攻方成功時城防再減少'],
    [['fireRiver', 'fireDry', 'fireRain'], '火攻良機倍率：沿江城市、秋冬（九月～二月）、夏季多雨（五～七月）'],
    [['ambushMountain'], '山地城市伏兵良機倍率'],
    [['chanceMax'], '每段良機機率上限'],
    [['hitBase', 'hitInt', 'hitSkill', 'hitMin', 'hitMax'], '發動成功率＝基準＋（我方智略－敵方智略）×係數＋（有對應特技時）加值，上下限'],
    [['fireDealt', 'fireWall'], '火攻成功：該回合對敵傷害倍率；攻方成功時城防再減少'],
    [['ambushDealt', 'ambushTaken'], '伏兵成功：該回合對敵傷害倍率、我方損失倍率'],
    [['failTaken'], '發動失敗：該回合我方損失倍率'],
  ] },
  { key: 'world', title: '世界', rows: [
    [['randomChance'], '每月發生一件地方隨機事件（瘟疫、流民、豪族獻金、名士來訪、山賊、洪水、商隊、良馬）的機率'],
    [['playerBias'], '隨機事件落在玩家城市的機率'],
    [['coalitionShare', 'coalitionChance', 'coalitionCooldown'], '玩家城數達全圖此比例時，每月有此機率由其他勢力組成包圍網（互相同盟並對玩家宣戰）；兩次至少間隔月數'],
    [['feastPer'], '犒賞三軍：每此數量的兵花 1 金（至少 200），每城每月一次，不需武將'],
    [['feastTrain', 'feastOrder', 'feastLoyalty'], '犒賞效果：訓練、民心、城中武將忠誠'],
  ] },
  { key: 'net', title: '多人連線', rows: [
    [['beatMs', 'offlineMs'], '本機測試模式的在線心跳間隔、超過多久沒心跳算離線（毫秒；Firebase 用斷線偵測）'],
    [['replyWaitMs'], '非房主下指令後，等房主回覆的上限（毫秒）'],
    [['boardSize'], '排行榜每個劇本顯示前幾名'],
    [['maxPlayers'], '一個房間最多幾位玩家'],
  ] },
  { key: 'loyalty', title: '忠誠', rows: [
    [['driftBase'], '每月忠誠下降的基本機率'],
    [['driftAmbition'], '野心（統武智平均）每高於 60 一點，下降機率 +此值/100'],
    [['driftCha'], '君主魅力每高於 60 一點，下降機率 −此值/100'],
    [['dropMin', 'dropMax'], '每次下降的點數'],
    [['floor'], '自然下降的下限'],
    [['desertBelow', 'desert'], '忠誠低於此值時，每月有此機率出奔'],
  ] },
];

function get(obj, p) { return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function fmt(v) {
  if (Array.isArray(v)) return v.join('／');
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${x}`).join('、');
  return String(v);
}
function leaves(obj, prefix) {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    // 適性表（S/A/B/C）與陣列當成一個數值
    if (v && typeof v === 'object' && !Array.isArray(v) && !('S' in v)) out.push(...leaves(v, p)); else out.push(p);
  }
  return out;
}

function generate(T) {
  const lines = [START, ''];
  const documented = new Set();
  for (const sec of DOCS) {
    lines.push(`### ${sec.title} \`${sec.key}\``, '');
    lines.push(sec.effect ? '| 名稱 | 目前 | 意義 | 調大會怎樣 |' : '| 名稱 | 目前 | 意義 |');
    lines.push(sec.effect ? '|---|---|---|---|' : '|---|---|---|');
    for (const [paths, meaning, effect] of sec.rows) {
      paths.forEach((p) => documented.add(`${sec.key}.${p}`));
      const vals = paths.map((p) => {
        const v = get(T[sec.key], p);
        if (v === undefined) throw new Error(`tuning.js 沒有 ${sec.key}.${p}`);
        return fmt(v);
      });
      const cells = [paths.join(' / '), vals.join(' / '), meaning];
      if (sec.effect) cells.push(effect || '');
      lines.push(`| ${cells.join(' | ')} |`);
    }
    lines.push('');
  }
  // 武將特技（誰有哪個特技見 js/data.js 的 SKILL_OF）
  lines.push('### 武將特技 `skills`', '', '效果鍵：atk 進攻倍率、def 守城倍率、duel 單挑武力、scheme 計略率、fire 火攻機會、ambush 伏兵機會、awe 開戰敵軍膽寒比例、charge 騎兵衝鋒、volley 弩兵齊射、rush 首回合急襲、sturdy 損失減少、escape 城破突圍、gov 內政倍率、recruit 登用挖角、benevolence 君主仁德（忠誠下降機率倍率）。', '');
  lines.push('| 特技 | 效果 |', '|---|---|');
  for (const [name, k] of Object.entries(T.skills)) {
    Object.keys(k).forEach((f) => documented.add(`skills.${name}.${f}`));
    lines.push(`| ${name} | ${fmt(k)} |`);
  }
  lines.push('');
  // 寶物（誰持有見 js/treasures.js）
  lines.push('### 寶物 `treasures`', '', '效果鍵與特技相同；持有者的特技與寶物一起計算（倍率相乘、機率相加）。', '');
  lines.push('| 寶物 | 效果 |', '|---|---|');
  for (const [name, k] of Object.entries(T.treasures)) {
    Object.keys(k).forEach((f) => documented.add(`treasures.${name}.${f}`));
    lines.push(`| ${name} | ${fmt(k)} |`);
  }
  lines.push('');
  // 難易度
  lines.push('### 難易度 `difficulty`', '');
  lines.push('| | 玩家收入 | 玩家戰力 | 電腦收入 | 電腦戰力 | 電腦出兵門檻 aiAggro | 登用加成 |', '|---|---|---|---|---|---|---|');
  for (const [k, d] of Object.entries(T.difficulty)) {
    ['label', 'playerIncome', 'playerPower', 'aiIncome', 'aiPower', 'aiAggro', 'recruit'].forEach((f) => documented.add(`difficulty.${k}.${f}`));
    const aggro = d.aiAggro > 1 ? '（較保守）' : d.aiAggro < 1 ? '（較積極）' : '';
    lines.push(`| ${d.label} | ×${d.playerIncome} | ×${d.playerPower} | ×${d.aiIncome} | ×${d.aiPower} | ${d.aiAggro}${aggro} | ${d.recruit ? `+${Math.round(d.recruit * 100)}%` : '0'} |`);
  }
  lines.push('', '難易度選單的說明文字由數值自動產生，改數值不用另外改說明。', '', END);
  // 沒寫說明的數值
  const missing = leaves(T).filter((p) => !documented.has(p));
  return { text: lines.join('\n'), missing };
}

function load() {
  global.TK = global.TK || {};
  delete require.cache[require.resolve(path.join(root, 'js', 'tuning.js'))];
  require(path.join(root, 'js', 'tuning.js'));
  return global.TK.TUNING;
}

// 回傳 { ok, changed, missing, text }
function run(check) {
  const { text, missing } = generate(load());
  const spec = fs.readFileSync(SPEC, 'utf8');
  const a = spec.indexOf(START), b = spec.indexOf(END);
  if (a < 0 || b < 0) throw new Error('SPEC.md 找不到 tuning:start / tuning:end 標記');
  const next = spec.slice(0, a) + text + spec.slice(b + END.length);
  const changed = next !== spec;
  if (!check && changed) fs.writeFileSync(SPEC, next);
  return { ok: !missing.length && (!check || !changed), changed, missing };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const r = run(check);
  if (r.missing.length) console.log('以下數值在 tools/spec_tables.js 沒有說明：' + r.missing.join('、'));
  if (check) console.log(r.changed ? 'SPEC.md 的數值表與 tuning.js 不一致，請執行 node sangoku/tools/spec_tables.js' : 'SPEC.md 與 tuning.js 一致');
  else console.log(r.changed ? '已更新 SPEC.md 的數值表' : 'SPEC.md 數值表已是最新');
  process.exit(r.ok ? 0 : 1);
}
module.exports = { run };
