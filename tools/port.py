"""Find where a US code address lives in the other carts: the 24 bytes around it are slid over the same bank of each
cart and the closest match wins (RAM operands differ between carts, so a few bytes may not match).
Usage: python tools/port.py 80C056 80F876 ...   -> address per cart and the number of differing bytes (of 24)"""
import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "roms")
ROMS = {"us": "Kirby's Dream Course (USA).sfc", "eu": "Kirby's Dream Course (Europe).sfc", "jp": "Kirby Bowl (Japan).sfc"}
rom = {k: open(os.path.join(R, f), "rb").read() for k, f in ROMS.items()}
off = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
adr = lambda o: 0x800000 | (o // 0x8000) << 16 | 0x8000 | o % 0x8000


def port(a, k, span=0x8000):
    o = off(a); w = rom["us"][o - 12:o + 12]; d = rom[k]; best = (99, 0)
    for p in range(max(12, o - span), min(len(d) - 12, o + span)):
        n = sum(x != y for x, y in zip(w, d[p - 12:p + 12]))
        if n < best[0] or (n == best[0] and abs(p - o) < abs(best[1] - o)): best = (n, p)
    return adr(best[1]), best[0]


if __name__ == "__main__":
    for s in sys.argv[1:]:
        a = int(s, 16)
        print(f"us {a:06X} ({rom['us'][off(a)]:02X})", *("%s %06X (%02X, %d off)" % (k, p, rom[k][off(p)], n) for k in ("eu", "jp") for p, n in [port(a, k)]))
