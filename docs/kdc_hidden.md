# Kirby's Dream Course / Kirby Bowl: Debug features and unused content

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art).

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
| `A487-44D0` `E787-4400` `6687-4460` | `81B038:C2` `81B039:F3` `81B03A:88` | Start during play opens the debug menu instead of pausing (the pause call `JSL $83AE27` becomes `JSL $88F3C2`). L/R change page, Up/Down move, Left/Right change a value (★ by 1; holding Y, B, A or X makes the step 10, 100, 1000 or 10000 on FULLSHOTLEVEL, STOCK, SHOT and VITAL SUPER, while TM SELECT and VITAL UPDOWN always go by 1. The step table `$88F563` has hex steps too, for a kind of row that none of the three pages has), Start leaves. In a two-player game the Start must come from the player whose turn it is |
| `0F3E-1F67` `3F3E-1FA7` | `80EDF6:41` `80EDF7:E1` | The course select becomes the map select and sound test (`JSL $88DFAD` becomes `JSL $88E141`) |
| Action Replay `7EED3D17` | RAM | Use with the debug menu: page 3 writes its TM SELECT value to the screen-layer register, and that value starts at 0 (a blank blue screen) because the loader below never runs |

Checked in Mesen on Kirby Bowl (Japan): all three menu pages open from a two-player game (`tools/tests/jp_debug.lua`;
page 3 with `$ED3D` set to `$17` once), and the map select opens from the two-player menu and starts ONE PLAYER MAP 1
(`tools/tests/jp_mapselect.lua`). Start closes the menu again (entered once, left once). The US and European carts have none of
this code or text.

![page 1](img/jp_debug1.png) ![page 2](img/jp_debug2.png) ![page 3](img/jp_debug3.png) ![map select](img/jp_mapselect.png)

### ★ The debug settings were kept in the save file

`$88F218` (no caller) loads fourteen settings from battery RAM `$701B2E`–`$701B48` into the flags the menu edits, and
`$88F356` (called when the menu closes) writes them back. Any value out of range, or Select + X held, resets them all:
JOY2 USE on, the rest off, FULLSHOTLEVEL `$3F`, TM SELECT `$17`. TM SELECT has no range test: it is only cut down to the bits of `$17`.

| Flag (RAM) | Save | Read by the game? |
|---|---|---|
| JOY2 USE `$ED2B` | `$701B2E` | no |
| ABILITY `$ED2D`, FULLSHOT `$ED2F`, STOCKVITAL `$ED31`, MAPSELECT `$ED33`, TEE SET `$ED37`, ANGLE FREE `$ED41`, PROC OVER `$ED39` | `$701B30`–`$701B46` | no: only the loader and saver touch them (★ also checked for indexed, long and battery-copy reads in all three carts) |
| FLIGHT REC. `$ED3F` | `$701B48` | ★ yes, through the battery copy, but only by uncalled code: a recorder for user demos (below) |
| ANG-DIR `$ED35` | `$701B40` | yes, `$80EDCB` |
| USER DEMO `$ED47` | `$701B3C` | ★ by the uncalled demo start `$81D7C9` (play the user's recording) and at `$80F344`/`$80F364` (not traced) |
| SLOWMOTION `$000A` | `$701B3E` | set by the soft reset too; ★ nothing in the code reads it, and no run did |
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

## Copy protection and codes

The game sums the words at `$808117`–`$80814B` (Japan `$808119`–`$80814D`: the battery RAM mirror test and the
region test of the boot) against the word at `$81801A` and keeps the result in `$3798`; anything but 0 switches on the
known crippling effects. It is redone at `$81BED1` and `$83B5D4` (Japan `$81C78F`, `$83B48F`). No code above touches
those bytes, and `$3798` read 0 in every run.
Three more effects, from the code and not run: with a failed check a game over wipes the battery RAM (`$80F45C`), a hole in one gives no life and a cleared hole no
tomatoes (`$80F603`–`$80F64E`), and the refill in a two-player game is one tomato (`$80C80E`).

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
| `$81B6EC` (`$81BFAA`) | **A launch angle you could choose** (from the code). `$D9B6` is more than a fly shot flag: it is the angle the ball leaves at, in degrees, 0 on the ground, 60 for a fly shot and 65 for Hi-Jump. This routine moves it to the next multiple of 30, up or down, 60 at most (table `$81B891`); its table was never finished, for up from 0 to 14 degrees stays put, so it could not leave the ground, as its twin `$81B6C3` moves the aim to the next multiple of 45 for L and R. Up and Down now only switch between 0 and 60 |
| `$86844C` (same) | A second copy of Kracko's draw routine `$84E217`, byte for byte (61 bytes). The course intro that shows Kracko uses the one at `$84E217` |
| `$878085` (same) | Stops one of the eight animation slots by its number. Every caller found uses `$878087`, two bytes on, with the slot's offset |
| `$85AD9A` (`$85B831`) | Would take away the snoring sound's object in the GAME END scene, but it stands after an endless loop |
| `$81A40A`, `$80948F`, `$80B5CA`, `$83AEDA` (`$81ACC8`, `$809491`, `$80B7A9`, `$83AD5A`) | Small leftovers: a sprite-object setup wrapper, a second entry to the object creator, an APU port 1 clear joining the sound tail, and a cut-down twin of the pause opener |

The auto-scroll `$809DA9` is not on the tool's list: the bytes `A9 9D 00` (an `LDA #$009D` in untraced code at
`$87E899`) pass for a 24-bit pointer to it. It is in the table because nothing calls it.

