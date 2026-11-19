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
the real state. ★ From the code (not played): a course finished under them saves its medal the normal way
(`$81C6A5`, only if better than the one kept), but the member's progress (`$700010,X`) only moves on when the course
finished is the next one in order (`$81C6BC`). A member can win medals on courses ahead of its progress without
opening them for real.

## Switched-off flags

`tools/unset.py` lists flags that traced code tests and nothing in the ROM writes. In the US and European carts there
is one: ★ `$EDEF`, tested at `$80F1B5` as a demo starts. It is the Japanese ANG-DIR debug flag (`$ED35` there, tested
at `$80EDCB`) left behind at a new address. When it is set the game does not start the task that draws the controller
picture (`$849426`, which lights each button the demo presses) and does not load its graphics. Japan: none beyond the
debug menu's own flags.

★ Action Replay `7EEDEF01` (US / Europe): the demos in DEMO PLAY run without the controller picture. Run in Mesen on
the US and European carts with the Stone demo (`tools/tests/angdir.lua`); left without the flag, right with it. Nothing
else on screen changed. The title-screen
demos never show the controller, so nothing changes there. The Japanese flag was not run.

![controller picture gone](img/angdir.png)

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
★ **VITAL SUPER**, which the saved prior art leaves unexplained, is the one-player row for tomatoes. In a one-player
game VITAL UPDOWN (`$88FC2D`) and VITAL SUPER (`$88FC8C`) both set `$D7F2` anywhere from 0 to 1000. In a
two-player game VITAL SUPER shows dashes and VITAL UPDOWN instead splits twelve tomatoes between the players (player 1
gets 1–11, player 2 the rest, `$D7F4`). Run in Mesen in a one-player game (`tools/tests/jp_vital.lua`): VITAL SUPER
took the count from 4 to 14 and VITAL UPDOWN from 4 to 10. The HUD draws at most four, so the extra ones do not
show, and what they do in play was not tested.

![VITAL SUPER at 14](img/jp_vital_super.png)

★ **The other flags do nothing in play.** With every flag the menu edits and SLOWMOTION held at 1 from power-on, a
one-player game started and a shot played (`tools/tests/jp_flags.lua`), no instruction read any of them. The only
reads were the power-on RAM sweep at `$808013` and `$808156`; the tomato count, watched as a control, was read seven
times. ANG-DIR is read only when a demo starts (above), which this run did not cover.

## Game Genie codes

Each code changes one ROM byte. "Verified" means run in Mesen in a one-player game on that cart
(`tools/tests/codes.lua`), with the copy-protection result `$3798` still 0. The Japanese ports are the same instruction found
at the Japanese address.

| Effect | US / Europe | Japan | Status |
|---|---|---|---|
| ★ No life lost when the tomatoes run out | `C2E5-4F64` (`80F876:AD`) | `C264-4D01` (`818821:AD`) | new, verified on all three |
| ★ The shot counter never goes up | `82AD-14AF` (`80C50B:BD`) | `82AC-4D0D` (`80C0A1:BD`) | new, verified on all three (two shots). From the code, not played: a finished hole is then stored as 0 shots and never counts as a hole-in-one |
| Start with 5 / 7 / 9 lives | `D0A9-4F6D` `D1A9-4F6D` `D6A9-4F6D` (official) | ★ `D083-37D4` `D183-37D4` `D683-37D4` | Japan new; all three verified in Japan, 9 lives on all three carts |
| Infinite tomatoes | `82CF-4D6E` (official) | ★ `82CB-CD63` (`83AA92:BD`) | Japan new, verified |
| Never gain tomatoes | `82CD-4D0E` (official) | ★ `82C6-CD03` (`83AA81:BD`) | Japan new, verified; the official code too. Both also stop the refill to 4 after a lost life |
| No life lost out of bounds | `82E2-4DD4` (official, `80F8D0:BD`) | ★ `C265-44A1` (`81887B:AD`) | Japan new, verified: a fly shot off the first hole cost a life on the plain cart and none with the code (`tools/tests/oob.lua`) |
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

All ten were run on all three carts through the Stone demo (its recorded shot hits an enemy): Kirby got the chosen
ability each time and the HUD showed it (`tools/tests/ability.lua`).

