# 俄羅斯帝國「雙頭鷹」規格

與一戰、二戰、拿破崙、美國統一、蒙古共用 `europe/core/` 引擎（規則見 `europe/SPEC.md`）；這裡只寫俄羅斯專屬的部分。
進度見 Issue #74：第 1 階段大北方戰爭（完成）、第 2 階段東進西伯利亞與葉卡捷琳娜時代（完成）、第 3 階段克里米亞戰爭與日俄戰爭（完成）。1812 年在《拿破崙》、第一次世界大戰在《一戰》，不重做。

## 劇本
| 代號 | 名稱 | 期間 | 每回合 | 地圖 |
|---|---|---|---|---|
| 1581 | 葉爾馬克東征 | 1581/9–1598/12 | 一季 | sibir |
| 1685 | 雅克薩 | 1685/1–1689/9 | 一個月 | amur |
| 1700 | 大北方戰爭 | 1700/9–1721/9 | 一季 | baltic |
| 1768 | 南下黑海 | 1768/10–1774/7 | 一個月 | blacksea |
| 1787 | 伊茲梅爾 | 1787/8–1792/1 | 一個月 | blacksea |
| 1794 | 波蘭的最後一戰 | 1794/3–1795/11 | 一個月 | baltic（部分城用當時的名字） |
| 1853 | 克里米亞戰爭 | 1853/10–1856/3 | 一個月 | crimea |
| 1904 | 日俄戰爭 | 1904/2–1905/9 | 一個月 | manchuria |

## 改革／經營
每個劇本、每個勢力有自己的項目（`tuning.js` 的 `reform`，`who` 是能用的勢力；名稱與說明在 `tsar.js` 的 INFO）。西伯利亞與黑龍江的劇本顯示為「經營」。`power` 戰力、`income` 收入、`defense` 全國城池工事、`art`／`navy` 得到部隊、`outlet` 要先有出海口。
以 1700 為例：新式陸軍（戰力）、烏拉爾鐵廠（收入、砲兵）、行政改革（收入）、波羅的海艦隊（收入、艦隊，要先有出海口）。每級花 `cost`，全國民心 −`order`；效果逐級累加。

## 出海口
握有不封凍的港口，每座收入 +`outlet.per`，最多 +`outlet.max`，並可徵艦隊。阿爾漢格爾斯克半年封凍，不算出海口。

## 哥薩克襲擾
指令「襲擾」：騎兵 `minCav` 以上，對相鄰敵城的守軍補給線下手。成功率 = `base` +（勇武 − 40）× `war`；成功時敵軍糧 −`food`、兵力 −`troops`，我方帶回一半糧食；失敗損失 `mine` 的騎兵。`again` 回合內再襲擾同一處效果減半。只對軍隊的補給線，沒有針對平民的指令。

## 嚴冬
俄國內地的城標「嚴冬」：俄羅斯與哥薩克以外的軍隊冬天戰力 ×`coldPower`，每回合損兵 `coldLoss`（其他季節 `supplyLoss`）。

## 軍隊素質與戰意
- `might`：開局時俄軍較弱、瑞典軍較強；波爾塔瓦會戰之後瑞典降到 `swedenAfter`。
- 其他劇本的 `might` 是各勢力的基本戰力倍率（例：1581 的哥薩克有火槍，人少但強）。
- 有戰意（決心）的勢力：1700 瑞典、1685 雙方、1768 與 1787 鄂圖曼、1853 俄國與法國、1904 雙方（日本的叫「國力」，降得特別快）。
- 渡海登陸：1853 的英法、1904 的日本需要的艦隊比例較低（`war.seaNavyAllied`、`seaNavyJapan`）。
- 壕溝：1854 年 9 月以後，前線的城每月加深一級（`trenchMax`、`trenchDef`），砲兵可以抵消。
- 撤退（`fallback`）：塞瓦斯托波爾、遼陽、奉天的抉擇，守軍依比例退到指定的城，不會憑空消失。每季下降、丟城降得更快、部分事件也會影響；歸零就議和退出。