★ **The rest of the list, sorted** (US addresses; Japanese ones where the same code was found):
- **Small helpers nothing calls**, real code but not worth a row: the friction part of a roll `$818BE1` (`$81949F`), which the roll in use has inside it; a background streaming setup `$83A46F` (`$83A2EF`;
  `$83A456` is the one in use); a 2-bit sign test `$82EDC7` (`$82EB77`); one that empties the draw lists `$808AE1`; a cut-down frame
  routine `$808F4A`; a fade-in `$808FE8` and fade query `$80900E`; two that count through an object's script threads, `$809D5A`, `$809D72`; script
  argument readers `$809D87`, `$809D8E`, `$809D93`; an object handler `$809E7F` (the default one without the scroll);
  a shift `$80A4A4`; empty or wrapper entries `$82E6A0`, `$82E6A7`, `$82C852`, `$82D965`, `$82D981`, `$809C75`,
  `$80BBAA`, `$80BBBF`; and `$81A2A7`, a dispatch whose three entries are all a bare `RTL`.
- **More of them, found when every routine got a name** (`disasm/us/labels/`; from the code, no caller found): setters for the brightness `$8084B1`, the BG mode `$8084EF` and the
  sprite setup `$808508`, `$808528`; a wait for the screen to be on `$8084D6`; an older drawer of sprite layouts `$808A1A`; a restart of a scripted sprite
  `$80944F`; `$80E437`, which sets a frame and waits in one call; a text box at one fixed place `$83B3B4` (Kirby Bowl draws its opening story with it, `$83B23B`);
  `$83AEC2`, which copies the HUD's edges and sends both players' star rows in one go; a lone return `$848D8E`. Loader entries no caller asks for: 3 of
  `$80CD89` (text), `$0F` and `$13` of `$80CE45` (sprites), 6 and `$12` of `$80D2FE` (colours), 7, 10 and 14 of `$80CABC` (screen layouts).
- **Switches with nothing behind them** (from the code): `$1014` would turn all sound effects off, but nothing sets it. The title demo flips `$6A66` and then goes on
  the same way whatever it holds (`$80F15D`): in Kirby Bowl it picks between the opening story and a demo. Script command `$18` (`$809AB6`) reads its table from the wrong bank; no script uses it.
  Of the 45 commands of Kirby's animation scripts (`$8780E9`) his 51 animations use 30.
- **A slip in the random list** `$808EDD` (table above, from the code): its search for a free place uses 8-bit X, but the step that starts over is assembled for 16-bit X, so
  the processor would meet a `BRK` there.
- Two that were on this list are in use: `$85F307` is the flash behind the 16 stars after the King Dedede fight is won (object type `$E5`, made at `$85F271`),
  and `$859E44` one piece of the star burst in the CONTINUE scene (type `$BD`, made at `$859D96`).
- **Normal code the runs did not reach:** `$82CAD7` (the in-air half of Needle; ★ its entry `$82CAA5` has since run,
  `tools/tests/ab_phys.lua`) of the per-ability table `$82C90A`;
  the tile-type `$60`–`$6F` handler `$82858D` (`$8285AF`, `$8285CB`); entries 2 and 3 of the script sub-op table
  `$809B10` (`$809B26`, `$809B2E`) and script op `$0F` (`$809B54`).
- **Tracer noise**, data read as code or code after data: `$83FA24` and `$81FC95` (lost M flag inside the medal
  message and the ranking), `$82CA95`, `$82DCF7`, `$828589`, `$809B4C`, `$80D663`, `$808288`, `$82E158`, `$829CAB`,
  `$81F0FA`, `$81F91F`, `$81DFD1`, `$80CFF8`, `$81EECA`, `$859B87`.

