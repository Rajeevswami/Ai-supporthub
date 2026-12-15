from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.routes import auth, conversations, health, tickets
from app.services.seed import DEMO_PASSWORD, seed_all

# Import models so Base.metadata knows every table before create_all()
import app.models  # noqa: F401

settings = get_settings()

# Optional: serve the built React app from this same server.
# Run `cd frontend && npm run build` and http://localhost:8000 shows the app,
# which makes deployment (and previews) single-port. API routes take priority.
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
SPA_INDEX = FRONTEND_DIST / "index.html"
SERVE_FRONTEND = SPA_INDEX.is_file()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create tables and seed demo data on startup."""
    Base.metadata.create_all(bind=engine)

    if settings.SEED_DEMO_USERS:
        db = SessionLocal()
        try:
            created = seed_all(db)
            if created["users"]:
                print(f"[seed] Demo accounts created: {', '.join(created['users'])}")
                print(f"[seed] Demo password for all: {DEMO_PASSWORD}")
            if created["articles"]:
                print(f"[seed] Knowledge base: {created['articles']} articles")
            if created["tickets"]:
                print(f"[seed] Demo tickets: {created['tickets']}")
        finally:
            db.close()

    if SERVE_FRONTEND:
        print(f"[static] Serving built frontend from {FRONTEND_DIST}")
    else:
        print("[static] No frontend build found — run: cd frontend && npm run build")

    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered customer support platform — Customer, Agent & Admin panels with RAG chatbot.",
    version="0.3.1",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS — permissive in development, strict list in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.APP_ENV == "development" else settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

INFO = {
    "name": settings.APP_NAME,
    "version": "0.3.1",
    "phase": "Phase 4 (partial) — Customer panel: AI chat, tickets, ratings",
    "docs": "/docs",
    "health": "/api/health",
    "panels": ["customer", "agent", "admin"],
}


@app.get("/api/info", tags=["Root"])
def api_info():
    """Machine-readable summary of the service (never shadows the SPA)."""
    return {**INFO, "frontend_served_here": SERVE_FRONTEND}


@app.get("/", tags=["Root"], include_in_schema=False)
def root():
    """The app when a frontend build exists, otherwise a JSON pointer."""
    if SERVE_FRONTEND:
        return FileResponse(SPA_INDEX)
    return INFO


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "env": settings.APP_ENV}


app.include_router(health.router, prefix="/api", tags=["Health"])
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(tickets.router, prefix="/api")
app.include_router(conversations.router, prefix="/api")


# --------------------------------------------------------------------------
# SPA fallback — registered last so every /api route above wins.
# React Router owns the URLs, so unknown paths return index.html.
# --------------------------------------------------------------------------
if SERVE_FRONTEND:

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        if full_path.startswith(("api/", "docs", "redoc", "openapi.json")):
            raise HTTPException(status_code=404, detail="Not found")

        candidate = (FRONTEND_DIST / full_path).resolve()
        # Never serve outside the build directory
        if FRONTEND_DIST.resolve() in candidate.parents and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(SPA_INDEX)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
