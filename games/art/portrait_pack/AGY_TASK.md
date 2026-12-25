# 給 agy 的任務：各款遊戲的人物頭像

這份檔案可以單獨照做，不需要其他說明。

## 目標

用 Nano Banana 生成 `prompts.json` 裡 `status` 等於 `todo` 的圖，依 `batch` 由小到大、照檔案順序做。
額度用完就停，先交已完成的；下次從還沒有檔案的人接著做。

- 第 1 批 21 張：最重要的人物（皇太極、努爾哈赤、鄭成功、劉邦、項羽、秦王嬴政…）
- 第 2 批 14 張：各時代的通用圖（`通用_…`）。一張會給很多人共用，請畫成沒有特色的普通人
- 第 3 批 108 張：其他君主與常見人物
- 第 4 批 27 張：民國遊戲的清末劇本（太平天國、甲午、庚子）。清朝官員要剃額留辮，太平軍要留長髮，兩者不可混淆

西洋人物在 `games/art/western_portraits/AGY_TASK.md`（西洋人物全部在那裡），**先做那一份**。
日本戰國還有另一份名單：`games/art/sengoku_portraits/AGY_TASK.md`（剩 29 張），排在這份的第 2 批之後做。

## 來源

- repo：`jasonchuang/AddContacts`，分支 `claude/amazing-faraday-bxjjp0`
- 名單與提示詞：`games/art/portrait_pack/prompts.json` 的 `characters`
- 畫風參考圖：每個人的 `reference` 欄位（同一個分支裡的路徑）

## 生圖規則

1. 一次呼叫只生一個人。不要把多個人生在同一張再裁切。
2. 每次都附上該人的 `reference` 圖，提示詞是下面這一句，後面接上該人的 `prompt` 原文，不要改寫：
   `Use the attached image only as a reference for line work and colouring. Do not copy its face, costume, pose or background.`
3. 直式，輸出至少 864×1152；工具有 4:5 就選 4:5，沒有就選 3:4。
4. 存成 PNG，檔名用 `file` 欄位，例如 `皇太極.png`，不要改名、不要加編號。
5. 已經存在的檔案跳過；失敗的重試兩次，仍失敗或被工具拒絕，就記下名字，繼續下一位。

## 每張圖交出前先檢查，不合格就重生

- **看起來是正常、有尊嚴的人**：膚色自然、五官比例自然。不可以像妖魔、鬼怪、殭屍，眼睛不發光，不醜化。
- 是卡通插畫，不是照片，也不是簡單的幾何圖形。
- 只有一個人，臉完整露出，左右大致置中，位置在上方約三分之一；帽子、頭盔、髮髻整個在畫面內。
- 沒有任何文字、名牌、印章、簽名、浮水印、邊框。
- **服裝的朝代和民族正確**：明朝人不穿清裝，滿洲人不穿漢朝衣服，朝鮮、日本、荷蘭各有自己的服裝。
- 年齡、鬍子、帽子符合提示詞；和其他已生成的人不會認錯，臉型、眼睛、鼻子要有差別。
- 不像任何現有遊戲、動畫或電影的角色。

## 交件

1. 開分支 `art/portrait-pack`（從 `claude/amazing-faraday-bxjjp0` 開；已經有就沿用）。
2. 圖放在 `games/art/portrait_pack/inbox/`，每 10 張左右 commit、push 一次。
3. 停下來時，在 `games/art/portrait_pack/inbox/` 新增或更新 `REPORT.md`：完成的人、失敗的人、覺得需要人看的圖與原因。
4. **只新增 `inbox/` 裡的檔案**。不要改其他檔案，不要直接放進遊戲，不要合併到其他分支，也不要開 PR。

無法 push 時，改把 `inbox/` 壓成 `portrait_pack.zip` 交給使用者。

## 之後

使用者會請 Claude 驗收：先產生對照圖給使用者確認，確認後才裁切並上線。
