# 歷史策略遊戲系列預覽

在發行分支開啟 [預覽大廳](../docs/games/preview/index.html)，選「開始預覽」再開「新遊戲」。每款選第一個劇本、第一個勢力，保留歷史模式。若從同一網站試玩，預覽版沿用原遊戲的存檔鍵。

## 重建

各款原始碼分屬不同分支。這裡集中管理發行分支上七個遊戲預覽版共用的美術設定。同步各分支的預覽產物後，從 repo 根目錄依序執行下列指令。需要 Python 的 Pillow 和 Node 的 Playwright。

```sh
python3 -B games/crop.py
node games/preview.cjs
node sangoku/build.js
node games/preview.test.cjs
```

- 裁圖沿用 `sangoku/tools/import_portraits.py`。第一批五人從 `art/raw` 和其中的 `crops.json` 取圖。另 79 位依 `art/photo-frames.json` 的取景座標，從《烽火》原有的 480 × 600 半身圖裁出小頭像。兩款相同角色共用裁切座標。
- `preview.cjs` 讀取現有的預覽 HTML，更新圖片清單及內容雜湊，並以正式大廳為樣板輸出 `docs/games/preview/index.html`。如個別分支已修改清單的打包格式，先核對樣板。正式頁面和個別遊戲來源分支均不會被改寫。
- `node sangoku/build.js` 讓《三國》預覽版的「更多遊戲」返回預覽大廳。若單獨建置《三國》且沒有預覽大廳，仍會連向正式站。
- `preview.test.cjs` 靜音檢查桌機和手機寬度下的十三張封面、第一幕、肖像載入、君主辨識與港口佈陣。截圖輸出到 `sangoku/test/e2e-shots/`。使用本機 Chrome 可設定 `PW_CHANNEL=chrome`。
- **頭像只用真人照片或卡通插畫，不用程式畫人像**（使用者決定，#52）。有同名圖就用專屬圖，沒有的用卡通通用插畫（君主、文官、武將）。`portraits.cjs` 只處理台灣：1874 年以後的外國軍人、文官，以及歐洲人，改用近代服裝的通用插畫（取自民國版）。

| 遊戲 | 專屬圖 | 通用插畫 | 人物合計 |
| --- | ---: | ---: | ---: |
| 三國 | 66 | 166 | 232 |
| 楚漢 | 0 | 87 | 87 |
| 戰國 | 0 | 65 | 65 |
| 明末 | 3 | 167 | 170 |
| 台灣 | 0 | 109 | 109 |
| 民國 | 72 | 93 | 165 |
| 抗戰 | 107 | 31 | 138 |
| 日本戰國 | 28 | 136 | 164 |

- 明末的豐臣秀吉、石田三成、小早川隆景沿用日本戰國的插畫。
- 抗戰與民國的真人照片用 `python3 -B games/tone.py <portraits 資料夾…>` 統一成同一種老照片色調（處理過的會略過，插畫不動），`crop.py` 裁完會自動呼叫。原圖保留在各分支的 `art/raw/`。
- 缺圖的主要人物已經寫好提示詞，交給 agy 生圖：[`art/portrait_pack/`](art/portrait_pack/README.md)、[`art/western_portraits/`](art/western_portraits/README.md)（西洋人物）、[`art/sengoku_portraits/`](art/sengoku_portraits/README.md)。
- 可先看[八款人物對照圖](../docs/games/preview/portraits.jpg)。新增同名插畫後，重新建置該款遊戲、同步預覽版，再跑 `node games/preview.cjs`。測試會逐一解碼人物圖，並擋下程式畫的頭像。

## 西洋與蒙古六款（一戰、二戰、拿破崙、美國統一、蒙古、俄羅斯）

六款都已出正式版（二戰 2026-12-31；一戰、拿破崙、美國統一、蒙古、俄羅斯 2027-01-01），改完照下面「發布正式版」升級。封面暫用地圖截圖，由 `node games/covers.cjs` 產生在 `docs/games/covers/`，等場景圖到位再換。以後有只出預覽版的新遊戲：在 `docs/games/index.html` 那一筆加 `early: true`、路徑指向 `preview/`，在 `release.cjs` 放進 `EARLY`，並改 `preview.test.cjs` 的 `early` 判斷。

## 發布正式版

預覽版測過之後，直接升級成正式版（預覽版含系列共用功能，不要改用各分支的 `build.js --release`，會少掉勢力圖與武將搜尋）：

```sh
node games/release.cjs            # 十三款全部；也可以只寫幾款：node games/release.cjs chuhan zhanguo
node games/release.cjs --check    # 檢查正式版有沒有落後
OFFICIAL=1 node games/preview.test.cjs    # 測正式版；可加 GAMES=chuhan,zhanguo、WIDTH=390 分組同時跑
```

