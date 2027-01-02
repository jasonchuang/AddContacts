# 給 agy：從這裡開始

這個資料夾放了所有要請你生圖的任務。**照下面的順序做**，每一項先打開該資料夾的 `AGY_TASK.md`，照它的規則生圖、自我檢查、交件。

| 順序 | 資料夾 | 做哪些 | 張數 | 交件分支 |
|---|---|---|---|---|
| 1 | `unit_pack/` 士兵、砲、船 | 第 1 批 | 33 | `art/new-packs` |
| 2 | `field_pack/` 戰場背景、城牆 | 第 1 批 | 20 | `art/new-packs` |
| 3 | `generic_pack/` 通用頭像變化版 | 第 1 批 | 33 | `art/new-packs` |
| 4 | `western_portraits/` | 第 11 批（蒙古、俄羅斯通用圖） | 20 | `art/western-portraits` |
| 5 | `unit_pack/` | 第 2 批 | 33 | `art/new-packs` |
| 6 | `field_pack/` | 第 2 批 | 21 | `art/new-packs` |
| 7 | `generic_pack/` | 第 2 批 | 36 | `art/new-packs` |
| 8 | `city_scenes/` | 最前面的地區共用圖 `area/` | 42 | `art/city-scenes` |
| 9 | `portrait_pack/` | 第 1 批（重要人物） | 21 | `art/portrait-pack` |
| 10 | `unit_pack/` | 第 3 批 | 39 | `art/new-packs` |
| 11 | 其餘 | `western_portraits`、`portrait_pack`、`sengoku_portraits`、`city_scenes`、`western_scenes` 剩下的 | | 照各自的 `AGY_TASK.md` |

各資料夾裡「先做哪一份」的說明如果和這張表不同，以這張表為準。

## 每次開工

1. 先抓最新的 `claude/amazing-faraday-bxjjp0`，再到交件分支看 `inbox/` 已經有哪些圖，**有的就跳過**，從還沒有的接著做。
2. 只做 `prompts.json` 裡 `status` 是 `todo` 的。
3. 額度用完就停：commit、push，更新 `inbox/REPORT.md`（做到哪裡、失敗的、需要人看的）。下次照同一張表接著做。

## 共同規則

- 一次呼叫只生一張，用 `prompt` 原文，檔名照 `file` 欄位。
- 圖上沒有文字、旗幟、黨派標誌、簽名、浮水印。
- 人物是正常、有尊嚴的人，不像妖魔；外國人要有外國人的臉。
- 原創，不模仿任何現有遊戲、動畫、電影。
- 只新增各包 `inbox/` 裡的檔案，不改其他檔案、不合併、不開 PR。
