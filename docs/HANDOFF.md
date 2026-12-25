# BatchPix 專案交接

## 目標與使用情境
- **BatchPix（本機百張圖極速壓縮與裁切盒）**：免登入、零上傳、無 20 張上限的純前端批次圖片處理工具。
- 目標對象：電商賣家、社群小編、攝影師與一般使用者；桌機（1280px+）與手機（390px+）雙端皆可順暢操作。
- 參考來源：設計規格書 `09-batchpix.md` 與互動原型 `09-batchpix.html`（已移除原型專用的「← 總覽看板」連結並升級為 `webapp-kit` 正式結構）。

## 使用者已確認的偏好、專案例外及原因
- **2026-12-25 `v002 · Beta` 授權微調**：使用者授權依專業判斷直接落實上一輪高價值建議（跳過需實體手機項目），已完成：
  1. Lightbox **單張壓縮前後 Before/After 拉桿比較**（像素對齊雙 `<canvas>` + `clip-path` + `<input type="range">` 支援滑鼠／觸控／鍵盤左右鍵）。
  2. **批次重新命名規則**（`4. 批次重新命名` 預設收合，開啟後可設前綴與起始流水號，依原佇列順序補零 3 碼並過濾非法字元，含即時檔名預覽）。
  3. **自訂浮水印文字顏色／字級**（3 組預設色塊 + 自訂色盤 + 50–180% 字級拉桿，深色文字自動切換半透明白底膠囊確保可讀性）。
  4. **補齊完整 18 語系 UI 文案**（補齊其餘 16 語系與 `moreApps`，含阿語 RTL 版面）。
- **轉正評估結論**：維持 **`v002 · Beta`（暫不轉正）**。雖已完成 18 語系與上述功能打磨，但實體 iPhone Safari / Android Chrome 百張 4K 壓力測試與跨平台中文檔名 ZIP 解壓驗證尚未進行，保留 `Beta` 標記更誠實。
- **R042 離線單檔例外**：`offline.html` 與 `history/*.html` 僅放行問號底部的單一公開目錄連結（`https://peterkuo.github.io/webApps/`），其餘 `href=`／`src=` 一律封鎖。
- **R053 分享歸類**：屬「成果／戰績型」工具，壓縮完成後於深黑瘦身戰績條顯示「分享戰績」。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、工業極速橘白風格、Canvas 壓縮／裁切／浮水印引擎（含顏色、智慧對比膠囊、字級）、批次重新命名（前綴／流水號／字元清洗）、併發 3 張管線（可停止）、純 JS PKZIP/CRC32 打包器（UTF-8 `0x0800` flag + MS-DOS 時間戳 + 檔名去重）、Lightbox 與 Before/After 拉桿比較、6 張本機即時生成範例圖（真實 PNG/JPEG Blob）。
- `locales.js`：完整 **18 語系**共用框架 + BatchPix 專屬文案（每語系 127 鍵，含阿語 RTL）。
- `version.js`：`const RELEASE = 'v002';`
- `history/index.json` / `history/v001.html`：已自 `0bbbdb3`（`v001`）封存並通過隔離與 CSP 檢查。
- `sw.js` / `site.js` / `download.js` / `versions.js` / `manifest.webmanifest`：瀏覽器自動查版與主畫面手動更新快取隔離、GoatCounter（`/batch-pix/`）、`Ctrl+S`/`⌘S` 離線單檔下載、版本歷史。
- `localStorage` 鍵：`batch-pix.language`（手動語系）、`batch-pix.settings`（輸出格式、畫質、最長邊、比例、浮水印文字／角落／透明度／顏色／字級、批次命名開關／前綴／起始流水號）。不含任何圖片或個資。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/icons.mjs` 產生原創電光橘閃電圖示（180 / 192 / 512 PNG）。
- `node tools/prepare-preview.mjs` 同步版號並打包 `offline.html`（已通過 `verify.mjs` 完整性、無外部依賴、MIT 全文與 `history.mjs` 封存測試）。
- 授權：MIT License（TaiOne）；無外部 CDN 或第三方套件。詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25（v002 施工前查核）：執行 `webapp-kit` `check.mjs batch-pix`（規則雜湊 `b580bef6604c`）、`dispatch.mjs inbox batch-pix`（`App not enrolled`）、`audit.mjs changes batch-pix`（`App not enrolled`），保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 快照。
- 共通規範確認：無重複 `id`、無硬編碼根路徑、頂部安全區 `calc(env(safe-area-inset-top, 0px) + var(--top-gap))`、`#language` 防截字（桌機 148px `nowrap`）、`v002 · Beta by TaiOne` 純文字不可點擊署名、問號 R034 分段粗體（7 個 `<strong>`）、R042 底部公開目錄連結、R053 分享按鈕、GoatCounter `/batch-pix/`、18 語系完整在地化、`history/v001.html` 封存隔離。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 測試清單（`webapp-kit/catalog.local`）：**已刷新 `v002`**（`http://192.168.1.25:4417/batch-pix/`，顯示名稱 `批次壓縮裁切盒 BatchPix`，`live.status` 為 `未能核對` 因本機 `*.github.io` 連線逾時）。
- GitHub 公開目錄（`peterkuo/webApps`）：目前仍停在 `v001`（`webApps v111`，`33b277c`，`app45` / `summary45` / `data-beta`）。**`v002` 待同步**：因本輪有多個平行專案共用排隊持有 `webApps` 鎖，且本機環境對 `*.github.io` 連線逾時（`public-directory.mjs` 線上 HTTP 核對無法通過），待 `webApps` 鎖釋放且可連通 `*.github.io` 時，從 `webapp-kit` 執行 `node tools/publish-app.mjs batch-pix --sync` 即可自動將 `app45` 版號更新為 `v002`。
- 主站 Sitemap 同步（`R044 sitemap-sync.mjs`）：維持 `state: "pending"`（`.coordination.local/sitemap-webApps.json`），待網路正常後於乾淨 `webApps` `main` 重跑 `node tools/publish.mjs` 補同步。

