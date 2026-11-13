"""Raw scan for button-combination tests (traced or not): AND #mask / CMP #mask with the same mask of two or more
buttons, and a pad load (direct page $4F-$6C) followed by CMP #two-or-more buttons.   python tools/combos.py rom.sfc"""
import sys
N = ["R", "L", "X", "A", "Right", "Left", "Down", "Up", "Start", "Select", "Y", "B"]
name = lambda v: "+".join(n for i, n in enumerate(N) if v >> (i + 4) & 1)
d = open(sys.argv[1], "rb").read()
adr = lambda o: 0x800000 | (o // 0x8000) << 16 | 0x8000 | o % 0x8000
PADS = range(0x4F, 0x6D)
for o in range(len(d) - 8):
    v = None
    if d[o] == 0x29 and d[o + 3] == 0xC9 and d[o + 1:o + 3] == d[o + 4:o + 6]: v = d[o + 1] | d[o + 2] << 8
    elif d[o] in (0xA5, 0xB5) and d[o + 1] in PADS and d[o + 2] == 0xC9: v = d[o + 3] | d[o + 4] << 8
    elif d[o] in (0xAD, 0xBD) and d[o + 1] in PADS and d[o + 2] == 0 and d[o + 3] == 0xC9: v = d[o + 4] | d[o + 5] << 8
    if v and not v & 0xF and bin(v).count("1") >= 2:
        print(f"${adr(o):06X}  {d[max(0,o-3):o+8].hex(' ')}  {name(v)}")
