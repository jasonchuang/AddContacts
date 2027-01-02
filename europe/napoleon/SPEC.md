# 拿破崙 鷹旗歲月：規格

1805～1815 年的歐洲。玩家指揮一個國家，和盟國一起對抗另一個陣營；一回合一個月。史事取自公開史料，語氣中性，不美化戰爭。共用引擎在 `europe/core/`，本資料夾只放這一款的資料與規則。

## 劇本
- **1805 奧斯特里茨的太陽**（1805/9～1808/12）：第三次反法同盟。普魯士、丹麥、葡萄牙、那不勒斯、鄂圖曼開局中立。
- **1812 遠征俄國**（1812/6～1814/6）：普魯士是法國的盟邦（1813 年 3 月換邊），奧地利、瑞典中立。
- **1815 百日與滑鐵盧**（1815/3～1816/6）：法國與繆拉的那不勒斯對抗全歐洲。

陣營固定為 A 反法同盟、B 法國陣營。主要國家：法國、奧地利、俄國、普魯士；對方的主要國家全部投降或議和就獲勝。英國不算主要國家，因為法國很難登陸。

簡化：城市人口與產值沿用三款共用的地圖；1805 年的萊比錫（薩克森）算在普魯士名下，1812 年里斯本由英葡聯軍駐守、算在英國名下，1815 年布魯塞爾是威靈頓聯軍的駐地、算在英國名下。

## 兵種
- 步兵（方陣）剋騎兵，騎兵剋砲兵，砲兵剋步兵；近衛軍戰力最高、不受剋制，只有設軍械局的城能徵。沒有戰壕、坦克、飛機。
- 騎兵佔陸軍 15% 以上會在開戰時衝鋒；守方步兵佔陸軍 `units.shockBlock` 以上就結成方陣擋下，攻方反而損失較大。
- 騎兵比例達 `war.breakthrough` 時攻下城池，部隊當月可再行動一次。

## 行軍、補給與寒冬
- 陸路每月可走 `war.railRange` 站（只限己方與盟友的城）。
- 俄國內地：非本地部隊 11～3 月戰力乘上 `war.coldPower`，每月折損 `war.coldLoss`；其他月份因補給線太長折損 `war.supplyLoss`。俄國、瑞典不受影響。

## 英國海權、大陸封鎖、補助金
- 渡海登陸要帶足艦隊：一般 `war.seaNavy`，英國只要 `war.seaNavyBrit`；法國陣營要 `war.seaNavyFoe`，特拉法加海戰後升為 `war.seaNavyTrafalgar`。
- 英國還在作戰時，法國陣營收入乘上 `war.navalBlockade`。
- 柏林敕令（1806/11）後實施大陸封鎖：英國收入依法國陣營控制的歐陸港口比例下降（`war.continental`，最低 `war.continentalMin`），法國陣營自己的收入也乘上 `war.continentalCost`。
- 英國每月給參戰盟國 `war.subsidy` 金（非主要國家減半）。

## 評等
50 分起算，依陣營城數、本國城數增減；每個已經退出戰爭的敵國加 `war.scoreOut` 分。國家中途參戰或換邊時，它帶來的城不算分（`war.scoreJoin` 為 0）。

## 主要歷史事件與抉擇
- 1805：烏爾姆、特拉法加（法國可選擇不出海）、奧斯特里茨、普雷斯堡和約；1806：耶拿、柏林敕令；1807：艾勞、提爾西特；1808：五月二日（西班牙換邊）、拜倫。
- 1812：渡河、後撤或決戰（俄國）、博羅金諾、莫斯科大火（法國）、別列津納河；1813：普魯士的選擇、德勒斯登會談（法國接受調停，奧地利就維持中立）、維多利亞、萊比錫；1814：法蘭西戰役、楓丹白露。
- 1815：飛鷹歸來、維也納宣言、百日的軍隊、托倫蒂諾、利尼與四臂村、滑鐵盧（格魯希的去向）、第二次退位。

## 美術狀態
- `sprites/` 是**暫用圖**：由 `art/make_placeholder_sprites.py` 把系列既有插圖改色而成（步兵與近衛是 1910 年代的步槍兵、騎兵是古代騎兵、砲兵是 1910 年代的野戰砲），艦隊用風帆戰艦圖示。正式圖的任務在 `games/art/unit_pack/（west19 組）`。
- `scenes/wall*.png` 是裁掉城樓的系列城牆；事件背景清單在 `games/art/western_scenes/scenes_napoleon.txt`。
- 頭像清單在 `games/art/western_portraits/people_napoleon.txt`；通用圖已換成西洋臉（2026-12-26），專屬圖陸續補上。

## 手感數值
由 `europe/build.js` 依 `tuning.js` 自動更新，請勿手改。

<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.085 |
| `battle.wallPerDefense` | 3200 |
| `battle.wallWearMin` | 4 |
| `battle.wallWearMax` | 14 |
| `battle.maxRounds` | 16 |
| `battle.routDefender` | 0.25 |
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
| `units.cavPower` | 1.25 |
| `units.artPower` | 1.3 |
| `units.guardPower` | 1.7 |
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
| `units.artWall` | 18 |
| `war.seaNavy` | 0.2 |
| `war.seaNavyBrit` | 0.12 |
| `war.seaNavyFoe` | 0.28 |
| `war.seaNavyTrafalgar` | 0.4 |
| `war.railRange` | 2 |
| `war.aggro` | 1 |
| `war.trenchFrom` | [1914,11] |
| `war.trenchMax` | 0 |
| `war.trenchDef` | 0 |
| `war.trenchArt` | 1 |
| `war.trenchTank` | 1 |
| `war.trenchFloor` | 1 |
| `war.breakthrough` | 0.25 |
| `war.coldPower` | 0.75 |
| `war.coldLoss` | 0.08 |
| `war.supplyLoss` | 0.02 |
| `war.capitulate` | 3 |
| `war.escape` | 0.75 |
| `war.captiveMonths` | 4 |
| `war.navalBlockade` | 0.94 |
| `war.continental` | 0.5 |
| `war.continentalMin` | 0.7 |
| `war.continentalCost` | 0.95 |
| `war.subsidy` | 500 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.scoreOut` | 8 |
| `war.scoreJoin` | 0 |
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
