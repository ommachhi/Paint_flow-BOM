import os
import shutil
from PIL import Image

# Directories
brain_dir = r"C:\Users\Net\.gemini\antigravity\brain\4385467d-cff7-43a7-a1ed-71d232a51ae2"
uploads_dir = r"e:\New folder\paintflow-ai\backend\uploads"
high_res_path = os.path.join(uploads_dir, "Gemini_Generated_Image_419x2m419x2m419x.png")

# 1. Mappings of generated images in brain_dir to destination filenames
generated_mappings = {
    "royale_interior_emulsion.png": "royale_interior_emulsion_1780640574828.png",
    "paint_brush.png": "paint_brush_1780640592735.png",
    "roller_brush.png": "roller_brush_1780640608753.png",
    "paint_roller_handle.png": "paint_roller_handle_1780640626473.png",
    "paint_tray.png": "paint_tray_1780640641648.png",
    "extension_pole.png": "extension_pole_1780640659070.png"
}

print("=== 1. Copying generated HD images from brain ===")
for dest_name, src_name in generated_mappings.items():
    src_path = os.path.join(brain_dir, src_name)
    dest_path = os.path.join(uploads_dir, dest_name)
    if os.path.exists(src_path):
        shutil.copyfile(src_path, dest_path)
        print(f"Copied: {src_name} -> {dest_name} (Size: {os.path.getsize(dest_path)/1024:.1f} KB)")
    else:
        print(f"Warning: {src_path} not found.")

# 2. Smart crop setup
img = Image.open(high_res_path)
width, height = img.size
scale_x = width / 1024.0
scale_y = height / 682.0

def process_and_save_crop_refined(x0_orig, x1_orig, y0_orig, y1_orig, name, is_top_labeled):
    x0 = int(x0_orig * scale_x)
    x1 = int(x1_orig * scale_x)
    y0 = int(y0_orig * scale_y)
    y1 = int(y1_orig * scale_y)
    
    cell = img.crop((x0, y0, x1, y1)).convert("RGB")
    cell_w, cell_h = cell.size
    
    # Create copy to erase text
    erased_cell = cell.copy()
    pixels = erased_cell.load()
    
    # Erase text area in center by filling with white
    if is_top_labeled:
        # Erase top 28% of cell, middle 80% width
        for x in range(int(cell_w * 0.1), int(cell_w * 0.9)):
            for y in range(0, int(cell_h * 0.28)):
                pixels[x, y] = (255, 255, 255)
    else:
        # Erase bottom 28% of cell, middle 80% width
        for x in range(int(cell_w * 0.1), int(cell_w * 0.9)):
            for y in range(int(cell_h * 0.72), cell_h):
                pixels[x, y] = (255, 255, 255)
                
    # Blank out cell borders to avoid card grid lines (12px left/right, 10px top/bottom)
    for x in range(cell_w):
        for y in range(cell_h):
            if x < 12 or x > cell_w - 12 or y < 10 or y > cell_h - 10:
                pixels[x, y] = (255, 255, 255)
                
    # Bounding box of non-white product pixels
    bbox_left = cell_w
    bbox_top = cell_h
    bbox_right = 0
    bbox_bottom = 0
    has_pixels = False
    
    for x in range(cell_w):
        for y in range(cell_h):
            r, g, b = pixels[x, y]
            if r < 240 or g < 240 or b < 240:
                has_pixels = True
                if x < bbox_left: bbox_left = x
                if x > bbox_right: bbox_right = x
                if y < bbox_top: bbox_top = y
                if y > bbox_bottom: bbox_bottom = y
                
    if has_pixels:
        # Pad bounding box slightly
        bbox_left = max(0, bbox_left - 8)
        bbox_top = max(0, bbox_top - 8)
        bbox_right = min(cell_w, bbox_right + 8)
        bbox_bottom = min(cell_h, bbox_bottom + 8)
        product_img = cell.crop((bbox_left, bbox_top, bbox_right, bbox_bottom))
    else:
        product_img = cell
        
    # Resize and center on a 512x512 white canvas
    canvas = Image.new("RGB", (512, 512), "white")
    p_w, p_h = product_img.size
    scale = min(420.0 / p_w, 420.0 / p_h)
    new_w = int(p_w * scale)
    new_h = int(p_h * scale)
    
    product_resized = product_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    paste_x = (512 - new_w) // 2
    paste_y = (512 - new_h) // 2
    canvas.paste(product_resized, (paste_x, paste_y))
    
    dest_path = os.path.join(uploads_dir, name)
    canvas.save(dest_path)
    print(f"Refined Crop & Save: {name} (Size: {os.path.getsize(dest_path)/1024:.1f} KB)")

