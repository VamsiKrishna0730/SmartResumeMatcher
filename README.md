# MINI

**An AI System for Personalized Resume Generation and Job Matching Using Persistent Career Memory.**

## Workspace Structure

```text
MINI/
├── frontend/         # Next.js App Router, TypeScript, Tailwind CSS, Design System
├── backend/          # FastAPI, Pydantic Settings, SQLAlchemy, Alembic, Core API
├── infrastructure/   # Deployment & runtime environment blueprints
├── scripts/          # Developer utility scripts
├── docs/             # Architecture and setup documentation
├── .env.example      # Documented environment variable placeholders
└── .gitignore        # Excludes secrets, environments, local storage, and assets
```

## Local Development

### Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

Health checks:
- `GET http://localhost:8000/health`
- `GET http://localhost:8000/api/v1/health`

### Frontend (Next.js)

```powershell
cd frontend
npm run dev
```

Design system verification preview (development environment only):
- `http://localhost:3000/design-system`
