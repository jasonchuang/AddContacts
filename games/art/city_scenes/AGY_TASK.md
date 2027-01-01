# 給 agy 的任務：每座城市的背景圖（#75）

這份檔案可以單獨照做。

1. 來源：repo `jasonchuang/AddContacts`，分支 `claude/amazing-faraday-bxjjp0`，`games/art/city_scenes/prompts.json` 裡 `status` 是 `todo` 的項目，照順序做；額度用完就停，下次接著做。
2. 一次只生一張，直接用該項的 `prompt` 原文，不附參考圖。橫式 3:2，至少 1536×1024，存成 PNG，檔名照 `file` 欄位（含遊戲資料夾，例如 `sangoku/成都.png`）。
3. 交出前檢查：
   - 沒有任何文字、印章、浮水印；旗幟上不能有字。
   - 前景沒有人，遠處最多是小小的剪影；不血腥。
   - 主要的地標落在畫面**中間那一條**（遊戲會裁成橫幅），上下各四分之一只放天空與地面。
   - 建築符合年代：三國是夯土牆、木構、灰瓦，不要畫成明清城樓、日式天守。
   - 每座城一眼看得出不同，不要都是「山＋城牆」。
4. 開分支 `art/city-scenes`（從上面的分支開，已有就沿用），圖放 `games/art/city_scenes/inbox/<遊戲>/`，每 10 張 commit、push 一次，結束時寫 `inbox/REPORT.md`（完成、失敗、需要人看的）。
5. 只新增 `inbox/` 裡的檔案，不改其他檔案、不合併、不開 PR。

之後使用者會請 Claude 做對照圖確認，確認後才上線。
