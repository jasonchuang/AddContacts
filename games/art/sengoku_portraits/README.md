# 日本戰國頭像：交給 agy（Nano Banana）批次生圖

共 164 位，分三批：第 1 批 6 位（定畫風）、第 2 批 51 位（主要人物）、第 3 批 107 位（其餘）。
沒有插畫的人會繼續用現在的頭像，所以可以只做前兩批。

- `prompts.json`：給 agy 讀的批次檔（每人一段完整提示詞、檔名、批次）
- `prompts.md`：同樣內容，方便單張複製
- `people.txt`＋`build.py`：來源。要調畫風就改 `build.py` 的 `STYLE`，再執行 `python3 build.py`

## 步驟一：先試 6 張，把下面整段貼給 agy

```
讀取 prompts.json（在 GitHub 的 jasonchuang/AddContacts，分支 claude/amazing-faraday-bxjjp0，路徑 games/art/sengoku_portraits/prompts.json）。
處理 characters 裡 batch 等於 1 的 6 個人，用 Nano Banana 逐一生圖：
- 一次呼叫只生一個人，prompt 欄位原封不動使用，長寬比 4:5，解析度選最高可用的。
- 存到 out/，檔名用 file 欄位（例如 織田信長.png），不要改名。
- out/ 已經有的檔案就跳過，失敗的重試兩次，最後列出仍失敗的人名。
- 不要把多個人生在同一張圖再裁切，不要在圖上加文字。
完成後把 out/ 壓成 sengoku_batch1.zip。
```

## 步驟二：畫風滿意後，跑第 2 批（第 3 批把 2 換成 3）

先從 6 張裡挑一張最滿意的，另存成 `style_ref.png`，再貼：

```
同樣讀取 prompts.json，處理 batch 等於 2 的人，規則和第 1 批相同。
每次呼叫都附上 style_ref.png 當參考圖，並在 prompt 前面加這一句：
"Use the attached image only as a reference for rendering style, lighting and framing. Do not copy its face, costume or pose."
完成後把 out/ 裡這一批的圖壓成 sengoku_batch2.zip。
```

## 步驟三：zip 交給 Claude

驗收時會擋下名字不在名單、圖上有名字標籤、重複的圖，並列出太像的臉，產生對照圖給你確認後才上線。
（指令：在 `claude/sengoku` 分支執行 `python3 sengoku/tools/import_bundle.py <zip>`，確認後加 `--apply`。）
