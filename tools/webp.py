"""Lossless WebP copies of the site's pictures (docs/img/**/*.png and *.gif -> .webp beside each), for the pages to load;
the PNGs and GIFs stay for the Markdown notes and as the front page's fallback. Only missing or older copies are made, so a rerun is quick.

    python tools/webp.py
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageChops, ImageSequence

IMG = Path(__file__).resolve().parent.parent / "docs" / "img"


def convert(png):
    webp = png.with_suffix(".webp")
    if webp.exists() and webp.stat().st_mtime >= png.stat().st_mtime:
        return 0
    with Image.open(png) as im:
        if png.suffix == ".png":
            im.save(webp, "WEBP", lossless=True, quality=100, method=6)
            return 1
        films = [(f.convert("RGB"), f.info["duration"]) for f in ImageSequence.Iterator(im)]
    films[0][0].save(webp, "WEBP", save_all=True, append_images=[f for f, _ in films[1:]], duration=[d for _, d in films], loop=0, lossless=True, quality=100, method=4, minimize_size=True)   # method 6 takes 100 times as long and is no smaller
    with Image.open(webp) as im:   # read back: the same pictures, each as long
        back = [(f.convert("RGB"), f.info["duration"]) for f in ImageSequence.Iterator(im)]
    assert len(back) == len(films) and all(d == e and not ImageChops.difference(a, b).getbbox() for (a, d), (b, e) in zip(films, back)), webp
    return 1


def main():
    skip = lambda p: p.parent.name == "stories"   # tools/stories.py makes its own
    pngs = sorted(p for t in ("*.png", "*.gif") for p in IMG.rglob(t) if not skip(p))
    for webp in IMG.rglob("*.webp"):   # a picture that was removed takes its copy with it
        if not skip(webp) and webp.name != "make.webp" and not any(webp.with_suffix(t).exists() for t in (".png", ".gif")):   # make.webp was made without a PNG
            webp.unlink()
    with ProcessPoolExecutor() as pool:
        made = sum(pool.map(convert, pngs, chunksize=8))
    print("webp: %d made, %d up to date" % (made, len(pngs) - made))


if __name__ == "__main__":
    main()
