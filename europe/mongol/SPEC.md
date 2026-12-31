# 蒙古帝國「天驕鐵騎」規格

與一戰、二戰、拿破崙、美國統一共用 `europe/core/` 引擎（規則見 `europe/SPEC.md`）；這裡只寫蒙古專屬的部分。
進度見 Issue #73：第 1 階段統一草原（完成）、第 2 階段攻金與西征花剌子模、第 3 階段拔都西征、旭烈兀西征、忽必烈滅宋。

## 劇本
| 代號 | 名稱 | 期間 | 每回合 | 地圖 |
|---|---|---|---|---|
| 1189 | 統一草原 | 1189/4–1206/12 | 一季 | steppe |

## 兵種
步剋騎射・騎射剋重騎・重騎剋步。重騎與投石機只有設「工匠營」的地方能徵；投石機 1211 年起。
- **詐敗**：戰場計策。基本成功率依謀略，再加上騎射比例 × `units.feint`。
- **攻城**：城牆的保護隨投石機比例下降，`城防加成 × max(siegeFloor, 1 − 投石機比例 × siege)`；沒有投石機時幾乎啃不動大城。
- 草原營地（`camp`）守備很低，不需要投石機。

## 眾望（統一草原）
- 每個草原勢力有 0–100 的眾望，每季往 `renown.base` 靠近 `drift`；得到營地 +`gain`、失去 −`lose`。
- 眾望比相鄰敵營高 `followMin` 以上，每季有人來投：敵營兵力 × min(`followMax`, 差距 × `follow`)。
- 指令「大宴」：花 `cost` 金，增加「聲望 ÷ `perCha`」再加 0–2。

## 勸降
指令「勸降」對相鄰敵城使用，機會 = 基本 + 兵力優勢 − 敵方援軍 +（60 − 民心）+ 使者聲望 − 守備 − 核心城市 + 眾望差距；君主在城時大減。
我方在附近的兵力（盟友算一半）必須多於守軍。成功：守軍六成編入、部分將領效力；失敗：四回合內再談機會減半。主要勢力的最後一城不會談。

## 部族潰散
首領的大營失守、勢力退出戰爭時，剩下的營地歸給相鄰、攻下大營的一方（或最強的一方），人馬留下 `scatter.keep`。玩家自己的勢力不適用。

## 史實原則
依《元朝秘史》《元史》《聖武親征錄》《史集》。戰後的屠殺、處決如實寫進事件，語氣中性；不做成玩家指令，也沒有針對平民的指令。年份與細節有出入時採《元朝秘史》，並在事件或小傳註明。

## 美術
- 士兵圖暫用三國的騎兵、將領、槍兵；投石機、戰船、氈帳為自繪向量圖。
- 人物沒有專屬頭像時用名字牌，不用程式畫人像。

