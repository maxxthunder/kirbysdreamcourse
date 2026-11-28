"""Kirby's Dream Course / Kirby Bowl battery save (8 KB .srm): print it, or complete a file.
python tools/sv_save.py us|eu|jp save.srm                 -> members, progress, flags, medals, play counts, checksums
python tools/sv_save.py us|eu|jp save.srm out.srm [file]  -> copy with that file (1-5, default 1) completed: progress 15,
   flags $0F, gold on all 16 courses, checksum redone. The file must already exist (make the member in the game first).
Layout (US/Europe offsets; Japan is $10 lower up to $195F, see the report): progress $10+2f ($9999 = no file), flags
$1A+2f, members-list place $24+2f, name $2E+[$81F1C9 table], checksum $20E+2f, course block $218+$40f (16 x: play count,
medal in bits 0-1), rankings $358 (16 courses x 25 records x 14 bytes), ranking order $1958, counts $1B38-$1B3C,
DEMO PLAY's watched list $1B3E-$1B51, its cursor $1B52/$1B54 and check $1B56."""
import struct, sys

def offs(reg): return 0 if reg == "jp" else 0x10
w = lambda b, a: struct.unpack_from("<H", b, a)[0]

def checksum(b, reg, f):
    o = offs(reg)
    s = sum(w(b, o + 0x208 + f * 0x40 + i * 2) for i in range(32)) + w(b, o + 0x0A + f * 2)
    if reg != "jp": s += w(b, o + f * 2)          # Japan leaves the progress word out
    for r in range(400):
        a = o + 0x348 + r * 14
        if b[a] == f: s += sum(w(b, a + k) for k in range(0, 14, 2))
    return (s + 0x1357) & 0xFFFF

def show(b, reg):
    o = offs(reg)
    for f in range(5):
        p = w(b, o + f * 2)
        if p == 0x9999: print(f"file {f+1}: empty"); continue
        med = "".join("-BSG"[w(b, o + 0x20A + f * 0x40 + c * 4) & 3] for c in range(16))
        plays = [w(b, o + 0x208 + f * 0x40 + c * 4) for c in range(16)]
        print(f"file {f+1}: progress {p} flags {w(b, o + 0x0A + f*2):04X} place {w(b, o + 0x14 + f*2)} medals {med[:8]} {med[8:]}"
              f" plays {plays} checksum {w(b, o + 0x1FE + f*2):04X} (computed {checksum(b, reg, f):04X})")

def complete(b, reg, f):
    o = offs(reg); b = bytearray(b)
    if w(b, o + f * 2) == 0x9999: sys.exit(f"file {f+1} is empty")
    struct.pack_into("<H", b, o + f * 2, 15)
    struct.pack_into("<H", b, o + 0x0A + f * 2, w(b, o + 0x0A + f * 2) | 0x0F)
    for c in range(16):
        a = o + 0x20A + f * 0x40 + c * 4
        struct.pack_into("<H", b, a, w(b, a) & 0xFFFC | 3)
    struct.pack_into("<H", b, o + 0x1FE + f * 2, checksum(b, reg, f))
    return bytes(b)

if __name__ == "__main__":
    reg, src = sys.argv[1], open(sys.argv[2], "rb").read()
    if len(sys.argv) > 3:
        out = complete(src, reg, int(sys.argv[4]) - 1 if len(sys.argv) > 4 else 0)
        assert all(checksum(out, reg, f) == w(out, offs(reg) + 0x1FE + f * 2) for f in range(5) if w(out, offs(reg) + f * 2) != 0x9999)
        open(sys.argv[3], "wb").write(out); show(out, reg)
    else: show(src, reg)
