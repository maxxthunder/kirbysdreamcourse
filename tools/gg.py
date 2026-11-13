"""SNES Game Genie codes <-> (address, value).  python tools/gg.py 809513:DB  or  python tools/gg.py D46E-1D0F"""
import sys

T = "DF4709156BC8A23E"
SRC = "ijklqrstopabcduvwxefghmn"  # where each address bit (a..x, high to low) sits in the code's 24 bits


def decode(code):
    n = [T.index(c) for c in code.replace("-", "").upper()]
    raw = int("".join(f"{x:04b}" for x in n[2:]), 2)
    s = f"{raw:024b}"
    m = dict(zip(SRC, s))
    return int("".join(m[c] for c in "abcdefghijklmnopqrstuvwx"), 2), n[0] << 4 | n[1]


def encode(addr, val):
    a = dict(zip("abcdefghijklmnopqrstuvwx", f"{addr:024b}"))
    raw = int("".join(a[c] for c in SRC), 2)
    h = f"{val:02X}{raw:06X}"
    c = "".join(T[int(x, 16)] for x in h)
    return c[:4] + "-" + c[4:]


if __name__ == "__main__":
    assert decode("D46E-1D0F") == (0x8085F1, 2) and encode(0x8085F1, 2) == "D46E-1D0F"
    for arg in sys.argv[1:]:
        if ":" in arg:
            a, v = arg.split(":")
            print(arg, encode(int(a, 16), int(v, 16)))
        else:
            a, v = decode(arg)
            print(arg, f"{a:06X}:{v:02X}")
