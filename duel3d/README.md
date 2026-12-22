# 3D 一騎討場（烽火三國）

三國的單挑可以改用 3D 親自操作（Issue #36）。這裡是 3D 單挑場的原始碼。

- **來源**：`dynasty-warriors` 分支的 `無雙/`（烽火三國 6.5，commit fd5d306）。只取原始碼與一騎討用到的素材；舊版 v1～v64、截圖、單檔版都不搬過來。
- **立繪**：劉備、諸葛亮、周瑜的立繪是使用者用 imagegen 製作，使用者同意公開使用（#36）。
- **名稱**：介面不出現「無雙」；呂布的戰法名改為「天下飛將」。
- **素材**：材質與立繪從 PNG 轉成 WebP（約 20 MB → 7 MB）；配樂讀獨立的 mp3。不再產生內嵌 base64 的 `textures.js`、`tracks.js`。
- **網址**：`docs/duel3d/preview/?a=呂布&b=關羽`
  - `a` 我方武將、`b` 對方武將（十四將用專屬模型；其他人暫用通用造型）
  - `ride=0` 步行出陣（預設騎馬）、`field=0～8` 戰場（預設虎牢關）
- **觀戰模式**（第 2 階段）：`?a=許褚&b=張繡&watch=a40.d10.a35!.d20&w=a`
  - `watch` 是三國算好的每回合結果：`a`／`d` 出手方、數字傷害（0＝閃開）、`!` 會心；`w` 勝方
  - 玩家不操作，雙方照劇本輪流出手，體力以 100 為滿；揮空時也照劇本扣血，結果一定和三國相同
  - 演完 2.2 秒自動送出 `duel3d-close`；Esc、空白鍵跳過
- **和外層溝通**（嵌在三國的戰場畫面時）：
  - 場景開演：`{type:'duel3d-ready'}`；載入失敗：`{type:'duel3d-error'}`（三國改回平面單挑）
  - 分出勝負：`postMessage({type:'duel3d-result', winner:'a'|'b', a, b, hpA, hpB, time})`
  - 中途離開：`postMessage({type:'duel3d-quit'})`；按「返回戰場」：`{type:'duel3d-close'}`

## 跟原版不同的地方

| 檔案 | 改動 |
|---|---|
| `duel.js`（新增） | 一騎討場：網址參數、只留兩位武將、勝負結果、手感數值 `DUEL_TUNING` |
| `game.js` | 出陣改用 `duelBattle`；開場對陣說明、結束畫面、暫停時可離開；數字鍵軍令無效 |
| `fighters.js`、`rig.js`、`cavalry.js` | 「玩家」與「十四將外觀」分開：對手是十四將之一（`u.look`）時也用他的模型、體型、坐騎 |
| `battle.js` | 一騎討不在本陣回血 |
| `interface.js` | 一騎討不顯示兵力、軍令、擊破、本陣；立繪用到才下載 |
| `music.js` | 配樂讀 mp3 檔 |
| `index.html` | 不顯示選將畫面；材質讀 WebP |

## 分階段

1. ✅ 一騎討場
2. ✅ 3D 觀戰：三國算好的每回合結果交給 3D 演出
3. 親自出戰：對手 AI 補上連擊、重擊、閃避、衝鋒、絕技；結果傳回三國
4. 名單外武將：通用模型、三國頭像當臉、依武力換算數值
5. 網頁減重與載入進度條

## 指令

```bash
node duel3d/build.cjs                                  # 輸出 docs/duel3d/preview/
node duel3d/test/duel.test.cjs /docs/duel3d/preview/   # 畫面測試（截圖在 duel3d/test/shots/）
# 測試時設 window.__noRender＝true 只跑遊戲邏輯，用 s.tick() 快轉（軟體繪圖太慢）
```
