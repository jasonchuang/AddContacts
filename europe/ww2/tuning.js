/* 二戰手感數值表：遊戲平衡相關的數字集中在這裡，每個數值的意義見 SPEC.md「手感數值」一節。
 * 改完請跑：node europe/test/engine.test.js ww2 與 node europe/tools/playtest.js ww2 all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.075, wallPerDefense: 2800, wallWearMin: 3, wallWearMax: 12, maxRounds: 20, routDefender: 0.22, routAttacker: 0.35, retreatLoss: 0.08, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.15, schemeMax: 0.85, passiveScheme: 1.4,
    },
    units: {
      counter: 1.25, countered: 0.82, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      tankPower: 1.7, artPower: 1.15, airPower: 1.4, airWinter: 0.5, airStrike: 2, navyPort: 1.6, navyInland: 0.3, navalGun: 2, infSturdy: 0.1, airSturdy: 0.4, tankIntoArt: 1.25, artWall: 18,
    },
    war: {
      seaNavy: 0.15, railRange: 3, aggro: 0.96,
      trenchFrom: [1939, 9], trenchMax: 2, trenchDef: 0.12, trenchArt: 1, trenchTank: 2.5, trenchFloor: 0.35, breakthrough: 0.2, exploit: true, seaThreat: true, carry: 6, convoy: 30000,
      coldPower: 0.75, coldLoss: 0.04,
      capitulate: 3, escape: 0.7, captiveMonths: 5,
      airEdge: 0.15, uboat: 0.88, lendLease: 1.2, bombingFrom: [1943, 1], bombingPerYear: 0.2, bombingMin: 0.5, noOil: 0.88, fuelFrom: [1944, 8], fuelPerMonth: 0.015, fuelMin: 0.8,
      usMonthly: 9000, usSurge: [1944, 6], usSurgeMult: 1.8, usSupply: 0.35, uralMonthly: 11000, uralGold: 260, uralFood: 1500,
      scoreSide: 2, scoreMine: 3, rankA: 70, rankB: 50, rankC: 35,
      // 停戰評等門檻 [甲, 乙, 丙]，依劇本與陣營：和電腦代打的平均表現相比，做得更好才有高評等
      // 小國亡國時的評等 [甲, 乙, 丙]：參戰後撐過的月數
      hold: { 1938: { poland: [10, 6, 4], czech: [14, 9, 5] } },
      ranks: { leyte: { A: [62, 57, 50], B: [45, 39, 30] }, 1938: { A: [135, 105, 75], B: [65, 45, 20] }, 1940: { A: [110, 85, 60], B: [80, 55, 30] }, 1942: { A: [150, 120, 90], B: [45, 15, -20] }, 1944: { A: [110, 90, 65], B: [30, 0, -40] } },
    },
    // 太平洋（中途島劇本）：島嶼戰場的兵種加權；日本失去油源與遭潛艇封鎖的減收；美國增產與每月援軍
    isle: { navy: 1.25, air: 1.3, art: 0.9, tank: 0.5 },
    pacific: { oil: 0.12, subFrom: [1943, 1], subPerYear: 0.15, subMax: 0.35, incomeMin: 0.45, usFrom: [1943, 1], usPerYear: 0.25, usMax: 1.6, usMonthly: 7000 },
    economy: {
      commerceGold: 0.35, harvestMonth: 8, harvestPerFarm: 30, upkeepPer: 250, foodPer: 40, troopCapPop: 0.08, troopCapMin: 20000, draftPerCha: 100, occupied: 0.4, desertUnpaid: 0.05, desertStarve: 0.1,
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
