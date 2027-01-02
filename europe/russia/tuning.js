/* 俄羅斯帝國手感數值表：遊戲平衡相關的數字集中在這裡，意義見 SPEC.md。
 * 改完請跑：node europe/test/engine.test.js russia 與 node europe/tools/playtest.js russia all 1 */
(function (TK) {
  'use strict';
  TK.TUNING = {
    battle: {
      lossRate: 0.085, wallPerDefense: 2400, wallWearMin: 4, wallWearMax: 14, maxRounds: 16, routDefender: 0.25, routAttacker: 0.35, retreatLoss: 0.08, phaseRounds: 4, aiArmy: 5,
    },
    orders: {
      assault: { dealt: 1.35, taken: 1.25 }, hold: { dealt: 0.75, taken: 0.65 },
      schemeSuccess: 1.9, schemeFail: 1.2, schemeMin: 0.15, schemeMax: 0.85, passiveScheme: 1.4,
    },
    units: {
      counter: 1.25, countered: 0.82, apt: { S: 1.18, A: 1.07, B: 1, C: 0.9 },
      cavPower: 1.25, artPower: 1.3, guardPower: 1.6, shockBlock: 0.72, shockFail: 1.2,
      airPower: 1, airWinter: 1, airStrike: 0, navyPort: 1.6, navyInland: 0.3, navalGun: 2, infSturdy: 0.1, airSturdy: 0, tankIntoArt: 1.2, artWall: 22,
    },
    war: {
      seaNavy: 0.2, seaNavySweden: 0.12, seaNavyAllied: 0.06, seaNavyJapan: 0.08, railRange: 2, aggro: 1.1, carry: 3, seaThreat: true, aiMin: 6000,
      trenchFrom: [1854, 9], trenchMax: 3, trenchDef: 0.12, trenchArt: 1.2, trenchTank: 0, trenchFloor: 0.35, // 壕溝戰只出現在克里米亞與日俄戰爭
      breakthrough: 0.3,
      coldPower: 0.82, coldLoss: 0.06, supplyLoss: 0.015, // 嚴冬：外國軍隊在俄國境內（地圖上標「嚴冬」的城）
      capitulate: 2, escape: 0.75, captiveMonths: 3,
      scoreSide: 2, scoreMine: 3, scoreOut: 8, scoreJoin: 0, rankA: 70, rankB: 50, rankC: 30,
      ranks: { 1700: { A: [110, 80, 50], B: [70, 45, 20] }, 1581: { A: [70, 50, 30], B: [50, 30, 10] }, 1685: { A: [55, 40, 25], B: [70, 50, 30] }, 1768: { A: [80, 60, 40], B: [60, 40, 20] }, 1787: { A: [80, 60, 40], B: [60, 40, 20] }, 1794: { A: [70, 50, 30], B: [40, 25, 10] }, 1853: { A: [70, 50, 30], B: [80, 60, 35] }, 1904: { A: [70, 45, 15], B: [140, 100, 50] } },
    },
    // 改革：每項有等級；cost 每級的金、order 全國民心下降、其餘是效果。power 戰力、income 收入、navy／art 完成時得到的部隊
    reform: {
      1700: {
        army: { cost: [900, 1400, 2000], order: 3, power: 0.09 }, factory: { cost: [1000, 1600], order: 2, income: 0.06, art: 3000 },
        office: { cost: [800, 1300], order: 2, income: 0.05 }, fleet: { cost: [1200, 1800], order: 1, income: 0.04, navy: 5000, outlet: true },
      },
      1581: {
        fur: { who: ['ermak', 'russia'], cost: [500, 900], order: 1, income: 0.1 }, ostrog: { who: ['ermak', 'russia'], cost: [500, 800, 1100], order: 1, defense: 60, power: 0.03 }, gun: { who: ['ermak', 'russia'], cost: [700, 1100], order: 1, power: 0.06, art: 1500 },
        mosque: { who: ['sibir'], cost: [500, 900], order: -4, income: 0.05 }, forge: { who: ['sibir'], cost: [700, 1100, 1500], order: 2, power: 0.08 },
      },
      1685: {
        granary: { who: ['russia'], cost: [600, 1000], order: 2, income: 0.08 }, ostrog: { who: ['russia'], cost: [600, 900, 1200], order: 1, defense: 70, power: 0.03 },
        relay: { who: ['qing'], cost: [1200, 1800], order: 2, income: 0.05, power: 0.03 }, cannon: { who: ['qing'], cost: [1400, 2000], order: 1, power: 0.05, art: 3000 },
      },
      1768: {
        square: { who: ['russia'], cost: [1200, 1700, 2300], order: 2, power: 0.06 }, settle: { who: ['russia'], cost: [1000, 1500], order: 1, income: 0.07 }, blackfleet: { who: ['russia'], cost: [1300, 1900], order: 1, income: 0.04, navy: 5000, outlet: true },
        tott: { who: ['ottoman'], cost: [1300, 1900], order: 2, power: 0.05, art: 4000 }, finance: { who: ['ottoman'], cost: [1000, 1600], order: 3, income: 0.08 },
      },
      1787: {
        square: { who: ['russia'], cost: [1200, 1700, 2300], order: 2, power: 0.06 }, settle: { who: ['russia'], cost: [1000, 1500], order: 1, income: 0.07 }, blackfleet: { who: ['russia'], cost: [1300, 1900], order: 1, income: 0.04, navy: 6000, outlet: true },
        nizam: { who: ['ottoman'], cost: [1300, 1900, 2500], order: 3, power: 0.07 }, finance: { who: ['ottoman'], cost: [1000, 1600], order: 3, income: 0.08 },
      },
      1853: {
        rifle: { who: ['russia', 'ottoman'], cost: [1200, 1700, 2200], order: 1, power: 0.07 }, wagon: { who: ['russia'], cost: [900, 1400], order: 2, income: 0.06 }, sappers: { who: ['russia'], cost: [800, 1200, 1600], order: 1, defense: 60, art: 2000 },
        railway: { who: ['britain', 'france'], cost: [900, 1400], order: 1, income: 0.06, power: 0.04 }, hospital: { who: ['britain', 'france'], cost: [700, 1100], order: -5, power: 0.03 }, tanzimat: { who: ['ottoman'], cost: [900, 1400], order: -3, income: 0.05 },
      },
      1904: {
        transsib: { who: ['russia'], cost: [1300, 1900, 2500], order: 1, power: 0.05, income: 0.05 }, works: { who: ['russia'], cost: [900, 1300], order: 1, defense: 70 }, quickfire: { who: ['russia'], cost: [1200, 1800], order: 1, power: 0.05, art: 3000 },
        loan: { who: ['japan'], cost: [600, 900, 1200], order: 2, income: 0.12 }, howitzer: { who: ['japan'], cost: [1300, 1900], order: 1, power: 0.05, art: 3500 },
      },
      ai: { reserve: 500, minOrder: 45 },
    },
    // 出海口：每握有一座能全年通航的港口，收入加成；max 上限
    outlet: { per: 0.05, max: 0.3 },
    // 哥薩克襲擾：只打軍隊的補給線。cost 糧、minCav 騎兵數、base 基本成功率、war 勇武、food／troops 對方軍糧與兵力損失、mine 失敗時自己的騎兵損失、again 幾回合內再襲擾同一城效果減半
    raid: { cost: 300, minCav: 1500, base: 0.35, war: 0.006, max: 0.85, food: 0.22, troops: 0.05, mine: 0.12, again: 2, againCut: 0.5, aiMin: 0.7 },
    // 各劇本的軍隊素質：before 開局、after 指定事件發生以後
    might: {
      1700: { russia: 0.82, sweden: 1.34, swedenAfter: 1.08, frost: 0.28 }, 1581: { ermak: 1.75, russia: 1.3 }, 1685: { russia: 1.15, qing: 1.05, dzungar: 1.15 }, 1768: { russia: 1.2, ottoman: 0.9 }, 1787: { russia: 1.2, ottoman: 0.95, austria: 0.95 }, 1794: { poland: 1.05 },
      1853: { russia: 0.98, britain: 1.3, france: 1.3, ottoman: 0.9, imam: 1.15 }, 1904: { russia: 1, japan: 1.18 },
    },
    // 戰意：start 開局、month 每回合自然下降、lose 丟一座城、gain 多一座城；歸零就談和退出
    will: {
      1700: { sweden: { label: '瑞典戰意', start: 100, month: 0.35, lose: 2, gain: 1.5, quit: '二十年的戰爭耗盡了瑞典。斯德哥爾摩的國會接受和約，放下武器。', title: '瑞典人願不願意繼續打下去：每季下降，丟城降得更快；歸零就議和退出' } },
      1685: {
        russia: { label: '莫斯科決心', start: 100, month: 0.5, lose: 13, gain: 6, quit: '莫斯科認為遠東不值得再打下去，下令撤回所有守軍。', title: '莫斯科願不願意為遙遠的黑龍江打仗：每月下降，丟城降得更快；歸零就撤出' },
        qing: { label: '北京決心', start: 100, month: 0.6, lose: 12, gain: 7, quit: '康熙決定罷兵：喀爾喀與噶爾丹的事更要緊。', title: '北京願不願意繼續勞師遠征：每月下降，丟城降得更快；歸零就罷兵' },
      },
      1853: {
        russia: { label: '俄國戰意', start: 100, month: 0.7, lose: 5, gain: 2, quit: '國庫見底，奧地利也準備參戰。俄國在巴黎接受了和約，黑海不再有俄國軍艦。', title: '聖彼得堡願不願意打下去：每月下降，丟城降得更快；歸零就議和退出' },
        france: { label: '巴黎戰意', start: 100, month: 1, lose: 7, gain: 4, quit: '巴黎召回了遠征軍，英國獨木難支。', title: '法國人願不願意為遙遠的半島流血：每月下降，丟城降得更快；歸零就撤軍' },
      },
      1904: {
        russia: { label: '俄國戰意', start: 100, month: 0.5, lose: 2.5, gain: 3, quit: '敗訊與革命逼得沙皇派維特去談判。俄國退出了南滿與朝鮮。', title: '聖彼得堡願不願意打下去：每月下降，丟城降得更快；歸零就議和退出' },
        japan: { label: '日本國力', start: 100, month: 2, lose: 9, gain: 2, quit: '兵源與外債都到了極限，日本只能接受不利的和約。', title: '日本能打多久：兵源與外債每月都在減少，丟城降得更快；歸零就只能議和' },
      },
      1768: { ottoman: { label: '蘇丹戰意', start: 100, month: 0.5, lose: 4, gain: 3, quit: '國庫空了，近衛軍也不肯再上前線。大宰相在庫楚克開納吉簽下和約。', title: '伊斯坦堡願不願意打下去：每月下降，丟城降得更快；歸零就簽和約' } },
      1787: { ottoman: { label: '蘇丹戰意', start: 100, month: 0.65, lose: 4, gain: 3, quit: '蘇丹在雅西簽下和約，承認了俄國的新疆界。', title: '伊斯坦堡願不願意打下去：每月下降，丟城降得更快；歸零就簽和約' } },
    },
    economy: {
      commerceGold: 0.35, harvestMonth: 8, harvestPerFarm: 30, upkeepPer: 230, foodPer: 40, troopCapPop: 0.08, troopCapMin: 18000, draftPerCha: 80, occupied: 0.65, desertUnpaid: 0.05, desertStarve: 0.1,
    },
    trade: { minCommerce: 180, buyPrice: 12, sellPrice: 8, harvestMult: 0.8, springMult: 1.25, polBonus: 0.004, maxPerCommerce: 20 },
    gift: { relPer100: 3, foodPerGold: 10, relMax: 60, chaBonus: 0.005, inviteBase: 0.25, inviteRel: 0.6, inviteEdge: 0.015, inviteLean: 0.12, inviteMax: 0.6, driftChance: 0.01 },
    difficulty: {
      easy: { label: '容易', playerIncome: 1.25, aiIncome: 0.85, playerPower: 1.15, aiPower: 1, aiAggro: 1.15 },
      normal: { label: '中等', playerIncome: 1, aiIncome: 1, playerPower: 1, aiPower: 1, aiAggro: 1 },
      hard: { label: '困難', playerIncome: 1, aiIncome: 1.2, playerPower: 1, aiPower: 1.1, aiAggro: 0.92 },
    },
  };
})(globalThis.TK = globalThis.TK || {});
