"""Raw scan for button sequences (traced or not): runs of 3+ single-button tests of a pad byte, each followed by a
branch, within 40 bytes of each other (the medal editor's shape), and pad loads compared against a table (,X / ,Y).
Usage: python tools/seqs.py rom.sfc"""
import sys
N = ["R", "L", "X", "A", "Right", "Left", "Down", "Up", "Start", "Select", "Y", "B"]
d = open(sys.argv[1], "rb").read()
adr = lambda o: 0x800000 | (o // 0x8000) << 16 | 0x8000 | o % 0x8000
PADS = {0x4F: "held1", 0x51: "held2", 0x5F: "new1", 0x61: "new2", 0x57: "rep1", 0x59: "rep2", 0x67: "held", 0x6B: "new", 0x69: "rep"}
if "Proto" in sys.argv[1]:  # Special Tee Shot keeps its pads lower
    PADS = {0x51: "held1", 0x53: "held2", 0x55: "rep1", 0x57: "rep2", 0x59: "new1", 0x5B: "new2", 0x5D: "held", 0x5F: "rep", 0x61: "new"}


def padload(o):
    """(pad name, length) for LDA dp / LDA abs of a pad byte at o."""
    if d[o] == 0xA5 and d[o + 1] in PADS: return PADS[d[o + 1]], 2
    if d[o] == 0xAD and d[o + 2] == 0 and d[o + 1] in PADS: return PADS[d[o + 1]], 3
    return None, 0


tests = []  # (offset, pad, button)
for o in range(len(d) - 10):
    p, n = padload(o)
    if not p: continue
    q = o + n
    if d[q] in (0x29, 0x89) and d[q + 3] in (0xF0, 0xD0):
        v = d[q + 1] | d[q + 2] << 8
        if v and not v & 0xF and bin(v).count("1") == 1: tests.append((o, p, N[v.bit_length() - 5]))
    if d[q] in (0xDD, 0xD9, 0x3D, 0x39, 0xDF, 0x3F):
        print(f"table  ${adr(o):06X}  {p} vs table  {d[o:o + 8].hex(' ')}")
run = []
for t in tests + [(1 << 30, None, None)]:
    if run and t[0] - run[-1][0] > 40:
        if len(run) >= 3 and len({b for _, _, b in run}) >= 2:
            print(f"seq    ${adr(run[0][0]):06X}  " + ", ".join(f"{b}({p})" for _, p, b in run))
        run = []
    run.append(t)
