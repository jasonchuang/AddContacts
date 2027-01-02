# 二戰 燃燒大陸：規格

1938～1945 年。玩家指揮一個國家，和盟國一起對抗另一個陣營；一回合一個月。共用規則（陣營、中立、投降、外交、鐵路、登陸）同 `europe/ww1/SPEC.md`，這裡只寫不同處。

## 原則
- 語氣中性，不美化侵略。德國旗用灰底鐵十字（當時軍隊的識別標誌），不出現納粹標誌（使用者同意，2026-12-25）。沒有針對平民的指令；屠殺、圍城與轟炸平民只以事件文字交代。
- 人物頭像只用照片或卡通插畫。對白為原創，數字與年月依公開史料；與史實不同的分支會註明「假想情節」。

## 劇本
- **1938 從布拉格到巴黎**：9 月慕尼黑會議前夕開局，可選德、法、英、波蘭、捷克，一路接到 1945 年。
  - **和平期**：各國開局「尚未參戰」（國家選項 `calm`），照常徵兵、發展內政，但不能進攻也不能支援；由事件參戰。自由模式沒有事件，到劇本的 `peace` 月份自動開戰。
  - **靜坐戰**：劇本的 `halt` 期間（1939/9～1940/4），德國與英法的電腦不互相進攻；玩家不受限制，一旦有城被佔，電腦就會反擊。
  - **亡國評等**：波蘭與捷克被滅時，依參戰後撐過的月數評等（`war.hold`）。
- **1940 敦克爾克大撤退**：5 月開局。義大利、蘇聯、巴爾幹各國、芬蘭為中立，依史實陸續參戰。英國遠征軍在里爾（顯示為敦克爾克）。
- **1942 史達林格勒**：7 月開局，東線進入夏季攻勢，北非在阿拉曼對峙；維琪法國中立。
- **1944 諾曼第到柏林**：6 月開局，可選美國、自由法國、南斯拉夫。
- **中途島（太平洋）**：在 `pacific.js`，有自己的地圖與規則，共 25 處據點。台灣（日本開局領有，沖繩—台灣—馬尼拉相連）是 2026-12-26 補上的；相關事件：「往哪裡去」多了先取台灣的選項、1944 年 10 月台灣沖航空戰（日本抉擇：相信大捷／先查證）、1945 年 5 月台北空襲。
- **雷伊泰灣（太平洋後期，#72）**：1944 年 10 月～1945 年 9 月的短劇本，沿用太平洋的地圖與規則，可選日、美、澳。美國已握有塞班；拉包爾、特魯克、威克島仍由日軍駐守。
  - **跳島**：劇本的 `front` 訂出電腦盟軍的目標與日期（馬尼拉 1944/10、硫磺島 1945/2、沖繩 1945/5、峇里巴板 1945/5），其他島照史實繞過；丟掉的城隨時可以奪回。玩家不受限制。
  - **結局**：1945 年 8 月的終戰事件，要盟軍至少再拿下硫磺島或沖繩才會發生；兩座都失守，日本就撐不下去。日本的評等門檻另訂（`war.ranks.leyte`）。
  - **任務**（劇本的 `goals`）：美國是硫磺島與沖繩，澳洲是馬尼拉與峇里巴板；結局時每座都在我方陣營手上是甲等，少一座降一等，日本投降也一樣。開場對話與狀態列會顯示；點狀態列的「任務」列出每座目標，選了就跳到那座城（手機也有）。
  - **難度星數**：選國家時預設照兵力算；勢力寫 `hard: 1～5` 可以指定（雷伊泰灣的日本、1944 的德國是 5）。
- 城市代號沿用共用地圖，只改顯示名稱（`theme.js` 的 `cityNames`）：里爾＝敦克爾克、察里津＝史達林格勒、聖彼得堡＝列寧格勒、君士坦丁堡＝伊斯坦堡。寫資料用代號，寫對白用顯示名稱。

