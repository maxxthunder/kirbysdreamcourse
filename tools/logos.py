"""Cut the Kirby Bowl and Special Tee Shot logos out of their title screens: -> docs/img/logos/<name>.png, background made
transparent and cropped to the logo (the cutter is the one from the sibling repos). The US logo is drawn from the
title's own logo layer instead (tools/layer_cut.py).

Usage: python tools/logos.py [name ...]        (no names: all of them)

Each entry: the screenshot, the box the logo is in, and how its background goes:
  "all"    every pixel of a background colour goes
  "edge"   only background-coloured pixels that reach the edge of the box go (the logo uses the colour too)
  "keep"   only the listed colours stay
The background is the commonest colour on the edge of the box, or the colours listed, or every colour on the edge
(colours="edge"), or (`dark`, for a night sky) every colour that is dark or plainly blue. `erase` boxes are blanked first.
"""
import sys
from pathlib import Path

from PIL import Image

IMG = Path(__file__).resolve().parent.parent / "docs" / "img"
LOGOS = {
    "kirbybowl": dict(src="title_jp.png", box=(40, 64, 216, 140), mode="edge",   # white and a pale star, not the outline's navy
                      colours=[(255, 255, 255), (255, 222, 181), (247, 247, 247)], ground=(255, 255, 255), pocket=60,
                      shade=[(82, 90, 107), (123, 148, 181), (206, 206, 222)]),   # its shadow on the white
    "tee": dict(src="tee_title.png", box=(30, 6, 214, 146), mode="all", dim=90,
                erase=[(0, 118, 24, 140), (160, 118, 184, 140), (176, 70, 184, 92)], speck=3),   # night sky and hills; a hill corner, the creature, single sky stars
}


def cut(name, src, box, mode, colours=None, erase=(), dark=0, ground=None, light=256, speck=0, dim=0, pocket=0, shade=()):
    im = Image.open(IMG / src).convert("RGB").crop(box)
    w, h = im.size
    px = im.load()
    edge = [px[x, y] for x in range(w) for y in (0, h - 1)] + [px[x, y] for y in range(h) for x in (0, w - 1)]
    ground = ground or max(set(edge), key=edge.count)
    for x0, y0, x1, y1 in erase:
        for y in range(y0, y1):
            for x in range(x0, x1): px[x, y] = ground
    if dark:                                                     # a night sky: dark, or plainly blue
        blue = lambda c: max(c[:2]) < dark or (c[2] > c[0] + 40 and c[2] > c[1] + 24)
        bg = {px[x, y] for y in range(h) for x in range(w) if blue(px[x, y])}
    elif dim:                                                    # every colour no brighter than `dim` in any channel
        bg = {px[x, y] for y in range(h) for x in range(w) if max(px[x, y]) <= dim}
    else: bg = set(edge) if colours == "edge" else {tuple(c) for c in colours} if colours else {ground}
    bg = {c for c in bg if min(c) < light}                       # `light`: near-white stays (a white rim on a sign)
    gone = [[False] * w for _ in range(h)]
    if mode == "all":
        for y in range(h):
            for x in range(w): gone[y][x] = px[x, y] in bg
    elif mode == "keep":
        for y in range(h):
            for x in range(w): gone[y][x] = px[x, y] not in bg
    else:
        todo = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
        while todo:
            x, y = todo.pop()
            if not (0 <= x < w and 0 <= y < h) or gone[y][x] or px[x, y] not in bg: continue
            gone[y][x] = True
            todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    # `speck`: stray bits of panel edge smaller than this many pixels go
    seen = [[False] * w for _ in range(h)]
    for y0 in range(h):
        for x0 in range(w):
            if gone[y0][x0] or seen[y0][x0]: continue
            blob, todo = [], [(x0, y0)]
            while todo:
                x, y = todo.pop()
                if not (0 <= x < w and 0 <= y < h) or gone[y][x] or seen[y][x]: continue
                seen[y][x] = True; blob.append((x, y))
                todo += [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]   # diagonals join (thin letters like TM)
            if len(blob) < speck:
                for x, y in blob: gone[y][x] = True
    # `pocket`: patches of the main background colour shut in by the logo (between letters) go too, when smaller than this
    if pocket:
        seen = [[False] * w for _ in range(h)]
        for y0 in range(h):
            for x0 in range(w):
                if gone[y0][x0] or seen[y0][x0] or px[x0, y0] != ground: continue
                blob, todo = [], [(x0, y0)]
                while todo:
                    x, y = todo.pop()
                    if not (0 <= x < w and 0 <= y < h) or gone[y][x] or seen[y][x] or px[x, y] != ground: continue
                    seen[y][x] = True; blob.append((x, y))
                    todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
                if len(blob) < pocket:
                    for x, y in blob: gone[y][x] = True
    # `shade`: the logo's shadow colours where they fell on the background go with it
    if shade:
        shade = {tuple(c) for c in shade}
        pocketed = [(x, y) for y in range(h) for x in range(w) if gone[y][x]]
        while pocketed:
            x, y = pocketed.pop()
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not gone[ny][nx] and px[nx, ny] in shade:
                    gone[ny][nx] = True; pocketed.append((nx, ny))
    out = Image.new("RGBA", (w, h))
    out.putdata([(0, 0, 0, 0) if gone[y][x] else px[x, y] + (255,) for y in range(h) for x in range(w)])
    out = out.crop(out.getbbox())
    out.save(IMG / "logos" / f"{name}.png", optimize=True)
    return out.size


if __name__ == "__main__":
    for name in sys.argv[1:] or LOGOS:
        print(name, cut(name, **LOGOS[name]))
