"""The AI support assistant.

Everything here is deterministic and dependency-free by default, so the feature
works offline. If a local Ollama model is running, `answer()` upgrades the reply
from a knowledge-base template to free-form generation.
"""

import re

from sqlalchemy.orm import Session

from app.ai import llm
from app.ai.knowledge import search

# ---------------------------------------------------------------- sentiment ---

NEGATIVE_WORDS = {
    "angry", "furious", "terrible", "awful", "horrible", "worst", "useless",
    "broken", "broken", "refund", "cancel", "cancelled", "scam", "cheated",
    "frustrated", "frustrating", "annoyed", "annoying", "disappointed", "unacceptable",
    "failing", "failed", "error", "bug", "crash", "crashes", "stuck", "down",
    "late", "delayed", "never", "still", "again", "ridiculous", "pathetic", "urgent",
    "immediately", "waste", "hate", "upset", "worst", "poor", "slow", "locked",
}
POSITIVE_WORDS = {
    "thanks", "thank", "thankyou", "great", "awesome", "excellent", "perfect",
    "love", "amazing", "helpful", "appreciate", "wonderful", "fantastic", "good",
    "nice", "happy", "satisfied", "brilliant", "resolved",
}

# Words that mean the customer is emotionally escalated, even without insults.
STRONG_NEGATIVE = {"angry", "furious", "unacceptable", "scam", "cheated", "ridiculous", "pathetic", "hate"}


def analyze_sentiment(text: str) -> str:
    """Return 'negative' | 'neutral' | 'positive'."""
    words = re.findall(r"[a-z']+", (text or "").lower())
    if not words:
        return "neutral"

    neg = sum(1 for w in words if w in NEGATIVE_WORDS)
    pos = sum(1 for w in words if w in POSITIVE_WORDS)
    strong = sum(1 for w in words if w in STRONG_NEGATIVE)

    score = pos - neg - strong
    if score <= -2:
        return "negative"
    if score >= 2:
        return "positive"
    return "neutral"


# ------------------------------------------------------------- classification ---

CATEGORY_RULES: list[tuple[str, set[str]]] = [
    ("billing", {"billing", "invoice", "payment", "paid", "charge", "charged", "refund",
                 "subscription", "price", "pricing", "cost", "money", "transaction",
                 "credit", "debit", "receipt", "gst", "tax", "billing"}),
    ("account", {"login", "log", "password", "account", "signin", "sign", "locked",
                 "verify", "verification", "otp", "email", "profile", "reset",
                 "forgot", "2fa", "authentication", "access", "register"}),
    ("orders", {"order", "delivery", "shipping", "shipment", "tracking", "courier",
                "package", "parcel", "dispatch", "arrived", "return", "exchange",
                "address", "cod", "delivered"}),
    ("technical", {"error", "bug", "crash", "crashes", "loading", "slow", "broken",
                   "not", "working", "fails", "failed", "glitch", "freeze", "frozen",
                   "timeout", "server", "app", "website", "page", "button", "upload"}),
]

PRIORITY_HIGH = {
    "urgent", "asap", "immediately", "critical", "emergency", "outage", "down",
    "cannot", "can't", "unable", "locked", "fraud", "unauthorized", "charged twice",
    "double charged", "lost", "data", "security", "hacked", "not working", "failed",
}
PRIORITY_LOW = {"question", "wondering", "suggestion", "feedback", "curious", "maybe", "someday"}


def classify_category(text: str) -> str:
    """Pick the most likely ticket category from the text."""
    words = re.findall(r"[a-z']+", (text or "").lower())
    word_set = set(words)
    lowered = (text or "").lower()

    best_category, best_hits = "general", 0
    for category, keywords in CATEGORY_RULES:
        hits = sum(1 for k in keywords if k in word_set or (len(k) > 5 and k in lowered))
        if hits > best_hits:
            best_category, best_hits = category, hits

    return best_category


def detect_priority(text: str, sentiment: str = "neutral") -> str:
    """Return 'high' | 'medium' | 'low'."""
    lowered = (text or "").lower()
    words = set(re.findall(r"[a-z']+", lowered))

    high_hits = sum(1 for k in PRIORITY_HIGH if k in words or (len(k) > 6 and k in lowered))
    low_hits = sum(1 for k in PRIORITY_LOW if k in words)

    if high_hits >= 2 or (high_hits >= 1 and sentiment == "negative"):
        return "high"
    if low_hits >= 2 and high_hits == 0:
        return "low"
    return "medium"


