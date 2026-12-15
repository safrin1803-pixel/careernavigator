# CareerNavigator Architecture

## System Overview

CareerNavigator is a full-stack SaaS web application built with a React + Vite frontend, a FastAPI Python backend, and a normalized PostgreSQL database (hosted locally or on Supabase PostgreSQL).

```
[React + Vite SPA (Vercel)]
        |  HTTPS / JSON + Bearer JWT
        v
[FastAPI REST API (Render)]
   ├── Auth & RBAC (Argon2 + PyJWT + slowapi rate limits)
   ├── Career & Assessment Engine (Weighted Python Scoring)
   ├── Learning Roadmaps & Skill Practice
   ├── Resume Builder (ReportLab PDF + AI/Fallback Polish)
   ├── ATS Analyzer (pypdf / python-docx text extraction)
   ├── Job Description Matcher & What-If Simulator
   ├── Public Portfolio Engine (Privacy-filtered slugs)
   └── Admin Analytics & CRUD Portal
        |  SQLAlchemy 2.x ORM + Alembic Migrations
        v
[PostgreSQL / Supabase PostgreSQL]
```

## Security Controls

- **Password Hashing**: Argon2 via `argon2-cffi` (salted, memory-hard KDF).
- **Authentication**: Short-lived JWT access tokens + refresh tokens (`PyJWT`), separate student and admin login enforcement.
- **Authorization**: `get_current_student` and `get_current_admin` dependencies enforce strict record ownership (`user_id == current_user.id`) and admin RBAC on the backend.
- **CORS & Rate Limiting**: Restricted via `FRONTEND_ORIGIN` and `slowapi` on auth/assistant endpoints.
- **Uploads**: Extension whitelist (`.pdf`, `.docx`), size limit (`MAX_UPLOAD_SIZE_MB`), UUID-randomized filenames, and explicit deletion endpoint.
- **AI Safety**: `AI_PROVIDER_API_KEY` stays strictly on the backend. A deterministic rule-based fallback activates automatically when no API key is configured, and resume polishing is constrained to student-provided facts without inventing credentials.
