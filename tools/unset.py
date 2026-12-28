"""Flags the game tests but never sets: LDA/BIT abs (traced code in disasm/<ver>) followed by BEQ/BNE, where no
instruction anywhere in the ROM (raw byte scan, traced or not) writes that address, directly or through an
indexed store whose base is up to $40 below it.   python tools/unset.py <ver> rom.sfc"""
import re, sys, glob, os
if len(sys.argv) != 3: sys.exit(__doc__)
ver, rom = sys.argv[1], open(sys.argv[2], "rb").read()
W_ABS = {0x8D, 0x9C, 0x8E, 0x8C, 0xEE, 0xCE, 0x0C, 0x1C}
W_IDX = {0x9D, 0x99, 0x9E}
W_LONG = {0x8F, 0x9F}
written, idx = set(), []
for o in range(len(rom) - 3):
    a = rom[o + 1] | rom[o + 2] << 8
    if rom[o] in W_ABS or (rom[o] in W_LONG and rom[o + 3] == 0x7E): written.add(a)
    if rom[o] in W_IDX or (rom[o] == 0x9F and rom[o + 3] == 0x7E): idx.append(a)
idx.sort()
import bisect
tests = {}
files = sorted(glob.glob(os.path.join(os.path.dirname(__file__), "..", "disasm", ver, "bank_*.asm")))
if not files: sys.exit(f"disasm/{ver} has no listing yet: make it with tools/disasm.py")
for f in files:
    L = open(f).read().split("\n")
    for i, l in enumerate(L[:-1]):
        m = re.match(r"\s+(LDA|BIT) \$([0-9A-F]{4}) +; \$([0-9A-F]{6})", l)
        if m and re.match(r"\s+(BEQ|BNE|BPL|BMI)", L[i + 1]):
            tests.setdefault(int(m[2], 16), []).append(m[3])
for a in sorted(tests):
    if a < 0x0100 or a >= 0x2000 and a < 0x4400 and a >= 0x2100: continue
    if a in written: continue
    j = bisect.bisect_right(idx, a)
    if j and a - idx[j - 1] <= 0x40: continue
    print(f"${a:04X}  tested at {' '.join(tests[a][:6])}")
print(f"{len(tests)} addresses looked at; a listing with names hides the named ones (docs/kdc.md, Tools)", file=sys.stderr)
