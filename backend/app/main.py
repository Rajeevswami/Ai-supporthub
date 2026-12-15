from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.routes import health

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered customer support platform — Customer, Agent & Admin panels with RAG chatbot.",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow frontend dev server (and preview hosts in dev)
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
        "version": "0.1.0",
        "phase": "Phase 1 — Project Setup",
        "docs": "/docs",
        "health": "/api/health",
        "panels": ["customer", "agent", "admin"],
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "env": settings.APP_ENV}


# Include route modules
app.include_router(health.router, prefix="/api", tags=["Health"])


@app.exception_handler(404)
def not_found_handler(request, exc):
    return JSONResponse(status_code=404, content={"detail": "Not found"})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
