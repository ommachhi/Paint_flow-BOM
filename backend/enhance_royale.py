from PIL import Image
import os

uploads_dir = os.path.join(os.getcwd(), "uploads")
src_path = os.path.join(uploads_dir, "royale_large.png")
dest_path = os.path.join(uploads_dir, "royale_interior_emulsion.png")

if os.path.exists(src_path):
    img = Image.open(src_path)
    
    # Create a 200x200 white background image
    square_img = Image.new("RGB", (200, 200), (255, 255, 255))
    
    # Calculate position to center the cropped image
    x_offset = (200 - img.width) // 2
    y_offset = (200 - img.height) // 2
    
    square_img.paste(img, (x_offset, y_offset))
    square_img.save(dest_path)
    print(f"Padded royale_large.png to square 200x200 and saved to {dest_path}")
else:
    print("Error: royale_large.png not found!")
