"""Assembler for the listings tools/disasm.py writes (its OPS table, LoROM or HiROM as the header it assembles says).

Usage: python tools/asm.py <listing folder> <out.sfc>     python tools/asm.py   (self-check)
Works from mnemonics, operands and labels alone: comments, where the listing has its addresses and bytes, are dropped first.
Syntax, one statement a line:  org $808000 | name: | name = $7ED7F4 | db $12,... | dw name,$1234 | dl name | MNEMONIC[.b|.w|.l] operand
The operand's size is the text's: $12, $1234 or $123456, or with a name the suffix; it may be left out where the
mnemonic has one size only. #lo(name) and #bank(name) are the halves of a pointer. A name's value is where the text
puts it, never what it is called. Every byte must be written once: gaps, overlaps, unknown names, branches out of
reach and calls to a name in another bank stop with file and line."""
import glob
import os
import re
import sys

import disasm as D

FORMS = {}  # (mnemonic, operand with ~ for each value) -> {operand bytes: (opcode, mode)}
for code, (name, mode) in enumerate(D.OPS):
    shape = {"rel": "~", "rel16": "~", "bm": "~,~"}.get(mode) or re.sub(r"\$\{.*?X\}", "~", D.FMT[mode])
    for size in {D.size_of(mode, m, m) - 1 for m in (True, False)}:
        assert size not in FORMS.setdefault((name, shape), {}), (name, shape)
        FORMS[name, shape][size] = code, mode
VALUE = re.compile(r"\$([0-9A-F]+)|(?:(lo|bank)\()?\b((?![XYS]\b)[A-Za-z_]\w*)\b(?(2)\))")


def assemble(files):
    """{file name: text} -> the image (bytes)."""
    names, lines, pc = {}, [], None

    def fail(where, why):
        raise SystemExit(f"{where}: {why}")

    def define(name, value, where):
        if name in names:
            fail(where, f"{name} is defined twice")
        names[name] = value

    for file in sorted(files):  # sizes come from the text alone, so one pass places everything
        for i, line in enumerate(files[file].split("\n"), 1):
            text, where = line.split(";", 1)[0].strip(), f"{file}:{i}"
            if not text:
                continue
            m = re.match(r"(\w+)(?::$| = \$([0-9A-F]{6})$)", text)
            if m:
                define(m[1], int(m[2], 16) if m[2] else pc, where)
                continue
            op, _, arg = text.partition(" ")
            arg = arg.strip()
            if op == "org":
                pc = int(arg[1:], 16)
                continue
            if pc is None:
                fail(where, "no org before this")
            if op in ("db", "dw", "dl"):
                size, form = "_bwl".index(op[1]) * (arg.count(",") + 1), None
            else:
                name, _, suffix = op.partition(".")
                forms = FORMS.get((name, VALUE.sub("~", arg)))
                if not forms:
                    fail(where, f"no such instruction: {text}")
                size, digits = {"": 0, "b": 1, "w": 2, "l": 3}.get(suffix), re.search(r"\$([0-9A-F]+)", arg)
                if digits and not suffix:
                    size = len(digits[1]) / 2
                if len(forms) == 1 and (not size or {f[1] for f in forms.values()} & {"rel", "bm"}):
                    size = next(iter(forms))  # a branch is written with its whole target, MVN with two one-byte banks
                if size not in forms:
                    fail(where, f"{'operand size not given' if not size else 'no form of that size'}: {text}")
                size = int(size)
                form, size = (name, forms[size][0], forms[size][1], size), size + 1
            lines.append((where, pc, op, arg, form, size))
            pc += size

    def value(m, where):
        if m[1]:
            return int(m[1], 16)
        if m[3] not in names:
            fail(where, f"{m[3]} is not defined")
        v = names[m[3]]
        return v & 0xFFFF if m[2] == "lo" else v >> 16 if m[2] == "bank" else v

    image = {}
    for where, pc, op, arg, form, size in lines:
        found = list(VALUE.finditer(arg))
        v = [value(m, where) for m in found]
        if form is None:
            each = size // len(v)
            if any(m[1] and x >> 8 * each for m, x in zip(found, v)) or each == 1 and any(not m[1] for m in found):
                fail(where, f"too big: {arg}")
            raw = b"".join((x & (1 << 8 * each) - 1).to_bytes(each, "little") for x in v)
        else:
            name, code, mode, n = form
            near = mode in ("rel", "rel16") or mode in ("abs", "absix") and name in ("JMP", "JSR")
            if near and not found[0][1] and v[0] >> 16 != pc >> 16 and not 0x7E0000 <= v[0] < 0x7E2000:  # low RAM is in every bank
                fail(where, f"{found[0][0]} is in another bank")
            if mode in ("rel", "rel16"):
                d = (v[0] - pc - size + 0x8000 & 0xFFFF) - 0x8000
                if mode == "rel" and not -128 <= d < 128:
                    fail(where, f"branch out of reach: {arg}")
                v = [d & (1 << 8 * n) - 1]
            elif mode == "bm":
                v, n = [v[1], v[0]], 1
            elif found and not found[0][1]:
                v = [v[0] & (1 << 8 * n) - 1]
            if any(x >> 8 * n for x in v):
                fail(where, f"too big for {n} bytes: {arg}")
            raw = bytes([code]) + b"".join(x.to_bytes(n, "little") for x in v)
        assert len(raw) == size, where
        off = D.to_off(pc)
        if off is None or D.to_off(pc + size - 1) != off + size - 1:
            fail(where, f"${pc:06X} is not in one ROM bank")
        for i, b in enumerate(raw):
            if off + i in image:
                fail(where, f"${pc + i:06X} is written twice")
            image[off + i] = b
    gap = next((i for i in range(len(image)) if i not in image), None)
    if gap is not None:
        raise SystemExit(f"nothing written at ${D.to_addr(gap):06X}")
    return bytes(image[i] for i in range(len(image)))


