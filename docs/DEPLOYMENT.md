# FoodShare – Deployment Guide

Free-tier friendly deployment instructions for **FoodShare** (FastAPI + React/Vite + MongoDB Atlas + optional Cloudinary).

---

## 1. MongoDB Atlas Setup
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write access to the `foodshare` database.
3. Under **Network Access**, allow your backend host's outbound IPs (or `0.0.0.0/0` for dynamic free-tier hosts).
4. Copy the `mongodb+srv://...` connection string.

---

## 2. Backend Deployment (Render / Railway / Fly.io)
- **Root directory:** `backend`
- **Build command:** `pip install uv && uv sync --frozen` (or use `backend/Dockerfile`)
- **Start command:** `uv run uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Required environment variables** (set in host dashboard — never commit `.env`):
  - `MONGODB_URL` — your Atlas connection string
  - `DB_NAME` — `foodshare`
  - `SECRET_KEY` — generate a fresh 64-char hex secret (`python -c "import secrets; print(secrets.token_hex(32))"`)
  - `CORS_ORIGINS` — comma-separated list of your deployed frontend URL(s), e.g. `https://foodshare.vercel.app`
- **Optional environment variables (proof photo uploads):**
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
- **Initial Admin account:** Run `uv run python scripts/seed_admin.py` once against the production `MONGODB_URL` (or `seed.py` for demo fixtures).

---

## 3. Frontend Deployment (Vercel / Netlify / Cloudflare Pages)
- **Root directory:** `frontend`
- **Build command:** `npm ci && npm run build`
- **Output directory:** `dist`
- **Routing:** Configure SPA fallback rewrite (`/* -> /index.html`). When using `frontend/Dockerfile`, `frontend/nginx.conf` proxies `/api` to `http://backend:8000` and serves `index.html` fallback.
- **Note on API base URL:** `frontend/src/api/client.js` defaults to `/api/v1` (worked via Vite dev proxy locally or Nginx proxy in Docker). For split-domain static hosting without a `/api` reverse proxy, either configure a host rewrite `/api/v1/* -> <backend-url>/api/v1/:splat` or read `import.meta.env.VITE_API_URL`.

---

## 4. Docker Compose (Full Stack Local Run)
From the repository root:
```powershell
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend Swagger Docs: `http://localhost:8000/docs`
- Local MongoDB: `mongodb://localhost:27017`
