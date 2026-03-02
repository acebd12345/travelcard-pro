# TravelCard Pro (國旅卡隨身助理)

專為公務人員設計的「國民旅遊卡」輔助工具，幫助使用者管理國旅卡額度、搜尋特約商店，並記錄消費明細。

## ✨ 功能特色

*   **額度視覺化** — 透過環形圖表，一目了然觀光額度與自行運用額度的剩餘狀況。
*   **特約商店地圖** — 結合 Leaflet 地圖與 MarkerCluster，顯示附近特約商店並以顏色區分旅宿、餐飲與零售業。
*   **智能搜尋與篩選** — 支援關鍵字搜尋，可依距離、評分、價格等級進行多維度篩選。
*   **消費記帳** — 紀錄每筆國旅卡消費，自動計算剩餘額度，支援單筆刪除與全部清除。
*   **離線備援** — 網路異常時自動切換預設資料，並提供重試按鈕。
*   **錯誤邊界** — 內建 React Error Boundary，元件異常時顯示友善提示而非白屏。

## 🚀 快速開始

### 環境需求

*   Node.js v20.19+ 或 v22.12+
*   npm

### 安裝與啟動

```bash
git clone https://github.com/acebd12345/travelcard-pro.git
cd travelcard-pro/travelcard-pro-(國旅卡隨身助理)
npm install
npm run dev
```

開啟瀏覽器訪問 `http://localhost:3000`

### 建置生產版本

```bash
npm run build
npm run preview   # 預覽 production build
```

## 🛠 技術堆疊

| 類別 | 技術 |
|---|---|
| Framework | React 19 + Vite 6 |
| Language | TypeScript 5.8 |
| UI / Styling | Tailwind CSS (CDN) + Lucide React |
| Map | Leaflet 1.9 + MarkerCluster |
| Charts | Recharts 3 |
| Data | hyparquet (瀏覽器端 Parquet 讀取) |

## 📁 專案結構

```
├── index.html           # 入口 HTML (Leaflet CDN)
├── index.tsx            # React 進入點
├── App.tsx              # 主應用程式邏輯 (路由、資料載入、記帳)
├── types.ts             # TypeScript 型別定義
├── constants.ts         # 常數與備援資料
├── vite.config.ts       # Vite 設定 (含 manualChunks)
├── tsconfig.json        # TypeScript 設定
└── components/
    ├── ErrorBoundary.tsx    # 錯誤邊界元件
    ├── QuotaVisualizer.tsx  # 額度圓餅圖 (Recharts)
    ├── LeafletMap.tsx       # 地圖 + 底部資訊卡
    └── StoreItem.tsx        # 商店列表卡片
```

## ⚠️ 資安與隱私聲明

本專案為前端展示用途 (Prototype)，部署至生產環境前請注意：

| 項目 | 狀態 | 說明 |
|---|---|---|
| API 金鑰 | ✅ 通過 | 專案內無硬編碼的 API Key |
| 資料傳輸 | ✅ 通過 | 透過 HTTPS 存取 GCS，外部連結皆加上 `rel="noopener noreferrer"` |
| XSS 防護 | ✅ 通過 | React 自動跳脫；Leaflet divIcon 僅使用程式內部產生的可信內容 |
| 資料儲存 | ⚠️ 注意 | 消費紀錄儲存於 `localStorage`，僅在本機，不上傳雲端。但仍應避免輸入信用卡號等敏感個資 |

## 📄 授權

MIT License
