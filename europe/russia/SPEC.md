# 俄羅斯帝國「雙頭鷹」規格

與一戰、二戰、拿破崙、美國統一、蒙古共用 `europe/core/` 引擎（規則見 `europe/SPEC.md`）；這裡只寫俄羅斯專屬的部分。
進度見 Issue #74：第 1 階段大北方戰爭（完成）、第 2 階段葉卡捷琳娜南下黑海與東進西伯利亞、第 3 階段克里米亞戰爭與日俄戰爭。1812 年在《拿破崙》、第一次世界大戰在《一戰》，不重做。

## 劇本
| 代號 | 名稱 | 期間 | 每回合 | 地圖 |
|---|---|---|---|---|
| 1700 | 大北方戰爭 | 1700/9–1721/9 | 一季 | baltic |

## 改革（俄羅斯專用）
指令「改革」：新式陸軍（戰力）、烏拉爾鐵廠（收入、砲兵）、行政改革（收入）、波羅的海艦隊（收入、艦隊，要先有出海口）。每級花 `cost`，全國民心 −`order`；效果逐級累加。

## 出海口
握有不封凍的港口，每座收入 +`outlet.per`，最多 +`outlet.max`，並可徵艦隊。阿爾漢格爾斯克半年封凍，不算出海口。

## 哥薩克襲擾
指令「襲擾」：騎兵 `minCav` 以上，對相鄰敵城的守軍補給線下手。成功率 = `base` +（勇武 − 40）× `war`；成功時敵軍糧 −`food`、兵力 −`troops`，我方帶回一半糧食；失敗損失 `mine` 的騎兵。`again` 回合內再襲擾同一處效果減半。只對軍隊的補給線，沒有針對平民的指令。

## 嚴冬
俄國內地的城標「嚴冬」：俄羅斯與哥薩克以外的軍隊冬天戰力 ×`coldPower`，每回合損兵 `coldLoss`（其他季節 `supplyLoss`）。

## 軍隊素質與戰意
- `might`：開局時俄軍較弱、瑞典軍較強；波爾塔瓦會戰之後瑞典降到 `swedenAfter`。
- 瑞典有戰意，每季下降、丟城降得更快、部分事件也會影響；歸零就議和退出。

## 事件的分歧
納爾瓦、教堂的鐘、瑞典先打誰、聖彼得堡建不建、阿爾特蘭施泰特和約、馬澤帕的抉擇、波爾塔瓦、普魯特河，選不同的一方扮演時由玩家決定。

## 史實原則
依公開史料。改革、建城與戰爭的代價（徵調農民的死亡、利夫蘭與芬蘭的破壞、巴圖林的屠殺）如實寫進事件，語氣中性；不做成玩家指令。對馬澤帕這類評價分歧的人物，兩種看法都寫。

## 美術
- 士兵圖與人物通用圖暫用拿破崙時代的一套；鄂圖曼與哥薩克部分人物先用名字牌。不用程式畫人像。

