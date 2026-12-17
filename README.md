# 島都浮世｜日治臺北歷史文化網站 V4.1

## 本次更新的基礎版本（2026-12-17）

- GitHub：`jason910703-gif/toutoukiyo1895.github.io`，`main`
- 基準提交：`4ba29abbfaef9f706af5ab327003b0bf504e8cb0`（圖文20261217）
- 原始館藏檔 Git blob：`a1c0382258a30a35973bf8621f6f0ab32b06ddc0`
- 43 篇正式文章（42 篇有封面，1 篇無封面）、1 期浮世雜誌「「行」在島都。」（6 篇收錄文章）。
- 111 個不同的本機圖片路徑皆已核對存在於 GitHub 此提交的檔案樹。
- **初次升級 ZIP 不含 data/catalog.js 或原有 assets，避免覆蓋你新增的資料；內含依上述 43 篇實際文章生成的獨立 HTML。不要刪除既有資料或圖片。**

## 初次更新（Windows / GitHub Desktop）

1. 先在 GitHub Desktop 選擇島都浮世 repo 和 main 分支；確認未提交的本機資料已另行備份。按 Fetch origin，如果出現 Pull origin，再按 Pull origin。確認原有館藏資料為最新版本。
2. 解壓更新 ZIP。將其中的檔案與資料夾**合併複製到既有網站最外層**（原本含 index.html、data、assets 的資料夾），同名檔選擇取代。不需要刪除或重建 repo。不要多包一層資料夾。
3. 若你在基準提交之後又新增了館藏，務必先開啟本機 editor.html，按「寫入本機網站資料夾（自動產生文章頁）」並選擇網站最外層，讓新文章的獨立頁也同步生成。原始館藏未修改時，catalog.js 的位元會保留。
4. 開啟 index.html 預覽：首頁重新整理、向下捲動、開一篇文章、返回首頁、單欄雙欄、底部推薦；也請確認數位博物館、浮世雜誌與地圖。預覽正常後，再在 GitHub Desktop 輸入提交摘要（例：V4.1 文章獨立網址與無限捲動），Commit to main、Push origin。等待 GitHub Pages 部署後，到正式網站複驗。
5. 本次沒有直接更動 GitHub 的正式分支或部署設定。

## 以後發布新文章（原有編輯室保留）

1. 使用桌面 Edge 或 Chrome 開啟本機 editor.html。
2. 新增或修改文章、選取多張照片、填寫來源；第一張為首頁封面。按「儲存此筆館藏到待發布資料」。若有雜誌修改，也按原本的儲存按鈕。
3. 按「寫入本機網站資料夾（自動產生文章頁）」。在資料夾選擇視窗中選**網站最外層**。工具會檢查資料和圖片路徑、避免覆蓋版本不同的館藏，再更新 catalog.js、新圖檔、所有必要的獨立頁、manifest 與 sitemap。舊版館藏另備份在 .local-backups/，不會被 Git 上傳。
4. 也可按「下載網站更新 ZIP」，同樣需選擇正確的網站最外層以檢查現有圖片與版本；下載後立即解壓覆蓋到同一資料夾，再重新開啟編輯室。ZIP 只包含更新資料、新圖及靜態頁，不含既存圖檔。
5. 「僅備份 catalog.js」只是館藏資料備份，不是完整發布檔，不會自動生成文章頁。若手動修改 catalog.js，使用下方 Node 指令重建，或重新開啟編輯室後選資料夾直接生成。
6. 這版未更動既有編輯表單與暫存模式；未按館藏或雜誌儲存按鈕的表單文字不會輸出，也未新增草稿自動儲存。請在關閉編輯室前確認已儲存並寫入。
7. GitHub Desktop Commit、Push，等待部署完成。

如果瀏覽器無法選擇資料夾，請優先用本機桌面 Chrome 或 Edge；若仍不支援，可用下方 Node 重建流程，不需要另安裝套件。

## 網站功能

- 首頁第一次進入、重新整理時重新隨機排列，每批 16 張有封面館藏；接近底部時，向下捲動會自動追加下一批，不須手動點擊載入。已載入的館藏不會因追加而重排。
- 原有首頁分類與搜尋沿用該次排序，並新增「重新排列」按鈕。手機（視窗寬度 700px 以下）可切換單欄或雙欄，記住欄數設定。
- 從文章返回首頁會盡量恢復當次順序、篩選、已載入批數及捲動位置。此功能依賴瀏覽器會話儲存與圖片尺寸，若禁用儲存或更換裝置，不保證完全一致。
- 正式文章底部隨機顯示最多 6 篇其他有封面的正式文章（圖片 + 標題），不推薦當前文章，也不重複；停用 JavaScript 時，靜態頁仍提供可讀取的正文、照片、來源與固定推薦連結。
- 無封面館藏仍可從「其他館藏」及數位博物館閱讀。既有多張照片滑動、搜尋、浮世雜誌、地圖共享同一份館藏資料。

## 獨立網址與搜尋

每篇文章生成 `records/館藏代號/index.html`，在線上可使用更短的 `/records/館藏代號/`。例如：

- 新網址：https://jason910703-gif.github.io/toutoukiyo1895.github.io/records/record-mxr0i9bo/ （南京豆行商）
- 舊網址：https://jason910703-gif.github.io/toutoukiyo1895.github.io/#record/record-mxr0i9bo

既有 Hash 連結仍會顯示文章。網站在文章底部及各列表使用有對應生成頁的獨立網址；如果尚未生成新文章頁，則暫用舊 Hash 網址，以避免新增文章出現 404。已刪除文章保留 noindex 說明頁，不列入 sitemap。

每篇 HTML 包含正文、照片及來源、獨立 title、canonical、description、Open Graph 與結構化資料；不執行 JS 亦可取得正文。sitemap.xml 可提交至 Google Search Console（可被獨立索引不等於搜尋引擎保證收錄）。

## 給未來維護者

- 唯一館藏資料是 `data/catalog.js`。不可手改已發布 id，也不要手改 `records/` 內自動生成的 HTML。
- `image` 為封面；`images` 可為既有字串陣列或 {src, credit, caption} 物件陣列，第一張為封面。舊格式相容。
- `issues.recordIds` 是雜誌目錄；`location` 為地圖點位。所有歷史內容仍只維護同一份館藏。
- `home-state.js` 管理首批、分批、欄數、返回與推薦排序；`site-build.js` 生成 HTML；`publish.js` 驗證和更新。
- 如果已安裝 Node.js，可以在網站資料夾的終端機執行以下指令（非日常編輯室必需）：

```powershell
node scripts/build.cjs
node scripts/build.cjs --check
node --test tests/v41.cjs
node tests/validate.cjs
```

- 第一行重新生成頁面；第二行檢查頁面及資料一致性；後兩行執行程式和資料測試。額外的 `node tests/smoke.cjs` 需安裝 Playwright 與 Chromium（或指定 CHROME）。
- 初次交付前已完成 17 項 Node 測試及最新 GitHub 檔案樹驗證；因測試環境缺少可執行的桌面瀏覽器，尚未完成真實瀏覽器的整合操作測試，建議按初次更新第 4 步先本機預覽。
