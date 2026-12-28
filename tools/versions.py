"""Compare two carts routine by routine, paired by the names in disasm/<cart>/labels: python tools/versions.py jp us [-v] [name ...]
(jp us, tee us). Lists the routines in one cart only, those whose code differs beyond moved addresses, and counts the equal ones; -v
lists those too and adds the instructions that differ, names keep only those routines (with both listings), --test checks the
comparison itself.

- a routine runs from its first instruction to the next routine (rebuild_check.py says what a routine is), a place both carts name
  or code nothing jumps to but by JML, these two only where nothing falls into them
- instructions are compared by mnemonic, addressing mode and number. Branches count from the routine's start; calls by name
- an address may differ, but every other place must move it the same way: in "operands" routines, one address goes with
  another than in most of the code, or a number or a pointer's data differs. Numbers are equal when they are pointers, RAM addresses or
  object types and mean the same thing (same_number, same_pointer); packed graphics are compared unpacked. What a pointer leads to is
  read for 16 bytes only: a longer script or text can still differ further on
- a routine under one name in one cart only is tried against the other cart's leftovers: "other name" lists pairs that are 80% alike
  (unnamed pieces are paired as well, and only counted)
- tables: named tables of the same name whose bytes differ (a table of pointers always does)"""
import collections
import difflib
import os
import sys

ARGS = sys.argv[1:]
sys.argv[1:] = []  # rebuild_check.py reads its cart from there
import disasm as D
import holes
from rebuild_check import routines

TOP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ROMS = {"us": "Kirby's Dream Course (USA).sfc", "jp": "Kirby Bowl (Japan).sfc", "tee": "Special Tee Shot (USA) (Proto).sfc"}
ADDRESS = {"abs", "absx", "absy", "absi", "absix", "absil", "long", "longx"}


class Cart:
    def __init__(self, key):
        self.rom = open(os.path.join(TOP, "roms", ROMS[key]), "rb").read()
        self.a = D.analyse(self.rom, os.path.join(TOP, "disasm", key))
        calls, entries = routines(self.rom, self.a)
        jumps, far = set(), set()
        for o, (n, _, _) in self.a.code.items():
            op, mode = D.OPS[self.rom[o]]
            t = D.target(op, mode, D.to_addr(o), n, int.from_bytes(self.rom[o + 1:o + n], "little"))
            if t:
                (far if op == "JML" else jumps).add(D.to_off(t))
        after = set(self.a.code) - D.fallen(self.rom, self.a.code)
        self.starts = set(calls) | entries | (after - jumps) | after & far
        self.after = after
        self.at = {n: D.to_off(t) for t, n in self.a.names.items() if t >> 16 not in D.RAM}

    def split(self, other):
        """{name: [offsets of its instructions]}; a name that starts a routine in the other cart starts one here too."""
        inner = {o for n, o in self.at.items() if o in self.a.code and (other.at.get(n) in other.starts or o in self.after and other.at.get(n) in other.after)}
        self.body, cur = {}, None
        for o in sorted(self.a.code):
            if o in self.starts or o in inner or o % 0x8000 == 0 or cur is None:
                cur = self.body.setdefault(self.name(o), [])
            cur.append(o)
        self.spot = {o: (n, i) for n, s in self.body.items() for i, o in enumerate(s)}

    def name(self, o):
        return self.a.names.get(D.to_addr(o)) or f"L_{D.to_addr(o):06X}"

    def tokens(self, name):
        """[(shape, value, offset)]: shapes must match; value is None or ("addr" or "num" or "ref", number)."""
        out, body = [], self.body[name]
        place = {o: i for i, o in enumerate(body)}
        for o in body:
            n, m, x = self.a.code[o]
            op, mode = D.OPS[self.rom[o]]
            arg = int.from_bytes(self.rom[o + 1:o + n], "little")
            t = D.target(op, mode, D.to_addr(o), n, arg)
            t = None if t is None else D.to_off(t)
            args = bytes(self.rom[o + n:o + n + D.args_after(op, mode, arg)]).hex()
            if t is not None:
                shape, val = (op, "here" if t in place else self.a.names.get(D.to_addr(t), "?"), args), None
            elif o in self.a.refs and self.a.refs[o][1] >> 23:  # LDA #$000E / LDX is a count, not a bank
                shape, val = (op, mode, n), ("ref", self.a.refs[o][1])
            elif mode in ADDRESS:
                shape, val = (op, mode, args), ("addr", arg)
            elif mode in ("immM", "immX"):
                shape, val = (op, mode, n), ("num", arg)
            else:
                shape, val = (op, mode, arg), None
            out.append((shape, val, o))
        return out

    def type(self, t):
        """The name of an object type's code: that is how types are paired, their numbers differ."""
        o = self.at.get("object_types")
        return self.a.names.get(int.from_bytes(self.rom[o + 4 * t:o + 4 * t + 3], "little"), "") if o else ""

    def data(self, t, n=8):
        """n bytes there, fewer where code starts."""
        o = D.to_off(t)
        return b"" if o is None else bytes(self.rom[o:next((o + i for i in range(n) if o + i in self.a.code), o + n)])

    def text(self, o):
        n, m, x = self.a.code[o]
        op, mode = D.OPS[self.rom[o]]
        t = D.operand(self.rom, o, D.to_addr(o), op, mode, n, m, x, self.a.labels)
        sub = D.named_operand(self.rom, o, op, mode, n, m, x, self.a, 0x7E)
        if t.startswith("L_"):
            t = self.a.names.get(int(t[2:8], 16), t)
        return f"{D.to_addr(o):06X} {op} {t}" + (f" = {sub[1]}" if sub and sub[1] != t else "")


