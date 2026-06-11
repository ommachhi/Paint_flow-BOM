import os
import io
import pymongo
import barcode
from barcode.writer import ImageWriter
from PIL import Image, ImageDraw, ImageFont

# Connect to MongoDB
client = pymongo.MongoClient('mongodb://127.0.0.1:27017/')
db = client['paintflow_ai']
products_col = db['products']

UPLOADS_DIR = os.path.join(os.getcwd(), 'uploads')
BARCODES_DIR = os.path.join(UPLOADS_DIR, 'barcodes')
FINAL_DIR = os.path.join(UPLOADS_DIR, 'final_products')

os.makedirs(BARCODES_DIR, exist_ok=True)
os.makedirs(FINAL_DIR, exist_ok=True)

IGNORED_FILES = {'catalog.png', 'types_of_paints_strip.png'}

# Get current max barcode
all_docs = list(products_col.find({}, {"barcode": 1}))
existing_barcodes = [d.get("barcode", "") for d in all_docs if d.get("barcode", "").startswith("PNT")]
if existing_barcodes:
    try:
        max_id = max(int(b.replace("PNT", "")) for b in existing_barcodes if b.replace("PNT", "").isdigit())
    except:
        max_id = 0
else:
    max_id = 0

processed_count = 0
barcodes_generated = 0
final_images_created = 0
db_updates = 0

for filename in os.listdir(UPLOADS_DIR):
    if not filename.lower().endswith('.png'):
        continue
    if filename in IGNORED_FILES:
        continue
        
    filepath = os.path.join(UPLOADS_DIR, filename)
    if not os.path.isfile(filepath):
        continue

    # Clean name for searching
    base_name = os.path.splitext(filename)[0].replace('_', ' ').title()
    
    # Check if product exists in DB by image path or name
    product = products_col.find_one({"image": f"uploads/{filename}"})
    if not product:
        product = products_col.find_one({"image": filename})
    if not product:
        product = products_col.find_one({"name": {"$regex": base_name, "$options": "i"}})
        
    if product and product.get("barcode"):
        code_num = product["barcode"]
    else:
        max_id += 1
        code_num = f"PNT{max_id:06d}"
        barcodes_generated += 1

    # Generate Barcode 800x180
    rv = barcode.get('code128', code_num, writer=ImageWriter())
    bc_raw_path = os.path.join(BARCODES_DIR, f"raw_{code_num}")
    rv.save(bc_raw_path)
    
    raw_bc = Image.open(f"{bc_raw_path}.png")
    # Resize barcode to roughly 800x140 to leave space for text
    bc_resized = raw_bc.resize((800, 140))
    
    bc_final = Image.new('RGB', (800, 180), color='white')
    bc_final.paste(bc_resized, (0, 0))
    d = ImageDraw.Draw(bc_final)
    try:
        font = ImageFont.truetype("arial.ttf", 30)
    except:
        font = ImageFont.load_default()
    
    text_w = d.textlength(code_num, font=font) if hasattr(d, 'textlength') else 150
    d.text(((800 - text_w) / 2, 145), code_num, fill='black', font=font)
    
    barcode_save_path = os.path.join(BARCODES_DIR, f"{code_num}.png")
    bc_final.save(barcode_save_path)
    os.remove(f"{bc_raw_path}.png")
    
    # Create 1024x1280 final image
    final_img = Image.new('RGB', (1024, 1280), color='white')
    
    # Original product
    orig_img = Image.open(filepath).convert("RGBA")
    
    # Resize original maintaining aspect ratio within 1024x980
    orig_w, orig_h = orig_img.size
    ratio = min(1024/orig_w, 980/orig_h)
    new_w = int(orig_w * ratio)
    new_h = int(orig_h * ratio)
    resized_orig = orig_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    # Create white background for original
    top_section = Image.new('RGB', (new_w, new_h), color='white')
    top_section.paste(resized_orig, mask=resized_orig.split()[3] if 'A' in resized_orig.getbands() else None)
    
    x_offset = (1024 - new_w) // 2
    y_offset = (980 - new_h) // 2
    final_img.paste(top_section, (x_offset, y_offset))
    
    # Paste barcode
    bc_x = (1024 - 800) // 2
    bc_y = 980 + (300 - 180) // 2
    final_img.paste(bc_final, (bc_x, bc_y))
    
    final_save_path = os.path.join(FINAL_DIR, filename)
    final_img.save(final_save_path, "PNG")
    final_images_created += 1
    
    # Update DB
    db_image_path = f"uploads/final_products/{filename}"
    if product:
        products_col.update_one(
            {"_id": product["_id"]},
            {"$set": {
                "image": db_image_path,
                "barcode": code_num,
                "stock": product.get("stock", 0),
                "price": product.get("price", 0)
            }}
        )
    else:
        # Create new product entry if missing
        products_col.insert_one({
            "name": base_name,
            "image": db_image_path,
            "imageUrl": f"/uploads/final_products/{filename}",
            "barcode": code_num,
            "code": code_num,
            "stock": 0,
            "price": 0,
            "brand": "PaintFlow",
            "category": "Accessories",
            "createdAt": "2026-06-08T00:00:00.000Z"
        })
    db_updates += 1
    processed_count += 1

print("--- SUMMARY ---")
print(f"Total Products Processed: {processed_count}")
print(f"Total Barcodes Generated: {barcodes_generated}")
print(f"Total Final Images Created: {final_images_created}")
print(f"MongoDB Products Updated: {db_updates}")
