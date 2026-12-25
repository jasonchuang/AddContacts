# 給 agy 的任務：拿破崙戰爭士兵圖（15 張）

這份檔案可以單獨照做，不需要其他說明。

## 為什麼要做

「拿破崙 鷹旗歲月」的戰場現在借用別款遊戲的士兵：1910 年代的步槍兵、中國古代的騎兵、有鋼板護盾的近代火砲。
需要換成 1805～1815 年的歐洲士兵與風帆戰艦。

## 目標

用 Nano Banana 生成 `prompts.json` 裡 `status` 等於 `todo` 的 15 張圖：5 個兵種 × 3 個姿勢。

| 代號 | 兵種 | 檔名 |
|---|---|---|
| inf | 戰列步兵 | `inf_idle.png`、`inf_attack.png`、`inf_fall.png` |
| cav | 騎兵 | `cav_idle.png`、`cav_attack.png`、`cav_fall.png` |
| art | 砲兵 | `art_idle.png`、`art_attack.png`、`art_fall.png` |
| guard | 近衛軍 | `guard_idle.png`、`guard_attack.png`、`guard_fall.png` |
| navy | 風帆戰艦 | `navy_idle.png`、`navy_attack.png`、`navy_fall.png` |

照檔案順序做：一個兵種的三張做完，再做下一個。額度用完就停，先交已完成的整組。

## 來源

- repo：`jasonchuang/AddContacts`，分支 `claude/amazing-faraday-bxjjp0`
- 提示詞：`games/art/napoleon_units/prompts.json` 的 `images`

## 生圖規則

1. 一次呼叫只生一張，每張都附上該筆的 `reference` 圖。
   - `idle` 的參考圖是系列既有的步兵：**只參考線條與上色，不要照著畫他的臉、軍服和步槍**。
   - `attack`、`fall` 的參考圖是同兵種剛生好的 `idle`：要畫成**同一個人、同樣服裝、同樣大小**。
2. 使用 `prompt` 原文，不要改寫。
3. 正方形 1024×1024，存成 PNG，檔名用 `file` 欄位，不要改名、不要加編號。
4. 已經存在的檔案跳過；失敗的重試兩次，仍失敗就記下檔名，繼續下一張。

## 每張圖交出前先檢查，不合格就重生

- 側面、**面向右邊**，全身（馬、砲、船也要完整）在畫面內，底部靠近下緣。
- **背景純白**：沒有地面、影子、草、煙霧背景或其他人物。
- **紅色只出現在提示詞指定的地方**，是一塊平塗的純紅；程式會把紅色換成各國的顏色。臉、皮帶、木頭不要偏紅。
- 同一兵種三張是同一個人、同樣服裝，大小差不多。
- 人物是歐洲人的臉；看起來是正常的人，不醜化、不像妖魔，沒有血。
- 年代正確：前裝燧發槍、沒有護盾的青銅砲、木造風帆戰艦；不要出現鋼盔、彈匣步槍、煙囪。
- 沒有文字、旗幟、國徽、鷹徽、簽名、浮水印、邊框；不像任何現有遊戲、動畫或電影的角色。

## 交件

1. 開分支 `art/napoleon-units`（從 `claude/amazing-faraday-bxjjp0` 開；已經有就沿用）。
2. 圖放在 `games/art/napoleon_units/inbox/`，每完成一個兵種 commit、push 一次。
3. 停下來時，在 `inbox/` 新增或更新 `REPORT.md`：完成的、失敗的、覺得需要人看的圖與原因。
4. **只新增 `inbox/` 裡的檔案**。不要改其他檔案，不要直接放進遊戲，不要合併到其他分支，也不要開 PR。

無法 push 時，改把 `inbox/` 壓成 `napoleon_units.zip` 交給使用者。

## 之後

使用者會請 Claude 驗收：先產生對照圖給使用者確認，確認後才去背、換色並上線。
