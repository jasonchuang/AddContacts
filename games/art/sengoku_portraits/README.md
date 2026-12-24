# 日本戰國頭像：交給 agy（Nano Banana）批次生圖

共 164 位：第 1 批 6 位（定畫風，已完成）、第 2 批 51 位（主要人物，待生 29 位）、第 3 批 107 位（其餘，選做）。
沒有插畫的人會繼續用現在的頭像。

**要開工時，把這一句貼給 agy：**

```
讀取 GitHub 上 jasonchuang/AddContacts 的 games/art/sengoku_portraits/AGY_TASK.md（分支 claude/amazing-faraday-bxjjp0），照裡面的步驟做完。
```

- `AGY_TASK.md`：給 agy 的完整任務（生圖規則、自我檢查、交件方式）
- `prompts.json`：每人一段完整提示詞、檔名、批次、狀態（`todo` 待生、`done` 已上線）
- `prompts.md`：同樣內容，方便單張複製
- `people.txt`、`done.txt`、`build.py`：來源。改畫風改 `build.py` 的 `STYLE`；要重畫某人就把他從 `done.txt` 拿掉；改完執行 `python3 build.py`

## agy 做完之後（Claude 的步驟）

在 `claude/sengoku` 分支對 `inbox/` 或 zip 執行 `python3 sengoku/tools/import_bundle.py <路徑>`，產生對照圖給使用者確認，確認後加 `--apply`（重畫的人另加 `--replace 前田利家`）。
驗收會擋下名字不在名單和重複的圖，並提醒疑似有文字標籤、臉太像的圖。上線後把名字補進 `done.txt`。
