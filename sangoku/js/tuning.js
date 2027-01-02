/* 手感數值表：遊戲平衡相關的數字集中在這裡，改這個檔就能調整手感。
 * 每個數值的意義與調整建議見 SPEC.md「手感數值」一節。
 * 改完請跑：node test/engine.test.js 與 node tools/playtest.js all 2（看勝率、統一年數有沒有跑掉）。 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    // ---------- 戰鬥 ----------
    battle: {
      lossRate: 0.08,          // 每回合基本傷害係數（越大，戰鬥越快結束）
      wallPerDefense: 2500,    // 城防加成：守方戰力 ×(1 + 城防/此值)；城防 500 ≈ +20%
      wallWearMin: 3, wallWearMax: 12, // 每回合城防損耗
      maxRounds: 20,           // 超過即「久攻不下」
      routDefender: 0.2,       // 守軍剩不到開戰時的 20%，且少於攻方一半 → 城破
      routAttacker: 0.3,       // 攻方剩不到開戰時的 30%，且少於守方 → 敗退
      retreatLoss: 0.08,       // 撤退時殿後損失
      warnOdds: 0.85,          // 出征前：軍師估計勝算比低於此值時要玩家再確認
      warnLeft: 0.25,          // 出征前：城中所剩兵力低於原本此比例、且鄰近有敵城時提醒
      phaseRounds: 4,          // 手動指揮時，每下一次指令打幾回合
      reinforceShare: 0.35,    // 城池被攻時，相鄰同勢力城市派出（超過留守量部分的）此比例當援軍
      reinforceKeep: 4000,     // 派援軍的城至少留守這麼多兵
      aiArmy: 5,               // 電腦一次出征最多帶幾名武將（玩家不限人數，#79）
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, // 突擊：對敵傷害、我方損失倍率
      hold: { dealt: 0.75, taken: 0.65 },    // 穩守
      schemeSuccess: 1.9,      // 主動計略成功時對敵傷害倍率
      schemeFail: 1.2,         // 主動計略失敗時我方損失倍率
      schemeMin: 0.15, schemeMax: 0.85, // 主動計略成功率上下限
      passiveScheme: 1.5,      // 智略 75 以上自動用計（攻方，或守方智將設計）時的倍率
    },
    // ---------- 走動戰場（#76） ----------
    field: {
      maxTurns: 12,            // 超過這麼多回合還沒攻下就撤兵
      squadsExtra: 2,          // 每方隊數＝出陣武將數＋此值（上下限如下；沒有武將帶的隊由主將代管）
      squadsMin: 3, squadsMax: 8,
      squadTroops: 600,        // 平均每隊至少這麼多兵，兵少就少分幾隊
      lossRate: 0.31,          // 一次攻擊的基本傷害係數
      counter: 0.4,            // 被近身攻擊後反擊的力道
      deputy: 0.92,            // 主將代管的隊，統率與武力打的折扣
      // 兵種角色：foot 步兵／槍兵、horse 騎兵／坦克、bow 弓弩鳥銃、gun 砲兵、air 飛機、navy 軍艦（各款兵種對應哪個角色見 field.js 的 ROLE）
      bow: 0.7,                // 弩兵隔空射擊的力道（不會被反擊）
      bowMelee: 0.65,          // 弩兵被貼身時的力道
      gun: 0.72, rider: 0.6, air: 0.6, navy: 0.7, // 砲兵、騎射（蒙古）、飛機、軍艦遠攻的力道（都不會被反擊）
      range: { foot: 1, horse: 1, bow: 2, rider: 2, gun: 3, air: 1, navy: 3 }, // 射程（格）；弓弩在高地多 1 格
      chargeCells: 2,          // 騎兵走這麼多格以上再攻擊算衝鋒
      charge: 1.25,            // 衝鋒傷害倍率
      move: { foot: 3, horse: 5, bow: 3, rider: 5, gun: 2, air: 8, navy: 4 }, // 每回合可走的步數（飛機不受地形阻擋，軍艦只能在海上）
      defWood: 0.15, defHill: 0.22, defWater: -0.25, defCity: 0.02, defRubble: 0.1, // 地形防禦加成（負數＝更容易受傷）
      gateBase: 60, gatePer: 0.4,    // 城門耐久＝基本＋城防×此值
      wallBase: 120, wallPer: 0.8,   // 城牆耐久＝基本＋城防×此值
      siege: 235,              // 一隊攻擊城門、城牆的基本破壞力
      siegeUnit: { foot: 1, horse: 0.55, bow: 0.45, rider: 0.35, gun: 1.5, air: 0.7, navy: 1 }, // 各兵種攻城的效率
      ambush: 1.35,            // 伏擊：回合開始就在樹林裡、沒有移動就出手的傷害倍率（不會被反擊）
      schemeRange: 3,          // 火攻、水攻的距離（格）
      fireLoss: 0.35, floodLoss: 0.32, // 火攻、水攻成功：目標損失的兵力比例
      fireDry: 0.1, fireRain: -0.15,   // 秋冬乾燥、夏季多雨時火攻成功率增減
      floodRain: 0.12, floodDry: -0.2, // 雨季、冬季水攻成功率增減
      confuseRange: 2, confuseHit: -0.05, // 擾亂：距離（格）、成功率修正（比火攻、水攻難一點；成功後敵隊停止行動一回合、也不會反擊）
      cheerRange: 2, cheer: 1.35, // 鼓舞：影響幾格內還沒行動的我軍、這回合攻擊與攻城的倍率
      schemeFailLoss: 0.08,    // 計略被識破：自己那隊損失的兵力比例
      duelDare: 12,            // 對方武力比我方低超過此值就不敢應戰
      duelLoss: 0.28,          // 單挑落敗：那一隊損失的兵力比例（武將退場養傷，由副將帶隊）
      duelCall: 0.35,          // 敵將來到我方武將旁邊時，叫陣的機率
      duelRefuse: 0.05,        // 拒絕應戰：那一隊士氣受挫損失的兵力比例
      wallWear: 0.12,          // 城門、城牆受到的破壞，有多少算進戰後的城防損失
      // 只影響演出，不影響勝負（#77）
      show: {
        men: [7, 20, 180],     // 桌機每隊小兵：最少、最多、每幾個兵畫一個
        menPhone: [5, 13, 280], // 手機每隊小兵：同上
        horseMen: 0.6,         // 騎兵隊的人數比例（馬比較佔位子）
        stepMs: 190,           // 行軍走一格的毫秒數
        walkSpeed: 4.6, runSpeed: 5.2, // 小兵行軍、衝鋒的速度（格／秒）
        clashMs: 1350,         // 一場混戰的毫秒數
        volleyMs: 800,         // 一輪箭雨的毫秒數
        bodyMs: 1100,          // 倒下的小兵多久消失（毫秒）
        dust: 140,             // 畫面上最多幾團塵土
        sayMs: 1700,           // 武將喊話停留的毫秒數
        // 交戰特寫
        close: {
          ms: 2600,            // 一次特寫的毫秒數
          men: 130, menPhone: 60, // 桌機、手機：人數較多的一方畫幾個小兵
          speed: 0.62,         // 衝鋒速度（畫面寬／秒）
          arrows: 110,         // 每秒幾枝箭
          bodyMs: 1300,        // 倒下的小兵多久消失（毫秒）
          dust: 180,           // 最多幾團塵土
        },
      },
    },
    units: {
      counter: 1.3, countered: 0.8, // 兵種相剋：剋制方、被剋方
      apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 }, // 主將兵種適性
      cavCharge: 0.12,         // 攻方騎兵比例帶來的戰力加成
      xbowWall: 0.15,          // 守方弩兵比例帶來的戰力加成
      spearSturdy: 0.1,        // 槍兵比例減少的損失
      chargeIntoSpear: 1.25,   // 騎兵衝上槍陣時我方損失倍率
    },
    // ---------- 單挑 ----------
    duel: {
      autoChance: 0.6,         // 電腦戰鬥中，雙方猛將夠強時自動單挑的機率
      moraleLoss: 0.15,        // 單挑落敗方兵力損失
      hitBase: 0.6, hitMin: 0.35, hitMax: 0.9, // 命中率 = 基礎 + 武力差/hitDiv（上下限）
      hitDiv: 120,             // 武力差換算命中率的除數（越大越看運氣）
      dmgBase: 14, dmgWar: 0.2, dmgRand: 22, // 每擊傷害 = dmgBase + (武力－60)×dmgWar + 0～dmgRand 亂數
      critBase: 0.12,          // 會心一擊機率
      critMult: 1.8,
    },
    // ---------- 內政與經濟 ----------
    economy: {
      commerceGold: 0.35,      // 每點商業的月收入
      harvestPerFarm: 30,      // 七月秋收：每點農業的糧
      upkeepPer: 250,          // 每多少兵每月付 1 金軍餉
      foodPer: 40,             // 每多少兵每月吃 1 糧
      troopCapPop: 0.12,       // 一城可養兵力＝人口 × 此值
      troopCapMin: 15000,
      desertUnpaid: 0.05,      // 欠餉時逃兵比例
      desertStarve: 0.1,       // 缺糧時逃兵比例
    },
    // ---------- 交易與送禮 ----------
    trade: {
      minCommerce: 200,        // 商業達到此值的城才能交易
      buyPrice: 12,            // 買 100 糧要多少金（基準）
      sellPrice: 8,            // 賣 100 糧得多少金（基準，比買價低，避免來回套利）
      harvestMult: 0.8,        // 秋收後（7～9 月）糧價倍率：便宜
      springMult: 1.25,        // 青黃不接（3～5 月）糧價倍率：貴
      polBonus: 0.004,         // 武將政務每高於 50 一點，價格好 0.4%
      maxPerCommerce: 20,      // 單次最多交易糧＝商業 × 此值
    },
    gift: {
      relPer100: 4,            // 每送 100 金，友好度上升（上限見 relMax）
      foodPerGold: 10,         // 送糧時 10 糧折算 1 金
      relMax: 60,              // 送禮最多把友好度提到此值
      chaBonus: 0.005,         // 使者魅力每高於 50 一點，效果 +0.5%
    },
    // ---------- 登用 ----------
    recruit: {
      freeBase: 0.15, freeCha: 0.55, freeMax: 0.85,         // 在野武將：基礎＋魅力/100×係數
      prisonerBase: 0.05, prisonerCha: 0.45, prisonerMax: 0.6, // 俘虜
      rulerExecute: 0.4,
      poachCost: 300,          // 挖角：每次花費的金（六城勢力的價格；依城數縮放）
      poachScaleMin: 0.5, poachScalePer: 0.08, poachScaleMax: 1.5, // 挖角費用倍率＝城數×每城（在最小與最大之間），弱小勢力較便宜
      poachGoodwill: 0.05, poachGoodwillMax: 0.25, // 挖角失敗累積好感：每次失敗下次成功率 +此值，最多加到上限
      hintChance: 0.6,         // 搜索沒找到人時，打聽到附近（兩城內）在野名將下落的機率
      poachBase: 0.08, poachCha: 0.7, poachMax: 0.6, // 挖角成功率＝基礎＋(魅力－對方忠誠)/100×係數，上限
      aiPoach: 0.2,            // 電腦勢力每月嘗試挖角的機率（金夠時）
    },
    // ---------- 勸降（#21）----------
    surrender: {
      sizePenalty: 0.05,       // 對方每多一座城（第二座起），勸降成功率減少
      recentPenalty: 0.12,     // 一年內每勸降成功一次，下次勸降成功率減少（諸侯警惕）
      recentMonths: 12,        // 「近期」的長度（月）
    },
    // ---------- 弱勢翻盤（#21）----------
    underdog: {
      maxCities: 2,            // 玩家只剩這麼多城以下時視為弱勢
      chance: 0.12,            // 弱勢時每月有在野名將慕名來投的機率
      cooldown: 8,             // 兩次來投至少間隔的月數
      loyalty: 75,             // 來投武將的忠誠
    },
    // ---------- 結局評價 ----------
    record: {
      gradeYears: [8, 12, 16, 22], // 統一天下花的年數不超過此值：S／A／B／C，超過為 D（困難升一級、容易降一級）
      losePeak: 10,            // 覆滅時：曾據有此數以上的城評 C，否則 D
    },
    // ---------- 漢獻帝（js/emperor.js）----------
    emperor: {
      diplo: 0.12,             // 擁天子者：外交（同盟、停戰、勸降）成功率加值
      recruit: 0.05,           // 擁天子者：登用、挖角成功率加值
      promoteDiscount: 0.5,    // 擁天子者晉爵為公、王的花費倍率（天子冊封）
      abdicateEnvy: 1.5,       // 受禪稱帝：其他勢力友好度下降的倍率
      usurpEnvy: 2.5,          // 天子仍在卻自行稱帝（僭號）：友好度下降的倍率
      edictCooldown: 6,        // 勅命冷卻月數
      truceMonths: 12,         // 停戰詔：停戰月數
      obey: 0.8, obeyRank: 0.15, obeyMin: 0.3, // 停戰詔服從率＝基礎－對方爵位×係數（下限）
      defyRelation: 15,        // 抗旨：其他勢力對抗旨者友好度下降
      rebelRelation: 30,       // 討逆詔：其他勢力對逆賊友好度下降
      welcomeGold: 500,        // 迎奉流離的天子：都城花費的金
      welcomeLoyalty: 5,       // 迎奉天子：全體武將忠誠上升
      aiWelcome: 0.3,          // 電腦每月迎奉相鄰流離天子的機率
      aiEdict: 0.06,           // 擁天子的電腦每月發討逆詔的機率
    },
    // ---------- 霸業：爵位、都城、里程碑（js/hegemony.js）----------
    hegemony: {
      rankCities: [0, 6, 10, 15], // 晉爵為 群雄／公／王／帝 所需城數
      rankGold: [0, 2000, 4000, 8000], // 晉爵時都城要花的金
      rankLoyalty: 6,          // 晉爵時全體武將忠誠上升
      rankOrder: 5,            // 晉爵時各城民心上升
      rankPower: 0.03,         // 每一級爵位的戰力加成
      rankRecruit: 0.03,       // 每一級爵位的登用、挖角成功率加值
      envyRank: 2,             // 稱王（含）以上招人忌
      envyRelation: 15,        // 稱王時其他勢力友好度下降（稱帝再多一倍）
      emperorCoalition: 1.6,   // 玩家稱帝後包圍網機率倍率
      capitalDef: 1.12,        // 守都城的戰力倍率
      capitalOrder: 1,         // 都城每月民心上升（天子腳下，治安較好）
      capitalLoss: 10,         // 都城陷落時全體武將忠誠下降
      moveCost: 1000,          // 遷都花費（舊都城的金）
      moveOrder: 10,           // 遷都後舊都城民心下降
      milestoneCities: [5, 10, 15, 20], // 霸業里程碑：據有城數
      milestoneGenerals: [10, 20, 30],  // 霸業里程碑：麾下武將數
      milestoneGold: [800, 1500, 2500, 4000], // 第 1～4 個門檻的獎金（入都城）
      milestoneLoyalty: 4,     // 達成里程碑時全體武將忠誠上升
      aiChance: 0.15,          // 電腦達成晉爵條件時每月晉爵的機率
      aiGoldMult: 1.5,         // 電腦都城的金需有晉爵花費的幾倍才會晉爵
    },
    // ---------- 戰中良機：火攻、伏兵 ----------
    // 每一段（phaseRounds 回合）有機率出現良機；玩家手動指揮時可選擇是否發動，電腦與自動戰鬥遇到就發動
    tactics: {
      fireBase: 0.08, ambushBase: 0.08, // 每段出現良機的基本機率（再加上特技的 fire、ambush）
      fireRiver: 1.8,          // 沿江城市火攻良機倍率
      fireDry: 1.4,            // 秋冬（九月～二月）天乾物燥，火攻良機倍率
      fireRain: 0.5,           // 夏季（五～七月）多雨，火攻良機倍率
      ambushMountain: 1.8,     // 山地城市伏兵良機倍率
      floodBase: 0.06,         // 水攻良機基本機率（再加上特技的 flood）
      floodRiver: 2.2,         // 沿江城市水攻良機倍率
      floodPlain: 0.35,        // 不沿江的城市水攻良機倍率（只能引河灌城，機會少）
      floodRain: 1.8,          // 雨季（六～九月）江河暴漲，水攻良機倍率
      floodDry: 0.3,           // 冬季（十一～二月）水枯，水攻良機倍率
      chanceMax: 0.6,          // 每段良機機率上限
      hitBase: 0.55,           // 發動成功率基準
      hitInt: 0.006,           // 我方智略每高於敵方 1 點，成功率增加
      hitSkill: 0.15,          // 有對應特技的武將主持時，成功率加值
      hitMin: 0.25, hitMax: 0.92, // 成功率上下限
      fireDealt: 2.6,          // 火攻成功：該回合對敵傷害倍率
      fireWall: 40,            // 火攻成功（攻方）：城防再減少
      ambushDealt: 2.2,        // 伏兵成功：該回合對敵傷害倍率
      ambushTaken: 0.6,        // 伏兵成功：該回合我方損失倍率
      floodDealt: 2.8,         // 水攻成功：該回合對敵傷害倍率
      floodWall: 80,           // 水攻成功（攻方）：城防再減少（大水泡壞城牆）
      failTaken: 1.35,         // 發動失敗：該回合我方損失倍率
    },
    // ---------- 武將特技（誰有哪個特技寫在 data.js 的 SKILL_OF）----------
    // atk 進攻戰力倍率、def 守城戰力倍率、duel 單挑武力加值、scheme 計略發動率加值、
    // fire 火攻機會、ambush 伏兵機會、awe 開戰時敵軍膽寒的兵力比例、charge 騎兵衝鋒加成、volley 弩兵齊射加成、
    // rush 首回合急襲加成、sturdy 我方損失減少、escape 城破必定突圍、gov 內政效果倍率、recruit 登用挖角加值、
    // benevolence 君主仁德：全勢力忠誠下降機率倍率
    skills: {
      神算: { scheme: 0.2, fire: 0.3, ambush: 0.2 }, 火神: { scheme: 0.1, fire: 0.35 }, 火計: { scheme: 0.08, fire: 0.3 },
      苦肉: { fire: 0.15, sturdy: 0.1 }, 連環: { scheme: 0.15, fire: 0.15 }, 鷹視: { scheme: 0.12, def: 1.15 },
      鬼謀: { scheme: 0.18, ambush: 0.15 }, 毒士: { scheme: 0.12, ambush: 0.2 }, 王佐: { gov: 1.5, scheme: 0.05 },
      謀主: { scheme: 0.12 }, 奇謀: { scheme: 0.1, ambush: 0.15 }, 軍略: { scheme: 0.1, atk: 1.05 }, 智囊: { scheme: 0.12 },
      剛直: { scheme: 0.1, def: 1.1 }, 監軍: { scheme: 0.08, def: 1.1 }, 鐵膽: { def: 1.15 }, 遠見: { recruit: 0.12, scheme: 0.05 },
      奸雄: { atk: 1.1, recruit: 0.12, flood: 0.1 }, 仁德: { benevolence: 0.5, recruit: 0.1 }, 制衡: { def: 1.1, benevolence: 0.7 },
      小霸王: { atk: 1.25, duel: 5 }, 江東虎: { atk: 1.15, duel: 4 }, 名門: { recruit: 0.1, def: 1.05 },
      威震: { atk: 1.15, duel: 6, awe: 0.06, flood: 0.25 }, 咆哮: { atk: 1.1, duel: 8, awe: 0.05 }, 單騎: { duel: 6, escape: 1, atk: 1.05 },
      飛將: { atk: 1.3, duel: 10 }, 錦馬: { charge: 0.4, duel: 5 }, 虎痴: { duel: 6, def: 1.1 }, 惡來: { duel: 6, def: 1.15 },
      神射: { volley: 0.4, duel: 3 }, 神速: { atk: 1.1, rush: 0.3 }, 剛烈: { atk: 1.1, duel: 4 }, 遼來: { awe: 0.08, atk: 1.15 },
      奇襲: { ambush: 0.25, atk: 1.05 }, 白衣: { ambush: 0.25, scheme: 0.05 }, 狂骨: { atk: 1.15 }, 治軍: { sturdy: 0.12, def: 1.05 },
      鐵壁: { def: 1.3 }, 巧變: { atk: 1.08, def: 1.08, ambush: 0.1 }, 抬櫬: { atk: 1.12, duel: 4 }, 陷陣: { atk: 1.2 },
      勇將: { atk: 1.08, duel: 4 }, 不屈: { sturdy: 0.2 },
    },
    // ---------- 寶物（誰持有寫在 js/treasures.js；效果鍵與特技相同，和特技一起計算）----------
    treasures: {
      方天畫戟: { duel: 8, atk: 1.05 }, 青龍偃月刀: { duel: 7, atk: 1.05 }, 丈八蛇矛: { duel: 7, awe: 0.03 },
      雌雄一對劍: { duel: 3, recruit: 0.05 }, 古錠刀: { duel: 4, atk: 1.05 }, 倚天劍: { duel: 3, atk: 1.05 },
      青釭劍: { duel: 5 }, 雙鐵戟: { duel: 5, def: 1.05 }, 鳳嘴刀: { duel: 5 },
      赤兔馬: { duel: 4, escape: 1, rush: 0.15 }, 的盧: { duel: 2, escape: 1 }, 絕影: { escape: 1, rush: 0.1 }, 白馬: { charge: 0.2 },
      孫子兵法: { scheme: 0.1, ambush: 0.1 }, 孟德新書: { scheme: 0.08, atk: 1.03 }, 太平要術: { scheme: 0.1, fire: 0.1 },
      兵法二十四篇: { scheme: 0.1, def: 1.05 }, 傳國玉璽: { recruit: 0.1, gov: 1.1 },
    },
    treasure: {
      searchBase: 0.15,        // 搜索時找到城中無主寶物的基本機率
      searchIntDiv: 400,       // 再加上 智略/此值（智略 100 → +25%）
      rewardLoyalty: 25,       // 賞賜寶物時忠誠上升
      aiGiveBelow: 75,         // 電腦君主把寶物賞給忠誠低於此值的武將
      offerBonus: 0.25,        // 外交同盟、停戰時獻上寶物，成功率加此值（成功才送出）
      rumorChance: 0.05,       // 每月有此機率傳出某件無主寶物的下落（每件只傳一次）
    },
    // ---------- 世界：隨機事件、包圍網、犒賞 ----------
    world: {
      randomChance: 0.3,       // 每月發生一件地方隨機事件的機率
      playerBias: 0.6,         // 隨機事件落在玩家城市的機率
      coalitionShare: 0.38,    // 玩家城數達全圖此比例時，其他勢力可能組成包圍網
      coalitionChance: 0.25,   // 達到條件後每月組成包圍網的機率
      coalitionCooldown: 48,   // 兩次包圍網至少間隔的月數
      feastPer: 25,            // 犒賞三軍：每此數量的兵花 1 金（至少 200）
      feastTrain: 10, feastOrder: 5, feastLoyalty: 3, // 犒賞效果：訓練、民心、城中武將忠誠
    },
    // ---------- 忠誠 ----------
    loyalty: {
      driftBase: 0.06,         // 每月忠誠下降的基本機率
      driftAmbition: 0.3,      // 野心（統武智平均）每高於 60 一點，機率 +此值/100
      driftCha: 0.1,           // 君主魅力每高於 60 一點，機率 −此值/100
      dropMin: 1, dropMax: 3,  // 每次下降的點數
      floor: 25,               // 自然下降的下限
      desertBelow: 35,         // 忠誠低於此值時可能出奔
      desert: 0.04,            // 出奔的每月機率
    },
    // ---------- 多人連線 ----------
    net: {
      beatMs: 2000,            // 本機測試模式：在線心跳間隔（毫秒）
      offlineMs: 7000,         // 本機測試模式：超過此時間沒心跳就算離線
      replyWaitMs: 15000,      // 非房主下指令後，等房主回覆的上限（毫秒）
      boardSize: 10,           // 排行榜每個劇本顯示前幾名
      maxPlayers: 6,           // 一個房間最多幾位玩家
    },
    // ---------- 難易度 ----------
    difficulty: {
      easy: { label: '容易', playerIncome: 1.2, aiIncome: 0.8, playerPower: 1.1, aiPower: 1, aiAggro: 1.15, recruit: 0.1 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1, recruit: 0 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.25, playerPower: 1, aiPower: 1.1, aiAggro: 0.92, recruit: 0 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
