from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any
import requests
from difflib import SequenceMatcher

router = APIRouter()


class MatchRequest(BaseModel):
    ocrResult: dict[str, Any]
    productsApiUrl: str | None = None
    catalog: list[dict[str, Any]] | None = None


def fuzzy_score(a: str, b: str) -> float:
    return SequenceMatcher(None, a.lower(), b.lower()).ratio() * 100


@router.post('/match/product')
def match_product(req: MatchRequest):
    ocr = req.ocrResult
    if not ocr:
        raise HTTPException(status_code=400, detail='ocrResult required')

    catalog = req.catalog or []
    if not catalog and req.productsApiUrl:
        try:
            r = requests.get(req.productsApiUrl, timeout=5)
            data = r.json()
            catalog = data.get('data', {}).get('products', [])
        except Exception:
            catalog = []

    # fallback empty catalog handled
    scores = []
    for p in catalog:
        score = 0
        if p.get('brand') and ocr.get('brand') and p.get('brand').lower() == (ocr.get('brand') or '').lower():
            score += 40
        name_score = fuzzy_score(p.get('name', ''), ocr.get('rawText', ''))
        if name_score >= 70:
            score += 30
        if p.get('paintType') and ocr.get('paintType') and p.get('paintType').lower() == (ocr.get('paintType') or '').lower():
            score += 15
        if p.get('size') and ocr.get('size') and p.get('size').lower() == (ocr.get('size') or '').lower():
            score += 10
        if p.get('color') and ocr.get('color') and p.get('color').lower() == (ocr.get('color') or '').lower():
            score += 5
        scores.append({'productId': p.get('_id') or p.get('productId'), 'name': p.get('name'), 'brand': p.get('brand'), 'score': score, 'imageUrl': p.get('imageUrl')})

    scores.sort(key=lambda x: x['score'], reverse=True)
    top = scores[:3]
    matched = top and top[0]['score'] >= 60
    confidence = float(top[0]['score']) if top else 0.0
    return {'matched': matched, 'confidence': confidence, 'topMatches': top}
