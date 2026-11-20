"""Write docs/kdc_codes.json (the code list of docs/kdc.md as data).  python tools/build_codes.py"""
import json, os
from gg import encode

C = []


def add(code, effect, versions, status, verified, note, section, img=None, patch=None):
    C.append(dict(code=code, effect=effect, versions=versions, status=status, verified=verified, note=note, section=section,
                  **({"img": img} if img else {}), **({"patch": patch} if patch else {})))


ALL = ["US", "EU", "JP"]
add("Hold L + R + Select + Start", "Soft reset to the title, during play", ALL, "new", "mesen",
    "Pad of the player whose turn it is. tools/tests/reset.lua", "Button codes")
add("Pad 1: X, X. Pad 2: R, A, Y (members list, cursor on file 5)", "Medal editor", ALL, "known", "code", "GameFAQs", "Button codes")
add("Hold Y, press B (name entry, pencil on OK)", "A new member is saved and the game returns to the members list instead of the course map",
    ALL, "new", "mesen", "Run on the US cart; the same code is in the European and Japanese carts", "Button codes")
U = "Unlocks"
add("6DAD-4761 + 6DA7-4FA1", "Everything a full set of medals opens: map select, sound room, dance select, extra courses", ["US", "EU"], "new", "mesen",
    "81C80E:80 81C837:80. The save is not changed. Title MAP SELECT then picks any course and hole. The patch also opens every course", U, "unlock_title.png", "kdc_unlock_all.ips")
add("6DCA-3FC4 + 6DC3-3734", "Everything a full set of medals opens: map select, sound room, dance select, extra courses", ["JP"], "new", "mesen",
    "88ABC6:80 88ABEF:80. The save is not changed. The patch also opens every course", U, "jp_unlock_title.png", "kirbybowl_unlock_all.ips")
add("6DEC-3DA1", "Every course open on the course map, King Dedede included", ["US", "EU"], "new", "mesen", "81FBA3:80", U, "unlock_map.png",
    "kdc_unlock_all.ips")
add("6D29-3437", "Every course open on the course map, King Dedede included", ["JP"], "new", "mesen", "88DF5B:80", U, "jp_unlock_map.png",
    "kirbybowl_unlock_all.ips")
add("A487-44D0 + E787-4400 + 6687-4460", "Start during play opens the debug menu instead of pausing", ["JP"], "new", "mesen",
    "81B038:C2 81B039:F3 81B03A:88. Add Action Replay 7EED3D17 before opening page 3. Start closes it. The patch also has the map select", "Debug", "jp_debug1.png", "kirbybowl_debug.ips")
add("4687-44D0 + CC87-4400 + 6D87-4460", "Start during play opens a leftover viewer of the graphics in video RAM", ["JP"], "new", "mesen",
    "81B038:28 81B039:AA 81B03A:80 (JSL $80AA28). A/B page, R/X and L/Y recolour, Up/Down scroll; L + R + Select + Start leaves it for the title. tools/tests/jp_viewer.lua",
    "Debug", "jp_viewer.png")
add("0F3E-1F67 + 3F3E-1FA7", "The course select becomes the map select and sound test", ["JP"], "new", "mesen", "80EDF6:41 80EDF7:E1", "Debug", "jp_mapselect.png",
    "kirbybowl_debug.ips")
G = "Game Genie"
add("C2E5-4F64", "No life lost when the tomatoes run out", ["US", "EU"], "new", "mesen", "80F876:AD", G)
add("C264-4D01", "No life lost when the tomatoes run out", ["JP"], "new", "mesen", "818821:AD", G)
add("82AD-14AF", "The shot counter never goes up", ["US", "EU"], "new", "mesen", "80C50B:BD. Two shots run; a finished hole was not played", G)
add("82AC-4D0D", "The shot counter never goes up", ["JP"], "new", "mesen", "80C0A1:BD. Two shots run; a finished hole was not played", G)
for c, n, v in [("D083-37D4", 5, "code"), ("D183-37D4", 7, "code"), ("D683-37D4", 9, "mesen")]:
    add(c, f"Start with {n} lives", ["JP"], "new", "mesen", "80BBEC; port of the official US code", G)
