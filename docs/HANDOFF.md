# BatchPix 專案交接

## 目標與使用情境
- **BatchPix（本機百張圖極速壓縮與裁切盒）**：免登入、零上傳、無 20 張上限的純前端批次圖片處理工具。
- 目標對象：電商賣家、社群小編、攝影師與一般使用者；桌機（1280px+）與手機（390px+）雙端皆可順暢操作。
- 參考來源：設計規格書 `09-batchpix.md` 與互動原型 `09-batchpix.html`（已移除原型專用的「← 總覽看板」連結並升級為 `webapp-kit` 正式結構）。

## 使用者已確認的偏好、專案例外及原因
- 本次為使用者全權授權一條龍建置與試作首發，標記為 **`v001 · Beta`**（頁首低調顯示 `v001 · Beta by TaiOne`，公開清單 `webApps` 需加上 `data-beta`）。
- **Beta 語系策略**：`tools/directory-names.json` 完整填入 18 語系名稱；`locales.js` 保留完整 18 語系共用框架文字，BatchPix 專屬 UI 優先完整實作 **繁體中文（台灣）＋英文**，其餘 16 語系暫以英文備援，待轉正前補齊。
- **R042 離線單檔例外**：`offline.html` 與 `history/*.html` 僅放行問號底部的單一公開目錄連結（`https://peterkuo.github.io/webApps/`），其餘 `href=`／`src=` 一律封鎖。
- **R053 分享歸類**：屬「成果／戰績型」工具，壓縮完成後於深黑瘦身戰績條顯示「分享戰績」。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、工業極速橘白風格、Canvas 壓縮／裁切／浮水印引擎、併發 3 張管線（可停止）、純 JS PKZIP/CRC32 打包器（UTF-8 `0x0800` flag + MS-DOS 時間戳 + 檔名去重）、Lightbox 預覽、6 張本機即時生成範例圖（真實 PNG/JPEG Blob）。
- `locales.js`：18 語系共用框架 + `zh-TW`/`en` BatchPix 專屬文案。
- `version.js`：`const RELEASE = 'v001';`
- `sw.js` / `site.js` / `download.js` / `versions.js` / `manifest.webmanifest`：瀏覽器自動查版與主畫面手動更新快取隔離、GoatCounter（`/batch-pix/`）、`Ctrl+S`/`⌘S` 離線單檔下載、版本歷史。
- `localStorage` 鍵：`batch-pix.language`（手動語系）、`batch-pix.settings`（輸出格式、畫質、最長邊、比例、浮水印設定）。不含任何圖片或個資。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/icons.mjs` 產生原創電光橘閃電圖示（180 / 192 / 512 PNG）。
- `node tools/prepare-preview.mjs` 同步版號並打包 `offline.html`（已通過 `verify.mjs` 完整性、無外部依賴、MIT 全文與 `history.mjs` 封存測試）。
- 授權：MIT License（TaiOne）；無外部 CDN 或第三方套件。詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25：新建自最新版 `webapp-kit/template`，保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 快照。
- 共通規範確認：無重複 `id`、無硬編碼根路徑、頂部安全區 `calc(env(safe-area-inset-top, 0px) + var(--top-gap))`、`#language` 防截字（桌機 148px / 手機 139px, `nowrap`）、`v001 · Beta by TaiOne` 純文字不可點擊署名、問號 R034 分段粗體、R042 底部公開目錄連結、R053 分享按鈕、GoatCounter `/batch-pix/`。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 測試清單（`webapp-kit/catalog.local`）：已登記 `batch-pix` → `批次壓縮裁切盒 BatchPix`，並刷新 `http://127.0.0.1:4417/`。
- GitHub 公開目錄（`peterkuo/webApps`）：待 `peterkuo/batch-pix` 建庫與 Pages 部署完成後同步（預計新增 `app45` / `summary45` / `searchTerms["batch-pix"]` / `about/batch-pix/` / `about/zh-tw/batch-pix/` / `data-beta` / `directory-view.js` 分類 / `sitemap.xml` 與 `verify.mjs` 數量更新）。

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
- 目標儲存庫：`https://github.com/peterkuo/batch-pix`（公開，分支 `main`）
- 目標 Pages 來源：`main` 根目錄（`/`）
- 目標正式網址：`https://peterkuo.github.io/batch-pix/`
- 當前狀態：本機已建立獨立 Git 儲存庫並提交（`v001`）；首次 `gh repo create` 遇到 GitHub 次要速率限制（`You have created too many repositories, too quickly. Please try again later.`），尚未建立遠端儲存庫與 Pages，將於冷卻後重試。

## 如何查核線上版本與本機待發布內容
- 正式站上線後執行 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main` 比對雜湊，並以 `https://peterkuo.github.io/batch-pix/version.js` 核對 `v001`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`site.js` 已設定固定路徑 `/batch-pix/`、標題 `batch-pix`（僅正式站連線時送出，不含任何私人參數）。目前尚未部署至正式站，故尚未產生線上請求。
- Google Search Console：未個別設定；待加入公開目錄 `webApps` 後由主站 Sitemap 流程同步。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**18/18 PASS**（含 18 語系結構、離線單檔完整性、快取隔離、手動更新、GoatCounter 模擬、history 封存安全檢查、directory-names 18 語系驗證）。
- 無頭 Edge CDP 煙霧測試：**32/32 PASS**：
  - 全部 `.js` 語法檢查通過、無重複 `id`、無硬編碼根路徑、無外部 CDN。
  - 桌面 `1280×800`：6 張真實範例圖載入（`6.67 MB`）、無水平溢位（`1265/1265`）、主按鈕高度 `50px`、`#language` `148px nowrap`、頁首顯示 `v001 · Beta by TaiOne`。
  - 互動流程：切換繁中、`?` 說明頁 R034 粗體（7 個 `<strong>`）與 R042 `moreApps` 連結、裁切 `4:5`、WebP `75%`、浮水印 `@TaiOneTest`、真實批次壓縮完成（`6.67 MB → 213 KB`，`瘦身 -97%！`）、ZIP 下載觸發、Lightbox 預覽與方向鍵切換（`768×960`）、改參數後自動 dirty reset、`localStorage` 重整還原、清空與重置範例。
  - 手機 `390×844`：無水平溢位（`390/390`）、主按鈕可見且免捲動觸及（`top=753, h=50`）、`#language` `139px`。
  - `offline.html` 直接開啟：6 張範例圖正常、`v001`、`moreApps` 連結存在、`#update` 已隱藏。
  - 全程 `0` `console.error`、`0` `pageerror`、`0` 失敗請求。
- **實機待測**：iPhone Safari（實機觸控、加入主畫面、獨立版手動更新、100+ 張 4K 大圖記憶體與 Canvas 上限）、Android Chrome（安裝捷徑與大量圖檔批次下載 ZIP）、實際解壓縮含中文檔名之 ZIP 於 Windows/macOS 檔案總管。

## 已知限制與下一步
1. GitHub 建庫暫遇 `createRepository` 次要速率限制，冷卻後需建立 `peterkuo/batch-pix`、推送 `main`、啟用 Pages、同步 `webApps` 與 Local 清單。
2. Beta 轉正前建議補齊其餘 16 語系專屬 UI 文案、加入 100+ 張實機壓力測試與 `about/` 說明頁。
