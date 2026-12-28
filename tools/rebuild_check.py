"""Does a named listing rebuild its cart, and how much of it is known to be code? In front of any of these jp or tee picks Kirby Bowl
or the prototype in place of the US cart.

python tools/rebuild_check.py                 every check below; stops with an error if one fails
python tools/rebuild_check.py --todo 82,83    routines without a name in these banks (hex): address, bytes, calls, how known
python tools/rebuild_check.py --cdl a.cdl ... adds Mesen code/data logs of the cart (tools/emu/cov.lua) to its entries.txt

- rebuild: list the cart with disasm/us/labels and entries*.txt, drop every comment, assemble (tools/asm.py), compare sha1
- labels: one name an address and one address a name, none inside an instruction, no code in a named table (disasm.py stops
  on these); no jump target inside an instruction either
- evidence: every instruction that ran in the emulator is listed at the same place, size and widths, and every jump target
  is listed as code. The hash says nothing about that: data read as code rebuilds just as well. Then each byte in the
  first class that fits
- routines: targets of JSR/JSL, jump tables and vectors, with and without a name; entries are other places code starts
  with nothing falling into it (reached through pointers in RAM or data)"""
import collections
import hashlib
import os
import re
import sys

import asm
import disasm as D

TOP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CART = sys.argv.pop(1) if sys.argv[1:2] in (["us"], ["jp"], ["tee"]) else "us"
if sys.argv[1:2] and not sys.argv[1].startswith("--"):
    sys.exit(f"{sys.argv[1]}: the cart is us, jp or tee")
SRC = os.path.join(TOP, "disasm", CART)
ROM = os.path.join(TOP, "roms", {"us": "Kirby's Dream Course (USA).sfc", "jp": "Kirby Bowl (Japan).sfc", "tee": "Special Tee Shot (USA) (Proto).sfc"}[CART])
# code the game reads: summed by the two protection checks ($818000, $878000), and copied to RAM $1018-$120E by $80E67F
CODE_READ = {"us": [(0x808117, 0x80814B), (0x818000, 0x81801A), (0x80E732, 0x80E749), (0x80E78D, 0x80E96B)],
             "jp": [(0x808119, 0x80814D), (0x818000, 0x81801A), (0x80E2EE, 0x80E305), (0x80E349, 0x80E527)], "tee": []}[CART]


def add_logs(rom, logs):
    """entries.txt again, with what ran (code flag 1, 8-bit X 10, 8-bit M 20) and what was only read (2) in more logs."""
    entries = os.path.join(SRC, "entries.txt")
    kept = [t for t in open(entries, encoding="utf8").read().split("\n") if t and not re.match(r"[0-9A-F]{6} (r|\d \d) [0-9A-F]{6}$", t)] if os.path.exists(entries) else []
    D.load_entries(rom, SRC)
    ran, read = {o: v for o, v in D.PIN.items() if v}, set(D.SEEN)
    for name in logs:
        log = open(name, "rb").read()
        assert len(log) == len(rom), f"{name}: not a log of this cart"
        off = 0
        while off < len(log):
            if not log[off] & 1:
                read.update([off] if log[off] & 2 else [])
                off += 1
                continue
            m, x = bool(log[off] & 0x20), bool(log[off] & 0x10)
            n = D.size_of(D.OPS[rom[off]][1], m, x)
            assert all(log[off + i] & 1 for i in range(n)), f"{name}: ${D.to_addr(off):06X} ran in part, not a log of this cart"
            assert ran.setdefault(off, (n, m, x))[0] == n, f"${D.to_addr(off):06X} ran with two sizes"
            off += n
    read -= {o + i for o, v in ran.items() for i in range(v[0])}
    read -= {o for lo, hi in CODE_READ for o in range(D.to_off(lo), D.to_off(hi) + 1)}
    lines, run = [], None  # run: [first, m, x, next offset, m and x predicted there]
    for off in sorted(ran) + [len(rom) * 2]:
        n, m, x = ran.get(off, (0, 0, 0))
        if run and (off != run[3] or run[4] != (m, x) or off % 0x8000 == 0):
            lines.append((run[0], f"{D.to_addr(run[0]):06X} {run[1]:d} {run[2]:d} {D.to_addr(run[3] - 1):06X}"))
            run = None
        if n:
            run = run or [off, m, x, 0, 0]
            run[3:] = off + n, D.widths(D.OPS[rom[off]][0], rom[off + 1], m, x, ())[:2]
    first = last = None
    for off in sorted(read) + [len(rom) * 2]:
        if first is not None and (off != last + 1 or off % 0x8000 == 0):
            lines.append((first, f"{D.to_addr(first):06X} r {D.to_addr(last):06X}"))
            first = None
        first, last = off if first is None else first, off
    open(entries, "w", newline="\n").write("\n".join(kept + [t for _, t in sorted(lines)]) + "\n")
    print(len(ran), "instructions ran,", len(read), "bytes read as data,", len(lines), "lines")


def routines(rom, a):
    """{offset: calls} of the routines, and the set of the other entries."""
    calls = collections.Counter(D.to_off(t) for t, _, _ in a.vectors)
    calls.update(D.to_off(t) for t in a.data.values() if t)
    jumped = set()
    for off, (n, _, _) in a.code.items():
        name, mode = D.OPS[rom[off]]
        t = D.target(name, mode, D.to_addr(off), n, int.from_bytes(rom[off + 1:off + n], "little"))
        if t is not None and D.to_off(t) is not None:
            calls.update([D.to_off(t)] if name in ("JSR", "JSL") else [])
            jumped.add(D.to_off(t))
    calls = {o: n for o, n in calls.items() if o in a.code}
    return calls, {o for o in a.code if o in a.labels} - D.fallen(rom, a.code) - jumped - set(calls)


