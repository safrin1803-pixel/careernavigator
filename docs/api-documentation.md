# CareerNavigator API Documentation

Interactive Swagger/OpenAPI docs are served automatically by FastAPI at `/docs` and `/openapi.json`.

Base URL prefix: `/api/v1`

## Public
- `GET /health` – API & PostgreSQL connectivity check
- `GET /public/stats` – Live PostgreSQL counts, featured careers, and FAQs

## Authentication
- `POST /auth/register` – Register student account, profile, and initial education record
- `POST /auth/login` – Authenticate student or admin (`expected_role` supported)
- `GET /auth/me` – Current authenticated user
- `POST /auth/refresh` – Refresh access & refresh JWTs
- `POST /auth/logout` – Record sign-out activity
- `POST /auth/forgot-password` – Generate time-limited reset token
- `POST /auth/reset-password` – Apply new password using reset token

## Students & Readiness
- `GET /students/profile` – Centralized profile, educations, skills, saved items, activities
- `PUT /students/profile` – Update profile & recompute career recommendations
- `GET /students/dashboard` – Real DB metrics, Recharts datasets, and widgets
- `GET /students/readiness` – Weighted Career Readiness breakdown
- `POST /students/saved-items` & `DELETE /students/saved-items/{item_type}/{item_id}`
- `PATCH /students/notifications/{id}/read`

## Assessments & Careers
- `GET /assessments`, `GET /assessments/{id}`, `POST /assessments/{id}/submit`, `GET /assessments/history`
- `GET /careers`, `GET /careers/{id}`, `POST /careers/recommendations`, `GET /careers/recommendations/me`
- `POST /careers/compare`, `POST /careers/simulate`

## Colleges & Roadmaps
- `GET /colleges`, `GET /colleges/{id}`, `POST /colleges/compare`
- `GET /roadmaps`, `POST /roadmaps`, `PATCH /roadmaps/tasks/{task_id}/complete`

## Resumes, ATS & Job Matching
- `POST /resumes`, `GET /resumes`, `GET /resumes/{id}`, `PUT /resumes/{id}`, `DELETE /resumes/{id}`
- `POST /resumes/{id}/generate` – AI wording polish with rule-based fallback
- `GET /resumes/{id}/download` – ReportLab PDF stream
- `POST /ats/analyze`, `GET /ats/history`, `DELETE /ats/{id}`
- `POST /job-matches/analyze`, `GET /job-matches/history`, `POST /job-matches/{id}/tailor-resume`

## Portfolios, Jobs, Practice & AI Assistant
- `GET /portfolios/me`, `POST /portfolios`, `PUT /portfolios/{id}`, `POST /portfolios/{id}/publish`, `GET /portfolios/public/{slug}`
- `GET /jobs`, `GET /jobs/{id}`
- `GET /practice/categories`, `GET /practice/questions`, `POST /practice/submit`, `GET /practice/history`
- `POST /assistant/chat`

## Admin Portal (`role == "admin"` required)
- `GET /admin/dashboard`
- `GET /admin/students`, `PATCH /admin/students/{id}/status`, `GET /admin/students/export`
- CRUD: `/admin/colleges`, `/admin/departments`, `/admin/fees`, `/admin/careers`, `/admin/skills`, `/admin/quiz-questions`, `/admin/assessment-questions`, `/admin/jobs`, `/admin/contents`
