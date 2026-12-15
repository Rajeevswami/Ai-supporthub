from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.routes import auth, health
from app.services.seed import DEMO_PASSWORD, seed_demo_users

# Import models so Base.metadata knows every table before create_all()
import app.models  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create tables and demo accounts on startup."""
    Base.metadata.create_all(bind=engine)

    if settings.SEED_DEMO_USERS:
        db = SessionLocal()
        try:
            created = seed_demo_users(db)
            if created:
                print(f"[seed] Demo accounts created: {', '.join(created)}")
                print(f"[seed] Demo password for all: {DEMO_PASSWORD}")
        finally:
            db.close()

    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered customer support platform — Customer, Agent & Admin panels with RAG chatbot.",
    version="0.2.0",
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


@app.get("/", tags=["Root"])
def root():
    return {
        "name": settings.APP_NAME,
        "version": "0.2.0",
        "phase": "Phase 2 partial — Authentication (login gate)",
        "docs": "/docs",
        "health": "/api/health",
        "panels": ["customer", "agent", "admin"],
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "env": settings.APP_ENV}


app.include_router(health.router, prefix="/api", tags=["Health"])
app.include_router(auth.router, prefix="/api", tags=["Authentication"])


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
