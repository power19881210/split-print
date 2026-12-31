# A4 拼海報：開發交接說明

> 2026-12-31 改名：「分割列印小幫手」→「**A4 拼海報**」（v2.0.0），新圖示為森林墨綠底的夕陽四格（`logo.svg`）。repo、網址 `split-print`、appId、MSI UpgradeCode、專案副檔名 `.splitprint`、Release 檔名 `SplitPrint_v*` 都**刻意不改**，舊版才能直接升級、舊連結才不會壞。MSI 的 `spec.json` 有 `old_names`，安裝時會關掉舊程式並刪掉舊名稱的捷徑。

> 給接手開發的 AI 助理（ChatGPT／Codex 等）或工程師。請先讀完這份再動手。
> 介面與說明文字一律用**繁體中文**，跟使用者溝通也用繁體中文。

## 1. 這是什麼

把一張大圖、PDF（Windows 版還有 Word／Excel／PowerPoint）拆成多張 A4（或 A3、B4…）印出來，剪掉白邊、照位置黏起來，就是一張大海報。使用者是國小老師，以學校用途為主。

- 下載頁：https://power19881210.github.io/split-print/
- 網頁版：https://power19881210.github.io/split-print/online.html
- 使用指南：https://power19881210.github.io/split-print/guide.html
- Releases（Windows／Mac 安裝檔）：https://github.com/power19881210/split-print/releases
- 目前版本：**v2.0.0**（2026-12-31 改名 A4 拼海報、換新圖示；v1.9.0 新增「裁剪圖片」；v1.8 介面大改版：上方工具列＋左側步驟面板；v1.8.1 加印表機設定區與全部功能一覽）

## 2. 檔案結構

| 路徑 | 用途 | 可以直接改嗎 |
|---|---|---|
| `src/app.html` | **主程式原始碼**（單一 HTML，CSS＋JS 都在裡面） | ✅ 改這個 |
| `src/build.js` | 把 pdf-lib、pdf.js 內嵌進 app.html，輸出 `dist/index.html` | 少改 |
| `online.html` | 網頁版（**建置產物**，約 2 MB） | ❌ 不要手改，用建置產生 |
| `app/index.html` | 桌面版用的同一份建置產物 | ❌ 同上 |
| `app/main.js`、`app/preload.js` | Electron 桌面版（Windows／Mac） | ✅ |
| `app/package.json` | 版本號、electron-builder 打包設定 | ✅ |
| `app/build/icon.ico`、`app/build/icon.png`、`app/icon.png` | 程式圖示 | |
| `app/build/adhoc-sign.js` | Mac 臨時簽章（沒有 Apple 憑證時才能在 Apple 晶片執行） | 少改 |
| `.github/workflows/build.yml` | 推送後自動打包 Windows＋Mac 並發布 Release | 少改 |
| `index.html` | 下載頁（純手寫，會用 GitHub API 自動抓最新版下載連結） | ✅ |
| `guide.html`、`guide/*.jpg` | 使用指南與截圖 | ✅ |
| `logo.png`、`logo.svg` | Logo（藍底、四格拼成一幅畫） | |
| `robots.txt`、`sitemap.xml` | 搜尋引擎設定（**允許收錄**） | ✅ |

## 3. 建置網頁版（每次改 `src/app.html` 都要做）

在 repo 根目錄執行：

```bash
npm i --no-save pdf-lib@1.17.1 pdfjs-dist@3.11.174   # 只需要第一次
node src/build.js                                     # 產生 dist/index.html
cp dist/index.html online.html
cp dist/index.html app/index.html
```

- 函式庫版本固定：**pdf-lib 1.17.1、pdfjs-dist 3.11.174**（3.x 是 UMD 格式，4.x 以後是 ESM，build.js 不能用）。
- `node_modules/`、`dist/`、`app/dist/` 都在 .gitignore 裡，不要提交。
- build.js 會把 `</script` 轉義，並把字元 U+FFFD 換成 `�`（有些平台會拒收含 U+FFFD 的 HTML）。

## 4. 發布新版本