def main():
    rom = open(ROM, "rb").read()
    D.set_map(rom)
    if "--cdl" in sys.argv:
        return add_logs(rom, sys.argv[2:])
    a = D.analyse(rom, SRC)
    calls, entries = routines(rom, a)
    ran = {o for o, v in D.PIN.items() if v}
    how = lambda o: "ran" if o in ran else "traced" if o in a.traced else "guessed"
    name = lambda o: a.names.get(D.to_addr(o))
    if "--todo" in sys.argv:
        for o in sorted(set(calls) | entries):
            if D.to_addr(o) >> 16 in [int(b, 16) for b in sys.argv[2].split(",")] and not name(o):
                end = o
                while end in a.code and (end == o or end not in calls and end not in entries):
                    end += a.code[end][0]
                print(f"{D.to_addr(o):06X} {end - o:5} bytes  {f'{calls[o]:3} calls' if o in calls else '    entry'}  {how(o)}")
        return
    fail = []

    text = {f: re.sub(r"\s*;.*", "", t) for f, t in D.listing(rom, a).items()}
    assert not any(";" in t for t in text.values())
    sha = hashlib.sha1(asm.assemble(text)).hexdigest()
    same = sha == hashlib.sha1(rom).hexdigest()
    print(f"rebuild   {'identical' if same else 'DIFFERENT'}, sha1 {sha}, from {sum(t.count(chr(10)) for t in text.values())} lines without comments")
    fail += [] if same else ["rebuild"]

    ram = sum(t >> 16 in D.RAM for t in a.names)
    code_names = sum(D.to_off(t) in a.code for t in a.names if t >> 16 not in D.RAM)
    print(f"labels    {code_names} code, {len(a.names) - ram - code_names} data, {ram} RAM; "
          f"{len(a.lost)} jump targets lie inside an instruction and stay numbers:", *(f"${D.to_addr(o):06X}" for o in sorted(a.lost)))
    fail += ["labels"] if a.lost else []

    wrong = [o for o in ran if a.code.get(o) != D.PIN[o]]
    print(f"evidence  {len(ran)} instructions ran, {len(wrong)} of them listed differently")
    over = sum(v[0] for v in a.code.values()) - len({o + i for o, v in a.code.items() for i in range(v[0])})
    print(f"          {over} bytes are listed in two instructions at once")
    fail += ["evidence"] if wrong or over or not ran else []
    lost = {t for o, v in a.code.items() for t in [D.target(*D.OPS[rom[o]], D.to_addr(o), v[0], int.from_bytes(rom[o + 1:o + v[0]], "little"))]
            if t is not None and D.to_off(t) is not None and D.to_off(t) not in a.code}
    print(f"          {len(lost)} jump targets are not listed as code:", *(f"${t:06X}" for t in sorted(lost)))
    fail += ["jump targets"] if lost else []

    kind = {}
    for o, v in a.code.items():
        kind.update((o + i, how(o)) for i in range(v[0]))
    named = {o for lo, (hi, _) in a.ranges.items() if lo >> 16 not in D.RAM for o in range(D.to_off(lo), D.to_off(hi) + 1)}
    D.load_entries(rom, SRC)  # READ without the named tables
    rows = [("ran", "ran in the emulator"), ("traced", "traced from code that ran, vectors, pointer tables and entries kept by hand"), ("guessed", "guessed from pointers, never ran"),
            ("read", "data, read in the emulator"), ("z", "data, packed, unpacks cleanly, with a known pointer, not seen read"), ("t", "data, with a known pointer, not seen read"),
            ("jump", "data, words of a jump table or arguments after a call"), ("named", "data, in a named table with a known reader"), ("Z", "data, packed, unpacks cleanly, nothing known points to it"), ("f", "empty space, one value"), ("", "unknown")]
    count, banks = collections.Counter(), collections.defaultdict(collections.Counter)
    for o in range(len(rom)):
        k = kind.get(o) or ("read" if o in D.SEEN else "jump" if o in a.data else next((c for c in "ztZf" if o in D.CLAIMS.get(c, ())), "") or ("named" if o in named else ""))
        count[k] += 1
        banks[D.to_addr(o) >> 16][k] += 1
    print("bytes")
    for k, what in rows:
        print(f"  {count[k]:8} {100 * count[k] / len(rom):5.1f}%  {what}")
    print(f"  {sum(count.values()):8}         all")
    fail += [] if sum(count.values()) == len(rom) else ["bytes"]

    print("bank  routines  named  unnamed (ran/traced/guessed)  entries  unnamed   code bytes  unknown bytes")
    total = [0] * 9
    for bank in sorted(banks):
        r, e = ([o for o in s if D.to_addr(o) >> 16 == bank] for s in (calls, entries))
        un = collections.Counter(how(o) for o in r if not name(o))
        row = [len(r), len(r) - sum(un.values()), un["ran"], un["traced"], un["guessed"], len(e), sum(not name(o) for o in e),
               sum(banks[bank][k] for k in ("ran", "traced", "guessed")), banks[bank][""]]
        total = [x + y for x, y in zip(total, row)]
        for b, row in [(f"${bank:02X}", row)] * bool(row[7]) + [("all", total)] * (bank == max(banks)):
            print(f"{b:4} {row[0]:9} {row[1]:6} {sum(row[2:5]):8} ({row[2]}/{row[3]}/{row[4]})".ljust(52), "{5:9} {6:8} {7:12} {8:14}".format(*row))
    if fail:
        raise SystemExit("FAILED: " + ", ".join(fail))
    print("all checks passed")


if __name__ == "__main__":
    main()
