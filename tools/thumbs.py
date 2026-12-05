"""Card thumbnails for strips too wide or tall to read at card size: the same tiles re-flowed into a grid, written to
docs/img/thumbs/ (the dialog still opens the full image).  python tools/thumbs.py"""
import os
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "img")
# name: (tile width, tile height, gap, tiles, columns); tiles run left to right, or top to bottom when tile height < image height / 2
SPECS = {
    "demo_tail.png": (256, 224, 2, 4, 2),
    "hud_faces.png": (128, 128, 8, 12, 4),
    "jp_us_demo_titles.png": (488, 64, 4, 20, 2),
    "pose_unused.png": (90, 102, 12, 8, 4),
    "us_mapsel_port.png": (256, 224, 0, 5, 3),
    "jp_viewer.png": (256, 224, 4, 5, 3),
}

for name, (tw, th, gap, n, cols) in SPECS.items():
    im = Image.open(os.path.join(IMG, name)).convert("RGB")
    down = im.height > im.width
    tiles = [im.crop((0, i * (th + gap), tw, i * (th + gap) + th) if down else (i * (tw + gap), 0, i * (tw + gap) + tw, th))
             for i in range(n)]
    rows = (n + cols - 1) // cols
    out = Image.new("RGB", (cols * tw + (cols - 1) * 4, rows * th + (rows - 1) * 4))
    for i, t in enumerate(tiles):
        out.paste(t, ((i % cols) * (tw + 4), (i // cols) * (th + 4)))
    os.makedirs(os.path.join(IMG, "thumbs"), exist_ok=True)
    out.save(os.path.join(IMG, "thumbs", name))
    print("thumbs/" + name, out.size)