def same_data(A, B, p, q):
    """Do two ROM addresses hold the same thing: packed data unpacked, anything else its first 32 bytes."""
    if D.to_off(p) is None or D.to_off(q) is None:
        return p == q
    try:
        x, y = holes.decomp(A.rom, p)[0], holes.decomp(B.rom, q)[0]
        if x == y or len(x) > 255 and len(x) == len(y):  # as long as each other: no chance reading of plain data
            return x == y
    except Exception:
        pass
    what = lambda X, t: {X.a.names.get(t), X.spot.get(D.to_off(t)), X.data(t, 32)} - {None, b""}
    return bool(what(A, p) & what(B, q))


def same_long(A, B, p, q):
    return p >> 23 == q >> 23 == 1 and same_data(A, B, p, q)


def same_pointer(A, B, p, q, moved, deep=2):
    """Two numbers from $8000 up: does some bank of each cart hold one name, or the same 16 bytes, or the same place in one routine, there?
    Words in those bytes may differ if they are such pointers themselves or RAM addresses: scripts and lists are full of them."""
    if min(p, q) < 0x8000:
        return False
    sides = [[(X.a.names.get(b << 16 | w) or X.spot.get(D.to_off(b << 16 | w)), X.data(b << 16 | w, 16)) for b in range(0x80, 0xA8)] for X, w in ((A, p), (B, q))]
    if {n for n, _ in sides[0]} & {n for n, _ in sides[1]} - {None}:
        return True
    for _, x in sides[0]:
        for _, y in sides[1]:
            if len(x) != len(y) or len(x) < 6:
                continue
            if x == y and len(set(x)) > 1 or len({(x[i] + 256 * x[i + 1]) - (y[i] + 256 * y[i + 1]) for i in range(0, len(x) & ~1, 2)}) == 1 and len(set(x)) > 6:
                return True  # the same bytes, or a list of pointers that all moved as far
            if deep and sum(u == v for u, v in zip(x, y)) > 5:
                i, odd = 0, len(set(x)) > 2
                while odd and i < len(x):
                    if x[i] != y[i]:  # any byte of a long pointer or a word
                        at = lambda k, n: (int.from_bytes(x[k:k + n], "little"), int.from_bytes(y[k:k + n], "little"))
                        ends = [k + 2 for k in range(max(0, i - 2), i + 1) if k < 14 and same_long(A, B, *at(k, 3))]
                        ends += [k + 1 for k in (i - 1, i) if 0 <= k < 15 and (ram(moved, *at(k, 2)) or same_pointer(A, B, *at(k, 2), moved, deep - 1))]
                        i = max(ends, default=-1)
                        odd = i > 0
                    i += 1
                if odd:
                    return True
    return False


def ram(moved, p, q):
    return 0x100 <= p < 0xFFFF and any(moved.get(p + i) == q + i for i in range(-256, 257))


