# 島都浮世｜GitHub Pages 網站
第一版可運作原型。三個入口：數位博物館（文章、照片）、浮世雜誌（主題選集）、時光地圖（由館藏座標產生點位）。初始資料全部是示範，不是已核實的研究成果。頁首歷史街景是 AI 示意插畫，不是原始照片。

## 第一次操作（Windows 電腦小白）
1. 解壓 ZIP，打開 toutoukiyo 資料夾。雙擊 index.html 可離線預覽，地圖網路底圖可能需上網。
2. 安裝 GitHub Desktop：https://desktop.github.com/ ，登入 GitHub。安裝 Cursor：https://cursor.com/ （可選，用於 Vibe Coding）。
3. GitHub Desktop 選 File → New repository。名稱填「你的GitHub帳號.github.io」（例如帳號若為 toutoukiyo1895，名稱便為 toutoukiyo1895.github.io）。Local Path 選你容易找到的資料夾。建立後記住其完整位置。
4. 將解壓後 toutoukiyo 內的全部檔案與資料夾（包括 .nojekyll）複製到剛建立的專案資料夾，不要多包一層。index.html 必須在 repo 根目錄。
5. 用 Cursor File → Open Folder 開啟該專案。推薦 Live Server 擴充功能；或用 Python（已安裝才需要）在該資料夾執行 python -m http.server 8000 後瀏覽 http://localhost:8000 。不用安裝任何 npm 套件。
6. GitHub Desktop 輸入 Summary「網站第一版」，Commit to main。點 Publish repository，免費 GitHub Pages 使用公開 repo 時取消 Keep this code private。確認所有上傳檔案可公開。
7. GitHub 網頁版 → Repository → Settings → Pages → Source「Deploy from a branch」→ Branch「main」及「/(root)」→ Save。等 Actions 顯示成功。
8. Settings → Pages 會提供網址；若 repo 名稱符合帳號.github.io，通常為 https://帳號.github.io/。一般專案 repo 網址則為 https://帳號.github.io/專案名稱/。
官方文件：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 日常更新：不必寫程式
雙擊 editor.html（或透過 localhost 預覽網站後開啟 editor.html）。
- 館藏編輯：選「新增」，填標題、分類、年代、摘要、正文、圖片與圖片來源、文獻。新增照片時選「照片」，可上傳 JPG、PNG、WebP；會壓縮成 WebP。
- 要加地圖點：填地名、十進位緯經度、精確度、考證依據。不確定則全部留空。
- 按「儲存此筆館藏到待發布資料」。這只是記憶體中的變更，還沒寫入檔案！
- 雜誌編輯：新增或選擇雜誌、填期號與專題，勾選館藏，可在翻閱順序欄調整館藏代號排序。按儲存雜誌。
- 頁首「寫入本機網站資料夾」：使用 Chrome/Edge 且瀏覽器支援目錄選擇時，選取有 index.html 和 data/catalog.js 的 repo 根目錄；確認瀏覽器寫入權限。圖片會寫入 assets/，資料寫入 catalog.js。
- 另一方式「下載更新檔 catalog.js」，用下載檔覆蓋 repo 中 data/catalog.js；此方式將新圖片嵌入資料檔，適合少量更新，長期建議第一種方式。
- 完成後重新整理 index.html 預覽，確認內容。GitHub Desktop → Commit to main → Push origin → 等待自動發布。
- 想正式使用時，先匯入正式內容，再按「清除示範館藏」（也會清除示範刊）。示範圖片在 assets 裡，若不再使用可請 Cursor 檢查引用後移除。
- 編輯室不會直接上傳 GitHub、不具備遠端後台登入功能。即使訪客開啟 editor.html，也只能修改自己的本機檔案或下載檔案。未儲存前關閉頁面會遺失變更。

## 三個頁面如何串聯
- data/catalog.js 的 records 是唯一館藏來源，id 也是文章網址的一部分（例如 #record/street-life）。修改正文會反映到全部引用。
- issues 中 recordIds 決定雜誌的收錄及次序，使用相同 id，不複製正文。封面可引用指定館藏（coverRecordId）；更換該館藏圖片時封面亦同步變更。
- location 包含 name、lat、lng、precision、source；有座標才生成地圖點。底圖為 Leaflet + OpenStreetMap，需要網路，無法載入時會呈現非按比例點位示意。原型未附經地理校正的歷史底圖。
- 可在 data/catalog.js 新增 mapOverlay：{ "image":"assets/historical-map.webp", "bounds":[[南緯度,西經度],[北緯度,東經度]], "credit":"圖資來源及授權" }。必須先校正與核實授權；本設定只適用已可按矩形邊界對齊的圖資。
- 本站使用 hash 路由，無須伺服器路由設定，直接支援 GitHub Pages 路徑。未來若有 SEO 需求，建議改為獨立文章靜態 HTML 生成，保留原 id 與轉址。

## 可直接貼到 Cursor 的指令
「先閱讀 AGENTS.md 與 README.md。不要重寫網站。請新增以下館藏，保持原文不變，分類為交通與通信，圖片檔名為 assets/xxx.webp。史料、來源、年代、點位以我提供的為準，不足留白。更新 data/catalog.js 並檢查首頁、館藏、搜尋與地圖，告知我修改的檔案，不要自行 push。」
「請建立一期浮世雜誌『消失的臺北花街』，按照我提供的順序引用既有館藏 id，使用原圖像並保留圖片來源。不要複製或改寫文章原文。」

## 回復舊版本
GitHub Desktop 的 History 找到造成問題的 Commit，使用 Revert Changes in Commit，確認後 Push。較大的改動請先 Commit 正常版本或建立測試分支。

## 檔案
index.html：網站入口；style.css：視覺排版；app.js：訪客互動；data/catalog.js：唯一館藏、雜誌及地圖資料；editor.html、editor.js：管理工具；assets：圖像；AGENTS.md：AI 合作規範；.nojekyll：GitHub Pages 靜態設定。

## 圖像
assets/taihoku.webp：AI 生成之歷史風格示意插畫，以 1930 年代臺北風格街景、拱廊、行人與山景為主題；不是可引用的歷史史料。正式照片由管理者提供及核對典藏出處與授權。
