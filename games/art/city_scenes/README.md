# 城市風貌（#75）

- 專屬圖：一個年代一份 `<組>.txt`，每行 `城名|四字特色|一句說明|戰場圖種類|英文場景`（場景寫 `=城名` 表示共用那座城的圖）。年代相近的遊戲共用一組：楚漢＋戰國、民國＋抗戰、一戰＋二戰；對應寫在 `build.py` 的 `GAMES`。
- 地區共用圖：`areas.txt`，沒有專屬圖的城依地區（江南水鄉、塞外草原、歐洲海港…）共用一張圖與說明。新增城市時要把城名加進其中一區，測試會擋下漏掉的。
- `python3 games/art/city_scenes/build.py`：產生 `prompts.json`（給 agy）、`cities.json`（十三款的資料，打包時由 `games/cities.cjs` 接進去）與三國的 `citytraits.js`。
- 交件後：`python3 -I games/art/city_scenes/apply.py <inbox 資料夾>` 先產生對照圖給使用者看；同意後加 `--apply` 匯入（三國放 `sangoku/scenes/city_<城名>.jpg`，其他放 `images/<組>/`），再跑一次 `build.py` 更新進度，然後打包各款。
- 畫面程式在 `sangoku/js/cityview.js`（各款共用）。取圖順序：專屬圖 → 地區共用圖 → 該款戰場的共用圖。
