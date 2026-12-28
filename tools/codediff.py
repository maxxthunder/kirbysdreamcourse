"""Compare the traced code of two carts with addresses masked: python tools/codediff.py [disasm/jp disasm/us]
Every instruction of the disassembly becomes "MNEMONIC operand", with absolute, long and branch operands replaced by
"@" (code and RAM move between carts) and immediates kept. difflib aligns the two streams; prints each block that is
only in A, only in B, or replaced, with its addresses: what changed in the code beyond moved addresses."""
import sys, re, glob, os, difflib

LINE = re.compile(r"^\s+(\w{3})\s*([^;]*?)\s*; \$([0-9A-F]{6})")


def load(d):
    out = []
    for f in sorted(glob.glob(os.path.join(d, "bank_*.asm"))):
        for l in open(f):
            m = LINE.match(l)
            if not m: continue
            op, arg, a = m.groups()
            if not arg.startswith("#"): arg = re.sub(r"\$[0-9A-F]{4,6}|L_[0-9A-F]{6}", "@", arg)
            out.append((int(a, 16), op + " " + arg))
    return out


if __name__ == "__main__":
    da, db = sys.argv[1:3] if len(sys.argv) > 2 else ("disasm/jp", "disasm/us")
    A, B = load(da), load(db)
    same = 0
    def ops(A, B):
        """opcodes, with each big delete re-diffed against the big insert it matches best (code moved between banks)"""
        oc = difflib.SequenceMatcher(None, [x[1] for x in A], [x[1] for x in B], autojunk=False).get_opcodes()
        dels = [o for o in oc if o[0] in ("delete", "replace") and o[2] - o[1] >= 30]
        ins = [o for o in oc if o[0] in ("insert", "replace") and o[4] - o[3] >= 30]
        used, out = set(), []
        for o in oc:
            if o in dels:
                sa = [x[1] for x in A[o[1]:o[2]]]
                best = max(((difflib.SequenceMatcher(None, sa, [x[1] for x in B[i[3]:i[4]]], autojunk=False).ratio(), n) for n, i in enumerate(ins) if n not in used), default=(0, 0))
                if best[0] > 0.3:
                    used.add(best[1]); i = ins[best[1]]
                    for t, a1, a2, b1, b2 in ops(A[o[1]:o[2]], B[i[3]:i[4]]): out.append((t, o[1] + a1, o[1] + a2, i[3] + b1, i[3] + b2))
                    if o[0] == "replace" and i is not o: out.append(("insert", o[1], o[1], o[3], o[4]))
                    continue
            out.append(o)
        return [o for o in out if not (o in ins and ins.index(o) in used and o[0] == "insert")]
    for tag, i1, i2, j1, j2 in ops(A, B):
        if tag == "equal": same += i2 - i1; continue
        ra = "%06X-%06X" % (A[i1][0], A[i2 - 1][0]) if i2 > i1 else "-"
        rb = "%06X-%06X" % (B[j1][0], B[j2 - 1][0]) if j2 > j1 else "@%06X" % B[j1][0] if j1 < len(B) else "@end"
        print("%-7s A %s (%d)  B %s (%d)" % (tag, ra, i2 - i1, rb, j2 - j1))
        if tag == "replace" and i2 - i1 <= 4 and j2 - j1 <= 4:
            print("        ", " | ".join(x[1] for x in A[i1:i2]), " -> ", " | ".join(x[1] for x in B[j1:j2]))
    print("equal instructions:", same, "of", len(A), len(B), file=sys.stderr)