![Needle from the Stone demo's enemy](img/ability_needle.png)

### The ability roulette

Ability `$0B` is not an ability: an enemy carrying it starts a roulette (`$828DD2`). The pending ability steps through
none, Stone … UFO every three frames with a tick (sound `$43`, named MIX in the Japanese sound test) and the HUD icon
flips with it. A on the current player's pad stops it on the ability showing; left alone it stops by itself after
100 steps (300 frames), one step past where it started. Stopping on "none" gives nothing.

The table at `$82B6EB` gives each enemy type (`$40`–`$57`) its ability, and only type `$57` carries `$0B`. It is part
of the normal game: the roulette ran in an unchanged two-player game during the coverage runs below. What is new is
how it works and the code: ★ `CB60-C7AC` `DD69-CD0C` `D869-CDDC` (`828A50:0B`) makes every enemy start
the roulette, in all three carts.

Run on all three carts in a played one-player game (`tools/tests/roulette.lua`): hands off, it ran 300 frames and
ended on Stone; with A pressed 40 frames in it stopped at once on Parasol and the HUD showed Parasol.

![Parasol from the roulette](img/roulette.png)

Ability values `$0C`–`$15` are not abilities either: `$80C840` treats `$0E` and `$10` as two special states of
Kirby and ignores the rest. ★ On screen they are HUD pictures: the table at `$849E07` uses `$00`–`$0B` for the ability
icons and `$0C`–`$17` for Kirby faces. Run through the Stone demo with each value from `$0C` to `$15`
(`tools/tests/ability.lua`): Kirby stayed plain, nothing hung, and the HUD showed a different face for each one
(`$12` the same face as `$0C`).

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

The game sums the words at `$808117`–`$80814B` (Japan `$808119`–`$80814D`: the battery RAM mirror test and the
region test of the boot) against the word at `$81801A` and keeps the result in `$3798`; anything but 0 switches on the
known crippling effects. It is redone at `$81BED1` and `$83B5D4` (Japan `$81C78F`, `$83B48F`). No code above touches
those bytes, and `$3798` read 0 in every run.

★ The second check is at `$878000`, the same address in all three carts. If `$3798` is not 0, or the words at
`$818000`–`$81801A` (the first check's own code and the low byte of its constant) do not add up to the word at
`$878039` (US `$A164`, Europe `$8164`, Japan `$A366`; recomputed and matching), it clears all 8 KB of battery RAM and
hangs. Its one caller is `JSL $878000` at `$85BCDF` (Japan `$85C776`), in an object handler at `$85BC6C`. In the
coverage runs it ran during the title-menu run, which played courses from MAP SELECT; which screen spawns that object
was not traced. Nothing guards the second check. From the code; the failing path was not run.

## Medal editor (known) and how it is gated

`$81EA36` / near `$88CE00`. The sequence is only watched while (`$81EB7B`) the cursor is on file 5, file 5 exists and
the save is not marked `$9999`. Y, B, A, X step the medal of courses 1–4 (5–8 with L held) and recompute that block's
checksum; Up/Down add to file 5's first word (`$700018` / `$700008`; `$9999` there means "no file") and do **not** recompute
anything.

★ That is why Up/Down erase the file on the US and European carts only: their file checksum (`$81C4B7`) adds in that
word, and the Japanese one (`$88A878`) does not. The next time the game starts, the checksum no longer matches and the
file is cleared. Run in Mesen (`tools/tests/medal_erase.lua`): a new file 1 with 1 added to its word in battery RAM
was gone after a reset on the US and European carts (word back to `$9999`), and still there on the Japanese cart and
on a US cart reset without the change.

## ★ Controller 2 in the King Dedede fight

During the fight an invisible object that times Dedede's minions (`$878A2C`; `$899EF6` is the same test in Japan)
checks controller 2 every frame: a new press of X flips its field `$5B1C`. In Mesen the flag does flip on each press,
but in about 1,700 frames of play nothing else in RAM changed and nothing read the flag: a leftover switch with
nothing behind it. Later phases of the fight and a won fight were not covered. The fight was reached by writing 8 to `$D7BC` and
`$D7BE` and 16 to `$D7C0` on the course map of a save that already had a member; the same writes on a blank save
did not start it, so no helper for it is kept.

## ★ Routines nothing reaches

`tools/orphans.py` lists traced routines that no reached code calls, no pointer names, and that never ran in the
coverage runs of the US cart (`tools/emu/cov.lua`):
- random pad from the title, from the title with everything unlocked, from a one-player and a two-player game, and
  the attract demos left alone (60,000 frames each);
- three runs from the course map with everything unlocked;
- DEMO PLAY, MAP SELECT, SOUND ROOM and DANCE SELECT in turn;
- every normal and extra course 1–8 started from MAP SELECT and played with random input.

The two title runs went to a black screen early, and the three course-map runs added 46 code bytes between them (they
never got past the first course). The menu run added 8,687 code bytes and the course run 7,245; together they took six
DEMO PLAY pieces off the list and nothing else. 67 pieces are left; most are the tracer misreading code that follows
data. The ones that are real, from the code only (no call or jump to them anywhere in the ROM, and no pointer in their
bank):

| Address (US / Europe; Japan) | What it is |
|---|---|
| `$83B190`, `$83B1A1`, `$83B1B2` (`$83B017`, `$83B028`, `$83B039`) | A three-digit number drawn in sprites at the top left (`$83B190`) or top right (`$83B1A1`) of the screen, value in A. No caller in any cart: a debug read-out (wired up below) |
| `$82F302` (`$82C688`) | Fills some twenty of the shot's working values with `$9999`, the game's "nothing here" marker. No caller |
| `$80F79F` (`$81874A`) | Copies the shot's working values back into the current player's slots. No caller |
| `$808EDD` | Builds a list of the numbers 0 to A−1 in random order at `$379A`. No caller |

Not covered by the runs: the King Dedede fight, the endings and staff roll (never attempted), DANCE SELECT (it asks for
a member first, and the run stopped at the name entry), and most of the SOUND ROOM (the random pad barely moved its
numbers). A routine used only there would still be listed. Nothing like the prototype's tile viewer turned up.

★ **The read-out works.** With the in-play frame routine's `JSL $808866` (`$808F8F`) pointed at a stub in free ROM that
calls `$83B190` and `$83B1A1` (saving the direct-page words they use), it draws a white three-digit number at each top
corner every frame through a played shot (`tools/tests/orphan_num.lua`, US cart). The test shows the shot counter's RAM
word `$D82A` on the left (one more than the HUD's SHOT) and lives `$D7F4` on the right. What it was meant to show is not
known; none of the Japanese debug code calls it.

![read-out at both top corners](img/readout.png)

**Japanese cart.** The same kinds of run (one- and two-player, attract demos, title with everything unlocked, course
map, the title menus) leave 112 pieces. The ones read were tracer noise: branch targets and fall-throughs of code the
tracer lost, and one normal screen (`$87DBD3`, called from `$80ED8E`, read as data). Beyond the known debug menu and
map select nothing new was found, but the list was not fully sorted: `$809DB3`, `$88DFFD`, `$88D76A`, `$85B473`,
`$88E09C`, `$82E361` and `$80CD59` have no raw reference and were not looked at.

## ★ Sounds

Read from the code, not run. Sound effects are requested through `$80B542` (Japan `$80B721`) with a number from `$01`
to `$7D`; music through `$80B4AC` (`$80B68B`) with `$7E` and up. The SOUND ROOM passes its number straight to the
same routines, so it can play every effect and every track; nothing is hidden from it.

Five effects have no request anywhere that was found, in any cart: no load before a call, no entry in the sound
tables that were identified, and none in the bank `$87` scripts. Names are from the Japanese sound test's table
(`$88E818`):

| Effect | Name |
|---|---|
| `$0A` | BUTUKAR2 |
| `$12` | DE TOBI |
| `$56` | SELECT STOP |
| `$5D`, `$5E` | SPIN Y, SPIN Y2 |

A table or computed number that was missed is not ruled out. The unused title jingle (track `$81`, BYOON in Japan)
is known; in the US and European carts no request for it was found, while the Japanese cart has one at `$889D18`.
The Japanese cart has 34 tracks, the others 33
(Japan's OPENING DEMO, `$83`, is missing, so later numbers are one lower); the other 33 are byte for byte the same.

Track names in the Japanese sound test, by number: `7E` MUON, `7F` MEDAL, `80` EPILOGUE, `81` BYOON, `82` TITLE,
`83` OPENING DEMO, `84` PRESENT FOR YOU, `85` YAMAYAMA, `86` ISHIKAWA, `87` DAMEDAME, `88` SAWAYAKA, `89` NIGIYAKA,
`8A` NORMAL, `8B` WHITE, `8C` SAIGO, `8D` YUMEYUME, `8E` CDANCE, `8F` CONTINUE, `90` OB, `91` OB2, `92` SCORE,
`93` NEXT HOLE, `94` EYECATCH, `95` NAME, `96` COURSE 1P, `97` COURSE 2P, `98` CUPIN, `99` CUPONE, `9A` GAME 0,
`9B` BOSS DEDEDE, `9C` BOSS KITA, `9D` BOSS DETA, `9E` BOSS BKHT, `9F` GAME OVER.

## ★ Leftover screens, text and graphics

- **The debug map select screen is still in the US and European carts.** Its tilemap (US `$949CFF`, Europe
  `$949F64`) and its tile graphics (US `$94EBAB`, Europe `$94EF59`) unpack to exactly the bytes the Japanese cart
  loads for its map select (`$96CA01`, `$979278`): MAP SELECT, CLASS, HOLE NUM, SOUND TEST, SOUND, MUSIC, VOLUME.
  Its palette is there too (US `$98CDA4`, the Japanese `$988FB8`). The code that used them is gone and no pointer to
  any of the three was found. Shown on a US cart in Mesen (`tools/tests/us_mapsel.lua`): a stub in free ROM, called in
  place of the course select, repeats the Japanese map select's first lines with the US cart's own routines (screen
  mode 10, font, unpack and send the two blocks, palette, fade in). It only loads the screen: there is no cursor and
  no values, since the code that drew them is not in the cart.

  ![the leftover screen on a US cart](img/us_mapsel.png)
- **An unused HUD face.** The HUD's Kirby faces (twelve `$200`-byte slots at `$8CB478`; the same in the Japanese cart
  at `$8EB478`) include one that nothing loads: slot 1, `$8CB678`, Kirby frowning with a round open mouth. Picture
  value `$12` was probably meant for it, but its entry points at the same list as `$0C` (slot 0), and no list anywhere
  loads slot 1. Found by a sweep of every graphics loader and DMA list. Put on the HUD in Mesen by writing it over
  player 1's picture (`tools/tests/hud_face.lua`).

  ![the twelve faces, slot 1 second](img/hud_faces.png) ![slot 1 on the HUD](img/hud_face.png)
- The Mix icon (`$8CE278`) is the known one. From the code: the HUD table has an entry for ability `$0B`, but the
  roulette only ever stores 0–10, so the icon is never drawn.
- Four more frames of a background tile animation sit after the four that are used (US `$94DE28`, Japan `$97818E`,
  `$180` bytes, no pointer). What they show is not clear.

The text and data below were read from the data, not shown in an emulator.

- **Japanese cart, a "closed" notice.** `$83BBEC` holds a message saying the place is closed for refurbishment and
  to please come again. It belongs to a menu entry at `$83B7D9`, straight after the MAP SELECT entry, and nothing
  points at that entry. Not in the other carts.
- **Japanese cart, draft medal messages.** After the six medal messages in use (table `$84F05E`), `$84F383`–`$84F4E5`
  holds more with no pointer: one about watching Kirby's dances, and one saying gold medals on every course make
  EXTRA playable in MAP SELECT.
- **Japanese cart, spare course data.** Bank `$A5` has a second copy of 32 course headers (MAP00–MAP37, `$A5F347`)
  and their data, the same bytes as the ones in use; the course tables never point there.

## Regional differences found on the way

- Pause menu: Japan's second entry is "give up"; the US cart shows COURSE SELECT SCREEN in both places (`$83AFE4`,
  `$83B01B`). The US text is all capitals, the European mixed case.
- Staff roll data: the US and European carts add a SPECIAL THANKS page (JIM WORNELL, DAN OWSEN).
- Europe against US, beyond the header: the PAL/NTSC branch in the boot check (`$80813B`), re-timed scripts in bank
  `$83`, a longer boot warning screen, and ★ a camera speed limit raised from 4 to 5 (`$80BA75`, `$80BA7A`, `$80BAA4`,
  `$80BAA9`). `$80BA55` moves the camera (`$38AC`/`$38AE`, the scroll) toward its target by an eighth of the distance
  plus one, at most 4 pixels a frame on each axis; Europe allows 5. 5 at 50 Hz is close to 4 at 60 Hz, which is
  probably why (a guess). From the code.

## Switch Online dumps

Both differ from the original carts only in 76 runs of palette data (`$98D4C8`–`$98E7FD` in the US cart; colours
only) and the header checksum.

## Tools

Python 3. `MESEN` = a portable Mesen 2 `Mesen.exe`, `SCRATCH` = a scratch folder; ROMs go in `roms/`.

- `tools/disasm.py rom outdir` traced disassembly; `tools/lin.py rom ADDR [n]` linear listing for table-called code
- `tools/refs.py rom LO-HI` every instruction touching a RAM address; `tools/combos.py rom` button-combination sweep;
  `tools/seqs.py rom` button-sequence sweep; `tools/unset.py ver rom` flags tested but never set
- `tools/port.py ADDR…` finds a US code address in the other carts; `tools/gg.py` Game Genie encode/decode
- `tools/orphans.py rom disasmdir [cov.cdl…]` routines nothing reaches; `tools/emu/cov.lua` makes the coverage logs
- `tools/make_ips.py` writes and checks the patches in `patches/`
- `tools/emu/run.sh script.lua [us|eu|jp|tee]` runs a test headless from a blank save; `tools/emu/lib.lua` has the menu
  walks (`to_game1p`, `to_game2p`) and a savestate shot search (`shot_search`); `tools/tests/*.lua` are the checks above
