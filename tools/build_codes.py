"""Write docs/kdc_codes.json (the code list of the notes, docs/kdc*.md, as data).  python tools/build_codes.py"""
import json, os, re
from PIL import Image
from gg import decode, encode
from thumbs import IMG, PAIRS

C = []


def add(code, effect, versions, status, verified, note, section, img=None, patch=None, audio=None, gif=None, alt=None, more=None, find=None):
    """audio: clip paths relative to docs/audio, e.g. ["kdc/byoon.mp3"]; gif: a film in docs/img/gif, shown before img;
    alt: what the picture shows; more: further pictures as (file in docs/img, caption, alt), folded away on the card;
    find: more words the page's search finds it by"""
    C.append(dict(code=code, effect=effect, versions=versions, status=status, verified=verified, note=note, section=section,
                  **({"img": img} if img else {}),
                  **({"cmp": ["cmp/%s_a.png" % img[:-4], "cmp/%s_b.png" % img[:-4], *PAIRS[img][:2]]} if img in PAIRS else {}),
                  **({"thumb": "thumbs/" + img} if img and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "img", "thumbs", img)) else {}), **({"patch": patch} if patch else {}), **({"audio": audio} if audio else {})))
    if gif: C[-1]["gif"] = "gif/" + gif
    if alt: C[-1]["alt"] = alt
    if find: C[-1]["find"] = find
    if more: C[-1]["more"] = [dict(img=f, effect=cap, alt=a, wh=Image.open(os.path.join(IMG, f)).size) for f, cap, a in more]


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
    "81B038:C2 81B039:F3 81B03A:88. Add Action Replay 7EED3D17 before opening page 3. Start closes it. The patch also has the map select", "Debug features", "jp_debug1.png", "kirbybowl_debug.ips")
add("4687-44D0 + CC87-4400 + 6D87-4460", "Start during play opens a leftover viewer of the graphics in video RAM", ["JP"], "new", "mesen",
    "81B038:28 81B039:AA 81B03A:80 (JSL $80AA28). A/B page, R/X and L/Y recolour, Up/Down scroll; L + R + Select + Start leaves it for the title. tools/tests/jp_viewer.lua",
    "Debug features", "jp_viewer.png")
add("0F3E-1F67 + 3F3E-1FA7", "The course select becomes the map select and sound test", ["JP"], "new", "mesen", "80EDF6:41 80EDF7:E1", "Debug features", "jp_mapselect.png",
    "kirbybowl_debug.ips")
G = "Game Genie"
add("C2E5-4F64", "No life lost when the tomatoes run out", ["US", "EU"], "new", "mesen", "80F876:AD", G, find="infinite lives")
add("C264-4D01", "No life lost when the tomatoes run out", ["JP"], "new", "mesen", "818821:AD", G, find="infinite lives")
add("C26D-4764 + 586D-47A4 + DD6F-4DD4 + 6D6F-4D04", "Counter random: the random numbers become a plain repeating sequence, and nothing hangs", ["US", "EU"], "new", "mesen",
    "80880E:AD 80880F:7B 808810:00 808811:80: the routine returns its step byte $7B. A constant hangs the 2P ORDER screen ($83DBD1 draws forever for a free slot); this one passes every retry loop. Run on the title, 1P, the Dedede fight and 2P. Dice stopped on the same frame always tie. tools/tests/rn_sites.lua, rn_dice.lua", G)
add("C26F-4DD4 + 586F-4D04 + DD6F-4D64 + 6D6F-4DA4", "Counter random: the random numbers become a plain repeating sequence, and nothing hangs", ["JP"], "new", "mesen",
    "808810:AD 808811:7B 808812:00 808813:80. Run in a 1P game and a 2P game up to ORDER", G)
add("CB61-C4B3", "King Dedede's right-hand minion always comes out first", ["US", "EU"], "new", "mesen",
    "878A6A:A9: when both minion slots are empty the pick is no longer random. Dedede himself uses no random numbers: his path is the same whatever the state. tools/tests/rn_dd.lua", G, "rng_dedede.png")
add("CBB8-CDC5", "King Dedede's right-hand minion always comes out first", ["JP"], "new", "code", "899EB2:A9, the same byte as the US code; not run", G)
add("3C3A-4F23", "No life lost in the King Dedede fight", ["US", "EU"], "new", "mesen", "87E8C7:EA, the fight's own life loss. With C2E5-4F64 and the official 82E2-4DD4, no life is ever lost. His arrival at the tee ($8788C5) still empties the lives. tools/tests/pr2_lives.lua", G)
add("3CA3-4441", "No life lost in the King Dedede fight", ["JP"], "new", "mesen", "89C8E8:EA. With C264-4D01 and C265-44A1, no life is ever lost. tools/tests/pr2_lives.lua", G)
add("8CEE-1D0D + 60EE-1D6D + 6DEE-1FDD + 0BEE-1F0D", "Retry the hole: the one-player pause menu's COURSE SELECT SCREEN restarts the hole", ["US", "EU"], "new", "mesen", "80F1F1:BA 80F1F2:84 80F1F4:80 80F1F5:49: the option's return skips the lives reset and the course map. Shot 1 again, enemies reset, lives and tomatoes kept, earlier holes keep their scores; the course's play count goes up. tools/tests/pr2_retry.lua", G, "retry_hole.png")
add("8A3D-CDA7 + 603D-CFD7 + 6D3D-CF67 + 093D-CFA7", "Retry the hole: the one-player pause menu's \"back to course select\" restarts the hole", ["JP"], "new", "mesen", "80EE03:BC 80EE04:84 80EE06:80 80EE07:45. tools/tests/pr2_retry.lua", G)
add("82AD-14AF", "The shot counter never goes up", ["US", "EU"], "new", "mesen", "80C50B:BD. Two shots run; a finished hole was not played", G)
add("82AC-4D0D", "The shot counter never goes up", ["JP"], "new", "mesen", "80C0A1:BD. Two shots run; a finished hole was not played", G)
for c, n, v in [("D083-37D4", 5, "code"), ("D183-37D4", 7, "code"), ("D683-37D4", 9, "mesen")]:
    add(c, f"Start with {n} lives", ["JP"], "new", "mesen", f"80BBEC:{n - 1:02X}; port of the official US code", G)
add("82CB-CD63", "Infinite tomatoes", ["JP"], "new", "mesen", "83AA92:BD; port of the official US code", G, find="invincible infinite health")
add("82C6-CD03", "Never gain tomatoes (not even the refill after a lost life)", ["JP"], "new", "mesen", "83AA81:BD; port of the official US code", G)
add("C265-44A1", "No life lost out of bounds", ["JP"], "new", "mesen", "81887B:AD; port of the official US code. tools/tests/oob.lua", G, "jp_oob.png")
for c, n in [("DF8B-44A7", 1), ("D48B-44A7", 2), ("D78B-44A7", 3)]:
    add(c, f"Start with {n} tomato{'es' if n > 1 else ''}", ["JP"], "new", "mesen", f"80BC9B:{n:02X}; port of the official US code", G)
for c, e in [("D0A9-4F6D", "Start with 5 lives"), ("D1A9-4F6D", "Start with 7 lives"), ("D6A9-4F6D", "Start with 9 lives"),
             ("DFAD-1F0D", "Start with 1 strawberry"), ("D4AD-1F0D", "Start with 2 strawberries"), ("D7AD-1F0D", "Start with 3 strawberries"),
             ("82CF-4D6E", "Infinite strawberries"), ("82CD-4D0E", "Don't ever gain any strawberries"),
             ("82E2-4DD4", "Don't lose a life from falling out of bounds")]:
    add(c, e, ["US", "EU"], "known", "mesen" if c in ("D6A9-4F6D", "DFAD-1F0D", "82CD-4D0E") else "code", "Official Game Genie code; the European cart has the same bytes", G, **({"find": "invincible infinite health"} if c == "82CF-4D6E" else {}))

add("Hold L + R + Select + Start", "Soft reset to SELECT CLASS, during play", ["TEE"], "new", "mesen", "tools/tests/tee_reset.lua", "Button codes", "tee_reset.png")

NAMES = ["Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Spark", "Hi-Jump", "Freeze", "UFO"]
for n, name in enumerate(NAMES, 1):
    gg = " + ".join(encode(a, v) for a, v in [(0x828A4F, 0xA9), (0x828A50, n), (0x828A51, 0x00)])
    add(gg, f"Every enemy gives {name}", ALL, "new", "mesen",
        f"828A4F:A9 828A50:{n:02X} 828A51:00, the same in all three carts. From the code, enemies that normally give nothing give {name} too", "Abilities",
        "ability_%s.png" % name.lower().replace("-", ""))
add(" + ".join(encode(a, v) for a, v in [(0x828A4F, 0xA9), (0x828A50, 0x0B), (0x828A51, 0x00)]), "Every enemy starts the ability roulette",
    ALL, "new", "mesen", "828A4F:A9 828A50:0B 828A51:00. Press A to stop it on the ability showing; left alone it stops after 5 seconds. tools/tests/roulette.lua", "Abilities", "roulette.png")
add("Action Replay 7EEDEF01", "The demos in DEMO PLAY run without the controller picture", ["US", "EU"], "new", "mesen",
    "A debug flag left from the Japanese cart (ANG-DIR). tools/tests/angdir.lua", "Debug features", "angdir.png")
add(" + ".join(encode(a, v) for a, v in [(0x80F1E4, 0x26), (0x80F1E6, 0x84)]),
    "The course select plays the ending instead", ["US", "EU"], "new", "mesen",
    "80F1E4:26 80F1E6:84 (JSL $81FBF5 becomes JSL $84FB26). Start a two-player game; run on the US cart", "Debug features", "ending.png")
add("IPS patch", "The Japanese debug map select and sound test, ported; the course select opens it", ["US"], "new", "mesen",
    "The ROM grows to 2 MB. Does not mix with a patch of new holes (a shuffle, your own, or the 64 new ones). tools/port_mapsel.py, tools/tests/us_mapsel_port.lua", "Patches", "us_mapsel_port.png",
    "kdc_debug_mapselect.ips")
add("IPS patch", "The Japanese debug map select and sound test, ported; the course select opens it", ["EU"], "new", "mesen",
    "The ROM grows to 2 MB. Does not mix with a patch of new holes. tools/port_mapsel.py --eu, tools/tests/us_mapsel_port.lua", "Patches", "eu_mapsel_port.png",
    "kdc_debug_mapselect_eu.ips")
add("IPS patch", "The uncalled ball wobble wired back in: Kirby drifts at random and the shot never ends", ["US", "EU"], "new", "mesen",
    "Needs a stub in free ROM, so no Game Genie code. tools/tests/wobble.lua", "Patches", patch="kdc_wobble.ips")
P = "Patches"
add("IPS patch", "Practice: no life is ever lost, and the pause menu's COURSE SELECT SCREEN restarts the hole", ["US", "EU"], "new", "mesen",
    "The no-life codes C2E5-4F64, 82E2-4DD4 and 3C3A-4F23 and the four retry codes in one patch; also for the Switch Online dump. Run together in Mesen (tools/tests/pr2_retry.lua)", P,
    "retry_hole.png", "kdc_practice.ips")
add("IPS patch", "Practice: no life is ever lost, and the pause menu's \"back to course select\" restarts the hole", ["JP"], "new", "mesen",
    "C264-4D01, C265-44A1, 3CA3-4441 and the four retry codes; also for the Switch Online dump. Run together in Mesen (tools/tests/pr2_retry.lua)", P,
    None, "kirbybowl_practice.ips")
add("IPS patch", "The long draft medal message back in: it shows for gold on every course", ["JP"], "new", "mesen",
    "Two bytes: table entry $84F062 points at the draft $84F3A7 (\"...EXTRA can now be played in MAP SELECT too\"). Also for the Switch Online dump. tools/tests/md_medal.lua with the patch bytes", P,
    "medal_msgs_jp.png", "kirbybowl_draft_medal.ips")
add("IPS patch", "Every medal unlock and every course open", ["US", "EU"], "new", "mesen",
    "Same bytes as the unlock codes; the protection checksum is left alone. Made and checked by tools/make_ips.py; works on the US, European and Switch Online dumps. Booted in Mesen", P,
    "unlock_map.png", "kdc_unlock_all.ips")
