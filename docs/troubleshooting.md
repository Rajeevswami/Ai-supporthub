# Troubleshooting

## The preview shows raw JSON, a blank page, or won't load

There are two ways to open the app, and they behave differently:

| URL | Serves | Use it for |
|---|---|---|
| `http://localhost:5173` | Vite dev server (live reload) | Development — edits appear instantly |
| `http://localhost:8000` | Built app from `frontend/dist` **plus** the API | The simplest preview / "production mode" |

**If a preview shows a wall of JSON**, it is pointing at the API port. Since `backend/app/main.py`
now serves the built frontend at `/` whenever `frontend/dist` exists, port 8000 shows the actual
app — the JSON moved to `/api/info`.

If the app on port 8000 looks out of date, rebuild it:

```bash
cd frontend && npm run build
```

The dev server (5173) is unaffected by the build; it always compiles from `src/`.

**If both ports fail**, the servers aren't running:

```bash
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000     # terminal 1
cd frontend && npm run dev                                        # terminal 2
```

Check: `curl localhost:8000/api/health` and `curl -I localhost:5173`.

## "Login succeeds but I'm immediately sent back" / 401 errors

The signature in the backend log is:

```
POST /api/auth/login            200 OK      <- credentials were fine
GET  /api/tickets/stats/summary 401 Unauthorized
GET  /api/conversations         401 Unauthorized
```

Login worked; the **token didn't travel with the next request**. The backend now logs the
exact reason on every rejection:

| Log line | Meaning | Fix |
|---|---|---|
| `AUTH FAILED (no token sent)` | The browser sent no `Authorization` header | Usually a stale bundle or blocked storage — hard refresh (Ctrl/Cmd+Shift+R) |
| `AUTH FAILED (invalid token)` | Signed with a different `SECRET_KEY` | `.env` changed after login — sign in again |
| `AUTH FAILED (expired token)` | Session ran past `ACCESS_TOKEN_EXPIRE_MINUTES` | Sign in again |
| `AUTH FAILED (unknown user id=N)` | Token is older than the database it points at | Database was reset — sign in again or re-register |
| `AUTH FAILED (deactivated user id=N)` | `is_active = false` | Re-enable the account |

### Fixes applied for this

1. **The token now lives in memory** and is mirrored to `localStorage` only as a convenience.
   Previously it was read from storage on every request, so a browser that blocked or
   partitioned storage silently sent no credentials. Regression test: `npm run smoke:session`
   (it deliberately makes `localStorage` throw).
2. **Every 401 explains itself** in the UI ("Your session expired…", "Your sign-in could not be
   carried over…") instead of a silent bounce back to the login page.
3. **A build stamp on the login page** — e.g. `build 2026-12-15 07:05 UTC`. If it doesn't change
   after I ship a fix, the browser is running a stale bundle: hard refresh.

### If it happens again

1. Check the login page footer build stamp is current.
2. `GET /api/health` should return 200.
3. In DevTools → Network, click the failing request and look for the `Authorization: Bearer …`
   header. Missing → client-side storage/bundle problem. Present but still 401 → check the
   backend log line to see which token problem it is.

## "Cannot reach the server"

The frontend proxies `/api` to `http://localhost:8000`. Start the backend:

```bash
cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Login page shows but the demo cards don't work

The demo accounts only exist if `SEED_DEMO_USERS=true` **and** the database was empty at
startup. Restart the backend once with seeding enabled, or register a new account.

## Changed `.env` and everything broke

Changing `SECRET_KEY` invalidates every issued token (everyone is logged out — that's intended).
Changing `DATABASE_URL` points at a different database, so tokens can reference users that no
longer exist; the "unknown user" message tells you so.

## Vite says "Could not Fast Refresh"

Fixed by moving `homePathForRole` into `src/utils/roles.js` — a module can't export both a React
component and a plain function and still hot-reload. If it reappears, check for the same pattern.
