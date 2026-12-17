# Infrastructure Blueprints

This directory holds environment templates, deployment specifications, and service topologies for MINI:

- **Frontend Target**: Vercel (Next.js App Router)
- **Backend Target**: Persistent container runtime supporting FastAPI + local/mounted ChromaDB volume
- **Relational Database**: Managed Neon PostgreSQL (configured exclusively via `DATABASE_URL`)
