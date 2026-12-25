# 歐洲遊戲的事件背景：交給 agy 批次生圖

**把這一句貼給 agy（人物頭像做完之後）：**

```
讀取 GitHub 上 jasonchuang/AddContacts 的 games/art/western_scenes/AGY_TASK.md（分支 claude/amazing-faraday-bxjjp0），照裡面的步驟做完。
```

每款一份 `scenes_<遊戲>.txt`，改完執行 `python3 build.py` 產生 `prompts.json`。
圖做好後（Claude）：對照圖給使用者確認 → 縮成 1280 寬 JPG 放到 `europe/<遊戲>/scenes/<檔名>.jpg` → 名字寫進 `done.txt`。
還沒有圖的場景，遊戲先用現有戰場圖或素色天空。
