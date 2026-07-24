# SITE 81

> Designer for Designer｜設計師的數獨時光  
> 81 格，不接受差不多。

SITE 81 是一款無廣告、手機優先、可離線遊玩的數獨 PWA。它提供每日挑戰、自由遊玩、日期紀錄、深淺色模式與每月固定色票；所有紀錄都保存在目前裝置。

## 遊戲內容

- 每日挑戰：每天三題，可補玩過去日期，不限遊玩次數。
- 自由遊玩：每次產生新的唯一解，不影響每日紀錄。
- 三種難度：輕鬆 `RELAXED`、專注 `FOCUSED`、極限 `INTENSE`。
- 完整操作：筆記、復原、清除、提示、暫停、錯誤回饋與完成紀錄。
- 本機保存：每日紀錄、最佳時間、未完成盤面與顯示偏好。
- 離線支援：首次成功載入後，可透過 iPhone 主畫面離線開啟。

## 開發

需求：Node.js 22.13.0 或更新版本。

```powershell
npm.cmd install
npm.cmd run dev
```

完整驗證：

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd test
npm.cmd run build:netlify
```

## 部署

正式網站：

https://shu-sudoku-mickey8396.netlify.app

本專案使用靜態 Next.js export，輸出位於 `out/`，並透過 Netlify CLI 發布。

```powershell
.\netlify_deploy.bat --check
.\netlify_deploy.bat
```

## 資料與隱私

V1 沒有帳號、雲端資料庫或跨裝置同步。更換手機、清除瀏覽器資料或移除網站資料時，本機紀錄不會自動轉移。
