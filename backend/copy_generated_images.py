import os
import shutil
import glob

brain_dir = r"C:\Users\Net\.gemini\antigravity\brain\9f09bde4-0270-40fa-9f16-f051c63b7296"
uploads_dir = os.path.join(os.getcwd(), "uploads")
os.makedirs(uploads_dir, exist_ok=True)

mappings = {
    "apox_exterior_emulsion": "apox_exterior_emulsion.png",
    "trucare_acrylic_emulsion": "trucare_acrylic_emulsion.png",
    "synthetic_enamel": "synthetic_enamel.png",
    "distemper_paint": "distemper_paint.png",
    "trucare_primer": "trucare_primer.png",
    "woodstck_wood_paint": "woodstck_wood_paint.png",
    "metaltscn_metal_paint": "metaltscn_metal_paint.png",
    "texture_paint": "texture_paint.png"
}

for prefix, dest_name in mappings.items():
    pattern = os.path.join(brain_dir, f"{prefix}_*.png")
    matches = glob.glob(pattern)
    if matches:
        # Sort matches to get the latest generated one
        matches.sort()
        src_path = matches[-1]
        dest_path = os.path.join(uploads_dir, dest_name)
        shutil.copyfile(src_path, dest_path)
        print(f"Copied {src_path} -> {dest_path}")
    else:
        print(f"Warning: No match found for prefix {prefix}")
