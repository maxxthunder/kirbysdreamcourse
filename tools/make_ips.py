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
  kirbybowl_old2p.ips       Kirby Bowl (Japan) and its Switch Online dump: the five older 2P enemy layouts in place of
                            the real ones (object-layer pointers of indexes 131, 146, 150, 153, 155; the 2P extras keep
                            theirs). 10 bytes.
  kirbybowl_flightrec.ips   Kirby Bowl (Japan) and its Switch Online dump: FLIGHT REC. records each hole into work RAM
                            $7F:E000 and USER DEMO plays it as the title demo. Needs kirbybowl_debug.ips for the menu
                            (no shared bytes). Stubs at free $89E000.
  kdc_practice.ips          US, Europe, Switch Online: no life is ever lost, and the 1P pause menu's COURSE SELECT SCREEN
                            restarts the hole (C2E5-4F64 82E2-4DD4 3C3A-4F23 and the four retry codes).
  kirbybowl_practice.ips    The same for Kirby Bowl (C264-4D01 C265-44A1 3CA3-4441 and the four retry codes).
  kirbybowl_draft_medal.ips Kirby Bowl: the long draft medal message ($84F3A7) shown for gold on every course.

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
# practice: no life ever lost (tomatoes run out, out of bounds, the Dedede fight) and the 1P pause menu's course-select
# option restarts the hole; the Game Genie codes C2E5-4F64 82E2-4DD4 3C3A-4F23 and the four retry codes
RETRY_US = [(0x80F1F1, 0xA1, 0xBA), (0x80F1F2, 0xC0, 0x84), (0x80F1F4, 0x22, 0x80), (0x80F1F5, 0x2C, 0x49)]
RETRY_JP = [(0x80EE03, 0x37, 0xBC), (0x80EE04, 0xBC, 0x84), (0x80EE06, 0x22, 0x80), (0x80EE07, 0x2E, 0x45)]
PATCHES["kdc_practice"] = ([(0x80F876, 0xCE, 0xAD), (0x80F8D0, 0xCE, 0xBD), (0x87E8C7, 0x3A, 0xEA)] + RETRY_US, US)
PATCHES["kirbybowl_practice"] = ([(0x818821, 0xCE, 0xAD), (0x81887B, 0xCE, 0xAD), (0x89C8E8, 0x3A, 0xEA)] + RETRY_JP, JP)
# the long draft medal message ($84F3A7) in place of "gold on every course" (table $84F05E entry 2)
PATCHES["kirbybowl_draft_medal"] = ([(0x84F062, 0x83, 0xA7), (0x84F063, 0xF1, 0xF3)], JP)

def seq(a, old, new):
    """(addr, old, new) per byte for hex strings old/new; bytes that stay the same are left out"""
    return [(a + i, o, n) for i, (o, n) in enumerate(zip(bytes.fromhex(old), bytes.fromhex(new))) if o != n]

# the five older 2P enemy layouts (object-layer pointers, table 2 at $8AAC70, index 128 + course*8 + hole)
PATCHES["kirbybowl_old2p"] = (sum((seq(0x8AAC70 + i * 3, old, new) for i, old, new in [
    (146, "E2FAA3", "63F4A3"), (150, "9C80A4", "518AA4"), (153, "CAA0A4", "DAA6A4"),
    (155, "A081A4", "40FAA3"), (131, "FAA2A4", "FAA6A4")]), []), JP)

# FLIGHT REC.: the uncalled recorder wired in (as tools/tests/sv_flightrec.lua FIX=1) and its buffer moved from battery
# $70:2000 (a mirror of the member files on this 8 KB cart) to work RAM $7F:E000-$7F:F7FF, which the boot does not clear
BUF = "00E0", "7F"
FR = [
    # per-frame hook in the frame wait: LDA $00C2 / BEQ / JSL $81D4AC -> JSL $89E000
    (0x80848E, "ADC200F01D22ACD481", "2200E089EAEAEAEAEA"),
    # $89E000: demo playing -> live player $81D4AC; else recorder $81D724, then a 0 word at the write position (end mark)
    (0x89E000, "FF" * 37, "ADC200D01BDA5A2224D7810BF400002BA5BEF007A4C8A9000097CE2B7AFA186B22ACD4816B"),
    # hole ready: LDA $00C2 / BEQ -> JML $89E030
    (0x81CF06, "ADC200F009", "5C30E089EA"),
    # $89E030: demo -> the live lines (STZ $67/$6B, INC $C0) and disarm ($BE = 0). Else, unless already recording this
    # hole (hole ready comes again on every turn change; the hole index $ABB4 is kept at $7F:F802): snapshot $81D65C
    # and, if FLIGHT REC. is on, arm ($BE = 1) and set the mark word $4652 at $7F:F800 that USER DEMO checks
    (0x89E030, "FF" * 65, "ADC200F00D9C67009C6B00EEC0009CBE006B" "ADBE00F00AAFB4AB7ECF02F87FF01F"
     "225CD681AF481B70F015A901008DBE00A952468F00F87FAFB4AB7E8F02F87F6B"),
    # the attract demo starts at $81D7C9 (USER DEMO test) instead of $81D512
    (0x80EDA9, "12D5", "C9D7"),
    # $81D7C9: USER DEMO read from its battery copy $701B3C (like FLIGHT REC., so it outlasts a reset) and the mark checked; the user demo
    # played from the buffer through the live loader $81D443; USER DEMO off -> JML $81D512, the attract demo as before
    (0x81D7C9, "AD47EDF00AA20020A070005CBBD681AD45EDAA1A2903008D45ED8A0A0A",
     "AF3C1B70F013AF00F87FC95246D00AA2" + BUF[0] + "A0" + BUF[1] + "005C43D4815C12D581"),
    # the snapshot $81D65C writes to the buffer
    (0x81D663, "0020A07000", BUF[0] + "A0" + BUF[1] + "00"),
    # the snapshot list's stale words $6A5A/$6A5E/$6A58 -> $6A5C/$6A60/$6A5A
    (0x81D6F8, "5A6A5E6A79007B00586A", "5C6A606A79007B005A6A"),
]
PATCHES["kirbybowl_flightrec"] = (sum((seq(a, o, n) for a, o, n in FR), []), JP)

os.makedirs(os.path.join(ROOT, "patches"), exist_ok=True)
for name, (edits, roms) in PATCHES.items():
    runs = []                                  # neighbouring bytes go in one record
    for a, old, new in sorted(edits):
        if runs and runs[-1][0] + len(runs[-1][1]) == off(a): runs[-1][1].append(new)
        else: runs.append((off(a), bytearray([new])))
    p = ips([(o, bytes(d)) for o, d in runs])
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
