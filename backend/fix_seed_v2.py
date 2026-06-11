import re
import os

seed_path = r"e:\New folder\paintflow-ai\backend\seed-all-products.js"

with open(seed_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace schema definition
schema_block_pattern = r"const ProductSchema = new mongoose\.Schema\([\s\S]+?\);\s*const ProductModel"

new_schema_block = """const ProductSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ['Interior', 'Exterior', 'Primer', 'Enamel', 'Putty', 'Special Finish', 'Floor Paint', 'Tools', 'Chemical'],
    },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    gst: { type: Number, required: true, enum: [0, 5, 12, 18, 28] },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    color: { type: String, default: '' },
    size: { type: String, default: 'Other' },
    paintType: { type: String, default: '' },
    finishType: { type: String, default: 'Other' },
    imageUrl: { type: String, default: '' },
    barcode: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

const ProductModel"""

content = re.sub(schema_block_pattern, new_schema_block, content)

# Make sure all products have code field
# Run a regex to ensure "code: '...'" exists for every product.
# We will do it by finding any dictionary inside productsData that has barcode but not code.
# Since we already ran the first regex, some might have it, some might not.
# Let's write a python function to parse and fix each product entry.
def parse_and_fix_products(txt):
    # Split by the list items
    # Actually, a simple pattern match: for every product block, ensure both code and barcode are present and identical.
    # Let's find matches for: name: '...', followed by other fields, barcode: '...'
    # If code: '...' is not in that block, add it.
    pass

# Let's clean up any existing code fields first to avoid double addition, and then do a clean insert of code: 'barcode_val'
# Remove any existing code lines inside productsData
txt_clean = re.sub(r"\bcode:\s*'[^']+',\n\s*", "", content)

# Now insert it cleanly before barcode
def insert_code(match):
    barcode_line = match.group(0)
    barcode_val = match.group(1)
    return f"code: '{barcode_val}',\n    {barcode_line}"

fixed_content = re.sub(r"barcode:\s*'([^']+)'", insert_code, txt_clean)

with open(seed_path, 'w', encoding='utf-8') as f:
    f.write(fixed_content)

print("seed-all-products.js schema and data updated successfully!")
os.remove(r"e:\New folder\paintflow-ai\backend\fix_seed.py")
