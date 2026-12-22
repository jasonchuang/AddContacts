# GrokBot 整合 Slack 帳號可行性評估

2026-12-17 ｜ 技術選型與驗證計畫

**建議先驗證一個測試頻道，暫緩依賴其他 App 的斜線指令。** 如果能控制 GrokBot 後端或有正式 API，整合可行性高。若目前只能用 Slack 帳號對第三方 App 發指令，且結果只有操作人看得到，透過 Slack 讀回結果這條路行不通。

目前沒有取得這個工作區的 App ID、安裝權限、原始事件或指令回覆樣本，無法確認實際故障點。以下區分內部 GrokBot 與 xAI 公開的 [Grok for Slack](https://slack.hooks.x.ai/)。後者公開說明支援提及、私訊、討論串與金鑰管理指令，沒有據此認定內部帳號使用同一產品，或支援其他 App 代為觸發。

## 依操作方向決定方案

| 要完成的操作 | 可行性 | 建議 |
| --- | --- | --- |
| 人員從頻道呼叫自己的 GrokBot | 高 | 註冊獨立指令，例如 `/ask-grok`。用 `commands` 權限接收指令，3 秒內確認，再由背景工作處理。自訂指令不能從討論串內呼叫，串內改用提及。[Slack 指令規格](https://docs.slack.dev/interactivity/implementing-slash-commands/) |
| GrokBot 在 Slack 代人執行另一個 App 的 `/xxx` | 低 | `chat.postMessage` 發布文字。Slack 的指令則由使用者輸入，送往註冊 App。沒有找到以一般發文 API 代觸發第三方指令的正式介面。優先取得對方 API、Webhook 或支援的工作流程。[發文方法](https://docs.slack.dev/reference/methods/chat.postMessage/) |
| 讀回公開給頻道成員的回覆 | 有條件 | 讓接收 App 加入測試頻道，訂閱對應的訊息事件。以工作區、頻道、母訊息時間戳和來源 App 配對。先驗證目標 App 會處理 Bot 的訊息。[公開頻道](https://docs.slack.dev/reference/events/message.channels/)、[私人頻道](https://docs.slack.dev/reference/events/message.groups/) |
| 讀回「只有你看得到」的回覆 | 不可行 | Slack 不提供 API 取回 ephemeral 訊息。即使改用使用者權杖也不能靠歷史紀錄補抓。若控制結果來源，直接把結果回送後端。其他情形向提供者確認替代 API。[暫時性訊息限制](https://docs.slack.dev/messaging/) |

## 先定位為什麼拿不到回傳

1. **確認有沒有真的執行。** 在測試頻道主輸入框由人員手動送一次指令。比對程式發文後的畫面與服務端紀錄。若程式只留下字面上的 `/xxx`，先解決觸發入口。發文成功拿到的 `ts` 只代表那一則發文，後續答案須另行接收。
2. **確認誰能看見。** 請同頻道第二位成員確認可見性，檢查「只有你看得到」標記、是否私訊，以及結果是否出現在母訊息所屬的討論串。使用者與另一個 Bot 的私訊並不等於整合 App 參與的對話。
3. **確認事件有沒有到。** 公開頻道按需配置 `message.channels` 和 `channels:history`，私人頻道則是 `message.groups` 和 `groups:history`。檢查 App 是否已加入、授權變更是否已重裝、接收端是否成功回應。單靠 [app_mention](https://docs.slack.dev/reference/events/app_mention/) 會漏掉未再次提及 App 的回答。
4. **確認有沒有被程式丟掉。** 若原始事件已到，只接受指定來源的 `app_id` 或 `bot_id`，排除自己及重複的 `event_id`。檢查框架對機器人訊息的過濾，以及 `message_changed`、`blocks` 和附件。用 `team_id + channel + (thread_ts 或根訊息 ts)` 配對，避免多人同時詢問時串錯答案。[Bot 訊息](https://docs.slack.dev/reference/events/message/bot_message/)、[Events API](https://docs.slack.dev/apis/events-api/)
5. **確認讀取方式。** 已知母訊息時以 [conversations.replies](https://docs.slack.dev/reference/methods/conversations.replies/) 檢查討論串，依 API 回傳的 `ok`、`error`、分頁及權杖授權判斷原因。避免持續輪詢整個頻道。

## 推薦的最小實作

由自有 Slack App 接收指令或提及，後端驗證 Slack 簽章和使用者授權，建立請求編號並入列，立即確認。背景工作直接呼叫現有服務 API。如果目的是取得 Grok 模型回答，可評估 [Grok Responses API](https://docs.x.ai/docs/guides/chat)。內部 Bot 的專屬工具、權限與資料需另行整合。

後端取得答案後，依原有可見範圍回覆。私人結果用原指令的 `response_url`，Slack 允許在 30 分鐘內最多使用五次。需要持久討論串且內容適合分享時，使用 `chat:write` 發布母訊息並保存 `channel` 和 `ts`，後續帶入 `thread_ts`。不要為了方便讀取，把內部查詢結果改成全頻道可見。[互動回覆](https://docs.slack.dev/interactivity/handling-user-interaction)、[驗證 Slack 請求](https://docs.slack.dev/authentication/verifying-requests-from-slack/)

帳號對應使用工作區 ID 和 Slack 使用者 ID，後端依實際操作者檢查業務權限。只留必要的狀態、請求編號與時間戳，避免記錄權杖、簽章密鑰、回覆網址及敏感內容。向外部模型送出資料前須先確認可傳送範圍。

## 驗收與投入

- 先用非敏感測試資料驗證手動指令、程式發文、一般討論串、暫時性訊息各一例，再做兩人同時查詢與事件重送。驗收要求為指令準時確認、結果正確配對、無重複發送和跨人洩漏。
- 若能控制 App 且已有後端 API，初估一名工程師半天至一天釐清問題，一至三個工作天完成單頻道原型。估算未含管理員審核、第三方開通、正式環境監控與合規審查。
- 若目標服務僅提供人工指令和暫時性回覆，先取得正式整合介面再排期。這份文件是可行性評估，尚未修改 Slack 設定、傳送訊息或登入工作區實測。
