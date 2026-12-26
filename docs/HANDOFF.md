# BatchPix 專案交接

## 目標與使用情境
- **BatchPix（本機百張圖極速壓縮與裁切盒）**：免登入、零上傳、無 20 張上限的純前端批次圖片處理工具。
- 目標對象：電商賣家、社群小編、攝影師與一般使用者；桌機（1280px+）與手機（390px+）雙端皆可順暢操作。
- 目前版本：**`v005`**（已於 `v004` 轉正畢業並補上回饋連結；`v005` 完成 `docs/REVIEW.md` Top 3 與關鍵 Bug 修繕）。

## 使用者已確認的偏好、專案例外及原因
- **2026-12-26 `v005` 評審團 Top 3 與關鍵 Bug 修繕**（對齊 `docs/REVIEW.md` 與 `R098`/`R099`/`R100`）：
  1. **預設關閉並摺疊浮水印 + 真圖自動清範例圖**：`#wmToggle` 改為預設不勾選、`#wmFields` 預設摺疊、`#wmText` 改用 `placeholder` 不寫死 `@MyShop`；`handleFiles()` 加入任何真實圖片時自動清除並釋放所有 `isDemo` 範例圖，徹底杜絕假圖混入 ZIP。
  2. **手機首屏與拇指動線修正 + 清理巢狀按鈕與 Emoji**：手機版（`<= 960px`）取消 `.panel { order: -1; }` 讓上傳區與圖片佇列優先於首屏，並新增底部固定單一拇指操作列 `.mobile-cta-bar`（壓縮／停止／下載 ZIP 動態切換）；將 `#dropzone` 的 `role="button"` 移至純文字資訊區 `#dropzoneTrigger` 消除巢狀互動元素，並移除 `#emptyState` 重複按鈕；以單色細線 SVG 取代 `⚡`/`📦` emoji，同步更新全部 18 語系去除 `Canvas` / `iOS Safe` / `Smart center crop` 等工程詞與過度承諾文案。
  3. **縮圖快取＋按需解碼記憶體瘦身**：匯入檔案與範例圖改為只保存輕量 `File`/`Blob` 參照與 360px 降採樣縮圖 URL（`loading="lazy"`）並立即釋放原圖點陣圖；僅在 `runBatch()` 併發 3 張處理或打開 `#previewModal` 時透過 `decodeBlob()` 按需解碼並於 `finally` 立即釋放。
  4. **R098 Top Layer Toast**：`#toast` 加上 `popover="manual"` 與 `showPopover()`/`hidePopover()` 降級相容，確保不被 `<dialog>` 遮罩覆蓋。
- **2026-12-25 `v003 · Beta` R2 規範全面升級與 UI 打磨**（對齊 `webapp-kit` `d6540e5`）：
  1. **四層 `docs/KNOWLEDGE.md`**：對齊範本四層結構（願景／憲法／真人原話 → 技術真相 → 關鍵決策與踩坑 → 近期收件區），≤ 150 行。
  2. **防禦性前端**：`batch-pix.settings` 加入 `schemaVersion: 2` 向下相容遷移與損毀 JSON 安全降級；加入全域 `window.error` / `unhandledrejection` 逃生出口（`#errorBanner` +「重設設定」／`history.go(0)`「重新載入」）；維持零外部 CDN。
  3. **系列一致性、WCAG AA 與微互動打磨**：對齊 `--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`；強化白字橘底（`#C2410C` ≥ 5.18:1）與靜音文字（`#52525B`）對比度；所有可見主互動元件達 `≥ 44×44px`（小圓刪除鈕、色票與開關採透明熱區擴張）；補齊 `.compare-stage:has(.compare-range:focus-visible)` 與 `aria-pressed`；`prefers-reduced-motion: reduce` 完整停用動畫與平滑捲動；Toast 預設 `1800ms` 自動淡出且不擠動版面；新增 `?` 開說明與說明彈窗點擊背景關閉、預覽彈窗焦點移動與還原、清空佇列 `5s` 非阻塞 Undo Toast、滑桿拖曳原地更新免重繪 `<img>`。
  4. **Open Graph 與 R053 分享鍵**：補齊 `og:type`/`og:title`/`og:description`/`og:url`/`og:image`；「?」說明頁頂端新增 `#helpShare`（優先 Web Share API，降級複製乾淨正式網址 `https://peterkuo.github.io/batch-pix/` + `1.8s` Toast），並保留壓縮完成後深黑戰績條的 `#btnShareResult`。
  5. **完整 18 語系翻譯**：新增 `shareApp`/`shareAppText`/`toastCopiedLink`/`btnUndo`/`errorTitle`/`errorReset`/`errorReload` 共 7 鍵於全部 18 語系。
  6. **GitHub Actions CI**：新增 `.github/workflows/verify.yml` 與 `tools/smoke.mjs`（含 `node --check *.js`、`node --test tools/verify.mjs`、Playwright 桌機＋手機煙霧測試與正式站 post-deploy 檢查）。
  7. **封存舊版**：已將 `v002`（`5b2c032fa7be9116b611a732199a1d2d7adcebef`）封存至 `history/v002.html` 並更新 `history/index.json`。
