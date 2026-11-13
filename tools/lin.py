"""Linear 65816 listing from an address, for code the tracer in disasm.py did not reach (task and object routines
that are only ever called through tables).  python tools/lin.py rom.sfc ADDR [COUNT] [m] [x]   (m, x: 1 = 8-bit)"""
import sys
a = sys.argv[:]; sys.argv = sys.argv[:1]
import disasm as D
rom = open(a[1], "rb").read(); D.set_map(rom)
addr, count = int(a[2], 16), int(a[3]) if len(a) > 3 else 40
m, x, stk = len(a) > 4 and a[4] == "1", len(a) > 5 and a[5] == "1", ()
for _ in range(count):
    off = D.to_off(addr); name, mode = D.OPS[rom[off]]; n = D.size_of(mode, m, x)
    arg = int.from_bytes(rom[off + 1:off + n], "little")
    if mode in ("rel", "rel16"):
        s = "$%06X" % D.target(name, mode, addr, n, arg - (1 << 8 * (n - 1)) if arg >> (8 * (n - 1) - 1) else arg)
    elif mode == "bm": s = "$%02X,$%02X" % (arg >> 8, arg & 255)
    else: s = D.FMT[mode].format(arg, w=2 * (n - 1))
    print(f"${addr:06X}  {rom[off:off+n].hex(' '):12} {name} {s}")
    m, x, stk = D.widths(name, arg, m, x, stk); addr += n
    if name in ("RTS", "RTL", "RTI", "JMP", "JML", "BRA", "BRL"): print()
