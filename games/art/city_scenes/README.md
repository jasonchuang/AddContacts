# 城市風貌（#75）

- 內容：一款一份 `<款>.txt`，每行 `城名|四字特色|一句說明|共用圖種類|英文場景`。
- `python3 games/art/city_scenes/build.py`：產生 `prompts.json`（給 agy）與各款的 `citytraits.js`（遊戲裡的特色文字）。
- 交件後：`python3 -I games/art/city_scenes/apply.py <inbox 資料夾>` 先產生對照圖給使用者看；同意後加 `--apply` 放進各款的 `scenes/city_<城名>.jpg`，再跑一次 `build.py` 更新進度，然後打包。
- 畫面程式在 `sangoku/js/cityview.js`（各款共用）。還沒有專屬圖的城，用該款戰場的共用圖。
