# 隨手備忘錄

使用 Google 登入。備忘錄由獨立的 Firebase Realtime Database 保存，資料庫規則只允許已驗證的指定帳戶讀寫。

GitHub Pages 從 `main` 分支根目錄發布 `index.html`、`firebase-config.js` 和 `notes-icon.png`。Firebase 需啟用 Google 登入，並將 `paulliao0531.github.io` 加到授權網域。前端設定只有 Firebase Web SDK 的公開設定。

若同一網址的瀏覽器留有舊版備忘錄，新版會在登入後移轉，並在 Firebase 確認寫入成功後清除舊資料。編輯時請等頁面顯示「已儲存至網站」再關閉。
