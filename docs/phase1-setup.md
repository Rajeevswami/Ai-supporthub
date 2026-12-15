# Phase 1 — Project Setup ✅

## What was created
- `backend/` — Python + FastAPI skeleton (health endpoints, CORS, config)
- `frontend/` — React + Vite + Tailwind skeleton (Home + 3 panel placeholders)
- `docs/` — roadmap & setup notes

## Run it

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Open http://localhost:8000/docs and http://localhost:8000/api/health

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 — the Home page shows live backend health via `/api` proxy.

## Decisions (defaults — tell me if you want to change)
- Editor: VS Code (recommended)
- Database: MySQL (Phase 2)
- OS: works on Windows 10/11, Linux, macOS
- AI: Ollama local model by default (free, no paid API required)

## Next: Phase 2 — Database Design
MySQL tables for users, agents, tickets, messages, knowledge documents.
