# 序日 Sudoku

「序日」是一款手機優先的數獨 Web App。介面以低飽和奶油色、大地色與鼠尾草綠構成，為需要短暫專注與安靜節奏的使用者設計。

安裝到手機主畫面時，Web App 名稱固定顯示為「序日」，圖示使用「晨霧」關卡圖像 `public/icons/stages/stage-01-morning-mist-192.webp`。

## 目前功能

- 三段式開始流程：先選五章關卡，再選五級難度，最後進入 9×9 數獨
- 關卡循序晉級：晨霧、苔庭、風丘、陶光、月序
- 五級難度：入門、輕鬆、專注、挑戰、大師
- 已完成關卡可無限次再次挑戰，每次重新隨機產生題目
- 隨機完整盤面、唯一解檢查與同裝置最近 1,000 題去重
- 依難度提供 5、4、3、2、1 次提示，並在遊戲內顯示剩餘額度
- 筆記、復原、清除、暫停與鍵盤操作
- 使用者名稱與五款非 emoji 圖像頭像
- 積分、連續完成日、最快時間與零失誤紀錄
- 完成動畫、觸覺回饋、積分拆解與新章節解鎖回饋
- 手機單手操作、動態安全區與減少動態效果支援
- V1 資料只保存在使用者裝置，不需登入

關卡本身不綁定固定盤面。再次選擇任何已解鎖或已完成關卡時，系統會依當次選擇的難度重新產生一題，完成次數只用於紀錄，不會把關卡關閉，也不會因為通關而重播上一題。近期去重紀錄保存在 `xuri-sudoku-puzzle-history-v1`；清除瀏覽器網站資料後，這份本機去重紀錄也會一併清除。

## 圖示資產與解析度

五張關卡圖示的設計來源檔位於 `assets/stage-icons/source/`，網站用檔案位於 `public/icons/stages/`。每張圖示保留 `1254×1254` PNG 來源檔，網站實際載入的是人工輸出的 `192×192` 與 `384×384` WebP，並透過 `srcset` 依螢幕密度選擇：

- 一般手機顯示載入 192px WebP。
- 高密度螢幕可載入 384px WebP。
- 來源 PNG 只供未來重新輸出，位於非公開資料夾，不會被複製到 `out/` 或發布到 Netlify。

圖示使用大輪廓與有限色票，在 48–108px 顯示範圍仍可辨識；介面操作圖示則使用內嵌 SVG，不使用 emoji，也不依賴放大點陣圖。

## 開發

需求：Node.js 22.13 或更新版本。

```bash
npm install
npm run dev
npm run build
```

## Netlify

專案已附上 `netlify.toml`，可直接使用 Netlify CLI 部署：

- Build command：`npm run build:netlify`
- Publish directory：`out`
- Node.js：22.13.0

執行 `npm run build:netlify` 後會產生 `out/index.html`。正式發布可使用 `netlify deploy --build --prod`，不需要連結 GitHub。

Windows 使用者也可以直接雙擊 `netlify_deploy.bat`。批次檔會先確認 Netlify 登入與站台連結，再建置、檢查 `out/index.html`，最後發布到 Production。只檢查部署環境而不發布時，可執行：

```bat
netlify_deploy.bat --check
```

### 在另一台 Windows 電腦部署

先安裝以下必要工具：

1. Node.js 22.13 或更新版本。
2. Netlify CLI：`npm install -g netlify-cli`。
3. 將完整專案資料夾複製到新電腦。

接著直接雙擊 `netlify_deploy.bat`。批次檔全部使用 ASCII 英文內容，避免 Windows `cmd.exe` 的 UTF-8 亂碼與誤解析問題，並會依序處理：

1. 檢查 Node.js、npm 與 Netlify CLI。
2. 呼叫 Netlify API 檢查登入狀態。
3. 若尚未登入，自動執行 `netlify login --new` 並開啟瀏覽器；使用者需在瀏覽器選擇正確的 Netlify 帳號並授權。
4. 登入後檢查本機專案連結；若尚未連結，自動執行 `netlify link --name shu-sudoku-mickey8396`。
5. 安裝缺少的套件、建置靜態網站並確認 `out/index.html`。
6. 使用 Netlify CLI 發布到 Production。

Netlify 的本機連結資料位於被 Git 忽略的 `.netlify/`，因此換電腦後重新連結是正常流程。如果登入的帳號不擁有 `shu-sudoku-mickey8396`，批次檔會停止部署；請執行 `netlify logout` 後重新雙擊批次檔並登入正確帳號。

## 專案原則

完整原則請見 [PROJECT_PRINCIPLES.md](./PROJECT_PRINCIPLES.md)。核心是：先照顧思考，再照顧成就感；先清楚，再裝飾；每一個遊戲結果都必須可信。

## V1 資料邊界

目前的名稱、圖像頭像、積分、關卡解鎖進度與紀錄使用瀏覽器 `localStorage` 儲存，適合免登入的 MVP。若未來要跨裝置同步、排行榜或社群功能，需新增正式身分驗證與伺服器資料庫，不能把瀏覽器資料當作權威成績來源。

### 換裝置前請注意

重新部署網站、複製專案或在另一台電腦登入 Netlify，都不會把瀏覽器 `localStorage` 一起帶走。使用者若需要更換手機或電腦後繼續原本進度，**一定要先建置帳號登入與後端資料庫同步**；完成以前，介面不得宣稱支援跨裝置。

最簡便的建議方案是：

1. Netlify 繼續負責靜態網站與 CLI 發布。
2. 使用 [Supabase Auth](https://supabase.com/docs/guides/auth) 處理登入。
3. 使用 Supabase Postgres 保存名稱、頭像、統計與關卡進度。
4. 所有公開資料表啟用 [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)，限制每位使用者只能讀寫自己的 `user_id` 資料。
5. `localStorage` 降級為離線快取；登入後以資料庫資料為準，並設計首次上傳與更新衝突規則。

這個組合把登入、Postgres 與瀏覽器端權限放在同一服務，對目前的靜態 Next.js 架構改動最少。若希望所有後端都放在 Netlify，也可改用 [Netlify Identity](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/overview/)、Netlify Functions 與 [Netlify Database](https://docs.netlify.com/build/data-and-storage/netlify-database/)；但會多一層 Function API，而且 Netlify Database 目前只提供給 credit-based plans。

[Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) 適合簡單 key/value 或備份檔案，不建議作為主要遊戲進度資料庫：它採 last-write-wins、沒有內建併發控制，官方也建議複雜查詢與關聯式資料改用正式資料庫。
