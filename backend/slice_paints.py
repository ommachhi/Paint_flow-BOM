from PIL import Image
import os

img = Image.open(r"C:\Users\Net\.gemini\antigravity\brain\9f09bde4-0270-40fa-9f16-f051c63b7296\media__1780636985897.jpg")
uploads_dir = os.path.join(os.getcwd(), "uploads")
os.makedirs(uploads_dir, exist_ok=True)

# Let's define the vertical coordinates of the paint cans row
# y_start = 230, y_end = 430 is the strip. Let's slice into 9 columns
col_width = 630 / 9.0  # 70.0 px

paint_names = [
    "royale_interior_emulsion.png",
    "apox_exterior_emulsion.png",
    "trucare_acrylic_emulsion.png",
    "synthetic_enamel.png",
    "distemper_paint.png",
    "trucare_primer.png",
    "woodstck_wood_paint.png",
    "metaltscn_metal_paint.png",
    "texture_paint.png"
]

# Let's crop each column from the strip and save
for i, name in enumerate(paint_names):
    x0 = int(5 + i * col_width)
    x1 = int(5 + (i + 1) * col_width)
    
    # We want to crop just the paint can, which is located in the middle of each column
    # Let's crop from y = 265 to 395 (approx. height of paint cans)
    can = img.crop((x0, 265, x1, 395))
    can.save(os.path.join(uploads_dir, name))
    print(f"Saved {name} with size {can.size}")
