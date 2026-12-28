"""Recursive-descent 65816 disassembler for LoROM and HiROM SNES images.

Usage: python tools/disasm.py <rom.sfc> <outdir> [srcdir]
srcdir (default outdir) holds the hand-kept input: entries*.txt and, for a listing with names, labels/.
Traces code from the header vectors, tracking REP/SEP for M/X widths, and
writes one .asm listing per bank (32 KB LoROM, 64 KB HiROM). Unreached bytes are emitted as db.
Widths after a JSR/JSL are the ones the callee returns with (when all its exits
agree), and PLP restores the widths saved by the matching PHP.
JMP/JSR (abs,X) jump tables are followed (see jump_table). Other entry points are guessed
from pointers (see guesses) and kept only if every path decodes cleanly (see plausible);
add more to srcdir/entries.txt to grow coverage, one a line:
  808000 1 1         an instruction seen running in an emulator: address m x
  808000 1 1 80800A  every instruction from the first address to the last byte ran, first one with these widths.
                     These are pinned: nothing traced or guessed can decode those bytes another way
  88A770 r 88A7FF    bytes the running game read as data: nothing traced or guessed goes there
  001030 a 2         a JSR to this RAM routine is followed by so many bytes of arguments, then code again
  9A8000 z 9A97FF 82B1CA   packed data: unpacks cleanly ($809F18's format), its end mark is the last byte
  89F36E f 89FFFF    empty space: one value all through
  9AE475 t 9AFFFF 88A773   data something points to, first to last byte (the comment says what it is and why it ends there)
                     The last field of z (may be left out) and t is where the pointer is: its two or three bytes there are the
                     address, or it is an LDA #bank / LDX #address pair there. All of this is checked, and none of it is ever code
  818136 p 256 3     a table of 256 pointers to code (16-bit A and X), one every 3 bytes; with 2, words in the table's bank

With srcdir/labels/ the listing can be assembled again by tools/asm.py:
- labels/*.txt name ROM addresses, "80F1B5 demo_start  # evidence" for code or the first byte of data, and
  "88A770-88C86F hole_tables  # who reads it" for a whole table (never taken for code)
- labels/ram*.txt name RAM the same way (7ED7F4 lives  # ...). Used where the operand is that very address: absolute
  $D7F4 (bank $7E only, see data_bank) or long $7ED7F4, never a direct page one, whose page moves with every task
- a name has no width, so .b .w .l after the mnemonic gives it; lo() and bank() are the halves of a pointer
"""
import glob
import os
import re
import sys

import holes

PIN = {}  # offset -> (size, m, x) of an instruction that ran, None for its other bytes
READ = set()  # offsets the running game read as data, and declared tables
ARGS = {}  # RAM routine -> bytes of arguments after the JSR to it
SEEN = set()  # the part of READ from "r" lines: the emulator saw it read
CLAIMS = {}  # "z", "Z" (z without a pointer), "f", "t" -> offsets
POINTERS = {}  # offset of a pointer to code in a "p" table -> (target, its bytes: 2 or 3)
RAM = (0x70, 0x7E, 0x7F)  # banks names in ram.txt may lie in: battery and work RAM


def claim(rom, f, note):
    """Check one z, f or t line; returns its offsets, or raises with the reason."""
    first, last = to_off(int(f[0], 16)), to_off(int(f[2], 16))
    assert first is not None and last is not None and first <= last < len(rom), "not a run of ROM"
    if f[1] == "f":
        assert len(set(rom[first:last + 1])) == 1, "more than one value"
    elif f[1] == "z":
        data, size = holes.decomp(rom, int(f[0], 16))
        assert len(f) > 3 or len(data) > 31, "too short to tell without a pointer"
        assert size == last - first + 1, f"the stream has {size} bytes, not {last - first + 1}"
    else:
        assert len(f) > 3 and note.strip(), "t needs a pointer and a note"
    if len(f) > 3:
        p, a = to_off(int(f[3], 16)), int(f[0], 16)
        word, pair = rom[p:p + 2] == bytes([a & 0xFF, a >> 8 & 0xFF]), rom[p:p + 6] == bytes([0xA9, a >> 16, 0, 0xA2, a & 0xFF, a >> 8 & 0xFF])
        assert word or pair, f"no pointer to it at ${f[3]}"
    return range(first, last + 1)