## 重要抉擇
- **慕尼黑（捷克）**：接受割地（要塞盡失）／拒絕並立刻開戰（假想；撐到 1939 年 3 月英法參戰）。接受後，1939 年 3 月玩家的捷克可再選抵抗或簽字亡國。
- **波蘭的保證（英國）**：保證（9 月宣戰）／不承諾（1940 年 5 月才參戰，先擴軍）。
- **德蘇條約（德國）**：簽（蘇聯中立，波蘭東部歸蘇聯）／不簽（東部不必讓，但蘇聯 10 月參戰）。
- **波蘭的防線（波蘭）**：守邊境／退守華沙。
- **靜坐戰（法國）**：進攻薩爾／守馬奇諾防線。
- **曼斯坦的計畫（德國）**：自動把主力集結到科隆與法蘭克福並囤糧（事件效果 `deploy`）／自己調兵。電腦的德國一律照計畫，電腦的法國照計畫北上。
- **敦克爾克**：德軍拿下布魯塞爾、英軍還在里爾時觸發，三國各有一版。
- **基輔還是莫斯科（德國，只給玩家）**：1941 年 8～9 月。先包圍基輔（基輔蘇軍損失四成五，莫斯科工事 +120）／直取莫斯科（華沙得裝甲部隊 35000，莫斯科蘇軍損失一成五）。
- **十月的莫斯科（蘇聯，只給玩家）**：1941 年 10～12 月，德軍已佔有白俄羅斯或烏克蘭西部。留守（莫斯科 +25000、工事 +150）／退到伏爾加河（史達林格勒 +45000，莫斯科守軍減四成）。
- **等他們先動手（蘇聯，只給玩家）**：1943 年 6 月，哈爾科夫在德軍手上。先守後攻（莫斯科 +25000、工事 +150）／先發制人（哈爾科夫德軍損失兩成五，莫斯科蘇軍損失兩成）。
- **凡爾登的會議（美國，只給玩家）**：「阿登的大霧」之後，盟軍已收復巴黎或法國東部、比利時的任一城。巴頓轉向（凡爾登得裝甲部隊 20000，科隆德軍損失兩成五）／退守默茲河（科隆德軍損失一成，得金 2500，士氣小降）。
  - 英國：全員撤回（人回來、重裝備丟光）／往南突圍到康城／死守。
  - 法國：掩護撤退／要求英軍留下夾擊。
  - 德國：停止前進整補裝甲（英軍撤走）／直取海岸（英軍來不及撤，兩邊都有損失）。
  - 後續：撤回過軍隊，英國得到重建部隊；沒有撤回則治安下降。
- **法國淪陷**：巴黎失守後，電腦的法國停戰（北部割讓、南部鎖定為維琪）；玩家的法國可遷往北非（核心城市改為阿爾及爾）或死守本土。
- **西線追擊**（#71）：1944 劇本的 `guard` 讓灘頭留守軍、`plan` 讓美軍往巴黎打；巴黎光復後，`race_east` 讓電腦的德國放棄里爾、英軍進駐（玩家的德國只有損失）。`cede` 給盟友時，多出來的部隊退到鄰近的己方城。實測 1944 劇本：玩家不是美國時，六到十成的局在 9 月前光復巴黎；玩家是蘇聯時，約四成的局在年底前抵達布魯塞爾。
- **巴巴羅薩**：德國可暫緩；暫緩則蘇聯在 1942 年夏天主動參戰（假想）。電腦的德國攻蘇時，用 `deploy` 把將領與東線主力分到柯尼斯堡、華沙、克拉科夫（`EAST41`，#70）；玩家的德國自己調兵。實測 48 局：明斯克大多在 1941 年底前失守，斯摩棱斯克約三分之一，莫斯科沒有被德軍攻下過。
- **史達林格勒**：蘇聯決定逐屋死守或保留預備隊，11 月決定天王星（夾擊兩翼）或火星（打中央）；德國決定突圍或死守，死守則包路斯於 1943 年 2 月投降。
- **1942 以後**：火炬行動、庫爾斯克、最長的一日、裝甲預備隊位置、巴格拉基昂、市場花園、阿登。

