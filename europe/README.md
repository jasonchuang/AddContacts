# 共用引擎各款：一戰、二戰、拿破崙、美國統一、蒙古帝國、俄羅斯帝國

共用一套引擎與介面（`core/`），每款只放自己的資料。#56 一戰、#57 二戰、#58 拿破崙、#62 美國統一、#73 蒙古帝國、#74 俄羅斯帝國。

| 位置 | 內容 |
|---|---|
| `core/js/` | 引擎、電腦玩家、外交、事件、地圖、介面（各款共用，改了每款都要測） |
| `<遊戲>/theme.js` | 名稱、兵種、旗幟、場景對應、專屬規則 |
| `<遊戲>/tuning.js` | 全部手感數值（數字只寫在這裡） |
| `<遊戲>/people.js`、`scenarios.js`、`events.js` | 人物小傳、劇本、歷史事件 |
| `<遊戲>/portraits/`、`scenes/`、`sprites/` | 專屬圖；沒有就用 `core/` 的通用圖 |
| `usa/frontier.js`、`maps.js`、`geo_usa.js` | 美國統一專用：建州、購地、鐵路、戰意等規則，北美四張地圖 |
| `mongol/khan.js`、`maps.js`、`geo_mongol.js` | 蒙古專用：眾望、勸降、部族潰散；地圖用 `tools/build_regions.js` 依 `tools/regions_mongol.js` 產生 |
| `russia/tsar.js`、`maps.js`、`geo_russia.js` | 俄羅斯專用：改革、出海口、襲擾、戰意；地圖依 `tools/regions_russia.js` 產生 |
| `<遊戲>/SPEC.md` | 規則說明與數值表（打包時自動更新） |

## 改完要做

```bash
G=ww1                                         # 或 ww2、napoleon、usa、mongol、russia
python3 europe/tools/build_font.py $G         # 有新文字時：重做字型子集
node europe/test/engine.test.js               # 單元測試（各款）
node europe/tools/playtest.js $G all 1        # 電腦代打
node europe/build.js $G                       # 單檔版＋docs/$G/preview/
node europe/test/e2e.test.js $G               # 畫面測試，可用 SHARD=1/4、ONLY=名稱
node games/release.cjs $G                     # 升級成正式版
```

- 地圖座標 `core/js/geo.js` 由 與 `usa/geo_usa.js` 由 `tools/build_map.js` 依經緯度產生，不要手改。
- 頭像與背景缺圖：提示詞在 `games/art/western_portraits/`、`games/art/western_scenes/`，由使用者的 agy 生圖。
