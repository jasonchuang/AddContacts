# 西洋人物頭像：交給 agy（Nano Banana）批次生圖

外國人要有外國人的樣子。共 100 張：一戰 83 人＋3 張通用圖、台灣 12 位西洋人＋2 張通用圖。
抗戰的外國將領（史迪威、陳納德、麥克阿瑟、尼米茲…）用的是真人照片，不在這份名單。

**要開工時，把這一句貼給 agy：**

```
讀取 GitHub 上 jasonchuang/AddContacts 的 games/art/western_portraits/AGY_TASK.md（分支 claude/amazing-faraday-bxjjp0），照裡面的步驟做完。
```

- `AGY_TASK.md`：給 agy 的完整任務（順序、生圖規則、自我檢查、交件方式）
- `prompts.json`：每人一段完整提示詞、檔名、批次、國籍、用在哪一款、狀態
- `prompts.md`：同樣內容，方便自己單張複製
- `people.txt`、`done.txt`、`build.py`：來源。改畫風改 `build.py`，改人物改 `people.txt`，再執行 `python3 build.py`

## agy 做完之後（Claude 的步驟）

1. 抓 `art/western-portraits` 分支，先產生對照圖給使用者確認，確認後才裁切上線。
2. `ww1` 的圖放到 `europe/ww1/portraits/`；三張 `通用_西洋近代…` 換掉 `europe/core/portraits/_通用近代…`（只換歐洲遊戲，民國、抗戰、台灣的日本人仍用原本那組）。
3. `taiwan` 的圖放到台灣遊戲；兩張 `通用_西洋…` 要在 `games/portraits.cjs` 加上對應（現在歐洲人用的是 `_通用近代君主／文官`）。
4. 上線後把名字補進 `done.txt`，重跑 `build.py`。
