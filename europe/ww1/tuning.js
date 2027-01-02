/* 一戰手感數值表：遊戲平衡相關的數字集中在這裡，每個數值的意義見 SPEC.md「手感數值」一節。
 * 改完請跑：node europe/test/engine.test.js ww1 與 node europe/tools/playtest.js ww1 all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.07, wallPerDefense: 2500, wallWearMin: 3, wallWearMax: 12, maxRounds: 20, routDefender: 0.2, routAttacker: 0.35, retreatLoss: 0.08, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.15, schemeMax: 0.85, passiveScheme: 1.4,
    },
    units: {
      counter: 1.25, countered: 0.82, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      tankPower: 1.5, artPower: 1.2, airPower: 1.3, airWinter: 0.5, airStrike: 2, navyPort: 1.6, navyInland: 0.3, navalGun: 2, infSturdy: 0.1, airSturdy: 0.4, tankIntoArt: 1.25, artWall: 18,
    },
    war: {
      seaNavy: 0.2, railRange: 3, aggro: 1,
      trenchFrom: [1914, 11], trenchMax: 4, trenchDef: 0.2, trenchArt: 1, trenchTank: 2.5, trenchFloor: 0.35, breakthrough: 0.2,
      coldPower: 0.8, coldLoss: 0.03,
      capitulate: 3, escape: 0.75, captiveMonths: 4,
      blockadeYear: 1915, blockadePerYear: 0.1, blockadeMin: 0.6, uboat: 0.85, usMonthly: 8000,
      scoreSide: 2, scoreMine: 3, rankA: 70, rankB: 50, rankC: 35,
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
