from fastapi import APIRouter, File, UploadFile
from fastapi.responses import JSONResponse
import io
import re

router = APIRouter(prefix="/scanner", tags=["scanner"])

async def extract_text_with_easyocr(image_bytes: bytes) -> str:
    # Fallback placeholder for OCR, actual logic should be imported or implemented
    return ""

@router.post("/scan-barcode")
async def process_barcode_scan_endpoint(file: UploadFile = File(...)):
    image_bytes = await file.read()
    result = await process_barcode_scan(image_bytes)
    return JSONResponse(content=result)

async def process_barcode_scan(image_bytes: bytes) -> dict:
    """
    Scan barcode from image and return exact code string.
    Returns raw barcode value — backend does the MongoDB lookup.
    """
    # Use pyzbar or zxing for barcode decode (not OCR for barcodes)
    try:
        from pyzbar.pyzbar import decode
        from PIL import Image
        
        img = Image.open(io.BytesIO(image_bytes))
        barcodes = decode(img)
        
        if barcodes:
            barcode_value = barcodes[0].data.decode('utf-8').strip()
            return {
                "success": True,
                "barcode": barcode_value,   # e.g., "PNT000008"
                "type": barcodes[0].type    # e.g., "CODE128"
            }
    except Exception as e:
        print("Barcode decode error:", e)
    
    # Fallback: OCR if barcode decode fails
    try:
        # Assuming ocr_engine.py has the function, import it dynamically to avoid circular dependencies
        from ocr_engine import EasyOCRManager
        ocr = EasyOCRManager()
        results = ocr.reader.readtext(image_bytes)
        ocr_text = " ".join([res[1] for res in results])
        pnt_pattern = re.search(r'PNT\d{6}', ocr_text, re.IGNORECASE)
        if pnt_pattern:
            return {
                "success": True, 
                "barcode": pnt_pattern.group(0).upper(),
                "type": "OCR_FALLBACK"
            }
    except Exception as e:
        print("OCR fallback error:", e)
    
    return {"success": False, "barcode": None}
