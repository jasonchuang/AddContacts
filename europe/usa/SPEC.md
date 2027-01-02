# 美國統一 合眾為一：規格

1775～1890 年的北美洲，從十三州到五十顆星（#62）。史事取自公開史料。原則：領土擴張的另一面是原住民失去家園、許多人被當成財產，介面與事件都要如實寫出來，語氣中性，**不把征服當成勝利條件**。共用引擎在 `europe/core/`，本資料夾只放這一款的資料與規則。

目前只有預覽版（`docs/usa/preview/`），專屬頭像到位後才上正式版。

## 劇本
| 劇本 | 期間 | 一回合 | 地圖 | 可以玩的勢力 |
|---|---|---|---|---|
| 1775 十三州的槍聲 | 1775/4～1783/12 | 一個月 | 東岸與加拿大 | 十三州、英國 |
| 1803 西部大拓荒 | 1803/4～1839/1 | 一季 | 北美洲 | 美國、英屬加拿大、特庫姆塞聯盟、切羅基 |
| 1846 格蘭德河兩岸 | 1846/5～1848/12 | 一個月 | 北美洲 | 美國、墨西哥 |
| 1861 分裂之家 | 1861/4～1865/12 | 一個月 | 東部各州 | 北方聯邦、南方邦聯 |
| 1866 鋼軌與大平原 | 1866/4～1891/1 | 一季 | 北美洲（附阿拉斯加、夏威夷小圖） | 美國、拉科塔、夏延、科曼奇、奇里卡瓦阿帕契、內茲珀斯 |

- 劇本的 `step: 3` 表示一回合三個月；收成與事件月份只要落在這一季就算（`Engine.monthHit`）。事件的 from～until 至少要跨三個月。
- `open: true` 的劇本不以打敗對方為目標，到期依評等結算。
- `names` 讓同一個地點在不同年代用不同的名字（例：波特蘭在 1846 年叫阿斯托利亞）。

## 建州與星旗（1803、1846、1866）
- 美國取得、還不是州的領地是「準州」。每季自然增加建州進度，鄰近已有州、通鐵路時較快，與敵人相鄰時較慢（`frontier.grow…`）。
- 進度 100% 且民心達 `frontier.stateOrder` 就加入聯邦：國旗多一顆星（一處領地可能包含兩三個州），人口與商業上升，出現建州事件。
- 指令「拓荒」：開墾準州、前往已取得主權的空地設領地、鋪鐵路（1866）。
- 開局星數：1775 年 13、1803 年 17、1846 年 28、1861 年 34（之後西維吉尼亞、內華達加入到 36）、1866 年 36。
- 每座城的標籤列出世代住在當地的原住民；設領地與建州的訊息都會寫明他們的處境。
- 狀態列顯示自由州與蓄奴州的數目（1803）。

## 購地
外交選單向西班牙／墨西哥、俄國提議購地：價格依人口與商業，成功率依友好度與特使聲望（`frontier.price…`、`frontier.buy…`）；成交後不經戰鬥移轉。路易斯安那、佛羅里達、阿拉斯加另有歷史事件。

## 原住民各族
- 指令「聯合各族／辦學立憲／各部大會」提高聯合、自治或團結度（每季下降 `meter.decay`），影響戰力（`meter.power`）與收入（`meter.income`）。
- 評等看守住多少家園、守了多久（`frontier.homeLand`、`homeTime`、`homeMeter`）；失去全部家園時土地分數為 0。
- 電腦操作的各族只在家園一帶作戰，不會遠征城鎮。
- 切羅基：1834 年時自治達 `frontier.courtMeter`、民心達 `frontier.courtOrder`，判決就壓得過州政府，可以留在家鄉；否則 1838 年面對淚之路。
- 1866：野牛自 1871 年起逐年減少，各族收入跟著下降（`frontier.bison`）。
- 美國的評等：建州加分，毀約扣分、守約加分（`usStar`、`usBroken`、`usKept`）。

