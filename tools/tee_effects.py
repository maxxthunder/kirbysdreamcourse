"""Which of the prototype's 92 sound effects its code asks for: python tools/tee_effects.py
Every call of $8085E5 / $8085B1 (A = $03nn) with a number right before it, plus the ones worked out by the code, read by hand below.
The driver's own table ($1519 in APU RAM) has 92 entries, and none starts another."""
t = open("roms/Special Tee Shot (USA) (Proto).sfc", "rb").read()
asked = {}
for p in (b"\x22\xb1\x85\x80", b"\x5c\xb1\x85\x80", b"\x22\xe5\x85\x80"):
    i = -1
    while (i := t.find(p, i + 1)) >= 0:
        if t[i - 3] == 0xA9 and t[i - 1] == 3: asked.setdefault(t[i - 2], "%06X" % (0x800000 | i // 0x8000 << 16 | 0x8000 | i % 0x8000))
for why, ns in {
    "$849A17, $829D09, $83C4D2": (0x1A, 0x51, 0x52, 0x53), "$83D19A, the shot's strength": (0x1B, 0x1C, 0x1D, 0x1E, 0x1F, 0x20, 4, 8, 0xC, 0x10, 0x14, 0x18),
    "$83C805, by player": (0x3F, 0x40, 0x41, 0x42), "$80E932, landings: six grounds ($9FBD), soft, or hard + $C855": [b + k for b in (1, 5, 9, 0xD, 0x11, 0x15) for k in range(4)],
    "$9FBB, an object's own": (0x19, 0x21, 0x22, 0x23, 0x2D, 0x2E, 0x2F, 0x35, 0x37, 0x38, 0x3A), "$82BBFC-$82BC2A, menus": (0x26, 0x27, 0x28, 0x45, 0x46, 0x50),
    "$80F8C9": (0x39,), "$83C575": (0x54,), "$84E42E, called by the scripts at $81DE30": (0x5B, 0x5C)}.items():
    for n in ns: asked.setdefault(n, why)
print("nothing asks for:", " ".join("%02X" % n for n in range(1, 0x5D) if n not in asked))