1. 改 `app/package.json` 的 `"version"`（例如 1.4.0 → 1.5.0）。
2. 改 `src/app.html` 裡的 `const VER='v2.0.0'` 和標題列 `<span class="ver" id="verTxt">v2.0.0</span>`。
3. 重新建置（第 3 節），提交並推送到 `main`。
4. 只要 `app/**` 或 `.github/workflows/**` 有變動，GitHub Actions 就會自動：
   - `build`（windows-latest）：用 electron-builder 產生 `SplitPrint_v{版本}_Setup.exe`（NSIS 安裝檔，**免系統管理員權限**、per-user）和 `SplitPrint_v{版本}_Portable.zip`。
   - `mac`（macos-latest，在 build 之後）：產生 `SplitPrint_v{版本}_Mac_arm64.dmg`、`_Mac_x64.dmg`。
   - 兩者都上傳到 tag `v{版本}` 的 Release。
5. 下載頁會自動抓最新 Release 的檔案，**不用改下載頁**。
6. **Windows 安裝檔改用 MSI（2026-12-22 起）**：Release 發布後，到 Actions 手動執行「打包 MSI 安裝檔」（`.github/workflows/msi.yml`，輸入 tag 例如 `v1.8.2`）。它會把 Setup.exe 裡的程式檔改包成 `SplitPrint_v{版本}_Setup.msi`（per-user、裝在原本的 `%LOCALAPPDATA%\Programs\split-print`），傳回同一個 Release。下載頁會優先給 .msi，沒有才給 .exe。打包腳本在 `tools/msi/`。

**注意：**
- 下載檔名一定要**英文**：GitHub Release 會把中文檔名吃掉。程式名稱、捷徑、畫面仍是中文。
- Mac 打包常因 `hdiutil detach` 失敗，workflow 已經分架構打包＋重試三次，別拿掉。
- 只改網頁（`online.html`、`index.html`、`guide.html`）不會觸發打包，GitHub Pages 1～2 分鐘就更新。

## 5. 主程式架構（`src/app.html`）

全部包在一個 IIFE 裡，沒有框架。

### 狀態
- `S`：全域狀態。`S.src` 是主要內容（`kind`: `'image'`｜`'pdf'`｜`'blank'`），`S.rot` 是旋轉（0～3，順時針 90° 為單位），`S.adj`＝主圖縮放與位移 `{k,dx,dy}`，`S.items`＝加上去的物件（文字 `type:'text'`、圖片 `type:'image'`），`S.sel`＝選取中（`'main'` 或物件 id），`S.fx`＝圖片效果（`none/gray/line/light`），`S.only`＝只印哪幾張（Set 或 null）。
- 版面一律用 **mm** 計算，畫到預覽時乘上縮放 `S.k`，輸出 PDF 時用 `MM = 72/25.4` 換成 pt。

### 版面計算
- `readOpts()` 讀介面上的設定 → `computeLayout(o)` → `S.layout`（`L`）。
- `L` 的重點欄位：`pw/ph` 紙張、`m` 白邊、`cw/ch` 可印範圍、`ov` 重疊、`sx/sy` 每張的步進、`cols/rows`、`ox/oy/w/h` 海報內容框（含留白）、`ix/iy/iw/ih` 主圖位置、`tiles[]`（每張紙：`i,j,x0,y0,label,empty`）。
- 位置標示：**字母＝列**（由上往下 A、B、C），**數字＝欄**（由左往右 1、2、3），例如 `B3`。

### 畫面與輸出
- 預覽：`draw()` → `drawContent(cx,L,o,pxmm)`；有兩種檢視（`S.view`：`'poster'` 拼好的樣子、`'sheets'` 逐張）。
- 輸出 PDF：`buildPdf()` → `renderPoster(out,F,tag)`，用 **pdf-lib**。PDF 來源用 `embedPage` 保留向量；圖片效果或相容模式時才轉成點陣圖。
- **PDF 裡的中文不能用 pdf-lib 內建字型**（Helvetica 只有英數）。所有中文（拼貼說明頁、拼圖答案頁、文字物件、邊界測試頁說明）都是先用 canvas 畫成圖片再放進 PDF。頁面上的位置標示只用英數（A1、`margin 8mm`）。
- `askGuideForOutput()`／`confirmOutput()`：**每次**匯出／另存／列印都會詢問要不要印拼貼說明頁，再顯示列印前確認。拼圖模式走自己的答案頁流程。