add("IPS patch", "Every medal unlock and every course open", ["JP"], "new", "mesen",
    "Same bytes as the unlock codes; also for the Switch Online dump. Made and checked by tools/make_ips.py. Booted in Mesen", P,
    "jp_unlock_map.png", "kirbybowl_unlock_all.ips")
add("IPS patch", "Start opens the debug menu; the course select is the map select and sound test", ["JP"], "new", "mesen",
    "Same bytes as the Game Genie codes for the menu and the map select; also for the Switch Online dump. Made and checked by tools/make_ips.py", P,
    "jp_debug2.png", "kirbybowl_debug.ips")
add("IPS patch", "Five 2P holes get the older enemy layouts left in the cart (2P course 1 hole 4, course 3 holes 3 and 7, course 4 holes 2 and 4)", ["JP"], "new", "mesen",
    "Repoints five object-layer pointers (10 bytes); the 2P extra game keeps its own layouts. Also for the Switch Online dump; the protection checksums are not touched. Made and checked by tools/make_ips.py, played in Mesen: tools/tests/kp_old2p.lua", P,
    "jp_old2p_patch.png", "kirbybowl_old2p.ips")
add("IPS patch", "FLIGHT REC. works: each hole is recorded and USER DEMO plays it back as the title demo", ["JP"], "new", "mesen",
    "Apply with kirbybowl_debug.ips (no shared bytes) and set USER DEMO and FLIGHT REC. on page 2 of the menu. The recording goes to work RAM $7F:E000, never the save, and lasts until power-off: a soft reset keeps it. Also for the Switch Online dump. tools/tests/kp_flightrec.lua", P,
    "jp_flightrec_patch.png", "kirbybowl_flightrec.ips")

# --- Button codes
B = "Button codes"
add("Hold L or R, press A on a file (members list)", "Rename a member", ALL, "known", "code",
    "$81F2FB tests $0030, so only L or R is needed; L + R + A is the version usually given. Not re-tested", B)
add("Hold Select + X (Japanese debug settings loader)", "Resets the debug settings kept in the save file", ["JP"], "new", "code",
    "$88F218, which nothing calls, loads the settings; Select + X held, or any value out of range, resets them all: JOY2 USE on, the rest off, FULLSHOTLEVEL $3F, TM SELECT $17 (that one has no range test)", B)
add("Hold L + R + Select + Start on controller 1 (title, sign-in, in a game)", "A full restart to the Nintendo logo", ["TEE"], "new", "mesen",
    "A second check that jumps to $808004 whenever $0000 is not 0. Run on the title and during sign-in; it does nothing on SELECT CLASS, where $0000 is 0. In a one-player game the soft reset wins; on player 2's turn of a two-player game it should be this one (from the code)",
    B, "tee_title.png")

# --- Secrets
S = "Secrets"
add("Start on any hole", "MAP SELECT on the title menu picks the course (normal or extra), course number and hole", ALL, "known", "mesen",
    "No code is needed beyond the unlock codes, which add MAP SELECT to the title menu. Checked in Mesen on the US cart", S, find="level select stage select")
add("Reach the King Dedede fight from the course map", "Kirby flies to DEDEDE and the fight starts", ALL, "new", "mesen",
    "Write 8 to $D7BC and $D7BE and 16 to $D7C0 (Japan two higher) on the course map of a member loaded from the save. On a new member the same writes, or the every-course-open code, only fly Kirby toward DEDEDE. tools/emu/cov.lua with MODE=\"dedede\"",
    S, "dedede.png")
add("Extra tomatoes past four", "A tomato count set above four (debug menu or RAM) counts in play, though the HUD shows at most four", ALL, "new", "mesen",
    "On the US cart with the count $D7F2 set to 9 (tools/tests/tomato.lua), each shot took one, the ninth emptied them and cost a life, and the count went back to 4", S)
add("RAM for Action Replay", "Lives, tomatoes, shot counter and course picked on the map", ALL, "new", "mesen",
    "Japan is two higher: lives $7ED7F4, tomatoes $7ED7F0, shot counter $7ED82A (starts at 1), course picked $7ED7BE (0-based; 8 is the Dedede fight), highest course $7ED7BC. From code only: course and hole being played $7E6A5A and $7E6A5E", S)

# --- How it plays
H, BUG = "How it plays", "Bugs"
add("Medals won under the unlock codes", "A course finished saves its medal, but the member's progress only moves on for the next course in order", ALL, "new", "code",
    "The medal is saved at $81C6A5 if better than the one kept; progress $700010,X moves on at $81C6BC only when the course is the next one. So a member can win medals ahead of its progress without opening those courses. Not played", H)
add("The ability roulette", "An enemy of type $57 starts a roulette; A stops it on the ability showing", ALL, "new", "mesen",
    "$828DD2 steps the ability every 3 frames with sound $43 (MIX); left alone it stops after 100 steps (300 frames). Table $82B6EB gives each enemy type its ability. The roulette is in the normal game; how it works is new. tools/tests/roulette.lua",
    H, "roulette.png")
add("What each ability does", "Speeds, gravity, friction and timers of all ten, from the code, traced in Mesen", ALL, "new", "mesen",
    "Fireball dashes at 8000 for 20 frames; Wheel holds 6000 with no friction; UFO holds 1800 on 615 frames of fuel; Hi-Jump relaunches at power 11A9; Stone and Needle stop the ball; Tornado lifts it at 3000 with gravity -32; Freeze lowers friction by a sixth; Spark leaves the physics alone. Tables $80DB6D (slope), $80DC1D (gravity), $80DC49 (friction), $80DD8B-$80DED1 (terrain ignored). Two slips: Needle in the air $82CACF writes the height to the wrong word; the UFO height test $82D257 reads $DA06 for $DA08, which made no difference on the one ledge tried. tools/tests/ab_phys.lua", H)
add("Random numbers", "One routine with a fixed seed; it steps only when called, and the roulette does not use it", ALL, "new", "mesen",
    "$8087DD (Japan $8087DF), seeded $79=$0701 $7B=$0001 at boot and reset, first values 00 70 44 F0. Most game frames make no call (tools/tests/rn_calls.lua); star bursts, the map, the 2P ORDER dice and which of Dedede's minions comes out use it, Dedede himself does not. Demos carry their own state. The roulette is a counter: the frame A is pressed decides it", H)
add("Ability values $0C-$15", "Not abilities: Kirby stays plain and the HUD shows a Kirby face instead of an icon", ALL, "new", "mesen",
    "$80C840 treats $0E and $10 as special states and ignores the rest; the table at $849E07 uses $0C-$17 for faces. $16 and up hang the game on purpose ($80C843). Run through the Stone demo with each value (tools/tests/ability.lua); $12 shows the same face as $0C",
    H, "hud_faces.png")
add("Copy protection, first check", "A checksum of the boot's region and battery RAM tests; anything but 0 in $3798 switches on the crippling effects", ALL, "known", "code",
    "Sums $808117-$80814B (Japan $808119-$80814D) against the word at $81801A; redone at $81BED1 and $83B5D4 (Japan $81C78F, $83B48F). No code or patch here touches those bytes, and $3798 read 0 in every run", H)
add("Copy protection, second check", "When Kirby rises onto the dance screen, a failed check clears all 8 KB of battery RAM and hangs", ALL, "new", "mesen",
    "$878000 in all carts, called from $85BCDF (Japan $85C776). Fails if $3798 is not 0 or $818000-$81801A do not sum to the word at $878039. Tripped with 878039:65 and a dance from DANCE SELECT: 6,092 non-zero save bytes went to none and the game hung (tools/tests/chk2.lua)",
    H, "chk2.png")
add("Winning the King Dedede fight", "Dedede has 24 health; at 0 the next shot wins and the ending plays", ALL, "new", "mesen",
    "Health $ED2D set to 24 at $87E6B4; a hit takes $ED49 off ($878783); after each shot $87E7ED goes to the win $87E86D at 0 and $87E8B7 starts the ending. Health set to 0 in Mesen: the next shot won and the ending played to END (tools/tests/dedede.lua)",
    H, "dedede_win.png")
add("The shot that never ends", "Course 4 hole 4, aim 79, power 59, a plain ground shot: Kirby bounces off one Gordo forever and the game is stuck", ALL, "new", "mesen",
    "Still bouncing after 30,000 frames (over eight minutes) on the US cart, and after 9,000 on the European and Japanese ones; no life is lost and Start does not pause. L + R + Select + Start gets out, to the title. Found with 3.5 million random shots in the simulator (tools/odd_shots.mjs), run with tools/tests/bug_endless.lua", BUG, "endless_shot.png")
add("A gold medal round on twelve courses", "Shot by shot in the hole viewer, abilities included: extra course 6 in 13 shots, three under gold", ["US"], "new", "mesen",
    "Found by a search that runs the cart's own ability code, then each of the 16 rounds played in one go on the US cart: 12 gold, 4 silver, 242 shots. The ability in hand goes along to the next hole, which is what makes several of them possible. tools/fewest_shots.mjs, tools/gold_routes.mjs, tools/tests/route.lua", H)
add("The endless ride with Freeze", "Extra course 8 hole 8: seven shots from the tee, no code, and Kirby rolls through the same warp forever", ["US"], "new", "mesen",
    "Aim, power, side spin, top spin: 157 50 1 4 fly / 147 24 0 6 / 331 62 6 6 with B after 115 frames / 176 14 1 6 fly / 176 62 6 6 / 0 30 6 3 fly / 2 51 2 6 with B after 2. Freeze is on one of the hole's own enemies. Still going after 20,000 frames in Mesen (tools/tests/route.lua). With Parasol written into RAM, extra course 6 hole 8 has one that does not end either (20,000 frames in Mesen); no enemy there gives it. In the simulator the ride repeats exactly every 576 frames. L + R + Select + Start is the way out of the first endless shot; not tried here", BUG, "endless_freeze.png")
add("The fastest way round", "Every hole's quickest route in the hole viewer: all 16 courses in 42 minutes of rolling", ["US"], "new", "mesen",
    "Frames the ball moves plus 131 before each further stroke, the soonest the next one started with A mashed. On 13 holes a stroke more than the fewest is quicker. A search, so not proven least. tools/route_kinds.mjs", H)
add("Bumping swaps abilities", "Two players: touch the other ball with no ability in use, and the abilities in hand change places", ["US"], "new", "mesen",
    "$82C3FB. A bump takes one tomato from the player hit, most abilities two, Freeze none; a player still in Needle costs a rolling plain ball two (table $82C41E). Collisions logged in Mesen (tools/tests/bug_2p.lua)", H)
add("A1A5-34B4", "Player 2's own colours while charging a shot under water", ["US", "EU"], "new", "mesen",
    "84CB7A:C6. A ball lying in water is tinted purple for player 1 and green for player 2, but while the power gauge runs both get player 1's purple. The green set was made ($98F6C6) and nothing loads it; this points player 2 at it. Run on the US cart with the under-water state set by hand; Europe has the same bytes. tools/tests/p2_water.lua", G, "p2_water.png")
add("2CA9-3424", "Player 2's own colours while charging a shot under water", ["JP"], "new", "code", "84CB5B:DA, the same change as the US code; not run", G)
add("A freeze between two players", "Get hit by Kracko's lightning, then touch a player you flattened with Wheel in the same shot, and by the code the game stops for good", ["US"], "new", "mesen",
    "The bounce table $82C728 has no entry for your state $0F against $0E, and the endless loop at $82C600 catches it. Forced by writing the two states as the balls touched; not seen in normal play. tools/tests/bug_2p.lua", BUG)
add("The corner slip", "A ball crossing exactly over a corner of four squares can pop up to the next level and stay there", ["US", "EU"], "new", "mesen",
    "The height of the wrong square is read for one frame. Fly shots that climb this way: course 4 hole 2 (aim 28, power 53, side spin 3, top spin 2), course 6 hole 5 (225, 62, 6, 5), course 7 hole 6 (173, 63, 10, 6); all three matched the US cart from launch to rest", BUG)
add("What a damaged save does", "The game checks only a file's progress and a plain checksum, then wipes the file or takes everything else as it is", ["US", "EU"], "new", "mesen",
    "Boot check $81C310, sum $81C4B7, run on the US cart. Moving 7 from the flags to the progress keeps the sum and opened the map at course 8; medal words of FF show as gold; ranking order and members count are put right at boot; a save of all FF or 44 starts empty. tools/tests/bug_save.lua", BUG)
