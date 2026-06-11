import requests
import json
import base64
import time

# 1. Create a session
res1 = requests.post("http://localhost:5000/api/scanner/session")
print("Session creation:", res1.status_code, res1.text)
if res1.status_code != 200:
    exit(1)
session_id = res1.json()["data"]["sessionId"]

# 2. Upload an image to the session
image_path = "uploads/products/paint_brush.png"
with open(image_path, "rb") as f:
    files = {"image": ("paint_brush.png", f, "image/png")}
    print("Uploading image to session...")
    res2 = requests.post(f"http://localhost:5000/api/scanner/{session_id}/upload", files=files)
    print("Upload status:", res2.status_code)
    try:
        print(json.dumps(res2.json(), indent=2))
    except:
        print(res2.text)

res = requests.post('http://localhost:5000/api/scanner/' + session_id + '/upload', files={'image': ('paint_stirrer.png', open('uploads/products/paint_stirrer.png', 'rb'), 'image/png')})
print(res.status_code)
