# Customer Panel

Everything on the Customer panel is live — no placeholders.

## The six services

| Service | Where | What happens |
|---|---|---|
| **Register & Login** | `/login` | Real JWT auth; new sign-ups become customers |
| **Chat with AI Assistant** | Assistant tab | Answers retrieved from the knowledge base, with sources shown |
| **Create Support Tickets** | Tickets tab → New ticket | AI sets category, priority and sentiment at creation |
| **Check Ticket Status** | Tickets tab / ticket detail | Live status badges, agent assignment, full thread |
| **View Previous Conversations** | History tab + chat sidebar | Every AI chat is saved and can be reopened |
| **Rate Support Experience** | Ticket detail, once resolved | 1–5 stars + comment; updates your average rating |

Plus **human handover**: "Talk to a human" turns the chat into a ticket with an AI summary.

## How the AI works today

```
question → tokenize → score published knowledge articles → answer + sources
                                     │
                                    Ollama running? → generate grounded reply
                                     │ no
                                  template answer from the top article
```

- **Retrieval** — BM25-lite keyword scoring over `knowledge_documents` (title 3×, tags 2×, body 1×, with a tiny stemmer so "refunds" matches "refund").
- **Generation** — if Ollama is reachable (`OLLAMA_BASE_URL`), the reply is generated from the retrieved context with a strict "don't invent policies" system prompt. Otherwise the top article is returned as the answer. **No paid API required, and no crash when Ollama isn't installed.**
- **Sentiment** — weighted keyword analysis → `positive` / `neutral` / `negative`.
- **Classification** — rule sets per category (billing, account, orders, technical, general).
- **Priority** — urgency keywords combined with sentiment (`charged twice` + angry → high).

Phase 6 swaps retrieval for embeddings and a vector store; the API contract stays the same.

## API endpoints

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| `POST` | `/api/tickets` | any signed-in | Create a ticket (AI triage applied) |
| `GET` | `/api/tickets` | customer: own · staff: all | List tickets |
| `GET` | `/api/tickets/{id}` | owner or staff | Ticket + thread |
| `POST` | `/api/tickets/{id}/messages` | owner or staff | Reply in the thread |
| `PATCH` | `/api/tickets/{id}/status` | agent/admin | Move to in_progress / resolved / closed |
| `POST` | `/api/tickets/{id}/rating` | owner, resolved only | 1–5 stars + comment (upsert) |
| `GET` | `/api/tickets/stats/summary` | signed-in | Dashboard counters |
| `POST` | `/api/conversations` | signed-in | Start an AI chat |
| `GET` | `/api/conversations` | customer: own | Chat history |
| `POST` | `/api/conversations/{id}/messages` | owner | Send a message, get an AI reply |
| `POST` | `/api/conversations/{id}/escalate` | owner | Human handover → ticket |

## Rules enforced

- A customer can only read, reply to, rate or delete **their own** tickets and conversations (403 otherwise).
- Ratings are accepted **only after** the ticket is `resolved` or `closed`.
- Only agents/admins can change ticket status.
- A closed ticket can't receive new replies.
- An escalated conversation can't take new AI messages — continue in the ticket.
- Deleting is limited to your own `open` tickets.

## Data model

```
users ──< tickets ──< messages            (thread)
  │          └──1:1 ticket_ratings
  └──< conversations ──< messages         (AI chat)
knowledge_documents                       (answer source)
```

## Test it

```bash
cd frontend && npm run smoke          # 29 assertions, login gate + customer panel
```

Seeded demo data: 3 tickets (one resolved and rated), 1 past AI chat, 10 knowledge articles.