add("A warp on its own", "A hole built with one warp and no partner freezes the game; three and four ends work, at random", ["US", "EU"], "new", "mesen",
    "No hole has such a group. $82ABF6 draws random numbers for an exit that cannot exist. Built in RAM on the US cart with tools/tests/bug_warp.lua", BUG)
add("Beating King Dedede and losing", "If the shot that finishes him also goes out of bounds with no lives left, the fight is lost", ["US", "EU"], "new", "mesen",
    "$87E7DA looks at the ball before Dedede's health. Run on the US cart with the health and the out flag poked in: 0 lives lost, 2 lives cost one and the next shot won. A whole fight was also won with four shots from button presses alone, 6 off each, the fewest possible. tools/tests/bug_dedede_last.lua, dedede_hits.lua", BUG)
add("What hurts King Dedede", "Only the ball coming down on him from the air; damage grows with height above the floor (0, 2, 4 or 6), so four shots are the fewest that can win", ALL, "new", "mesen",
    "$87EEEE checks the ball against a box round him every frame; damage from height ($87EF36, table $87EF88), halved in the extra game's fight ($EAB9; run: 3 instead of 6). A ground shot takes no health: it pushes him back half a square and ends; all 15 fly shots tried took 6, so four good fly shots win. The table has an 8 too, but it starts just where the box round him ends. tools/tests/sd_dd.lua, sd_ddfly.lua",
    H, "dedede_hit.png")
add("Waiting in the King Dedede fight", "Nowhere is safe: leave the pad alone and a helper hits Kirby after 12 seconds, then Dedede arrives and it is game over, however many lives are left", ["US"], "new", "mesen",
    "A helper after 719 frames, Dedede 212 later: $8788C5 sets the lives to 0. The helpers only go for Kirby in the front row ($879440), but Dedede's arrival does not look at where Kirby is ($878B9B; both from the code). tools/tests/bug_wait.lua", H, "dedede_wait.png")
add("Nobody in first place", "A ranking record of all zeros survives the check at power-on: a player with no name, 0 shots, a gold medal, first", ["US"], "new", "mesen",
    "Every other damaged ranking record tried was put right at boot. tools/tests/bug_save.lua with RANK=1", BUG, "rank_zero.png")
add("A cleared course", "The course-clear dance, the medal message, BEST SCORE / YOUR SCORE, then the next course opens on the map", ["US"], "new", "mesen",
    "tools/tests/clear.lua MODE=\"clear\", US cart: the ball really dropped in ($82AE2B sets $DA4A) on hole 8 ($6A62 set). The dance ran the second protection check, which passed. Setting $D956 at the end of a shot is not enough: HOLE IN ONE shows, then the game hangs",
    H, "course_clear.png")
add("Game over", "The score card, then CONTINUE / GAME END: CONTINUE restarts the course with three lives (the counter shows 2), GAME END plays a star animation and leaves", ["US"], "new", "mesen",
    "tools/tests/clear.lua MODE=\"over\": lives 0 and one tomato. Down or Select moves the hand ($85A0A0; $6980 = 1 for GAME END), A picks", H, "game_over.png")
add("The attract demo is a recording", "The prototype's demo replays recorded pad input on the extra class 4 hole 1", ["TEE"], "new", "mesen",
    "$84B2ED starts playback ($808351) on 254 bytes at $84B39E after 600 idle title frames ($81F17C): 357 idle frames, about 25 taps of Right to DIR 91°, Y held about 260 frames, then three presses of A. tools/tests/tee_demo.lua", H)
add("Two par numbers", "The prototype's hole intro and its HUD take par from different places", ["TEE"], "new", "mesen",
    "Intro par is $85D691 by slot (5 for every extra hole, 0 for holes 9 and 10). The HUD's is an 8-byte copy at $EAAD filled by $84AECD at the start of a round, so with the class forced later it shows Beginner's pars (EX1.5 PAR4 is Beginner hole 5)", H)

# --- Bugs (docs/kdc_play.md, last chapter; the small ones are only there)
add("A Gordo you can roll through", "Course 2 hole 7: Kirby bumps into a Gordo on rails, and when they meet again he rolls along inside it, unhurt until he comes out. The code D3B4-34AC cuts the free ride short, it does not remove it", ["US", "EU"], "new", "mesen",
    "829B2B:0E. Played with the pad, only the hole was picked by hand: aim 16, power 15, straight from the tee. The word $6A22 says \"this Gordo has hit already\"; on rails a ball knocked straight off the strip never clears it, so the next touch counts as the old one ($829B2B). 156 frames inside, 20 with the code. The film is from the US cart; codes run as ROM bytes in an emulator, not typed into a Game Genie. tools/tests/show_bugs_gordo.lua", BUG,
    gif="show_bugs_gordo.gif", alt="Two pictures side by side of a checkered course with a black spiky ball on a track. On both sides it bumps the pink ball away and a tomato goes. On the left, as shipped, the pink ball then rolls along inside the spiky ball for two squares and loses nothing until it comes out, when it is hit again; on the right, with the code, it is thrown off after a moment, which costs a tomato, and rolls on into an enemy.")
add("King Dedede arrives although you hit him", "Hit him at the last moment and he takes the damage but is not pushed back. He then reaches the tee and the fight is lost, however many lives are left. With A86E-3D92 he is pushed back and you get one more shot", ["US", "EU"], "new", "mesen",
    "8787F1:CB. The push ($8787F0) goes through the routine for his arrival ($878B9B), which does not move him once he is in his last step before the tee ($878BC2). His arrival sets the lives to 0 ($8788C5). The code buys time, no more: he still comes, about 300 frames later. The fight was entered by writing to memory, the shots are played with the pad; seen on the US cart, on Europe only a fight was won with the code. The film stops before GAME OVER. Codes run as ROM bytes in an emulator. tools/tests/show_dedede_bugs.lua", BUG,
    gif="show_dedede_knock.gif", alt="Two films side by side with the same button presses. Kirby hits King Dedede's machine right in front of the green strip with the tee. Left, as sold, the machine stays put, the strip flashes and the life counter goes from 1 to 0. Right, with the code, the machine is pushed back and Kirby stands ready to aim again.")
add("Knocked away with nobody near", "In the King Dedede fight, a helper touches the spot where Kirby's ball lay after the shot was over. The game remembers it and hits him at the next aim, back at the tee. Four codes, all together, stop it: 993A-14F3 + 323A-1493 + 953A-1423 + 323A-17F3", ["US", "EU"], "new", "mesen",
    "87E9C8:55 87E9C9:ED 87E9CB:57 87E9CC:ED. The shot ends when the ball stops ($87E7D4), but the ball is only moved to the tee some 50 frames later ($87E94C), and until then $879820 takes any touch for one on a waiting Kirby. Rare. One code alone, C232-3FF2 (87E7D4:AD), does it another way: the ball knocks the helper off, but he comes back and may hit Kirby at the tee. The fight was entered by writing to memory, the shots are played with the pad; seen on the US cart, on Europe only a fight was won with the codes. Codes run as ROM bytes in an emulator. tools/tests/show_dedede_bugs.lua", BUG,
    gif="show_dedede_late.gif", alt="Two films side by side with the same button presses. A small helper in front of King Dedede goes up in smoke and Kirby comes back at the tee. Left, as sold, he is thrown into the air in a ring of stars although nobody is near him, and near the end the life counter drops from 2 to 1. Right, with the bug fixed, he stands at the tee and can aim.")
add("Leaving a course costs the lives you won", "Win lives with holes in one, pick COURSE SELECT SCREEN in the pause menu, and you are back at 2. It may be a rule and not a slip. With E0AC-4D6D you keep them", ["US", "EU"], "new", "mesen",
    "80C0A2:F4. Played with the pad: three holes in one on course 1 make 5 lives, the map shows 2. Finishing the course keeps them. The routine for leaving ($80C0A1) copies $D7F8 into the lives, and only a new game writes that word, always 2 ($80C05B). It stops you from making an easy hole in one and leaving, over and over. Kirby Bowl does the same ($80BC37); there is no code for it. Codes run as ROM bytes in an emulator. tools/tests/show_bugs_lives.lua", BUG,
    gif="show_bugs_lives.gif", alt="Two pictures side by side. The status bar shows five lives, the pause menu opens and COURSE SELECT SCREEN is picked. On the course map the left side, as shipped, shows 02 lives and the right side, with the code, shows 05. Both then start course 1 with those numbers.")
add("Wheel turns back after a warp", "Extra course 2 hole 6: Wheel comes out of a warp and drives straight back into the wall behind it. Three codes, all together, let him keep the direction the warp gave him: 4D2D-446C + BC2D-44AC + 2F2D-47DC", ["US", "EU"], "new", "mesen",
    "82D80A:20 82D80B:9A 82D80C:D1. When Wheel comes down from a short hop, $82D807 loads the speed worked out earlier ($D764/$D766), and the warp ($82AA32) does not update it: 93 degrees, 270 after the warp, 93 again one step later. Played with the pad in three strokes, only the hole was picked by hand. Codes run as ROM bytes in an emulator. tools/tests/show_bugs_wheel.lua", BUG,
    gif="show_bugs_wheel.gif", alt="Two pictures side by side of the same warp plate in front of a brown wall. The pink ball appears on the plate in both. On the left, as shipped, it pops up against the wall behind the plate and stays there; on the right, with the codes, it drives out across the checkered floor to a tree.")

# --- Debug features
D = "Debug features"
add("VITAL SUPER (Japanese debug menu page 3)", "The one-player row for tomatoes: sets the count anywhere from 0 to 1000", ["JP"], "new", "mesen",
    "VITAL UPDOWN ($88FC2D) and VITAL SUPER ($88FC8C) both set $D7F2 in a one-player game; in two-player VITAL SUPER shows dashes and VITAL UPDOWN splits twelve tomatoes. Run: 4 to 14 and 4 to 10 (tools/tests/jp_vital.lua)",
    D, "jp_vital_super.png")
add("Japanese debug menu page 3", "STOCK, SHOT and VITAL UPDOWN edit lives, the shot counter and tomatoes; holding Y, B, A or X makes a step 10, 100, 1000 or 10000 on STOCK and SHOT", ["JP"], "known", "mesen",
    "Lives $D7F6, shot counter $D9B4, tomatoes $D7F2. The bigger steps (table $88F563) are new; TM SELECT and VITAL UPDOWN always go by 1. tools/tests/jp_debug.lua", D, "jp_debug3.png")
add("Debug menu flags", "Every flag on the Japanese debug menu does nothing in play", ["JP"], "new", "mesen",
    "With every flag and SLOWMOTION held at 1 from power-on, a one-player game and a shot (tools/tests/jp_flags.lua): no instruction read any of them beyond the power-on RAM sweep. ANG-DIR is read only when a demo starts. The flags are saved in battery RAM $701B2E-$701B48 by $88F356",
    D)
add("The input recorder", "The prototype can record controller 1 and play it back; set up for it, the game signs in, picks a class and plays a shot by itself", ["TEE"], "new", "mesen",
    "When $6F is set the pad routine logs each change with its frame count through $75; $808351 sets up playback. ROM byte $808000 picks record (0, to $40:0000, nothing there) or playback. Pointed at $7F:F000 it recorded 184 bytes that replayed frame for frame (tools/tests/tee_recorder.lua)",
    D, "tee_recorder.png")

# --- Hidden screens
X = "Hidden screens"
add("Tile viewer at $858000", "A graphics viewer in the prototype: a 16 x 16 grid of tiles on one layer", ["TEE"], "new", "mesen",
    "No code or table points at it, and none of the Kirby carts has it. Run by rewriting the frame interrupt's return address once the title was up (tools/tests/tee_viewer.lua); not reachable with a code", X, "tee_viewer1.png")
add("Tile viewer controls", "Up/Down page through the graphics $1000 bytes at a time, Left/Right pick one of eight palettes", ["TEE"], "new", "mesen",
    "Loops on controller 1 with no way out. tools/tests/tee_viewer.lua", X, "tee_viewer2.png")
