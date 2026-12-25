# 各款遊戲頭像：交給 agy（Nano Banana）批次生圖

遊戲裡的頭像只用真人照片或卡通插畫，不用程式畫人像（#52）。還沒有專屬圖的人暫時共用通用插畫，這份就是用來補圖的。
共 170 張：第 1 批 21 張（最重要的人物）、第 2 批 14 張（各時代通用圖）、第 3 批 108 張（其他君主與常見人物）、第 4 批 27 張（民國遊戲的清末劇本，先做西洋人物再做這批）。
西洋人物（荷蘭、西班牙、法國人等）另外放在 `games/art/western_portraits/`。

**要開工時，把這一句貼給 agy：**

```
讀取 GitHub 上 jasonchuang/AddContacts 的 games/art/portrait_pack/AGY_TASK.md（分支 claude/amazing-faraday-bxjjp0），照裡面的步驟做完。
```

- `AGY_TASK.md`：給 agy 的完整任務（順序、生圖規則、自我檢查、交件方式）
- `prompts.json`：每人一段完整提示詞、檔名、批次、用在哪幾款、狀態
- `prompts.md`：同樣內容，方便自己單張複製
- `people.txt`、`done.txt`、`build.py`：來源。改畫風改 `build.py`，改人物改 `people.txt`，再執行 `python3 build.py`

## agy 做完之後（Claude 的步驟）

1. 抓 `art/portrait-pack` 分支，把 `inbox/` 依 `games` 欄位分到各款；同一張可用在兩款（例如鄭成功在明末與台灣）。
2. 在各款分支執行該款的 `tools/import_bundle.py`（先不加 `--apply`），產生對照圖給使用者確認，確認後才 `--apply`。明末、台灣沒有自己的 `art/` 流程時，用三國的工具照做。
3. 第 2 批通用圖要在 `games/portraits.cjs` 加上「哪個勢力用哪張」的對應。
4. 上線後把名字補進 `done.txt`，重跑 `build.py`。
