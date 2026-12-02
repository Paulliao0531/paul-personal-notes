# paul-personal-notes

隨手備忘錄。網頁透過同一網址的 `/api/notes` 讀寫，資料由 Node.js 後端保存。

## 啟動網站

在 PowerShell 執行：

```powershell
$env:NOTES_PASSWORD = Read-Host '設定備忘錄密碼' -MaskInput
node .\server.cjs
```

預設網址為 `http://127.0.0.1:8765/`，登入帳號為 `notes`。跨裝置使用時，請在同一個 HTTPS 網址提供網頁與 Node.js 後端，並將 `NOTES_DATA` 指向主機上的持久儲存路徑。GitHub Pages 只能提供靜態網頁，無法執行這個 Node.js 後端。備忘錄資料與登入密碼由主機管理，請勿提交到儲存庫。
