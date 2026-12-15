from fastapi import APIRouter

router = APIRouter()


@router.get("/health/detail")
def health_detail():
    return {
        "status": "ok",
        "checks": {
            "api": "up",
            "database": "not-configured-yet (Phase 2)",
            "ai": "not-configured-yet (Phase 6)",
        },
    }
