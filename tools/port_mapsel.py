"""Port the Japanese debug map select and sound test ($88E141-$88F217 in Kirby Bowl) to Kirby's Dream Course (USA).

Usage: python tools/port_mapsel.py us.sfc jp.sfc out.sfc  (or the European cart with --eu)
The US cart has no room at $88E141, so the ROM grows to 2 MB and the Japanese bytes go to bank $A0 at the same
offsets (local JSRs, jump tables and DMA list pointers stay valid). Then every operand that names the Japanese cart is
retargeted: calls into banks $80/$81, RAM that moved (the course/hole words and tomatoes are 2 lower in the US cart,
the two-player flag is $17FF), bank $88 data reads, the screen's US graphics and palette, and the exit to the course
start. The music name list loses OPENING DEMO ($83), which the US cart does not have, and the music limit drops by one.
The course select call at $80F1E3 is pointed at the map select, as the Japanese debug code does with $80EDF5.
The European cart has every routine, RAM word and the palette at the US addresses; only the screen's tiles ($94EF59)
and tile map ($949F64) sit elsewhere (eu=True).
"""
import sys

off = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)

CALLS = {0x80BBBB: 0x80C025, 0x80C652: 0x80CABC, 0x80B7B5: 0x80B5D6, 0x80B7D3: 0x80B5F4, 0x80C91F: 0x80CD89,
         0x80C632: 0x80CA9C, 0x808698: 0x808696, 0x8090CA: 0x8090C8, 0x80879B: 0x808799, 0x808F5D: 0x808F5B,
         0x80B68B: 0x80B4AC, 0x80B721: 0x80B542, 0x80B7DF: 0x80B600, 0x80A483: 0x80A481, 0x80EE60: 0x80F256}
RAM = {0x6A5C: 0x6A5A, 0x6A5E: 0x6A5C, 0x6A60: 0x6A5E, 0x6A62: 0x6A60, 0xD7A4: 0xD7A2, 0xD7F2: 0xD7F0,
       0xD7F4: 0xD7F2, 0x182B: 0x17FF}
# (address, old bytes, new bytes): the screen's graphics, palette and the music limit
FIXED = [(0x88E172, "a9 97 00 a2 78 92", "a9 94 00 a2 ab eb"),   # tiles $979278 -> $94EBAB
         (0x88E183, "a9 96 00 a2 01 ca", "a9 94 00 a2 ff 9c"),   # tilemap $96CA01 -> $949CFF
         (0x88E19A, "a2 b8 8f", "a2 a4 cd"),                     # palette $988FB8 -> $98CDA4
         (0x88E3C2, "e0 21 00", "e0 20 00"),                     # music 0..$21 -> 0..$20
         (0x88E221, "54 7e 88", "54 7e a0")]                     # MVN $88,$7E -> $A0
# the row highlight's eight DMA records ($88E467, 9 bytes each) name their source ($88E4AF / $88E4B1) by bank
FIXED += [(0x88E467 + 9 * k + 3, "%02x e4 88" % (0xAF + 2 * (k // 4)), "%02x e4 a0" % (0xAF + 2 * (k // 4))) for k in range(8)]
CODE = [(0x88E141, 0x88E1DF), (0x88E209, 0x88E230), (0x88E23F, 0x88E457), (0x88E4B3, 0x88E52A), (0x88E733, 0x88E75A),
        (0x88E764, 0x88E78F), (0x88E799, 0x88E7C4), (0x88E7CD, 0x88E80F)]
LO, HI = 0x88E141, 0x88F218
MUSIC = 0x88EFF8  # 34 names of 16 bytes; entry 5 is OPENING DEMO
LONG = {0x22, 0x5C, 0xAF, 0xBF, 0x8F, 0x9F}
ABS = {0xAD, 0x8D, 0x9C, 0xEE, 0xCE, 0xAE, 0xAC, 0x9D, 0x99, 0xBD, 0xB9, 0xCD, 0xEC, 0xCC, 0x0D, 0x2D, 0x6D, 0xED}


EU = {"a9 94 00 a2 ab eb": "a9 94 00 a2 59 ef", "a9 94 00 a2 ff 9c": "a9 94 00 a2 64 9f"}


def build(us, jp, eu=False):
    """The ported ROM (2 MB) and a log of (address, old, new) for every retargeted operand. us is the US cart, or the
    European one with eu=True."""
    import os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import disasm as D
    assert len(us) == 0x100000
    rom = bytearray(us) + b"\xFF" * 0x100000
    rom[0x7FD7] = 0x0B  # 2 MB
    base = lambda a: 0x100000 + (a & 0x7FFF)  # bank $A0, same offset
    rom[base(LO):base(HI)] = jp[off(LO):off(HI)]
    names = [jp[off(MUSIC) + 16 * i:off(MUSIC) + 16 * i + 16] for i in range(34)]
    del names[5]
    rom[base(MUSIC):base(MUSIC) + 16 * 34] = b"".join(names) + b" " * 16
    log = []
    D.set_map(jp)
    for lo, hi in CODE:
        a, m, x = lo, False, False
        while a < hi:
            o, b = jp[off(a)], base(a)
            n = D.size_of(D.OPS[o][1], m, x)
            if o in (0xC2, 0xE2):  # REP / SEP
                v = jp[off(a) + 1]
                if v & 0x20: m = o == 0xE2
                if v & 0x10: x = o == 0xE2
            if o in LONG:
                t = jp[off(a) + 1] | jp[off(a) + 2] << 8 | jp[off(a) + 3] << 16
                new = CALLS.get(t) if o in (0x22, 0x5C) else None
                if new is None and t >> 16 == 0x88: new = 0xA00000 | t & 0xFFFF
                if new is None and o in (0x22, 0x5C): raise SystemExit(f"unmapped call ${t:06X} at ${a:06X}")
                if new is not None:
                    rom[b + 1:b + 4] = bytes([new & 255, new >> 8 & 255, new >> 16]); log.append((a, t, new))
            elif o in ABS:
                t = jp[off(a) + 1] | jp[off(a) + 2] << 8
                if t in RAM:
                    rom[b + 1:b + 3] = bytes([RAM[t] & 255, RAM[t] >> 8]); log.append((a, t, RAM[t]))
            a += n
    for a, old, new in FIXED:
        old, new = bytes.fromhex(old), bytes.fromhex(EU.get(new, new) if eu else new)
        assert jp[off(a):off(a) + len(old)] == old, hex(a)
        rom[base(a):base(a) + len(new)] = new; log.append((a, int(old.hex(), 16), int(new.hex(), 16)))
    assert rom[off(0x80F1E3):off(0x80F1E3) + 4] == bytes.fromhex("22 f5 fb 81")
    rom[off(0x80F1E3) + 1:off(0x80F1E3) + 4] = bytes([0x41, 0xE1, 0xA0])  # JSL $A0E141
    rom[0x7FDC:0x7FE0] = b"\x00\x00\xff\xff"  # header checksum and complement
    s = sum(rom) & 0xFFFF
    rom[0x7FDC:0x7FE0] = bytes([(s ^ 0xFFFF) & 255, (s ^ 0xFFFF) >> 8, s & 255, s >> 8])
    return rom, log


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "--eu"]
    rom, log = build(open(a[0], "rb").read(), open(a[1], "rb").read(), "--eu" in sys.argv)
    open(a[2], "wb").write(rom)
    for a, t, n in log: print(f"${a:06X}  {t:X} -> {n:X}")
