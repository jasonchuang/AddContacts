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
      phaseRounds: 4,          // 手動指揮時，每下一次指令打幾回合
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, // 突擊：對敵傷害、我方損失倍率
      hold: { dealt: 0.75, taken: 0.65 },    // 穩守
      schemeSuccess: 1.9,      // 主動計略成功時對敵傷害倍率
      schemeFail: 1.2,         // 主動計略失敗時我方損失倍率
      schemeMin: 0.15, schemeMax: 0.85, // 主動計略成功率上下限
      passiveScheme: 1.5,      // 智略 75 以上自動用計（或識破反擊）時的倍率
    },
    units: {
      counter: 1.3, countered: 0.8, // 兵種相剋：剋制方、被剋方
      apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 }, // 主將兵種適性
      cavCharge: 0.12,         // 攻方騎兵比例帶來的戰力加成
      xbowWall: 0.15,          // 守方弓足輕比例帶來的戰力加成
      spearSturdy: 0.1,        // 槍兵比例減少的損失
      chargeIntoSpear: 1.25,   // 騎兵衝上槍陣時我方損失倍率
    },
    // ---------- 單挑 ----------
    // ---------- 寶物（清單與持有人見 js/treasures.js） ----------
    treasures: { 宗三左文字: { duel: 4, atk: 1.04 }, 壓切長谷部: { duel: 3 }, 蜻蛉切: { duel: 6 }, 大般若長光: { duel: 5 }, 風林火山旗: { atk: 1.06 }, 飯綱明神前立兜: { duel: 3, def: 1.06 },
      九十九茄子: { def: 1.05 }, 平蜘蛛釜: { def: 1.08 }, 雷切: { duel: 6 }, 大三日月前立: { duel: 4 }, 日本號: { duel: 5 }, 孫子抄本: { atk: 1.04, def: 1.04 }, 放生月毛: { escape: 1 }, 百段: { escape: 1 } },
    treasure: {
      searchBase: 0.15,        // 搜索時找到城中無主寶物的基本機率
      searchIntDiv: 400,       // 再加上 智略/此值
    },
    duel: {
      autoChance: 0.6,         // 電腦戰鬥中，雙方猛將夠強時自動單挑的機率
      moraleLoss: 0.15,        // 單挑落敗方兵力損失
      hitBase: 0.6, hitMin: 0.35, hitMax: 0.9, // 命中率 = 基礎 + 武力差/60
      critBase: 0.12,          // 會心一擊基本機率（武力 85 以上再加）
      critMult: 1.8,
    },
    // ---------- 特技（誰有哪個特技見 js/data.js 的 skills） ----------
    // atk 出征戰力倍率、def 守城戰力倍率、few 兵力劣勢時再乘、scheme 計略率加值、duel 單挑武力加值；desc 為畫面說明
    skills: {
      天下布武: { desc: '以少擊眾：進攻戰力 ×1.25、守城戰力 ×1.1、兵力劣勢時再 ×1.2', atk: 1.25, def: 1.1, few: 1.2 },
      人心所向: { desc: '能說善道：進攻戰力 ×1.05、計略率大幅提高', atk: 1.05, scheme: 0.14 },
      破釜: { desc: '打破水缸，有進無退：進攻戰力 ×1.2', atk: 1.2 },
      長槍: { desc: '三間半長槍：進攻戰力 ×1.1、單挑武力 +4', atk: 1.1, duel: 4 },
      忍耐: { desc: '不如歸不啼，等到牠啼：進攻戰力 ×1.1、守城戰力 ×1.2、兵力劣勢時再 ×1.1', def: 1.2, atk: 1.1, few: 1.1 },
      不傷: { desc: '一生五十餘戰未受一傷：進攻戰力 ×1.15、單挑武力 +8', atk: 1.15, duel: 8 },
      夜襲: { desc: '熟知山路的奇襲：進攻戰力 ×1.12、計略率提高', atk: 1.12, scheme: 0.06 },
      影衛: { desc: '率伊賀眾潛入：計略率提高、單挑武力 +4', scheme: 0.1, duel: 4 },
      治國: { desc: '擔任城代時收入加倍' },
      風林火山: { desc: '疾如風、徐如林：進攻戰力 ×1.3、守城戰力 ×1.15、計略率提高', atk: 1.3, def: 1.15, scheme: 0.08 },
      赤備: { desc: '全軍朱紅甲冑：進攻戰力 ×1.2、單挑武力 +4', atk: 1.2, duel: 4 },
      不死身: { desc: '數十戰未受傷：進攻戰力 ×1.05、守城戰力 ×1.2', def: 1.2, atk: 1.05 },
      善退: { desc: '進退有度：守城戰力 ×1.2、計略率提高', def: 1.2, scheme: 0.06 },
      啄木鳥: { desc: '獨眼軍師的奇謀：計略率大幅提高', scheme: 0.16 },
      調略: { desc: '不戰而取城：計略率大幅提高', scheme: 0.15 },
      車懸: { desc: '輪番突擊、勢如車輪：進攻戰力 ×1.32、守城戰力 ×1.1、兵力劣勢時再 ×1.1', atk: 1.32, def: 1.1, few: 1.1 },
      先鋒: { desc: '有他在前，敵軍先怯：進攻戰力 ×1.16、單挑武力 +3', atk: 1.16, duel: 3 },
      黃斑: { desc: '擋下武田六次進攻：守城戰力 ×1.25', def: 1.25 },
      劍聖: { desc: '新陰流：單挑武力 +9', duel: 9 },
      相模獅子: { desc: '小田原城固若金湯：進攻戰力 ×1.12、守城戰力 ×1.3、計略率提高', def: 1.3, atk: 1.12, scheme: 0.06 },
      地黃八幡: { desc: '黃旗一出，敵軍喪膽：進攻戰力 ×1.18、單挑武力 +4', atk: 1.18, duel: 4 },
      今孔明: { desc: '算無遺策：守城戰力 ×1.08、計略率大幅提高', scheme: 0.18, def: 1.08 },
      江北之鷹: { desc: '野良田以寡擊眾：進攻戰力 ×1.18、守城戰力 ×1.08', atk: 1.18, def: 1.08 },
      大太刀: { desc: '五尺三寸的大太刀：單挑武力 +7', duel: 7 },
      劍豪將軍: { desc: '得劍聖親授：守城戰力 ×1.05、單挑武力 +6', duel: 6, def: 1.05 },
      梟雄: { desc: '做常人不敢做的事：守城戰力 ×1.1、計略率大幅提高', scheme: 0.16, def: 1.1 },
      鬼十河: { desc: '帶傷上陣：進攻戰力 ×1.16、單挑武力 +3', atk: 1.16, duel: 3 },
      一向一揆: { desc: '信徒死戰不退：守城戰力 ×1.28', def: 1.28 },
      狙擊: { desc: '百步穿楊：進攻戰力 ×1.12、守城戰力 ×1.18', def: 1.18, atk: 1.12 },
      謀神: { desc: '一生二百餘戰，多半勝在開戰之前：進攻戰力 ×1.12、守城戰力 ×1.12、計略率大幅提高', scheme: 0.2, atk: 1.12, def: 1.12 },
      鬼吉川: { desc: '山陰無敵手：進攻戰力 ×1.22、守城戰力 ×1.08', atk: 1.22, def: 1.08 },
      深謀: { desc: '深思熟慮：計略率提高', scheme: 0.12 },
      七難八苦: { desc: '越是絕境越強：進攻戰力 ×1.1、兵力劣勢時再 ×1.2、單挑武力 +3', atk: 1.1, few: 1.2, duel: 3 },
      一領具足: { desc: '一聲號令即刻集結：進攻戰力 ×1.16、守城戰力 ×1.12', atk: 1.16, def: 1.12 },
      雷神: { desc: '坐轎督戰，未嘗敗北：進攻戰力 ×1.25、守城戰力 ×1.18、兵力劣勢時再 ×1.12', atk: 1.25, def: 1.18, few: 1.12 },
      釣野伏: { desc: '誘敵、伏兵、包圍：進攻戰力 ×1.18、守城戰力 ×1.12、兵力劣勢時再 ×1.2', atk: 1.18, def: 1.12, few: 1.2 },
      軍配: { desc: '借力使力：進攻戰力 ×1.1、計略率大幅提高', atk: 1.1, scheme: 0.16 },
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
    // ---------- 登用 ----------
    recruit: {
      freeBase: 0.15, freeCha: 0.55, freeMax: 0.85,         // 在野武將：基礎＋魅力/100×係數
      prisonerBase: 0.05, prisonerCha: 0.45, prisonerMax: 0.6, // 俘虜
      rulerExecute: 0.4,                                        // 電腦俘虜敵方君主時斬首的機率（否則釋放）
    },
    // ---------- 難易度 ----------
    difficulty: {
      easy: { label: '容易', playerIncome: 1.2, aiIncome: 0.8, playerPower: 1.1, aiPower: 1, aiAggro: 1.15, recruit: 0.1 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1, recruit: 0 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.25, playerPower: 1, aiPower: 1.1, aiAggro: 0.92, recruit: 0 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
