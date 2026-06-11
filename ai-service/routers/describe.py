from fastapi import APIRouter
from pydantic import BaseModel
from typing import Any

router = APIRouter()


class DescriptionRequest(BaseModel):
    brand: str | None = None
    paintType: str | None = None
    color: str | None = None
    finishType: str | None = None
    category: str | None = None


@router.post('/description/generate')
def generate_description(payload: DescriptionRequest):
    templates = {
        'Interior': '{brand} {finishType} {paintType} in {color} shade. Ideal for interior walls and ceilings. Provides excellent coverage, easy application, and washable {finishType} finish that lasts for years.',
        'Exterior': '{brand} {finishType} {paintType} in {color} shade. Weather-resistant formula for exterior surfaces. Protects against rain, UV rays, and humidity.',
        'Primer': '{brand} {paintType} — base coat for {category} surfaces. Ensures strong adhesion, blocks stains, and extends topcoat life.',
        'default': '{brand} {paintType} in {color} shade with {finishType} finish. Professional-grade paint for long-lasting results.'
    }
    category = payload.category or 'default'
    template = templates.get(category, templates['default'])
    description = template.format(brand=payload.brand or '', paintType=payload.paintType or '', color=payload.color or '', finishType=payload.finishType or '', category=payload.category or '')
    return {'description': description}
