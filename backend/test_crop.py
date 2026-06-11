from PIL import Image
img = Image.open(r"C:\Users\Net\.gemini\antigravity\brain\9f09bde4-0270-40fa-9f16-f051c63b7296\media__1780636985897.jpg")
# Let's crop a strip and save it in uploads/
import os
uploads_dir = os.path.join(os.getcwd(), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
strip = img.crop((5, 230, 635, 430))
strip.save(os.path.join(uploads_dir, "types_of_paints_strip.png"))
print("Saved strip!")
print(f"Strip size: {strip.size}")
