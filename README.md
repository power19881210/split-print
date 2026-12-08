# 分割列印小幫手

把大圖、PDF、Word、Excel 拆成多張 A4（或其他紙張）印出來，拼成海報。

- 下載頁：https://power19881210.github.io/split-print/
- 網頁版：https://power19881210.github.io/split-print/online.html
- Windows 版：到 Releases 下載「安裝檔」或「免安裝版」

設計：屏東縣復興國小 專輔老師 張育宏與Claude共同協作｜yuhungcareu@gmail.com

**免費使用，請勿拿來營利。**

## 給維護的人
- `src/app.html` 是原始碼，執行 `node src/build.js`（需先 `npm i pdf-lib@1.17.1 pdfjs-dist@3.11.174`）會把函式庫內嵌，產生單檔 `dist/index.html`，再複製成根目錄 `online.html` 和 `app/index.html`（根目錄 `index.html` 是下載頁）。
- 改 `app/` 底下的檔案並推送到 main，GitHub Actions 會自動打包 Windows 安裝檔，放到 Releases。
- 改版時記得更新 `app/package.json` 的 version。