add("82CB-CD63", "Infinite tomatoes", ["JP"], "new", "mesen", "83AA92:BD; port of the official US code", G)
add("82C6-CD03", "Never gain tomatoes (not even the refill after a lost life)", ["JP"], "new", "mesen", "83AA81:BD; port of the official US code", G)
add("C265-44A1", "No life lost out of bounds", ["JP"], "new", "mesen", "81887B:AD; port of the official US code. tools/tests/oob.lua", G, "jp_oob.png")
for c, n in [("DF8B-44A7", 1), ("D48B-44A7", 2), ("D78B-44A7", 3)]:
    add(c, f"Start with {n} tomato{'es' if n > 1 else ''}", ["JP"], "new", "mesen", "80BC9B; port of the official US code", G)
for c, e in [("D0A9-4F6D", "Start with 5 lives"), ("D1A9-4F6D", "Start with 7 lives"), ("D6A9-4F6D", "Start with 9 lives"),
             ("DFAD-1F0D", "Start with 1 strawberry"), ("D4AD-1F0D", "Start with 2 strawberries"), ("D7AD-1F0D", "Start with 3 strawberries"),
             ("82CF-4D6E", "Infinite strawberries"), ("82CD-4D0E", "Don't ever gain any strawberries"),
             ("82E2-4DD4", "Don't lose a life from falling out of bounds")]:
    add(c, e, ["US", "EU"], "known", "mesen" if c in ("D6A9-4F6D", "DFAD-1F0D", "82CD-4D0E") else "code", "Official Game Genie code; the European cart has the same bytes", G)

add("Hold L + R + Select + Start", "Soft reset to SELECT CLASS, during play", ["TEE"], "new", "mesen", "tools/tests/tee_reset.lua", "Button codes", "tee_reset.png")

NAMES = ["Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Freeze", "Hi-Jump", "Spark", "UFO"]
for n, name in enumerate(NAMES, 1):
    gg = " + ".join(encode(a, v) for a, v in [(0x828A4F, 0xA9), (0x828A50, n), (0x828A51, 0x00)])
    add(gg, f"Every enemy gives {name}", ALL, "new", "mesen",
        f"828A4F:A9 828A50:{n:02X} 828A51:00, the same in all three carts. From the code, enemies that normally give nothing give {name} too", "Abilities",
        "ability_%s.png" % name.lower().replace("-", ""))
add(" + ".join(encode(a, v) for a, v in [(0x828A4F, 0xA9), (0x828A50, 0x0B), (0x828A51, 0x00)]), "Every enemy starts the ability roulette",
    ALL, "new", "mesen", "828A50:0B. Press A to stop it on the ability showing; left alone it stops after 5 seconds. tools/tests/roulette.lua", "Abilities", "roulette.png")
add("Action Replay 7EEDEF01", "The demos in DEMO PLAY run without the controller picture", ["US", "EU"], "new", "mesen",
    "A debug flag left from the Japanese cart (ANG-DIR). tools/tests/angdir.lua", "Debug", "angdir.png")
add(" + ".join(encode(a, v) for a, v in [(0x80F1E4, 0x26), (0x80F1E5, 0xFB), (0x80F1E6, 0x84)]),
    "The course select plays the ending instead", ["US", "EU"], "new", "mesen",
    "80F1E4:26 80F1E5:FB 80F1E6:84 (JSL $84FB26). Start a two-player game; run on the US cart", "Debug", "ending.png")
add("IPS patch", "The Japanese debug map select and sound test, ported; the course select opens it", ["US"], "new", "mesen",
    "The ROM grows to 2 MB. tools/port_mapsel.py, tools/tests/us_mapsel_port.lua", "Debug", "us_mapsel_port.png",
    "kdc_debug_mapselect.ips")
add("IPS patch", "The Japanese debug map select and sound test, ported; the course select opens it", ["EU"], "new", "mesen",
    "The ROM grows to 2 MB. tools/port_mapsel.py --eu, tools/tests/us_mapsel_port.lua", "Debug", "eu_mapsel_port.png",
    "kdc_debug_mapselect_eu.ips")
add("IPS patch", "The uncalled ball wobble wired back in: Kirby drifts at random and the shot never ends", ["US", "EU"], "new", "mesen",
    "Needs a stub in free ROM, so no Game Genie code. tools/tests/wobble.lua", "Debug", patch="kdc_wobble.ips")

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "kdc_codes.json")
json.dump(C, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(len(C), "codes")
