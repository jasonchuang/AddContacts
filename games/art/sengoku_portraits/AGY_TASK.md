# 給 agy 的任務：日本戰國主要人物頭像

這份檔案可以單獨照做，不需要其他說明。

## 目標

用 Nano Banana 生成 `prompts.json` 裡 **`batch` 等於 2 而且 `status` 等於 `todo`** 的人，共 42 位（41 位新圖＋重畫前田利家）。
`status` 是 `done` 的已經上線，跳過。`batch` 3 這次不做，除非使用者另外交代。

## 來源

- repo：`jasonchuang/AddContacts`，分支 `claude/amazing-faraday-bxjjp0`
- 名單與提示詞：`games/art/sengoku_portraits/prompts.json` 的 `characters`
- 畫風參考圖（在分支 `claude/sengoku`）：`sengoku/art/raw/織田信長.png`

## 生圖規則

1. 一次呼叫只生一個人。不要把多個人生在同一張再裁切。
2. 每次都附上參考圖，提示詞是下面這一句，後面接上該人的 `prompt` 原文，不要改寫：
   `Use the attached image only as a reference for line work, colouring and framing. Do not copy its face, costume, pose, sky or castle. Paint a different background that fits this character.`
3. 直式，輸出至少 864×1152（和現有的圖相同）；工具有 4:5 就選 4:5，沒有就選 3:4。
4. 存成 PNG，檔名用 `file` 欄位，例如 `德川家康.png`，不要改名、不要加編號。
5. 已經存在的檔案跳過；失敗的重試兩次，仍失敗就記下名字，繼續下一位。

## 每張圖交出前先檢查，不合格就重生

- 只有一個人，臉完整露出，左右大致置中，位置在上方約三分之一。
- 頭盔、髮髻整個在畫面內，沒有被切掉。
- 沒有任何文字、名牌、印章、簽名、浮水印、邊框。
- 年齡、鬍子、傷疤、頭盔符合提示詞；和其他已生成的人不會認錯。
- 是日本戰國的服裝與盔甲，不是中國或現代的。
- 不像任何現有遊戲、動畫或電影的角色。
- 背景不要一直是「紫橘色晚霞＋右邊一座城」：第一次交的 13 張大多如此。天色、季節、景物（海、雪山、竹林、寺院、營帳、藍天…）要換著用。
- 臉型、眼睛、鼻子要照提示詞畫出差別，不要只靠頭盔分辨；沒有鬍子的年輕武將尤其容易撞臉。

特別注意：**前田利家**要乾淨無鬚、無傷疤，戴很高的金色鯰尾形頭盔，不可以像北條氏康。

## 交件

1. 從 `claude/amazing-faraday-bxjjp0` 開新分支 `art/sengoku-portraits`。
2. 圖放在 `games/art/sengoku_portraits/inbox/`，每 10 張左右 commit、push 一次。
3. 全部完成後，在同一個資料夾新增 `REPORT.md`，列出：完成的人、失敗的人、覺得需要人看的圖與原因。
4. **只新增 `inbox/` 裡的檔案**。不要改其他檔案，不要直接放進遊戲，不要合併到其他分支，也不要開 PR。

無法 push 時，改把 `inbox/` 壓成 `sengoku_batch2.zip` 交給使用者。

## 之後

使用者會請 Claude 驗收：先產生對照圖給使用者確認，確認後才裁切並上線。
