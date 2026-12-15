"""Optional local-LLM integration (Ollama).

The app works fully without Ollama — `available()` returns False and the
assistant falls back to knowledge-base answers. Point OLLAMA_BASE_URL at a
running Ollama instance to get free-form generation.
"""

import time

import httpx

from app.core.config import get_settings

settings = get_settings()

_cache: dict[str, tuple[float, bool]] = {}
_CACHE_SECONDS = 30


def available() -> bool:
    """Is an Ollama server reachable? Cached briefly to keep requests fast."""
    now = time.time()
    cached = _cache.get("ollama")
    if cached and now - cached[0] < _CACHE_SECONDS:
        return cached[1]

    ok = False
    try:
        response = httpx.get(f"{settings.OLLAMA_BASE_URL}/api/tags", timeout=1.5)
        ok = response.status_code == 200
    except Exception:
        ok = False

    _cache["ollama"] = (now, ok)
    return ok


def generate(prompt: str, system: str | None = None, timeout: float = 30.0) -> str | None:
    """Generate text with the local model. Returns None on any failure."""
    if not available():
        return None

    try:
        response = httpx.post(
            f"{settings.OLLAMA_BASE_URL}/api/generate",
            json={
                "model": settings.OLLAMA_MODEL,
                "prompt": prompt,
                "system": system or "",
                "stream": False,
                "options": {"temperature": 0.3, "num_predict": 300},
            },
            timeout=timeout,
        )
        if response.status_code != 200:
            return None
        text = (response.json().get("response") or "").strip()
        return text or None
    except Exception:
        return None
