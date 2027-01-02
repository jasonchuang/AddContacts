/* 蒙古帝國手感數值表：遊戲平衡相關的數字集中在這裡，意義見 SPEC.md。
 * 改完請跑：node europe/test/engine.test.js mongol 與 node europe/tools/playtest.js mongol all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.085, wallPerDefense: 1000, wallWearMin: 4, wallWearMax: 14, maxRounds: 16, routDefender: 0.25, routAttacker: 0.35, retreatLoss: 0.06, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.12, schemeMax: 0.9, passiveScheme: 1.4,
    },
    units: {
      counter: 1.22, countered: 0.84, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      cavPower: 1.22, artPower: 0.85, guardPower: 1.45, shockBlock: 0.62, shockFail: 1.2,
      airPower: 1, airWinter: 1, airStrike: 0, navyPort: 1.6, navyInland: 0.3, navalGun: 1.4, infSturdy: 0.12, airSturdy: 0, tankIntoArt: 1.2,
      feint: 0.25,                              // 詐敗：騎射佔的比例越高，誘敵越容易成功
      siege: 3.2, siegeFloor: 0.25, artWall: 90, // 投石機佔出陣兵力的比例 × siege＝城牆失效的程度（最多剩 siegeFloor）；artWall 每回合打掉的工事
    },
    war: {
      seaNavy: 0.2, railRange: 3, aggro: 1.2, carry: 3, seaThreat: true, aiMin: 6000,
      trenchFrom: [1100, 1], trenchMax: 0, trenchDef: 0, trenchArt: 0, trenchTank: 0, trenchFloor: 1, breakthrough: 0.55, // 騎射夠多，破營後可以再行動一次
      coldPower: 1, coldLoss: 0, supplyLoss: 0,
      capitulate: 2, escape: 0.7, captiveMonths: 3,
      scoreSide: 2, scoreMine: 3, scoreOut: 8, scoreJoin: 0, rankA: 70, rankB: 50, rankC: 30,
      ranks: {
        1189: { A: [140, 90, 50], B: [75, 50, 30] }, 1211: { A: [100, 70, 40], B: [40, 20, 0] }, 1219: { A: [100, 70, 45], B: [55, 35, 15] },
        1236: { A: [115, 80, 45], B: [50, 35, 22] }, 1256: { A: [85, 65, 45], B: [60, 48, 36] }, 1268: { A: [105, 75, 45], B: [50, 35, 20] },
      },
    },
    // 眾望（統一草原）：start 開局、drift 每季往 base 靠近、gain／lose 得失一處營地、cost／perCha 大宴；
    // follow 眾望高的一方，每季從相鄰敵營吸引來投的部眾比例（每差 1 點）、followMax 上限、followMin 差多少才開始
    renown: {
      start: { 1189: { mongol: 45, kereit: 55, jadaran: 48, tayichiud: 30, tatar: 36, merkit: 32, naiman: 45 } },
      base: 40, drift: 0.6, gain: 4, lose: 5, cost: 120, perCha: 13, follow: 0.0009, followMin: 8, followMax: 0.03, aiGold: 700,
    },
    // 勸降：base 基本機會、ratio 每多一倍兵力、relief 敵方援軍、order 民心、cha 使者聲望、core 核心城市、ruler 君主在城、wall 工事、renown 眾望差距、max 上限
    submit: { cost: 100, base: 0.02, ratio: 0.15, ratioMax: 0.5, relief: 0.14, order: 0.0045, cha: 0.004, core: 0.12, ruler: 0.4, wall: 0.00025, renown: 0.004, max: 0.75, keep: 0.6, join: 0.45, again: 4, againCut: 0.5, minTroops: 4000, aiMin: 0.28 },
    // 各劇本蒙古一方的戰力倍率（多路並進、統一號令；對手則各守各的）
    might: { 1211: 1.25, 1219: 1.65, 1236: 1.55, 1256: 1.25, 1268: 1.3 },
    // 驛站：離根據地 free 站以內沒有影響，每多一站戰力 -per，最低 floor；lost 是斷了聯絡時當作幾站
    yam: { cost: 250, free: 2, per: 0.08, floor: 0.6, lost: 6, aiGold: 600, aiBelow: 0.95 },
    // 遷工匠：最多走幾站、原城商貿損失
    artisan: { cost: 300, range: 3, commerce: 20, aiGold: 900 },
    // 部族潰散：剩下的營地有多少人馬留下、將領改投的機會
    scatter: { keep: 0.6, join: 0.4 },
    economy: {
      commerceGold: 0.35, harvestMonth: 7, harvestPerFarm: 30, upkeepPer: 200, foodPer: 40, troopCapPop: 0.08, troopCapMin: 18000, draftPerCha: 60, occupied: 0.75, desertUnpaid: 0.05, desertStarve: 0.1,
    },
    trade: { minCommerce: 120, buyPrice: 12, sellPrice: 8, harvestMult: 0.8, springMult: 1.25, polBonus: 0.004, maxPerCommerce: 20 },
    gift: { relPer100: 3, foodPerGold: 10, relMax: 60, chaBonus: 0.005, inviteBase: 0.25, inviteRel: 0.6, inviteEdge: 0.015, inviteLean: 0.12, inviteMax: 0.6, driftChance: 0.01 },
    difficulty: {
      easy: { label: '容易', playerIncome: 1.25, aiIncome: 0.85, playerPower: 1.15, aiPower: 1, aiAggro: 1.15 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.2, playerPower: 1, aiPower: 1.1, aiAggro: 0.92 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