add("Holes 9 and 10 of each class", "The bonus stages have hole names no round shows (MAP0A, MAP0B, GATAGATA, RIGHTTABLE, EE, DD, BONUS1, BONUS2). Started like a normal hole they show the name with par 0, then a black screen", ["TEE"], "new", "mesen",
    "A class is eight holes plus two bonus stages, which a round enters by another way; names from $85D475 (offsets $85D3D3), class lists $85C793. Reached by setting the hole counter $9E0D when it is looked up (tools/tests/tee_holes.lua): \"Beginner :9 Par :0 MAP0A\"; hole 10 prints as A",
    X, "tee_map0a.png")
add("Holes 9 and 10 of the other classes", "The other classes' bonus stages, started like a normal hole: par 0 and a placeholder name, then a black screen", ["TEE"], "new", "mesen",
    "Class $9E07 set at the same moment as the hole (tools/tests/tee_holes.lua, CLASS=): Pro. :9 \"EE\", Master :A \"DD\", Extra.1 :9 \"BONUS1\", Extra.4 :A \"BONUS2\"", X, "tee_pro9.png")
add("Four extra classes", "Classes 4-7 load and play as Extra.1 to Extra.4, eight holes each (HOLEXA to HOLEXH), though the menu offers only four classes", ["TEE"], "new", "mesen",
    "All 32 holes 1-8 run with tools/tests/tee_holes.lua CLASS=4..7. Every intro shows Par :5 and an overview; the backdrop and palette change with class and hole (daytime, sunset, night); a shot counts", X, "tee_extra_intros.png")
add("Extra.1 hole 1", "Its overview is Beginner hole 1's (WELCOME) layout", ["TEE"], "new", "mesen", "tools/tests/tee_holes.lua CLASS=4 HOLE=1", X, "tee_extra_c4_h1.png")
add("Extra.1 and Extra.2", "Both show the same eight overviews with different backdrops", ["TEE"], "new", "mesen",
    "The overview pointers $85D782 (4 bytes a slot) for class 5 point at Beginner's overviews. tools/tests/tee_holes.lua", X, "tee_extra_c5_h1.png")
add("Extra.4", "Eight overviews of its own (Pro's), and hole 1 has a tee of its own", ["TEE"], "new", "mesen",
    "Overview pointers for classes 5-7 point at the previous class's copies: Extra.3 shows Amateur's, Extra.4 Pro's. tools/tests/tee_holes.lua CLASS=7", X, "tee_extra_c7_h1.png")
add("Extra.4 hole 1 is the demo hole", "The attract demo plays class 7 hole 1, which is why it is the one extra hole with its own tee", ["TEE"], "new", "mesen",
    "After 600 idle frames on the title ($81F17C), $84B2ED sets class 7, hole 0 and plays it", X, "tee_extra4_play.png")
add("Extra holes in play", "Extra.1 hole 5, Extra.3 hole 2 and Extra.4 hole 3 all start on the same tee area, a mat in front of a ramp with red steps", ["TEE"], "new", "mesen",
    "The HUD names the hole (EX1.5 PAR4, EX3.2 PAR4, EX4.3 PAR3). 200 frames after any intro the game shows that ramp, so only later shots count. tools/tests/tee_holes.lua", X, "tee_extra_play.png")

# --- Unused content
add("The prototype's songs", "Twelve songs, none shared with Dream Course: the title, the members list, three more and seven hole songs picked by class and hole", ["TEE"], "new", "mesen",
    "Song blocks 1-14 of the loader $8480B4 (table $8480C9); 8 = 11 and 9 = 13. Each clip boots with block N in place of the title's block 1, the title's demo countdown and effects NOPed, recorded in BizHawk (tools/emu/record_audio.py). Which screen asks for each is in docs/tee.md", S,
    audio=["tee/song_%02d.mp3" % n for n in range(1, 15) if n not in (11, 13)])
N = "Unused content"
add("D43F-3DB2 + FCB5-44FA + D0BC-4F2A + 33BC-472A + 33B8-47FA", "King Dedede curls up like a ball and turns round once: an animation the game never shows. All five codes together bring it out when he is beaten", ["US", "EU"], "new", "mesen",
    "87E712:02 879078:1A 8790A7:04 8790AF:EE 8790BC:EE. Eight frames, $1B-$22 of his frame table ($87EBE4), with tiles of their own ($8FE6A4) that are never unpacked. The red wreck of his machine behind the second and sixth is a side effect of forcing them, not part of the drawing. Slowed to a quarter here: in the game it lasts about half a second. What it was for is not known. The fight was entered by writing to memory. Kirby Bowl has the same pictures ($928B40), not run. Codes run as ROM bytes in an emulator. tools/tests/show_dedede_roll.lua", N,
    gif="show_dedede_roll.gif", alt="King Dedede lands on the chequered floor, curls up like a ball and turns once round: back, side, face, other side. In two of the eight pictures the red wreck of his machine shows behind him. Then he sits on the floor. The film is slowed to a quarter of the game's speed.", more=[("show_dedede_roll.png", "The eight unused pictures in order", "Eight pictures of King Dedede curled up like a ball, in two rows, turning once round: from the back, the side, the front and the other side. In the second and the sixth the red wreck of his machine stands behind him.")])
add("F566-14FE", "King Dedede leans back with his mouth wide open in his entrance, where he otherwise just stands. The picture is loaded for every fight and never shown", ["US", "EU"], "new", "mesen",
    "878D88:17. Frame $17 of his frame table ($87EBE4). It looks like a laugh; what it was meant for is not known. The fight was entered by writing to memory. Codes run as ROM bytes in an emulator. tools/tests/show_dedede_roll.lua", N,
    "show_dedede_pose.png", more=[("gif/show_dedede_pose.gif", "His entrance with the unused picture in it", "King Dedede drops onto the chequered floor, looks round, then leans back with his mouth wide open and one arm up. He jumps off the top of the screen and comes down again in his big machine.")])
add("A7BE-1D6D + 6EBE-1DAD", "A \"+30 sec\" sign the prototype never uses. Both codes together show it in place of \"Special!\"; try the flashing square of Beginner hole 2. No time is added", ["TEE"], "new", "mesen",
    "8091F2:C3 8091F3:8F. Sixteen packed tiles at $948FC3, the size and colours of the \"Special!\" lettering ($948766). Nothing found in the code loads them, and neither later cart has them. Extra time for the bonus stage is a guess (?). For the film the script set up hole and shot; the pair also worked from power-on on a hole reached by play. Codes run as ROM bytes in an emulator. tools/tests/show_bonus_stages.lua", N,
    gif="show_bonus_30sec.gif", alt="The ball rolls past a golden figure onto a flashing square, the course goes dark and \"+30 sec\" lights up above the ball in white and green letters. Then the light comes back and the ball rolls on.")
add("5D6A-C72B", "A lift, which no hole of the prototype uses, at the top of WELCOME's red steps. It springs up and throws the ball about six steps high, if the timing is right: about every second shot", ["TEE"], "new", "mesen",
    "8686CF:70. The dark notch at the top of the steps is the lift. Beside the tee instead: 5D68-C4BB (8686BA:70), or the second kind of lift there: 5968-C4BB (8686BA:75). A lift two squares long beside the tee, both codes together: 5768-C49B + 5068-C7BB (8686B9:73 8686BE:74); it takes the place of the first figure and its bowl. The same at the top of the steps, both together: 546A-C72B + 5F62-CDFB (8686CF:72 8686D0:71). Codes $70-$79 of the ground, heights at $85A975. In the films the script set the aim and the spin; it works with the pad too. Codes run as ROM bytes in an emulator. tools/tests/show_gadget_tee.lua", N,
    gif="show_gadget_lift.gif", alt="A red ball rides the red steps of a chequered hole. The dark notch at the top of the steps rises and sinks; when the ball reaches it, it is thrown high past the potted plants and lands near a golden figure.", more=[("gif/show_gadget_biglift.gif", "The lift two squares long, beside the tee", "Beside the tee two joined blocks rise and sink, seen as dark notches in the floor. The ball rolls up to them, is thrown high into the air and comes down at the foot of the red steps.")])
add("FAB2-4728 + FABD-1D28", "A flap that swallows the ball: it goes in at the top of STEPS (Beginner hole 3) and comes out far below, by the cup. No hole uses this kind. Both codes together", ["TEE"], "new", "mesen",
    "869CDF:1C 869D03:1C. Unused code $1C, one of four ($1C-$1F, one for each side of the square); each takes the ball only at that side. The flap STEPS really has ($16) never took it in 16 shots; how it has to be met is open. In the film the script set the aim and the spin; with the pad it took 4 of 4 shots. Codes run as ROM bytes in an emulator. tools/tests/show_gadget_tee.lua", N,
    gif="show_gadget_flap.gif", alt="The ball goes up to an opening flap on a high block and vanishes. The view moves down, the ball comes out of a second flap far below and rolls on past two golden figures.")
add("A song the prototype never asks for", "A short opening in the sound driver that no request was found for. It runs into the loop the hole-result tunes use", ["TEE"], "new", "code",
    "Entry 7 (8 is the same) of the driver's own song table ($0440 in APU RAM, $9AA5EA in the ROM); no request in the code asks for it. The other clips are its three sisters, which the hole's result picks: over par, par to two under, better still. Recorded in BizHawk with each song's pointer put in the entry the title starts (tools/emu/record_audio.py)", N,
    audio=["tee/unheard_song.mp3", "tee/over_par.mp3", "tee/par_or_better.mp3", "tee/hole_in_one.mp3"])
add("Nine sound effects the prototype never asks for", "Left in the sound driver, which has 92; eight of the nine are here to listen to", ["TEE"], "new", "code",
    "Effects $29, $2A, $2B, $36, $47, $49, $4A and $57 of the driver's table ($1519 in APU RAM); every request in the code read (tools/tee_effects.py). The ninth is $5C: the one line that asks for it ($84E43F) is never reached. Recorded in BizHawk with the number in the title's last effect request (tools/emu/record_audio.py)", N,
    audio=["tee/effect_%s.mp3" % n for n in ("29", "2a", "2b", "36", "47", "49", "4a", "57")])
add("An older menu's lettering", "Game Select, Stroke, Exercise, Match, World, Floor, 1 2 3 4 Player, S.Pro: graphics in the prototype for a menu it no longer has", ["TEE"], "new", "code",
    "A packed block at $9299C0, 234 tiles, right after the title's tilemap. Nothing found points at it and no run unpacked it. Drawn here in its own greys, as no palette is known", N, "tee_old_menu.png")
add("$EDEF", "A debug flag nothing sets in the US and European carts: the Japanese ANG-DIR flag at a new address", ["US", "EU"], "new", "mesen",
    "Tested at $80F1B5 as a demo starts (Japan $ED35 at $80EDCB); when set, the controller picture task $849426 and its graphics are skipped. Found with tools/unset.py; the Japanese cart has none beyond the debug menu's own flags", N)
add("Debug settings in the save file", "The Japanese debug menu's settings were kept in battery RAM", ["JP"], "new", "code",
    "$88F218 (no caller) loads fourteen settings from $701B2E-$701B48; $88F356 writes them back when the menu closes. Only ANG-DIR and USER DEMO are read by the game", N)
add("Controller 2 X in the Dedede fight", "Flips a flag nothing reads", ALL, "new", "mesen",
    "An invisible object that times Dedede's minions ($878A2C; Japan $899EF6) flips $5B1C on each new press of X on controller 2. In about 1,700 frames of play nothing else in RAM changed and nothing read the flag", N)
add("Three-digit read-out", "Uncalled routines that draw a white three-digit number in sprites at the top left or top right of the screen", ALL, "new", "mesen",
    "$83B190 / $83B1A1 / $83B1B2 (Japan $83B017...). Wired up through a stub called in place of $808F8F's JSL $808866 (tools/tests/orphan_num.lua): shot counter $D82A left, lives $D7F4 right. What it was meant to show is not known",
    N, "readout.png")
add("Ball wobble", "An uncalled routine that gives the rolling ball a random push every 16th call; wired in, the shot never ends", ALL, "new", "mesen",
    "$8193A5 (Japan $819C63) adds a random -$7F..+$80 to $D9D4/$D9D6. The stub $8193A0 calls $93A4, the RTS one byte short: switched off. With 8193A1:A5 and a call from the rolling ball's frame code, Kirby drifted for the 400 frames watched (tools/tests/wobble.lua)", N)
