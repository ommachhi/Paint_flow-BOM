from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import Any
import numpy as np
import cv2
import easyocr
import re

router = APIRouter()

BRANDS = ['Asian Paints','Berger','Nerolac','Dulux','Indigo','Kansai','Shalimar','Jotun','Nippon']
PAINT_TYPES = ['Emulsion','Enamel','Primer','Distemper','Putty','Wood Stain','Varnish','Lacquer']
SIZES_REGEX = r'\b(500ml|1L|4L|10L|20L|40kg|20kg|10kg|5kg|1kg)\b'
COLORS = ['White','Off White','Cream','Yellow','Red','Blue','Green','Grey','Brown','Black','Beige','Ivory']

# Initialize the EasyOCR reader once at the module level to avoid loading it on every request
reader = easyocr.Reader(['en'], gpu=False)

def preprocess_image_bytes(image_bytes: bytes) -> Any:
    arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError('Unable to decode image')
    return img


@router.post('/ocr/extract')
async def ocr_extract(file: UploadFile = File(...)):
    try:
        image_bytes = await file.read()
        processed = preprocess_image_bytes(image_bytes)
        results = reader.readtext(processed)
        raw_text = ' '.join([r[1] for r in results])
        avg_conf = float(sum([r[2] for r in results]) / len(results)) if results else 0.0

        # simple parsing
        brand = next((b for b in BRANDS if b.lower() in raw_text.lower()), None)
        size_match = re.search(SIZES_REGEX, raw_text, flags=re.IGNORECASE)
        size = size_match.group(1) if size_match else None
        paint_type = next((p for p in PAINT_TYPES if p.lower() in raw_text.lower()), None)
        finish = next((f for f in ['Matte','Silk','Satin','Gloss','Semi-Gloss'] if f.lower() in raw_text.lower()), None)
        color = next((c for c in COLORS if c.lower() in raw_text.lower()), None)

        return {
            'brand': brand,
            'size': size,
            'paintType': paint_type,
            'finishType': finish,
            'color': color,
            'rawText': raw_text,
            'overallConfidence': round(avg_conf * 100, 1) if results else 0.0,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