def same_number(A, B, near, moved, call, size):
    """near: one pair of numbers, then the pairs around it. Equal, or both the same thing's pointer, bank, RAM address
    (moved like RAM within 256 bytes) or object type (one name in the object tables, and the next call makes or finds an object)."""
    p, q = near[0]
    if call == "load_palette" and size and min(p, q) > 0x7FFF:  # LDA #size and LDX #address in bank $98
        return A.data(0x980000 | p, size) == B.data(0x980000 | q, size)
    if p == q or ram(moved, p, q) or same_pointer(A, B, p, q, moved):
        return True
    if 0x80 <= p < 0xA8 and 0x80 <= q < 0xA8:
        what = lambda X, b, w: {X.a.names.get(b << 16 | w), X.spot.get(D.to_off(b << 16 | w)), X.data(b << 16 | w)} - {None, b""}
        if any(what(A, p, v) & what(B, q, w) for v, w in near[1:]):
            return True
    if "music" in call and p - 1 == q > 0x82:  # ponytail: Japan's extra track $83 moves the ones after it; true of no other pair of carts
        return True
    if p < 0x100 and q < 0x100 and "object" in call and A.type(p) == B.type(q) != "":
        return True
    return False


def compare(A, B, pairs):
    """{pair: (kind, blocks)}: kind is equal, code or operands; blocks are ([offsets in A], [offsets in B])."""
    moves, back, seen, out = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter), {}, {}
    for pair in pairs:
        ta, tb = A.tokens(pair[0]), B.tokens(pair[1])
        ops = difflib.SequenceMatcher(None, [t[0] for t in ta], [t[0] for t in tb], autojunk=False).get_opcodes()
        seen[pair] = ta, tb, ops
        for tag, i, j, k, _ in ops:
            for u, v in zip(ta[i:j], tb[k:]) if tag == "equal" else ():
                if u[1] and u[1][0] == v[1][0] == "addr":
                    moves[u[1][1]][v[1][1]] += 1
                    back[v[1][1]][u[1][1]] += 1
    moved = {p: max(c, key=c.get) for p, c in moves.items()}
    for pair, (ta, tb, ops) in seen.items():
        blocks, code = [], False
        for tag, i, j, k, l in ops:
            if tag != "equal":
                blocks.append(([t[2] for t in ta[i:j]], [t[2] for t in tb[k:l]]))
                code = True
                continue
            same = list(zip(ta[i:j], tb[k:l]))
            for x, ((_, u, o), (_, v, r)) in enumerate(same):
                if u is None:
                    continue
                kind, p, q = u[0], u[1], v[1]
                if kind != v[0]:
                    ok = False
                elif kind == "ref":
                    ok = same_data(A, B, p, q)
                elif kind == "num":
                    near = [(f[1][1], g[1][1]) for f, g in same[max(0, x - 8):x + 9] if f[1] and f[1][0] == g[1][0] == "num"]
                    call = next((f[0][1] for f, _ in same[x:x + 6] if f[0][0] in ("JSR", "JSL")), "")
                    size = next((f[1][1] for f, g in same[x - 1:x] + same[x + 1:x + 2] if f[0][0] == "LDA" and f[1] and f[1] == g[1]), 0)
                    ok = same_number(A, B, [(p, q)] + near, moved, call, size)
                else:
                    ok = moves[p][q] == max(moves[p].values()) and (back[q][p] == max(back[q].values())
                                                                       or p > 0x7FFF and same_pointer(A, B, p, q, moved))  # RAM in one place, ROM in another
                if not ok:
                    blocks.append(([o], [r]))
        out[pair] = ("code" if code else "operands" if blocks else "equal"), blocks
    return out