add("Spin decay", "A switched-off routine that would wear off the curve of a ground shot; with it on, a curved roll goes straight", ALL, "new", "mesen",
    "$818D53 (Japan $819611). Callers $818107/$818113 JSL $818D52, the RTL one byte before it. With 818108:53 818114:53 the curve clears on the first frame (the up/down spin $D9CE is 0 on ground shots); with $D9CE poked non-zero it drained over about 145 frames. tools/tests/sd_spin.lua",
    N, "spin_decay.png")
add("Background auto-scroll", "An uncalled routine that scrolls all four layers at set speeds", ALL, "new", "code",
    "$809DA9 (Japan $809DAB), unless $0FFE is set (nothing sets it). Shaped for the per-frame hook $087C, but only the empty default $809DA8 is ever installed there", N)
add("A launch angle you could choose", "An uncalled routine that steps the angle a shot leaves at by 30 degrees, the way L and R step the aim by 45", ALL, "new", "code",
    "$81B6EC (Japan $81BFAA), the twin of $81B6C3 (L and R while aiming). $D9B6 is the launch angle in degrees: 0 on the ground, 60 for a fly shot, 65 for Hi-Jump. The routine moves it to the next multiple of 30, 60 at most (table $81B891; up from less than 15 does nothing, so it was never finished). Nothing calls it: Up and Down only switch between 0 and 60", N)
add("Shot value helpers", "Uncalled routines: one fills the shot's working values with $9999 (\"nothing here\"), one copies them back to the player's slots, one makes a random order list", ALL, "new", "code",
    "$82F302 (Japan $82C688), $80F79F (Japan $81874A), and $808EDD (list of 0 to A-1 at $379A). No caller for any", N)
add("Other uncalled leftovers", "A course-block lookup tail, a Dedede DMA routine, a graphics loader entry and a few small pieces nothing reaches", ALL, "new", "code",
    "$82E5B1 (moves $56 against a slope; no shape-table entry), $87E9F2 (all three Dedede DMAs at once), $80D67C (entry 2 of $80D622; callers pass only 0 or 1), $81A40A, $80948F, $80B5CA, $83AEDA. Found with tools/orphans.py", N)
add("Japan only: old course-span lookup", "A second copy of the course-span lookup that reads its list from the old address", ["JP"], "new", "code",
    "$82EE3C copies $82EDF3 but reads $A3B2 instead of $A3B4. The Japanese cart builds the list at $A3B4 ($81CE93); the US cart builds and reads it at $A3B2 and has one copy", N)
add("Japan only: a second GAME END", "Entry $15 of the game-over object's table is a byte-for-byte copy of GAME END", ["JP"], "new", "code", "$85B47E, a copy of $85B3A8", N)
add("Sound effects nothing requests", "Five effects have no request anywhere: BUTUKAR2, DE TOBI, SELECT STOP, SPIN Y and SPIN Y2", ALL, "new", "code",
    "Effects $0A, $12, $56, $5D, $5E (names from the Japanese sound test, $88E818). The SOUND ROOM can still play them; a scripted run requested every effect and track (tools/emu/cov.lua MODE=\"sound\"), not listened to. A missed table is not ruled out. Clips: recorded from the US cart in BizHawk, each requested through $80B542 by a stub in place of the title's music request (tools/emu/record_audio.py)", N,
    audio=["kdc/butukar2.mp3", "kdc/de_tobi.mp3", "kdc/select_stop.mp3", "kdc/spin_y.mp3", "kdc/spin_y2.mp3"])
add("The prototype's screen drawer in Kirby Bowl", "The routine that drew Special Tee Shot's text and menus is still there, moved to the new game's memory, and nothing calls it", ["JP"], "new", "code",
    "$88A1C6-$88A6F3 = the prototype's $828004-$828531: 619 of its first 620 instructions are the same, only the variables' addresses differ. The prototype calls it 91 times. The US and European carts do not have it", N)
add("A dropped Kirby pose", "For one of his 47 poses in play, frame 8, no use was found, and behind it is a layout nothing points to. Its picture seems to be gone", ALL, "new", "code",
    "Frame 8 ($899645) is in no animation and in none of the code's own tables (tools/poses.py). The layout at $899684 (Japan $8B9CC0): player 2's frame 8 byte for byte, but reading player 1's priority word. Not drawn, since it would show player 2's tiles. Kirby's from-behind animation, which the pose groups never ask for, is used by the course 3 and 5 intros (tools/tests/ps_p86.lua)", N)
add("Title jingle BYOON", "Track $81 has no request in the US and European carts", ALL, "known", "code",
    "The Japanese cart requests it at $889D18. Clip: the US cart's title asking for $81 instead of $82, recorded in BizHawk (tools/emu/record_audio.py)", N, audio=["kdc/byoon.mp3"])
add("Debug map select screen", "The US and European carts still hold the Japanese debug map select's screen, though its code is gone", ["US", "EU"], "new", "mesen",
    "Tile map US $949CFF / EU $949F64, tiles US $94EBAB / EU $94EF59, palette US $98CDA4: the same bytes as Japan's. No pointer. Shown on a US cart by a stub in place of the course select (tools/tests/us_mapsel.lua); no cursor or values",
    N, "us_mapsel.png")
add("Unused HUD face", "One of the twelve HUD Kirby faces, frowning with a round open mouth, is never loaded", ALL, "new", "mesen",
    "Slot 1 at $8CB678 (the faces are at $8EB478 in Japan). Picture value $12 was probably meant for it but points at slot 0's list. Found by a sweep of every graphics loader and DMA list; put on the HUD with tools/tests/hud_face.lua", N, "hud_face.png")
add("Mix icon", "The ability icon for the roulette is never drawn", ALL, "known", "code",
    "$8CE278. From the code: the HUD table has an entry for $0B, but the roulette only stores 0-10", N)
add("Tee mat border frames", "Four more frames of the tee mat's flashing border: green, yellow-green, orange and red-orange", ALL, "new", "mesen",
    "US $94DE28, Japan $97818E, $180 bytes after the four used, no pointer. Written over the used frame in VRAM on course 1's tee (tools/tests/anim_tail.lua)", N, "tee_mat_frames.png")
add("Japan only: a \"closed\" notice", "A message saying the place is closed for refurbishment, please come again", ["JP"], "known", "code",
    "$83BBEC, for a menu entry at $83B7D9 right after MAP SELECT that nothing points at. ★ Shown in Mesen with the unlock codes and 83B790:D9: MAP SELECT on the title shows it, A goes on to the map select (tools/tests/tx_screens.lua MODE=\"closed\")", N, "jp_closed_notice.png")
add("Japan only: draft medal messages", "Medal messages with no pointer: one about watching Kirby's dances, one saying gold medals everywhere make EXTRA playable in MAP SELECT", ["JP"], "known", "code",
    "$84F383-$84F4E5, after the six in use (table $84F05E). The long one shown in Mesen (see Medal messages on screen)", N)
add("Medal messages on screen", "All six medal messages shown on both carts, and the long Japanese draft in the same box", ["US", "JP"], "new", "mesen",
    "A real clear of course 1 with the medal test forced to each message (83F98B:80, 83F990:A9 0i 00 80 50; Japan $84EF0F). The draft, pointed to by 84F05E:A7 84F05F:F3, shows whole, one row higher. tools/tests/md_medal.lua", N, "medal_msgs_jp.png")
add("Japan only: spare intro lines", "A spare copy of the intro's last lines, \"...goes after the king\" and the castle in the sky", ["JP"], "new", "code",
    "$89D7D1-$89D820, the same 80 bytes as $89D781, no pointer", N)
add("Internal tags", "Text that never reaches the screen: *Ver S1.20* by the sound driver, and ninten / halken used to tell a reset from a power-on", ALL, "new", "code",
    "*Ver S1.20* at US $80B3C9, Japan $80B5A8. ninten / halken ($808ECC) are copied to $7E0000 and $7EFFFA and summed at boot ($808178)", N)
add("Japan only: spare course data", "Bank $A5 has a second copy of 32 course headers (MAP00-MAP37) and their data", ["JP"], "known", "code",
    "$A5F347, the same bytes as the ones in use; the course tables never point there", N)
add("Holes 9 and 10 have a tee but no cup", "Started like a normal hole, a bonus stage crashes the prototype to a black screen: it has no cup. Entered as a bonus stage it works", ["TEE"], "new", "mesen",
    "No cup code $4C-$4F: $82B924 reads 0, $82B945 makes $FF68, $848540 hands $8182F3 a bad pointer, DMA lists copy 64 KB over low RAM and the interrupts nest. With 82B93E forced to $4C, Beginner 9 and 10 load the tee and a HUD (BEG.9 PAR0), then garbage tiles",
    N, "tee_hole9_10.png")
add("Older WELCOME in every extra hole", "Each extra hole stores its own copy of Beginner hole 1 (WELCOME) in an older state; only Extra.4 hole 1 differs", ["TEE"], "new", "mesen",
    "Slot = class x 10 + hole ($80FDA7, $85C793). Of ten tables two differ: in the feature map ($85CD43) the copy lacks the two $82 cells, and the tile map ($85D103) lacks 50 bytes. In play the red step strip is one block long, not three (tools/tests/tee_holes.lua)",
    N, "tee_welcome_old.png")
add("The older WELCOME plays differently", "A shot up the steps stops at their top on WELCOME but rolls about two squares further on the copy", ["TEE"], "new", "mesen",
    "tools/tests/tee_shot.lua AIM=8; aimed beside the steps (AIM=0) the two runs match frame for frame", N, "tee_welcome_play.png")
add("Ball physics against Dream Course", "The same physics: gravity, friction, slope pull and ground bounce are the same numbers, and a traced roll matches Dream Course to the fraction", ["TEE"], "new", "mesen",
    "Changed: walls bounce at 0.5 (US 0.65), bouncing stops when a hop is under 5 updates (US 16), a different spin, no fly-shot power table, no per-ability rows. Early in a shot the prototype plays the ball ahead with no frame wait (a look-ahead for the camera). The older WELCOME's longer roll is its layout: its red steps are a conveyor belt with ribs that take half the speed at each landing. tools/tests/ph_trace.lua, docs/tee.md", N)
add("DD30-17A3", "The shot menu opens on a hidden SELECT BALL row: NORMAL or SUPER, a ball that stops where it lands", ["TEE"], "new", "mesen",
    "83E94F:00. The row stores $C855 (NORMAL 1, SUPER 0) but the cursor can never reach it: $83E948 clears $EAFC, which it needs. It was the prize for a very good round: see C230-14D3. Needs a SPECIAL in hand (the menu opens on hole 1). SUPER: friction 1400, along-bounce 0.30. A third set nothing picks lands flat with no hop. tools/tests/ph_c855.lua, ph_trace.lua SET=0..2", G, "tee_select_ball.png")
add("DFEA-3FAF", "No look-ahead: the ball moves from the first frame", ["TEE"], "new", "mesen",
    "80F7C7:01. The prototype plays each shot 120 updates ahead with no frame wait (so the camera knows where the ball ends up), then shows it 120 behind; this makes the look-ahead 1. Every position is the same. tools/tests/ph_trace.lua", G)
add("Master's overview copies", "The extra slots store copies of Master's overviews that nothing shows", ["TEE"], "new", "mesen",
    "The copies match Master's own (from $8DA742) byte for byte, so nothing new is in them. With POKE=\"85D89E:B3,85D89F:87,85D8A0:8F\" (CLASS=7 HOLE=2, tools/tests/tee_holes.lua) the intro shows Master hole 2. Marker positions ($85D8E9, $85D989) follow the stored order, so they sit wrong on Extra.2-4",
    N, "tee_master_copy.png")
add("Extra.3's scrambled overviews", "Extra.3 shows Amateur's overview pictures with the wrong tile set", ["TEE"], "new", "mesen",
    "$8484BD picks tiles by class from $8484CB: classes 0, 1, 4, 5 one set, 2, 3, 6, 7 the other. With POKE=\"8484D7:DB\" (tools/tests/tee_holes.lua) Extra.3 holes 2 and 5 show clean overviews", N, "tee_extra3_tiles.png")
add("Point rotation", "An uncalled prototype routine that rotates a point by an angle", ["TEE"], "new", "code",
    "$809B28 rotates $9F39/$9F3B with sine and cosine from $859DC9. Nothing calls it", N)