## 手感數值（打包時由 tuning.js 自動更新）
<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.085 |
| `battle.wallPerDefense` | 1000 |
| `battle.wallWearMin` | 4 |
| `battle.wallWearMax` | 14 |
| `battle.maxRounds` | 16 |
| `battle.routDefender` | 0.25 |
| `battle.routAttacker` | 0.35 |
| `battle.retreatLoss` | 0.06 |
| `battle.phaseRounds` | 4 |
| `orders.assault.dealt` | 1.35 |
| `orders.assault.taken` | 1.25 |
| `orders.hold.dealt` | 0.75 |
| `orders.hold.taken` | 0.65 |
| `orders.schemeSuccess` | 1.9 |
| `orders.schemeFail` | 1.2 |
| `orders.schemeMin` | 0.12 |
| `orders.schemeMax` | 0.9 |
| `orders.passiveScheme` | 1.4 |
| `units.counter` | 1.22 |
| `units.countered` | 0.84 |
| `units.apt.S` | 1.18 |
| `units.apt.A` | 1.07 |
| `units.apt.B` | 1 |
| `units.apt.C` | 0.9 |
| `units.cavPower` | 1.22 |
| `units.artPower` | 0.85 |
| `units.guardPower` | 1.45 |
| `units.shockBlock` | 0.62 |
| `units.shockFail` | 1.2 |
| `units.airPower` | 1 |
| `units.airWinter` | 1 |
| `units.airStrike` | 0 |
| `units.navyPort` | 1.6 |
| `units.navyInland` | 0.3 |
| `units.navalGun` | 1.4 |
| `units.infSturdy` | 0.12 |
| `units.airSturdy` | 0 |
| `units.tankIntoArt` | 1.2 |
| `units.feint` | 0.25 |
| `units.siege` | 3.2 |
| `units.siegeFloor` | 0.25 |
| `units.artWall` | 90 |
| `war.seaNavy` | 0.2 |
| `war.railRange` | 3 |
| `war.aggro` | 1.2 |
| `war.carry` | 3 |
| `war.seaThreat` | true |
| `war.aiMin` | 6000 |
| `war.trenchFrom` | [1100,1] |
| `war.trenchMax` | 0 |
| `war.trenchDef` | 0 |
| `war.trenchArt` | 0 |
| `war.trenchTank` | 0 |
| `war.trenchFloor` | 1 |
| `war.breakthrough` | 0.55 |
| `war.coldPower` | 1 |
| `war.coldLoss` | 0 |
| `war.supplyLoss` | 0 |
| `war.capitulate` | 2 |
| `war.escape` | 0.7 |
| `war.captiveMonths` | 3 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.scoreOut` | 8 |
| `war.scoreJoin` | 0 |
| `war.rankA` | 70 |
| `war.rankB` | 50 |
| `war.rankC` | 30 |
| `war.ranks.1189.A` | [140,90,50] |
| `war.ranks.1189.B` | [75,50,30] |
| `renown.start.1189.mongol` | 45 |
| `renown.start.1189.kereit` | 55 |
| `renown.start.1189.jadaran` | 48 |
| `renown.start.1189.tayichiud` | 30 |
| `renown.start.1189.tatar` | 36 |
| `renown.start.1189.merkit` | 32 |
| `renown.start.1189.naiman` | 45 |
| `renown.base` | 40 |
| `renown.drift` | 0.6 |
| `renown.gain` | 4 |
| `renown.lose` | 5 |
| `renown.cost` | 120 |
| `renown.perCha` | 13 |
| `renown.follow` | 0.0009 |
| `renown.followMin` | 8 |
| `renown.followMax` | 0.03 |
| `renown.aiGold` | 700 |
| `submit.cost` | 100 |
| `submit.base` | 0.02 |
| `submit.ratio` | 0.15 |
| `submit.ratioMax` | 0.5 |
| `submit.relief` | 0.14 |
| `submit.order` | 0.0045 |
| `submit.cha` | 0.004 |
| `submit.core` | 0.12 |
| `submit.ruler` | 0.4 |
| `submit.wall` | 0.00025 |
| `submit.renown` | 0.004 |
| `submit.max` | 0.75 |
| `submit.keep` | 0.6 |
| `submit.join` | 0.45 |
| `submit.again` | 4 |
| `submit.againCut` | 0.5 |
| `submit.minTroops` | 4000 |
| `submit.aiMin` | 0.28 |
| `scatter.keep` | 0.6 |
| `scatter.join` | 0.4 |
| `economy.commerceGold` | 0.35 |
| `economy.harvestMonth` | 7 |
| `economy.harvestPerFarm` | 30 |
| `economy.upkeepPer` | 200 |
| `economy.foodPer` | 40 |
| `economy.troopCapPop` | 0.08 |
| `economy.troopCapMin` | 18000 |
| `economy.draftPerCha` | 60 |
| `economy.occupied` | 0.75 |
| `economy.desertUnpaid` | 0.05 |
| `economy.desertStarve` | 0.1 |
| `trade.minCommerce` | 120 |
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
