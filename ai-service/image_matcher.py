from __future__ import annotations

from dataclasses import dataclass
from typing import Any

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except Exception:  # pragma: no cover
    TfidfVectorizer = None
    cosine_similarity = None


@dataclass
class MatchItem:
    productId: str
    name: str
    score: float


DEFAULT_CATALOG = [
    {"productId": "prod-1", "name": "Royale Shyne", "keywords": "Asian Paints Royale Shyne Emulsion White"},
    {"productId": "prod-2", "name": "Apex Exterior", "keywords": "Asian Paints Apex Exterior Acrylic Ivory"},
    {"productId": "prod-3", "name": "WeatherCoat", "keywords": "Berger WeatherCoat Exterior Satin"},
    {"productId": "prod-4", "name": "Silk Glamour", "keywords": "Berger Silk Glamour Interior Silk Cream"},
]


def match_product(raw_text: str, catalog: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    catalog = catalog or DEFAULT_CATALOG
    corpus = [item["keywords"] for item in catalog] + [raw_text]

    if TfidfVectorizer is not None and cosine_similarity is not None:
        matrix = TfidfVectorizer().fit_transform(corpus)
        scores = cosine_similarity(matrix[-1], matrix[:-1]).flatten()
    else:
        scores = [simple_score(raw_text, item["keywords"]) for item in catalog]

    top_matches = [
        MatchItem(productId=item["productId"], name=item["name"], score=float(score) * 100)
        for item, score in sorted(zip(catalog, scores), key=lambda pair: pair[1], reverse=True)[:3]
    ]

    best_score = top_matches[0].score if top_matches else 0
    return {
        "matched": best_score >= 40,
        "confidence": round(best_score, 2),
        "topMatches": [item.__dict__ for item in top_matches],
    }


def simple_score(left: str, right: str) -> float:
    left_tokens = set(tokenize(left))
    right_tokens = set(tokenize(right))
    if not left_tokens or not right_tokens:
        return 0.0
    return len(left_tokens & right_tokens) / len(left_tokens | right_tokens)


def tokenize(text: str) -> list[str]:
    return [token for token in text.lower().replace("/", " ").replace("-", " ").split() if token]