add("Camera dead zone", "A switched-off check that would stop the camera once the slowing ball is 32 pixels or more inside the screen", ["TEE"], "new", "mesen",
    "$83A044, skipped by BNE/BRA $83A077 just before it. With POKE=\"83A042:EA,83A043:EA\" (tools/tests/tee_shot.lua) the camera stopped dead once the ball slowed, where the game as shipped keeps panning", N, "tee_camera_check.png")

# --- the prototype: bonus stages, wind, day and night, what the ground can do (docs/tee.md)
add("The bonus stages", "Collect four golden figures and a bowl opens beside the last one. Roll into it: BONUS!, 60 seconds, four silver figures, and up to 6 strokes off your score", ["TEE"], "new", "mesen",
    "Played from power-on with the pad only (Beginner holes 1 and 2); the films are cut. One player only. The figures count from hole to hole ($9E73); the fourth opens the bowl ($829E68). One to four figures take off 1 to 4 strokes, four and the stage's own bowl 6 ($83B329). After the stage the ball drops into the cup of the hole you left, so the bowl is also a second way to finish it. tools/tests/show_bonus_play.lua", S,
    gif="show_bonus_way_in.gif", alt="The ball rolls into a golden figure beside the tee and a round bowl opens there. A putt drops the ball into the bowl, the screen goes black, and a purple course floating in the dark appears with BONUS! and TIME: 60.", more=[("gif/show_bonus_stage.gif", "The stage: four silver figures, then the bowl", "On a purple course floating in black, the ball collects silver figures while the clock at the top runs from 59 down to 17. A bowl then opens and the ball rolls into it."),
        ("gif/show_bonus_points.gif", "The prize: 6 strokes off", "The ball lies in the bowl with 14 seconds left. A list headed BONUS POINTS! blinks its top line, four figures plus CUPIN, -6. A score card counts the 6 off the total. Then the ball drops into the cup of the hole it came from."), ("show_bonus_results.png", "What it is worth. The six lists were set by hand", "Six copies of the BONUS POINTS! list, each with a different line lit in red: top row 0, -1, -2; bottom row -3, -4, and four figures plus CUPIN for -6.")])
add("All eight bonus stages", "Two for each class, small courses floating in the dark. Odd holes lead to the first, even holes to the second", ["TEE"], "new", "mesen",
    "Left to right, top then bottom: Beginner, Amateur, Pro and Master, two each. Class and hole were set by hand for the picture, so the colours may differ in real play. They are holes 9 and 10 of a class; the table $85C7F3 picks one by the hole you came from. Extra.1, 2 and 4 hold exact copies of Beginner's two. tools/tests/show_bonus_stages.lua", S,
    "show_bonus_stages.png", alt="Eight small checkered courses floating in black, each with a target-shaped tee and a clock reading 59, and silver figures in seven of them. Top row: a blue one with gaps, a purple one with a glass cone, a grey slope, a black and brown slope. Bottom row: a violet slope with an arrow panel, a dark purple mound, a pink slope with four figures in a line, a dark red stepped tower.")
add("The cup that switches day and night", "Beginner hole 4 has a second cup with a blue middle. Roll across it and the whole course turns to night; roll back over it and it is day again", ["TEE"], "new", "mesen",
    "Shots played with the pad, the hole picked with DF8D-1D08. A hole can have two cups ($4C and $4D); one is drawn at random ($82B87E), the other is the switch ($83BF13 sets $00E6). The ball has to roll: one that bounced through changed nothing. By the map data 15 holes have the pair, but on hole 8, which is always night, it does nothing. tools/tests/show_wind_tee.lua", S,
    gif="show_wind_day_night.gif", alt="The red ball rolls over a striped cup with a blue middle and the whole course turns from day to night; the middle is now yellow. A second putt over it brings the day back.")
add("6DAC-CDB4 + D1AC-CD24", "Finishing the Master class opens the first of four extra classes, as was once meant: GO TO NEXT CLASS, and EXTRA 1 loses its stop sign. Both codes together", ["TEE"], "new", "mesen",
    "84CAA2:80 84CAA3:06. The cart counts the class as open, takes it back and jumps over the unlock ($84CA9D-$84CAA8). Only EXTRA 1 opens; finishing it opens the next one. One code does it without the ranking pages: D6AB-C7B4 (84CA9E:08). The end of the round and its scores were forced, and the SUPER ball code was on too. Codes run as ROM bytes in an emulator. tools/tests/show_wind_tee.lua", U,
    gif="show_wind_extra_opens.gif", alt="After the Master class the words GO TO NEXT CLASS appear, the hillside menu slides over to EXTRA 1 to EXTRA 4, and the stop sign in front of EXTRA 1 flies off. Then a small menu opens.", more=[("show_wind_extra_unlock.png", "Top left the cart as it is, the other three with the codes", "Four screens. Top: the end of the Master class at -24, first as the cart is, with nothing new, then with the words GO TO NEXT CLASS. Bottom: SELECT CLASS with EXTRA 1 open and stop signs on EXTRA 2 to 4, and the TOP 5 page of the Extra 1 class.")])
add("Wind", "The prototype has wind that carries the ball while it is in the air; Dream Course dropped it. Pick it under SELECT WIND after the class. One player gets that menu only for classes already finished; 6D87-3D27 opens it in every class", ["TEE"], "new", "mesen",
    "84BF33:80. I is strength 1 to 3, II 4 to 6, III 7 to 9, and a \"?\" (0 to 9 at random) that only two players can pick; with D0AD-4D9D (84C001:04) added, Left from NO WIND picks it for one player too. Strength $9F55 and direction $9F53 are drawn for each hole ($82899B); the push is at $80E7A0. In the film strength 9 was written to memory; picked with the pad, III gave 8 and the ball drifted several squares. Codes run as ROM bytes in an emulator. tools/tests/show_wind_tee.lua", H,
    gif="show_wind_blown_off.gif", alt="The same shot straight up from the first tee, side by side. With no wind the red ball comes down beside the tee. With wind 9 it drifts off the edge of the course and a sign reads OB.", more=[("show_wind_select.png", "SELECT WIND on NO WIND and on III", "The SELECT WIND menu twice, with NO WIND, I, II, III and a \"?\" under a stop sign. Left on NO WIND, the flag hangs down; right on III, the flag blows.")])
add("The launcher pipe", "Amateur hole 3: the ball rolls into a pipe, a green cover carries it along, and it is thrown out over the water", ["TEE"], "new", "mesen",
    "Unchanged cart, aim untouched; the script picked the hole and held the spin at none. The ball first bounces off the side wall. Pipe codes $46 and $4A, launcher $F7; there are three strengths and four directions. tools/tests/show_gadget_tee.lua", H,
    gif="show_gadget_launch.gif", alt="The ball rolls off the tee into a golden track. A green cover with a mouth closes over it, carries it along to a yellow launch pad, and lets it out. The ball is thrown over the sea towards the next block.")
add("The wave", "Beginner hole 5, BIG WAVE: a ridge travels through the floor, catches the ball and sends it back faster than it came", ["TEE"], "new", "mesen",
    "Unchanged cart; the script set the aim and the spin. The ridge is the row of raised tiles with the black gap at its end (codes $D0-$D4). A wave that runs the other way ($D8-$DC) is in the cart and in no hole: for the second film 24 squares were written to memory, there is no code for it. tools/tests/show_gadget_tee.lua", H,
    gif="show_gadget_wave.gif", alt="A row of raised tiles with a black gap at its end runs through a chequered floor. The red ball rolls onto the floor, is caught by the row and carried back, and goes down the long slope.", more=[("gif/show_gadget_wave_back.gif", "The unused wave that runs the other way, written to memory", "The same hole with the row of raised tiles moving the other way. The ball rolls onto the floor, meets the row and is pushed towards the far left edge, then comes back and lies near the row when it passes again.")])
add("The bridge switch", "Amateur hole 2, SPACE SHIP: roll over a switch and a brick bridge appears between two blocks in the sea", ["TEE"], "new", "mesen",
    "Switch $98 at (2,5), 15 squares of floor $9A. The tee was moved in memory for a short film; switch and bridge are the hole's own. The ball does not cross the bridge in the film. tools/tests/show_gadget_tee.lua", H,
    gif="show_gadget_floor.gif", alt="The ball crosses a square switch, the view moves to open sea, and a yellow brick floor fades in between two blocks. The view goes back to the ball, which rolls on past the switch and back; it does not cross the bridge.")
add("The switch that drains the lake", "Amateur hole 1, BLUE LAKE: roll over the switch at the end of the pier and the water is gone. Dream Course kept this one", ["TEE"], "new", "mesen",
    "Switch $99; the floor below is one step down. The older form of the later games' water switch (codes 5C and 5D). The tee was moved in memory for a short film; switch and lake are the hole's own. tools/tests/show_gadget_tee.lua", H,
    gif="show_gadget_water.gif", alt="The ball rolls over a square switch at the end of a pier. The turquoise water dissolves and leaves a dry chequered floor, and the ball rolls on across it.")
add("696A-CDBB + 616A-CFBB", "The red steps of the first hole are a conveyor belt. Both codes together turn it round, and the same shot is sent back down", ["TEE"], "new", "mesen",
    "8686C2:85 8686C6:86, codes no hole uses. The steps look the same. A rolling ball gets the belt's speed, whatever speed it had; a fast one can first bounce off the ribs. In the film the script set the aim and the spin; it works with the pad too. Codes run as ROM bytes in an emulator. tools/tests/show_gadget_tee.lua", H,
    gif="show_gadget_belt.gif", alt="Two films side by side of the same shot. On the left the red steps carry the ball up to the plants; on the right the ball comes back down and stops at their foot.")
add("DF8D-1D08", "A hidden hole select: R and L on the hole intro step through holes 1 to 8, and A or Start plays the one on screen", ["TEE"], "new", "mesen",
    "82BD01:01, a switch word that is 0 in this dump ($82BC70-$82BCD0). Holes not played don't count in the total, so finishing hole 8 alone finishes the class (in the test the ball was put in the cup by hand). Codes run as ROM bytes in an emulator. tools/tests/show_wind_tee.lua", G,
    gif="show_wind_hole_select.gif", alt="The hole intro of the Beginner class stepping from hole 1, WELCOME, through WATER HOLE, STEPS, GAP, BIG WAVE, STEPS2 and TWIN PARK to hole 8, AIR CURTAIN, each with its overview.")
add("DFB1-C408", "The first golden figure opens the way to the bonus stage. On Beginner hole 1 it stands two squares from the tee", ["TEE"], "new", "mesen",
    "829E69:01, in the stage too. Now 5 strokes can come off as well, though the list has no line for it. More, each on its own: every shot leads to a bonus stage and the hole then counts as finished, DD29-4407 (80DC59:00); the bonus clock stands still, 6D63-1D0D (8081E1:80), or starts at 99, 178E-17AA (83B1FF:63). Every figure on a course opens its bowl while the stage still asks for four, all three together: CBB1-CF08 + D0B1-CF68 + DDB1-CFA8 (829E65:A9 04 00). Codes run as ROM bytes in an emulator, from power-on. Films: see The bonus stages", G)
add("DD6B-34D4", "Every hole at night. Holes 1 to 7 at sunset instead, all three together: DDB8-4F0F + DDB2-4FAF + DDBA-C763", ["TEE"], "new", "mesen",
    "808B98:00; sunset 8094B5:00 8094D7:00 839ACE:00. Run on holes 1 and 3. Without a code holes 6 and 7 of a round are played at sunset ($8094A3) and hole 8 at night ($808B9F). Codes run as ROM bytes in an emulator. tools/tests/show_wind_tee.lua", G,
    "show_wind_evening_night.png", alt="The first hole three times: by day with a blue sky, at sunset with a red sky and brown tiles, and at night in dark blue.")
add("C230-14D3", "The SUPER ball, a ball that stops where it lands, was the prize for finishing a class at 11 under par or better, but the menu throws it away. With this code it comes up as SELECT BALL", ["TEE"], "new", "mesen",
    "83E948:AD. $84CA83 sets the prize ($EAFC), $83E948 clears it. One player only; it needs a SPECIAL in hand. For any class finished under par add DDA6-CDB4 (84CA82:00). Scores and the end of the round were forced. YOU GET A ($84DF9B) and SUPER BALL ($84DFAF) are two texts nothing points to; they fit this prize (?). The film puts them back into the class-finished scene: a reconstruction, not a screen of the game. Codes run as ROM bytes in an emulator. tools/tests/show_wind_tee.lua", G,
    "show_wind_super_reward.png", more=[("gif/show_wind_you_get.gif", "Reconstruction: two lost texts put back into the class-finished scene, which normally reads YOU FINISHED", "A reconstruction, not a real screen of the game: the class-finished scene at night, in front of a fairground with a roller coaster and a Ferris wheel. Letters fly in over three cartoon ball characters and read YOU GET A SUPER BALL, SCORE -24. Then the lights go down and a small figure steps into a spotlight.")])

