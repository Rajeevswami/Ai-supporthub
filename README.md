# AI SupportHub

An **AI-powered customer support platform** — customers chat with an AI assistant, create support tickets, get instant answers, and connect with human agents whenever necessary.

> **Status: Login gate + authentication working** ✅ (Phase 1 complete, Phase 2 auth slice done)
> The login page is the first thing that opens — every panel is behind it.

## Three Panels

| Panel | What it does | Who can open it |
|---|---|---|
| **Customer** | Chat with AI, create tickets, track status, history, rate support | customer, agent, admin |
| **Agent** | Incoming tickets, real-time chat, AI reply suggestions, assign/resolve, escalate | agent, admin |
| **Admin** | Manage users, conversations, knowledge base, analytics, AI performance, roles | admin |

## Sign in (demo accounts)

The database seeds three accounts on first run. Password for all: **`Password@123`**

| Role | Email |
|---|---|
| Admin | `admin@supporthub.dev` |
| Agent | `agent@supporthub.dev` |
| Customer | `customer@supporthub.dev` |

On the login page, click a demo card to fill the form, then press **Sign in**.
New sign-ups via **Create account** always become customers — agent/admin accounts are issued by an admin.

## Advanced AI Features (Phase 6)

AI Chatbot · Smart Knowledge Search (RAG) · Sentiment Analysis · Smart Ticket Classification ·
Priority Detection · AI Reply Suggestions · Human Handover · Conversation Summary

Document-based AI search (RAG) answers from the platform's actual knowledge base — not guesses.

## Tech Stack

- **Frontend:** React JS + Tailwind CSS + React Router
- **Backend:** Python + FastAPI, JWT auth, WebSockets (Phase 5)
- **Database & AI:** MySQL (SQLite for local dev), LangChain + RAG, Ollama / AI API (local model — free)
- **Tools:** VS Code, Git & GitHub, Postman, Python venv

## Project Structure

```
AI-SupportHub/
├── backend/
│   ├── app/
│   │   ├── core/        # config, database, security (bcrypt + JWT), deps
│   │   ├── models/      # User (tickets/messages come in Phase 2)
│   │   ├── schemas/     # Pydantic request/response models
│   │   ├── routes/      # /auth, /health
│   │   ├── services/    # business logic + demo seeding
│   │   ├── ai/          # chatbot, RAG, sentiment (Phase 6)
│   │   └── main.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── scripts/         # smoke-login.mjs (auth gate test)
│   ├── src/
│   │   ├── context/     # AuthContext (session, login, logout)
│   │   ├── components/  # Navbar, ProtectedRoute
│   │   ├── pages/       # Login, Home, Customer, Agent, Admin
│   │   ├── layouts/
│   │   └── services/    # axios client + token handling
│   ├── netlify.toml
│   └── vercel.json
├── docs/                # setup, roadmap, deployment
├── render.yaml
└── README.md
```

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # then edit SECRET_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

The database and demo accounts are created automatically on first start.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- App: http://localhost:5173 — **opens on the login page**
- `/api` is proxied to the backend, so no CORS config needed in dev

### 3. Verify the login gate
```bash
cd frontend && npm run smoke
```
Runs 11 checks: protected routes redirect to `/login`, real login returns a JWT, wrong passwords get 401.

## API

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | Create a customer account, returns JWT |
| `POST` | `/api/auth/login` | — | Email + password → JWT |
| `GET` | `/api/auth/me` | Bearer | Restore session / current profile |
| `GET` | `/api/health` | — | Service health |

## Publishing

See **[docs/deployment.md](docs/deployment.md)** — push to GitHub, then deploy the backend on Render (`render.yaml`) and the frontend on Vercel/Netlify.

## Roadmap

1. ✅ Phase 1 – Project Setup
2. 🟡 Phase 2 – Database & Auth (users table + JWT login done; tickets/messages/knowledge next)
3. ⬜ Phase 3 – Backend Development (ticket APIs, roles)
4. ⬜ Phase 4 – Frontend Development (dashboards)
5. ⬜ Phase 5 – Real-Time Chat (WebSockets)
6. ⬜ Phase 6 – AI Integration (chatbot, RAG, sentiment, suggestions)
7. ⬜ Phase 7 – Testing and Security
8. ⬜ Phase 8 – Deployment + GitHub

See [docs/roadmap.md](docs/roadmap.md) and [docs/deployment.md](docs/deployment.md).
