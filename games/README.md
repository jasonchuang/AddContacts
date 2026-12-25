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
- `preview.test.cjs` 靜音檢查桌機和手機寬度下的八張封面、第一幕、肖像載入、君主辨識與港口佈陣。截圖輸出到 `sangoku/test/e2e-shots/`。使用本機 Chrome 可設定 `PW_CHANNEL=chrome`。
- 七款遊戲共用 `portraits.cjs`。有同名照片或插畫時保留原圖，其餘人物結合各劇本資料、`art/looks.json` 的各款設定與個別特徵，以程式繪製向量肖像。相同人物的頭像與半身像共用底稿，首次顯示時才組合。日本戰國另有兜（多種前立）、烏帽子、白頭巾、剃髮與月代髻，衣色取自各家勢力色。各款按姓名去重，跨遊戲分開計算。

| 內建劇本 | 既有專屬圖 | 向量肖像 | 人物合計 |
| --- | ---: | ---: | ---: |
| 楚漢 | 0 | 87 | 87 |
| 戰國 | 0 | 65 | 65 |
| 明末 | 0 | 170 | 170 |
| 台灣 | 0 | 109 | 109 |
| 民國 | 72 | 93 | 165 |
| 烽火 | 107 | 31 | 138 |
| 日本戰國 | 28 | 136 | 164 |

頭像分兩種調性，同一款內照片、插畫、手繪要看起來像同一套：

- **彩色插畫**（三國、楚漢、戰國、明末、台灣、民國、日本戰國）：以三國插畫為準，小麥色皮膚、褐色細線、平塗衣服、藍天積雲、紙張顆粒。民國的 27 張照片用 `tone.py` 轉成同樣的暖色。
- **老照片**（烽火）：以真人照片為準，照片、插畫、手繪都走同一條褐色階。

新增抗戰或民國的圖後執行 `python3 -B games/tone.py <kangzhan|minguo> <portraits 資料夾>`（處理過的會略過），`crop.py` 裁完也會自動呼叫。原圖保留在各分支的 `art/raw/`。

可先看[八款人物對照圖](../docs/games/preview/portraits.jpg)，每款選六人。向量肖像為遊戲造型，沒有考據人物實際容貌。[選圖清單](art/portraits.md) 留存前一版的選角與構圖建議。新增同名插畫後，重新建置該款遊戲、同步預覽版，再跑 `node games/preview.cjs`。測試會逐一解碼內建人物的大小圖，檢查重複與通用圖回退。

## 發布正式版

預覽版測過之後，直接升級成正式版（預覽版含系列共用功能，不要改用各分支的 `build.js --release`，會少掉勢力圖與武將搜尋）：

```sh
node games/release.cjs            # 七款全部；也可以只寫幾款：node games/release.cjs chuhan zhanguo
node games/release.cjs --check    # 檢查正式版有沒有落後
OFFICIAL=1 node games/preview.test.cjs    # 測正式版；可加 GAMES=chuhan,zhanguo、WIDTH=390 分組同時跑
```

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

`node games/port.cjs <分支工作目錄> <遊戲>` 把預覽版的開場圖、手機焦點、向量肖像（`portraits/looks.js`）、戰場（海岸船隊、近代廠房）與重裁的照片肖像寫進該分支的原始碼。可重複執行（每段都有標記）。移植後該分支自己的 `build.js` 就會產生同樣的畫面，不必再靠 `preview.cjs` 事後修補。

## 3D 單挑（楚漢、戰國，#46）

- `node games/duel3d.cjs <分支工作目錄> <遊戲>` 把 `games/duel3d.js`（開關、載入、失敗改回平面單挑）與 `art/duel3d.css` 接進該分支的原始碼，可重複執行；之後照常 `build.js`、同步預覽版、`preview.cjs`、`release.cjs`。
- 3D 場共用 `docs/duel3d/`；正式版連正式的 3D 場，預覽版連預覽的。武將造型與絕技名在 `duel3d/roster.js`。
- 要給其他四款使用時，先在 `duel3d/roster.js` 補該款的名單。

## 地圖領土快取（#41）

`strategy.cjs` 的 `cacheTerritory` 把模糊的領土色塊存成一張圖，城池歸屬、鏡頭或畫面大小改變時才重畫。抗戰原本每次重畫要算十幾次整張模糊，按鈕會按不動。