## 事件的分歧
納爾瓦、教堂的鐘、瑞典先打誰、聖彼得堡建不建、阿爾特蘭施泰特和約、馬澤帕的抉擇、波爾塔瓦、普魯特河；丘瓦什岬、瓦蓋河；雅克薩開城、尼布楚；切什梅、卡古爾、瓜分波蘭、普加喬夫；奧恰科夫、伊茲梅爾；波瓦涅茨宣言、馬切約維采；多瑙河兩公國、沉船封港、輕騎兵、馬拉科夫、巴黎和約；黃海、遼陽、二〇三高地、旅順開城、奉天、朴次茅斯。扮演不同的一方時由玩家決定。

## 史實原則
依公開史料。改革、建城與戰爭的代價（徵調農民的死亡、利夫蘭與芬蘭的破壞、巴圖林、奧恰科夫、伊茲梅爾、布拉加的屠殺、西伯利亞各族的人口損失）如實寫進事件，語氣中性；不做成玩家指令。對馬澤帕這類評價分歧的人物，兩種看法都寫。

## 美術
- 士兵圖與人物通用圖暫用拿破崙時代的一套（1904 年的俄國人用西洋近代、日本人用近代的通用圖）；鄂圖曼、西伯利亞各族、蒙古、清朝與部分哥薩克人物先用名字牌。不用程式畫人像。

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
| `war.seaNavyAllied` | 0.06 |
| `war.seaNavyJapan` | 0.08 |
| `war.railRange` | 2 |
| `war.aggro` | 1.1 |
| `war.carry` | 3 |
| `war.seaThreat` | true |
| `war.aiMin` | 6000 |
| `war.trenchFrom` | [1854,9] |
| `war.trenchMax` | 3 |
| `war.trenchDef` | 0.12 |
| `war.trenchArt` | 1.2 |
| `war.trenchTank` | 0 |
| `war.trenchFloor` | 0.35 |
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
| `war.ranks.1581.A` | [70,50,30] |
| `war.ranks.1581.B` | [50,30,10] |
| `war.ranks.1685.A` | [55,40,25] |
| `war.ranks.1685.B` | [70,50,30] |
| `war.ranks.1700.A` | [110,80,50] |
| `war.ranks.1700.B` | [70,45,20] |
| `war.ranks.1768.A` | [80,60,40] |
| `war.ranks.1768.B` | [60,40,20] |
| `war.ranks.1787.A` | [80,60,40] |
| `war.ranks.1787.B` | [60,40,20] |
| `war.ranks.1794.A` | [70,50,30] |
| `war.ranks.1794.B` | [40,25,10] |
| `war.ranks.1853.A` | [70,50,30] |
| `war.ranks.1853.B` | [80,60,35] |
| `war.ranks.1904.A` | [70,45,15] |
| `war.ranks.1904.B` | [140,100,50] |
| `reform.1581.fur.who` | [ermak,russia] |
| `reform.1581.fur.cost` | [500,900] |
| `reform.1581.fur.order` | 1 |
| `reform.1581.fur.income` | 0.1 |
| `reform.1581.ostrog.who` | [ermak,russia] |
| `reform.1581.ostrog.cost` | [500,800,1100] |
| `reform.1581.ostrog.order` | 1 |
| `reform.1581.ostrog.defense` | 60 |
| `reform.1581.ostrog.power` | 0.03 |
| `reform.1581.gun.who` | [ermak,russia] |
| `reform.1581.gun.cost` | [700,1100] |
| `reform.1581.gun.order` | 1 |
| `reform.1581.gun.power` | 0.06 |
| `reform.1581.gun.art` | 1500 |
| `reform.1581.mosque.who` | [sibir] |
| `reform.1581.mosque.cost` | [500,900] |
| `reform.1581.mosque.order` | -4 |
| `reform.1581.mosque.income` | 0.05 |
| `reform.1581.forge.who` | [sibir] |
| `reform.1581.forge.cost` | [700,1100,1500] |
| `reform.1581.forge.order` | 2 |
| `reform.1581.forge.power` | 0.08 |
| `reform.1685.granary.who` | [russia] |
| `reform.1685.granary.cost` | [600,1000] |
| `reform.1685.granary.order` | 2 |
| `reform.1685.granary.income` | 0.08 |
| `reform.1685.ostrog.who` | [russia] |
| `reform.1685.ostrog.cost` | [600,900,1200] |
| `reform.1685.ostrog.order` | 1 |
| `reform.1685.ostrog.defense` | 70 |
| `reform.1685.ostrog.power` | 0.03 |
| `reform.1685.relay.who` | [qing] |
| `reform.1685.relay.cost` | [1200,1800] |
| `reform.1685.relay.order` | 2 |
| `reform.1685.relay.income` | 0.05 |
| `reform.1685.relay.power` | 0.03 |
| `reform.1685.cannon.who` | [qing] |
| `reform.1685.cannon.cost` | [1400,2000] |
| `reform.1685.cannon.order` | 1 |
| `reform.1685.cannon.power` | 0.05 |
| `reform.1685.cannon.art` | 3000 |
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
| `reform.1700.fleet.outlet` | true |
| `reform.1768.square.who` | [russia] |
| `reform.1768.square.cost` | [1200,1700,2300] |
| `reform.1768.square.order` | 2 |
| `reform.1768.square.power` | 0.06 |
| `reform.1768.settle.who` | [russia] |
| `reform.1768.settle.cost` | [1000,1500] |
| `reform.1768.settle.order` | 1 |
| `reform.1768.settle.income` | 0.07 |
| `reform.1768.blackfleet.who` | [russia] |
| `reform.1768.blackfleet.cost` | [1300,1900] |
| `reform.1768.blackfleet.order` | 1 |
| `reform.1768.blackfleet.income` | 0.04 |
| `reform.1768.blackfleet.navy` | 5000 |
| `reform.1768.blackfleet.outlet` | true |
| `reform.1768.tott.who` | [ottoman] |
| `reform.1768.tott.cost` | [1300,1900] |
| `reform.1768.tott.order` | 2 |
| `reform.1768.tott.power` | 0.05 |
| `reform.1768.tott.art` | 4000 |
| `reform.1768.finance.who` | [ottoman] |
| `reform.1768.finance.cost` | [1000,1600] |
| `reform.1768.finance.order` | 3 |
| `reform.1768.finance.income` | 0.08 |
| `reform.1787.square.who` | [russia] |
| `reform.1787.square.cost` | [1200,1700,2300] |
| `reform.1787.square.order` | 2 |
| `reform.1787.square.power` | 0.06 |
| `reform.1787.settle.who` | [russia] |
| `reform.1787.settle.cost` | [1000,1500] |
| `reform.1787.settle.order` | 1 |
| `reform.1787.settle.income` | 0.07 |
| `reform.1787.blackfleet.who` | [russia] |
| `reform.1787.blackfleet.cost` | [1300,1900] |
| `reform.1787.blackfleet.order` | 1 |
| `reform.1787.blackfleet.income` | 0.04 |
| `reform.1787.blackfleet.navy` | 6000 |
| `reform.1787.blackfleet.outlet` | true |
| `reform.1787.nizam.who` | [ottoman] |
| `reform.1787.nizam.cost` | [1300,1900,2500] |
| `reform.1787.nizam.order` | 3 |
| `reform.1787.nizam.power` | 0.07 |
| `reform.1787.finance.who` | [ottoman] |
| `reform.1787.finance.cost` | [1000,1600] |
| `reform.1787.finance.order` | 3 |
| `reform.1787.finance.income` | 0.08 |
| `reform.1853.rifle.who` | [russia,ottoman] |
| `reform.1853.rifle.cost` | [1200,1700,2200] |
| `reform.1853.rifle.order` | 1 |
| `reform.1853.rifle.power` | 0.07 |
| `reform.1853.wagon.who` | [russia] |
| `reform.1853.wagon.cost` | [900,1400] |
| `reform.1853.wagon.order` | 2 |
| `reform.1853.wagon.income` | 0.06 |
| `reform.1853.sappers.who` | [russia] |
| `reform.1853.sappers.cost` | [800,1200,1600] |
| `reform.1853.sappers.order` | 1 |
| `reform.1853.sappers.defense` | 60 |
| `reform.1853.sappers.art` | 2000 |
| `reform.1853.railway.who` | [britain,france] |
| `reform.1853.railway.cost` | [900,1400] |
| `reform.1853.railway.order` | 1 |
| `reform.1853.railway.income` | 0.06 |
| `reform.1853.railway.power` | 0.04 |
| `reform.1853.hospital.who` | [britain,france] |
| `reform.1853.hospital.cost` | [700,1100] |
| `reform.1853.hospital.order` | -5 |
| `reform.1853.hospital.power` | 0.03 |
| `reform.1853.tanzimat.who` | [ottoman] |
| `reform.1853.tanzimat.cost` | [900,1400] |
| `reform.1853.tanzimat.order` | -3 |
| `reform.1853.tanzimat.income` | 0.05 |
| `reform.1904.transsib.who` | [russia] |
| `reform.1904.transsib.cost` | [1300,1900,2500] |
| `reform.1904.transsib.order` | 1 |
| `reform.1904.transsib.power` | 0.05 |
| `reform.1904.transsib.income` | 0.05 |
| `reform.1904.works.who` | [russia] |
| `reform.1904.works.cost` | [900,1300] |
| `reform.1904.works.order` | 1 |
| `reform.1904.works.defense` | 70 |
| `reform.1904.quickfire.who` | [russia] |
| `reform.1904.quickfire.cost` | [1200,1800] |
| `reform.1904.quickfire.order` | 1 |
| `reform.1904.quickfire.power` | 0.05 |
| `reform.1904.quickfire.art` | 3000 |
| `reform.1904.loan.who` | [japan] |
| `reform.1904.loan.cost` | [600,900,1200] |
| `reform.1904.loan.order` | 2 |
| `reform.1904.loan.income` | 0.12 |
| `reform.1904.howitzer.who` | [japan] |
| `reform.1904.howitzer.cost` | [1300,1900] |
| `reform.1904.howitzer.order` | 1 |
| `reform.1904.howitzer.power` | 0.05 |
| `reform.1904.howitzer.art` | 3500 |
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
| `might.1581.ermak` | 1.75 |
| `might.1581.russia` | 1.3 |
| `might.1685.russia` | 1.15 |
| `might.1685.qing` | 1.05 |
| `might.1685.dzungar` | 1.15 |
| `might.1700.russia` | 0.82 |
| `might.1700.sweden` | 1.34 |
| `might.1700.swedenAfter` | 1.08 |
| `might.1700.frost` | 0.28 |
| `might.1768.russia` | 1.2 |
| `might.1768.ottoman` | 0.9 |
| `might.1787.russia` | 1.2 |
| `might.1787.ottoman` | 0.95 |
| `might.1787.austria` | 0.95 |
| `might.1794.poland` | 1.05 |
| `might.1853.russia` | 0.98 |
| `might.1853.britain` | 1.3 |
| `might.1853.france` | 1.3 |
| `might.1853.ottoman` | 0.9 |
| `might.1853.imam` | 1.15 |
| `might.1904.russia` | 1 |
| `might.1904.japan` | 1.18 |
| `will.1685.russia.label` | 莫斯科決心 |
| `will.1685.russia.start` | 100 |
| `will.1685.russia.month` | 0.5 |
| `will.1685.russia.lose` | 13 |
| `will.1685.russia.gain` | 6 |
| `will.1685.russia.quit` | 莫斯科認為遠東不值得再打下去，下令撤回所有守軍。 |
| `will.1685.russia.title` | 莫斯科願不願意為遙遠的黑龍江打仗：每月下降，丟城降得更快；歸零就撤出 |
| `will.1685.qing.label` | 北京決心 |
| `will.1685.qing.start` | 100 |
| `will.1685.qing.month` | 0.6 |
| `will.1685.qing.lose` | 12 |
| `will.1685.qing.gain` | 7 |
| `will.1685.qing.quit` | 康熙決定罷兵：喀爾喀與噶爾丹的事更要緊。 |
| `will.1685.qing.title` | 北京願不願意繼續勞師遠征：每月下降，丟城降得更快；歸零就罷兵 |
| `will.1700.sweden.label` | 瑞典戰意 |
| `will.1700.sweden.start` | 100 |
| `will.1700.sweden.month` | 0.35 |
| `will.1700.sweden.lose` | 2 |
| `will.1700.sweden.gain` | 1.5 |
| `will.1700.sweden.quit` | 二十年的戰爭耗盡了瑞典。斯德哥爾摩的國會接受和約，放下武器。 |
| `will.1700.sweden.title` | 瑞典人願不願意繼續打下去：每季下降，丟城降得更快；歸零就議和退出 |
| `will.1768.ottoman.label` | 蘇丹戰意 |
| `will.1768.ottoman.start` | 100 |
| `will.1768.ottoman.month` | 0.5 |
| `will.1768.ottoman.lose` | 4 |
| `will.1768.ottoman.gain` | 3 |
| `will.1768.ottoman.quit` | 國庫空了，近衛軍也不肯再上前線。大宰相在庫楚克開納吉簽下和約。 |
| `will.1768.ottoman.title` | 伊斯坦堡願不願意打下去：每月下降，丟城降得更快；歸零就簽和約 |
| `will.1787.ottoman.label` | 蘇丹戰意 |
| `will.1787.ottoman.start` | 100 |
| `will.1787.ottoman.month` | 0.65 |
| `will.1787.ottoman.lose` | 4 |
| `will.1787.ottoman.gain` | 3 |
| `will.1787.ottoman.quit` | 蘇丹在雅西簽下和約，承認了俄國的新疆界。 |
| `will.1787.ottoman.title` | 伊斯坦堡願不願意打下去：每月下降，丟城降得更快；歸零就簽和約 |
| `will.1853.russia.label` | 俄國戰意 |
| `will.1853.russia.start` | 100 |
| `will.1853.russia.month` | 0.7 |
| `will.1853.russia.lose` | 5 |
| `will.1853.russia.gain` | 2 |
| `will.1853.russia.quit` | 國庫見底，奧地利也準備參戰。俄國在巴黎接受了和約，黑海不再有俄國軍艦。 |
| `will.1853.russia.title` | 聖彼得堡願不願意打下去：每月下降，丟城降得更快；歸零就議和退出 |
| `will.1853.france.label` | 巴黎戰意 |
| `will.1853.france.start` | 100 |
| `will.1853.france.month` | 1 |
| `will.1853.france.lose` | 7 |
| `will.1853.france.gain` | 4 |
| `will.1853.france.quit` | 巴黎召回了遠征軍，英國獨木難支。 |
| `will.1853.france.title` | 法國人願不願意為遙遠的半島流血：每月下降，丟城降得更快；歸零就撤軍 |
| `will.1904.russia.label` | 俄國戰意 |
| `will.1904.russia.start` | 100 |
| `will.1904.russia.month` | 0.5 |
| `will.1904.russia.lose` | 2.5 |
| `will.1904.russia.gain` | 3 |
| `will.1904.russia.quit` | 敗訊與革命逼得沙皇派維特去談判。俄國退出了南滿與朝鮮。 |
| `will.1904.russia.title` | 聖彼得堡願不願意打下去：每月下降，丟城降得更快；歸零就議和退出 |
| `will.1904.japan.label` | 日本國力 |
| `will.1904.japan.start` | 100 |
| `will.1904.japan.month` | 2 |
| `will.1904.japan.lose` | 9 |
| `will.1904.japan.gain` | 2 |
| `will.1904.japan.quit` | 兵源與外債都到了極限，日本只能接受不利的和約。 |
| `will.1904.japan.title` | 日本能打多久：兵源與外債每月都在減少，丟城降得更快；歸零就只能議和 |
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