## 戰意與封鎖
- 1775 英國戰意、1846 美國國內支持、1861 北方戰意：每月下降，丟城降得更快，歸零就談和（`will`）。
- 1861：北方海軍封鎖使邦聯收入逐年下降，失去港口降得更快；解放宣言後黑人志願兵每月加入北軍（`blockade`）。
- 渡海所需艦隊比例：英國 `war.seaNavyBrit`、法國 `war.seaNavyFrance`、美國 `war.seaNavyUS`、邦聯 `war.seaNavyFoe`。

## 主要歷史事件與抉擇
- 1775：萊辛頓、誰的自由（黑人從軍）、多徹斯特高地、獨立宣言、渡過德拉瓦河、薩拉托加、法國同盟、福吉谷、蘇利文遠征、西點、約克鎮。
- 1803：路易斯安那購地、劉易斯與克拉克、禁運、提皮卡努、1812 年戰爭、根特和約、佛羅里達、密蘇里妥協、墨西哥獨立、切羅基文字與憲法、遷徙法案、淚之路。
- 1846：帕洛阿爾托、熊旗、奧勒岡條約、聖塔安納歸來、維拉克魯斯登陸、查普爾特佩克、林肯的質問。
- 1861：桑特堡、牛奔河、夏洛、安提坦、解放宣言、蓋茨堡、第五十四團、1864 年大選、向海洋進軍、第十三修正案、阿波馬托克斯。
- 1866：阿拉斯加、拉勒米堡條約、沃希托河、最後一根道釘、黑山黃金、小大角、內茲珀斯、排華法案、道斯法案、傷膝溪。

## 旗幟
美國國旗的星數由規則計算。南方邦聯用兩色灰的中性旗，不使用歷史戰旗；原住民各族沒有單一國旗，用四方色塊的中性圖樣。

## 美術狀態
- `sprites/`、`scenes/wall*.png` 是**暫用圖**，與拿破崙同一組。
- 頭像提示詞：`games/art/western_portraits/people_usa.txt`；事件背景：`games/art/western_scenes/scenes_usa.txt`。通用圖已換成西洋臉（2026-12-26），專屬圖陸續補上。

## 手感數值
由 `europe/build.js` 依 `tuning.js` 自動更新，請勿手改。

