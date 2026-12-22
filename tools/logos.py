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
                      shade=[(82, 90, 107), (123, 148, 181), (206, 206, 222)], peel=True, white=42),   # its shadow on the white
    "tee": dict(src="tee_title.png", box=(30, 6, 214, 146), mode="all", dim=90,
                erase=[(0, 118, 24, 140), (160, 118, 184, 140), (176, 70, 184, 92)], speck=3),   # night sky and hills; a hill corner, the creature, single sky stars
}


def trim(px, gone, w, h):
    """The pale rim a logo drawn for a light background keeps goes; solid white parts (a 3 x 3 patch or more) stay."""
    pale = lambda x, y: 0 <= x < w and 0 <= y < h and not gone[y][x] and min(px[x, y][:3]) >= 100 and max(px[x, y][:3]) - min(px[x, y][:3]) < 70
    solid = set()
    for y in range(h):
        for x in range(w):
            block = [(x + a, y + b) for a in (0, 1, 2) for b in (0, 1, 2)]
            if all(pale(*p) for p in block): solid.update(block)
    more = True
    while more:
        rim = [(x, y) for y in range(h) for x in range(w) if pale(x, y) and (x, y) not in solid
               and any(not (0 <= x + a < w and 0 <= y + b < h) or gone[y + b][x + a] for a in (-1, 0, 1) for b in (-1, 0, 1))]
        for x, y in rim: gone[y][x] = True
        more = bool(rim)


def cut(name, src, box, mode, colours=None, erase=(), dark=0, ground=None, light=256, speck=0, dim=0, pocket=0, shade=(), peel=False, white=0):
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
                blob, todo, rim = [], [(x0, y0)], []
                while todo:
                    x, y = todo.pop()
                    if not (0 <= x < w and 0 <= y < h) or gone[y][x] or seen[y][x]: continue
                    if px[x, y] != ground: rim.append(min(px[x, y])); continue
                    seen[y][x] = True; blob.append((x, y))
                    todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
                if len(blob) < pocket and (y0 < white or 2 * sum(v > 200 for v in rim) < len(rim)):   # below row `white`, white next to white is the logo's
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
    if peel: trim(px, gone, w, h)
    out = Image.new("RGBA", (w, h))
    out.putdata([(0, 0, 0, 0) if gone[y][x] else px[x, y] + (255,) for y in range(h) for x in range(w)])
    out = out.crop(out.getbbox())
    out.save(IMG / "logos" / f"{name}.png", optimize=True)
    return out.size


def peel(name):                   # the US logo, already cut out by tools/layer_cut.py
    f = IMG / "logos" / f"{name}.png"; im = Image.open(f).convert("RGBA"); (w, h), px = im.size, im.load()
    gone = [[px[x, y][3] == 0 for x in range(w)] for y in range(h)]; trim(px, gone, w, h)
    for y in range(36, 44):          # three pale pixels shut in between the B and the Y
        for x in range(127, 138):
            if px[x, y] == (148, 172, 172, 255): px[x, y] = (74, 82, 82, 255)
    for y in range(h):
        for x in range(w):
            if gone[y][x]: px[x, y] = (0, 0, 0, 0)
    im = im.crop(im.getbbox()); im.save(f, optimize=True)
    return im.size


def outline(name):                # the page's Kirby (tools/layer_cut.py too): the title's colours outside his black outline go
    f = IMG / f"{name}.png"; im = Image.open(f).convert("RGBA"); (w, h), px = im.size, im.load()
    clear = lambda x, y: not (0 <= x < w and 0 <= y < h) or px[x, y][3] == 0
    rim = [(x, y) for y in range(h) for x in range(w) if not clear(x, y) and max(px[x, y][:3]) > 40
           and any(clear(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in rim: px[x, y] = (0, 0, 0, 0)
    im.save(f, optimize=True)
    return len(rim)


if __name__ == "__main__":
    print("kirby", outline("kirby"), "pixels off")
    print("kdc", peel("kdc"))
    for name in sys.argv[1:] or LOGOS:
        print(name, cut(name, **LOGOS[name]))
