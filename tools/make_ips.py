"""Write the IPS patches in patches/ and check each against its ROMs. Each makes the same byte changes as the Game
Genie codes in docs/kdc.md, which were run in Mesen; the game's own checksum ($808117-$80814A) is not touched.

  kdc_unlock_all.ips        Kirby's Dream Course (USA), (Europe) and the Switch Online dump: $81C80E and $81C837
                            B0->80 (every medal unlock on: map select, sound room, dance select, extra courses) and
                            $81FBA3 D0->80 (every course open on the course map). Game Genie 6DAD-4761 6DA7-4FA1 6DEC-3DA1.
  kirbybowl_unlock_all.ips  Kirby Bowl (Japan) and its Switch Online dump: the same at $88ABC6, $88ABEF, $88DF5B
                            (6DCA-3FC4 6DC3-3734 6D29-3437).
  kirbybowl_debug.ips       Kirby Bowl (Japan) and its Switch Online dump: Start during play opens the debug menu
                            ($81B038-$81B03A 27 AE 83 -> C2 F3 88) and the course select is the map select and sound
                            test ($80EDF6-$80EDF7 AD DF -> 41 E1). Page 3 of the menu shows a blank screen until its
                            TM SELECT value is set (Action Replay 7EED3D17).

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