- **R042 離線單檔例外**：`offline.html` 與 `history/*.html` 僅放行問號底部的單一公開目錄連結（`https://peterkuo.github.io/webApps/`），其餘 `href=`／`src=` 一律封鎖。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、Canvas 壓縮／裁切／浮水印引擎、批次重新命名、併發 3 張管線（可停止）、純 JS PKZIP/CRC32 打包器、Lightbox Before/After 拉桿比較、Undo 清空、全域錯誤逃生列、R053 `#helpShare`、6 張本機即時生成範例圖。
- `locales.js`：完整 **18 語系**共用框架 + BatchPix 專屬文案（每語系 134 鍵，含阿語 RTL）。
- `version.js`：`const RELEASE = 'v005';`
- `history/index.json`、`history/v002.html`、`history/v001.html`：皆已封存並通過 CSP、MIT 與儲存隔離驗證。
- `.github/workflows/verify.yml` / `tools/smoke.mjs` / `tools/verify.mjs`：CI 與本機自動化驗證。
- `localStorage` 鍵：`batch-pix.language`（手動語系）、`batch-pix.settings`（含 `schemaVersion: 2`，不含任何圖片或個資）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/icons.mjs` 產生原創電光橘閃電圖示（180 / 192 / 512 PNG）。
- `node tools/prepare-preview.mjs` 同步版號並打包 `offline.html`（已通過 `verify.mjs` 完整性、零外部依賴、MIT 全文、無 `location.reload` 與 `history.mjs` 封存隔離測試）。
- 授權：MIT License（TaiOne）；零外部 CDN 或第三方執行期套件。詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25（R2 升級）：依 `webapp-kit` `d6540e5` 升級四層知識庫、OG、共用 CSS Tokens、防禦性前端、`verify.yml` + `smoke.mjs` 與 R053 分享鍵（`help-top` 雙軌保留戰績分享）。未改動 `webapp-kit` 或其他專案。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- GitHub 公開目錄（`peterkuo/webApps`）：本輪依指示**未修改**，由協調者統一批次同步版號（目前公開清單停在 `v001`，待批次更新為 `v003` 並維持 `data-beta`）。
- 本機 `catalog.local` 與主站 Sitemap 同步（`R044`）：留待協調者批次處理。

## 本機預覽、測試、建置及發布指令
```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/batch-pix`（公開，分支 `main`）
- Pages 來源：`main` 根目錄（`/`，`https_enforced: true`）
- 正式網址：`https://peterkuo.github.io/batch-pix/`
- 發布狀態：`v003 · Beta` 將在本輪提交並推送 `origin/main`（觸發 GitHub Pages 與新加入的 `Verify Web App` CI）。

## 如何查核線上版本與本機待發布內容
- 線上核對：`https://peterkuo.github.io/batch-pix/version.js`（`v003`）、`https://peterkuo.github.io/batch-pix/history/v002.html`、`https://peterkuo.github.io/batch-pix/history/v001.html`，並檢視 GitHub Actions `Verify Web App` 執行結果。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`site.js` 設定固定路徑 `/batch-pix/`、標題 `batch-pix`（僅正式站連線時送出，排除一切私人參數與圖片）。

## 已測項目與結果、實機待測項目
- `node --check *.js`：**全部通過**。
- `node --test tools/verify.mjs`：**21/21 PASS**（新增 R2 OG/R053/Tokens/schemaVersion/錯誤逃生列驗證，並驗證 `history/v002.html` 與 `history/v001.html` 隔離）。
- 暫存無頭 Edge CDP 煙霧測試（測完已刪）：**30/30 PASS**：
  - 桌機 `1280×800`：`v003 · Beta by TaiOne`、零溢位（`1265/1280`）、OG 齊全、可見主互動元件全 ≥ `44px`、`?` 開啟說明與 `#helpShare` 置頂複製乾淨網址不擠動版面、`1.8s` Toast 自動淡出、拖曳浮水印原地更新不重建 `<img>`、清空佇列＋Undo 完整復原 6 張圖、批次壓縮 `-93%`、戰績分享正常、Before/After 彈窗開啟移焦與 `Esc` 關閉、7 語系（含阿語 RTL）零溢位、`schemaVersion: 2` 重整還原、損毀 JSON 安全降級、未捕獲 Promise 拒絕觸發 `#errorBanner` 並可重設恢復。
  - 手機 `390×844`：`en`/`zh-TW`/`ar`（RTL）零溢位、主按鍵 `50px`、說明頁 `#helpShare` 可見零溢位。
  - `offline.html`（`file://`）：`v003 · Beta by TaiOne`、6 張範例圖、`#helpShare` 與 `#moreApps` 存在、無 `#update`、零溢位。
  - 全程 `0` `console.error`、`0` `pageerror`、`0` 失敗請求。
- **實機待測**：iPhone Safari（實機觸控 Before/After 拉桿、加入主畫面、獨立版更新、100+ 張 4K 壓力測試）、Android Chrome（安裝捷徑與大量圖檔批次下載 ZIP）、跨平台中文檔名 ZIP 解壓。

## 已知限制與下一步
1. **待協調者批次同步 `webApps` 公開清單**（更新為 `v003`，保留 `data-beta`）。
2. **檢視 GitHub Actions 首次執行**：確認 `.github/workflows/verify.yml`（Playwright + post-deploy `--url` check）綠燈。
3. **Beta 轉正條件**：完成實體 iPhone/Android 100+ 張 4K 壓力測試與中文檔名 ZIP 解壓驗證後，再評估移除 `Beta` 標記轉正。