def load_entries(rom, srcdir):
    """entries*.txt -> [(snes_addr, m, x)]; fills PIN, READ, SEEN, ARGS, POINTERS and CLAIMS."""
    for old in (PIN, READ, SEEN, ARGS, POINTERS, CLAIMS):
        old.clear()
    out, lines = [], [(p, i, t) for p in sorted(glob.glob(os.path.join(srcdir, "entries*.txt"))) for i, t in enumerate(open(p, encoding="utf8"), 1)]
    for path, i, line in lines:
        text, _, note = line.partition("#")
        f = text.split()
        if not f:
            continue
        if f[1] in ("z", "f", "t"):
            try:
                run = claim(rom, f, note)
            except (AssertionError, IndexError, ValueError, TypeError) as e:
                raise SystemExit(f"{os.path.basename(path)}:{i}: {line.strip()}: {e}")
            CLAIMS.setdefault("Z" if f[1] == "z" and len(f) < 4 else f[1], set()).update(run)
            READ.update(run)
            continue
        if f[1] == "a":
            ARGS[int(f[0], 16)] = int(f[2])
            continue
        if f[1] == "p":
            for i in range(int(f[2])):
                off, n = to_off(int(f[0], 16)) + i * int(f[3]), min(int(f[3]), 3)
                w = int.from_bytes(rom[off:off + n], "little")
                POINTERS[off] = (w if n == 3 else int(f[0][:2], 16) << 16 | w), n
            continue
        if f[1] == "r":
            SEEN.update(range(to_off(int(f[0], 16)), to_off(int(f[2], 16)) + 1))
            continue
        addr, m, x = int(f[0], 16), f[1] == "1", f[2] == "1"
        out.append((addr, m, x))
        if len(f) > 3:
            off, last = to_off(addr), to_off(int(f[3], 16))
            while off <= last:
                name, mode = OPS[rom[off]]
                n = size_of(mode, m, x)
                PIN[off] = (n, m, x)
                PIN.update((off + i, None) for i in range(1, n))
                out.append((to_addr(off), m, x))
                m, x, _ = widths(name, rom[off + 1], m, x, ())
                off += n
            assert off == last + 1, f"{path}: the run {line.strip()} ends inside an instruction"
    READ.update(SEEN)
    for kind, run in CLAIMS.items():
        if run & set(PIN):
            raise SystemExit(f"{srcdir}: ${to_addr(min(run & set(PIN))):06X} is called data ({kind}) but ran")
    return out


def load_labels(rom, srcdir):
    """labels/*.txt -> {address: name}, {address: (last address, name)} for the tables with a range."""
    names, ranges, seen = {}, {}, {}
    for path in sorted(glob.glob(os.path.join(srcdir, "labels", "*.txt"))):
        ram = os.path.basename(path).startswith("ram")
        for i, line in enumerate(open(path, encoding="utf8"), 1):
            text, _, note = line.partition("#")
            if not text.strip():
                continue
            here = f"{os.path.basename(path)}:{i}"
            f = re.match(r"([0-9A-F]{6})(?:-([0-9A-F]{6}))?\s+([A-Za-z_][A-Za-z0-9_]*)\s*$", text)
            if not f or not note.strip():
                raise SystemExit(f"{here}: want 'ADDRESS[-LAST] name  # evidence', got: {line.strip()}")
            addr, last, name = int(f[1], 16), int(f[2] or f[1], 16), f[3]
            if addr >> 16 not in RAM if ram else (to_off(addr) or 0) >= len(rom) or to_off(addr) is None or to_addr(to_off(addr)) != addr:
                raise SystemExit(f"{here}: ${addr:06X} is not a {'RAM' if ram else 'canonical ROM'} address")
            if last < addr or last >> 16 != addr >> 16:
                raise SystemExit(f"{here}: a range stays in its bank, first address first")
            if re.match(r"L_[0-9A-F]{6}$", name) or name.upper() in {"A", "X", "Y", "S", "LO", "BANK", "ORG", "DB", "DW", "DL"} | {o[0] for o in OPS}:
                raise SystemExit(f"{here}: {name} is taken by the assembler")
            for key, what in ((addr, f"${addr:06X}"), (name, name)):
                if key in seen:
                    raise SystemExit(f"{here}: {what} is already in {seen[key]}")
                seen[key] = here
            names[addr] = name
            if f[2]:
                ranges[addr] = (last, name)
    return names, ranges


