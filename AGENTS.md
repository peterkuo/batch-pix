# BatchPix 專案規則

此為獨立的 GitHub Pages 靜態 Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置 `offline.html`，再跑 `node --test tools/verify.mjs`。使用 `node tools/preview.mjs` 預覽。
- 版號格式維持小寫 `v` 加至少三位數（`v001`、`v002`…）。目前為試作版 **`v003 · Beta`**（頁首低調顯示，公開清單加上 `data-beta` 標記；待完成實體 iPhone/Android 百張 4K 壓力測試與跨平台中文檔名 ZIP 解壓驗證後再評估轉正）。
- 發布時在乾淨 `main` 上從共用庫執行 `node tools/publish-app.mjs batch-pix --publish`（或本庫 `node tools/publish.mjs` 並同步 `webApps` 與 Local 清單）。

## 本專案特有需求

- **100% 本機離線運算（零上傳、無 20 張上限）**：所有圖片壓縮、裁切、浮水印與 ZIP 打包（純 JS Store 模式 PKZIP + CRC32 + UTF-8 檔名）均在瀏覽器端完成，不依賴外部 CDN 或雲端 API。
- **記憶體與 iOS Safari 防呆**：採併發 3 張的管線並提供「停止」按鈕；預設輸出最長邊 `1920 px`，並在「原尺寸」模式加上 `16 MP` 安全像素上限與降階重試，避免超過 iOS Safari Canvas 限制。
- **真實檔案體積**：內建 6 張範例圖由本機 Canvas 即時生成真實 PNG/JPEG Blob，壓縮前與壓縮後的位元組數皆為實際量測值；若輸出反而變大（例如 PNG／高畫質 JPEG），誠實顯示 `+X%`。
- **完整 18 語系 UI 文案**：`tools/directory-names.json` 與 `locales.js` 均已完整補齊 18 語系（含阿語 RTL 版面）；仍保留 `Beta` 標記待實機壓力測試完成後轉正。
- **R042 離線單檔例外**：`offline.html` 與 `history/*.html` 僅放行問號底部的單一公開目錄連結（`https://peterkuo.github.io/webApps/`），其餘所有 `href=`／`src=` 均維持嚴格封鎖。
- **R053 分享按鈕歸類**：說明頁（`?`）頂端提供 `#helpShare` 分享乾淨正式網址（守住主頁 80/20 極簡），並保留壓縮完成後深黑瘦身戰績條的「分享戰績」按鈕（均優先 Web Share API，降級剪貼簿複製／手動提示，Toast `1.8s` 不擠動版面）。