Nothing like the prototype's tile viewer turned up in the US cart (the Japanese cart has one, [above](#-a-vram-viewer-in-the-japanese-cart)).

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
  restarts the course with three lives (the counter shows 2); GAME END plays a star animation and leaves.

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
  moved, or like the end of an older, longer build (?). ★ Right behind it lie 280 more bytes of old code (`$82EE85`), and at least eight
  other banks end with a repeat of their last bytes: the list is in [cart against cart](kdc_versions.md#debug-and-leftovers).
- **20 are normal screens no Japanese run reached:** the DEMO PLAY menu (`$87DBD3`, from `$80ED8E`), the course ranking
  (`$88DFFD`), the erase-file branch of the course select (`$88D744`-`$88D8EF`), the game-over scripts (`$85B39D`, and
  GAME END `$85B3A8`; entry `$15` of that object's table, `$85B47E`, is a byte-for-byte second copy of GAME END), the
  Needle entry `$82C85E`, script op `$0F` (`$809B56`).
- **32 are tracer noise:** lost M flags, DMA lists and tables read as code, and a dead tail after an endless loop
  (`$85B831`).

More of the Japanese cart's own, from the code:
- The prototype's screen drawer (`$88A1C6`–`$88A6F3`, see [Special Tee Shot](tee.md)) is there whole, and nothing calls it.
- ★ **The title's star has two pictures it never shows.** The small star that flies off as Kirby leaps out of the cup should change its picture twice. The numbers of the second and
  third are loaded (`$889E39`, `$889E46`) and overwritten by the next instruction, so it keeps the first.
- ★ In the opening story, a routine for Kirby at rest (`$89814F`) cannot be reached: the story takes him away first. A drawing routine at `$899509` has no pointer.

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
`$88D8EC` (see [Kirby Bowl's text in English](kdc_text.md)); in Mesen a demo read it 306 times and the thirteen dances never.

![DEMO PLAY: demo 1, its title, a caption, a later one](img/demo_captions.png)

**DANCE SELECT** is title entry 5 (`$83B879`): 1PLAY DANCE (DANCE01–08), 2PLAY DANCE (DANCE01–04) and DRAW DANCE. It keeps
nothing in the save and lists everything at once. ★ The title menu shows it once every extra course has silver or
better (`$EAB1`), while SOUND ROOM needs only a medal on every extra course (`$EAAF`), MAP SELECT gold on every normal
course and PLAY EXTRA COURSE silver on every normal course (`$83B7A7`; read from the code). The saved prior art has SOUND
ROOM needing silver too.

**★ Instruments nothing plays.** The music and effects pick from 78 instrument settings made of about 24 samples. Every sample is
used by some track or effect; two settings, `$1C` and `$1E`, are picked by none. Both are variants of the sample at `$B0DD` that
settings `$1D` and `$1F` play, so nothing new to hear. From the US cart's data.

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
- **Kirby seen from behind, turning and swaying** (graphics `$8EAFC6`–`$8EB7A6`): the pose groups never ask for these
  seven frames (group 4, poses 0 and 2 and the first set of 1 and 3; the dances at `$85CDDC` ask for poses 1 and 3 in
  sets 1–6 only), but ★ they are not unused: the course intros load the same graphics straight from their own lists in
  bank `$86` (`$86C259`–`$86C28F` for player 1, `$86DCDB`–`$86DD11` for player 2). The intro object (type `$C5`,
  `$869340`) runs one script per course (table `$8693B0`); those of course 3 (`$86A2EA`, the extra course 3 too),
  course 5 (`$86AA61`), 2P course 3 (`$86DF13`) and player 2 in 2P course 4 (`$86CA02`, through `$86C499`) play the
  animation. In Mesen the course 3 script ran with the intro forced to it (`tools/tests/ps_p86.lua`): Kirby faces away,
  turns and sways, turns the line-up of enemies into stars one by one, then curls up and rolls off.
  Earlier coverage runs only took the intros of courses 1, 2 and 8, which is why it looked unused. The other three
  courses' scripts are from the code. In all 37 bank `$86` lists have no loader
  (`$86C23E`, `$86C247`, `$86C250`, `$86DA33`, `$86DAE1`, `$86DB36`, `$86DB58`, `$86DB9C`, `$86DC8A`, `$86DC9C`–`$86DCDB`, `$86DD35`, `$86DF0A` and the ones right behind some of these,
  and `$86C02A`, a copy of `$86BF49`). Most are player 2's copy of frames only player 1's intros use, and their graphics are all loaded through other lists.

  ![The course 3 intro](img/gif/course3_intro.gif)
- ★ **A sprite layout no table points to,** `$899684` (Japan `$8B9CC0`), between player 1's frames 8 and 9: player 2's
  frame 8 byte for byte, but reading player 1's priority word. Not drawn, since it would show player 2's tiles.
- Group 0's second set, a plain round ball, cannot be asked for (its one caller passes 0); the same picture is used in play.
- ★ **One of the 47 play frames is never used: frame 8** (`$899645`; `tools/poses.py` walks all 51 animations at `$879ADE`, picked
  by `$D7D4`, and the code's own frame tables). It is pose 6 with a three by two block of tiles over it, and the layout no table points
  to is right behind it, so the two look like one dropped pose of both players. ★ Its picture seems to be gone: the block sits in front of his lower
  two thirds, in tiles no play list loads for him, and drawn with each of the 77 larger graphics lists it is a jumble. Every byte position of the US and Japanese carts
  was also scored by how well the tiles' edges meet in this layout (known poses score well): nothing like Kirby came up. A picture stored as two
  separate pieces, or packed in the Japanese cart, would be missed. The others all have a use, some a rare one: 41 and 42 are the UFO's dizzy face (animation `$27`).
  From the code, every way in followed: the script engine at `$809564` can step a frame by one (`$809A92`–`$809A9E`), but its only two scripts that
  draw Kirby (`$879A17`, `$879A26`) hand over to those animations at once, and `$85B809` adds 6 to a number that is only ever 0 or 1 (`$85B539`).
- 64 of the 130 pose lists were never loaded in any run (the dances, the medal catch and all the coverage runs); their graphics are
  also in the play lists.

- ★ **The enemies hide nothing.** Every enemy is one to three layouts copied to RAM (`$82B832`) and two to five blocks of 9 tiles, picked by
  short tables its behaviour steps through (`$859238`, `$8596F3`, `$859723`). All of them are used, and their tiles lie end to end in the cart;
  the only gap, two blocks at `$948FC0`, is a scene's (`$86C354`). `tools/enemy_pics.py` prints the lot (from the code).

![the normal pose, then the seven from-behind frames of the course 3 intro](img/pose_unused.png)

## ★ Leftover screens, text and graphics

**★ Every byte of the US cart, sorted.** The emulator runs, the hole tables and the pointers in the code account for all but 4,807 bytes, half a percent (`tools/rebuild_check.py us`;
14,693 in Kirby Bowl). What no run reached is nearly all things that do have a pointer: scene scripts, rare graphics, course colours. The larger pieces that have none are listed in this part. Two pieces looked lost
and are not: the 5 KB strip of rolling digits at `$8D8000` is the ability card's countdown (`$84A584`), and the six one-colour palettes at `$98DBF0` are
loaded by `$838B6E`. The palettes (bank `$98`) hold one real find, player 2's under-water colours ([How it plays](kdc_play.md#-when-two-balls-meet)).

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
  items above and below.
- **Japanese cart, spare course data.** Bank `$A5` has a second copy of 32 course headers (MAP00–MAP37, `$A5F347`)
  and their data, the same bytes as the ones in use; the course tables never point there. ★ Pointed at in Mesen, the
  copy plays exactly like MAP00 (`tools/tests/co_hole.lua`). Bank `$A7` is a second such copy (layer 8 of 42 holes).

### ★ King Dedede's unused pictures

Two things of the last fight are in all three carts (Japan's copy of the tiles is at `$928B40`), and no code asks for them. Both were **forced** in Mesen on the US and European carts with
Game Genie codes (`tools/tests/show_dedede_roll.lua`); Kirby Bowl was not run, and no codes were worked out for it.

| Game Genie (US and Europe) | Address:value | Effect |
|---|---|---|
| `D43F-3DB2` `FCB5-44FA` `D0BC-4F2A` `33BC-472A` `33B8-47FA` (all five) | `87E712:02` `879078:1A` `8790A7:04` `8790AF:EE` `8790BC:EE` | Beaten and thrown out of his machine, King Dedede curls up and turns round once instead of shaking his head |
| `F566-14FE` | `878D88:17` | He laughs (?) in his entrance, where he otherwise stands still before he jumps up to fetch his machine |

- **King Dedede curled up, turning once like a top:** eight frames, `$1B`–`$22` of his frame table (`$87EBE4`), seen from the back, the side, the front and the other side. They have
  tiles of their own (`$8FE6A4`) that are never unpacked: the loader `$87EB48` takes them only for A = 0 or 2, and both its callers (`$86FD74`, `$87E714`) pass 1. With the codes the turn lasts
  about half a second (4 frames a picture, 3 in Europe) and the ending starts as usual. The red wreck of his machine behind the second and sixth picture is not part of the drawing: it comes from forcing them, because those two frames also ask
  for layout `$13`, which is the machine's. What the turn was for is not known.
- **A pose that is loaded and never shown,** frame `$17`: he leans back with his mouth wide open and one arm raised, which looks like a laugh (?). Its tiles are unpacked for every fight.
- **Seven spare numbers in the fight's timer** (`$87895B`, from the code): behind the one in use, 360 frames, stand 240, 180, 120, 60, 60, 30 and 10. The timer is the one for his enemies, and its index is only ever set to 0.
  It looks as if they were meant to come faster and faster (?).

![King Dedede curls up and turns round once; slowed to a quarter](img/gif/show_dedede_roll.gif)

![the eight frames of the turn; the wreck behind two of them comes from forcing them](img/show_dedede_roll.png)

![his entrance: the usual pose, the unused one](img/show_dedede_pose.png)

### ★ More pictures and lists nothing asks for

From the code and the data, not run. The addresses are the US cart's; the pictures and layouts are in Kirby Bowl and the European cart too.

- **The ball spinning on the spot:** four pictures (`$90BF4A`–`$90C3C9`, Japan `$92DF24`). Only Kirby's animations `$11` and `$12` (`$87A3E3`, `$87A3F7`) show them, and nothing starts either. Animation `$17` is `$16` again
  and never started.
- **A fourth, smallest size of the outlined ball** (`$92CE7D`, 288 bytes; Japan `$9587E0`). The three larger ones are used (animation `$0D`); this one is only in two lists that no script sends (`$87ABAB`, `$87CA18`).
- **The UFO's fourth picture** (`$8FBEA4`, 288 bytes; Japan `$91DC39`). On two kinds of slope the UFO has four pictures, but the count at `$85AFB0` says three, so the last is never shown.
- **Four sprite layouts of a tumbling Kirby** (`$89C01B`, Japan `$8BC657`) that no table names: the tumble of the lost life and the course intros (`$89BF5B`) on other tiles and colours, so
  probably player 2's (?). In the last of the four every row sits 8 pixels too low.
- **Marks behind the sprite digits.** The table of the digits 0–9 (`$89B247`) goes on for seven more entries: a small mark high, low and both, a star small and large, all just left of where a digit goes, and the
  two sparkles of the score card. Every reader found asks for a single digit.
- **An enemy layout moved one pixel to the right** (`$89D214`, a copy of `$89D1F6`; Japan `$8BD850`), in none of the enemies' lists.
- **Six graphics lists for the empty ability card** (`$849E89`, `$84A0C5`), three for each player: they look like three more frames of it (?), but the place they name (`$939400`) holds other pictures now.
- **Colours:** seven in front of the seven steps of the freezing water (`$98C220`; the same seven stand twice more, at `$98E030` and `$98E6F0`), and 65 behind the gauge's (`$98F742`, Japan `$98C706`).
- **Numbers and bits of script:** a second copy of a slope table (`$818C2C`, the one in use is `$819B45`), sixteen words 0, 5, 10 … 75 (`$81C416`), two pointers at `$858CC7`, and 31 bytes of Kirby's animation 9 once more (`$87A50E`, the same as `$879B66`).

### ★ Scraps behind the last data of a bank

Some banks of the US cart were not cleared before the final build, so pieces of other data show behind the last byte in use. Nothing points to them, and most have lost their start, so what they
showed cannot be told. Read from the data.

| US | Bytes | |
|---|---|---|
| `$98BC02` | 1,022 | the middle of a packed picture, about 35 shaded tiles of 16 colours. In none of the other carts, the prototype included |
| `$98FDC0` | 557 | the end of a packed set of 256 tiles of 4 colours, the last 26 all the same X. In none of the other carts |
| `$98FFED` | 17 | a small packed map, whole: 22 by 10 cells in plain bands. No reader, and not in the other carts |
| `$96FF9D` | 98 | the end of a packed block, perhaps a map (?). Not in the other carts |
| `$95FF0E` | 234 | the end of a packed block of bank `$8D` once more (`$8DFEFC`). Kirby Bowl has it at the same address, the European cart does not |

The European cart has other bytes at `$98FDB4` (588): the bottom 12 lines of a shaded, slanted square, stored in a way the SNES cannot show, so perhaps the source of a ground tile (?).
