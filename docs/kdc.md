# Kirby's Dream Course / Kirby Bowl (Super NES)

Read from the code of the US, European and Japanese carts and checked in Mesen 2 (headless). ★ marks what was not in
the saved prior art. Addresses are `us/eu` then `jp` where they differ; the US and European carts share every address
used here.

## Button codes

| Where | Buttons | Effect | Status |
|---|---|---|---|
| During play (flag `$16CD` set) | Hold L + R + Select + Start, on the pad of the player whose turn it is | ★ Soft reset to the title. `$808329` / `$80832B`. Run on all three carts | new, verified |
| Members list, cursor on file 5 | Pad 1: X, X. Pad 2: R, A, Y | Medal editor (see below) | known |
| Members list | L + R + A | Rename a member | known, not re-tested |
| Name entry for a new member, pencil on OK | Hold Y, press B | ★ The member is saved and the game goes back to the members list instead of on to the course map. `$81E202` / `$88C5BA` | new, verified on US; same code in EU and JP |
| Japan only, nothing calls it (`$88F218`) | Hold Select + X | ★ Resets the debug settings kept in the save file (see below) | new, code only |

How the hunt was done: a raw sweep of all three carts for a pad read followed by a test of two or more buttons found
only the soft reset and the orphaned Select + X (every other multi-button mask is an "any of these" test), and a
second sweep for runs of single-button tests (`tools/seqs.py`, the shape of the medal editor's X, X, R, A, Y) found
the medal editor, the Y + B above, and menu and debug-menu handlers, but no other sequence. No table of buttons is
compared against the pad anywhere.

The rename needs only L **or** R held when a file is picked with A (`$81F2FB` tests `$0030`); L + R + A was the
version run.

## ★ Unlock codes

The game ORs the medals of all five files into six flags (`$81C7E8`; `$EAA9`–`$EAB3`, two higher in Japan): any,
silver or gold medal on every normal course, then the same for the extra courses. The title menu's MAP SELECT, SOUND
ROOM and DANCE SELECT, the extra courses and the 2-player extras all come from them. Two bytes make every flag 1:

| Effect | US / Europe | Japan | Status |
|---|---|---|---|
| Everything a full set of medals opens (both codes) | `6DAD-4761` `6DA7-4FA1` (`81C80E:80` `81C837:80`) | `6DCA-3FC4` `6DC3-3734` (`88ABC6:80` `88ABEF:80`) | new, verified on all three: all six flags 1 and the extra title items shown on a blank save |
| Every course open on the course map, King Dedede included | `6DEC-3DA1` (`81FBA3:80`) | `6D29-3437` (`88DF5B:80`) | new, verified on all three: a new member's map starts at DEDEDE |

![title with every item](img/unlock_title.png) ![course map at Dedede](img/unlock_map.png)

Nothing in the save is changed: the codes only change what the game works out from it, so taking them off restores
the real state. Whether a hole played under them saves medals normally was not checked.

## Switched-off flags

`tools/unset.py` lists flags that traced code tests and nothing in the ROM writes. In the US and European carts there
is one: ★ `$EDEF`, tested at `$80F1B5` just before a hole starts. It is the Japanese ANG-DIR debug flag left behind at
a new address; when set, the hole's opening music and the call after it are skipped. Japan: none beyond the debug
menu's own flags. Its only test runs as each title-screen demo starts (not in a played game). With Action Replay
`7EEDEF01` held in Mesen the demo's music request is skipped and the picture is the same frame for frame; the audio
itself was not checked (`tools/tests/angdir.lua`).

## ★ Japanese debug menu and map select, without a patch

The menu and the map select themselves are known; these codes are new. The Japanese cart keeps the menu at `$88F3C2`
and the map select at `$88E141`, and nothing calls either.

| Game Genie | Address:value | Effect |
|---|---|---|
| `A487-44D0` `E787-4400` `6687-4460` | `81B038:C2` `81B039:F3` `81B03A:88` | Start during play opens the debug menu instead of pausing (the pause call `JSL $83AE27` becomes `JSL $88F3C2`). L/R change page, Up/Down move, Left/Right change a value, Start leaves. In a two-player game the Start must come from the player whose turn it is |
| `0F3E-1F67` `3F3E-1FA7` | `80EDF6:41` `80EDF7:E1` | The course select becomes the map select and sound test (`JSL $88DFAD` becomes `JSL $88E141`) |
| Action Replay `7EED3D17` | RAM | Use with the debug menu: page 3 writes its TM SELECT value to the screen-layer register, and that value starts at 0 (a blank blue screen) because the loader below never runs |

Checked in Mesen on Kirby Bowl (Japan): all three menu pages open from a two-player game (`tools/tests/jp_debug.lua`;
page 3 with `$ED3D` set to `$17` once), and the map select opens from the two-player menu and starts ONE PLAYER MAP 1
(`tools/tests/jp_mapselect.lua`). Start closes the menu again (entered once, left once). The US and European carts have none of
this code or text.

![page 1](img/jp_debug1.png) ![page 2](img/jp_debug2.png) ![page 3](img/jp_debug3.png) ![map select](img/jp_mapselect.png)

### ★ The debug settings were kept in the save file

`$88F218` (no caller) loads thirteen settings from battery RAM `$701B2E`–`$701B48` into the flags the menu edits, and
`$88F356` (called when the menu closes) writes them back. Any value out of range, or Select + X held, resets them all:
JOY2 USE on, the rest off, FULLSHOTLEVEL `$3F`, TM SELECT `$17`.

| Flag (RAM) | Save | Read by the game? |
|---|---|---|
| JOY2 USE `$ED2B` | `$701B2E` | no |
| ABILITY `$ED2D`, FULLSHOT `$ED2F`, STOCKVITAL `$ED31`, MAPSELECT `$ED33`, TEE SET `$ED37`, ANGLE FREE `$ED41`, PROC OVER `$ED39`, FLIGHT REC. `$ED3F` | `$701B30`–`$701B48` | no: only the loader and saver touch them |
| ANG-DIR `$ED35` | `$701B40` | yes, `$80EDCB` |
| USER DEMO `$ED47` | `$701B3C` | yes, but it is the game's own "a demo is playing" flag |
| SLOWMOTION `$000A` | `$701B3E` | set by the soft reset too; its readers were not traced |
| FULLSHOTLEVEL `$ED3B`, TM SELECT `$ED3D` | `$701B44`, `$701B46` | by the menu |

Page 3's STOCK, SHOT and VITAL UPDOWN edit lives `$D7F6`, the shot counter `$D9B4` and tomatoes `$D7F2` directly.
What the live flags change on screen was not tested.

## Game Genie codes

Each code changes one ROM byte. "Verified" means run in Mesen in a one-player game on that cart
(`tools/tests/codes.lua`), with the copy-protection result `$3798` still 0. "Ported" means the same instruction was
found at the Japanese address but the code was not run.

| Effect | US / Europe | Japan | Status |
|---|---|---|---|
| ★ No life lost when the tomatoes run out | `C2E5-4F64` (`80F876:AD`) | `C264-4D01` (`818821:AD`) | new, verified on all three |
| ★ The shot counter never goes up | `82AD-14AF` (`80C50B:BD`) | `82AC-4D0D` (`80C0A1:BD`) | new, verified on all three (two shots). From the code, not played: a finished hole is then stored as 0 shots and never counts as a hole-in-one |
| Start with 5 / 7 / 9 lives | `D0A9-4F6D` `D1A9-4F6D` `D6A9-4F6D` (official) | ★ `D083-37D4` `D183-37D4` `D683-37D4` | Japan new; all three verified in Japan, 9 lives on all three carts |
| Infinite tomatoes | `82CF-4D6E` (official) | ★ `82CB-CD63` (`83AA92:BD`) | Japan new, verified |
| Never gain tomatoes | `82CD-4D0E` (official) | ★ `82C6-CD03` (`83AA81:BD`) | Japan new, verified; the official code too. Both also stop the refill to 4 after a lost life |
| No life lost out of bounds | `82E2-4DD4` (official) | ★ `C265-44A1` (`81887B:AD`) | Japan ported, not run: a scripted shot never left the course |
| Start with 1 / 2 / 3 tomatoes ("strawberries" in the official list) | `DFAD-1F0D` `D4AD-1F0D` `D7AD-1F0D` (official) | ★ `DF8B-44A7` `D48B-44A7` `D78B-44A7` | Japan new; all three verified in Japan, 1 tomato on the US cart |

The official codes are for the US cart; the European cart has the same bytes at the same addresses, and the three
run there (9 lives, tomatoes-out, shot counter) worked. The lives value is one less than the lives shown.

RAM, for Action Replay users (`jp` is two higher): lives `$7ED7F4`, tomatoes `$7ED7F0`, shot counter `$7ED82A`
(starts at 1), course picked on the map `$7ED7BE` (0-based; 8 is the Dedede fight), highest course on the map
`$7ED7BC`; from code only, the course and hole being played are `$7E6A5A` and `$7E6A5E` (0-based, doubled copies
at `$6A5C` and `$6A60`).

## ★ Abilities

Ability numbers, read from the ten ability demos in DEMO PLAY (demos 10–19, the last two rows of the demo menu):
1 Stone, 2 Parasol, 3 Fireball, 4 Needle, 5 Tornado, 6 Wheel, 7 Freeze, 8 Hi-Jump, 9 Spark, 10 UFO. The current
player's ability is `$D85A,X` (and `$D9C8`); the game hangs on purpose (`$80C843`) on anything from `$16` up.
Writing the number into RAM does not work as a cheat: Kirby and the icon stay plain, because the ability's graphics
are only loaded when an enemy gives it.

When Kirby hits an enemy, `$828A4F` copies the enemy's ability (`$531C,X`) to `$D9C4`; 0 means none. Three bytes
there make every enemy give one chosen ability. Same address in all three carts:

| Ability | Game Genie (all carts) |
|---|---|
| Stone / Parasol / Fireball / Needle / Tornado | `CB60-C7AC` `DD69-CD0C` plus `DF69-CDDC` / `D469-CDDC` / `D769-CDDC` / `D069-CDDC` / `D969-CDDC` |
| Wheel / Freeze / Hi-Jump / Spark / UFO | `CB60-C7AC` `DD69-CD0C` plus `D169-CDDC` / `D569-CDDC` / `D669-CDDC` / `DB69-CDDC` / `DC69-CDDC` |

Needle was run on all three carts through the Stone demo (its recorded shot hits an enemy): Kirby got Needle and the
HUD showed it (`tools/tests/ability.lua`). The other nine are the same code with another number, not run.

![Needle from the Stone demo's enemy](img/ability_needle.png)

★ Ability `$0B` is not an ability: an enemy carrying it starts a roulette (`$828DD2`) that steps the pending ability
through 0–10 every three frames, flipping the HUD icon. With the three-byte code set to `$0B`, the demo's hit
started it and it was still spinning when the demo ended. Whether a button stops it, and whether any enemy in the
game carries `$0B`, was not found; it may be what the unused Mix icon was for.

### Start on any hole

No code is needed: the unlock codes add MAP SELECT to the title menu, and it offers COURSE (normal or extra),
COURSE NUMBER and HOLE NUMBER (checked in Mesen on the US cart).

## ★ IPS patches

In `patches/`, made by `tools/make_ips.py`, which checks each against its ROMs. They change the same bytes as the codes
above and leave the protection checksum alone. Each was booted in Mesen once.

| Patch | For | Does |
|---|---|---|
| `kdc_unlock_all.ips` | Kirby's Dream Course (USA), (Europe), Switch Online | Every medal unlock and every course open |
| `kirbybowl_unlock_all.ips` | Kirby Bowl (Japan), Switch Online | The same |
| `kirbybowl_debug.ips` | Kirby Bowl (Japan), Switch Online | Start opens the debug menu; the course select is the map select and sound test |

## Copy protection and codes

The game sums `$808117`–`$80814A` against the word at `$81801A` and keeps the result in `$3798`; anything but 0
switches on the known crippling effects. No code above touches those bytes, and `$3798` read 0 in every run. The
second checksum that guards the first was not located.

## Medal editor (known) and how it is gated

`$81EA36` / near `$88CE00`. The sequence is only watched while (`$81EB7B`) the cursor is on file 5, file 5 exists and
the save is not marked `$9999`. Y, B, A, X step the medal of courses 1–4 (5–8 with L held) and recompute that block's
checksum; Up/Down add to the courses-cleared word (`$700018` / `$700008`) and do **not** recompute anything. Why only
the US and European saves are reported to be erased by that was not worked out.

## ★ Controller 2 in the King Dedede fight

During the fight an invisible object that times Dedede's minions (`$878A2C`; `$899EF6` is the same test in Japan)
checks controller 2 every frame: a new press of X flips its field `$5B1C`. In Mesen the flag does flip on each press,
but in about 1,700 frames of play nothing else in RAM changed and nothing read the flag: a leftover switch with
nothing behind it. Later phases of the fight and a won fight were not covered. The fight was reached by writing 8 to `$D7BC` and
`$D7BE` and 16 to `$D7C0` on the course map of a save that already had a member; the same writes on a blank save
did not start it, so no helper for it is kept.

## Switch Online dumps

Both differ from the original carts only in 76 runs of palette data (`$98D4C8`–`$98E7FD` in the US cart; colours
only) and the header checksum.

## Tools

Python 3. `MESEN` = a portable Mesen 2 `Mesen.exe`, `SCRATCH` = a scratch folder; ROMs go in `roms/`.

- `tools/disasm.py rom outdir` traced disassembly; `tools/lin.py rom ADDR [n]` linear listing for table-called code
- `tools/refs.py rom LO-HI` every instruction touching a RAM address; `tools/combos.py rom` button-combination sweep;
  `tools/seqs.py rom` button-sequence sweep; `tools/unset.py ver rom` flags tested but never set
- `tools/port.py ADDR…` finds a US code address in the other carts; `tools/gg.py` Game Genie encode/decode
- `tools/make_ips.py` writes and checks the patches in `patches/`
- `tools/emu/run.sh script.lua [us|eu|jp]` runs a test headless from a blank save; `tools/emu/lib.lua` has the menu
  walks (`to_game1p`, `to_game2p`); `tools/tests/*.lua` are the checks above
