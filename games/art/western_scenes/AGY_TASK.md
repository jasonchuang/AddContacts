# 給 agy 的任務：歐洲遊戲的事件背景

這份檔案可以單獨照做。**先做完 `games/art/western_portraits/`（人物頭像）再做這份。**

1. 來源：repo `jasonchuang/AddContacts`，分支 `claude/amazing-faraday-bxjjp0`，`games/art/western_scenes/prompts.json` 裡 `status` 是 `todo` 的項目，照順序做；額度用完就停，下次接著做。
2. 一次只生一張，直接用該項的 `prompt` 原文。橫式 3:2，至少 1536×1024，存成 PNG，檔名照 `file` 欄位（含遊戲資料夾，例如 `ww1/trench.png`）。
3. 交出前檢查：沒有文字、旗幟、政治標誌、浮水印；前景沒有人；不血腥；年代正確；下方三分之一較暗、較單純；左右兩側留空給人物。
4. 開分支 `art/western-scenes`（從上面的分支開，已有就沿用），圖放 `games/art/western_scenes/inbox/`，每 10 張 commit、push 一次，結束時寫 `inbox/REPORT.md`（完成、失敗、需要人看的）。
5. 只新增 `inbox/` 裡的檔案，不改其他檔案、不合併、不開 PR。

之後使用者會請 Claude 做對照圖給使用者確認，確認後才上線。
