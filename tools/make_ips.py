"""Write the IPS patches in patches/ and check each against its ROMs. Each makes the same byte changes as the Game
Genie codes in docs/kdc.md, which were run in Mesen; the game's own checksum ($808117-$80814B) is not touched.

  kdc_unlock_all.ips        Kirby's Dream Course (USA), (Europe) and the Switch Online dump: $81C80E and $81C837
                            B0->80 (every medal unlock on: map select, sound room, dance select, extra courses) and
                            $81FBA3 D0->80 (every course open on the course map). Game Genie 6DAD-4761 6DA7-4FA1 6DEC-3DA1.
  kirbybowl_unlock_all.ips  Kirby Bowl (Japan) and its Switch Online dump: the same at $88ABC6, $88ABEF, $88DF5B
                            (6DCA-3FC4 6DC3-3734 6D29-3437).
  kirbybowl_debug.ips       Kirby Bowl (Japan) and its Switch Online dump: Start during play opens the debug menu
                            ($81B038-$81B03A 27 AE 83 -> C2 F3 88) and the course select is the map select and sound
                            test ($80EDF6-$80EDF7 AD DF -> 41 E1). Page 3 of the menu shows a blank screen until its
                            TM SELECT value is set (Action Replay 7EED3D17).
  kdc_wobble.ips            Kirby's Dream Course (USA), (Europe) and the Switch Online dump: the uncalled ball wobble
                            $8193A5 wired back in (stub at free $80F950: JSL $8193A0, JSL $81980B, RTL; $8193A1
                            A4->A5; the rolling ball's $818A5F JSL $81980B -> JSL $80F950). tools/tests/wobble.lua.
  kdc_debug_mapselect.ips   Kirby's Dream Course (USA) only: the Japanese debug map select and sound test, ported by
                            tools/port_mapsel.py into a new bank $A0 (the ROM grows to 2 MB); the course select opens it.
  kdc_debug_mapselect_eu.ips  The same for Kirby's Dream Course (Europe) only.

    python tools/make_ips.py
"""
import os
from ips import ips, apply

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
off = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
US = ["Kirby's Dream Course (USA).sfc", "Kirby's Dream Course (Europe).sfc",
      "Kirby's Dream Course (USA, Europe) (Virtual Console, Switch Online).sfc"]
JP = ["Kirby Bowl (Japan).sfc", "Kirby Bowl (Japan) (Virtual Console, Switch Online).sfc"]
PATCHES = {
    "kdc_unlock_all": ([(0x81C80E, 0xB0, 0x80), (0x81C837, 0xB0, 0x80), (0x81FBA3, 0xD0, 0x80)], US),
    "kirbybowl_unlock_all": ([(0x88ABC6, 0xB0, 0x80), (0x88ABEF, 0xB0, 0x80), (0x88DF5B, 0xD0, 0x80)], JP),
    "kirbybowl_debug": ([(0x81B038, 0x27, 0xC2), (0x81B039, 0xAE, 0xF3), (0x81B03A, 0x83, 0x88),
                         (0x80EDF6, 0xAD, 0x41), (0x80EDF7, 0xDF, 0xE1)], JP),
    "kdc_wobble": ([(0x80F950 + i, 0xFF, v) for i, v in enumerate([0x22, 0xA0, 0x93, 0x81, 0x22, 0x0B, 0x98, 0x81, 0x6B])]
                   + [(0x8193A1, 0xA4, 0xA5), (0x818A60, 0x0B, 0x50), (0x818A61, 0x98, 0xF9), (0x818A62, 0x81, 0x80)], US),
}

os.makedirs(os.path.join(ROOT, "patches"), exist_ok=True)
for name, (edits, roms) in PATCHES.items():
    p = ips([(off(a), bytes([new])) for a, old, new in edits])
    for r in roms:
        path = os.path.join(ROOT, "roms", r)
        if not os.path.exists(path):
            print("  skipped check, no", r)
            continue
        rom = open(path, "rb").read()
        assert all(rom[off(a)] == old for a, old, new in edits), r
        out = apply(rom, p)
        assert sum(a != b for a, b in zip(rom, out)) == len(edits), r
    open(os.path.join(ROOT, "patches", name + ".ips"), "wb").write(p)
    print("patches/%s.ips, %d bytes, checked on %d ROMs" % (name, len(p), len(roms)))

# the US and European ports of the Japanese map select: every run of changed bytes, the new 1 MB included
for us_name, eu, name in ((US[0], False, "kdc_debug_mapselect"), (US[1], True, "kdc_debug_mapselect_eu")):
    us_path, jp_path = (os.path.join(ROOT, "roms", r) for r in (us_name, JP[0]))
    if not (os.path.exists(us_path) and os.path.exists(jp_path)): continue
    from port_mapsel import build
    us = open(us_path, "rb").read()
    new = build(us, open(jp_path, "rb").read(), eu)[0]
    old = us + bytes(len(new) - len(us))
    runs, i = [], 0
    while i < len(new):
        if new[i] != old[i] or i >= len(us):
            j = i
            while j < len(new) and (new[j] != old[j] or j >= len(us)) and j - i < 0xFFFF: j += 1
            runs.append((i, bytes(new[i:j]))); i = j
        else: i += 1
    split = []  # cut long runs of one byte (the padding) out so they go as RLE records
    for o, data in runs:
        k = 0
        while k < len(data):
            e = k
            while e < len(data) and data[e] == data[k]: e += 1
            if e - k > 8: split.append((o + k, data[k:e])); k = e
            else:
                e = k
                while e < len(data) and not (data[e:e + 9] == data[e:e + 1] * 9 and e + 9 <= len(data)): e += 1
                split.append((o + k, data[k:e])); k = e
    p = ips(split)
    assert apply(us, p) == bytes(new)
    open(os.path.join(ROOT, "patches", name + ".ips"), "wb").write(p)
    print("patches/%s.ips, %d bytes, checked on 1 ROM" % (name, len(p)))
