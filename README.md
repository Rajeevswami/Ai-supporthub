# AI SupportHub

An **AI-powered customer support platform** — customers chat with an AI assistant, create support tickets, get instant answers, and connect with human agents whenever necessary.

> **Status: Phase 1 — Project Setup ✅** (folders, React + FastAPI configured, both servers running)

## Three Panels

| Panel | What it does |
|---|---|
| **Customer** | Register/login, chat with AI, create tickets, track status, history, rate support |
| **Agent** | Incoming tickets, real-time chat, AI reply suggestions, assign/resolve, escalate |
| **Admin** | Manage users, monitor conversations, knowledge base, analytics, AI performance, roles |

## Advanced AI Features (Phase 6)

AI Chatbot · Smart Knowledge Search (RAG) · Sentiment Analysis · Smart Ticket Classification ·
Priority Detection · AI Reply Suggestions · Human Handover · Conversation Summary

Document-based AI search (RAG) answers from the platform's actual knowledge base — not guesses.

## Tech Stack

- **Frontend:** React JS + Tailwind CSS
- **Backend:** Python + FastAPI, WebSockets
- **Database & AI:** MySQL, LangChain + RAG, Ollama / AI API (local model option — free)
- **Tools:** VS Code, Git & GitHub, Postman, Python venv

## Project Structure

```
AI-SupportHub/
├── backend/
│   ├── app/
│   │   ├── routes/      # API endpoints
│   │   ├── models/      # DB models (Phase 2)
│   │   ├── services/    # Business logic (Phase 3+)
│   │   ├── ai/          # Chatbot, RAG, sentiment (Phase 6)
│   │   ├── core/        # Config & security
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/       # Home, Customer, Agent, Admin
│   │   ├── layouts/
│   │   └── services/    # API client
│   └── package.json
├── docs/
└── README.md
```

## Quick Start

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

### Frontend
```bash
cd frontend
npm install
npm run dev
```
- App: http://localhost:5173 (proxies `/api` → backend)

## Roadmap

1. ✅ Phase 1 – Project Setup
2. ⬜ Phase 2 – Database Design (MySQL)
3. ⬜ Phase 3 – Backend Development (auth, APIs, roles, tickets)
4. ⬜ Phase 4 – Frontend Development (dashboards)
5. ⬜ Phase 5 – Real-Time Chat (WebSockets)
6. ⬜ Phase 6 – AI Integration (chatbot, RAG, sentiment, suggestions)
7. ⬜ Phase 7 – Testing and Security
8. ⬜ Phase 8 – Deployment + GitHub

See [docs/phase1-setup.md](docs/phase1-setup.md) and [docs/roadmap.md](docs/roadmap.md).
