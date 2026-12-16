# 島都浮世 Vibe Coding 維護規範
- 先讀 README.md 和 data/catalog.js。站點是無建置流程的 HTML、CSS、JavaScript 靜態網站，使用相對路徑，可部署 GitHub Pages。
- 館藏只存一份：records 包含文章或照片；issues.recordIds 引用館藏 id（順序為閱讀順序）；records.location 產生地圖點位。
- 新增館藏：id 使用小寫英文、數字、連字號；不要變更已發表的 id，否則會造成既有網址失效。日期為 YYYY-MM-DD，圖片放 assets/；保留提供的原文與史料。
- 請勿虛構史料、照片來源或座標；位置待確認時 location 設為 null。若為 AI 圖像或示範資料必須明確標示。歷史圖資應查核使用權與地理校正。
- 只修改必要檔案。刪除或重構前先提出計畫。不擅自 commit、push、部署；先讓管理者確認。
- 新增功能後測試手機、桌面、搜尋、館藏連結、雜誌頁碼、地圖與本機編輯器。維護 README。
- 不要把密碼、API key、未公開文章、研究草稿、戶籍調查等敏感內容加入公開 repo。
