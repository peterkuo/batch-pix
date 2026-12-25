# BatchPix 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `batch-pix` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 提供免登入、零上傳、無 20 張上限的純前端百張圖批次壓縮、社群比例裁切、浮水印與 ZIP 打包工具，保護隱私並取代會限制張數或要求上傳雲端的線上服務。

### 🏛️ 不可動憲法原則
- 100% 本機瀏覽器運算，絕不上傳任何圖片至外部伺服器，無 20 張上限。
- 零外部 CDN、零廣告、零追蹤圖片與檔名；所有圖示與範例圖均為本機生成。
- 壓縮前後數據必須為真實量測之 Blob 位元組數；變大時誠實顯示 `+X%`。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`：「全面升級最新規範（含 `2026-12-25 09:52` `webapp-kit` 新規 `d6540e5`）、再打磨既有 UI/互動」（R2 全權委任，明確保留 `Beta` 標記不擅自轉正）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 用白話記錄平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-25`｜iOS Safari Canvas 像素上限｜行動版 Safari 單張 Canvas 超過約 16.7 MP 容易輸出失敗或白圖；目前預設最長邊 `1920 px` 並於原尺寸模式加 `16 MP` 安全上限與降階重試｜未來可評估 WebCodecs 或分段 worker，但需實機驗證。
- `2026-12-25`｜純 JS ZIP Store 模式｜圖片（WebP/JPEG/PNG）本身已壓縮，採無壓縮 Store 模式 + CRC32 + UTF-8 flag (`0x0800`) 體積差異微乎其微且零套件依賴、打包極快｜若日後支援 RAW/BMP 等未壓縮格式，才需考慮 DEFLATE。
- `2026-12-25`｜輸出變大誠實警示｜無損 PNG 或高畫質 JPEG 經 Canvas 重編碼後，體積可能大於原檔；界面誠實顯示 `+X%` 而非隱藏｜使用者可改選 WebP 或調低畫質。
- `2026-12-25`｜`offline.html` 不自動更新｜單檔離線版永不連網查版（連網亦同），更新需重新下載；主畫面安裝版亦須於「?」手動按檢查更新｜避免覆蓋正在處理中的圖檔佇列。
- `2026-12-25`｜`localStorage` 僅存偏好｜`batch-pix.settings`（`schemaVersion: 2`）與 `batch-pix.language` 絕不存任何圖片或個資，損毀 JSON 自動降級不白屏。
- `2026-12-25`｜為何維持 `Beta`｜功能與 18 語系皆已到位，但尚未完成實體 iPhone/Android 百張 4K 壓力測試與跨平台中文檔名 ZIP 解壓驗證，保留 `Beta` 更誠實。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜R053 分享雙軌並存｜「?」說明頁頂端新增 `#helpShare`（分享乾淨正式網址，複製提示 `1.8s` 不擠動版面，守住主頁 80/20 極簡），同時保留壓縮完成後深黑戰績條的 `#btnShareResult`（分享壓縮戰績）。
- `2026-12-25`｜R2 防禦性前端與無障礙｜新增全域 `window.error`/`unhandledrejection` 低調逃生列（重設設定／`history.go(0)` 重載）、`schemaVersion: 2` 設定遷移、共用 Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）、WCAG AA 深橘與靜音灰對比強化（`#C2410C`、`#52525B`）、Open Graph 與 `.github/workflows/verify.yml` + `tools/smoke.mjs`。
- `2026-12-25`｜清空佇列非阻塞 Undo｜按下清空立即切換空狀態並在 Toast 提供 `5s`「復原」按鈕（`pendingClear` 逾時或新操作／離開頁面時即釋放 `objectURL`），避免 `window.confirm` 干擾且保護大量原圖不誤刪。
- `2026-12-25`｜滑桿即時原地更新｜`wmOpacity`、`wmSize`、`wmColor` 與 `qualitySlider` 在佇列皆為 `ready` 時原地更新 CSS／預估文字，避免拖曳時重建 `<img>` 造成閃爍。
- `2026-12-25`｜Before/After 比較架構｜僅於 `outBlob` 存在時於 Lightbox 啟用雙層對齊 `<canvas>` + `clip-path` + `<input type="range">`；焦點在拉桿時攔截左右鍵防誤切圖，開啟移焦至關閉鈕、關閉還原焦點。
- `2026-12-25`｜批次命名預設收合（80/20）｜`4. 批次重新命名` 預設收合；開啟時依原佇列索引（非併發完成順序）補零 3 碼並過濾非法字元。
- `2026-12-25`｜併發與 iOS 防呆｜併發 3 張管線 + 停止按鈕，預設 `1920 px` 最長邊，原尺寸模式內建 `16 MP` 安全上限與降階重試。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`history.mjs` / `verify.mjs` 嚴格正則限制｜`offline.html` 不可含 `location.reload`、`href=`、`src=`、`fetch(` 或裸 `localStorage`（僅允許 `getItem/setItem/removeItem`）；逃生列重載改用 `window.history.go(0)`，縮圖以 DOM API 賦值，R042 僅精準放行 `#moreApps` 單一連結。
- `2026-12-25`｜WCAG AA 對比與 `--tap-min` 視覺平衡｜白字配亮橘 `#F97316` 僅 2.8:1，改用 `#C2410C` 達 5.18:1；小尺寸刪除鈕／色票／開關改用透明熱區（`::before`／`::after`）維持視覺俐落且觸控目標達 `≥ 44×44px`。
- `2026-12-25`｜浮水印深色文字可讀性｜亮度 `< 0.45` 自動切換半透明白底膠囊，淺色維持黑底膠囊。
- `2026-12-25`｜多語系 `verify.mjs` 粗體檢查｜精準鎖定 `helpIntro`/`helpFormats`/`helpMemory`/`helpPrivacy`，避免誤抓按鈕 `help`。
- `2026-12-25`｜`compare-range` 鍵盤焦點不可見｜`opacity: 0` 拉桿改以 `.compare-stage:has(.compare-range:focus-visible) .compare-handle` 顯示橘色外框。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜`v003 · Beta` R2 升級收尾｜完成四層知識庫、R053 說明頁頂端分享、OG、Design Tokens、WCAG AA、44px 觸控、`schemaVersion: 2`、全域錯誤逃生列、清空 Undo、原地滑桿更新、`?` 快捷鍵、`.github/workflows/verify.yml` + `tools/smoke.mjs`、封存 `history/v002.html`；`webApps` 公開清單留待協調者批次同步。