## 指揮室（#66 第一階段，2026-12-27）
重大戰役的抉擇前，先進指揮室：地圖局勢與箭頭、雙方兵力（即時統計）、情報（標明「可靠」或「未證實」）、參謀意見（點頭像，地圖畫出他主張的路線）。按「下決定」、Enter 或 Esc 直接到選項，也可以再回去看。
- 資料在 `briefings.js`，以事件 id 對應；畫面在共用的 `core/js/warroom.js`，沒有簡報的事件照原本流程。只影響畫面，不影響數值。
- 目前三十二份：敦克爾克（英、法、德）、莫斯科（德 2、蘇 1）、史達林格勒（德 2、蘇 2）、中途島（日 2、美 1）、瓜達康納爾（美、日）、庫斯克（德、蘇）、諾曼第（美、德）、阿登（德、美）、不列顛空戰（德、英）、巴格拉基昂（蘇、德）、市場花園（英）、雷伊泰灣（美、日）、硫磺島（美、日）、沖繩（美、日）。
- 第三階段（2026-12-29）新增四個**只給玩家**的抉擇，電腦操作該國時不會出現，不影響既有平衡：`typhoon` 基輔還是莫斯科（德）、`moscow_def` 十月的莫斯科（蘇）、`kursk_su` 等他們先動手（蘇）、`bulge_us` 凡爾登的會議（美）。
- 第四階段（2026-12-29）再加兩個**只給玩家**的抉擇：`desert_tanks` 送往埃及的戰車（英，1940）、`fortress` 不准後退的城（德，1944）。`bagration` 用條件 `later: ['fortress']` 等玩家決定完，下個月才發動。市場花園要等布魯塞爾在盟軍手上才出現（最晚 1945 年 1 月）。
- 太平洋後期（2026-12-30）：六個抉擇 `pac_halsey`、`pac_kurita`、`pac_iwo_us`、`pac_iwo_jp`、`pac_shuri`、`pac_shuri_jp` 都**只給玩家**，中途島劇本玩到後期也會出現；玩家不是當事國時，改演史實事件 `pac_leyte`、`pac_iwo`、`pac_okinawa`。沖繩的居民傷亡寫進抉擇的後果與檢討，沒有針對平民的指令。
- 戰線沒推到那裡就不演：事件條件 `hold: [陣營, 城…]`（這個陣營至少握有其中一座城）；簡報的 `when` 同樣格式，不符合時照原本的抉擇視窗，也不檢討。`foes` 是還沒開戰、但兵力要算成敵方的國家（巴巴羅薩）。
- 只寫當時的人知道的事；情報後來證明是對是錯，留給「戰後檢討」。陣亡或被俘的參謀不會出席。

## 戰後檢討（#66 第二階段，2026-12-28）
玩家在指揮室做過決定的戰役，打完後自動演一次檢討；之後可以從「情報 → 戰後檢討」或結局視窗重看。Esc 略過。
- 左邊照時間看**史實經過**（地圖用史實當時的歸屬，不是玩家的戰局）。右邊三頁：**你的決定**（和史實對照、兵力前後變化、史實結果）、**當時不知道的事**（簡報裡每條「未證實」的情報公布答案，再加事後才曉得的事）、**如果當時……**（沒走的路，點了會在地圖上畫出來，標明是推測）。
- 時機：敦克爾克是決定後一個月；史達林格勒是包路斯投降時，最晚 1943 年 4 月；中途島是南雲的決定後一個月，最晚 1942 年 10 月；莫斯科是十一月的「莫斯科城下」後一個月，最晚 1942 年 2 月；瓜達康納爾是 1943 年 3 月；庫斯克與諾曼第是進攻或登陸後兩個月；阿登是發動後兩個月，最晚 1945 年 4 月。雷伊泰灣是決定後一個月；硫磺島最晚 1945 年 4 月；沖繩是決定後兩個月，最晚 1945 年 7 月。電腦做的決定不檢討；更新前的舊存檔沒有紀錄，也不會出現。
- 資料在 `reviews.js`（TK.REVIEWS），判斷在共用的 `core/js/aftermath.js`，畫面在 `core/js/warroom.js` 的 `openReview`。只影響畫面，不影響數值。
- 內容守則：查不到出處的不寫，有爭議的寫明「據說」「多數史家認為」。

## 特別規則
- **裝甲突破**：坦克比例達 `war.breakthrough`，攻下城的部隊當月可再行動；`war.exploit` 開啟時電腦也會連續推進。
- **補給縱隊**：攻下城時從出發城帶上最多 `war.carry` 個月的軍糧與軍餉。
- **制空權**：空軍佔比高的陣營戰力上升，最多 ±`war.airEdge`。
- **大西洋與租借法案**：潛艇戰讓英國收入 ×`war.uboat`，到 1943 年 5 月為止；1941 年 3 月起英、蘇收入 ×`war.lendLease`。
- **戰略轟炸**：`war.bombingFrom` 起德國收入逐年下降，最低 `war.bombingMin`。
- **羅馬尼亞油田**：布加勒斯特落入同盟國手中，德國戰力 ×`war.noOil`。
- **缺油**：美國參戰後，合成油廠遭轟炸，`war.fuelFrom` 起德國戰力每月再降 `war.fuelPerMonth`，最低 `war.fuelMin`。
- **運兵**（1938、1944 劇本）：後方城市的兵超過 `war.convoy` 時，電腦會留一位將領帶兵，沿鐵路送到前線。
- **東線冬季**：非本地部隊冬天戰力 ×`war.coldPower`，並有凍傷。
- **援軍**：1941 年 12 月起美軍每月抵達西線（`war.usMonthly`，`war.usSurge` 起加倍率），每名士兵隨軍帶 `war.usSupply` 軍糧；莫斯科保衛戰後烏拉爾工廠每月補充蘇聯（`war.uralMonthly`）。
- **威脅判斷**：`war.seaThreat` 開啟時，電腦只把海軍載得過來的敵軍算成隔海威脅。
- **評等**：依劇本與陣營各有門檻（`war.ranks`），處境較難的一方較低；勝利一律甲等。

