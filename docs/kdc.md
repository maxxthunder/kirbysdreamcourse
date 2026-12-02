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
| `A487-44D0` `E787-4400` `6687-4460` | `81B038:C2` `81B039:F3` `81B03A:88` | Start during play opens the debug menu instead of pausing (the pause call `JSL $83AE27` becomes `JSL $88F3C2`). L/R change page, Up/Down move, Left/Right change a value (★ by 1; holding Y, B, A or X makes the step 10, 100, 1000 or 10000, or `$10`, `$100`, `$1000`, `$1000` on hex values: table `$88F563`), Start leaves. In a two-player game the Start must come from the player whose turn it is |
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
| ABILITY `$ED2D`, FULLSHOT `$ED2F`, STOCKVITAL `$ED31`, MAPSELECT `$ED33`, TEE SET `$ED37`, ANGLE FREE `$ED41`, PROC OVER `$ED39` | `$701B30`–`$701B46` | no: only the loader and saver touch them (★ also checked for indexed, long and battery-copy reads in all three carts) |
| FLIGHT REC. `$ED3F` | `$701B48` | ★ yes, through the battery copy, but only by uncalled code: a recorder for user demos (below) |
| ANG-DIR `$ED35` | `$701B40` | yes, `$80EDCB` |
| USER DEMO `$ED47` | `$701B3C` | ★ by the uncalled demo start `$81D7C9` (play the user's recording) and at `$80F344`/`$80F364` (not traced) |
| SLOWMOTION `$000A` | `$701B3E` | set by the soft reset too; its readers were not traced |
| FULLSHOTLEVEL `$ED3B`, TM SELECT `$ED3D` | `$701B44`, `$701B46` | by the menu |

★ **FLIGHT REC. records a demo.** `$81D65C`–`$81D80D` in Kirby Bowl is an older twin of the demo player with a
recorder, and nothing calls it. With `$701B48` set, `$81D65C` saves the 20 start words (course, hole, lives,
tomatoes ...) to battery RAM `$70:2000`, `$81D724` adds a (frames, buttons) pair each time the pad changes, and
`$81D695` ends the list; `$81D7C9` then plays it back when USER DEMO is on, or else picks a built-in demo from an older
table (`$89B549`). Two things show it was left behind: its list of start words still has the US-layout addresses
(`$6A58`/`$6A5A`/`$6A5E`, from before Japan's course words moved up by 2), and the cart's 8 KB of battery RAM mirrors
`$70:2000` onto `$70:0000`, so a recording overwrites the member files (it was made for a board with more RAM). The US
and European carts have only the player. Wired up in Mesen (`tools/tests/sv_flightrec.lua`: a frame hook, a hole-start
hook and the demo start pointed at `$81D7C9`), a two-player shot was recorded; with the four stale bytes fixed
(`FIX=1`) the replay matched the shot frame for frame, and without the fix it played on the wrong course.

![the recorded shot; its replay, with the demo controller; the replay without the fix](img/flightrec_jp.png)

★ **`patches/kirbybowl_flightrec.ips` makes it work** (with `kirbybowl_debug.ips` for the menu; the two share no bytes).
It hooks the recorder into the frame routine and the hole start, fixes the stale words, and records into work RAM
(`$7F:E000`–`$7F:F7FF`, which nothing else uses and the boot never clears) instead of the save. It keeps one recording per
hole, so a 2P turn change doesn't restart it, reads USER DEMO from its saved copy so it survives the reset, and plays
the buffer only when its mark word (`$4652` at `$7F:F800`) is there, so power-on garbage never plays. To use it: turn
FLIGHT REC. and USER DEMO on (debug menu page 2), play a hole, soft-reset, and leave the title alone; the first idle
plays the intro, the next one your recording. In Mesen (`tools/tests/kp_flightrec.lua`) a 2P shot was recorded and
replayed sample for sample, the save's 8 KB were unchanged byte for byte, and with nothing recorded the title played
its own demo (`kp_fr_nomark.lua`). The recording lasts until power-off.

![a recorded 2P shot (top) and its replay as the title's demo (bottom), with the patch](img/jp_flightrec_patch.png)

Page 3's STOCK, SHOT and VITAL UPDOWN edit lives `$D7F6`, the shot counter `$D9B4` and tomatoes `$D7F2` directly.
★ **VITAL SUPER**, which the saved prior art leaves unexplained, is the one-player row for tomatoes. In a one-player
game VITAL UPDOWN (`$88FC2D`) and VITAL SUPER (`$88FC8C`) both set `$D7F2` anywhere from 0 to 1000. In a
two-player game VITAL SUPER shows dashes and VITAL UPDOWN instead splits twelve tomatoes between the players (player 1
gets 1–11, player 2 the rest, `$D7F4`). Run in Mesen in a one-player game (`tools/tests/jp_vital.lua`): VITAL SUPER
took the count from 4 to 14 and VITAL UPDOWN from 4 to 10. The HUD draws at most four, so the extra ones do not
show. ★ They do count in play: on the US cart with the count set to 9 (`tools/tests/tomato.lua`), each shot took one,
the ninth shot emptied them and cost a life, and the count went back to 4.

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
| ★ Low gravity: fly shots go higher and stay up longer | `3D21-3704` (`80DB6D:E0`) | `3D24-340F` (`80D729:E0`) | new, verified on all three: the same fly shot topped at 1.64 instead of 1.01 and stayed up 377 frames instead of 203. The gravity word is also read by some objects and the UFO landing |
| ★ High gravity | `6D21-3704` (`80DB6D:80`) | `6D24-340F` (`80D729:80`) | new, verified on US and Japan: top 0.69, 95 frames in the air |
| ★ Super bounce (the shot still ends) | `5D2F-1D67` (`80DD12:70`) | `5D2A-4764` (`80D8CE:70`) | new, verified on all three: 413 frames in the air instead of 203 |
| ★ Near-endless bounce | `5E2F-1D67` (`80DD12:7F`) | `5E2A-4764` (`80D8CE:7F`) | new, verified on US: bounced for about 40 seconds |
| ★ No bounce: the ball stops dead where it lands | `EE2E-4707` (`80DCFD:FF`) | `EE28-4404` (`80D8B9:FF`) | new, verified on all three |
| ★ No rolling friction: a ground ball never stops (both codes) | `6D6A-CF61` + `6D67-3701` (`818AC6:80`, `818B3D:80`) | `6DB6-3FD0` + `6DBE-34A0` (`819384:80`, `8193FB:80`) | new, verified on all three: still rolling after 700 frames, so the shot never ends by itself |
| ★ Max power on every shot, wherever the gauge stops | `7AA3-CFA0` (`81C2E7:3C`) | `73AB-CFD1` (`81CA94:3E`) | new, verified on all three: the power lookup reads the gauge's maximum instead of its position |
| ★ Keep your copy ability when a life is lost | `C2EA-3D0D` (`80F3C1:AD`) | `C23A-34A7` (`80EFCB:AD`) | new, verified on US and Japan (`tools/tests/gg_ability.lua`). The ability already survives being used; only a lost life clears it |
| ★ No life lost in the King Dedede fight | `3C3A-4F23` (`87E8C7:EA`) | `3CA3-4441` (`89C8E8:EA`) | new, verified on all three: the fight's own life loss (`$87E8C4`) kept 2 lives (`tools/tests/pr2_lives.lua`). With the two codes above that is every life loss in the game. A separate event in the fight (`$8788C2`) still empties the lives and ends it |
| ★ Retry the hole: the 1P pause menu's COURSE SELECT SCREEN restarts the hole (all four codes) | `8CEE-1D0D` `60EE-1D6D` `6DEE-1FDD` `0BEE-1F0D` (`80F1F1:BA 80F1F2:84 80F1F4:80 80F1F5:49`) | `8A3D-CDA7` `603D-CFD7` `6D3D-CF67` `093D-CFA7` (`80EE03:BC 80EE04:84 80EE06:80 80EE07:45`) | new, verified on US and Japan (`tools/tests/pr2_retry.lua`): back on the tee of the same hole, shot 1, enemies reset; lives and tomatoes stay as they were, earlier holes keep their scores. The option's return (`$80F1F0`) skips the lives reset and the course map and goes to the course start (`$80F23F`). The course's play count in the save goes up each retry; from the code, a 2P give-up restarts the hole too |
| ★ UFO fuel never runs down | `C228-440B` (`82D4B9:AD`) | `C221-C406` (`82D269:AD`) | new; on US the fuel `$D762` (615 frames) stopped counting, but the UFO still came down on contact, so a longer flight was not shown |

The new physics codes were run with `tools/tests/gg_phys.lua` (one shot from a savestate, with and without).
A one-byte "bigger cup" (`82ADBC:80`, skipping the cup's centre test) made no difference, and none was found for
holing out from anywhere.

![the tee after a lost life: as is, and with the keep-ability code](img/gg_keep_ability.png)

![retry the hole: the pause menu, and back on the tee of hole 3](img/retry_hole.png)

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

### ★ What each ability does

Read from the code, the main numbers traced in Mesen with each ability given by the every-enemy code and used on a
rolling ball on US hole 1-1 (`tools/tests/ab_phys.lua`). B uses the ability once per pickup (`$82C875`, Japan `$82C62E`),
only while the ball moves. On use, `$82C90A` runs the ability's start routine; then each frame `$82CDE8` (in the air)
or `$82D572` (on the ground). Every ability but Freeze clears the spin. Per-ability tables in bank `$80` (Japan has the
same bytes 1,092 lower, from `$80D729`): slope pull `$80DB6D`, gravity `$80DC1D`, rolling friction `$80DC49`, and which
terrain each ability ignores (`$80DD8B`–`$80DED1`). Speeds are in 1/65536 of a unit per frame; a plain ball has gravity
−64 and friction `0C00` (−12 per frame).

| Ability | Start (US) | What it does |
|---|---|---|
| Stone | `$82C921` | In the air: stops dead and drops (z `F800`), one small rebound on landing. On the ground: stops at once (friction `7800`, ten times the plain one). Ignores sand, jump strips and arrows |
| Parasol | `$82C965` | In the air: horizontal speed × 0.51, rises 24 a frame, then falls no faster than 448, Left/Right steer. Closes near the ground. Ground friction `4000` |
| Fireball | `$82C9D4` | A dash at 8000 along the aim (traced: 7999) with no gravity or friction for 20 frames, then 10 frames of braking by 256. A wall ends it with a hop |
| Needle | `$82CAA5` | Stops the ball and pins it to the ground (traced: 893 → 0); gravity −96, friction `2C00` |
| Tornado | `$82CB01` | Lifts the ball (+640) at speed 3000, gravity −32, low friction; airborne 42 frames, about 392 frames in all. On the ground Left/Right curve it; a wall gives four times the speed for 8 frames |
| Wheel | `$82CB77` | Speed 6000 (5000 on conveyors) with no friction (traced: 5999, held). A wall gives a hop and the ability ends on landing |
| Freeze | `$82CC0E` | Plain physics (traced −12 a frame); freezes enemies and water instead: Freeze, Stone and UFO do not sink in water (`$828681`) |
| Hi-Jump | `$82CC43` | A new launch at power `11A9`, steep (traced: up 4097, along 1909, 2 units higher, 337 frames in the air) |
| Spark | `$82CCAE` | Makes the spark field (object `$1B`); friction `0A00` (−10 a frame); the cup check has its own Spark path (`$828039`) |
| UFO | `$82CCE5` | Holds speed 1800 at a fixed height, Left/Right turn; fuel 615 frames (`$82CD28`). B drops it (z `FD00` for 60 frames). |

Japan's routines are the same bytes (Stone `$82C6DA` … UFO `$82CA9E`). ★ Two slips in all three carts, from the code: Needle in
the air (`$82CACF`) stores the ground's height into the fraction word `$D9F8` instead of `$D9FA`, and the UFO's height
test (`$82D257`) subtracts `$DA06` where its siblings use `$DA08`. Freeze's ground routine is a bare `RTL`. The rows for
values `$0B`–`$15` copy the plain ball's, except `$10` (one of the two special Kirby states), which is Stone-like.
The bank `$80` gravity word `$80DB6D` is also the plain ball's slope pull, so the low-gravity code changes both.

### ★ Random numbers

One routine, `$8087DD` (Japan `$8087DF`): a multiply of the byte `$7B` by `$79`, `$7B` stepped by `$6D` each call,
the state then rotated; it returns a byte. Boot and soft reset seed `$79` = `$0701`, `$7B` = `$0001` (`$80BF90`,
`$80BFD3`), so the first values are always `00 70 44 F0 F3 77 FA DC`. It steps only when called: no frame counter or
input stirs it, and in a played 1P game in Mesen most frames had no call at all (`tools/tests/rn_calls.lua`). The callers
seen were the star and particle bursts (`$84B119`, `$84B86D`) and the map screen (`$839338`); 31 call sites in all
(37 in Japan), mostly enemy and object movement in banks `$84`/`$85` and King Dedede (`$878A66`, `$879194`). Each
DEMO PLAY and title demo stores its own random state with the recording (restored by `$83DA41`), which is how the demos
replay exactly; the title picks its demos in turn, not at random.

★ **The ability roulette uses no random numbers:** it counts from the ability it started on, one step every 3 frames,
so the result is fixed by the frame A is pressed: (start + 1 + frames ÷ 3) mod 11. Four replays of the same shots
gave the same objects every 100 frames, with the state changed and with the routine frozen
(`tools/tests/rn_ctrl.lua`); those shots made no random call. No code was made: a frozen routine would likely hang
the loops that retry until they draw a free slot (`$83DBD1`, `$808F2F`).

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
| ★ `kdc_debug_mapselect.ips` | Kirby's Dream Course (USA) only | The Japanese debug map select and sound test, ported; the course select opens it (see below) |
| ★ `kdc_debug_mapselect_eu.ips` | Kirby's Dream Course (Europe) only | The same |
| ★ `kdc_wobble.ips` | Kirby's Dream Course (USA), (Europe), Switch Online | The uncalled ball wobble wired back in (see below) |
| ★ `kirbybowl_old2p.ips` | Kirby Bowl (Japan), Switch Online | The five older enemy layouts in their 2P holes (see "Holes, objects and demos") |
| ★ `kirbybowl_flightrec.ips` | Kirby Bowl (Japan), Switch Online | A working FLIGHT REC. demo recorder (see the debug settings); needs `kirbybowl_debug.ips` too |

### ★ The debug map select on the US and European carts

`tools/port_mapsel.py` ports the Japanese map select and sound test (`$88E141`–`$88F217`, code plus its sound name
lists) to the US cart. There is no room for it at its own addresses, so the ROM grows to 2 MB and the code goes to a
new bank `$A0` at the same offsets, which keeps its local jumps, jump tables and DMA list pointers valid. Then it
retargets 57 operands: the calls into banks `$80`/`$81` (each Japanese routine found in the US cart by its bytes), the
RAM that moved (course and hole words, tomatoes and the menu's start flag are 2 lower in the US cart; the two-player
flag is `$17FF` instead of `$182B`), its own data reads and DMA records in bank `$88`, the screen's graphics, tile map
and palette (the US cart's own leftover copies), and the exit to the course start (`$80F256`). The US cart has no
OPENING DEMO track, so that name is dropped from the music list and the limit drops by one. The course select call at
`$80F1E3` opens it, as the Japanese debug patch does.

Run in Mesen on the patched US cart (`tools/tests/us_mapsel_port.lua`): it opens from a two-player game's course
select, the cursor highlight follows the rows, CLASS and HOLE NUM change, SOUND names effect 5 (BOUND S) and A requests it,
MUSIC 4 is TITLE (the US track number), and Start began ONE PLAYER MAP 3, hole 2.

★ The European cart has every routine, RAM word and the palette at the US addresses; only the screen's tiles
(`$94EF59`) and tile map (`$949F64`) moved. `tools/port_mapsel.py --eu` makes `kdc_debug_mapselect_eu.ips`, and the
same test on the patched European cart did the same things. Both ported ROMs keep a valid header (LoROM, size byte
`$0B` for 2 MB, checksum and complement recomputed); they were run only in Mesen.

![the ported map select on a European cart, and the hole it started](img/eu_mapsel_port.png)

![the ported map select on a US cart](img/us_mapsel_port.png)

## Copy protection and codes

The game sums the words at `$808117`–`$80814B` (Japan `$808119`–`$80814D`: the battery RAM mirror test and the
region test of the boot) against the word at `$81801A` and keeps the result in `$3798`; anything but 0 switches on the
known crippling effects. It is redone at `$81BED1` and `$83B5D4` (Japan `$81C78F`, `$83B48F`). No code above touches
those bytes, and `$3798` read 0 in every run.

★ The second check is at `$878000`, the same address in all three carts. If `$3798` is not 0, or the words at
`$818000`–`$81801A` (the first check's own code and the low byte of its constant) do not add up to the word at
`$878039` (US `$A164`, Europe `$8164`, Japan `$A366`; recomputed and matching), it clears all 8 KB of battery RAM and
hangs. Nothing guards the second check.

Its one caller is `JSL $878000` at `$85BCDF` (Japan `$85C776`), in the handler of object type `$8E` (Japan `$91`):
Kirby rising onto the dance screen. When he arrives, the dance starts and the check runs, once per Kirby. The dance
screen (`$83BF57`, Japan `$83BD99`) comes after a cleared course (`$80F524` one player, `$80F549` two players) and from
DANCE SELECT (`$80F14A`). In the coverage runs it ran only through DANCE SELECT, since no run cleared a course.

Tripped on purpose in Mesen (`tools/tests/chk2.lua`): with the stored sum changed by one (`878039:65`), a member made
and a dance started from DANCE SELECT, the check took its failing path, battery RAM went from 6,092 non-zero bytes to
none, and the game hung on a garbled screen. Unchanged, the check ran, the save stayed, and the dance went back to the
title.

![unchanged; tripped; hung](img/chk2.png)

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
nothing behind it. The fight is reached by writing 8 to
`$D7BC` and `$D7BE` and 16 to `$D7C0` on the course map of a member loaded from the save; the same writes, or the
every-course-open code, on a new member only fly Kirby toward DEDEDE and stop there. `tools/emu/cov.lua` with
`MODE="dedede"` makes a member, resets, loads it and does the writes.

![the fight](img/dedede.png)

★ **Winning it** (`tools/tests/dedede.lua`): the fight sets Dedede's health `$ED2D` to 24 (`$87E6B4`). A hit takes
`$ED49` off it (`$878783`), and ★ after each shot `$87E7ED` goes to the win (`$87E86D`) once it is 0, and `$87E8B7`
starts the ending. With the health set to 0 in Mesen, the next shot won the fight and the ending played through to END.
Which of Dedede's behaviours runs is picked from his health ÷ 4 (`$878AFD`); starting at 16, 8 and 4 showed nothing
different in the first shots.

★ **What hurts him.** Only the ball itself, and only from the air. `$87EEEE` runs every frame after the ball physics
(from `$82C05A`) and checks the ball (`$D9F0`/`$D9F4`/`$D9F8`) against a box round Dedede (`$ED2F`/`$ED33`/`$ED37`). The
damage comes from the ball's height above the floor under it (`$87EF36`, table `$87EF88`), not from its power:

| Height above the floor | Damage | Hits from 24 |
|---|---|---|
| under `$4000` (rolling) | 0 | - |
| under `$10000` | 2 | 12 |
| under `$16000` | 4 | 6 |
| under `$1D000` | 6 | 4 |
| higher (only over a lower floor) | 8 | 3 |

The damage is halved when `$EAB9` is set (copied from the menu choice `$ED99`; from the code, not run). In Mesen
(`tools/tests/sd_dd.lua`, the ball placed on him at each height) the bands took 24 to 24, 22, 20 and 18. Played shots
(`tools/tests/sd_ddfly.lua`): a ground shot that ran into him did nothing (which is why the earlier search, all ground
shots, never found a hit), and all 15 fly shots tried came down on him for 6. So a fight takes four good fly shots.
Four hits in a row were not played: Dedede moved out of the way of the next shots. Controller 2's X was
pressed through these runs; nothing new.

![the fight; the ending after the win](img/dedede_win.png) ![a fly shot coming down on him: 6 off](img/dedede_hit.png)

## ★ Routines nothing reaches

`tools/orphans.py` lists traced routines that no reached code calls, no pointer names, and that never ran in the
coverage runs of the US cart (`tools/emu/cov.lua`):
- random pad from the title, from the title with everything unlocked, from a one-player and a two-player game, and
  the attract demos left alone (60,000 frames each);
- three runs from the course map with everything unlocked;
- DEMO PLAY, MAP SELECT, SOUND ROOM and DANCE SELECT in turn;
- every normal and extra course 1–8 started from MAP SELECT and played with random input;
- the King Dedede fight (two runs, then a won fight, three runs at lower health and a 40-shot search);
- a cleared course and both game-over answers (`tools/tests/clear.lua`, below);
- the ending, reached by pointing the course select call at it (below);
- the SOUND ROOM playing every effect `$01`–`$7D` and every track in turn;
- DANCE SELECT with a member saved (its dance list and dances).

The two title runs went to a black screen early, and the three course-map runs added 46 code bytes between them (they
never got past the first course). The menu run added 8,687 code bytes, the course run 7,245, DANCE SELECT 7,617, the
ending 1,161, the Dedede runs 155 and 426 (the first went to a black screen within the run), and the scripted sound room 2.
Together they took seven pieces off the list; the cleared course took two more (the score screen `$81FC45` and
`$80D712` under it). 64 pieces are left. The ones that are real, from the code only (no call or jump to them anywhere
in the ROM, and no pointer in their bank):

| Address (US / Europe; Japan) | What it is |
|---|---|
| `$83B190`, `$83B1A1`, `$83B1B2` (`$83B017`, `$83B028`, `$83B039`) | A three-digit number drawn in sprites at the top left (`$83B190`) or top right (`$83B1A1`) of the screen, value in A. No caller in any cart: a debug read-out (wired up below) |
| `$82F302` (`$82C688`) | Fills some twenty of the shot's working values with `$9999`, the game's "nothing here" marker. No caller |
| `$80F79F` (`$81874A`) | Copies the shot's working values back into the current player's slots. No caller |
| `$808EDD` | Builds a list of the numbers 0 to A−1 in random order at `$379A`. No caller |
| `$809DA9` (`$809DAB`) | A background auto-scroll: adds a speed to the position of each of the four layers and copies them to the scroll registers' shadows, unless `$0FFE` is set (nothing sets it). It is shaped for the per-frame hook `$087C`, but only the empty default `$809DA8` is ever installed there |
| `$82E5B1` (`$82E361`) | An unused tail of the course-block lookup `$82E01B`: for one block shape it moves `$56` up or down by one against the slope, where the tail in use sets `$54`. No entry in the shape table points at it |
| `$8193A5` (`$819C63`) | Every 16th call (counter `$D9EA`) adds a random −`$7F`…+`$80` to `$D9D4` and `$D9D6` (they look like the ball's speed): a wobble. The stub just above it, `$8193A0` (also uncalled), does `JSR $93A4`, the lone `RTS` one byte before it, so it looks switched off by pointing the call one byte short. In Japan the stub at `$819C5E` does the same |
| `$87E9F2` (`$89CA13`) | Dedede fight: queues the DMA of all three of `$ED4B`/`$ED4D`/`$ED4F` at once through `$87EA11`; the fight code at `$878EFA` does them one a frame |
| `$80D67C` (`$80D238`) | Entry 2 of the jump table at `$80D622`: loads graphics from `$90D59C` and `$938800`. Its four callers (`$81ED74`, `$81FC6D`, `$83C8F0`, `$83D415`) pass only 0 or 1 |
| `$818D53` (`$819611`) | ★ **A spin decay.** On a ground shot (`$D9B6` = 0) with spin set (`$D9D0`), moves `$D9CE` toward 0 by (|`$D9CE`| / 64) + 1 each call and clears the spin words `$D9CC`/`$D9CE`/`$D9D0` once it crosses 0 or is under `$40`. Switched off like the wobble: its two callers, `$818107` and `$818113` (Japan `$8189C5`, `$8189D1`), both `JSL $818D52`, the `RTL` one byte before it. The spin panel (`$81C1D5`) sets `$D9CC`, the side spin that curves a ground roll (`$818D17`), from the panel's left/right and `$D9CE` from its up/down axis times the power, but on a ground shot that axis never moves, so `$D9CE` is 0. Pointed at it (`818108:53`, `818114:53`) the routine therefore clears the curve on its first frame: in Mesen (`tools/tests/sd_spin.lua`, Right on the panel) the ball that loops round unchanged rolls straight with the fix. With `$D9CE` poked non-zero it drained over about 145 frames while the ball kept curving, then the ball went straight: the curve was meant to wear off |
| `$85F307` (`$89AF3F`) | After the table at `$85F2EE`: four rounds through three palettes (`$98CB26`, `$98CB42`, `$98CB5E`), then loads `$98CB7A` and ends. A palette flash nothing starts |
| `$859E44` (`$85A8DB`) | An object script fragment after a table: sets a sprite, waits 15 frames, ends. No pointer |
| `$81A40A`, `$80948F`, `$80B5CA`, `$83AEDA` (`$81ACC8`, `$809491`, `$80B7A9`, `$83AD5A`) | Small leftovers: a sprite-object setup wrapper, a second entry to the object creator, an APU port 1 clear joining the sound tail, and a cut-down twin of the pause opener |

The auto-scroll `$809DA9` is not on the tool's list: the bytes `A9 9D 00` (an `LDA #$009D` in untraced code at
`$87E899`) pass for a 24-bit pointer to it. It is in the table because nothing calls it.

★ **The rest of the list, sorted** (US addresses; Japanese ones where the same code was found):
- **Small helpers nothing calls**, real code but not worth a row: a twin of the ability-timer lookup `$81B6C3` at
  `$81B6EC` (`$81BFAA`); a signed multiply `$818BE1` (`$81949F`); a background streaming setup `$83A46F` (`$83A2EF`;
  `$83A456` is the one in use); a 2-bit sign test `$82EDC7` (`$82EB77`); a record clear `$808AE1`; a cut-down frame
  routine `$808F4A`; a fade-in `$808FE8` and fade query `$80900E`; object list readers `$809D5A`, `$809D72`; script
  argument readers `$809D87`, `$809D8E`, `$809D93`; an object handler `$809E7F` (the default one without the scroll);
  a shift `$80A4A4`; empty or wrapper entries `$82E6A0`, `$82E6A7`, `$82C852`, `$82D965`, `$82D981`, `$809C75`,
  `$80BBAA`, `$80BBBF`; and `$81A2A7`, a dispatch whose three entries are all a bare `RTL`.
- **Normal code the runs did not reach:** `$82CAD7` (the in-air half of Needle; ★ its entry `$82CAA5` has since run,
  `tools/tests/ab_phys.lua`) of the per-ability table `$82C90A`;
  the tile-type `$60`–`$6F` handler `$82858D` (`$8285AF`, `$8285CB`); entries 2 and 3 of the script sub-op table
  `$809B10` (`$809B26`, `$809B2E`) and script op `$0F` (`$809B54`).
- **Tracer noise**, data read as code or code after data: `$83FA24` and `$81FC95` (lost M flag inside the medal
  message and the ranking), `$82CA95`, `$82DCF7`, `$828589`, `$809B4C`, `$80D663`, `$808288`, `$82E158`, `$829CAB`,
  `$81F0FA`, `$81F91F`, `$81DFD1`, `$80CFF8`, `$81EECA`, `$859B87`.

Nothing like the prototype's tile viewer turned up in the US cart (the Japanese cart has one, below).

### ★ A cleared course, the ranking and game over

`tools/tests/clear.lua`, US cart, one-player game on a new member:
- **Cleared course** (`MODE="clear"`): two shots on course 1 hole 1 knock out the enemies, then shots are tried from a
  savestate until the ball really drops in (`$82AE2B` sets `$DA4A`). The last-hole flag `$6A62` (set by `$80C2F5` on
  hole 8) is set first, so that hole ends the course: the course-clear dance ran (`$83BF57`, and with it the second
  protection check, which passed), then the medal message `$83F985`, the BEST SCORE / YOUR SCORE screen
  (`$81FC45`, which saves), and the course map moved on to course 2. Setting `$D956` ("in the cup") at the end of a
  shot is not enough: HOLE IN ONE shows, then the game hangs in the between-holes screen.
- **Game over** (`MODE="over"`): lives 0 and one tomato; when the shot ends without one, the score card shows, then
  CONTINUE / GAME END. Down or Select moves the hand (`$85A0A0`; `$6980` = 1 for GAME END), A picks. CONTINUE
  restarts the course with three lives; GAME END plays a star animation and leaves.

![the dance, the scores, course 2 open](img/course_clear.png)

![score card; CONTINUE / GAME END; GAME END picked](img/game_over.png)

★ **The ending** is `$84FB26`: it plays EPILOGUE and starts the ending objects (`$E7`–`$E9`), then waits forever. Its
one caller is `$87E8B7`, in the boss code. With the course select call at `$80F1E3` pointed at it (`80F1E4:26`,
`80F1E6:84`; the middle byte is already `FB`) a two-player game's course select goes straight into it and it plays through to END. That
is a way to watch the ending without the fight, nothing hidden.

![the ending's last screen](img/ending.png)

★ **The read-out works.** With the in-play frame routine's `JSL $808866` (`$808F8F`) pointed at a stub in free ROM that
calls `$83B190` and `$83B1A1` (saving the direct-page words they use), it draws a white three-digit number at each top
corner every frame through a played shot (`tools/tests/orphan_num.lua`, US cart). The test shows the shot counter's RAM
word `$D82A` on the left (one more than the HUD's SHOT) and lives `$D7F4` on the right. What it was meant to show is not
known; none of the Japanese debug code calls it.

![read-out at both top corners](img/readout.png)

★ **The ball wobble works too.** Pointing the stub's call at the routine (`8193A1:A5`) and calling the stub from the
rolling ball's per-frame code (`$818A5F`'s `JSL $81980B` becomes a JSL to free ROM at `$80F950` that calls `$8193A0`
then `$81980B`) gives the ball a random push every frame from the 16th of a shot on (`tools/tests/wobble.lua`, US
cart). The same shot that stops after about 190 frames unchanged kept Kirby drifting at random, never stopping, for
the 400 frames watched: the shot never ends. It needs a new stub, so it cannot be a Game Genie code; ★
`patches/kdc_wobble.ips` makes these changes (run on the patched European ROM too: the wobble ran every rolling frame).

★ **The spin decay, switched back on** (`$818D53` above): the same curved ground shot without and with the fix
(`tools/tests/sd_spin.lua`). The curve is gone after one frame and the ball rolls straight.

![a curved ground shot (top) and the same shot with the spin decay on (bottom)](img/spin_decay.png)

**Japanese cart.** The same kinds of run (one- and two-player, attract demos, title with everything unlocked, course
map, the title menus) leave 112 pieces, ★ all sorted:
- **14 are the known debug menu** (`$88F3C2` on; `$88F356` saves its settings when it closes).
- **52 are real code with no reference**, and all but five are the US pieces above at their Japanese addresses (Japan in
  brackets in the table).
- ★ **One is Japanese only:** `$82EE3C` is a second copy of the course-span lookup `$82EDF3` that reads its list of
  byte ranges from `$A3B2` instead of `$A3B4`. The Japanese cart builds that list at `$A3B4` (`$81CE93`); the US cart
  builds and reads it at `$A3B2` and has only the one copy. It looks like the old address left behind when the list
  moved.
- **20 are normal screens no Japanese run reached:** the DEMO PLAY menu (`$87DBD3`, from `$80ED8E`), the course ranking
  (`$88DFFD`), the erase-file branch of the course select (`$88D744`-`$88D8EF`), the game-over scripts (`$85B39D`, and
  GAME END `$85B3A8`; entry `$15` of that object's table, `$85B47E`, is a byte-for-byte second copy of GAME END), the
  Needle entry `$82C85E`, script op `$0F` (`$809B56`).
- **32 are tracer noise:** lost M flags, DMA lists and tables read as code, and a dead tail after an endless loop
  (`$85B831`).

## ★ A VRAM viewer in the Japanese cart

`$80AA28`–`$80AC00` in Kirby Bowl is a viewer of the graphics already in video RAM. It sets BG mode 1, a tile map at
VRAM `$5000`, and shows one of four pages (`$20`, jump table `$80AA64`): BG1 tiles from VRAM `$0000`, `$2000` and
`$6000`, and BG3 tiles from `$4000`. On controller 1, A and B step the page, R or X and L or Y rotate the 16 palettes
of the colour buffer `$0400` one way or the other, and Up/Down scroll the screen 4 pixels a frame. It loops forever.
No code or table points at it, and the US and European carts do not have it (it is not the prototype's viewer
either, which is other code at `$858000`).

Run in Mesen (`tools/tests/jp_viewer.lua`) by pointing the pause call at it: `81B038:28` `81B039:AA` `81B03A:80`,
Game Genie ★ `4687-44D0` `CC87-4400` `6D87-4460`, then Start during play. It showed the course tiles, the backdrop,
the font and the HUD pieces of the hole being played, recoloured with R and scrolled with Down. There is no way back
to the hole, but ★ the game's own soft reset still works inside it: holding L + R + Select + Start goes to the title
(`EXIT=1` in the same script).

![pages 0-3, then page 3 with the palettes rotated](img/jp_viewer.png)

## ★ Sounds

Read from the code, not run. Sound effects are requested through `$80B542` (Japan `$80B721`) with a number from `$01`
to `$7D`; music through `$80B4AC` (`$80B68B`) with `$7E` and up. The SOUND ROOM passes its number straight to the
same routines, so it can play every effect and every track; nothing is hidden from it. ★ A scripted run (`tools/emu/cov.lua`
with `MODE="sound"`) had the SOUND ROOM request every effect `$01`–`$7D` and all 33 tracks, the five below included;
the sound itself was not recorded or listened to.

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
★ The five effects and BYOON were recorded from the US cart in BizHawk (`tools/emu/record_audio.py`: a stub in place of
the title's music request asks for track `$7E` and then the effect through `$80B542`, as the SOUND ROOM does; BYOON is
the title asking for `$81`), in `docs/audio/kdc/`.
The Japanese cart has 34 tracks, the others 33
(Japan's OPENING DEMO, `$83`, is missing, so later numbers are one lower); the other 33 are byte for byte the same.
★ Checked track by track: each track is one block uploaded to APU RAM `$6502`, found through the pointer tables
(Japan `$80B924`, 34 entries; US `$80B745`, 33), and all 33 shared upload streams match byte for byte, as do the driver
and sample uploads (Japan `$80B908`, US `$80B729`); only their places in the ROM moved. OPENING DEMO is requested by the
intro story (`$89D237`) and plays once: its order list ends without a jump back, and the last note comes about 77 s in.
Recorded from the Japanese intro in BizHawk with the intro's own sound effects stubbed (`docs/audio/kirbybowl/opening_demo.mp3`,
the first 60 s); in Mesen the song in APU RAM matched its ROM data.

Track names in the Japanese sound test, by number: `7E` MUON, `7F` MEDAL, `80` EPILOGUE, `81` BYOON, `82` TITLE,
`83` OPENING DEMO, `84` PRESENT FOR YOU, `85` YAMAYAMA, `86` ISHIKAWA, `87` DAMEDAME, `88` SAWAYAKA, `89` NIGIYAKA,
`8A` NORMAL, `8B` WHITE, `8C` SAIGO, `8D` YUMEYUME, `8E` CDANCE, `8F` CONTINUE, `90` OB, `91` OB2, `92` SCORE,
`93` NEXT HOLE, `94` EYECATCH, `95` NAME, `96` COURSE 1P, `97` COURSE 2P, `98` CUPIN, `99` CUPONE, `9A` GAME 0,
`9B` BOSS DEDEDE, `9C` BOSS KITA, `9D` BOSS DETA, `9E` BOSS BKHT, `9F` GAME OVER.

## ★ DEMO PLAY, DANCE SELECT and the dances

**DEMO PLAY's menu and save bytes.** The screen at `$82F5BA` (Japan `$87DBD3`, from `$80ED8E`; title entry 2) is the
DEMO PLAY menu, a 5 × 4 grid with an EXIT row: the demo picked is row × 5 + column (`$ED5D`). The save bytes
`$1B3E`–`$1B56` (Japan `$1B4A`–`$1B62`) are its, not DANCE SELECT's: one byte per demo, set once it has been watched and
drawn as a mark on the menu (`$82F728`), the cursor, and a check word (`$82F8AF`). Each demo's captions are the table at
`$88D8EC` (see "Kirby Bowl's text in English"); in Mesen a demo read it 306 times and the thirteen dances never.

![DEMO PLAY: demo 1, its title, a caption, a later one](img/demo_captions.png)

**DANCE SELECT** is title entry 5 (`$83B879`): 1PLAY DANCE (DANCE01–08), 2PLAY DANCE (DANCE01–04) and DRAW DANCE. It keeps
nothing in the save and lists everything at once. ★ The title menu shows it once every extra course has silver or
better (`$EAB1`), while SOUND ROOM needs only a medal on every extra course (`$EAAF`), MAP SELECT gold on every normal
course and PLAY EXTRA COURSE silver on every normal course (`$83B7A7`; read from the code). The saved prior art has SOUND
ROOM needing silver too.

**★ The dances.** A course clear's dance is picked by course (`$83C04E`; 1P courses 1–8 and 2P courses 1–4, twelve in
all): three Kirbys and their shadows each take a step script from twelve tables (`$85C2D6` on). The 26 step scripts
(`$83DFFE`–`$83EFAF`) combine into three openings and four finishes, and the twelve dances are twelve different
pairings, each used once; there is no thirteenth. In a 2P game the winner dances, the loser sits aside and a draw has
its own dance. The music is CDANCE for every win dance and MEDAL for the medal segment: after a clear that won a better
medal, the medal comes down and Kirby catches it before dancing (DANCE SELECT never shows it). Every byte of the step
scripts ran in Mesen across the thirteen DANCE SELECT entries and a forced medal (`tools/tests/dn_dances.lua`), so no
dance, step or dance music is unused. Kirby's poses are below. The 2PLAY DANCE entries always
show player 2 winning 99–0; the player 1 win comes only from real play.

![DANCE01, 06 and 08](img/dance_1p.png) ![2PLAY DANCE01 and DRAW DANCE](img/dance_2p_win_draw.png)

![the medal coming down before the dance](img/dance_medal.png)

**★ Kirby's poses.** Kirby is drawn two ways. In play a script (`$809564`) steps a frame number through tables of sprite
layouts in bank `$89`: 47 frames for player 1 (`$899295`), the same 47 on other tiles for player 2 (`$8992F3`), and two
shadow tables. Outside play (dances, the medal catch, other scenes) poses come from ten pose groups (`$87DB32`, looked up
at `$87DACA`), each pose a layout plus one of 130 graphics lists (`$87DDE2`–`$87E553`); every list has a pointer.
Walked in full (`tools/tests/ps_poses.lua`; Japan's are the same data at `$87D1B1`, bank `$8B`):
- ★ **A seven-frame animation no caller asks for:** Kirby seen from behind, turning and swaying (group 4, poses 0 and 2
  and the first set of 1 and 3; graphics `$8EAFC6`–`$8EB7A6`). The only caller of group 4, the dances (`$85CDDC`), asks
  for poses 1 and 3 in sets 1–6 only. Drawn in Mesen in place of DANCE01's first pose (`tools/tests/ps_render.lua`). The
  same graphics are in two lists in bank `$86` (`$86C25C`, `$86DCDE`) that no run read; who uses those was not traced.
- ★ **A sprite layout no table points to,** `$899684` (Japan `$8B9CC0`), between player 1's frames 8 and 9: player 2's
  frame 8 byte for byte, but reading player 1's priority word. Not drawn, since it would show player 2's tiles.
- Group 0's second set, a plain round ball, cannot be asked for (its one caller passes 0); the same picture is used in play.
- 64 of the 130 lists were never loaded in any run (the dances, the medal catch and all the coverage runs), and many
  play frames (2–5, 8–10, 19–42 of player 1) were never seen. Their graphics are also in the play lists, and the frame
  numbers are set by scripts and code that were not traced, so they are not shown unused.

![the normal pose, then the seven unused frames](img/pose_unused.png)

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
- Four more frames of the tee mat's flashing border sit after the four that are used (US `$94DE28`, Japan `$97818E`,
  `$180` bytes, no pointer). Written over the used frame in VRAM on course 1's tee (`tools/tests/anim_tail.lua`), they
  give the border four more colours: green, yellow-green, orange and red-orange (left: the frame in use).

  ![tee mat with the used frame, then the four unused ones](img/tee_mat_frames.png)

The text and data below were read from the data, not shown in an emulator.

- **Japanese cart, a "closed" notice.** `$83BBEC` holds a message saying the place is closed for refurbishment and
  to please come again. It belongs to a menu entry at `$83B7D9`, straight after the MAP SELECT entry, and nothing
  points at that entry. Not in the other carts.
- **Japanese cart, draft medal messages.** After the six medal messages in use (table `$84F05E`), `$84F383`–`$84F4E5`
  holds more with no pointer: one about watching Kirby's dances, and one saying gold medals on every course make
  EXTRA playable in MAP SELECT.
- ★ **Japanese cart, a spare copy of the intro's last lines** at `$89D7D1`-`$89D820` ("...goes after the king" and
  "the goal is the king's castle in the sky / go for it, Kirby!"), the same 80 bytes as `$89D781`, with no pointer.
- ★ Internal tags that never reach the screen: `*Ver S1.20*` (US `$80B3C9`, Japan `$80B5A8`), next to the sound
  driver; and `ninten` / `halken` (`$808ECC`), copied to `$7E0000` and `$7EFFFA` and summed at boot (`$808178`) to tell
  a reset from a power-on.
- A search of all three carts for other text with no reader (menus, medal messages, demo texts, staff roll, the
  Japanese intro and debug strings) found none, and a search for graphics no loader names found nothing beyond the
  items above.
- **Japanese cart, spare course data.** Bank `$A5` has a second copy of 32 course headers (MAP00–MAP37, `$A5F347`)
  and their data, the same bytes as the ones in use; the course tables never point there. ★ Pointed at in Mesen, the
  copy plays exactly like MAP00 (`tools/tests/co_hole.lua`). Bank `$A7` is a second such copy (layer 8 of 42 holes).

## ★ Scoring, medals and ranking

From the code, run in Mesen on the US cart (`tools/tests/sc_score.lua`, `sc_tomato.lua`, `sc_giveup.lua`); the tables are
the same bytes in all three carts (Japan's addresses in brackets).

- **There is no par.** A hole's score is the shots taken: `$83D4F6` [`$83D338`] stores the shot counter `$D82A` less one.
  The counter stops at 99 and 99 is stored as it is, so ★ a score of 98 never appears (98 shots and more store 99).
  The course total (`$81C66D`) adds the eight; continues cost nothing.
- **Medals** (`$81C775`, table `$81C735` [`$88AAED`], 4 bytes a course): bronze, silver and gold are total-shot limits,
  always 12 and 5 above gold; the medal is kept only if better than the one saved. Run on course 1 (26 / 19 / 14): totals
  14 gold, 15 and 19 silver, 20 and 26 bronze, 27 none.
- **Ranking** (`$81C8C6`): 25 saved records per course and 5 built-in ones; lower totals first, ★ ties go to the member
  who has played the course fewer times, and a new record beats a built-in one on a full tie (run: total 19 after 5
  plays took first place from course 1's built-in 19). The built-in entries are named by pictures (`$81E856` on):
  they look like Poppy Bros. Jr., Gordo, Bomber, Kirby and Meta Knight. The best of them sits at the silver line;
  none reaches gold.
- **Lives and tomatoes, one player:** a course starts with at least 2 lives and 4 tomatoes; a shot costs a tomato,
  each enemy knocked out and each hole cleared give one back (at most 4); a shot that ends with none left costs a life.
  ★ A hole in one is the only way to gain a life (`$80F615`, up to 99), checked by forcing the shot counter before a
  real cup-in.
- **Two players** (from the code): 6 tomatoes each and no lives; the first to knock out an enemy takes its star, and
  hitting one in the other player's colour steals it; the player who holes out gets 2 tomatoes and tees off first;
  more stars over the course wins. ★ Giving up from the 2P pause menu (COURSE SELECT SCREEN, `$81BE24`) counts as a
  win for the other player when player 2 gives up (run), but the same code makes player 1 giving up a draw (read from
  the code, not run).

| Course | Medal at a total of: bronze / silver / gold or fewer | Built-in ranking entries: picture (what it looks like), total (times played, medal) |
|---|---|---|
| 1 | 26 / 19 / 14 | Poppy Bros. Jr. 19 (5, silver), Gordo 23 (8, bronze), Bomber 27 (12, -), Kirby 31 (13, -), Meta Knight 35 (17, -) |
| 2 | 26 / 19 / 14 | Bomber 19 (7, silver), Poppy Bros. Jr. 23 (9, bronze), Kirby 27 (10, -), Gordo 31 (12, -), Meta Knight 35 (14, -) |
| 3 | 29 / 22 / 17 | Meta Knight 22 (6, silver), Kirby 26 (10, bronze), Bomber 30 (14, -), Poppy Bros. Jr. 34 (16, -), Gordo 38 (17, -) |
| 4 | 29 / 22 / 17 | Gordo 22 (8, silver), Poppy Bros. Jr. 26 (10, bronze), Meta Knight 30 (11, -), Kirby 34 (13, -), Bomber 38 (16, -) |
| 5 | 30 / 23 / 18 | Kirby 22 (10, silver), Meta Knight 26 (13, bronze), Bomber 31 (14, -), Poppy Bros. Jr. 34 (17, -), Gordo 38 (19, -) |
| 6 | 28 / 21 / 16 | Meta Knight 20 (9, silver), Kirby 24 (10, bronze), Gordo 29 (12, -), Bomber 32 (15, -), Poppy Bros. Jr. 36 (17, -) |
| 7 | 26 / 19 / 14 | Poppy Bros. Jr. 18 (7, silver), Kirby 22 (9, bronze), Gordo 27 (10, -), Meta Knight 30 (12, -), Bomber 34 (13, -) |
| 8 | 30 / 23 / 18 | Kirby 22 (11, silver), Gordo 26 (13, bronze), Bomber 31 (14, -), Meta Knight 34 (16, -), Poppy Bros. Jr. 38 (18, -) |
| extra 1 | 25 / 18 / 13 | Gordo 18 (7, silver), Poppy Bros. Jr. 22 (10, bronze), Meta Knight 26 (14, -), Kirby 30 (15, -), Bomber 34 (19, -) |
| extra 2 | 27 / 20 / 15 | Bomber 20 (9, silver), Kirby 24 (11, bronze), Poppy Bros. Jr. 28 (12, -), Meta Knight 32 (14, -), Gordo 36 (16, -) |
| extra 3 | 29 / 22 / 17 | Poppy Bros. Jr. 22 (8, silver), Meta Knight 26 (12, bronze), Gordo 31 (16, -), Kirby 34 (18, -), Bomber 38 (19, -) |
| extra 4 | 29 / 22 / 17 | Gordo 22 (10, silver), Bomber 26 (12, bronze), Poppy Bros. Jr. 30 (13, -), Kirby 34 (15, -), Meta Knight 38 (18, -) |
| extra 5 | 27 / 20 / 15 | Meta Knight 20 (8, silver), Bomber 24 (10, bronze), Kirby 28 (11, -), Gordo 32 (13, -), Poppy Bros. Jr. 36 (16, -) |
| extra 6 | 28 / 21 / 16 | Bomber 21 (12, silver), Poppy Bros. Jr. 25 (15, bronze), Gordo 29 (16, -), Kirby 33 (18, -), Meta Knight 37 (19, -) |
| extra 7 | 28 / 21 / 16 | Kirby 21 (9, silver), Bomber 25 (11, bronze), Meta Knight 30 (12, -), Poppy Bros. Jr. 34 (14, -), Gordo 38 (15, -) |
| extra 8 | 27 / 20 / 15 | Meta Knight 20 (13, silver), Kirby 24 (15, bronze), Bomber 28 (16, -), Gordo 32 (17, -), Poppy Bros. Jr. 36 (18, -) |

`python tools/scoring.py us|eu|jp` prints this table from a ROM.

![the five built-in ranking pictures](img/ranking_pictures.png)

![HOLE IN ONE; the life it gives (x03); an ordinary cup-in (x02)](img/hole_in_one.png)

## ★ The save file

8 KB of battery RAM; US and European offsets (Kirby Bowl has no `$10`-byte gap at the start, so most are `$10` lower):

| Offset | What |
|---|---|
| `$0010` + 2f | File f's progress: next course 0–15 (8–15 the extra game); `$9999` no file |
| `$001A` + 2f | Bits: map intros seen (`$01` normal, `$02` extra), eight courses done (`$04`, Dedede open), extra done (`$08`) |
| `$0024` + 2f | Place on the members list |
| `$002E` + `$60`f | The drawn name |
| `$020E` + 2f | File checksum |
| `$0218` + `$40`f | 16 courses × (times played, up to 999; medal 0–3, bronze to gold) |
| `$0358`–`$1937` | Rankings: 16 courses × 25 records of 14 bytes |
| `$1958`–`$1B37` | Ranking order per course (25 records and 5 built-in ones) |
| `$1B38`–`$1B3C` | Members count, a count of files past course 8 (★ written, never read), next member number |
| `$1B3E`–`$1B56` | DEMO PLAY: demos watched, the cursor, and a check word (sum XOR `$EEFE`) |

The file checksum (`$81C4B7`) adds the file's course block, its flags, its progress and every ranking record of that
file, plus `$1357`. Nothing else is hidden there: past a full set of gold medals there are no more bits.

★ **A complete save.** `tools/sv_save.py us|eu|jp in.srm out.srm` completes file 1 (every course and the extra game
done, gold on all 16) and fixes the checksum; `tools/tests/sv_complete.lua` does the same in Mesen. On all three carts
the title then had MAP SELECT, SOUND ROOM, DANCE SELECT and PLAY EXTRA COURSE, the members list COURSE 8 with eight
gold medals, and the map opened at Dedede. With the checksum off by one, the file was wiped instead. As Action Replay
codes, for a freshly made file 1 only (boot once with them, then take them off):
- US / Europe: `7000100F 70001100 70001A0F 70001B00 70021A03 70021E03 70022203 70022603 70022A03 70022E03 70023203
  70023603 70023A03 70023E03 70024203 70024603 70024A03 70024E03 70025203 70025603 70020EA5 70020F13`
- Japan: `7000000F 70000100 70000A0F 70000B00 70020A03 70020E03 70021203 70021603 70021A03 70021E03 70022203 70022603
  70022A03 70022E03 70023203 70023603 70023A03 70023E03 70024203 70024603 7001FE96 7001FF13`

![a completed file 1: the title, the members list, the map at Dedede](img/complete_save.png)

## ★ Holes, objects and demos

**How a hole is stored.** `$82B0A4` makes an index from the course and hole (`$6A5A`/`$6A5E`; Japan `$81CCCE`) and
eleven tables of long pointers (`$88A770` on, `$300` apart; Japan `$8AA670`) give the hole's header (size and a
"MAPnn" name) and ten packed layers: shape, objects, height, edges and so on. Indexes 0–63 are the eight courses,
64–127 the extra game (only the object layer differs), 128–159 the 2P courses, 160–179 the DEMO PLAY holes, 184 the
Dedede room, 192–223 the 2P extras and 224–255 slots only the Japanese debug map select reaches. `tools/holes.py`
lists them.

**★ Older enemy layouts for five 2P holes** (Japan only, indexes 224–238 hold the object layers). Five of them fit a
current 2P hole exactly and agree on its rails, rotating tiles and tee, but place other enemies; loaded in Mesen in
place of the real ones (`tools/tests/co_hole.lua`), each hole plays:

| Old layer | Hole | Difference |
|---|---|---|
| `$A48A51` | 2P course 3 hole 7 (MAPA6) | Gordos on rails instead of the UFO, and the always-turning tiles `70`/`71` instead of `74`/`75` |
| `$A3FA40` | 2P course 4 hole 4 (MAPB3) | A Gordo code no reachable hole uses (`8D`), on a rail row |
| `$A3F463` | 2P course 3 hole 3 (MAPA2) | Other enemies and no Kracko |
| `$A4A6DA` | 2P course 4 hole 2 (MAPB1) | Other enemy placement |
| `$A4A6FA` | 2P course 1 hole 4 (MAP83) | Other enemy placement |

The other ten fit no current hole's size: layouts of holes whose ground is gone (read from the data only). The US and
European carts have none of this; their spare slots repeat the Dedede room or hold a lone tee.

![MAPA6 as it is (top) and with its old object layer (bottom), across the hole](img/jp_old2p_a6.png)

![MAPB3 as it is (top) and with its old object layer (bottom)](img/jp_old2p_b3.png)

★ `patches/kirbybowl_old2p.ips` points the five holes' object layers at the old ones (10 bytes in the table at
`$8AAC70`), so a normal 2P game plays them; the 2P extra holes keep theirs, since each old layer is much closer to the
normal hole's. All five were played with the patched cart (`tools/tests/kp_old2p.lua`) and the copy-protection result
stayed 0.

![MAPA6, MAPB3 and MAPA2 in a 2P game with the patch](img/jp_old2p_patch.png)

**★ Every object code.** `$82BDBC` turns each object-layer code into an object type (the same table in all carts):
`40`–`4F` and `57` are enemies, `80`–`97` Gordos, `70`–`7B` rotating tiles, `98`–`A2` rail pieces, `B0`–`B9` warps,
`AC`–`AE` the big flyers. The enemy codes and what each gives, hit in Mesen (`tools/tests/co_obj.lua`): `40` Cappy
(nothing), `41` Stone, `42` Parasol, `43` Fireball, `44` Needle, `45` Tornado, `46` Wheel, `47` Freeze, `48` Hi-Jump,
`49` Spark, `4A`–`4E` nothing, `4F` UFO, `57` the roulette (`50`–`52` are moving copies of `4D`–`4F`). Unused:
- `53`–`56` are empty enemy slots: placed as they are nothing appears; forced to an enemy, only a shadow shows, the
  ball passes through and nothing is given.
- Gordo codes `82`, `88`, `8A`, `8B`, `8D`, `8F`, `97` each make a normal Gordo with another start direction or path.
- The always-turning tiles `70`/`71` are used after all, in 2P course 2 hole 7 and a demo hole (from the data).

![enemy codes 40-57 by hole 1's tee, then 53-56 forced](img/enemy_codes.png)

![Gordos from codes in use (80, 94) and unused ones](img/gordo_codes.png)

**★ Every terrain code.** Codes below `$40` (and `$58`–`$6F`) in the same layer are the ground itself: `$819479` reads
the cell under the ball and `$81811B` (landing) and `$818436` (rolling) jump through two 256-entry tables
(`$818136`, `$818451`; Japan groups every code the same way). `tools/terrain.py us|jp` lists the handlers and the holes
using each code; each was written into hole 1's cells in Mesen and shot over (`tools/tests/tr_terrain.lua`):

| Code | What it is |
|---|---|
| `00` | ground; `0C` the tee mark, `0D` the Dedede room's tee |
| `02` | bumper post |
| `04` | sand: the ball stops dead |
| `05` | spikes: Kirby is thrown up and loses tomatoes |
| `08` | the cup: in no hole's data, written when the last enemy is beaten (`$828BC0`); a slow ball drops in, a fast one rolls over |
| `10`–`13` | a gentle push one way |
| `14`–`17` | arrows: the ball's speed is set one way in the middle of the cell |
| `18`–`1B` | dash tiles (not for Stone or Needle) |
| `1C`, `1D` | a jump strip down the middle of the cell (not for Stone, Needle or UFO) |
| `20`–`24` | trampoline: a landing bounces |
| `28`–`2D` | guard-rail walls |
| `30`–`3B` | conveyors, three codes per direction |
| `58`, `59` | landing counters (2P only) |
| `5A`, `5B` | switch: a landing flips the rotating tiles |
| `5C`, `5D` | hold the rolling ball still for about a second, twice; placed beside warps; not settled |
| `61`, `64`–`6F` | water and its edges: Kirby sinks and loses a tomato |

★ **Unused:** `01`, `03`, `06`, `07`, `09`–`0B`, `0E`, `0F`, `1E`, `1F`, `25`–`27`, `2E`, `2F`, `3C`–`3F`, `5E`, `5F` are
plain ground; `35`, `39`, `3B` are conveyors like the ones used and `59` a counter like `58`. ★ **Water codes `60`, `62`
and `63` freeze the game:** their edge table entry (`$8283EE`) points at `$82840E`, a branch to itself, so the moment
the ball reaches the cell everything stops (run: the ball held still, the loop ran 8 million times). `03`, `09`, `0E`,
`0F`, `35` and `39` appear only in the Japanese test courses; MAPE5 has a tee in each corner (`0C`–`0F`), though only
`0C` and `0D` are read by any code. The shape layer is a full set of slopes (`00`–`1B`); only the dimple `03` is unused
(the ball keeps rocking in it), and shapes past `1B` read into other data.

![water code 61 (top), and unused code 62 freezing the game: the same picture 150 frames apart (bottom)](img/terrain_water_hang.png)

**★ Two old demo endings.** The demo table (`$88C870`, 24 entries: 4 title demos, 20 in DEMO PLAY) is all in use,
but between its records sit two tails with no pointer, the same in all three carts: `$88D47A`–`$88D53B` (192 bytes,
about 860 frames, holding L + R with taps of Y, which no demo does) is the end of a longer, earlier take of demo 16,
and `$88D712`–`$88D733` the end of an earlier demo 20. Their starts were overwritten. Replayed in Mesen from demo 16's
start (`tools/tests/pr_orphan_demo.lua`) the first drives Kirby through a few shot set-ups and then waits: out of step
with the hole, as a tail would be.

![the demo 16 tail replayed](img/demo_tail.png)

## ★ Kirby Bowl's text in English

Every sentence Kirby Bowl puts on screen in Japanese, and the Japanese text left in it that nothing shows, translated, with
the US wording where the US cart has the same screen. Menus, the members list, name entry, the course map, score cards,
the debug menu and the staff roll are in English on both carts. The reachable screens were all seen in Mesen on both
carts (`tools/tests/tx_intro.lua`, `tx_screens.lua`); ★ the medal messages and the long draft were shown too
(`tools/tests/md_medal.lua`).

**How the text is stored.** One byte per character, `$FE` a new line, `$FF` the end. The font is the packed block
`$93886C` (192 two-colour tiles; code n draws tile n): `$01`–`$3A` are ASCII less `$20`, `$3B`–`$3F` the only kanji
(字 左 右 上 下; 十字 is written +字), `$40`–`$45` ▶ 。「」、・, `$46`–`$50` ヲ, small katakana and ー, `$51`–`$7D` katakana,
`$7E`/`$7F` the voicing marks as separate bytes, `$86`–`$8F` を and small hiragana, `$91`–`$BD` hiragana.
`python tools/tx_text.py ADDR` decodes a string; `python tools/tx_text.py scan` lists every run in the ROM that reads as
Japanese text (it finds nothing beyond what is below).

### The intro story (attract mode, Japan only)

Between the title and the demos when the title is left alone (page list `$898082`). Already translated in the saved prior
art; here line by line with addresses.

| Page | Address | Japanese | English |
|---|---|---|---|
| 1 | `$89D54E` | ちいさなほしの ちいさなくに / ここは へいわな「プププランド」 | A little country on a little star. This is the peaceful "Dream Land". |
| 2 | `$89D57D` | きょうも カービィは のんびり のんびり / へいわなひびを おくっています | Today, as always, Kirby is taking it easy, spending his days in peace. |
| 3 | `$89D5AD` | そんな あるひの ある よるのこと | Then, one night on one such day... |
| 4 | `$89D5C3` | 「こんやも ほしたちを ながめながら / すてきなゆめを みようかな」 | "Maybe tonight I'll gaze at the stars again and have a lovely dream." |
| 5 | `$89D5F0` | 「おやっ？」/ なんだか ようすが へんです | "Huh?" Something seems wrong. |
| 6 | `$89D618` | いつもなら たくさんの ほしたちが / きらきら かがやいて いるのですが | Usually lots of stars are twinkling brightly, but... |
| 7 | `$89D647` | こんやは ほしが たったひとつしか / でていないのです | ...tonight there is only one single star out. |
| 8 | `$89D670` | そのときから とてもさびしい よるが / なんにちも つづきました | From then on, very lonely nights went on for days and days. |
| 9 | `$89D69D` | カービィは いなくなった ほしたちのことが / しんぱいで こんやも よぞらを みています | Worried about the missing stars, Kirby is watching the night sky again tonight. |
| 10 | `$89D6D1` | 「あっ！？」/ そのときです | "Ah!?" Just then... |
| 11 | `$89D6F3` | 「ウシシシ まだひとつ のこっていたぞ」 | "Heh heh heh! There was still one left!" |
| 12 | `$89D70D` | あの「デデデだいおう」が さいごのほしを / さらっていくところを みつけました | He caught none other than King Dedede carrying off the last star. |
| 13 | `$89D740` | 「プププランド」の よぞらに / きれいなほしたちを とりもどすため | To bring the beautiful stars back to the night sky of Dream Land, |
| 14 | `$89D771` | カービィは「デデデだいおう」の あとを / おいかけるのです | Kirby sets off after King Dedede. |
| 15 | `$89D7A0` | めざすは てんくうにうかぶ だいおうの しろ / がんばれカービィ！ | His goal: the king's castle floating in the sky. Go for it, Kirby! |

The spare lines at `$89D7D1` (no pointer) are the same 80 bytes as `$89D781`: the end of page 14 from the voicing mark of
the third デ, page 15 and an empty page.

![the fifteen intro pages](img/jp_intro_pages.png)

### ★ DEMO PLAY captions

Each of the twenty demos has a title and captions in the table at `$87DF1C` (US `$88D8EC`; read by object type 8,
`$8394C5`, when a demo is picked): a long pointer per demo, a first wait (`$3C`, 60 frames), then pages, each with how
long it stays up and when the next one comes. Both carts have the same twenty lists, page counts and timings; only the
text differs, which is why the US block is longer (4,535 bytes against 3,676). B or Select closes a caption, A or B cuts
it short. The European block is the US one, byte for byte: the captions were not re-timed for 50 Hz.

| Demo | Japan | Japanese | English | US | Note |
|---|---|---|---|---|---|
| 1 | `$87E042` | きほん ルール | Basic rules | Basic Rule | |
| | `$87E059` | Aボタンを おすと ショットパネルが でるよ / Bボタンを おすと キャンセルできるよ | Press the A Button and the shot panel comes up. Press the B Button to cancel. | Press the A Button to make the Shot Panel appear. To cancel, press B. | |
| | `$87E095` | ショットパネルで Aボタンを おすと / パワーゲージが うごきだすよ | Press A on the shot panel and the power gauge starts to move. | To start the power meter moving, press A. | |
| | `$87E0D0` | うごいたら Aボタンで つよさを けっていしよう / 上にいくほど つよくなるよ | Once it moves, set the strength with A. The higher it goes, the stronger. | When the meter is moving, press A to select the hit strength. The hit will be stronger with more power. | |
| | `$87E108` | マップにいる てきに あてていくと / さいごの てきが カップにかわるよ | Hit the enemies on the map one by one and the last enemy turns into the cup. | When all of the enemies, except the last one, have been hit, the last enemy will become a cup. | |
| | `$87E140` | カービィを カップに いれて / つぎのホールを めざそう | Put Kirby in the cup and head for the next hole. | Put Kirby in the cup and challenge the next hole. | |
| 2 | `$87E173` | スクロール と ガイド | Scroll and guide | Scroll and Guide | |
| | `$87E18E` | Yボタンを おしながら 十字ボタンを おすと / マップぜんたいを みることが できるよ | Hold Y and press the Control Pad to look over the whole map. | If you press the Control Pad, while holding the Y Button, you can see the entire map. | |
| | `$87E1CB` | 十字ボタンの 下を おすと / とおくまで わかる ロングガイドに なるよ | Press down for the long guide, which shows a long way ahead. | Press down on the Control Pad for a long guide. | US drops what the guide shows |
| | `$87E204` | 十字ボタンの 上を おすと / ちかくが わかる ショートガイドに なるよ | Press up for the short guide, which shows what is close by. | Press up on the Control Pad for a short guide. | the same |
| | `$87E23C` | ガイドの ながさを かえても / ショットの つよさは おなじだよ | Changing the guide's length doesn't change how strong the shot is. | The strength of the shot will not change even if you change the length of the guide. | |
| | `$87E272` | ねらう ばしょによって / ロングガイドと ショートガイドを つかいわけよう | Use the long or the short guide depending on where you aim. | The guide can really help, depending on the shot. | the advice to switch guides is gone |
| 3 | `$87E2AB` | フライ と ゴロ | Fly and grounder | Fly and Grounder | |
| | `$87E2C4` | 十字ボタンの 上で フライモード / 下で ゴロモードに きりかわるよ | Up on the Control Pad switches to fly mode, down to grounder mode. | To hit a fly shot, press up on the Control Pad. To hit a grounder, press down on the Control Pad. | |
| | `$87E2FC` | パワーゲージが ピンクの ときが さいだいショット / このとき ガイドのとおりに カービィが とぶよ | When the power gauge is pink it's a full-power shot; then Kirby flies just as the guide shows. | When the power meter is pink, you can make a super shot. Kirby will follow the guide. | |
| | `$87E341` | よわく ショットすると / ガイドよりも みじかく とぶよ | Hit it softly and Kirby flies shorter than the guide. | If Kirby is hit with a weak shot, he will not follow the guide. | "shorter" becomes "won't follow" |
| 4 | `$87E373` | ほうこう | Direction | Direction | |
| | `$87E388` | 十字ボタンの 左右で / ショットする ほうこうを きめよう | Pick the shot's direction with left and right on the Control Pad. | Press left/right on the Control Pad to select the direction of your shot. | |
| | `$87E3BA` | Lボタン Rボタンを おすと / 45ど たんいで ほうこうが かんたんに かわるよ | Press L or R and the direction changes easily in 45° steps. | Pressing L or R will change the hit direction by 45 degrees. | |
| 5 | `$87E3F4` | 左右スピン | Left/right spin | Left/Right Spin | |
| | `$87E40B` | ゴロの ときに / カービィを まげて ころがすことが できるよ | On a grounder you can make Kirby roll in a curve. | When hitting a grounder, you can make Kirby hook. | |
| | `$87E441` | Bボタンを おしていると / まげて ころがすための スピンパネルが でるよ | Hold B and the spin panel for curving comes up. | Hold the B Button and the Spin Panel will appear. Use the panel to make Kirby hook. | |
| | `$87E47C` | スピンパネルを だしたまま 十字ボタンの 左右で / まげたい ほうこうを きめよう | With the spin panel up, pick the way to curve with left and right. | When the Spin Panel is shown, select the way you want Kirby to curve by pressing left or right. | |
| | `$87E4B7` | さいだいショットを すると / カービィは ガイドの とおりに まがるよ | On a full-power shot Kirby curves just as the guide shows. | If you make a super shot, Kirby's curve will follow the guide. | |
| | `$87E4EE` | よわく ショットすると / カービィは ガイドより ちいさく まがるよ | On a soft shot Kirby curves less than the guide. | If you make a weak shot, Kirby will curve but he won't follow the guide. | as in demo 3 |
| 6 | `$87E525` | トップスピン と バックスピン | Top spin and back spin | Top Spin and Back Spin | |
| | `$87E544` | フライモードの ときには / トップスピンと バックスピンが かけられるよ | In fly mode you can put top spin or back spin on the shot. | When Kirby is flying, you can give him a top or back spin. | |
| | `$87E57D` | トップスピンは バウンドの あと まえに とぶよ / バックスピンは バウンドの あと てまえに もどるよ | Top spin jumps forward after the bounce; back spin comes back toward you. | Top spin flies forward after a bounce. Back spin flies backward after a bounce. | |
| | `$87E5C2` | スピンの せっていは / ショットパネルの たてに うごいている / マーカーで きめるよ | The spin is set with the marker moving up and down the shot panel. | If you select a fly shot, the Shot Panel will appear and the marker will move up and down. | US doesn't say the marker sets the spin |
| | `$87E60B` | まんなかが スピンなし / そこから 上や下に いくほど スピンは つよくなるよ | The middle is no spin; the further up or down from there, the stronger the spin. | Kirby won't spin if the marker is centered. | US drops the second half |
| | `$87E643` | スピンパネルでは / どんなふうに カービィが とぶかを / ちょうせつ できるよ | On the spin panel you can adjust how Kirby flies. | You can adjust how Kirby flies with the Spin Panel. | |
| | `$87E68E` | スピンを くみあわせて つかうと / おもしろい うごきの ショットが できるんだ | Combine spins and you can make shots that move in fun ways. | Using a combination of spins, you can make an interesting shot. | |
| 7 | `$87E6C8` | みずきりショット | Stone-skipping shot | Shot on the Water | |
| | `$87E6E1` | うまく ショットすると / みずの 上を はねることが できるよ | Hit it well and Kirby can skip across the water. | If you make a good shot, Kirby will bounce on the water. | |
| 8 | `$87E714` | がんばれボタン | The "hang in there" button | Go for it | |
| | `$87E72E` | カービィが うごいている ときに / タイミングよく Aボタンを おしてみよう / すこしだけ カービィが がんばるよ | While Kirby is moving, try pressing A at the right moment: Kirby will try a little harder. | While Kirby is moving, press the A Button. Press it at the right time and he'll get an extra boost. | |
| 9 | `$87E784` | ヤクモノ | Gimmicks (the pinball word for a board's moving parts) | Objects | |
| | `$87E79A` | カービィの うごきを へんかさせる / いろいろな ものが あるよ | There are all sorts of things that change the way Kirby moves. | There are a variety of objects on the course that can change Kirby's motion. | |
| 10 | `$87E7CD` | まとめ | Summing up | Finally... | |
| | `$87E7E2` | ここまで おぼえた 9つの きほんの わざで / どんどん マップを クリアしよう | With the nine basic moves you've learned, clear map after map. | Clear the maps one by one with the 9 basic skills which you have learned. | |
| 11 | `$87E81E` | ストーン のうりょく | Stone ability | Stone's Skill | |
| | `$87E837` | ゴロの ときに つかうと ピタッと とまれるよ / フライの ときに つかうと ピタッと とまって / ま下に おちるよ | Use it on a grounder and you stop dead. Use it on a fly shot and you stop dead and drop straight down. | If you use Stone, when you have a grounder, Kirby will stop suddenly. Be careful on the slopes! | US drops the fly-shot half |
| | `$87E885` | さかで つかうと ズルズル すべって おちて いくよ / さかで つかうときは きをつけよう | Use it on a slope and you slither down it. Take care using it on slopes. | If you use Stone when you are on the hill, Kirby will slip down the hill. Be careful! | |
| 12 | `$87E8C1` | パラソル のうりょく | Parasol ability | Parasol's Skill | |
| | `$87E8DB` | ゴロで つかうと ブレーキを かけることが できる / ストーンと ちがって ゆっくりと とまるので / はやめに つかおう | On a grounder it works as a brake. Unlike Stone it stops you slowly, so use it early. | If you use Parasol when you have a grounder, Kirby gradually slows down. Be sure to plan ahead! | US drops the comparison with Stone |
| | `$87E92F` | フライで ショットしたときや たかいところから / おりるときに くうちゅうで つかうと 十字ボタンの / 左右で そうさすることが できるよ | Use it in mid-air after a fly shot or coming down from a high place, and you can steer with left and right. | When you have a fly shot, use Parasol while coming down and control Kirby's path with the Control Pad. | |
| 13 | `$87E986` | バーニング のうりょく | Burning ability | Fireball's Skill | Burning is Fireball in the US |
| | `$87E9A1` | つかうと ひのたまに なって とんで いくよ / いきおいが つくから とおくまで いけるよ / OBを しないように きをつけて つかおう | Kirby turns into a fireball and flies off. It picks up speed, so you can go a long way. Take care not to go OB. | With Fireball, Kirby turns into a fire ball and gets a burst of speed. Be careful not to go OB! | |
| 14 | `$87E9F4` | ニードル のうりょく | Needle ability | Needle's Skill | |
| | `$87EA0E` | ゴロのときに つかうと そのばに はりついて / とまることが できるよ | Use it on a grounder and you stick to the spot and stop. | Needle, when you have a grounder, will make Kirby stick to the ground. | |
| | `$87EA44` | さかの とちゅうでも はりついて とまれるから / とってもべんり / しかも つぎの ショットは そのばしょから うてる | You can stick and stop even halfway up a slope, which is really handy. And the next shot is played from that spot. | He can also stop while rolling down a hill. You can hit the next shot from there! | |
| 15 | `$87EA96` | トルネード のうりょく | Tornado ability | Tornado's Skill | |
| | `$87EAB1` | 十字ボタンの 左右で / じゆうに ほうこうを かえることが できる | You can change direction freely with left and right. | As a tornado, you can change directions by pressing right/left on the Control Pad. | |
| 16 | `$87EAE8` | ホイール のうりょく | Wheel ability | Wheel's Skill | |
| | `$87EB01` | なにかに ぶつかるまで どこまでも はしるよ / さかみちも ビュンビュン はしれるし / バンカーの 上だって ラクラク | It runs on and on until it hits something. It zooms up slopes, and even bunkers are easy. | You can run anywhere until you bump into something. Even on hills! | US drops the bunkers |
| | `$87EB55` | なんと みずの 上も はしれて しまう | It can even run on water! | Kirby can walk on water! | |
| 17 | `$87EB73` | スパーク のうりょく | Spark ability | Spark's Skill | |
| | `$87EB8D` | スパークをつかうと クラッコと ウィスピーを / やっつけることが できるよ | With Spark you can beat Kracko and Whispy. | Using Spark, Kirby can beat Kracko and Whispy. | |
| 18 | `$87EBC5` | ハイジャンプ のうりょく | Hi-Jump ability | Hi-Jump's Skill | |
| | `$87EBE1` | いつもより もっとたかく ジャンプできるよ / ゴロのときに つかえば じゃまなヤツを こえられる | You can jump much higher than usual. On a grounder, it gets you over anyone in the way. | Kirby can jump higher than normal. When you have a grounder, Kirby can jump over obstacles. | |
| | `$87EC20` | フライのときに つかえば たかいところにも のれるよ / むりをして OBを しないように きをつけよう | On a fly shot, it gets you onto high places. Don't push it and go OB. | If you use Hi-Jump when you have a fly shot, Kirby can jump to higher areas. Watch out for OB! | |
| 19 | `$87EC5C` | フリーズ のうりょく | Freeze ability | Freeze's Skill | |
| | `$87EC76` | いつもより とおくまで すべって いくよ | You slide further than usual. | Kirby can skate! | |
| | `$87EC96` | みずを こおらせると / その上を すべることが できるよ | Freeze the water and you can slide over it. | When you freeze the water, you can skate on the ice. | |
| 20 | `$87ECC8` | UFO のうりょく | UFO ability | UFO's Skill | |
| | `$87ECE1` | 十字ボタンの 左右で そうさすることが できるよ / だけど エネルギーが なくなると おちちゃうよ / よりみちは ひかえめに しよう | You can steer with left and right. But when the energy runs out you drop, so keep the detours short. | Move the UFO with the Control Pad. If you run out of time, you'll fall! Be careful! | energy becomes time; the detour advice is gone |
| | `$87ED3A` | とんでいるときに Bボタンを おすと じゆうに / おりることが できるよ べんりだね | Press B while flying and you can get off whenever you like. Handy, isn't it? | Press the B Button while you are flying and you can get off any time. | |

![the twenty DEMO PLAY titles, Kirby Bowl left](img/jp_us_demo_titles.png)

### Pause menus

`$83AE27` (US `$83AFC8`) picks the text: the MAP SELECT one if `$EE09` is set, else one or two players.

| Game | Japan | Japanese | English | US |
|---|---|---|---|---|
| One player | `$83AE64` | やっぱり つづける / コースセレクトに もどる / タイトルに もどる | Keep going after all / Back to course select / Back to the title | `$83AFE4` CONTINUE / COURSE SELECT SCREEN / QUIT |
| Two players | `$83AE9E` | やっぱり つづける / ギブアップする / タイトルに もどる | Keep going after all / Give up / Back to the title | `$83B01B` CONTINUE / COURSE SELECT SCREEN / QUIT |
| From MAP SELECT | `$83AED5` | やっぱり つづける / もう いちど さいしょから / マップセレクトに もどる | Keep going after all / Once more from the start / Back to map select | `$83B052` CONTINUE / RESTART / COURSE SELECT SCREEN |

★ The 2P menu says outright that you give up; the US COURSE SELECT SCREEN hides that picking it ends the course as a
loss (or, for player 1, a draw: see Scoring).

![2P pause](img/jp_us_pause_2p.png) ![pause in a game from MAP SELECT](img/jp_us_pause_mapselect.png)

### Medal messages

At `$84F05E` (US `$83FADA`), after a cleared course once every course has the medal named. ★ All six were shown in Mesen
on both carts (`tools/tests/md_medal.lua`: a real clear of course 1 with the medal test forced to each message,
`83F98B:80` and `83F990:A9 0i 00 80 50`, Japan `$84EF0F`/`$84EF14`); the lines break as stored and nothing overflows. Each
Japanese message runs おめでとう！ / すべての(エキストラ)コースで / …メダルを とった あなたには / すてきな プレゼントが
あります / タイトルに もどり メニューを みてください: "Congratulations! You who have won [a medal / silver or better /
gold] on every [extra] course get a lovely present. Go back to the title and look at the menu."

| Case | Japan | US |
|---|---|---|
| A medal on every course | `$84F086` | `$83FB02` Congratulations! You got a medal for all courses! Go to the Title Screen and look at the menu! |
| Silver or better on every course | `$84F102` | `$83FB72` Great job! You got a silver or gold medal for all courses. ... |
| Gold on every course | `$84F183` | `$83FBEB` Way to go! You got a gold medal for all courses. ... |
| A medal on every extra course | `$84F200` | `$83FC5A` Congratulations! You got a medal for all EXTRA courses! ... |
| Silver or better, extra | `$84F27F` | `$83FCD0` Great job! ... silver or gold medal for all EXTRA courses! ... |
| Gold, extra | `$84F303` | `$83FD4F` Way to go! You got a gold medal for all EXTRA courses! ... |

★ The Japanese messages all say congratulations and promise "a lovely present"; the US ones vary the opener and drop the
present.

### ★ The draft medal messages (no pointer)

`$84F383`–`$84F4E5`, after the six in use: the ends of text rewritten in place.

| Address | Japanese | English |
|---|---|---|
| `$84F383` | みてください | "...please take a look." (the end of a medal message) |
| `$84F38B` | カービィの たのしい ダンスが みれます。 | "...you can watch Kirby's fun dances." (the end of a lost message, presumably about DANCE SELECT) |
| `$84F3A7` | おめでとう！ / すべての コースで きんメダル いじょうを とった / あなたには プレゼントが あります。 / なんと MAP SELECTで / EXTRAも あそべるように なりました。 / タイトルに もどり メニューで せんたくすると / マップを セレクトして あそぶことが できます。 | Congratulations! You who have taken gold or better on every course get a present. Guess what: EXTRA can now be played in MAP SELECT too. Go back to the title and pick it on the menu, and you can select a map and play. |
| `$84F46D` on | | shorter and shorter copies of the end of that one |

The full draft has EXTRA played through MAP SELECT; the game as shipped gives it its own title entry, PLAY EXTRA COURSE.
★ Pointed to by the first message's entry (`84F05E:A7 84F05F:F3`), it shows whole in the same box: seven lines, one
row higher than the messages in use (three line feeds before it, not four), its long second line nearly reaching the
right edge.

![the six US medal messages](img/medal_msgs_us.png)

![the six Japanese medal messages, then the draft](img/medal_msgs_jp.png)

### ★ The "closed" notice

| Japanese (`$83BBEC`) | English |
|---|---|
| ただいま かいそうちゅうで / えいぎょういたして おりません。 / またの おこしを こころから / おまちもうし上げております。 | We are currently closed for refurbishment and not open for business. We sincerely look forward to your next visit. |

A shop-door notice, the title of a menu with no items (`$83B7D9`), right after the MAP SELECT menu (`$83B7C1`). With
the unlock codes and `83B790:D9`, MAP SELECT on the title shows it in the title's oval; A then goes on to the map select
and B back (`tools/tests/tx_screens.lua MODE="closed"`). Probably what MAP SELECT said before it was opened up.

![the closed notice](img/jp_closed_notice.png)

### The copier warning

The Japanese warning (drawn, packed graphics `$938000`) reads 警告 / ビデオゲームのコピーは法律で禁じられています。
詳しくは取扱説明書を参照して下さい。 "Warning: copying video games is prohibited by law. For details, see the instruction
booklet." Below it Kirby Bowl has the English block with "ACCORDING TO COPYRIGHT LAW.", the European wording; the US cart
has only English, citing 18 USC 2319. Reached by flipping the battery-RAM mirror test (`808128:D0`; US `808126:D0`).

![the copier warning](img/jp_us_copier.png)

### Japanese words in the debug sound test

The sound-test names (`$88E818`) are partly Japanese in Latin letters (readings are interpretations): MUON 無音 silence,
BYOON びよーん boing, DAMEDAME だめだめ no good, SAWAYAKA / NIGIYAKA refreshing / lively, SAIGO the last one, YUMEYUME
dreams, BOSS KITA / BOSS DETA here he comes / he's out, BUTUKARI a bump, DAMEDESUYO that's not allowed, HENSIN
transforming, KAITEN spin, HUKIDASI / HUKURAMI spitting out / puffing up, KB KOKE / OTUKARE / RAKKA / MUISIKI Kirby
trips / is tired / falls / is knocked out, KETTEI confirm, KINSI not allowed, KUMO cloud, MEDETAI happy occasion,
MOJIDERU text appears, MZ water, POWERSUKA power whiffs, TOBIMASU off we go, TOGE spikes, YARARE being hit. YAMAYAMA,
ISHIKAWA, DE TOBI and BKHT are not settled.

## Regional differences found on the way

- Pause menu: ★ Japan's one-player pause menu reads やっぱり つづける / コースセレクトに もどる / タイトルに もどる
  (continue after all / back to course select / back to title); the two-player one has ギブアップする, "give up",
  in the middle (all three seen in Mesen; see "Kirby Bowl's text in English"); the US cart shows CONTINUE / COURSE SELECT SCREEN / QUIT (`$83AFE4`, `$83B01B`). The US text is all capitals, the European mixed case.
- Staff roll data: the US and European carts add a SPECIAL THANKS page (JIM WORNELL, DAN OWSEN).
- Europe against US, beyond the header: the PAL/NTSC branch in the boot check (`$80813B`), re-timed scripts in bank
  `$83`, a longer boot warning screen, and ★ a camera speed limit raised from 4 to 5 (`$80BA75`, `$80BA7A`, `$80BAA4`,
  `$80BAA9`). `$80BA55` moves the camera (`$38AC`/`$38AE`, the scroll) toward its target by an eighth of the distance
  plus one, at most 4 pixels a frame on each axis; Europe allows 5. 5 at 50 Hz is close to 4 at 60 Hz, which is
  probably why (a guess). From the code.
- ★ **Every difference between the US and European carts**, from a byte comparison (only about 8.6 KB of the European
  cart is not somewhere in the US one; the rest is the same data moved, with its pointers):
  - **Header and boot:** region byte 1 to 2, checksum; the boot's PAL test (`$80813B`) is `BEQ` in one and `BNE` in the
    other, so each cart shows the "not designed for your Super Famicom" screen (`$868000`) on the other system. That
    one byte is why both protection checks' stored sums differ (`$81801A`, `$878039`).
  - **Re-timed for 50 Hz, music untouched:** the sound banks `$95`-`$97` are the same, so the game's own waits were
    shortened instead: the cleared-course waits (`$80F5E5`, `$80F642`, `$80F670`, `$80F6AA`: 30/60/60/16 become
    25/50/50/13, exactly 5/6); about 260 waits in the course-clear dances (`$83DFFE` on), where two loops of 12 steps of
    5 frames become steps of 4, 3, 4, 3 ... frames to stay on the beat (this is what pushes bank `$83` 507 bytes on, so
    the medal message `$83F985` is at `$83FB80`); the between-holes countdown (`$83C753`/`$83C78F`: 15 to 11, 90 to
    60); object scripts in bank `$84` (speeds x1.2, times x5/6) and bank `$85` (one "wait 0" dropped); the Dedede
    fight scripts (waits about x0.8); and the camera limit above.
  - **The copier warning** at `$848000` says "ACCORDING TO COPYRIGHT LAW." where the US one cites "18 USC 2319"
    (graphics US `$93CB31`, Europe `$90F4FC`, and its palette).
  - **Pause menu** case, as above.
  - ★ **The controller pictures are recoloured** to the European pad's coloured buttons (US left, Europe right; run in
    Mesen with `tools/tests/eu_menus.lua` and `eu_demo.lua`):
    - **NAME ENTRY's controller:** ten tiles (`$74`-`$76`, `$7D`-`$80`, `$90`-`$92`) of the block at `$8AF2F9`, loaded by
      entry 4 of `$80CC81` from the members-list set-up (`$81ED48`), lose the small "Nintendo" lettering and the captions
      under SELECT/START. The eight colours at `$98F1E8` (BG palette 4) turn from lavender and purple to blue X, green Y,
      red A and yellow B.
    - **DEMO PLAY's controller** (object 6, drawn by `$849444`): the attribute bytes of its four button sprites
      (`$899247`-`$899251`) pick red A, yellow B and green Y instead of teal, while X stays teal. Three dot tiles in its
      sprite graphics (loaded by `$80D278`, entry `$14` of `$80CE45`, from `$80F1C1`) are recoloured to match.

![NAME ENTRY's controller, US and Europe](img/eu_nameentry_pad.png)

![DEMO PLAY's controller, US and Europe; below, with A pressed](img/eu_demo_pad.png)
  - ★ **The course result card's count-up** (`$83CEE7`): each hole score on the RESULT card (`$83CE12`, after a cleared
    course) appears after the wait in the table's high byte. In the US cart that is 18 frames per hole (up to 126, then
    158 and TOTAL at 196); in the European cart it is 13 (up to 91, then 117 and 148). That was measured in Mesen
    (`tools/tests/eu_card.lua`). The last gaps keep their real time, but the per-hole step is shorter than 5/6 (15), so
    the European count-up runs about 13% faster.

![RESULT card at the same real time: 0.9 s, and about 2 s (US left)](img/eu_card.png)
  - ★ **The members-list stars scroll faster** (`$81EBB5`): the star background of MEMBERS LIST and NAME ENTRY steps
    1 pixel every 4th frame in the US cart (15 px/s) and every 2nd in Europe (25 px/s), measured in Mesen
    (`tools/tests/eu_scroll.lua`). The Japanese cart and the Switch Online dump step every 4th frame, as the US cart
    does. Keeping the speed would need a step every 3.3 frames, so this one is faster on purpose, or a rounding choice,
    not a match.
  - Nothing else (courses, music, other text) is in one cart only.
- ★ **Every difference between Kirby Bowl and the US cart.** The game plays the same: all ten layers of every hole,
  the starting lives and tomatoes, the medal and ranking tables, the demo recordings (4,125 bytes) and every timing are
  the same. What differs is around play (`tools/jpdiff.py` for the bytes, `tools/codediff.py` for the code;
  `tools/tests/jd_screens.lua`, `jd_menus.lua`, `jd_hole.lua` in Mesen):
  - **The cart:** 10 Mbit against 8 Mbit; the data banks moved as whole blocks (Japan `$8C`–`$97` is US `$8A`–`$94`,
    sound `$99`–`$9B` is `$95`–`$97`, courses `$9C`–`$A5` are `$98`–`$9F`), and the code banks were rearranged (the
    members, save and ranking code of Japan's bank `$88` is in the US bank `$81`). RAM for the course, hole, lives,
    tomatoes and ball is 2 bytes higher in Japan. Object types 3–8 differ (Japan's title has more objects), and music
    tracks from `$84` on are one lower in the US cart.
  - **Title and attract:** the kana logo on a star field with Kirby popping out of the cup to BYOON, against the US logo
    on its checker panel; ©1994 against ©1994 1995. Japan's attract mode alternates the Japanese intro story with the
    demos; the US one plays demos only. OPENING DEMO (track `$83`) is Japan's only extra music.
  - **Sentences in Japanese, menus in English on both:** the pause menu (above), the DEMO PLAY captions (きほん ルール
    against Basic Rule) and the medal messages. Every other screen has the same layout and the same English text.
  - **Two holes are stored differently but play the same:** 8-2 sits four columns further right in a grid of the same
    size, and 8-6 is the same 10 × 5 hole padded to 44 × 12 in Japan and 12 × 8 in the US. A shot traced on 8-2 every
    frame moved the same way on both carts, and the screenshots match pixel for pixel.
  - **Japan only:** the debug menu, map select and sound test, the VRAM viewer, the FLIGHT REC. recorder, the second
    course lookup, the spare course copies, the test courses, the old 2P enemy layouts and one more stray object layer
    (slot 248, Dedede's room with a layer too big for it). The US only has its title graphics and the US copier text.
  - ★ The block of pointers and records near DEMO PLAY's code (Japan `$87DF1C`, 3,676 bytes; US `$88D8EC`, 4,535 bytes)
    is the DEMO PLAY captions; the US one is longer only because English takes more bytes.

![Kirby Bowl and the US cart: title, and the title menu](img/jp_us_title.png)

![the one-player pause menu](img/jp_us_pause.png) ![a DEMO PLAY caption](img/jp_us_demo_caption.png)

![hole 8-2 on both carts: stored four columns apart, played the same](img/jp_us_hole82.png)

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
- `tools/make_ips.py` writes and checks the patches in `patches/`; `tools/port_mapsel.py us.sfc jp.sfc out.sfc` builds the
  US cart with the ported map select
- `tools/emu/run.sh script.lua [us|eu|jp|tee]` runs a test headless from a blank save; `tools/emu/lib.lua` has the menu
  walks (`to_game1p`, `to_game2p`) and a savestate shot search (`shot_search`); `tools/tests/*.lua` are the checks above
