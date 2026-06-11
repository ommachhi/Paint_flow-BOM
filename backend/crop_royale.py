from PIL import Image
import os

img = Image.open(r"C:\Users\Net\.gemini\antigravity\brain\9f09bde4-0270-40fa-9f16-f051c63b7296\media__1780636985897.jpg")
uploads_dir = os.path.join(os.getcwd(), "uploads")
os.makedirs(uploads_dir, exist_ok=True)

# Crop the bottom-left paint can
# y goes from 440 to 660, x goes from 5 to 130
can = img.crop((10, 480, 115, 625))
can.save(os.path.join(uploads_dir, "royale_large.png"))
print(f"Saved royale_large.png with size {can.size}")