def main(args):
    verbose, args = "-v" in args, [t for t in args if t != "-v"]
    A, B = Cart(args[0]), Cart(args[1])
    A.split(B), B.split(A)
    both = [n for n in A.body if n in B.body]
    left, right = ([n for n in X.body if n not in Y.body] for X, Y in ((A, B), (B, A)))
    shapes = {n: [t[0] for t in X.tokens(n)] for X, s in ((A, left), (B, right)) for n in s}
    alike = []
    for n in left:  # ponytail: greedy, each takes its best leftover of like size; enough for a handful of odd names
        s = shapes[n]
        m = difflib.SequenceMatcher(None, autojunk=False)
        m.set_seq2(s)
        best = (0, "")
        for r in right:
            if r in shapes and (len(s) >= 12 or n[:2] == r[:2] == "L_" and s == shapes[r]) and 0.67 < len(s) / len(shapes[r]) < 1.5:
                m.set_seq1(shapes[r])
                if m.real_quick_ratio() > max(best[0], 0.8) and m.quick_ratio() > max(best[0], 0.8):
                    best = max(best, (m.ratio(), r))
        if best[0] > 0.8:
            alike.append((n, best[1]))
            del shapes[best[1]]
            B.spot.update((o, (n, i)) for i, o in enumerate(B.body[best[1]]))
    got = compare(A, B, [(n, n) for n in both] + alike)
    left = [n for n in left if n not in {p for p, _ in alike}]
    right = [n for n in right if n not in {q for _, q in alike}]
    pick, where = args[2:], lambda X, n: f"{D.to_addr(X.body[n][0]):06X}"
    line = lambda X, n: f"{where(X, n)} {len(X.body[n]):4} {n}"

    def show(pair, blocks):
        for p, q in blocks:
            for X, side, mark in ((A, p, args[0]), (B, q, args[1])):
                for o in side:
                    print(f"      {mark:3} {X.text(o)}")
            print("      --")

    if pick:
        for n in pick:
            for X, key in ((A, args[0]), (B, args[1])):
                for o in X.body.get(n, ()):
                    print(f"{key:3} {X.text(o)}")
            for pair in got:
                if n in pair:
                    print(got[pair][0], *pair)
                    show(pair, got[pair][1])
        return
    for X, key, s in ((A, args[0], left), (B, args[1], right)):
        print(f"\n{key} only: {len(s)} routines (address, instructions, name)")
        for n in s:
            print(" ", line(X, n))
    if verbose:
        print("\nequal:", *(f"{where(A, p)} {where(B, q)} {p}" for (p, q), (k, _) in got.items() if k == "equal"), sep="\n  ")
    for kind, what in (("code", "other instructions"), ("operands", "same instructions, another number, address or data")):
        s = [p for p in got if got[p][0] == kind]
        print(f"\n{what}: {len(s)} routines ({args[0]} address, {args[1]} address, instructions that differ)")
        for p, q in s:
            blocks = got[p, q][1]
            print(f"  {where(A, p)} {where(B, q)} {sum(len(x) for x, _ in blocks):3}/{sum(len(y) for _, y in blocks):<3} {p}{'' if p == q else ' = ' + q}")
            if verbose:
                show((p, q), blocks)
    print("\nother name, 80% alike or more:")
    for p, q in (x for x in alike if x[0][:2] != "L_" or x[1][:2] != "L_"):
        print(f"  {where(A, p)} {where(B, q)} {got[p, q][0]:8} {p} = {q}")
    print("\ntables of one name with other bytes (first and last byte in each cart):")
    ranges = [{n: (t, last) for t, (last, n) in X.a.ranges.items() if t >> 16 not in D.RAM} for X in (A, B)]
    shared = [n for n in ranges[0] if n in ranges[1]]
    for n in shared:
        (p, pe), (q, qe) = ranges[0][n], ranges[1][n]
        x, y = A.rom[D.to_off(p):D.to_off(pe) + 1], B.rom[D.to_off(q):D.to_off(qe) + 1]
        if x != y:
            print(f"  {p:06X}-{pe:06X} {q:06X}-{qe:06X} {sum(u != v for u, v in zip(x, y)) + abs(len(x) - len(y)):5} bytes  {n}")
    count = collections.Counter(k for k, _ in got.values())
    print(f"\n{args[0]} {len(A.body)} routines, {args[1]} {len(B.body)}: {count['equal']} equal, {count['code']} with other instructions, "
          f"{count['operands']} with another number, address or data, {len(left)} only in {args[0]}, {len(right)} only in {args[1]}; {len(shared)} tables in both")


def test():
    """A cart against itself is equal throughout; one changed number, one changed address and one changed opcode are found."""
    A, B = Cart("us"), Cart("us")
    A.split(B), B.split(A)
    pairs = [(n, n) for n in A.body]
    assert {k for k, _ in compare(A, B, pairs).values()} == {"equal"}
    rom = B.rom
    for want, first, mode in (("operands", "LDA", "immM"), ("operands", "STA", "abs"), ("code", "CLC", "imp")):
        name, o = next((n, o) for n, s in B.body.items() for o in s if D.OPS[rom[o]] == (first, mode) and rom[o + 1:o + 3] != b"\0\0"
                       and (mode != "abs" or sum(rom[x:x + 3] == rom[o:o + 3] for x in B.a.code) > 5))
        B.rom = bytearray(rom)
        B.rom[o + (mode != "imp")] ^= 0x20  # CLC becomes SEC
        got = {p[0] for p, (k, _) in compare(A, B, pairs).items() if k == want}
        assert got == {name}, (want, name, got)
    print("versions.py: ok")


if __name__ == "__main__":
    test() if "--test" in ARGS else main(ARGS) if len(ARGS) > 1 else print(__doc__)