def demo():
    """Every opcode at both widths, written as disasm.py writes it, comes back as the same bytes; names move with the text."""
    text, want = "org $808000\n", b""
    for code, (name, mode) in enumerate(D.OPS):
        for wide in (False, True):
            n = D.size_of(mode, not wide, not wide)
            raw = bytes([code, 0x12, 0x83, 0x7E][:n])
            text += f"{name} {D.operand(raw, 0, 0x800000 | 0x8000 + len(want), name, mode, n, not wide, not wide, ())} ; junk\n"
            want += raw
    assert assemble({"a": text}) == want
    prog = "v = $7ED7F4\norg $808000\n{}JSR sub\nBRA sub\nJSL sub\nLDA.w v,X\nLDA.l v\nLDX.w #lo(sub)\nLDA.b #bank(sub)\nPEA sub\nsub:\nRTS\ndw sub,$1234\ndl sub\n"
    base = "20 18 80 80 13 22 18 80 80 BD F4 D7 AF F4 D7 7E A2 18 80 A9 80 F4 18 80 60 18 80 34 12 18 80 80"
    assert assemble({"a": prog.format("")}) == bytes.fromhex(base), assemble({"a": prog.format("")}).hex(" ")
    assert assemble({"a": prog.format("NOP\n")}) == b"\xEA" + bytes.fromhex(base.replace("18", "19"))
    for bad in ("LDA v", "LDA #v", "BRA $9000", "JSR nowhere", "LDA #$123", "LDX.l v", "v:", "org $808000\nNOP", "org $818000\nNOP", "db $123"):
        try:
            assemble({"a": "v = $7ED7F4\norg $808000\nNOP\n" + bad + "\n"})
        except SystemExit:
            continue
        raise AssertionError("accepted: " + bad)
    print("asm.py: 512 instruction forms, moved labels and 10 mistakes ok")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        demo()
    else:
        image = assemble({os.path.basename(p): open(p).read() for p in glob.glob(os.path.join(sys.argv[1], "*.asm"))})
        open(sys.argv[2], "wb").write(image)
        print(len(image), "bytes")
