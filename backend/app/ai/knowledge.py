"""Knowledge-base retrieval.

Keyword/BM25-lite scoring today; Phase 6 replaces `search()` with embeddings
and a vector store. Callers only see `search()`, so the swap is contained.
"""

import math
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.knowledge import KnowledgeDocument

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be", "been",
    "to", "of", "in", "on", "for", "with", "at", "by", "from", "as", "it", "this",
    "that", "these", "those", "i", "you", "my", "your", "we", "our", "me", "do",
    "does", "did", "can", "could", "would", "should", "will", "not", "no", "yes",
    "how", "what", "when", "where", "why", "who", "if", "then", "so", "please",
    "help", "need", "want", "have", "has", "had", "get", "got", "just", "very",
}


def _stem(word: str) -> str:
    """Tiny suffix stripper — enough to match 'refunds' to 'refund'."""
    for suffix in ("ing", "ies", "es", "ed", "s"):
        if len(word) > len(suffix) + 3 and word.endswith(suffix):
            return word[: -len(suffix)]
    return word


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return [_stem(w) for w in words if w not in STOPWORDS and len(w) > 2]


def _score(query_tokens: set[str], doc: KnowledgeDocument) -> float:
    if not query_tokens:
        return 0.0

    title_tokens = set(tokenize(doc.title))
    tag_tokens = set(tokenize(doc.tags))
    body_tokens = set(tokenize(doc.content))

    score = 0.0
    for token in query_tokens:
        if token in title_tokens:
            score += 3.0
        if token in tag_tokens:
            score += 2.0
        if token in body_tokens:
            score += 1.0
    return score


def search(db: Session, query: str, limit: int = 3, min_score: float = 1.0) -> list[dict]:
    """Return the most relevant published articles for a query."""
    docs = db.scalars(
        select(KnowledgeDocument).where(KnowledgeDocument.is_published.is_(True))
    ).all()

    query_tokens = set(tokenize(query))
    if not query_tokens:
        return []

    scored = [(doc, _score(query_tokens, doc)) for doc in docs]
    scored = [(doc, s) for doc, s in scored if s >= min_score]
    scored.sort(key=lambda pair: pair[1], reverse=True)

    return [
        {
            "id": doc.id,
            "title": doc.title,
            "content": doc.content,
            "category": doc.category,
            "score": round(score, 2),
        }
        for doc, score in scored[:limit]
    ]


def suggest_articles(db: Session, query: str, limit: int = 3) -> list[dict]:
    """Same search but lenient — used for 'you might find this useful' hints."""
    return search(db, query, limit=limit, min_score=0.5)


def vocabulary_size(session_docs: int) -> float:
    """Placeholder for an IDF term used once the KB grows."""
    return math.log(1 + max(session_docs, 1))
