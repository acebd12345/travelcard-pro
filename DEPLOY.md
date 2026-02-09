# 部署指南 (Deployment Guide)

本專案支援多種部署方式，包括靜態託管服務 (Vercel, Netlify) 與容器化部署 (Google Cloud Run)。

## 選項 1: 部署到 Vercel (推薦給一般使用者)

Vercel 是 React/Vite 專案最推薦的部署平台，設定最簡單且速度快。

1.  **註冊/登入 Vercel**: 前往 [vercel.com](https://vercel.com/)。
2.  **新增專案**: 點擊 "Add New..." -> "Project"。
3.  **匯入儲存庫**: 連接您的 GitHub/GitLab/Bitbucket 帳號，並選擇本專案的 Repository。
4.  **設定建置參數 (Build Settings)**:
    *   **Framework Preset**: 選擇 `Vite`。
    *   **Root Directory**: `./` (預設)。
    *   **Build Command**: `npm run build` (預設)。
    *   **Output Directory**: `dist` (預設)。
5.  **環境變數**: 本專案已移除所有 API Key 依賴，因此**不需要**設定任何環境變數。
6.  **點擊 Deploy**: 等待約 1 分鐘，您的網站就會上線了！

## 選項 2: 部署到 Google Cloud Platform (GCP)

本專案已包含 `Dockerfile`，支援部署至 **Cloud Run** (推薦) 或 **App Engine**。

### 方法 A: 部署至 Cloud Run (Container) - 推薦

這會使用 Docker 容器來運行您的應用程式，適合需要高度擴展性的場景。

1.  **安裝 Google Cloud SDK** 並登入:
    ```bash
    gcloud auth login
    gcloud config set project [YOUR_PROJECT_ID]
    ```

2.  **啟用服務**:
    ```bash
    gcloud services enable cloudbuild.googleapis.com run.googleapis.com
    ```

3.  **建置並部署**:
    直接在專案根目錄執行以下指令 (Cloud Build 會自動讀取 Dockerfile 進行建置並部署):
    ```bash
    gcloud run deploy travelcard-pro \
      --source . \
      --platform managed \
      --region asia-east1 \
      --allow-unauthenticated
    ```
    *   `--region asia-east1`: 台灣機房 (可依需求調整)。
    *   `--allow-unauthenticated`: 允許公開存取。

4.  **完成**:
    部署成功後，終端機會顯示 Service URL (例如 `https://travelcard-pro-xxxxx-de.a.run.app`)。

### 方法 B: 部署至 App Engine (Standard Environment)

若您偏好 App Engine，請新增 `app.yaml`:

1.  **建立 `app.yaml`**:
    ```yaml
    runtime: nodejs20
    handlers:
      - url: /
        static_files: dist/index.html
        upload: dist/index.html
      - url: /(.*)
        static_files: dist/\1
        upload: dist/(.*)
    ```

2.  **建置專案**:
    ```bash
    npm run build
    ```

3.  **部署**:
    ```bash
    gcloud app deploy
    ```

## 選項 3: 部署到 GitHub Pages

若您希望部署到 `your-username.github.io/repo-name/`，需要額外設定：

1.  **修改 `vite.config.ts`**:
    在 `defineConfig` 中加入 `base` 設定：
    ```typescript
    export default defineConfig({
      base: '/repo-name/', // 請將 repo-name 換成您的儲存庫名稱
      // ...其他設定
    })
    ```

2.  **建立部署腳本**:
    在專案根目錄建立 `deploy.sh`:
    ```bash
    #!/usr/bin/env sh
    set -e
    npm run build
    cd dist
    git init
    git checkout -b main
    git add -A
    git commit -m 'deploy'
    git push -f git@github.com:<USERNAME>/<REPO>.git main:gh-pages
    cd -
    ```

## ⚠️ 上線前檢查清單

1.  **CORS 設定**: 
    *   請確保您的 Google Cloud Storage Bucket CORS 設定正確，允許您的生產環境網域 (Production Domain) 存取。
    *   建議設定：將 `origin` 從 `["*"]` 改為 `["https://your-domain.com", "http://localhost:3000"]` 以提高安全性。

2.  **資料隱私**:
    *   再次提醒使用者，本應用程式將資料儲存於瀏覽器 LocalStorage。若使用者清除瀏覽器快取，記帳資料將會遺失。建議提醒使用者定期自行備份 (雖然目前本版尚未實作匯出功能)。