# Grids setup
x_start = 645
col_w = (1015 - 645) / 4.0
y_start = 50
row_h = (326 - 50) / 3.0

# A. Tools
tools_to_crop = [
    {"name": "painters_tape.png", "col": 1, "row": 1},
    {"name": "paint_scraper.png", "col": 2, "row": 1},
    {"name": "putty_knife.png", "col": 3, "row": 1},
    {"name": "sand_paper.png", "col": 0, "row": 2},
    {"name": "paint_stirrer.png", "col": 1, "row": 2},
    {"name": "measuring_tape.png", "col": 2, "row": 2},
    {"name": "drop_cloth.png", "col": 3, "row": 2}
]

print("\n=== 2. Smart cropping Tools ===")
for t in tools_to_crop:
    x0_orig = x_start + t["col"] * col_w
    x1_orig = x0_orig + col_w
    y0_orig = y_start + t["row"] * row_h
    y1_orig = y0_orig + row_h
    process_and_save_crop_refined(x0_orig, x1_orig, y0_orig, y1_orig, t["name"], is_top_labeled=True)

# B. Equipment
equipment_to_crop = [
    {"name": "spray_gun.png", "col": 0},
    {"name": "airless_paint_sprayer.png", "col": 1},
    {"name": "electric_mixer.png", "col": 2},
    {"name": "bucket.png", "col": 3}
]

print("\n=== 3. Smart cropping Equipment ===")
y_start_eq = 356
row_h_eq = 450 - 356

for eq in equipment_to_crop:
    x0_orig = x_start + eq["col"] * col_w
    x1_orig = x0_orig + col_w
    y0_orig = y_start_eq
    y1_orig = y_start_eq + row_h_eq
    process_and_save_crop_refined(x0_orig, x1_orig, y0_orig, y1_orig, eq["name"], is_top_labeled=True)

# C. Accessories (Bottom Labeled)
accessories_to_crop = [
    {"name": "paint_thinner.png", "col": 0},
    {"name": "wall_putty.png", "col": 1},
    {"name": "waterproofing_compound.png", "col": 2},
    {"name": "the_cleaner.png", "col": 3},
    {"name": "wood_filler.png", "col": 4},
    {"name": "crack_filler.png", "col": 5}
]

print("\n=== 4. Smart cropping Accessories ===")
col_w_6 = (1015 - 645) / 6.0
y_start_acc = 480
row_h_acc = 572 - 480

for acc in accessories_to_crop:
    x0_orig = x_start + acc["col"] * col_w_6
    x1_orig = x0_orig + col_w_6
    y0_orig = y_start_acc
    y1_orig = y_start_acc + row_h_acc
    process_and_save_crop_refined(x0_orig, x1_orig, y0_orig, y1_orig, acc["name"], is_top_labeled=False)

# D. Surface Prep (Bottom Labeled)
prep_to_crop = [
    {"name": "wall_primer.png", "col": 0},
    {"name": "sealant.png", "col": 1},
    {"name": "gap_filler.png", "col": 2},
    {"name": "acrylic_putty.png", "col": 3},
    {"name": "sand_paper_fine.png", "col": 4},
    {"name": "surface_cleaner.png", "col": 5}
]

print("\n=== 5. Smart cropping Surface Prep ===")
y_start_prep = 602
row_h_prep = 680 - 602

for prep in prep_to_crop:
    x0_orig = x_start + prep["col"] * col_w_6
    x1_orig = x0_orig + col_w_6
    y0_orig = y_start_prep
    y1_orig = y_start_prep + row_h_prep
    process_and_save_crop_refined(x0_orig, x1_orig, y0_orig, y1_orig, prep["name"], is_top_labeled=False)

print("\n=== Complete! ===")