### 輸出管道 `deliver(bytes,name,print)`
1. 桌面版：`window.desktopBridge.savePdf / printPdf`。
2. 在 claude.ai 頁面裡：`window.claude.use('downloads')`（平台下載功能，別刪）。
3. 一般瀏覽器：`<a download>`；列印則用 `window.open` 開 PDF。
- `saveAsPdf()`：支援的瀏覽器用 `showSaveFilePicker` 讓使用者選位置，不支援就跳出檔名對話框。

### 介面（v1.8 起）
- **上方工具列** `.topbar`：開啟、儲存專案、復原／取消復原、檢視切換（`data-view`）、更多（`data-act="more"` → 檔案後台 `#back`）、列印、匯出 PDF。
- **左側步驟面板** `#panel`：五個 `.step`（`data-step` 1～5），點 `.step-hd` 展開／收起；`openStep(n)` 打開指定步驟，手機上一次只開一步。標題旁的摘要由 `setSums()` 更新。
  1. 紙張與大小（快速設定、紙張、方向、張數、**格子圖 `#miniMap`**、成品尺寸、自訂大小、省紙）
  2. 印表機、白邊與剪貼（**印表機設定區** `#printerGroup`：選印表機、白邊、抓印表機邊界、測試頁、記為列印預設；重疊、剪裁與塗膠、背面接紙、裁切線、對位、位置標示）
  3. 圖片位置與效果（調整大小與變形、位置、大小、旋轉、裁剪圖片、裁切滿版、效果、外框留白、PDF 換頁）
- **裁剪圖片**（`cropImageDialog()`，快捷鍵 C、右鍵選單）：像文書軟體的裁剪，黑色 L 形／短條控制點。主圖存在 `S.mcrop`、加入的圖片存在 `item.crop`，格式 `{l,t,r,b,shape}`（四邊裁掉的比例，shape 為 rect／round／ellipse）。主圖的比例 `imgAspect()` 已算進裁剪；畫圖一律用 `drawMainCropped()`／`drawItemImage()`，PDF 用 `pdfShapeOps()` 裁出形狀。旋轉時 `rotCrop()` 跟著轉；專案檔與復原都有存。「裁切滿版」是另一個功能（塞滿海報），兩者可以同時用。
  4. 加字、加圖（文字、圖片、物件操作、文字格式 `#textFmt`、版型／空白海報／布條）
  5. 列印與輸出（只印、說明頁、拼圖、匯出／另存／列印、記為列印預設）
- 電腦上五個步驟和其中的 `<details>` 預設全部展開（使用者覺得收起來像功能不見）；手機上一次只開一步。
- **全部功能一覽**（「更多」→ `featureMap()`，資料在 `FEATURES`）：新增功能時要同步加一筆，點了會 `jumpTo()` 跳過去並標亮。
- 舊的功能區、左側四個頁籤、狀態列按鈕、手機底部按鈕都已移除，**只保留這一套導覽**，不要再加第二套入口。舊程式呼叫的 `showTab('insert')` 等會對應到步驟（`TAB_STEP`）。
- 按鈕用 `data-act="名稱"` 對應 `ACT`；面板按鈕用 `.pbtn`，列用 `.prow`，勾選用 `.pchk`。要有快捷鍵就改 `onKey()`、`keysDlg()` 和 tooltip 的 `tips`。
- 右鍵選單：`openCtx()`。對話框：`dialog(title, html, buttons)`。訊息列：`msg(text, 'ok'|'info'|'err')`。
- **CSS 陷阱**：`.sm`、`.big` 是舊功能區樣式，不要拿來當其他元素的 class。
- 手機版：`@media (max-width:760px)`，預覽在上、步驟面板在下；360 px 寬時上方工具列不能超出（已檢查）。

### 使用者確認的剪貼規則（不要改）
- 「標示剪裁與塗膠位置」（`#optAssembly`）**預設開啟**：印出「要剪掉」「要塗膠」提醒。
- 橘色**細實線**裁切，裁切線和「要剪掉」放在要剪掉的**內側**白邊；海報最外圈保持乾淨。
- 重疊貼合時，「要塗膠」放在會被下一張蓋住的重疊處；藍色細對位線可沿圖片平行。
- **位置標示（A1、B2…）放在塗膠處**（貼好就被蓋住）；**最後一張沒有塗膠處，標示放在要剪掉的白邊**（`sheetLabelSide()`）。
- 0 mm 重疊＋剪裁與塗膠：輸出附背面接紙，接紙列出相鄰兩張、兩側印「要塗膠」、中央虛線對準接縫；總頁數包含接紙。
- 第 1 步的格子圖要一直顯示圖片分在哪幾張紙及 A1、B2 位置。

