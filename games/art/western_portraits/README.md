# 西洋人物頭像：交給 agy（Nano Banana）批次生圖

外國人要有外國人的樣子。共 409 張（歐美四款 371 張排在前面，台灣與民國 38 張最後做）：一戰 86 張、台灣的西洋人 14 張、二戰 111 張、拿破崙 75 張、民國遊戲的清末劇本 24 張、美國統一 99 張（各含通用圖）。
抗戰的外國將領（史迪威、陳納德、麥克阿瑟、尼米茲…）用的是真人照片，不在這份名單。

**要開工時，把這一句貼給 agy：**

```
讀取 GitHub 上 jasonchuang/AddContacts 的 games/art/western_portraits/AGY_TASK.md（分支 claude/amazing-faraday-bxjjp0），照裡面的步驟做完。
```

- `AGY_TASK.md`：給 agy 的完整任務（順序、生圖規則、自我檢查、交件方式）
- `prompts.json`：每人一段完整提示詞、檔名、批次、國籍、用在哪一款、狀態
- `prompts.md`：同樣內容，方便自己單張複製
- `people*.txt`（一款一份）、`done.txt`、`build.py`：來源。改畫風改 `build.py`，改人物改 `people.txt`，再執行 `python3 build.py`

## agy 做完之後（Claude 的步驟）

1. 抓 `art/western-portraits` 分支，先產生對照圖給使用者確認，確認後才裁切上線：`python3 -I games/art/western_portraits/apply.py <inbox> [--skip 名字,…]` 會自動放進歐美四款（下面 2、4、6），臉部位置要調就寫在 `crops.json`。
   已放入：10 張歐美通用圖、小毛奇、法金漢、魯登道夫（2026-12-26）。
2. `ww1` 的圖放到 `europe/ww1/portraits/`；三張 `通用_西洋近代…` 放 `europe/core/portraits/`；原本的 `_通用近代…` 留給二戰的日本將領。
3. `taiwan` 的圖放到台灣遊戲；兩張 `通用_西洋…` 要在 `games/portraits.cjs` 加上對應（現在歐洲人用的是 `_通用近代君主／文官`）。
4. `ww2` 放 `europe/ww2/portraits/`、`napoleon` 放 `europe/napoleon/portraits/`，檔名去掉 `_ww2`、`_napoleon`；二戰有七位（羅斯福、麥克阿瑟、尼米茲與四位日本人）用真人照片，不在名單；拿破崙的三張 `通用_` 改名成該款 theme 的通用圖名字。
5. `minguo` 放 `docs/minguo` 的來源分支 `minguo/portraits/`，檔名去掉 `_minguo`；兩張 `通用_十九世紀…` 在 `minguo/js/portraits.js` 的 `art()` 換上（現在外國人用 `_通用君主／武將`）。
6. `usa` 放 `europe/usa/portraits/`，檔名去掉 `_usa`；`拿破崙`、`卡洛斯四世` 直接複製拿破崙那款的圖；四張 `通用_…` 檔名照舊（`通用_原住民領袖` 給沒有專屬圖的原住民人物）。
7. 上線後把名字補進 `done.txt`，重跑 `build.py`。