OPS = """
BRK imm8|ORA dpix|COP imm8|ORA sr|TSB dp|ORA dp|ASL dp|ORA dpil|PHP imp|ORA immM|ASL imp|PHD imp|TSB abs|ORA abs|ASL abs|ORA long
BPL rel|ORA dpiy|ORA dpi|ORA sriy|TRB dp|ORA dpx|ASL dpx|ORA dpily|CLC imp|ORA absy|INC imp|TCS imp|TRB abs|ORA absx|ASL absx|ORA longx
JSR abs|AND dpix|JSL long|AND sr|BIT dp|AND dp|ROL dp|AND dpil|PLP imp|AND immM|ROL imp|PLD imp|BIT abs|AND abs|ROL abs|AND long
BMI rel|AND dpiy|AND dpi|AND sriy|BIT dpx|AND dpx|ROL dpx|AND dpily|SEC imp|AND absy|DEC imp|TSC imp|BIT absx|AND absx|ROL absx|AND longx
RTI imp|EOR dpix|WDM imm8|EOR sr|MVP bm|EOR dp|LSR dp|EOR dpil|PHA imp|EOR immM|LSR imp|PHK imp|JMP abs|EOR abs|LSR abs|EOR long
BVC rel|EOR dpiy|EOR dpi|EOR sriy|MVN bm|EOR dpx|LSR dpx|EOR dpily|CLI imp|EOR absy|PHY imp|TCD imp|JML long|EOR absx|LSR absx|EOR longx
RTS imp|ADC dpix|PER rel16|ADC sr|STZ dp|ADC dp|ROR dp|ADC dpil|PLA imp|ADC immM|ROR imp|RTL imp|JMP absi|ADC abs|ROR abs|ADC long
BVS rel|ADC dpiy|ADC dpi|ADC sriy|STZ dpx|ADC dpx|ROR dpx|ADC dpily|SEI imp|ADC absy|PLY imp|TDC imp|JMP absix|ADC absx|ROR absx|ADC longx
BRA rel|STA dpix|BRL rel16|STA sr|STY dp|STA dp|STX dp|STA dpil|DEY imp|BIT immM|TXA imp|PHB imp|STY abs|STA abs|STX abs|STA long
BCC rel|STA dpiy|STA dpi|STA sriy|STY dpx|STA dpx|STX dpy|STA dpily|TYA imp|STA absy|TXS imp|TXY imp|STZ abs|STA absx|STZ absx|STA longx
LDY immX|LDA dpix|LDX immX|LDA sr|LDY dp|LDA dp|LDX dp|LDA dpil|TAY imp|LDA immM|TAX imp|PLB imp|LDY abs|LDA abs|LDX abs|LDA long
BCS rel|LDA dpiy|LDA dpi|LDA sriy|LDY dpx|LDA dpx|LDX dpy|LDA dpily|CLV imp|LDA absy|TSX imp|TYX imp|LDY absx|LDA absx|LDX absy|LDA longx
CPY immX|CMP dpix|REP imm8|CMP sr|CPY dp|CMP dp|DEC dp|CMP dpil|INY imp|CMP immM|DEX imp|WAI imp|CPY abs|CMP abs|DEC abs|CMP long
BNE rel|CMP dpiy|CMP dpi|CMP sriy|PEI dpi|CMP dpx|DEC dpx|CMP dpily|CLD imp|CMP absy|PHX imp|STP imp|JML absil|CMP absx|DEC absx|CMP longx
CPX immX|SBC dpix|SEP imm8|SBC sr|CPX dp|SBC dp|INC dp|SBC dpil|INX imp|SBC immM|NOP imp|XBA imp|CPX abs|SBC abs|INC abs|SBC long
BEQ rel|SBC dpiy|SBC dpi|SBC sriy|PEA abs|SBC dpx|INC dpx|SBC dpily|SED imp|SBC absy|PLX imp|XCE imp|JSR absix|SBC absx|INC absx|SBC longx
"""
OPS = [tuple(o.split()) for o in OPS.replace("\n", "|").strip("|").split("|")]
assert len(OPS) == 256

SIZE = {"imp": 1, "imm8": 2, "rel": 2, "rel16": 3, "bm": 3, "abs": 3, "absx": 3, "absy": 3,
        "absi": 3, "absix": 3, "absil": 3, "long": 4, "longx": 4}
FMT = {"imp": "", "imm8": "#${:02X}", "immM": "#${:0{w}X}", "immX": "#${:0{w}X}",
       "dp": "${:02X}", "dpx": "${:02X},X", "dpy": "${:02X},Y", "dpi": "(${:02X})",
       "dpix": "(${:02X},X)", "dpiy": "(${:02X}),Y", "dpil": "[${:02X}]", "dpily": "[${:02X}],Y",
       "sr": "${:02X},S", "sriy": "(${:02X},S),Y", "abs": "${:04X}", "absx": "${:04X},X",
       "absy": "${:04X},Y", "absi": "(${:04X})", "absix": "(${:04X},X)", "absil": "[${:04X}]",
       "long": "${:06X}", "longx": "${:06X},X"}
