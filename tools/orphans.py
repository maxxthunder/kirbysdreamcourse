"""List traced routines nothing reaches: no call, jump or branch from reached code, no pointer to their start in the
bank's data, and (with CDL dumps from Mesen) never run.  python tools/orphans.py rom disasmdir [cov.cdl ...]
A "chunk" runs from the instruction after an RTS/RTL/JMP/BRA (or after data) to the next one. Roots are chunks that
ran, chunks whose start address appears as a 16-bit word in the bank's untraced bytes, as a 16-bit immediate in any traced LDA/LDX/LDY/PEA, or as a 24-bit pointer anywhere,
and the first chunk of bank $80. Prints the rest, largest first: address, instructions, pad reads, calls made.
ponytail: a 16-bit pointer match in data is taken on trust, so a real orphan can hide behind a chance match."""
import glob, os, re, sys

rom = open(sys.argv[1], "rb").read()
cdl = [open(p, "rb").read() for p in sys.argv[3:]]
STOP = {"RTS", "RTL", "RTI", "JMP", "JML", "BRA", "BRL", "STP"}
INS = re.compile(r"^    (\w+) ?(.*?)\s*; \$([0-9A-F]{6})  ((?:[0-9A-F]{2} ?)+)")
off = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
chunks, cur, codebytes = [], None, set()
for path in sorted(glob.glob(os.path.join(sys.argv[2], "bank_*.asm"))):
    cur = None
    for line in open(path):
        m = INS.match(line)
        if not m or m.group(1) == "db":
            if line.startswith("    db"): cur = None
            continue
        name, arg, addr, raw = m.group(1), m.group(2), int(m.group(3), 16), m.group(4).split()
        if cur is None: cur = dict(start=addr, ins=[]); chunks.append(cur)
        cur["ins"].append((addr, name, arg)); codebytes.update(range(off(addr), off(addr) + len(raw)))
        if name in STOP: cur = None
owner = {a: i for i, c in enumerate(chunks) for a, _, _ in c["ins"]}
refs = [set() for _ in chunks]  # chunks each chunk reaches
for i, c in enumerate(chunks):
    for a, name, arg in c["ins"]:
        for t in re.findall(r"L_([0-9A-F]{6})", arg):
            if int(t, 16) in owner: refs[i].add(owner[int(t, 16)])
data = {}  # bank -> set of 16-bit words found in untraced bytes
for o in range(len(rom) - 1):
    if o not in codebytes and o + 1 not in codebytes: data.setdefault(o >> 15, set()).add(rom[o] | rom[o + 1] << 8)
long3 = {rom[o] | rom[o + 1] << 8 | (rom[o + 2] | 0x80) << 16 for o in range(len(rom) - 2) if o not in codebytes}
imm = {int(t, 16) for c in chunks for _, n, a in c["ins"] for t in re.findall(r"^#?\$([0-9A-F]{4})$", a) if n in ("LDA", "LDX", "LDY", "PEA")}
roots = set()
for i, c in enumerate(chunks):
    s = c["start"]
    if s & 0xFFFF in imm or s & 0xFFFF in data.get(off(s) >> 15, ()) or s in long3 or any(d[off(a)] & 1 for d in cdl for a, _, _ in c["ins"] if off(a) < len(d)): roots.add(i)
roots.add(0)
seen, work = set(roots), list(roots)
while work:
    for j in refs[work.pop()]:
        if j not in seen: seen.add(j); work.append(j)
out = [c for i, c in enumerate(chunks) if i not in seen]
print(len(chunks), "chunks,", len(out), "unreached,", sum(len(c["ins"]) for c in out), "instructions")
for c in sorted(out, key=lambda c: -len(c["ins"]))[:int(os.environ.get("TOP", 60))]:
    pad = sum(1 for _, n, a in c["ins"] if re.search(r"\$(00)?(5[9BDF]|6[13579B])\b|\$421[89AB]", a))
    calls = sorted({a for _, n, a in c["ins"] if n in ("JSL", "JSR")})
    print(f"${c['start']:06X} {len(c['ins']):4} ins  pad {pad}  calls {' '.join(calls[:6])}")