# --- Region differences
R = "Region differences"
add("Medal editor Up/Down", "Up/Down in the medal editor erase file 5 on the next start, on the US and European carts only", ALL, "new", "mesen",
    "Up/Down add to file 5's first word ($700018 / $700008) without fixing the checksum. The US/EU file checksum ($81C4B7) includes that word; the Japanese one ($88A878) does not. tools/tests/medal_erase.lua: gone after a reset on US and EU, kept on JP", R)
add("Pause menu", "Japan's second entry is \"give up\"; the US cart shows COURSE SELECT SCREEN in both places. US text is all capitals, the European mixed case", ALL, "known", "code",
    "$83AFE4, $83B01B", R)
add("SPECIAL THANKS page", "The US and European staff roll add a SPECIAL THANKS page (JIM WORNELL, DAN OWSEN)", ["US", "EU"], "known", "code", "Staff roll data", R)
add("OPENING DEMO track", "The Japanese cart has 34 tracks; the others lack OPENING DEMO ($83), so later numbers are one lower", ALL, "new", "code",
    "Plays once under the Japanese intro story ($89D237), no loop, about 77 s. The other 33 tracks are byte for byte the same, and so are the sound driver and samples (each track's upload stream from the pointer tables JP $80B924, US $80B745 compared). Clip: the first 60 s, recorded from the Japanese intro in BizHawk with its sound effects stubbed (tools/emu/record_audio.py). Japanese sound test names run 7E MUON to 9F GAME OVER", R,
    audio=["kirbybowl/opening_demo.mp3"])
add("The ball was not re-timed for 50 Hz", "Every shot and ability takes 1.2 times as long in real time on the European cart", ["US", "EU"], "new", "mesen",
    "The ball's per-frame physics are the US numbers (traced: same speeds, gravity and timers per frame), and so are the scripts of the enemies, Gordos and Kracko on the holes ($84DD34-$84F9B0, $859126-$859399, the same bytes); the waits, the dances and the Dedede fight were sped up. UFO fuel lasts 12.3 s against 10.25 s. The abilities, practice codes, physics and tomato codes, medal messages and random numbers all run on the European cart as on the US one. tools/tests/ab_phys.lua", R)
add("Region check", "Each cart shows the \"not designed for your Super Famicom\" screen on the other system", ["US", "EU"], "new", "code",
    "The boot's PAL test at $80813B is BEQ in one cart and BNE in the other (screen $868000). That one byte is why both protection checks' stored sums differ ($81801A, $878039). Header region byte 1 becomes 2", R)
add("Re-timed for 50 Hz", "The European cart shortens the game's own waits, since the music is unchanged", ["US", "EU"], "new", "code",
    "Cleared-course waits ($80F5E5...) 30/60/60/16 become 25/50/50/13; about 260 waits in the dances from $83DFFE (steps of 5 frames become 4, 3, 4, 3); between-holes countdown $83C753/$83C78F; bank $84 scripts (star rides, their trails, ability cards: x1.2 speed, x5/6 time), bank $85 and the Dedede scripts", R)
add("Camera speed", "The European camera moves at most 5 pixels a frame instead of 4", ["US", "EU"], "new", "code",
    "$80BA55 moves the camera ($38AC/$38AE) toward its target by an eighth plus one; limit at $80BA75, $80BA7A, $80BAA4, $80BAA9. 5 at 50 Hz is close to 4 at 60 Hz (a guess at why)", R)
add("Copier warning", "The European warning says \"ACCORDING TO COPYRIGHT LAW.\" where the US one cites 18 USC 2319", ["US", "EU"], "new", "code",
    "Screen $848000; graphics US $93CB31, Europe $90F4FC, and its palette", R)
add("NAME ENTRY controller", "Blue X, green Y, red A and yellow B in Europe, as in Kirby Bowl: the US cart is the one recoloured, to lavender and purple. Europe also drops the small Nintendo lettering and the captions", ["US", "EU"], "new", "mesen",
    "Ten tiles of the block at $8AF2F9 (entry 4 of $80CC81) and the eight colours at $98F1E8, the same bytes as Japan's ($98B5FC; compared as data). tools/tests/eu_menus.lua", R, "eu_nameentry_pad.png")
add("DEMO PLAY controller", "The demo's controller picture has red A, yellow B and green Y in Europe, as in Kirby Bowl; the US cart made them teal. X is teal in both", ["US", "EU"], "new", "mesen",
    "Attribute bytes of its button sprites at $899247-$899251 (object 6, $849444), plus three dot tiles. Bytes and tiles are Japan's ($8B9883, $96DDEB; compared as data). tools/tests/eu_demo.lua", R, "eu_demo_pad.png")
add("RESULT card count-up", "The European course result card counts up about 13% faster", ["US", "EU"], "new", "mesen",
    "$83CEE7: 18 frames per hole in the US cart, 13 in Europe (5/6 would be 15). tools/tests/eu_card.lua", R, "eu_card.png")
add("Members-list stars", "The star background of MEMBERS LIST and NAME ENTRY scrolls faster in Europe: 25 px/s against 15", ["US", "EU"], "new", "mesen",
    "$81EBB5 steps 1 pixel every 4th frame (US, Japan, Switch Online) and every 2nd in Europe. tools/tests/eu_scroll.lua", R)
add("Switch Online dumps", "Differ from the original carts only in colours", ["US", "JP"], "known", "code",
    "76 runs of palette data ($98D4C8-$98E7FD in the US cart) and the header checksum", R)

# new Game Genie codes (tools/tests/gg_phys.lua, gg_ability.lua, gg_tee.lua)
for us, jp, e, n, vus, vjp, im in [
    ("3D21-3704", "3D24-340F", "Low gravity: fly shots go higher and stay up longer", "80DB6D:E0 (Japan 80D729:E0). The same fly shot topped at 1.64 instead of 1.01, 377 frames in the air instead of 203. Some objects and the UFO landing read the same gravity word", "mesen", "mesen", None),
    ("6D21-3704", "6D24-340F", "High gravity", "80DB6D:80 (Japan 80D729:80). Top 0.69, 95 frames in the air", "mesen", "mesen", None),
    ("5D2F-1D67", "5D2A-4764", "Super bounce; the shot still ends", "80DD12:70 (Japan 80D8CE:70). 413 frames in the air instead of 203", "mesen", "mesen", None),
    ("5E2F-1D67", "5E2A-4764", "Near-endless bounce", "80DD12:7F (Japan 80D8CE:7F). Bounced for about 40 seconds on the US cart; Japan not run", "mesen", "code", None),
    ("EE2E-4707", "EE28-4404", "No bounce: the ball stops dead where it lands", "80DCFD:FF (Japan 80D8B9:FF), the minimum air time before a bounce", "mesen", "mesen", None),
    ("6D6A-CF61 + 6D67-3701", "6DB6-3FD0 + 6DBE-34A0", "No rolling friction: a ground ball never stops", "818AC6:80 818B3D:80 (Japan 819384:80 8193FB:80). Still rolling after 700 frames, so the shot never ends by itself", "mesen", "mesen", None),
    ("7AA3-CFA0", "73AB-CFD1", "Max power on every shot, wherever the gauge stops", "81C2E7:3C (Japan 81CA94:3E): the power lookup reads the gauge's maximum instead of its position", "mesen", "mesen", None),
    ("C2EA-3D0D", "C23A-34A7", "Keep your copy ability when a life is lost", "80F3C1:AD (Japan 80EFCB:AD). The ability already survives being used; only a lost life clears it. tools/tests/gg_ability.lua", "mesen", "mesen", "gg_keep_ability.png"),
    ("C228-440B", "C221-C406", "UFO fuel never runs down", "82D4B9:AD (Japan 82D269:AD). The fuel $D762 stopped counting on the US cart, but the UFO still came down on contact, so a longer flight was not shown; Japan not run", "mesen", "code", None)]:
    add(us, e, ["US", "EU"], "new", vus, n, G, im)
    add(jp, e, ["JP"], "new", vjp, n, G, im)
add("0DAA-3FDE + 7E26-47DA", "The power gauge fills at once and stays full: max power", ["TEE"], "new", "mesen", "83CFC4:40 83D08C:3F. tools/tests/gg_tee.lua", G, "gg_tee_power.png")
add("CB88-1D27 + DD88-1F97 + DD88-1FF7", "Play any class, the extra ones included (last code: DD Beginner, DF Amateur, D4 Pro, D7 Master, D0/D9/D1/D5 Extra.1-4)",
    ["TEE"], "new", "mesen", "84BDB3:A9 84BDB4:0X 84BDB5:00, 84BDB4:00 for Beginner: the class cursor starts there and a new member can't move it. Only Extra.2 (D988-1FF7, 84BDB4:05) was played", G, "gg_tee_class.png")

# holes, objects and demos (tools/holes.py, tools/tests/co_hole.lua, co_obj.lua, pr_orphan_demo.lua)
add("Old enemy layouts for five 2P holes", "Kirby Bowl keeps older object layers of five 2P holes in slots only the debug map select reaches; each loads and plays", ["JP"], "new", "mesen",
    "Indexes 224-238. MAPA6 ($A48A51) had Gordos on rails instead of the UFO; MAPB3 ($A3FA40) an unused Gordo code; MAPA2, MAPB1, MAP83 other enemies. Ten more fit no current hole. tools/tests/co_hole.lua", "Unused content", "jp_old2p_a6.png")
add("MAPB3's old layout", "2P course 4 hole 4 with its older object layer: a Gordo code no reachable hole uses, on a rail row", ["JP"], "new", "mesen", "$A3FA40 in place of the real layer. tools/tests/co_hole.lua", "Unused content", "jp_old2p_b3.png")
add("Enemy codes 53-56", "Four empty enemy slots: nothing appears, and forced to an enemy only a shadow shows, which gives nothing", ALL, "new", "mesen",
    "Object table $82BDBC has $FFFF for them, ability $FF. Every other enemy code was hit in Mesen: 41-49 give Stone to Freeze, 4F the UFO, 57 the roulette, the rest nothing. tools/tests/co_obj.lua", "Unused content", "enemy_codes.png")
add("Unused Gordo codes", "Codes 82, 88, 8A, 8B, 8D, 8F and 97 each make a normal Gordo with another start direction or path", ALL, "new", "mesen",
    "$84DD34 takes the direction from the low bits and the path set from bits 2-3. tools/tests/co_obj.lua", "Unused content", "gordo_codes.png")
add("Two old demo endings", "The ends of earlier takes of demos 16 and 20, with no pointer: one holds L + R with taps of Y, which no demo does", ["US", "EU", "JP"], "new", "mesen",
    "$88D47A-$88D53B (194 bytes) and $88D712-$88D733 in the US cart. Replayed from demo 16's start they drive Kirby out of step with the hole. tools/tests/pr_orphan_demo.lua", "Unused content", "demo_tail.png")
add("Spare course copy", "Bank $A5 holds courses 1-4 again; pointed at, it plays exactly like the real holes", ["JP"], "known", "mesen",
    "Bank $A7 is a second partial copy. tools/tests/co_hole.lua", "Unused content")
add("No hole kept from the prototype", "None of the prototype's 80 hole layouts is in Dream Course or Kirby Bowl, not even reworked", ["TEE"], "new", "mesen",
    "Shape and height maps compared in every rotation and offset; the nearest pairs are plainly different in Mesen. Shared: slope tables, a sine table, some course-edge tiles, the decompressor; no music", "Unused content", "tee_vs_retail.png")

add("FLIGHT REC. (debug menu)", "Turns on a demo recorder left in uncalled code: wired up, it records a shot to battery RAM and USER DEMO replays it", ["JP"], "new", "mesen",
    "$81D65C-$81D80D, reading $701B48. Its start-word list has stale US addresses (fixed with 81D6F8:5C 81D6FA:60 81D700:5A 81D7D5:43 81D7D6:D4) and its buffer $70:2000 mirrors onto the member files. tools/tests/sv_flightrec.lua", "Debug features", "flightrec_jp.png")