def analyze(text: str) -> dict:
    """One call for all the ticket metadata the AI adds at creation time."""
    sentiment = analyze_sentiment(text)
    return {
        "sentiment": sentiment,
        "category": classify_category(text),
        "priority": detect_priority(text, sentiment),
    }


# ------------------------------------------------------------------- replies ---

GREETING_PATTERN = re.compile(r"^(hi|hello|hey|good (morning|afternoon|evening)|namaste)\b", re.I)

SYSTEM_PROMPT = (
    "You are the AI support assistant for AI SupportHub. Answer only from the "
    "provided knowledge base context. Be concise, friendly and specific. "
    "If the context does not contain the answer, say you don't have that "
    "information and offer to hand the customer to a human agent. "
    "Never invent policies, prices or timelines."
)


def answer(db: Session, question: str, history: list[dict] | None = None) -> dict:
    """Answer a customer question from the knowledge base.

    Returns: {answer, sources, confidence, used_llm, escalate_suggested}
    """
    question = (question or "").strip()
    if not question:
        return {
            "answer": "Ask me anything about your account, orders, billing or the product.",
            "sources": [],
            "confidence": "low",
            "used_llm": False,
            "escalate_suggested": False,
        }

    # Small talk shouldn't need a knowledge base lookup
    if GREETING_PATTERN.match(question) and len(question.split()) <= 4:
        return {
            "answer": (
                "Hello! 👋 I'm the SupportHub assistant. I can help with orders, "
                "billing, account access and technical issues. What's going on?"
            ),
            "sources": [],
            "confidence": "high",
            "used_llm": False,
            "escalate_suggested": False,
        }

    sources = search(db, question, limit=3)
    used_llm = False

    # Try the local model first, grounded in retrieved context
    if sources and llm.available():
        context = "\n\n".join(f"[{s['title']}]\n{s['content']}" for s in sources)
        prompt = (
            f"Knowledge base context:\n{context}\n\n"
            f"Customer question: {question}\n\nAnswer:"
        )
        generated = llm.generate(prompt, system=SYSTEM_PROMPT)
        if generated:
            return {
                "answer": generated,
                "sources": [{"id": s["id"], "title": s["title"]} for s in sources],
                "confidence": "high",
                "used_llm": True,
                "escalate_suggested": False,
            }

    if sources:
        primary = sources[0]
        parts = [f"**{primary['title']}**\n\n{primary['content']}"]
        if len(sources) > 1:
            related = ", ".join(s["title"] for s in sources[1:])
            parts.append(f"\n\nRelated articles you can also check: {related}.")
        parts.append("\n\nDid that solve it? If not, I can connect you to a human agent.")
        return {
            "answer": "\n".join(parts),
            "sources": [{"id": s["id"], "title": s["title"]} for s in sources],
            "confidence": "medium",
            "used_llm": used_llm,
            "escalate_suggested": False,
        }

    return {
        "answer": (
            "I couldn't find that in our knowledge base, so I don't want to guess. "
            "A human agent can take a proper look — shall I create a support ticket "
            "and hand this conversation over?"
        ),
        "sources": [],
        "confidence": "low",
        "used_llm": False,
        "escalate_suggested": True,
    }


def summarize_conversation(messages: list[dict]) -> str:
    """Build a short handover summary for the agent."""
    if not messages:
        return "No messages yet."

    customer_lines = [m["content"] for m in messages if m.get("sender_role") == "customer"]
    ai_lines = [m["content"] for m in messages if m.get("sender_role") == "ai"]

    topic = customer_lines[0][:200] if customer_lines else "No customer message"
    combined = " ".join(customer_lines)
    analysis = analyze(combined)

    lines = [
        f"Topic: {topic}",
        f"Customer messages: {len(customer_lines)} · AI replies: {len(ai_lines)}",
        f"Detected intent category: {analysis['category']}",
        f"Customer sentiment: {analysis['sentiment']}",
        f"Suggested priority: {analysis['priority']}",
    ]
    if len(customer_lines) > 1:
        lines.append(f"Latest customer message: {customer_lines[-1][:200]}")
    lines.append("AI could not resolve this from the knowledge base.")
    return "\n".join(lines)