## 手感數值（打包時由 tuning.js 自動更新）
<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.085 |
| `battle.wallPerDefense` | 2400 |
| `battle.wallWearMin` | 4 |
| `battle.wallWearMax` | 14 |
| `battle.maxRounds` | 16 |
| `battle.routDefender` | 0.25 |
| `battle.routAttacker` | 0.35 |
| `battle.retreatLoss` | 0.08 |
| `battle.phaseRounds` | 4 |
| `orders.assault.dealt` | 1.35 |
| `orders.assault.taken` | 1.25 |
| `orders.hold.dealt` | 0.75 |
| `orders.hold.taken` | 0.65 |
| `orders.schemeSuccess` | 1.9 |
| `orders.schemeFail` | 1.2 |
| `orders.schemeMin` | 0.15 |
| `orders.schemeMax` | 0.85 |
| `orders.passiveScheme` | 1.4 |
| `units.counter` | 1.25 |
| `units.countered` | 0.82 |
| `units.apt.S` | 1.18 |
| `units.apt.A` | 1.07 |
| `units.apt.B` | 1 |
| `units.apt.C` | 0.9 |
| `units.cavPower` | 1.25 |
| `units.artPower` | 1.3 |
| `units.guardPower` | 1.6 |
| `units.shockBlock` | 0.72 |
| `units.shockFail` | 1.2 |
| `units.airPower` | 1 |
| `units.airWinter` | 1 |
| `units.airStrike` | 0 |
| `units.navyPort` | 1.6 |
| `units.navyInland` | 0.3 |
| `units.navalGun` | 2 |
| `units.infSturdy` | 0.1 |
| `units.airSturdy` | 0 |
| `units.tankIntoArt` | 1.2 |
| `units.artWall` | 22 |
| `war.seaNavy` | 0.2 |
| `war.seaNavySweden` | 0.12 |
| `war.railRange` | 2 |
| `war.aggro` | 1.1 |
| `war.carry` | 3 |
| `war.seaThreat` | true |
| `war.aiMin` | 6000 |
| `war.trenchFrom` | [1100,1] |
| `war.trenchMax` | 0 |
| `war.trenchDef` | 0 |
| `war.trenchArt` | 1 |
| `war.trenchTank` | 1 |
| `war.trenchFloor` | 1 |
| `war.breakthrough` | 0.3 |
| `war.coldPower` | 0.82 |
| `war.coldLoss` | 0.06 |
| `war.supplyLoss` | 0.015 |
| `war.capitulate` | 2 |
| `war.escape` | 0.75 |
| `war.captiveMonths` | 3 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.scoreOut` | 8 |
| `war.scoreJoin` | 0 |
| `war.rankA` | 70 |
| `war.rankB` | 50 |
| `war.rankC` | 30 |
| `war.ranks.1700.A` | [110,80,50] |
| `war.ranks.1700.B` | [70,45,20] |
| `reform.1700.army.cost` | [900,1400,2000] |
| `reform.1700.army.order` | 3 |
| `reform.1700.army.power` | 0.09 |
| `reform.1700.factory.cost` | [1000,1600] |
| `reform.1700.factory.order` | 2 |
| `reform.1700.factory.income` | 0.06 |
| `reform.1700.factory.art` | 3000 |
| `reform.1700.office.cost` | [800,1300] |
| `reform.1700.office.order` | 2 |
| `reform.1700.office.income` | 0.05 |
| `reform.1700.fleet.cost` | [1200,1800] |
| `reform.1700.fleet.order` | 1 |
| `reform.1700.fleet.income` | 0.04 |
| `reform.1700.fleet.navy` | 5000 |
| `reform.ai.reserve` | 500 |
| `reform.ai.minOrder` | 45 |
| `outlet.per` | 0.05 |
| `outlet.max` | 0.3 |
| `raid.cost` | 300 |
| `raid.minCav` | 1500 |
| `raid.base` | 0.35 |
| `raid.war` | 0.006 |
| `raid.max` | 0.85 |
| `raid.food` | 0.22 |
| `raid.troops` | 0.05 |
| `raid.mine` | 0.12 |
| `raid.again` | 2 |
| `raid.againCut` | 0.5 |
| `raid.aiMin` | 0.7 |
| `might.1700.russia` | 0.82 |
| `might.1700.sweden` | 1.34 |
| `might.1700.swedenAfter` | 1.08 |
| `might.1700.frost` | 0.28 |
| `will.1700.sweden.label` | 瑞典戰意 |
| `will.1700.sweden.start` | 100 |
| `will.1700.sweden.month` | 0.35 |
| `will.1700.sweden.lose` | 2 |
| `will.1700.sweden.gain` | 1.5 |
| `will.1700.sweden.quit` | 二十年的戰爭耗盡了瑞典。斯德哥爾摩的國會接受和約，放下武器。 |
| `will.1700.sweden.title` | 瑞典人願不願意繼續打下去：每季下降，丟城降得更快；歸零就議和退出 |
| `economy.commerceGold` | 0.35 |
| `economy.harvestMonth` | 8 |
| `economy.harvestPerFarm` | 30 |
| `economy.upkeepPer` | 230 |
| `economy.foodPer` | 40 |
| `economy.troopCapPop` | 0.08 |
| `economy.troopCapMin` | 18000 |
| `economy.draftPerCha` | 80 |
| `economy.occupied` | 0.65 |
| `economy.desertUnpaid` | 0.05 |
| `economy.desertStarve` | 0.1 |
| `trade.minCommerce` | 180 |
| `trade.buyPrice` | 12 |
| `trade.sellPrice` | 8 |
| `trade.harvestMult` | 0.8 |
| `trade.springMult` | 1.25 |
| `trade.polBonus` | 0.004 |
| `trade.maxPerCommerce` | 20 |
| `gift.relPer100` | 3 |
| `gift.foodPerGold` | 10 |
| `gift.relMax` | 60 |
| `gift.chaBonus` | 0.005 |
| `gift.inviteBase` | 0.25 |
| `gift.inviteRel` | 0.6 |
| `gift.inviteEdge` | 0.015 |
| `gift.inviteLean` | 0.12 |
| `gift.inviteMax` | 0.6 |
| `gift.driftChance` | 0.01 |
| `difficulty.easy.label` | 容易 |
| `difficulty.easy.playerIncome` | 1.25 |
| `difficulty.easy.aiIncome` | 0.85 |
| `difficulty.easy.playerPower` | 1.15 |
| `difficulty.easy.aiPower` | 1 |
| `difficulty.easy.aiAggro` | 1.15 |
| `difficulty.normal.label` | 中等 |
| `difficulty.normal.playerIncome` | 1 |
| `difficulty.normal.aiIncome` | 1 |
| `difficulty.normal.playerPower` | 1 |
| `difficulty.normal.aiPower` | 1 |
| `difficulty.normal.aiAggro` | 1 |
| `difficulty.hard.label` | 困難 |
| `difficulty.hard.playerIncome` | 1 |
| `difficulty.hard.aiIncome` | 1.2 |
| `difficulty.hard.playerPower` | 1 |
| `difficulty.hard.aiPower` | 1.1 |
| `difficulty.hard.aiAggro` | 0.92 |
<!-- tuning:end -->