## 手感數值
由 `europe/build.js` 依 `tuning.js` 自動更新，請勿手改。

<!-- tuning:start -->
| 數值 | 目前 |
|---|---|
| `battle.lossRate` | 0.075 |
| `battle.wallPerDefense` | 2800 |
| `battle.wallWearMin` | 3 |
| `battle.wallWearMax` | 12 |
| `battle.maxRounds` | 20 |
| `battle.routDefender` | 0.22 |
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
| `units.tankPower` | 1.7 |
| `units.artPower` | 1.15 |
| `units.airPower` | 1.4 |
| `units.airWinter` | 0.5 |
| `units.airStrike` | 2 |
| `units.navyPort` | 1.6 |
| `units.navyInland` | 0.3 |
| `units.navalGun` | 2 |
| `units.infSturdy` | 0.1 |
| `units.airSturdy` | 0.4 |
| `units.tankIntoArt` | 1.25 |
| `units.artWall` | 18 |
| `war.seaNavy` | 0.15 |
| `war.railRange` | 3 |
| `war.aggro` | 0.96 |
| `war.trenchFrom` | [1939,9] |
| `war.trenchMax` | 2 |
| `war.trenchDef` | 0.12 |
| `war.trenchArt` | 1 |
| `war.trenchTank` | 2.5 |
| `war.trenchFloor` | 0.35 |
| `war.breakthrough` | 0.2 |
| `war.exploit` | true |
| `war.seaThreat` | true |
| `war.carry` | 6 |
| `war.convoy` | 30000 |
| `war.coldPower` | 0.75 |
| `war.coldLoss` | 0.04 |
| `war.capitulate` | 3 |
| `war.escape` | 0.7 |
| `war.captiveMonths` | 5 |
| `war.airEdge` | 0.15 |
| `war.uboat` | 0.88 |
| `war.lendLease` | 1.2 |
| `war.bombingFrom` | [1943,1] |
| `war.bombingPerYear` | 0.2 |
| `war.bombingMin` | 0.5 |
| `war.noOil` | 0.88 |
| `war.fuelFrom` | [1944,8] |
| `war.fuelPerMonth` | 0.015 |
| `war.fuelMin` | 0.8 |
| `war.usMonthly` | 9000 |
| `war.usSurge` | [1944,6] |
| `war.usSurgeMult` | 1.8 |
| `war.usSupply` | 0.35 |
| `war.uralMonthly` | 11000 |
| `war.uralGold` | 260 |
| `war.uralFood` | 1500 |
| `war.scoreSide` | 2 |
| `war.scoreMine` | 3 |
| `war.rankA` | 70 |
| `war.rankB` | 50 |
| `war.rankC` | 35 |
| `war.hold.1938.poland` | [10,6,4] |
| `war.hold.1938.czech` | [14,9,5] |
| `war.ranks.1938.A` | [135,105,75] |
| `war.ranks.1938.B` | [65,45,20] |
| `war.ranks.1940.A` | [110,85,60] |
| `war.ranks.1940.B` | [80,55,30] |
| `war.ranks.1942.A` | [150,120,90] |
| `war.ranks.1942.B` | [45,15,-20] |
| `war.ranks.1944.A` | [110,90,65] |
| `war.ranks.1944.B` | [30,0,-40] |
| `war.ranks.leyte.A` | [62,57,50] |
| `war.ranks.leyte.B` | [45,39,30] |
| `isle.navy` | 1.25 |
| `isle.air` | 1.3 |
| `isle.art` | 0.9 |
| `isle.tank` | 0.5 |
| `pacific.oil` | 0.12 |
| `pacific.subFrom` | [1943,1] |
| `pacific.subPerYear` | 0.15 |
| `pacific.subMax` | 0.35 |
| `pacific.incomeMin` | 0.45 |
| `pacific.usFrom` | [1943,1] |
| `pacific.usPerYear` | 0.25 |
| `pacific.usMax` | 1.6 |
| `pacific.usMonthly` | 7000 |
| `economy.commerceGold` | 0.35 |
| `economy.harvestMonth` | 8 |
| `economy.harvestPerFarm` | 30 |
| `economy.upkeepPer` | 250 |
| `economy.foodPer` | 40 |
| `economy.troopCapPop` | 0.08 |
| `economy.troopCapMin` | 20000 |
| `economy.draftPerCha` | 100 |
| `economy.occupied` | 0.4 |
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
