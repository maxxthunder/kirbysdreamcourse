"""Byte-level comparison of two carts (default Kirby Bowl (Japan) against Kirby's Dream Course (USA)).
python tools/jpdiff.py [a.sfc b.sfc] [--min N]
Greedy: walks cart A and at each offset takes the longest run found anywhere in cart B (12-byte seeds), keeping runs of
--min bytes or more (default 24). Prints A's runs not found in B (A only), B's bytes no run covered (B only), and per
bank how much of A is found at the same address, moved, or missing. Fill (one byte repeated) is not counted."""
import sys, os
from collections import defaultdict

K = 12
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "roms")
adr = lambda o: 0x800000 | (o // 0x8000) << 16 | 0x8000 | o % 0x8000


def match(a, b, mn=24, cap=64):
    idx = defaultdict(list)
    for i in range(len(b) - K):
        s = b[i:i + K]
        if s.count(s[0]) == K: continue  # fill
        l = idx[s]
        if len(l) < cap: l.append(i)
    runs, p = [], 0  # (a_off, b_off, n)
    while p < len(a) - K:
        best = (0, 0)
        for q in idx.get(a[p:p + K], ()):
            n = K; bad = 0; last = K  # extend over a few differing bytes (moved operands): stop at 4 in 16
            while p + n < len(a) and q + n < len(b):
                if a[p + n] == b[q + n]: last = n + 1
                elif n - last > 3 or bad >= 4: break
                n += 1
                if n % 16 == 0: bad = 0
                bad += a[p + n - 1] != b[q + n - 1]
            n = last
            if n > best[0] or (n == best[0] and q == p): best = (n, q)
        if best[0] >= mn: runs.append((p, best[1], best[0])); p += best[0]
        else: p += 1
    return runs


def gaps(cov, n, data, mn):
    out, i = [], 0
    while i < n:
        if cov[i]: i += 1; continue
        j = i
        while j < n and not cov[j]: j += 1
        seg = data[i:j]
        if j - i >= mn and seg.count(seg[0]) != len(seg): out.append((i, j))
        i = j
    return out


def pairs(runs, maxgap=0x2000):
    """gaps between two runs that follow each other in both carts, both non-empty: (a_lo, a_hi, b_lo, b_hi), the
    same place changed. An A gap whose runs touch in B is in A only (and the other way round)"""
    out = []
    rs = sorted(runs)
    for r1, r2 in zip(rs, rs[1:]):
        a0, a1, b0, b1 = r1[0] + r1[2], r2[0], r1[1] + r1[2], r2[1]
        if 0 < b1 - b0 <= maxgap and a1 > a0: out.append((a0, a1, b0, b1))
    return out


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    mn = int(sys.argv[sys.argv.index("--min") + 1]) if "--min" in sys.argv else 24
    if "--min" in sys.argv: args.remove(str(mn))
    fa, fb = args if args else (os.path.join(R, "Kirby Bowl (Japan).sfc"), os.path.join(R, "Kirby's Dream Course (USA).sfc"))
    a, b = open(fa, "rb").read(), open(fb, "rb").read()
    runs = match(a, b, mn)
    ca, cb = bytearray(len(a)), bytearray(len(b))  # 0 in one cart only, 1 in a run, 2 a changed gap between runs
    eq = 0
    for p, q, n in runs:
        ca[p:p + n] = bytes([1]) * n; cb[q:q + n] = bytes([1]) * n
        eq += sum(a[p + i] == b[q + i] for i in range(n))
    for a0, a1, b0, b1 in pairs(runs):
        for i in range(a0, a1): ca[i] = ca[i] or 2
        for i in range(b0, b1): cb[i] = cb[i] or 2
    fill = lambda d, c: sum(1 for i in range(len(d)) if not c[i] and d[i] in (0, 0xFF))
    print("A %d bytes: in runs %d (byte-equal %d), changed gaps %d, A only %d (00/FF fill %d)" % (
        len(a), ca.count(1), eq, ca.count(2), ca.count(0), fill(a, ca)))
    print("B %d bytes: in runs %d, changed gaps %d, B only %d (00/FF fill %d)" % (
        len(b), cb.count(1), cb.count(2), cb.count(0), fill(b, cb)))
    bank = defaultdict(lambda: [0, 0, 0])
    for p, q, n in runs:
        for i in range(n): bank[(p + i) >> 15][0 if p == q else 1] += 1
    for i in range(len(a)):
        if not ca[i]: bank[i >> 15][2] += 1
    print("bank  same  moved  only (bytes of A)")
    for k in sorted(bank): print("%02X %6d %6d %6d" % (0x80 + k, *bank[k]))
    print("\nA only (64+ bytes):")
    for i, j in gaps(ca, len(a), a, 64): print("  %06X-%06X %5d" % (adr(i), adr(j - 1), j - i))
    print("\nB only:")
    for i, j in gaps(cb, len(b), b, 64): print("  %06X-%06X %5d" % (adr(i), adr(j - 1), j - i))