### 復原
- 會改變內容的動作，**改之前呼叫 `snap()`**；連續動作（拖曳、連按方向鍵、調文字格式）用 `snapOnce(key)` 合併成一步。
- 會存進復原的：`items、adj、rot、fx、only、sel`。紙張、白邊這類設定不進復原。

### 記住設定
- `localStorage`：`splitprint.settings.v1`（`SAVE_IDS` 清單裡的欄位）、`splitprint.guideAsked`。
- 都包在 try/catch 裡，沒有 localStorage 也要能用。

## 6. 桌面版（`app/main.js`）

- Electron 35，`contextIsolation: true`。preload 提供 `window.desktopBridge`：
  - `platform`：`'win32'`／`'darwin'`
  - `convertOffice(bytes, ext)` → PDF bytes。Windows 用 PowerShell 呼叫 Office COM（Word 17、Excel 0、PowerPoint 32 匯出 PDF），失敗就改用 LibreOffice；Mac 只能用 LibreOffice。
  - `getPrinters()`：只限 Windows，用 `System.Drawing.Printing` 讀每台印表機的紙張大小和可列印區域（單位 1/100 吋）。
  - `savePdf(bytes, name)`：另存對話框。`printPdf(bytes, name)`：存到暫存資料夾後用系統預設 PDF 程式開啟。
- 視窗開啟時自動最大化。Windows 隱藏選單列；Mac 保留系統選單（⌘Q、拷貝貼上）。
- 「抓印表機邊界」的算法：左＝X、上＝Y、右＝紙寬－X－可印寬、下＝紙高－Y－可印高，乘 0.254 換成 mm；建議白邊＝四邊最大值＋1.5 mm 後無條件進位，最少 3 mm。

## 7. 固定規範（一定要遵守）

- **署名**：「設計：屏東縣復興國小 專輔老師 張育宏與Claude共同協作」＋ yuhungcareu@gmail.com。
- **聲明**：「免費使用，請勿拿來營利。」
- **隱私**：檔案只在使用者的電腦／手機上處理，**不上傳任何伺服器**。不要加任何追蹤、統計或需要後端的功能。
- **搜尋引擎**：這個網站**允許收錄**（有 description、canonical、og 標籤、sitemap）。（作者的線上量表類網站則一律 noindex，跟這個 repo 無關。）
- **版本號**：每次發布都要升版。
- **回應式**：電腦是一般版面，手機自動換手機版。
- **不要用 Word／Microsoft 的商標或圖示**；文案不要寫「像 Word 一樣」（改用「熟悉的功能區操作畫面」）。
- 新功能要同步更新 `guide.html`（必要時重拍 `guide/` 截圖）和下載頁的功能介紹。

## 8. 測試清單（改完至少跑一次）

- 開圖片（JPG／PNG，含手機直拍有 EXIF 旋轉的照片）、開多頁 PDF、開有 `/Rotate` 的 PDF。
- 匯出 PDF：說明頁、位置標示、裁切線（四種粗細）、對位虛線都正確；用 100% 列印時拼得起來。
- 加文字、加圖片、拖曳、縮放把手、刪除、圖層、復原／取消復原。
- 布條、空白海報、線稿效果、外框留白、只印部分、拼圖模式（最後一頁答案）、多頁 PDF 全部分割。
- 省紙建議、常用尺寸、記住設定（重新整理後還在）。
- 右鍵選單、F1 快捷鍵一覽、Ctrl+Shift+S 另存。
- 手機寬度（390px）介面不破版。
- 瀏覽器 Console 沒有錯誤。

## 9. 已知限制與注意

- **Windows 防毒誤判**：沒有程式碼簽章，PC-cillin 和 SmartScreen 會擋，下載頁和指南都有寫怎麼處理。
- **Mac 版**：只有臨時簽章，第一次開啟要到「隱私權與安全性」按「強制打開」，或執行 `xattr -cr`。
- **字型**：標楷體、細明體要電腦本身有裝，手機會換成系統字型。
- **網頁版不能直接讀 Office 檔**，要先另存成 PDF。
- **Windows 版沒有在實機上完整測過**：抓印表機邊界、Office 轉檔、右鍵選單都要使用者回報。