STOP = {"RTS", "RTL", "RTI", "JMP", "JML", "BRA", "BRL", "STP"}


HIROM = False  # set by set_map()


def set_map(rom):
    """Pick LoROM or HiROM from the map-mode byte of the header at $FFC0."""
    global HIROM
    HIROM = len(rom) > 0xFFFF and rom[0xFFD5] & 0xEF in (0x21, 0x25)
    return 0xFFC0 if HIROM else 0x7FC0


def to_off(addr):
    """SNES address -> file offset, or None if not ROM."""
    bank, lo = addr >> 16 & 0x7F, addr & 0xFFFF
    if HIROM:
        if bank in (0x7E, 0x7F) or (bank < 0x40 and lo < 0x8000):
            return None
        return (bank & 0x3F) << 16 | lo
    return bank * 0x8000 + lo - 0x8000 if lo >= 0x8000 else None


def to_addr(off):
    """File offset -> canonical address ($C0+ banks for HiROM, $80+ for LoROM)."""
    if HIROM:
        return 0xC00000 | off
    return 0x800000 | (off // 0x8000) << 16 | 0x8000 | (off % 0x8000)


def size_of(mode, m, x):
    if mode == "immM":
        return 2 if m else 3
    if mode == "immX":
        return 2 if x else 3
    return SIZE.get(mode, 2)


def target(name, mode, addr, n, arg):
    """Branch/jump/call destination, or None."""
    if mode == "rel":
        return (addr & 0xFF0000) | ((addr + n + (arg - 256 if arg > 127 else arg)) & 0xFFFF)
    if mode == "rel16" and name == "BRL":
        return (addr & 0xFF0000) | ((addr + n + arg) & 0xFFFF)
    if mode == "abs" and name in ("JSR", "JMP"):
        return (addr & 0xFF0000) | arg
    if mode == "long" and name in ("JSL", "JML"):
        return arg
    return None


def widths(name, arg, m, x, stk):
    """M/X widths and PHP stack after one instruction (PLP restores what PHP saved)."""
    if name == "REP":
        return m and not arg & 0x20, x and not arg & 0x10, stk
    if name == "SEP":
        return m or bool(arg & 0x20), x or bool(arg & 0x10), stk
    if name == "PHP":
        return m, x, stk + ((m, x),)
    if name == "PLP" and stk:
        return stk[-1][0], stk[-1][1], stk[:-1]
    return m, x, stk  # shortcut: XCE and unpaired PLP keep current widths


def pinned(off, m, x):
    """The widths an instruction ran with if it did, else the traced ones; None when off is inside one that ran."""
    if off not in PIN:
        return m, x
    return PIN[off] and PIN[off][1:]


def args_after(name, mode, arg):
    """Bytes of arguments between a call and the next instruction."""
    return ARGS.get(arg, 0) if name == "JSR" and mode == "abs" else 0


def seen_returns(rom):
    """returns() answers taken from calls that ran: (routine, m, x) -> widths of the instruction after them, if always the same."""
    out = {}
    for off, v in PIN.items():
        name, mode = OPS[rom[off]]
        if v and name in ("JSR", "JSL"):
            arg = int.from_bytes(rom[off + 1:off + v[0]], "little")
            back = PIN.get(off + v[0] + args_after(name, mode, arg))
            if back:
                out.setdefault((target(name, mode, to_addr(off), v[0], arg), *v[1:]), set()).add(back[1:])
    return {key: back.pop() for key, back in out.items() if len(back) == 1}


def returns(rom, addr, m, x, memo):
    """Widths a subroutine returns with, or None if unknown or its exits disagree."""
    key = (addr, m, x)
    if key in memo:
        return memo[key]
    memo[key] = None  # recursion guard
    exits, seen, work = set(), set(), [(addr, m, x, ())]
    while work and len(seen) < 5000:
        addr, m, x, stk = work.pop()
        while (off := to_off(addr)) is not None and off < len(rom) and (addr, m, x, stk) not in seen:
            seen.add((addr, m, x, stk))
            name, mode = OPS[rom[off]]
            n = size_of(mode, m, x)
            arg = int.from_bytes(rom[off + 1:off + n], "little")
            tgt = target(name, mode, addr, n, arg)
            if name in ("RTS", "RTL"):
                exits.add((m, x))
                break
            if name in ("JSR", "JSL") and tgt is not None:
                m, x = returns(rom, tgt, m, x, memo) or (m, x)
            else:
                if tgt is not None:
                    work.append((tgt, m, x, stk))
                m, x, stk = widths(name, arg, m, x, stk)
                if name in STOP or name in ("JSR", "JSL"):  # indirect call: give up on this path
                    break
            addr = (addr & 0xFF0000) | ((addr + n + args_after(name, mode, arg)) & 0xFFFF)
    memo[key] = exits.pop() if len(exits) == 1 else None
    return memo[key]


def jump_table(rom, table, mask, stride, code, data):
    """Targets of a JMP/JSR (table,X) dispatch; marks the table's bytes as data.
    shortcut: length is guessed (index mask, first target, existing code, $0000/$FFFF words),
    handlers more than $1000 from the first are taken as the end, as are code, $0000/$FFFF and
    the index mask, so a table followed by nearby-looking words can still overshoot."""
    bank, targets, end = table & 0xFF0000, [], 0x10000
    if to_off(table) in POINTERS:
        return targets
    limit = min(64, mask + 1 if mask is not None else 64)  # mask is applied before the index is doubled
    for i in range(limit):
        lo = (table + stride * i) & 0xFFFF
        off = to_off(bank | lo)
        if lo + 1 >= end or off is None or off + 1 >= len(rom) or any(o in code or o in PIN for o in (off, off + 1)):
            break
        w = rom[off] | rom[off + 1] << 8
        if w in (0, 0xFFFF) or to_off(bank | w) is None or table & 0xFFFF <= w <= lo + 1                 or targets and abs(w - (targets[0] & 0xFFFF)) > 0x1000:
            break
        data.update({off: bank | w, off + 1: None})
        targets.append(bank | w)
        if w > table & 0xFFFF:
            end = min(end, w)
    return targets


def trace(rom, entries, st=None):
    code, labels, data, memo = st or ({}, set(), {}, {})  # offset -> (size, m, x); label offsets; jump-table words -> target, arguments -> None
    work = [(a, m, x, ()) for a, m, x in entries]
    while work:
        addr, m, x, stk = work.pop()
        mask = None  # last AND #imm on this path, bounds a following jump table
        shift = stride = 0  # ASLs just before TAX give the table's entry size
        while True:
            off = to_off(addr)
            # one byte read there is no table: a word read of the table before it runs one over
            if off is None or off >= len(rom) or off in code or off in data or {off, off + 1} <= READ or pinned(off, m, x) is None:
                break
            m, x = pinned(off, m, x)
            name, mode = OPS[rom[off]]
            n = size_of(mode, m, x)
            if off + n > len(rom) or any(off + i in code or off + i in data or off + i in READ or PIN.get(off + i) for i in range(1, n)):
                break
            code[off] = (n, m, x)
            arg = int.from_bytes(rom[off + 1:off + n], "little")
            shift, prev_shift = (shift + 1 if name == "ASL" and mode == "imp" else 0), shift
            if name == "AND" and mode == "immM":
                mask = arg
            elif name == "TAX":
                stride = 1 << max(prev_shift, 1)
            elif name in ("JMP", "JSR") and mode == "absix":
                for t in jump_table(rom, (addr & 0xFF0000) | arg, mask, stride or 2, code, data):
                    labels.add(to_off(t))
                    work.append((t, m, x, ()))
            skip = args_after(name, mode, arg)
            data.update((off + n + i, None) for i in range(skip))
            nxt = (addr & 0xFF0000) | ((addr + n + skip) & 0xFFFF)
            tgt = target(name, mode, addr, n, arg)
            call = name in ("JSR", "JSL") and tgt is not None
            if tgt is not None and to_off(tgt) is not None and to_off(tgt) < len(rom):
                labels.add(to_off(tgt))
                work.append((tgt, m, x, () if call else stk))
            if call:
                m, x = returns(rom, tgt, m, x, memo) or (m, x)
            else:
                m, x, stk = widths(name, arg, m, x, stk)
            if name in STOP:
                break
            addr = nxt
    return code, labels, data, memo


def inside(code, off):
    """Is off in the middle of a known instruction?"""
    return any(off - k in code and code[off - k][0] > k for k in (1, 2, 3))


def plausible(rom, start, m, x, st, rare, limit=3000):
    """Would tracing from start with these widths decode cleanly: no opcode the traced code
    never uses (BRK/COP/WDM/STP and friends), no landing inside known code or jump tables,
    no running off ROM? Follows branches and calls like trace(). Used to vet guesses."""
    code, _, data, memo = st
    seen, work = set(), [(start, m, x, ())]
    while work:
        addr, m, x, stk = work.pop()
        while True:
            off = to_off(addr)
            if off is None or off >= len(rom) or off in data or off in READ or len(seen) > limit:
                return False
            if off in code or (off, m, x) in seen:
                break
            name, mode = OPS[rom[off]]
            n = size_of(mode, m, x)
            if rom[off] in rare or inside(code, off) or any(off + i in code or off + i in data or off + i in READ for i in range(1, n)):
                return False
            seen.add((off, m, x))
            arg = int.from_bytes(rom[off + 1:off + n], "little")
            tgt = target(name, mode, addr, n, arg)
            if tgt is not None:
                if to_off(tgt) is None and name in ("JSL", "JML") and tgt >> 16 & 0x7F < 0x7E:
                    return False
                if to_off(tgt) is not None:
                    work.append((tgt, m, x, () if name in ("JSR", "JSL") else stk))
            if name in ("JSR", "JSL") and tgt is not None:
                m, x = returns(rom, tgt, m, x, memo) or (m, x)
            else:
                m, x, stk = widths(name, arg, m, x, stk)
            if name in STOP:
                break
            addr = (addr & 0xFF0000) | ((addr + n + args_after(name, mode, arg)) & 0xFFFF)
    return True


def guesses(rom, code):
    """Entry points suggested by pointers, as (snes_addr, m, x) using the widths at the
    referencing site: long pointers built by LDA #lo / STA a ... LDA #bank / STA a+2 (the
    object script pointers at $26/$2A), PEA #bank / PEA #lo pairs, and the bytes straight
    after an RTS/RTL/JMP/JML/BRA/BRL (routines only reached through RAM pointers).
    shortcut: the lo/bank stores must be within 8 instructions of each other."""
    out, stores, prev, pea = [], {}, None, None
    for i, off in enumerate(sorted(code)):
        n, m, x = code[off]
        name, mode = OPS[rom[off]]
        arg = int.from_bytes(rom[off + 1:off + n], "little")
        if name == "STA" and prev and prev[0] == "LDA" and prev[1] == "immM":
            key = (mode, arg)
            stores[key] = (prev[2], i)
            lo = stores.get((mode, arg - 2))
            if lo and i - lo[1] <= 8 and to_off(prev[2] << 16) is not None:
                out.append((prev[2] << 16 | lo[0], m, x))
        if name == "PEA":
            if pea is not None and to_off(pea << 16 | arg) is not None and pea < 0x100:
                out.append((pea << 16 | arg, m, x))
            pea = arg
        if name in STOP and name not in ("RTI", "STP"):
            out.append((to_addr(off + n), m, x))
        prev = (name, mode, arg)
    return out


def halves(rom, code):
    """Long pointers handed over in two registers, LDA #bank then LDX #address (how the game names graphics and
    palettes): {offset of either instruction: ("bank" or "lo", snes_addr)}."""
    out = {}
    for off in code:
        nxt = off + 3
        if rom[off] == 0xA9 and rom[nxt] == 0xA2 and code[off][0] == code.get(nxt, (0,))[0] == 3 and rom[off + 2] == 0:
            t = rom[off + 1] << 16 | rom[nxt + 2] << 8 | rom[nxt + 1]
            if to_off(t) not in code:  # the one pair that lands in code is two plain numbers
                out.update({off: ("bank", t), nxt: ("lo", t)})
    return out


def operand(rom, off, addr, name, mode, n, m, x, labels):
    arg = int.from_bytes(rom[off + 1:off + n], "little")
    if mode in ("rel", "rel16") and name != "PER":
        d = arg - (1 << 8 * (n - 1)) if arg >> (8 * (n - 1) - 1) else arg
        t = (addr & 0xFF0000) | ((addr + n + d) & 0xFFFF)
        return f"L_{to_addr(to_off(t)):06X}" if to_off(t) in labels else f"${t & 0xFFFF:04X}"
    if mode == "bm":
        return f"${rom[off + 2]:02X},${rom[off + 1]:02X}"
    if mode == "rel16":
        return f"${(addr + n + arg) & 0xFFFF:04X}"
    if name in ("JSR", "JMP") and mode == "abs":
        t = (addr & 0xFF0000) | arg
        if to_off(t) in labels:
            return f"L_{to_addr(to_off(t)):06X}"
    if name in ("JSL", "JML") and mode == "long" and to_off(arg) in labels and to_addr(to_off(arg)) == arg:
        return f"L_{arg:06X}"  # only when the label is the exact operand, so the bank byte is not lost
    w = 2 if n == 2 else 4
    return FMT[mode].format(arg, w=w)


def fallen(rom, code):
    """Offsets an instruction falls through to, past the arguments of a call."""
    return {o + v[0] + args_after(*OPS[rom[o]], int.from_bytes(rom[o + 1:o + 3], "little"))
            for o, v in code.items() if OPS[rom[o]][0] not in STOP}


def data_bank(rom, off, prev, bank):
    """The data bank after an instruction, as far as a straight reading tells: $7E in ordinary code (the boot leaves it
    there), None once something else is pulled into it. prev: the instruction before, as (name, argument).
    ponytail: listing order, not control flow; names on absolute operands from $2000 up hang on it, the bytes do not."""
    name, mode = OPS[rom[off]]
    if name == "MVN":
        return 0x7E if rom[off + 1] == 0x7E else None
    if name == "PLB":
        if prev[0] == "PEA":
            return 0x7E if prev[1] & 0xFF == 0x7E else None
        if prev[0] == "PLB":
            return bank  # the second half of a PEA's word
        return None if prev[0] in ("PHA", "PHX", "PHY", "PHK") else 0x7E
    return 0x7E if name in STOP and name not in ("BRA", "BRL", "JMP") else bank


def named_operand(rom, off, name, mode, n, m, x, a, bank):
    """The operand with names, as (width suffix, text), or None if nothing in it has one."""
    arg = int.from_bytes(rom[off + 1:off + n], "little")
    if off in a.refs:
        part, t = a.refs[off]
        if t in a.known:
            return ".w", f"#{part}({a.known[t]})"
    t = None
    if mode in ("absix", "abs") and name in ("JMP", "JSR"):
        t = (0x7E0000 if arg < 0x2000 else to_addr(off) & 0xFF0000) | arg
    elif mode in ("absi", "absil") and arg < 0x2000:
        t = 0x7E0000 | arg
    elif mode in ("long", "longx"):
        t = arg
    elif mode in ("abs", "absx", "absy") and name != "PEA" and (arg < 0x2000 or bank == 0x7E) and (mode == "abs" or arg > 0xFF):  # $0002,Y is an offset, not an address
        t = 0x7E0000 | arg
    if t not in a.known:
        return None
    one = name in ("JMP", "JSR", "JML", "JSL")
    return "" if one else ".l" if n == 4 else ".w", re.sub(r"\$\{.*?\}", a.known[t], FMT[mode])


class Analysis:
    """What the tool knows about a cart: code {offset: (size, m, x)}, traced (the part of it reached from the vectors and
    entries, the rest is guessed), labels (offsets), data {jump-table offset: target}, names {address: name},
    ranges, refs (pointer halves), and known: every address the listing can refer to by name."""


def analyse(rom, srcdir):
    a = Analysis()
    h = set_map(rom)
    vec = lambda o: int.from_bytes(rom[h + o:h + o + 2], "little")
    entries = [vec(0x24), vec(0x26), vec(0x2E), vec(0x2A), vec(0x3C)]  # COP, BRK, IRQ, NMI, RESET
    a.vectors = [(0x800000 | v, True, True) for v in entries if v >= 0x8000]
    extra = load_entries(rom, srcdir)
    a.named = os.path.isdir(os.path.join(srcdir, "labels"))
    a.names, a.ranges = load_labels(rom, srcdir)
    rom_names = {t for t in a.names if t >> 16 not in RAM}
    for first, (last, _) in a.ranges.items():
        if first in rom_names:
            READ.update(range(to_off(first), to_off(last) + 1))
    # the last entry is traced first; runs go first address first, so a PHP is seen before its PLP
    starts = [(t, False, False) for t, _ in POINTERS.values()] + extra[::-1] + a.vectors if PIN else a.vectors + extra
    data = {off + i: None if i else t for off, (t, n) in POINTERS.items() for i in range(n)}
    st = trace(rom, starts, ({}, {to_off(t) for t, _ in POINTERS.values()}, data, seen_returns(rom)))
    code, labels = st[0], st[1]
    a.traced = set(code)
    rare = set(range(256)) - {rom[o] for o in code}  # opcodes the vector-reached code never uses
    while True:  # grow coverage from pointers until nothing new turns up
        found = 0
        for t, m, x in guesses(rom, code):
            if to_off(t) in code:
                continue
            for mx in dict.fromkeys([(m, x), (True, True), (False, False), (True, False), (False, True)]):
                if plausible(rom, t, *mx, st, rare):
                    labels.add(to_off(t))
                    trace(rom, [(t, *mx)], st)
                    found += 1
                    break
        if not found:
            break
    if PIN:  # a run starts wherever the log does: only one that nothing falls into is an entry
        labels |= {to_off(t) for t, _, _ in starts} - fallen(rom, code)
    else:
        labels |= {to_off(t) for t, _, _ in starts}
    a.code, a.labels, a.data = code, labels, st[2]
    a.known, a.lost = {}, set()
    if a.named:
        inner = {o + i: o for o, v in code.items() for i in range(1, v[0])}
        for t in rom_names:
            if to_off(t) in inner:
                raise SystemExit(f"{a.names[t]}: ${t:06X} is inside the instruction at ${to_addr(inner[to_off(t)]):06X}")
        for first, (last, name) in a.ranges.items():
            hit = [o for o in range(to_off(first), to_off(last) + 1) if o in PIN] if first in rom_names else []
            if hit:
                raise SystemExit(f"{name}: the table ${first:06X}-${last:06X} has code that ran at ${to_addr(hit[0]):06X}")
        a.refs = halves(rom, code)
        labels |= {to_off(to_addr(o) & 0xFF0000 | int.from_bytes(rom[o + 1:o + 3], "little")) for o in code
                   if OPS[rom[o]][1] == "absix" and to_off(int.from_bytes(rom[o + 1:o + 3], "little")) is not None}
        labels |= {to_off(t) for t in rom_names}
        a.lost = {o for o in labels if o in inner}  # wanted by a jump, but the bytes are read as one instruction
        labels -= a.lost
        a.known = {to_addr(o): f"L_{to_addr(o):06X}" for o in labels}
        a.known.update(a.names)
    return a


def listing(rom, a):
    """{file name: text}, one file a bank, and ram.asm with the RAM names."""
    out, code, labels = {}, a.code, a.labels
    size = 0x10000 if HIROM else 0x8000
    ram = sorted((t, name) for t, name in a.names.items() if t >> 16 in RAM)
    if a.named:
        out["ram.asm"] = "; RAM names, from labels/ram.txt\n" + "".join(f"{name} = ${t:06X}\n" for t, name in ram)
    for bank in range(len(rom) // size):
        off, end = bank * size, (bank + 1) * size
        org = to_addr(off)
        lines = [f"; bank ${org >> 16:02X}  (file offset ${off:06X})", f"org ${org:06X}", ""]
        prev, db = ("", 0), 0x7E
        while off < end:
            addr = to_addr(off)
            if off in labels:
                lines.append(f"{a.names.get(addr) or 'L_%06X' % addr}:")
            if off in code:
                n, m, x = code[off]
                name, mode = OPS[rom[off]]
                ops = operand(rom, off, addr, name, mode, n, m, x, labels)
                ops = re.sub(r"L_([0-9A-F]{6})", lambda t: a.names.get(int(t[1], 16), t[0]), ops)
                sub = a.named and named_operand(rom, off, name, mode, n, m, x, a, db)
                text = f"{name}{sub[0]} {sub[1]}" if sub else (name + " " + ops).strip()
                raw = " ".join(f"{b:02X}" for b in rom[off:off + n])
                lines.append(f"    {text:<32}; ${addr:06X}  {raw:<12} {'m' if m else 'M'}{'x' if x else 'X'}")
                db = data_bank(rom, off, prev, db)
                prev = name, int.from_bytes(rom[off + 1:off + n], "little")
                off += n
            elif a.named and a.data.get(off) in a.known:
                n = POINTERS.get(off, (0, 2))[1]
                lines.append(f"    d{'wl'[n - 2]} {a.known[a.data[off]]:<29}; ${addr:06X}")
                off += n
            else:
                stop = off + 1
                while stop < end and stop not in code and stop not in labels and stop - off < 16 \
                        and not (a.named and a.data.get(stop) in a.known):
                    stop += 1
                lines.append(f"    db {','.join('$%02X' % b for b in rom[off:stop]):<64}; ${addr:06X}")
                off = stop
        out[f"bank_{org >> 16:02X}.asm"] = "\n".join(lines) + "\n"
    return out


def main(rom_path, outdir, srcdir=None):
    rom = open(rom_path, "rb").read()
    a = analyse(rom, srcdir or outdir)
    os.makedirs(outdir, exist_ok=True)
    for name, text in listing(rom, a).items():
        open(os.path.join(outdir, name), "w").write(text)
    size = sum(v[0] for v in a.code.values())
    print(f"{len(a.code)} instructions, {size} code bytes ({100 * size / len(rom):.1f}% of ROM), {len(a.labels)} labels")


if __name__ == "__main__":
    main(*sys.argv[1:4])
