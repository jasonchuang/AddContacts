/* 美國統一手感數值表：遊戲平衡相關的數字集中在這裡，意義見 SPEC.md。
 * 改完請跑：node europe/test/engine.test.js usa 與 node europe/tools/playtest.js usa all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.085, wallPerDefense: 3000, wallWearMin: 4, wallWearMax: 14, maxRounds: 16, routDefender: 0.25, routAttacker: 0.35, retreatLoss: 0.08, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.15, schemeMax: 0.85, passiveScheme: 1.4,
    },
    units: {
      counter: 1.22, countered: 0.84, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      cavPower: 1.25, artPower: 1.3, guardPower: 1.5, shockBlock: 0.72, shockFail: 1.2,
      airPower: 1, airWinter: 1, airStrike: 0, navyPort: 1.6, navyInland: 0.3, navalGun: 2, infSturdy: 0.1, airSturdy: 0, tankIntoArt: 1.2, artWall: 18,
    },
    war: {
      seaNavy: 0.2, seaNavyBrit: 0.1, seaNavyFrance: 0.15, seaNavyUS: 0.12, seaNavyFoe: 0.35, railRange: 3, aggro: 1, carry: 3, seaThreat: true,
      trenchFrom: [1864, 6], trenchMax: 2, trenchDef: 0.12, trenchArt: 0.8, trenchTank: 0, trenchFloor: 0.4, breakthrough: 0.3, // 戰壕：1864 年彼得斯堡圍城以後
      coldPower: 1, coldLoss: 0, supplyLoss: 0,
      capitulate: 3, escape: 0.75, captiveMonths: 4,
      frenchAid: 1.25, embargo: 0.8,
      scoreSide: 2, scoreMine: 3, scoreOut: 8, scoreJoin: 0, rankA: 70, rankB: 50, rankC: 30,
      ranks: { 1775: { A: [55, 40, 25], B: [75, 55, 35] }, 1861: { A: [80, 60, 45], B: [45, 32, 20] }, 1846: { A: [80, 65, 45], B: [50, 35, 20] } },
    },
    // 戰意：start 開局、month 每月自然下降、lose 丟一座城、gain 多一座城；歸零就談和退出
    will: {
      1775: { britain: { label: '英國戰意', start: 90, month: 0.42, lose: 3, gain: 3, quit: '倫敦的國會不願再打下去了。英國承認北美十三州獨立，戰爭結束。', title: '英國國會願不願意繼續這場遠在大洋另一邊的戰爭：每月下降，丟城與敗仗降得更快；歸零就承認獨立' } },
      1846: { usa: { label: '國內支持', start: 92, month: 1.5, lose: 7, gain: 1.5, quit: '國會與輿論不願再為這場戰爭付出代價，美國撤軍議和。', title: '美國國內對戰爭的支持：每月下降，丟城降得更快；歸零就撤軍議和' } },
      1861: { usa: { label: '北方戰意', start: 85, month: 1.15, lose: 5, gain: 2.5, quit: '北方厭倦了看不到盡頭的傷亡名單。聯邦政府同意停戰，邦聯成為另一個國家。', title: '北方民意願不願意繼續打下去：每月下降，丟城降得更快、攻下城市會回升；歸零就停戰' } },
    },
    frontier: {
      settle0: 8, settleCost: 120, settlePol: 9, foundCost: 400, foundTroops: 3000, stateOrder: 55, stateCommerce: 60, statePop: 1.3,
      grow: 0.9, growNear: 1.3, growRail: 1.8, growWar: 0.5, migrate: 0.006, aiFound: 0.09,
      railCost: 700, railCommerce: 60, rail0: ['波士頓', '紐約', '費城', '華盛頓', '里奇蒙', '奇利科西', '底特律', '芝加哥', '聖路易', '路易斯維爾', '納什維爾', '查爾斯頓', '米利奇維爾', '新埃科塔', '莫比爾', '紐奧良'],
      priceBase: 1500, priceCommerce: 6, pricePop: 30, buyBase: 0.08, buyRel: 0.7, buyMax: 0.75,
      homeLand: 55, homeTime: 35, homeMeter: 0.1, courtMeter: 80, courtOrder: 80, bison: 0.06, bisonMin: 0.45,
      usBase: 30, usStar: 5, usCity: 1, usBroken: 5, usKept: 8,
    },
    meter: { decay: 0.7, cost: 60, perCha: 14, power: 0.35, income: 0.25 },
    blockade: { base: 0.95, port: 0.35, year: 0.07, min: 0.45, emancipation: 0.9, north: 1.05, volunteers: 1200 },
    economy: {
      commerceGold: 0.35, harvestMonth: 8, harvestPerFarm: 30, upkeepPer: 200, foodPer: 40, troopCapPop: 0.05, troopCapMin: 14000, draftPerCha: 60, occupied: 0.6, desertUnpaid: 0.05, desertStarve: 0.1,
    },
    trade: { minCommerce: 180, buyPrice: 12, sellPrice: 8, harvestMult: 0.8, springMult: 1.25, polBonus: 0.004, maxPerCommerce: 20 },
    gift: { relPer100: 3, foodPerGold: 10, relMax: 60, chaBonus: 0.005, inviteBase: 0.25, inviteRel: 0.6, inviteEdge: 0.015, inviteLean: 0.12, inviteMax: 0.6, driftChance: 0 },
    difficulty: {
      easy: { label: '容易', playerIncome: 1.25, aiIncome: 0.85, playerPower: 1.15, aiPower: 1, aiAggro: 1.15 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.2, playerPower: 1, aiPower: 1.1, aiAggro: 0.92 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
