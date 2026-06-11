from __future__ import annotations

import os
from typing import Any

try:
    from anthropic import Anthropic
except Exception:  # pragma: no cover
    Anthropic = None


def generate_description(payload: dict[str, Any]) -> str:
    name = payload.get("name", "Paint product")
    brand = payload.get("brand", "PaintFlow AI")
    category = payload.get("category", "paint")
    paint_type = payload.get("paintType", "Emulsion")
    color = payload.get("color", "white")
    size = payload.get("size", "10L")

    if Anthropic is not None and os.getenv("ANTHROPIC_API_KEY"):
        client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
        message = client.messages.create(
            model=os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-20240620"),
            max_tokens=160,
            temperature=0.4,
            messages=[
                {
                    "role": "user",
                    "content": (
                        f"Write a concise product description for {name} by {brand}. "
                        f"Category: {category}. Type: {paint_type}. Color: {color}. Size: {size}. "
                        "Keep it professional, sales-friendly, and under 40 words."
                    ),
                }
            ],
        )
        return message.content[0].text.strip()

    return (
        f"{name} by {brand} is a premium {category.lower()} solution designed for long-lasting coverage, "
        f"smooth application, and a refined {color.lower()} finish in {size}."
    )