## 共用的續玩功能（#67）

自動存檔與「讀檔後補問抉擇」只寫在三國 `sangoku/js/ui.js` 的「續玩」段落，`strategy.cjs` 的 `resumeSource` 打包時套到其他各款（可重複執行）。改了那一段後，重跑 `node games/preview.cjs` 與 `node europe/build.js <遊戲>`；規則見 `sangoku/SPEC.md`。

抉擇視窗防誤按（#68）也一樣：秒數與判斷寫在三國的 `menuWin`，由 `strategy.cjs` 的 `choiceGuard` 套到七款。

## 試玩重點

七款分支遊戲的桌機版，從大地圖左上角打開「勢力」，選一個勢力查看城數與位置，選「全部勢力」復原。點「隱藏道路」可同時收起陸路與海路，各遊戲分開記住設定。選取城市後，與該城相連的道路會加亮。

在「情報」選「我方武將」，輸入姓名、所在城市或特技，搭配「未行動」篩選。點欄名排序，再點一次反向。輸入框按 Enter 可開啟第一筆符合的武將詳情。

`strategy.cjs` 與 `strategy.css` 在執行 `preview.cjs` 或 `port.cjs` 時套用。地圖沿用各款地形、座標、旗號與鏡頭，山林、古城和表格共用三國的繪圖與介面程式。調整三國相關函式時，也要重跑 `node games/preview.cjs`、`node games/preview.test.cjs`，確認六款能重建與操作。預覽測試會在暫時的瀏覽器工作階段驗證存檔與讀檔。

- 《楚漢》選最後一個劇本「垓下之戰」，比較劉邦、項羽和共敖的髮型與五官。
- 《民國》和《烽火》共用 27 位照片人物，《烽火》另有 62 位。張宗昌保留原插畫。選「情報」再選「我方武將」，比較名單小頭像與點進去的半身圖。
- 《台灣》第一劇本選鄭氏，從金門選「出征」到泉州，保留預設兵力。注意船隊與岸上士兵的位置，以及下令時水面是否被擋住。
- 《台灣》《明末》《民國》《烽火》遇港口或船隊時會顯示水面，沿用 `sangoku/scenes/baima.jpg` 的河面（`preview.cjs` 會複製到各遊戲預覽版的 `scenes/coast.jpg`，不跨資料夾讀取）。《民國》和《烽火》的城防用磚造廠房表示。顯示邏輯在 `battle.cjs` 與 `art/battle.css`，兵力和勝負計算沿用遊戲規則。

## 場景來源

六張封面共用各自的開場背景。武昌（民國）與釜山（明末）兩張和時代、地點不合，各分支的 `art/scene_prompts.json` 已有專屬提示詞（`wuchang`、`busan`），生成後用各分支的 `tools/import_scenes.py` 匯入，再把 `preview.cjs` 的 `openings` 改成新圖。以下皆沿用本專案已採用的場景圖，為情境示意，無法還原個別地點的實際風貌。若選定新的專屬圖，可在 `preview.cjs` 更新對應關係，避免重建時又用到原圖。

| 遊戲 | 第一幕 | 預覽場景 | 來源於 sangoku/scenes |
| --- | --- | --- | --- |
| 楚漢 | 沙丘之變 | shaqiu.jpg | jile.jpg，夜幕與燭光 |
| 戰國 | 上黨之爭 | shangdang.jpg | alliance.jpg，朝堂輿圖 |
| 民國 | 武昌起義 | wuchang.jpg | yuanshao_dies.jpg，風雨中的城樓 |
| 烽火 | 九一八事變 | mukden.svg | field_plain.jpg 配合 art/railway.svg 的夜色與鐵道 |
| 明末 | 釜山陷落 | busan.jpg | capital_move.jpg，燃燒的城郭 |
| 台灣 | 鹿耳門 | luermen.jpg | sun_ce.jpg，帆船與水道 |

## 人物來源

