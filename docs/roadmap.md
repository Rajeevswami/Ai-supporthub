# AI SupportHub — Roadmap

1. ✅ Phase 1 – Project Setup
2. 🟡 Phase 2 – Database Design + Auth
   - ✅ `users` table (SQLAlchemy), roles customer/agent/admin
   - ✅ bcrypt password hashing, JWT login, `/auth/me`
   - ✅ Login page gates the whole app
   - ⬜ `tickets`, `messages`, `knowledge_documents`, `ratings`, `ai_logs` tables
   - ⬜ ER diagram + MySQL migration
3. ⬜ Phase 3 – Backend Development (ticket CRUD, assignment, agent/admin endpoints)
4. ⬜ Phase 4 – Frontend Development (customer / agent / admin dashboards)
5. ⬜ Phase 5 – Real-Time Chat (WebSockets + notifications)
6. ⬜ Phase 6 – AI Integration (chatbot, RAG, sentiment, classification, suggestions)
7. ⬜ Phase 7 – Testing and Security (rate limiting, refresh tokens, permission tests)
8. ⬜ Phase 8 – Deployment + GitHub publish

## Auth model (current)

| Item | Decision |
|---|---|
| Token | JWT, HS256, `sub` = user id, `role` claim, 60 min expiry |
| Storage | `localStorage` on the client, sent as `Authorization: Bearer` |
| Passwords | bcrypt, min 8 chars server-side validated |
| Signup | Always creates `customer` — no privilege escalation |
| Guards | `RequireAuth` (any session) and `RequireRole([...])` per panel |
| 401 handling | Global event clears the session and returns to `/login` |

## Panels
- **Customer**: register/login, AI chat, tickets, status, history, ratings
- **Agent**: incoming tickets, real-time chat, AI reply suggestions, assign/resolve, escalate
- **Admin**: users, conversations, knowledge base, analytics, AI performance, roles

## AI features
AI Chatbot · Smart Knowledge Search (RAG) · Sentiment Analysis · Smart Ticket Classification ·
Priority Detection · AI Reply Suggestions · Human Handover · Conversation Summary