## 本機預覽、測試、建置及發布指令
```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
# 發布同步（於 webapp-kit 目錄）：
node tools/publish-app.mjs batch-pix --publish
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/batch-pix`（公開，分支 `main`）
- Pages 來源：`main` 根目錄（`/`，`https_enforced: true`）
- 正式網址：`https://peterkuo.github.io/batch-pix/`
- 發布狀態：`v002 · Beta` 提交 **`5b2c032fa7be9116b611a732199a1d2d7adcebef`**（含 `history/v001.html` 封存）已推送 `origin/main`；GitHub Pages API 部署 **`8834168840`** 狀態為 **`success`（`built`）**（`2026-12-25T01:42:43Z`，`https://github.com/peterkuo/batch-pix/actions/runs/51703622055/job/159830775999`）。本機環境對 `*.github.io` HTTP 連線逾時（`The operation has timed out.`），故尚未在本機實抓 `version.js`。

## 如何查核線上版本與本機待發布內容
- 正式站上線後執行 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main` 比對雜湊，並以 `https://peterkuo.github.io/batch-pix/version.js` 核對 `v002`、`https://peterkuo.github.io/batch-pix/history/v001.html` 核對歷史封存。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`site.js` 已設定固定路徑 `/batch-pix/`、標題 `batch-pix`（僅正式站連線時送出，不含任何私人參數）。
- Google Search Console：未個別設定；待公開目錄 `webApps` 與主站 Sitemap 流程同步。

## 已測項目與結果、實機待測項目
- `node --check *.js`：**全部通過**（`app.js`, `download.js`, `locales.js`, `site.js`, `sw.js`, `version.js`, `versions.js`）。
- `node --test tools/verify.mjs`：**20/20 PASS**（新增 18 語系翻譯完整性／佔位符／R034 粗體檢查，以及 `v002` 控制項唯一 ID 檢查；含 `history/v001.html` 封存隔離驗證）。
- 無頭 Edge CDP 煙霧測試：**34/34 PASS**：
  - 桌面 `1280×800`：`v002 · Beta by TaiOne`、無水平溢位（`1265/1265`）、主按鈕 `50px`、`#language` `148px nowrap`、`#renameFields` 預設收合。
  - 多語系與 RTL：`zh-TW`/`ja`/`ko`/`de`/`ru`/`ar`（RTL）/`hi`/`bn`/`th`/`en` 皆零溢位；`?` 說明頁 R034（7 個 `<strong>`）與 R042 `moreApps` 連結正確。
  - 浮水印自訂：深黑 `#111827` 自動切換白底膠囊 `rgba(255, 255, 255, 0.68)`、字級 `140%`、自訂色盤 `#22c55e` 啟用 `.active`。
  - 批次重新命名：`shop/item 2026` + 起始 `7` 即時預覽清洗為 `→ shopitem-2026-007.webp`，實測下載檔名為 `shopitem-2026-007.webp`。
  - 批次壓縮與 Before/After 比較：6 張範例圖實測 `6.67 MB → 205 KB（瘦身 -97%！）`、ZIP 打包成功、Lightbox 雙層 `<canvas>` 像素對齊（`720x900`）、拉桿 `25%` 即時更新、`ArrowLeft` 焦點在拉桿時不誤切圖、`Escape` 關閉、改參數 dirty reset、`localStorage` 重整還原、清空與重置範例。
  - 手機 `390×844`：`en`/`zh-TW`/`ar`/`de`/`ru` 零溢位（`390/390`）、主按鈕 `50px`、展開 Before/After 彈窗零溢位（`cardW=354`）。
  - `offline.html` 直接開啟（`file://`）：`v002`、6 張範例圖與所有新控制項正常、`#moreApps` 存在、`#update` 隱藏。
  - 全程 `0` `console.error`、`0` `pageerror`、`0` 失敗請求。
- **實機待測**：iPhone Safari（實機觸控拖曳 Before/After 拉桿、加入主畫面、獨立版手動更新、100+ 張 4K 大圖記憶體與 Canvas 上限）、Android Chrome（安裝捷徑與大量圖檔批次下載 ZIP）、實際解壓縮含中文檔名之 ZIP 於 Windows/macOS 檔案總管。

## 已知限制與下一步
1. **待同步 `webApps` 公開目錄（`v001 → v002`）與 `R044 sitemap-sync`**：待 `webApps` 鎖空閒且本機可連通 `*.github.io` 時，從 `webapp-kit` 執行 `node tools/publish-app.mjs batch-pix --sync`；並於可連通 `*.github.io` 時在 `webApps` 補跑 `node tools/publish.mjs` 完成 `R044`。
2. **Beta 轉正條件**：請使用者實開 `https://peterkuo.github.io/batch-pix/` 確認線上 `v002 · Beta` 與 `history/v001.html`，完成 iPhone/Android 100+ 張 4K 實機壓力測試與跨平台中文檔名 ZIP 解壓驗證後，再評估移除 `Beta` 標記轉正。
