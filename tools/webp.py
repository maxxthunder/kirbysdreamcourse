"""Lossless WebP copies of the site's pictures (docs/img/**/*.png -> .webp beside each), for the page to load first;
the PNGs stay for the Markdown notes and as the page's fallback. Only missing or older copies are made, so a rerun is quick.

    python tools/webp.py
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

IMG = Path(__file__).resolve().parent.parent / "docs" / "img"


def convert(png):
    webp = png.with_suffix(".webp")
    if webp.exists() and webp.stat().st_mtime >= png.stat().st_mtime:
        return 0
    with Image.open(png) as im:
        im.save(webp, "WEBP", lossless=True, quality=100, method=6)
    return 1


def main():
    skip = lambda p: p.parent.name == "stories"   # tools/stories.py makes its own
    pngs = sorted(p for p in IMG.rglob("*.png") if not skip(p))
    for webp in IMG.rglob("*.webp"):   # a picture that was removed takes its copy with it
        if not skip(webp) and webp.name != "make.webp" and not webp.with_suffix(".png").exists():   # make.webp was made without a PNG
            webp.unlink()
    with ProcessPoolExecutor() as pool:
        made = sum(pool.map(convert, pngs, chunksize=8))
    print("webp: %d made, %d up to date" % (made, len(pngs) - made))


if __name__ == "__main__":
    main()