add("Action Replay 7000100F 70001100 70001A0F 70001B00 70021A03 ... 70020EA5 70020F13 (22 codes)", "A complete save: every course and the extra game done, gold on all 16, so every unlock shows", ["US", "EU"], "new", "mesen",
    "For a freshly made file 1 only; boot once with them, then take them off. Full list in docs/kdc_play.md; tools/sv_save.py writes the same into a .srm. tools/tests/sv_complete.lua", "Unlocks", "complete_save.png")
add("Action Replay 7000000F 70000100 70000A0F 70000B00 70020A03 ... 7001FE96 7001FF13 (22 codes)", "A complete save: every course and the extra game done, gold on all 16, so every unlock shows", ["JP"], "new", "mesen",
    "For a freshly made file 1 only; boot once with them, then take them off. Full list in docs/kdc_play.md; tools/sv_save.py writes the same into a .srm. tools/tests/sv_complete.lua", "Unlocks")
add("A save counter nothing reads", "The save keeps a count of files past course 8 at $1B3A (Japan $1B2A); it is written and never read", ALL, "new", "code",
    "Empty files count too, since $9999 is past 8. The save's full layout is in docs/kdc_play.md", "Unused content")

add("No par, and a score of 98 never shows", "A hole's score is the shots taken; the counter stops at 99 and 98 shots or more store 99", ALL, "new", "mesen",
    "$83D4F6 stores the shot counter $D82A less one, except 99. There is no par field and nothing compares against one: the medals are the only targets. tools/tests/sc_score.lua", "How it plays")
add("Medal thresholds", "Each course's bronze, silver and gold are total-shot limits, 12 and 5 above gold (course 1: 26 / 19 / 14 or fewer)", ALL, "new", "mesen",
    "Table $81C735 (Japan $88AAED), the same in all three carts; all 16 courses in docs/kdc_play.md. tools/scoring.py prints them", "How it plays")
add("Ranking ties", "A tie goes to the member who has played the course fewer times, and a new record beats a built-in entry on a full tie", ALL, "new", "mesen",
    "$81C9A9. The five built-in entries per course are named by pictures that look like Poppy Bros. Jr., Gordo, Bomber, Kirby and Meta Knight; none reaches gold", "How it plays", "ranking_pictures.png")
add("Hole in one", "The only way to gain a life (up to 99)", ALL, "new", "mesen",
    "$80F615 (Japan $80F21B). Tomatoes come back one per enemy knocked out and one per hole cleared, at most 4", "How it plays", "hole_in_one.png")
add("Giving up a 2P course", "Whoever gives up loses, player 1 or 2; level on stars at the end is a draw", ALL, "new", "mesen",
    "$81BE24 adds a win for the other player. Both run on the US cart (tools/tests/sc_giveup.lua); the draw is from the code ($80F816). Both balls dropping into the cup on one shot also ends the hole as usual (tools/tests/bug_bothcup.lua)", "How it plays")

add("Kirby Bowl against the US cart", "The game plays the same: every hole, rule, medal table, demo and timing match; the title, intro, Japanese sentences and one track differ", ["US", "EU", "JP"], "new", "mesen",
    "Byte and code comparison (tools/jpdiff.py, tools/codediff.py) and Mesen screens. Holes 8-2 and 8-6 are stored differently but play the same. Full list in docs/kdc_regions.md", "Region differences", "jp_us_title.png")
add("The pause menus in Japanese", "Kirby Bowl's 1P menu: continue after all / back to course select / back to title; the 2P one says \"give up\". The US cart has CONTINUE / COURSE SELECT SCREEN / QUIT for both", ["US", "EU", "JP"], "new", "mesen",
    "Seen in Mesen (tools/tests/jd_menus.lua). The DEMO PLAY captions are Japanese too (kihon ruuru against Basic Rule)", "Region differences", "jp_us_pause.png")

add("Terrain codes 60, 62, 63", "Three unused water codes freeze the game the moment the ball reaches them", ALL, "new", "mesen",
    "Their entry in the water-edge table $8283EE points at $82840E, a branch to itself. Written into hole 1's cells and shot over: the ball held still and the loop ran 8 million times. tools/tests/tr_terrain.lua", "Unused content", "terrain_water_hang.png")
add("Every terrain code", "Sand, spikes, bumpers, arrows, dash tiles, jump strips, trampolines, walls, conveyors, switches, water; 27 codes no hole uses are plain ground", ALL, "new", "mesen",
    "Handlers through $818136 (landing) and $818451 (rolling). The cup (08) is in no hole's data: it is written when the last enemy is beaten. Table in docs/kdc_play.md; tools/terrain.py", "How it plays")

add("Kirby Bowl's text in English", "Every Japanese sentence translated, side by side with the US wording: the intro, all twenty DEMO PLAY lessons, the pause menus, medal messages, drafts and the closed notice", ["US", "EU", "JP"], "new", "mesen",
    "Decoded with tools/tx_text.py (the font is $93886C). The US captions cut details: Stone on fly shots, how the spin marker works, the UFO's energy (became time); Burning became Fireball. Full tables in docs/kdc_text.md", "Region differences", "jp_us_demo_titles.png")
add("DEMO PLAY captions", "The twenty lessons' titles and captions are one table, read by the caption object; the US one is longer only because English takes more bytes", ["US", "EU", "JP"], "new", "mesen",
    "$88D8EC (Japan $87DF1C): a pointer per demo, a first wait, then pages with their timings. Europe's is the US one: not re-timed for 50 Hz. The DEMO PLAY menu marks each demo once watched (save $1B3E-$1B56)", "Hidden screens", "demo_captions.png")
add("Every dance is used", "Twelve course-clear dances, each a different pairing of three openings and four finishes; every step ran in Mesen", ALL, "new", "mesen",
    "$83C04E picks by course (1P 1-8, 2P 1-4); 26 step scripts at $83DFFE-$83EFAF. A medal segment plays before the dance after a clear that won a better medal; DANCE SELECT never shows it. tools/tests/dn_dances.lua", "How it plays", "dance_medal.png")
add("What opens DANCE SELECT and SOUND ROOM", "DANCE SELECT needs silver or better on every extra course; SOUND ROOM only a medal on each", ALL, "new", "code",
    "The title list $83B7A7 gates on the medal flags from $81C7E8: MAP SELECT gold on every normal course, PLAY EXTRA COURSE silver on every normal course. The saved prior art has SOUND ROOM needing silver", "Unlocks")

# animated pictures (docs/img/gif/, made by tools/gif.py from Mesen runs: tools/tests/gif_*.lua), shown in place of the
# still on the cards whose code starts with the key and that list the cart
# course maps and old 2P layouts, rendered by the hole viewer (python tools/hole_pics.py, docs/img/holes/)
M = "Course maps"
for n in range(1, 9):
    add("Course %d" % n, "All eight holes of course %d, drawn from the cart's own hole data" % n, ALL, "known", "code",
        "Hole tables $88A770 (Japan $8AA670), indexes %d-%d. Open the Hole viewer under Tools to turn, zoom and read any square. Kirby Bowl's holes are the same; 8-2 and 8-6 are only stored differently" % (8 * n - 8, 8 * n - 1),
        M, "holes/course_%d.png" % n)
for n in range(1, 5):
    add("2P course %d" % n, "All eight holes of 2P course %d" % n, ALL, "known", "code",
        "Indexes %d-%d of the same tables" % (120 + 8 * n, 127 + 8 * n), M, "holes/course_2p_%d.png" % n)
add("Kirby Bowl's test courses", "Twelve holes only the Japanese cart has (MAPE4-E7, MAPF0-F7): small test boards, one an empty Dedede room", ["JP"], "known", "mesen",
    "Indexes 180-191 of $8AA670. New here: all twelve were put in place of course 1 hole 1 and took a shot in Mesen (tools/tests/co_hole.lua); none hangs. Eleven are drawn by the hole viewer (its Test courses list)",
    "Unused content", "jp_test_courses.png")
OLD2P = {"83": ("2P course 1 hole 4", "$A4A6FA", "other enemy placement"), "a2": ("2P course 3 hole 3", "$A3F463", "other enemies and no Kracko"),
         "a6": ("2P course 3 hole 7", "$A48A51", "Gordos on rails instead of the UFO, and always-turning tiles"),
         "b1": ("2P course 4 hole 2", "$A4A6DA", "other enemy placement"), "b3": ("2P course 4 hole 4", "$A3FA40", "a Gordo code no reachable hole uses, on a rail row")}
for e in C:
    if e["code"] == "MAPB3's old layout": C.remove(e); break
for m, (hole, addr, what) in OLD2P.items():
    add("MAP%s's old layout" % m.upper(), "%s with its older object layer: %s" % (hole, what), ["JP"], "new", "mesen",
        "%s in place of the real layer, loaded and played in Mesen (tools/tests/co_hole.lua); drawn here by the hole viewer (Old 2P enemies)" % addr, "Unused content")
    C[-1]["cmp"] = ["holes/old2p_%s_b.png" % m, "holes/old2p_%s_a.png" % m, "Old layer", "As released"]
GIFS = [("DD30-17A3", "TEE", "sb_super_ball.gif"), ("8CEE-1D0D", "US", "retry_hole.gif"), ("3D21-3704", "US", "low_gravity.gif"),
        ("A487-44D0", "JP", "debug_menu.gif"), (encode(0x828A4F, 0xA9), "US", "roulette.gif"), (encode(0x80F1E4, 0x26), "US", "ending.gif")]
for e in C:
    for key, ver, gif in GIFS:
        if e["code"].startswith(key) and ver in e["versions"] and (gif != "roulette.gif" or "roulette" in e["effect"]): e["gif"] = "gif/" + gif
    if e.get("patch") in ("kdc_wobble.ips",): e["gif"] = "gif/wobble.gif"
    if e.get("patch") == "kdc_practice.ips": e["gif"] = "gif/retry_hole.gif"
    if e["code"] == "The shot that never ends": e["gif"] = "gif/endless_shot.gif"
    if e["code"] == "The ball was not re-timed for 50 Hz": e["gif"] = "gif/eu_50hz.gif"

# the ★ New badge: only what the latest update added. Start this list over with each update
LATEST = {"A Gordo you can roll through",
    "King Dedede arrives although you hit him",
    "Knocked away with nobody near",
    "Leaving a course costs the lives you won",
    "Wheel turns back after a warp",
    "D43F-3DB2 + FCB5-44FA + D0BC-4F2A + 33BC-472A + 33B8-47FA",
    "F566-14FE",
    "A7BE-1D6D + 6EBE-1DAD",
    "5D6A-C72B",
    "FAB2-4728 + FABD-1D28",
    "The bonus stages",
    "All eight bonus stages",
    "The cup that switches day and night",
    "6DAC-CDB4 + D1AC-CD24",
    "Wind",
    "The launcher pipe",
    "The wave",
    "The bridge switch",
    "The switch that drains the lake",
    "696A-CDBB + 616A-CFBB",
    "DF8D-1D08",
    "DFB1-C408",
    "DD6B-34D4",
    "C230-14D3",
    "A launch angle you could choose"}
for e in C:
    if e["code"] in LATEST: e["fresh"] = 1
assert not LATEST - {e["code"] for e in C}, LATEST - {e["code"] for e in C}

# every Game Genie code on a card decodes to an address:value in that card's note, or is the title of another card. (The official codes are the publisher's own)
GG = r"\b[0-9A-F]{4}-[0-9A-F]{4}\b"
own = {c for e in C for c in re.findall(GG, e["code"])}
for e in C:
    said = {(int(a, 16) + i, int(v, 16)) for a, vs in re.findall(r"\b([0-9A-F]{6}):([0-9A-F]{2}(?: [0-9A-F]{2})*)\b", e["effect"] + " " + e["note"]) for i, v in enumerate(vs.split())}
    for c in re.findall(GG, " ".join([e["code"], e["effect"], e["note"]])):
        assert decode(c) in said or c not in e["code"] and c in own or e["note"].startswith("Official"), "%s is %06X:%02X, which its note doesn't say" % (c, *decode(c))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "kdc_codes.json")
json.dump(C, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(len(C), "codes")
