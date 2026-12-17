# MINI Architecture Overview

MINI is structured as an independent full-stack system:

- **Frontend (`frontend/`)**: Next.js App Router with TypeScript strict mode, Tailwind CSS, shadcn/ui-compatible primitives, CSS custom property themes (`midnight-aurora`, `lavender-cloud`, `obsidian-intelligence`), TanStack Query, React Hook Form + Zod, Motion for React, and Recharts.
- **Backend (`backend/`)**: FastAPI modular service architecture using Pydantic Settings, SQLAlchemy 2.0, Alembic, HTTPX, Ruff, and Pytest.
- **Data & AI Isolation**: Neon PostgreSQL (relational state), ChromaDB (persistent candidate-isolated career memory), and a configurable multi-provider AI router (`OpenRouter -> Groq -> Cerebras -> Cloudflare Workers AI -> Gemini -> Ollama`) are wired through environment configuration without hardcoded secrets.
- **External ATS Policy**: Provider-independent adapter interfaces enforce strict fail-closed (`>= 80%`) validation before releasing generated resumes.
