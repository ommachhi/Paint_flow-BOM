import os
import shutil
from PIL import Image

src_image_path = r"C:\Users\Net\.gemini\antigravity\brain\f919544e-743d-4c88-9625-c9e7d764df8f\media__1780552424905.jpg"
prev_brain_dir = r"C:\Users\Net\.gemini\antigravity\brain\148d9ed9-67e6-48e0-b3c1-517fce972aee"
uploads_dir = os.path.join(os.getcwd(), "uploads")

print(f"Creating/emptying uploads folder: {uploads_dir}")
if os.path.exists(uploads_dir):
    shutil.rmtree(uploads_dir)
os.makedirs(uploads_dir, exist_ok=True)

# 1. Copy the 9 paint images from the previous conversation (if they exist)
paint_images_mapping = {
    "royale_interior_emulsion.png": "royale_interior_emulsion_1780482820196.png",
    "apox_exterior_emulsion.png": "apox_exterior_emulsion_1780482837415.png",
    "trucare_acrylic_emulsion.png": "trucare_acrylic_emulsion_1780482872723.png",
    "synthetic_enamel.png": "synthetic_enamel_1780482890068.png",
    "distemper_paint.png": "distemper_paint_1780482907376.png",
    "trucare_primer.png": "trucare_primer_1780482924951.png",
    "woodstck_wood_paint.png": "woodstck_wood_paint_1780482942766.png",
    "metaltscn_metal_paint.png": "metaltscn_metal_paint_1780482955304.png",
    "texture_paint.png": "texture_paint_1780482970416.png"
}

for dest_name, src_name in paint_images_mapping.items():
    src_path = os.path.join(prev_brain_dir, src_name)
    dest_path = os.path.join(uploads_dir, dest_name)
    if os.path.exists(src_path):
        shutil.copyfile(src_path, dest_path)
        print(f"Copied paint image: {dest_name}")
    else:
        print(f"Warning: {src_path} not found.")

# 2. Crop tools and equipment from the main image
img = Image.open(src_image_path)

# PAINTING TOOLS & EQUIPMENT (4x3 grid)
tools_grid = [
    # Row 0
    {"name": "paint_brush.png", "col": 0, "row": 0},
    {"name": "roller_brush.png", "col": 1, "row": 0},
    {"name": "paint_roller_handle.png", "col": 2, "row": 0},
    {"name": "paint_tray.png", "col": 3, "row": 0},
    # Row 1
    {"name": "extension_pole.png", "col": 0, "row": 1},
    {"name": "painters_tape.png", "col": 1, "row": 1},
    {"name": "paint_scraper.png", "col": 2, "row": 1},
    {"name": "putty_knife.png", "col": 3, "row": 1},
    # Row 2
    {"name": "sand_paper.png", "col": 0, "row": 2},
    {"name": "paint_stirrer.png", "col": 1, "row": 2},
    {"name": "measuring_tape.png", "col": 2, "row": 2},
    {"name": "drop_cloth.png", "col": 3, "row": 2}
]

# x-spacing and y-spacing for tools
x_start = 645
col_w = (1015 - 645) / 4.0
y_start = 50
row_h = (326 - 50) / 3.0

for item in tools_grid:
    x0 = int(x_start + item["col"] * col_w)
    x1 = int(x0 + col_w)
    y0 = int(y_start + item["row"] * row_h)
    y1 = int(y0 + row_h)
    
    cropped = img.crop((x0, y0, x1, y1))
    cropped = cropped.crop((3, 3, cropped.width - 3, cropped.height - 3))
    cropped.save(os.path.join(uploads_dir, item["name"]))
    print(f"Cropped tool image: {item['name']}")

# PAINTING EQUIPMENT (4x1 grid)
equipment_grid = [
    {"name": "spray_gun.png", "col": 0},
    {"name": "airless_paint_sprayer.png", "col": 1},
    {"name": "electric_mixer.png", "col": 2},
    {"name": "bucket.png", "col": 3}
]

y_start_eq = 356
row_h_eq = 450 - 356

for item in equipment_grid:
    x0 = int(x_start + item["col"] * col_w)
    x1 = int(x0 + col_w)
    y0 = y_start_eq
    y1 = y_start_eq + row_h_eq
    
    cropped = img.crop((x0, y0, x1, y1))
    cropped = cropped.crop((3, 3, cropped.width - 3, cropped.height - 3))
    cropped.save(os.path.join(uploads_dir, item["name"]))
    print(f"Cropped equipment image: {item['name']}")

# PAINT ACCESSORIES (6x1 grid)
accessories_grid = [
    {"name": "paint_thinner.png", "col": 0},
    {"name": "wall_putty.png", "col": 1},
    {"name": "waterproofing_compound.png", "col": 2},
    {"name": "the_cleaner.png", "col": 3},
    {"name": "wood_filler.png", "col": 4},
    {"name": "crack_filler.png", "col": 5}
]

col_w_6 = (1015 - 645) / 6.0
y_start_acc = 480
row_h_acc = 572 - 480

for item in accessories_grid:
    x0 = int(x_start + item["col"] * col_w_6)
    x1 = int(x0 + col_w_6)
    y0 = y_start_acc
    y1 = y_start_acc + row_h_acc
    
    cropped = img.crop((x0, y0, x1, y1))
    cropped = cropped.crop((3, 3, cropped.width - 3, cropped.height - 3))
    cropped.save(os.path.join(uploads_dir, item["name"]))
    print(f"Cropped accessory image: {item['name']}")

# SURFACE PREPARATION ITEMS (6x1 grid)
prep_grid = [
    {"name": "wall_primer.png", "col": 0},
    {"name": "sealant.png", "col": 1},
    {"name": "gap_filler.png", "col": 2},
    {"name": "acrylic_putty.png", "col": 3},
    {"name": "sand_paper_fine.png", "col": 4},
    {"name": "surface_cleaner.png", "col": 5}
]

y_start_prep = 602
row_h_prep = 680 - 602

for item in prep_grid:
    x0 = int(x_start + item["col"] * col_w_6)
    x1 = int(x0 + col_w_6)
    y0 = y_start_prep
    y1 = y_start_prep + row_h_prep
    
    cropped = img.crop((x0, y0, x1, y1))
    cropped = cropped.crop((3, 3, cropped.width - 3, cropped.height - 3))
    cropped.save(os.path.join(uploads_dir, item["name"]))
    print(f"Cropped surface prep image: {item['name']}")

print("Image cropping complete!")
