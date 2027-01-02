/* 拿破崙戰爭手感數值表：遊戲平衡相關的數字集中在這裡，每個數值的意義見 SPEC.md「手感數值」一節。
 * 改完請跑：node europe/test/engine.test.js napoleon 與 node europe/tools/playtest.js napoleon all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.085, wallPerDefense: 3200, wallWearMin: 4, wallWearMax: 14, maxRounds: 16, routDefender: 0.25, routAttacker: 0.35, retreatLoss: 0.08, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.15, schemeMax: 0.85, passiveScheme: 1.4,
    },
    units: {
      counter: 1.25, countered: 0.82, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      // cavPower／artPower／guardPower：每兵戰力；shockBlock：守方步兵佔陸軍到這個比例就能結成方陣擋下騎兵衝鋒；shockFail：衝鋒撞上方陣時的損失倍率
      cavPower: 1.25, artPower: 1.3, guardPower: 1.7, shockBlock: 0.72, shockFail: 1.2,
      airPower: 1, airWinter: 1, airStrike: 0, navyPort: 1.6, navyInland: 0.3, navalGun: 2, infSturdy: 0.1, airSturdy: 0, tankIntoArt: 1.2, artWall: 18,
    },
    war: {
      seaNavy: 0.2, seaNavyBrit: 0.12, seaNavyFoe: 0.28, seaNavyTrafalgar: 0.4, railRange: 2, aggro: 1,
      trenchFrom: [1914, 11], trenchMax: 0, trenchDef: 0, trenchArt: 1, trenchTank: 1, trenchFloor: 1, breakthrough: 0.25, // 這個時代沒有戰壕
      coldPower: 0.75, coldLoss: 0.08, supplyLoss: 0.02,
      capitulate: 3, escape: 0.75, captiveMonths: 4,
      navalBlockade: 0.94, continental: 0.5, continentalMin: 0.7, continentalCost: 0.95, subsidy: 500,
      scoreSide: 2, scoreMine: 3, scoreOut: 8, scoreJoin: 0, rankA: 70, rankB: 50, rankC: 35,
    },
    economy: {
      commerceGold: 0.35, harvestMonth: 8, harvestPerFarm: 30, upkeepPer: 250, foodPer: 40, troopCapPop: 0.08, troopCapMin: 20000, draftPerCha: 100, occupied: 0.5, desertUnpaid: 0.05, desertStarve: 0.1,
    },
    trade: { minCommerce: 200, buyPrice: 12, sellPrice: 8, harvestMult: 0.8, springMult: 1.25, polBonus: 0.004, maxPerCommerce: 20 },
    gift: { relPer100: 3, foodPerGold: 10, relMax: 60, chaBonus: 0.005, inviteBase: 0.25, inviteRel: 0.6, inviteEdge: 0.015, inviteLean: 0.12, inviteMax: 0.6, driftChance: 0.02 },
    difficulty: {
      easy: { label: '容易', playerIncome: 1.25, aiIncome: 0.85, playerPower: 1.15, aiPower: 1, aiAggro: 1.15 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.2, playerPower: 1, aiPower: 1.1, aiAggro: 0.92 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
