"""Draw one 16-colour background layer of a screen from a Mesen dump (tools/tests/title_sprites.lua writes vram.bin and
cgram.bin), on a transparent background, and crop it: how the page's Kirby and the US logo are made, clean of the
title's checker panel, stars and bubbles.

    python tools/layer_cut.py DUMPDIR MAP CHR x0 y0 x1 y1 out.png
MAP and CHR are the layer's tile map and graphics addresses in VRAM words (the US title's BG1: 4000 0, hex).
"""
import sys
from pathlib import Path

from PIL import Image


def layer(d, mapw, chrw):
    vram, cg = Path(d, "vram.bin").read_bytes(), Path(d, "cgram.bin").read_bytes()
    colour = lambda i: (lambda c: ((c & 31) * 255 // 31, (c >> 5 & 31) * 255 // 31, (c >> 10 & 31) * 255 // 31, 255))(cg[i * 2] | cg[i * 2 + 1] << 8)
    img = Image.new("RGBA", (256, 256)); px = img.load()
    for ty in range(32):
        for tx in range(32):
            a = (mapw + ty * 32 + tx) * 2
            e = vram[a] | vram[a + 1] << 8
            tile, pal, hf, vf = e & 0x3FF, e >> 10 & 7, e & 0x4000, e & 0x8000
            o = (chrw * 2 + tile * 32) & 0xFFFF
            for r in range(8):
                p0, p1, p2, p3 = vram[o + r * 2], vram[o + r * 2 + 1], vram[o + 16 + r * 2], vram[o + 17 + r * 2]
                for c in range(8):
                    b = 7 - c
                    v = (p0 >> b & 1) | (p1 >> b & 1) << 1 | (p2 >> b & 1) << 2 | (p3 >> b & 1) << 3
                    if v: px[tx * 8 + (7 - c if hf else c), ty * 8 + (7 - r if vf else r)] = colour(pal * 16 + v)
    return img


if __name__ == "__main__":
    d, mapw, chrw = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16)
    x0, y0, x1, y1 = map(int, sys.argv[4:8])
    im = layer(d, mapw, chrw).crop((x0, y0, x1, y1))
    im = im.crop(im.getbbox())
    im.save(sys.argv[8], optimize=True)
    print(sys.argv[8], im.size)