《烽火》分支的 [中方照片來源](https://github.com/jasonchuang/AddContacts/blob/a836acaf2307059dce750754f73860ca8f2f2da0/kangzhan/art/CREDITS_photos.md) 與 [日方照片來源](https://github.com/jasonchuang/AddContacts/blob/a836acaf2307059dce750754f73860ca8f2f2da0/kangzhan/art/CREDITS_japanese.md) 均列為公有領域。本次從同一來源取回未經過度裁切的原檔，保留影像原色。

| 角色 | 原檔及授權紀錄 | 套用範圍 |
| --- | --- | --- |
| 龍雲 | [Warlord Long Yun.jpg](https://commons.wikimedia.org/wiki/File:Warlord_Long_Yun.jpg) | 民國、烽火 |
| 黃旭初 | [Huang Xuchu.jpg](https://commons.wikimedia.org/wiki/File:Huang_Xuchu.jpg) | 民國、烽火 |
| 張宗昌 | [兩款遊戲原有的同一張插畫](https://github.com/jasonchuang/AddContacts/blob/a836acaf2307059dce750754f73860ca8f2f2da0/kangzhan/art/raw/張宗昌.png) | 民國、烽火 |
| 山本五十六 | [Yamamoto-Isoroku.jpg](https://commons.wikimedia.org/wiki/File:Yamamoto-Isoroku.jpg) | 烽火 |
| 河邊正三 | [Kawabe Masakazu.jpg](https://commons.wikimedia.org/wiki/File:Kawabe_Masakazu.jpg) | 烽火 |

## 移植進各遊戲分支

`node games/port.cjs <分支工作目錄> <遊戲>` 把預覽版的開場圖、手機焦點、頭像規則（`portraits/looks.js`）、戰場（海岸船隊、近代廠房）與重裁的照片肖像寫進該分支的原始碼。可重複執行（每段都有標記）。移植後該分支自己的 `build.js` 就會產生同樣的畫面，不必再靠 `preview.cjs` 事後修補。

## 走動戰場（#76、#77）

- 規則與畫面只有一份，在 `sangoku/js/field.js`、`fieldview.js`（加上演出 `fieldart.js`、`fieldcrowd.js`、`fieldclose.js`），數值在 `sangoku/js/tuning.js` 的 `field`。`field.cjs` 在打包預覽版時把它們接進其他十三款，並改好 `ui.js`（系統 → 戰鬥指揮：走動戰場／逐段下令／自動）。各分支的原始碼不用改。
- 各款的外觀（`castle` 城牆、`fort` 土壘要塞、`modern` 戰壕碉堡）、用語（城門＝碉堡、火攻＝集中砲火…）與兵種角色寫在 `field.cjs` 的 `GAMES`。
- 兵種角色：步、騎（坦克）、弓弩（鐵砲、鳥銃）、騎射（能跑又能射）、砲（射 3 格，攻城最強）、飛機（不受地形阻擋，不能佔領指揮所）、軍艦（攻打港口時在海上砲擊；內陸戰當步兵用）。
- 小兵群與交戰特寫：`GAMES` 的 `gun`（步兵用槍，射擊時是槍口火光與彈道）、`tanks`（tank 欄位是戰車）、`shots`（個別兵種的射擊方式：`arrow`、`bullet`、`shell`、`stone`、`bomb`）、`lead`（帶隊者用的兵種圖）、`mounted`（帶隊者騎馬，不立旗）、`says`（喊話）。沒有騎馬主將圖的款式改立軍旗：有國旗的畫國旗，其他畫勢力色與姓氏。
- 兵種圖用各款自己的士兵圖；沒有姿勢圖的兵種用遊戲的兵種圖示。楚漢、戰國借用三國的士兵圖（打包時複製到 `preview/sprites`）。攻城特寫的對象：各款的城牆圖，抗戰與兩次大戰是碉堡（`field.cjs` 的 `bunker`），蒙古的營地是氈帳。
- 出征不限人數（#79）：規則在各款原始碼，電腦一次最多派 `battle.aiArmy` 名（三國與歐美六款 5 名；其他七款 3 名，派太多會讓電腦同月能發動的進攻變少，秦、日本統一明顯變慢）；戰場上最多 `field.squadsMax` 隊，其餘隨軍接替。
- 太平洋的島嶼（`city.sea`）仍用逐段下令。
- 測試：`node games/field.test.cjs [遊戲…]`（桌機＋手機，約 2 分鐘；`OFFICIAL=1` 測正式版，`SCENARIO=0` 換劇本）；平衡：`GAME=ww2 node sangoku/tools/fieldtest.js 300`。
- 七款分支遊戲的字型沒有新功能的字時，跑 `python3 games/build_font.py <遊戲>`（依預覽版網頁裡的字重抽）。

## 3D 單挑（楚漢、戰國，#46）

- `node games/duel3d.cjs <分支工作目錄> <遊戲>` 把 `games/duel3d.js`（開關、載入、失敗改回平面單挑）與 `art/duel3d.css` 接進該分支的原始碼，可重複執行；之後照常 `build.js`、同步預覽版、`preview.cjs`、`release.cjs`。
- 3D 場共用 `docs/duel3d/`；正式版連正式的 3D 場，預覽版連預覽的。武將造型與絕技名在 `duel3d/roster.js`。
- 要給其他四款使用時，先在 `duel3d/roster.js` 補該款的名單。

## 地圖領土快取（#41）

`strategy.cjs` 的 `cacheTerritory` 把模糊的領土色塊存成一張圖，城池歸屬、鏡頭或畫面大小改變時才重畫。抗戰原本每次重畫要算十幾次整張模糊，按鈕會按不動。
