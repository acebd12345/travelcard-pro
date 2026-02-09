# TravelCard Pro (國旅卡隨身助理)

這是一個專為公務人員設計的「國民旅遊卡」輔助工具，旨在幫助使用者輕鬆管理國旅卡額度、尋找特約商店，並規劃旅遊行程。

## ⚠️ 資安與隱私聲明 (Security & Privacy Notice)

本專案為前端展示用途 (Prototype)，在實際部署或生產環境使用前，請務必注意以下資安事項：

1.  **資料儲存 (Data Storage)**:
    *   使用者的消費紀錄目前僅儲存於瀏覽器的 `localStorage` 中。
    *   **風險**: 若裝置感染惡意軟體或遭到 XSS 攻擊，儲存於 LocalStorage 的資料可能被讀取。
    *   **隱私**: 資料僅存在於使用者的裝置上，不會上傳至任何雲端伺服器 (除了 AI 查詢時的對話內容會傳送給 Google)。


2.  **連結安全性**:
    *   App 內產生的外部連結 (如 Google Maps 導航、搜尋) 均使用 `rel="noopener noreferrer"` 以防止 Tabnabbing 攻擊。

## ✨ 功能特色
*   **額度視覺化**: 透過環形圖表，一目了然觀光額度與自行運用額度的剩餘狀況。
*   **特約商店地圖**: 結合 Leaflet 地圖，直接顯示附近的特約商店，並以顏色區分旅宿、餐飲與零售業。
*   **智能搜尋與篩選**: 支援關鍵字搜尋，並可依照距離、評分、價格等級進行篩選。
*   **消費記帳**: 簡單紀錄每筆國旅卡消費，自動計算剩餘額度。支援單筆刪除與全部清除功能。

## 🛡️ 資安稽核報告 (Security Audit Report)

本專案已於 2026/02/09 進行最終資安檢查，結果如下：

1.  **API 金鑰安全 (API Key Safety)**:
    *   ✅ **已通過**: 專案內無任何硬編碼 (Hardcoded) 的 API Key。
    *   ✅ **已通過**: 所有 Google Gemini AI 相關代碼已移除，消除了金鑰暴露風險。
    *   ✅ **已通過**: 專案不再依賴 `.env.local` 檔案。

2.  **資料傳輸安全 (Data Transmission)**:
    *   ✅ **已通過**: 透過 HTTPS 協定直接存取 Google Cloud Storage，且後端已設定 CORS 權限，無需經過第三方不安全的 Proxy 伺服器。
    *   ✅ **已通過**: 外部連結 (如 Google Maps) 皆已加上 `rel="noopener noreferrer"` 以防止反向連結攻擊 (Tabnabbing)。

3.  **資料儲存隱私 (Data Privacy)**:
    *   ⚠️ **注意**: 使用者的消費紀錄儲存於瀏覽器的 `localStorage` 中。
    *   **風險說明**: 雖然資料僅存在於使用者裝置上，不會上傳至雲端，但若裝置感染惡意軟體或遭受 XSS 攻擊，`localStorage` 資料可能被讀取。
    *   **建議**: 請勿在記帳備註中輸入信用卡號、身分證字號等高度敏感個資。

4.  **跨站腳本攻擊防護 (XSS)**:
    *   ✅ **已通過**: 主要 UI 使用 React 框架渲染，自動跳脫危險字元。
    *   ✅ **已通過**: Leaflet 地圖標記 (Marker) 的 HTML 內容由程式碼內部產生，未直接使用使用者輸入的內容，風險極低。

## � 快速開始

### 環境需求
*   Node.js (v18 或以上)
*   npm

### 安裝步驟

1.  **複製專案**
    ```bash
    git clone [repository-url]
    cd travelcard-pro
    ```

2.  **安裝依賴**
    ```bash
    npm install
    ```

3.  **設定環境變數**
4.  **啟動開發伺服器**
    ```bash
    npm run dev
    ```
    開啟瀏覽器訪問 `http://localhost:3000`

### 建置生產版本
```bash
npm run build
```

## 🛠 技術堆疊

*   **Framework**: React 19, Vite
*   **Language**: TypeScript
*   **UI/Styling**: Tailwind CSS, Lucide React (Icons)
*   **Map**: Leaflet, React Leaflet (Custom Implementation)
*   **Data Processing**: hyparquet (Parquet file reader)
*   **Charts**: Recharts
## 📁 專案結構

```
src/
├── components/      # UI 元件 (地圖、列表項目、圖表)
├── types.ts         # TypeScript 型別定義
├── constants.ts     # 常數與預設資料
├── App.tsx          # 主應用程式邏輯
└── main.tsx         # 入口點
```

## 📄 授權

MIT License
