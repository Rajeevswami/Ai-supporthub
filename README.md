# AI SupportHub

An **AI-powered customer support platform** — customers chat with an AI assistant, create support tickets, get instant answers, and connect with human agents whenever necessary.

> **Status: Customer panel is fully working** ✅ — AI chat, tickets, status tracking,
> conversation history and ratings are live. Login gates every panel.
> Agent and Admin panels are next.

## Three Panels

| Panel | What it does | Who can open it |
|---|---|---|
| **Customer** | **✅ Working** — AI chat, create tickets, track status, history, rate support | customer, agent, admin |
| **Agent** | 🚧 Next — incoming tickets, real-time chat, AI reply suggestions, assign/resolve | agent, admin |
| **Admin** | 🚧 Next — manage users, conversations, knowledge base, analytics, roles | admin |

## Sign in (demo accounts)

The database seeds three accounts on first run. Password for all: **`Password@123`**

| Role | Email |
|---|---|
| Admin | `admin@supporthub.dev` |
| Agent | `agent@supporthub.dev` |
| Customer | `customer@supporthub.dev` |

On the login page, click a demo card to fill the form, then press **Sign in**.
New sign-ups via **Create account** always become customers — agent/admin accounts are issued by an admin.

## Customer panel

Everything in the Customer panel is live:

- **AI Assistant** — answers retrieved from a 10-article knowledge base, with sources cited.
  "Talk to a human" escalates the chat into a ticket with an AI summary.
- **Tickets** — create, view status, reply in the thread. The AI sets category, priority and
  sentiment on creation, e.g. *"charged twice … unacceptable"* → `billing` · `high` · `negative`.
- **History** — every AI conversation is saved and reopenable.
- **Ratings** — 1–5 stars + comment once a ticket is resolved.

Works with **zero AI setup**: if Ollama isn't running, answers come from the knowledge base
directly. Start Ollama and the same endpoint returns generated replies.

See [docs/customer-panel.md](docs/customer-panel.md).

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
│   │   ├── models/      # User, Ticket, Message, Conversation, Rating, Knowledge
│   │   ├── schemas/     # Pydantic request/response models
│   │   ├── routes/      # /auth, /health
│   │   ├── services/    # business logic + demo seeding
│   │   ├── ai/          # assistant, knowledge retrieval, Ollama adapter
│   │   └── main.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── scripts/         # smoke-login.mjs (auth gate test)
│   ├── src/
│   │   ├── context/     # AuthContext (session, login, logout)
│   │   ├── components/  # Navbar, ProtectedRoute
│   │   ├── pages/       # Login, Home, Customer (live), Agent, Admin
│   │   ├── components/customer/   # AiAssistant, TicketsView, TicketDetail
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

**Option A — dev server (live reload), recommended while coding**
```bash
cd frontend
npm install
npm run dev
```
- App: http://localhost:5173 — **opens on the login page**
- `/api` is proxied to the backend, so no CORS config needed in dev

**Option B — single port (build once, served by FastAPI)**
```bash
cd frontend && npm install && npm run build
```
- App: http://localhost:8000 — the backend serves `frontend/dist` at `/` and the API under `/api`
- Useful for previews, demos and deployment (only one service to host)
- Rebuild after changing `src/`; the JSON API summary lives at `/api/info`

### 3. Verify everything
```bash
cd frontend && npm run smoke
```
45 assertions across four suites:
- `smoke:login` — protected routes redirect, JWT issued, wrong password 401
- `smoke:customer` — panel renders live data, tickets listed, AI triage correct, rating rules enforced, answers cite sources
- `smoke:session` — the session survives a browser that blocks localStorage (the "logged in but 401" bug)
- `smoke:boot` — the app boots from `main.jsx` with no uncaught errors (catches blank-page bugs)

Troubleshooting: [docs/troubleshooting.md](docs/troubleshooting.md)

## API

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | Create a customer account, returns JWT |
| `POST` | `/api/auth/login` | — | Email + password → JWT |
| `GET` | `/api/auth/me` | Bearer | Restore session / current profile |
| `POST` | `/api/tickets` | Bearer | Create ticket (AI triage) |
| `GET` | `/api/tickets` | Bearer | List tickets (own / all for staff) |
| `GET` | `/api/tickets/{id}` | Bearer | Ticket + thread |
| `POST` | `/api/tickets/{id}/messages` | Bearer | Reply in thread |
| `PATCH` | `/api/tickets/{id}/status` | Staff | Change status |
| `POST` | `/api/tickets/{id}/rating` | Bearer | Rate a resolved ticket |
| `GET` | `/api/tickets/stats/summary` | Bearer | Dashboard counters |
| `POST` | `/api/conversations` | Bearer | Start AI chat |
| `GET` | `/api/conversations` | Bearer | Chat history |
| `POST` | `/api/conversations/{id}/messages` | Bearer | Message the AI |
| `POST` | `/api/conversations/{id}/escalate` | Bearer | Human handover |
| `GET` | `/api/health` | — | Service health |

## Publishing

See **[docs/deployment.md](docs/deployment.md)** — push to GitHub, then deploy the backend on Render (`render.yaml`) and the frontend on Vercel/Netlify.

## Roadmap

1. ✅ Phase 1 – Project Setup
2. ✅ Phase 2 – Database (users, tickets, messages, conversations, ratings, knowledge)
3. ✅ Phase 3 – Backend (ticket APIs, AI triage, ownership rules, role guards)
4. 🟡 Phase 4 – Frontend (✅ Customer panel; ⬜ Agent & Admin panels)
5. ⬜ Phase 5 – Real-Time Chat (WebSockets)
6. ⬜ Phase 6 – AI Integration (chatbot, RAG, sentiment, suggestions)
7. ⬜ Phase 7 – Testing and Security
8. ⬜ Phase 8 – Deployment + GitHub

See [docs/roadmap.md](docs/roadmap.md) and [docs/deployment.md](docs/deployment.md).
