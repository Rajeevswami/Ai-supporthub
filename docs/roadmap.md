# AI SupportHub — Roadmap

1. ✅ Phase 1 – Project Setup
2. ✅ Phase 2 – Database Design + Auth
   - ✅ `users` (roles), `tickets`, `messages`, `conversations`, `ticket_ratings`,
     `knowledge_documents`
   - ✅ bcrypt hashing, JWT login, `/auth/me`, login gate
   - ⬜ ER diagram + MySQL migration script
3. ✅ Phase 3 – Backend Development (ticket CRUD, AI triage, ownership + role guards)
4. 🟡 Phase 4 – Frontend Development
   - ✅ Customer panel: AI chat, tickets, status, history, ratings
   - ⬜ Agent panel: ticket queue, reply, assign, resolve, AI suggestions
   - ⬜ Admin panel: users, knowledge base, analytics, AI monitoring
5. ⬜ Phase 5 – Real-Time Chat (WebSockets + notifications)
6. 🟡 Phase 6 – AI Integration
   - ✅ Knowledge-base retrieval (BM25-lite), grounded answers with sources
   - ✅ Sentiment analysis, ticket classification, priority detection
   - ✅ Human handover with AI conversation summary
   - ✅ Ollama adapter (auto-falls back when no model is running)
   - ⬜ Embeddings + vector store, AI reply suggestions for agents, conversation summaries in agent UI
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
