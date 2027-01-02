# 一戰 壕溝歲月：規格

1914～1918 年的歐洲。玩家指揮一個國家，和盟國一起對抗另一個陣營；一回合一個月。語氣中性，不美化戰爭。

## 劇本
- **1914 塞拉耶佛的槍聲**：8 月開戰，義大利、鄂圖曼、保加利亞、羅馬尼亞、希臘還是中立。
- **1916 凡爾登與索姆河**：雙方僵持，消耗戰開始。
- **1918 皇帝會戰**：俄國已退出，德國要在美軍大量抵達前決勝。

## 陣營、中立與投降
- 協約國與同盟國兩個陣營。同陣營不能互打，可以派兵、送金糧支援，部隊可借道盟友領土。
- 中立國不能進攻。用「外交」援助提高友好度，再邀請加入；歷史模式下也會依史實參戰。
- 一國的核心城市全部淪陷滿 `war.capitulate` 個月就投降，將領轉投盟友；玩家的國家投降就結束。
- 對方的主要國家全部投降即獲勝；到劇本期限則停戰，依陣營城數與本國城數的增減評等（50 分起算，甲乙丙丁）。

## 戰壕
- 從 `war.trenchFrom` 起，前線城市每月挖深一級，最多 `war.trenchMax`，每級讓守方更強；城池易手就歸零。
- 破解：砲兵比例越高越能抵消；1916 年 9 月起的坦克效果更大。坦克比例夠高時攻下城池，部隊當月可再行動一次。

## 移動與補給
- 陸路每月可借鐵路走 `war.railRange` 站（只限己方與盟友的城）。
- 渡海登陸要帶足海軍（`war.seaNavy`）。俄國內地冬季嚴寒，非本地部隊戰力下降並有凍傷。

## 海上封鎖、潛艇戰、美國
- 英國還在作戰時，同盟國收入從 `war.blockadeYear` 起逐年下降，最低 `war.blockadeMin`。
- 1917 年 2 月德國抉擇是否打無限制潛艇戰：打，英國收入下降，但美國 4 月參戰，每月送來援軍；不打，美國維持中立。

## 手感數值
由 `europe/build.js` 依 `tuning.js` 自動更新，請勿手改。

<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.07 |
| `battle.wallPerDefense` | 2500 |
| `battle.wallWearMin` | 3 |
| `battle.wallWearMax` | 12 |
| `battle.maxRounds` | 20 |
| `battle.routDefender` | 0.2 |
| `battle.routAttacker` | 0.35 |
| `battle.retreatLoss` | 0.08 |
| `battle.phaseRounds` | 4 |
| `battle.aiArmy` | 5 |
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
| `units.tankPower` | 1.5 |
| `units.artPower` | 1.2 |
| `units.airPower` | 1.3 |
| `units.airWinter` | 0.5 |
| `units.airStrike` | 2 |
| `units.navyPort` | 1.6 |
| `units.navyInland` | 0.3 |
| `units.navalGun` | 2 |
| `units.infSturdy` | 0.1 |
| `units.airSturdy` | 0.4 |
| `units.tankIntoArt` | 1.25 |
| `units.artWall` | 18 |
| `war.seaNavy` | 0.2 |
| `war.railRange` | 3 |
| `war.aggro` | 1 |
| `war.trenchFrom` | [1914,11] |
| `war.trenchMax` | 4 |
| `war.trenchDef` | 0.2 |
| `war.trenchArt` | 1 |
| `war.trenchTank` | 2.5 |
| `war.trenchFloor` | 0.35 |
| `war.breakthrough` | 0.2 |
| `war.coldPower` | 0.8 |
| `war.coldLoss` | 0.03 |
| `war.capitulate` | 3 |
| `war.escape` | 0.75 |
| `war.captiveMonths` | 4 |
| `war.blockadeYear` | 1915 |
| `war.blockadePerYear` | 0.1 |
| `war.blockadeMin` | 0.6 |
| `war.uboat` | 0.85 |
| `war.usMonthly` | 8000 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.rankA` | 70 |
| `war.rankB` | 50 |
| `war.rankC` | 35 |
| `economy.commerceGold` | 0.35 |
| `economy.harvestMonth` | 8 |
| `economy.harvestPerFarm` | 30 |
| `economy.upkeepPer` | 250 |
| `economy.foodPer` | 40 |
| `economy.troopCapPop` | 0.08 |
| `economy.troopCapMin` | 20000 |
| `economy.draftPerCha` | 100 |
| `economy.occupied` | 0.5 |
| `economy.desertUnpaid` | 0.05 |
| `economy.desertStarve` | 0.1 |
| `trade.minCommerce` | 200 |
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
| `gift.driftChance` | 0.02 |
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