<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.085 |
| `battle.wallPerDefense` | 3000 |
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
| `units.counter` | 1.22 |
| `units.countered` | 0.84 |
| `units.apt.S` | 1.18 |
| `units.apt.A` | 1.07 |
| `units.apt.B` | 1 |
| `units.apt.C` | 0.9 |
| `units.cavPower` | 1.25 |
| `units.artPower` | 1.3 |
| `units.guardPower` | 1.5 |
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
| `war.seaNavyBrit` | 0.1 |
| `war.seaNavyFrance` | 0.15 |
| `war.seaNavyUS` | 0.12 |
| `war.seaNavyFoe` | 0.35 |
| `war.railRange` | 3 |
| `war.aggro` | 1 |
| `war.carry` | 3 |
| `war.seaThreat` | true |
| `war.trenchFrom` | [1864,6] |
| `war.trenchMax` | 2 |
| `war.trenchDef` | 0.12 |
| `war.trenchArt` | 0.8 |
| `war.trenchTank` | 0 |
| `war.trenchFloor` | 0.4 |
| `war.breakthrough` | 0.3 |
| `war.coldPower` | 1 |
| `war.coldLoss` | 0 |
| `war.supplyLoss` | 0 |
| `war.capitulate` | 3 |
| `war.escape` | 0.75 |
| `war.captiveMonths` | 4 |
| `war.frenchAid` | 1.25 |
| `war.embargo` | 0.8 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.scoreOut` | 8 |
| `war.scoreJoin` | 0 |
| `war.rankA` | 70 |
| `war.rankB` | 50 |
| `war.rankC` | 30 |
| `war.ranks.1775.A` | [55,40,25] |
| `war.ranks.1775.B` | [75,55,35] |
| `war.ranks.1846.A` | [80,65,45] |
| `war.ranks.1846.B` | [50,35,20] |
| `war.ranks.1861.A` | [80,60,45] |
| `war.ranks.1861.B` | [45,32,20] |
| `will.1775.britain.label` | 英國戰意 |
| `will.1775.britain.start` | 90 |
| `will.1775.britain.month` | 0.42 |
| `will.1775.britain.lose` | 3 |
| `will.1775.britain.gain` | 3 |
| `will.1775.britain.quit` | 倫敦的國會不願再打下去了。英國承認北美十三州獨立，戰爭結束。 |
| `will.1775.britain.title` | 英國國會願不願意繼續這場遠在大洋另一邊的戰爭：每月下降，丟城與敗仗降得更快；歸零就承認獨立 |
| `will.1846.usa.label` | 國內支持 |
| `will.1846.usa.start` | 92 |
| `will.1846.usa.month` | 1.5 |
| `will.1846.usa.lose` | 7 |
| `will.1846.usa.gain` | 1.5 |
| `will.1846.usa.quit` | 國會與輿論不願再為這場戰爭付出代價，美國撤軍議和。 |
| `will.1846.usa.title` | 美國國內對戰爭的支持：每月下降，丟城降得更快；歸零就撤軍議和 |
| `will.1861.usa.label` | 北方戰意 |
| `will.1861.usa.start` | 85 |
| `will.1861.usa.month` | 1.15 |
| `will.1861.usa.lose` | 5 |
| `will.1861.usa.gain` | 2.5 |
| `will.1861.usa.quit` | 北方厭倦了看不到盡頭的傷亡名單。聯邦政府同意停戰，邦聯成為另一個國家。 |
| `will.1861.usa.title` | 北方民意願不願意繼續打下去：每月下降，丟城降得更快、攻下城市會回升；歸零就停戰 |
| `frontier.settle0` | 8 |
| `frontier.settleCost` | 120 |
| `frontier.settlePol` | 9 |
| `frontier.foundCost` | 400 |
| `frontier.foundTroops` | 3000 |
| `frontier.stateOrder` | 55 |
| `frontier.stateCommerce` | 60 |
| `frontier.statePop` | 1.3 |
| `frontier.grow` | 0.9 |
| `frontier.growNear` | 1.3 |
| `frontier.growRail` | 1.8 |
| `frontier.growWar` | 0.5 |
| `frontier.migrate` | 0.006 |
| `frontier.aiFound` | 0.09 |
| `frontier.railCost` | 700 |
| `frontier.railCommerce` | 60 |
| `frontier.rail0` | [波士頓,紐約,費城,華盛頓,里奇蒙,奇利科西,底特律,芝加哥,聖路易,路易斯維爾,納什維爾,查爾斯頓,米利奇維爾,新埃科塔,莫比爾,紐奧良] |
| `frontier.priceBase` | 1500 |
| `frontier.priceCommerce` | 6 |
| `frontier.pricePop` | 30 |
| `frontier.buyBase` | 0.08 |
| `frontier.buyRel` | 0.7 |
| `frontier.buyMax` | 0.75 |
| `frontier.homeLand` | 55 |
| `frontier.homeTime` | 35 |
| `frontier.homeMeter` | 0.1 |
| `frontier.courtMeter` | 80 |
| `frontier.courtOrder` | 80 |
| `frontier.bison` | 0.06 |
| `frontier.bisonMin` | 0.45 |
| `frontier.usBase` | 30 |
| `frontier.usStar` | 5 |
| `frontier.usCity` | 1 |
| `frontier.usBroken` | 5 |
| `frontier.usKept` | 8 |
| `meter.decay` | 0.7 |
| `meter.cost` | 60 |
| `meter.perCha` | 14 |
| `meter.power` | 0.35 |
| `meter.income` | 0.25 |
| `blockade.base` | 0.95 |
| `blockade.port` | 0.35 |
| `blockade.year` | 0.07 |
| `blockade.min` | 0.45 |
| `blockade.emancipation` | 0.9 |
| `blockade.north` | 1.05 |
| `blockade.volunteers` | 1200 |
| `economy.commerceGold` | 0.35 |
| `economy.harvestMonth` | 8 |
| `economy.harvestPerFarm` | 30 |
| `economy.upkeepPer` | 200 |
| `economy.foodPer` | 40 |
| `economy.troopCapPop` | 0.05 |
| `economy.troopCapMin` | 14000 |
| `economy.draftPerCha` | 60 |
| `economy.occupied` | 0.6 |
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
| `gift.driftChance` | 0 |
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
