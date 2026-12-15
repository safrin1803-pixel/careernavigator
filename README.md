# CareerNavigator – AI-Powered Student Career Development & Employability Platform

CareerNavigator is a full-stack SaaS platform helping students discover strengths, compare careers and colleges, follow structured learning roadmaps, build ATS-aligned resumes with PDF export, match against job descriptions, practice technical quizzes, and publish personal portfolios.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, React Hook Form + Zod
- **Backend**: Python, FastAPI, SQLAlchemy 2.x, Pydantic v2, PyJWT, Argon2 (`argon2-cffi`), ReportLab, `pypdf`, `python-docx`, `slowapi`
- **Database**: PostgreSQL (compatible with Supabase PostgreSQL) + Alembic migrations
- **AI Integration**: Backend LLM service (`AI_PROVIDER_API_KEY` / `AI_MODEL`) with automatic deterministic rule-based fallback when no external key is configured

## Local Development Setup

### 1. Database (PostgreSQL)
Create a local PostgreSQL database named `careernavigator`:
```sql
CREATE DATABASE careernavigator;
```

### 2. Backend Setup
```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
# Edit backend/.env with your DATABASE_URL and SECRET_KEY
.venv\Scripts\alembic upgrade head
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
On startup, the backend automatically verifies/seeds reference careers, skills, assessment questions, quiz bank, demonstration college/job records, and demo accounts:
- **Student Demo**: `student@careernavigator.edu` / `Student@12345`
- **Admin Demo**: `admin@careernavigator.edu` / `Admin@12345`

Swagger API docs: `http://localhost:8000/docs`

### 3. Frontend Setup
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open `http://localhost:5173`.

## Running Tests

### Backend (`pytest`)
```powershell
cd backend
.venv\Scripts\pytest -v
```

### Frontend (`Vitest + React Testing Library`)
```powershell
cd frontend
npm test
npm run build
```

## Production Deployment Guide

### Database – Supabase PostgreSQL
1. Create a Supabase project and copy the PostgreSQL connection URI.
2. Format as `postgresql+psycopg://USER:PASSWORD@HOST:PORT/DATABASE` (or standard `postgresql://...` — normalized automatically by `Settings`).
3. Run migrations against Supabase:
   ```bash
   alembic upgrade head
   ```

### Backend – Render
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt && alembic upgrade head`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/v1/health`
- **Environment Variables**:
  - `DATABASE_URL`
  - `SECRET_KEY` (strong random 64+ char secret)
  - `FRONTEND_ORIGIN` (e.g. `https://your-app.vercel.app`)
  - `ENVIRONMENT=production`
  - `AI_PROVIDER_API_KEY` (optional — rule-based fallback works if omitted)
  - `AI_MODEL=gemini-2.5-flash`

### Frontend – Vercel
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_BASE_URL=https://your-render-service.onrender.com/api/v1`
- SPA routing fallback is configured in `vercel.json`.

## Production Checklist
- [ ] Replace default `SECRET_KEY` and change/remove demo passwords in production.
- [ ] Set `FRONTEND_ORIGIN` strictly to your deployed Vercel URL.
- [ ] Run `alembic upgrade head` against production PostgreSQL.
- [ ] Verify `/api/v1/health` returns `{"status": "healthy", "database": "connected"}`.
- [ ] Verify SPA routes (`/dashboard`, `/careers`, `/p/:slug`, `/admin`) resolve cleanly on Vercel.
