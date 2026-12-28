# Kirby's Dream Course / Kirby Bowl (Super NES)

Read from the code of the US, European and Japanese carts and checked in Mesen 2 (headless). ★ marks what was not in
the saved prior art. Addresses are `us/eu` then `jp` where they differ; the US and European carts share every address
used here.

**The notes, by file** (sections in each):

- [Codes](kdc.md): [Button codes](kdc.md#button-codes), [Unlock codes](kdc.md#-unlock-codes), [Game Genie codes](kdc.md#game-genie-codes), [RAM addresses](kdc.md#-ram-addresses), [IPS patches](kdc.md#-ips-patches), [Tools](kdc.md#tools), [How the code is built](kdc.md#-how-the-code-is-built)
- [How it plays](kdc_play.md): [Abilities](kdc_play.md#-abilities), [Scoring, medals and ranking](kdc_play.md#-scoring-medals-and-ranking), [The save file](kdc_play.md#-the-save-file), [Holes, objects and demos](kdc_play.md#-holes-objects-and-demos), [Medal editor (known) and how it is gated](kdc_play.md#medal-editor-known-and-how-it-is-gated), [Controller 2 in the King Dedede fight](kdc_play.md#-controller-2-in-the-king-dedede-fight)
- [Debug features and unused content](kdc_hidden.md): [Switched-off flags](kdc_hidden.md#switched-off-flags), [Japanese debug menu and map select, without a patch](kdc_hidden.md#-japanese-debug-menu-and-map-select-without-a-patch), [A VRAM viewer in the Japanese cart](kdc_hidden.md#-a-vram-viewer-in-the-japanese-cart), [Copy protection and codes](kdc_hidden.md#copy-protection-and-codes), [Routines nothing reaches](kdc_hidden.md#-routines-nothing-reaches), [Sounds](kdc_hidden.md#-sounds), [DEMO PLAY, DANCE SELECT and the dances](kdc_hidden.md#-demo-play-dance-select-and-the-dances), [Leftover screens, text and graphics](kdc_hidden.md#-leftover-screens-text-and-graphics)
- [Kirby Bowl's text in English](kdc_text.md): [Kirby Bowl's text in English](kdc_text.md#-kirby-bowls-text-in-english)
- [Region differences](kdc_regions.md): [Regional differences found on the way](kdc_regions.md#regional-differences-found-on-the-way), [Switch Online dumps](kdc_regions.md#switch-online-dumps)
- [Cart against cart](kdc_versions.md), the programs compared: [Kirby Bowl's program against the US cart's](kdc_versions.md#-kirby-bowls-program-against-the-us-carts), [The European cart against the US one](kdc_versions.md#the-european-cart-against-the-us-one), [From Special Tee Shot to Kirby Bowl](kdc_versions.md#-from-special-tee-shot-to-kirby-bowl)

## Button codes

| Where | Buttons | Effect | Status |
|---|---|---|---|
| During play (flag `$16CD` set) | Hold L + R + Select + Start, on the pad of the player whose turn it is | ★ Soft reset to the title. `$808329` / `$80832B`. Run on all three carts | new, verified |
| Members list, cursor on file 5 | Pad 1: X, X. Pad 2: R, A, Y | Medal editor (see [Medal editor](kdc_play.md#medal-editor-known-and-how-it-is-gated)) | known |
| Members list | L + R + A | Rename a member | known, not re-tested |
| Name entry for a new member, pencil on OK | Hold Y, press B | ★ The member is saved and the game goes back to the members list instead of on to the course map. `$81E202` / `$88C5BA` | new, verified on US; same code in EU and JP |
| Japan only, nothing calls it (`$88F218`) | Hold Select + X | ★ Resets the debug settings kept in the save file (see [the debug menu](kdc_hidden.md#-japanese-debug-menu-and-map-select-without-a-patch)) | new, code only |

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

## Game Genie codes

Each code changes one ROM byte. "Verified" means run in Mesen in a one-player game on that cart
(`tools/tests/codes.lua`), with the copy-protection result `$3798` still 0. The Japanese ports are the same instruction found
at the Japanese address.

| Effect | US / Europe | Japan | Status |
|---|---|---|---|
| ★ No life lost when the tomatoes run out | `C2E5-4F64` (`80F876:AD`) | `C264-4D01` (`818821:AD`) | new, verified on all three |
| ★ The shot counter never goes up | `82AD-14AF` (`80C50B:BD`) | `82AC-4D0D` (`80C0A1:BD`) | new, verified on all three (two shots). A finished hole is then stored as 0 shots and never counts as a hole-in-one (from the code); a course total of 0 wins gold and first place (run with the scores poked in) |
| Start with 5 / 7 / 9 lives | `D0A9-4F6D` `D1A9-4F6D` `D6A9-4F6D` (official) | ★ `D083-37D4` `D183-37D4` `D683-37D4` | Japan new; all three verified in Japan, 9 lives on all three carts |
| Infinite tomatoes | `82CF-4D6E` (official) | ★ `82CB-CD63` (`83AA92:BD`) | Japan new, verified |
| Never gain tomatoes | `82CD-4D0E` (official) | ★ `82C6-CD03` (`83AA81:BD`) | Japan new, verified; the official code too. Both also stop the refill to 4 after a lost life |
| No life lost out of bounds | `82E2-4DD4` (official, `80F8D0:BD`) | ★ `C265-44A1` (`81887B:AD`) | Japan new, verified: a fly shot off the first hole cost a life on the plain cart and none with the code (`tools/tests/oob.lua`) |
| Start with 1 / 2 / 3 tomatoes ("strawberries" in the official list) | `DFAD-1F0D` `D4AD-1F0D` `D7AD-1F0D` (official) | ★ `DF8B-44A7` `D48B-44A7` `D78B-44A7` | Japan new; all three verified in Japan, 1 tomato on the US cart |
| ★ Low gravity: fly shots go higher and stay up longer | `3D21-3704` (`80DB6D:E0`) | `3D24-340F` (`80D729:E0`) | new, verified on all three: the same fly shot topped at 1.64 instead of 1.01 and stayed up 377 frames instead of 203. The gravity word is also read by some objects and the UFO landing |
| ★ High gravity | `6D21-3704` (`80DB6D:80`) | `6D24-340F` (`80D729:80`) | new, verified on all three: top 0.69, 95 frames in the air |
| ★ Super bounce (the shot still ends) | `5D2F-1D67` (`80DD12:70`) | `5D2A-4764` (`80D8CE:70`) | new, verified on all three: 413 frames in the air instead of 203 |
| ★ Near-endless bounce | `5E2F-1D67` (`80DD12:7F`) | `5E2A-4764` (`80D8CE:7F`) | new, verified on US and Europe: bounced for about 40 seconds (48 on the 50 Hz cart) |
| ★ No bounce: the ball stops dead where it lands | `EE2E-4707` (`80DCFD:FF`) | `EE28-4404` (`80D8B9:FF`) | new, verified on all three |
| ★ No rolling friction: a ground ball never stops (both codes) | `6D6A-CF61` + `6D67-3701` (`818AC6:80`, `818B3D:80`) | `6DB6-3FD0` + `6DBE-34A0` (`819384:80`, `8193FB:80`) | new, verified on all three: still rolling after 700 frames, so the shot never ends by itself |
| ★ Max power on every shot, wherever the gauge stops | `7AA3-CFA0` (`81C2E7:3C`) | `73AB-CFD1` (`81CA94:3E`) | new, verified on all three: the power lookup reads the gauge's maximum instead of its position |
| ★ Keep your copy ability when a life is lost | `C2EA-3D0D` (`80F3C1:AD`) | `C23A-34A7` (`80EFCB:AD`) | new, verified on all three (`tools/tests/gg_ability.lua`). The ability already survives being used; only a lost life clears it |
| ★ No life lost in the King Dedede fight | `3C3A-4F23` (`87E8C7:EA`) | `3CA3-4441` (`89C8E8:EA`) | new, verified on all three: the fight's own life loss (`$87E8C4`) kept 2 lives (`tools/tests/pr2_lives.lua`). With the two codes above that is every life loss in the game. King Dedede's arrival at the tee (`$8788C5`) still empties the lives and ends the fight |
| ★ Retry the hole: the 1P pause menu's COURSE SELECT SCREEN restarts the hole (all four codes) | `8CEE-1D0D` `60EE-1D6D` `6DEE-1FDD` `0BEE-1F0D` (`80F1F1:BA 80F1F2:84 80F1F4:80 80F1F5:49`) | `8A3D-CDA7` `603D-CFD7` `6D3D-CF67` `093D-CFA7` (`80EE03:BC 80EE04:84 80EE06:80 80EE07:45`) | new, verified on all three (`tools/tests/pr2_retry.lua`): back on the tee of the same hole, shot 1, enemies reset; lives and tomatoes stay as they were, earlier holes keep their scores. The option's return (`$80F1F0`) skips the lives reset and the course map and goes to the course start (`$80F23F`). The course's play count in the save goes up each retry; from the code, a 2P give-up restarts the hole too |
| ★ UFO fuel never runs down | `C228-440B` (`82D4B9:AD`) | `C221-C406` (`82D269:AD`) | new; on US and Europe the fuel `$D762` (615 frames) stopped counting, but the UFO still came down on contact, so a longer flight was not shown |

The new physics codes were run with `tools/tests/gg_phys.lua` (one shot from a savestate, with and without).
A one-byte "bigger cup" (`82ADBC:80`, skipping the cup's centre test) made no difference, and none was found for
holing out from anywhere.

![the tee after a lost life: as is, and with the keep-ability code](img/gg_keep_ability.png)

![retry the hole: the pause menu, and back on the tee of hole 3](img/retry_hole.png)

The official codes are for the US cart; the European cart has the same bytes at the same addresses, and the three
run there (9 lives, tomatoes-out, shot counter) worked. The lives value is the number shown on the screen, and at 0 there is still one try:
the codes named 5, 7 and 9 lives write 4, 6 and 8.

RAM, for Action Replay users (`jp` is two higher): lives `$7ED7F4`, tomatoes `$7ED7F0`, shot counter `$7ED82A`
(starts at 1), course picked on the map `$7ED7BE` (0-based; 8 is the Dedede fight), highest course on the map
`$7ED7BC`; from code only, the course and hole being played are `$7E6A5A` and `$7E6A5E` (0-based, doubled copies
at `$6A5C` and `$6A60`).

## ★ RAM addresses

Gathered from the sections of these notes, US cart (Europe the same). Action Replay codes are `7E` + the address +
the byte. "+2": Kirby Bowl has it 2 bytes higher (checked by the stores to it in both carts).

| What | US / Europe | Japan | Notes |
|---|---|---|---|
| Lives | `$D7F4` | +2 | the number shown; 0 is the last life |
| Tomatoes | `$D7F0` | +2 | |
| Shot counter | `$D82A` | +2 | starts at 1 |
| Course picked on the map | `$D7BE` | +2 | 0-based; 8 is the King Dedede fight |
| Highest course open on the map | `$D7BC` | +2 | |
| Course, hole being played | `$6A5A`, `$6A5E` | +2 | 0-based; doubled copies at `$6A5C`, `$6A60` |
| Last hole of the course | `$6A62` | +2 | set on the course's last hole |
| Ability held (from an enemy) | `$D9C4` | +2 | 0 none, 1 Stone … 10 UFO, `$0B` the roulette |
| Ability in use, current player | `$D9C8`, `$D85A,X` | +2 (`$D9CA`) | values `$0C`–`$15` show Kirby faces on the HUD |
| Uses left of the held ability | `$D9CA` | +2 | 0 at each shot and each pickup, so one use a shot and another after a pickup |
| Ability timer / UFO fuel | `$D762` | +2 | UFO 615 frames, Fireball 20 |
| Ball speed x, y, z | `$D9D4`, `$D9D6`, `$D9D8` | +2 | 1/65536 of a unit per frame |
| Ball in the air | `$D9EC` | +2 | |
| Spin | `$D9CC` | +2 | |
| Launch angle, in degrees | `$D9B6` | +2 | 0 on the ground, 60 for a fly shot, 65 for Hi-Jump |
| Gravity, friction in force | `$DA38`, `$DA3A` | +2 | |
| King Dedede's health | `$ED2D` | `$ED8D` | 24 at the start; 0 wins at the next shot |
| Random-number state | `$79` (word), `$7B` | same | seeded `$0701`, `$0001` |
| Copy-protection result | `$3798` | same | 0 when the cart passes |
| DEMO PLAY demo picked | `$ED5D` | `$EDBD` | row × 5 + column |
| Debug menu flags | — | `$ED2D`–`$ED41` | Japan only, see [the Japanese debug menu](kdc_hidden.md#-japanese-debug-menu-and-map-select-without-a-patch); ABILITY `$ED2D`, MAPSELECT `$ED33` |

The save file's layout is under [The save file](kdc_play.md#-the-save-file), with battery RAM at `$70:0000`.

## ★ IPS patches

In `patches/`, made by `tools/make_ips.py`, which checks each against its ROMs. They change the same bytes as the codes
above and leave the protection checksum alone. Each was booted in Mesen once. The checksum in the cart's header is only corrected by the two map select patches
and the new courses; with the others an emulator may call the ROM's checksum bad, which changes nothing in the game. Use one patch on a clean ROM unless the table says otherwise.

They, and the tools, want the ROM without a copier header (a file size that divides by 1,024). The tools look for these names in `roms/`:

| File | CRC32 |
|---|---|
| `Kirby's Dream Course (USA).sfc` | `DF8153D9` |
| `Kirby's Dream Course (Europe).sfc` | `995CC0A3` |
| `Kirby's Dream Course (USA, Europe) (Virtual Console, Switch Online).sfc` | `C593EB79` |
| `Kirby Bowl (Japan).sfc` | `2A24FC9B` |
| `Kirby Bowl (Japan) (Virtual Console, Switch Online).sfc` | `E8559141` |
| `Special Tee Shot (USA) (Proto).sfc` | `ED85CA59` |

| Patch | For | Does |
|---|---|---|
| `kdc_unlock_all.ips` | Kirby's Dream Course (USA), (Europe), Switch Online | Every medal unlock and every course open |
| `kirbybowl_unlock_all.ips` | Kirby Bowl (Japan), Switch Online | The same |
| `kirbybowl_debug.ips` | Kirby Bowl (Japan), Switch Online | Start opens the debug menu; the course select is the map select and sound test |
| ★ `kdc_debug_mapselect.ips` | Kirby's Dream Course (USA) only | The Japanese debug map select and sound test, ported; the course select opens it (see below). Does not mix with a patch of new holes |
| ★ `kdc_debug_mapselect_eu.ips` | Kirby's Dream Course (Europe) only | The same |
| ★ `kdc_wobble.ips` | Kirby's Dream Course (USA), (Europe), Switch Online | The uncalled ball wobble wired back in (see [Routines nothing reaches](kdc_hidden.md#-routines-nothing-reaches)) |
| ★ `kirbybowl_old2p.ips` | Kirby Bowl (Japan), Switch Online | The five older enemy layouts in their 2P holes (see [Holes, objects and demos](kdc_play.md#-holes-objects-and-demos)) |
| ★ `kirbybowl_flightrec.ips` | Kirby Bowl (Japan), Switch Online | A working FLIGHT REC. demo recorder (see [the debug settings](kdc_hidden.md#-japanese-debug-menu-and-map-select-without-a-patch)); needs `kirbybowl_debug.ips` too |
| ★ `kdc_new_courses.ips` | Kirby's Dream Course (USA) only | 64 new holes in place of the eight one-player courses ([how they are made](../courses/README.md)). Start with a fresh save. Does not mix with other patches of new holes or with the map select |
| ★ `kdc_practice.ips` | Kirby's Dream Course (USA), (Europe), Switch Online | Practice: no life is ever lost, and the 1P pause menu's COURSE SELECT SCREEN restarts the hole (the three no-life codes and the four retry codes in "Game Genie codes") |
| ★ `kirbybowl_practice.ips` | Kirby Bowl (Japan), Switch Online | The same |
| ★ `kirbybowl_draft_medal.ips` | Kirby Bowl (Japan), Switch Online | The long draft medal message (`$84F3A7`) in place of the one for gold on every course (table entry `$84F062`) |

★ The practice bytes together were run on US and Japan (`tools/tests/pr2_retry.lua` with all seven): the retry went
back to hole 3, and when the last tomato ran out the lives stayed at 5 and the tomatoes refilled.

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

## Tools

Python 3. `MESEN` = a portable Mesen 2 `Mesen.exe`, `SCRATCH` = a scratch folder; ROMs go in `roms/`.

- `tools/disasm.py rom outdir [srcdir]` traced disassembly; `tools/lin.py rom ADDR [n]` linear listing for table-called code. `srcdir` holds what is kept by hand for a cart: `disasm/us`
  (Dream Course), `disasm/jp` (Kirby Bowl) and `disasm/tee` (the Special Tee Shot prototype); the European cart has none. The format is at the top of the script:
  - `entries.txt` says what emulator runs showed to be code or data, and where the tables of pointers are. The other `entries_*.txt` are tables, texts and pictures that code or a pointer leads to,
    each with its reader, sorted by bank; `entries_auto.txt` is made by machine (empty space, packed data)
  - `labels/` has the names: `80F1B5 name  # evidence`, `88A770-88C86F name` for a whole table, RAM in `ram*.txt`. `ported.txt` in the other two carts holds the names carried over from the US one
- `tools/asm.py` turns such a listing back into the cart, from the instructions and names alone. `tools/rebuild_check.py [us|jp|tee]` does both, compares the hash, checks the
  names and that every jump lands on an instruction, and counts how each byte is known. ★ All three carts come back byte for byte. That does not show that code was told from data; the counts are there for that:

  | Bytes | Dream Course (US) | Kirby Bowl | Special Tee Shot |
  |---|---|---|---|
  | Code that ran in the emulator | 134,934 | 130,566 | 47,764 |
  | Code only traced or guessed | 46,861 | 62,351 | 48,439 |
  | Data the running game read | 552,768 | 510,463 | 196,600 |
  | Data with a known pointer or reader, not seen read | 285,928 | 462,461 | 651,867 |
  | Packed data nothing known points to | 778 | 57 | 3,923 |
  | Empty space | 22,500 | 130,129 | 98,951 |
  | Still unknown | 4,807 (0.5%) | 14,693 (1.1%) | 1,032 (0.1%) |
  | All | 1,048,576 | 1,310,720 | 1,048,576 |
  | Routines, all named | 2,066 | 2,178 | 1,517 |

  Names marked "?" rest partly on inference. The fourth row also holds the ends of chips that were never written, about 35,000 bytes in Kirby Bowl and 254,000 in the prototype: they have a name, but nothing is known to read them.
  `--todo 82,83` lists what has no name yet in a bank, `--cdl a.cdl` adds more emulator logs
- `tools/versions.py jp us` (or `tee us`) compares two carts routine by routine, paired by those names: what only one has, what differs beyond moved addresses, and which tables differ.
  What it found is in [cart against cart](kdc_versions.md)
- `orphans.py`, `unset.py` and `codediff.py` want a listing without names: put a copy of the cart's `entries.txt` alone in a folder and list the cart there
- `tools/refs.py rom LO-HI` every instruction touching a RAM address; `tools/combos.py rom` button-combination sweep;
  `tools/seqs.py rom` button-sequence sweep; `tools/unset.py ver rom` flags tested but never set
- `tools/port.py ADDR…` finds a US code address in the other carts; `tools/gg.py` Game Genie encode/decode
- `tools/orphans.py rom disasmdir [cov.cdl…]` routines nothing reaches; `tools/emu/cov.lua` makes the coverage logs
- `tools/thumbs.py` re-flows wide or tall screenshot strips into card thumbnails (`docs/img/thumbs/`) and cuts
  side-by-side shots into the halves of the page's before/after sliders (`docs/img/cmp/`)
- `tools/gif.py` turns a test's frame dumps into a GIF (`docs/img/gif/`, from `tools/tests/gif_*.lua`);
  `tools/peaks.py` writes the sound board's waveforms (`docs/audio/peaks.json`, needs ffmpeg)
- `docs/js/holeview.js` is the hole viewer (`holes.html`): it unpacks any hole and draws it in
  the game's view; `node tools/holeview_check.mjs` checks its unpacker against `tools/holes.py` on all three carts
- `docs/js/holewrite.js` turns a hole design (shape, objects, height, rails) into everything the US or European cart stores for a hole, and says in plain words
  why a design would not work ([the rules](kdc_play.md#-holes-objects-and-demos)). `node tools/holewrite_check.mjs [us|eu]` compares it with every hole on the cart; needs `roms/`
- `node tools/make_hole.mjs out.ips [--near] slot:design ...` puts new holes on the US cart (a design is a JSON file, described at the top of the script, or one of three examples; `--near` takes the nearest
  tile where the game has no drawing). `book` saves which tile goes where, so that patches can be made without a ROM (`make.html` does, from `docs/js/tiles.json`), `log` compares a run of `tools/tests/new_hole.lua` with the simulator and names
  the strokes it cannot judge, `check` checks it all without the emulator
- `node tools/courses.mjs` checks, solves, draws and builds the 64 new holes in `courses/` ([how a hole is made](../courses/README.md)); `build` writes `patches/kdc_new_courses.ips`,
  `page` writes `docs/js/newcourses.js` for `make.html`
- `node tools/randomizer_check.mjs [seeds]` shuffles the game and plays every hole of every seed to the cup in the simulator (`docs/js/randomizer.js`)
- `node tools/hole_data.mjs` writes `docs/js/holes.bin`, the US layouts and physics tables the viewer runs on without a
  ROM, and compares random shots on it with the cart (`--check` only compares)
- `docs/js/ballsim.js` is the hole viewer's shot simulator: the US cart's ball update (`$81801C`), its terrain
  handlers and launch, ported instruction by instruction with every table read from the ROM. `node tools/ballsim_check.mjs`
  (`--ver eu`) compares it pass by pass with Mesen traces (`tools/tests/bs_trace.lua`, saved in `tools/tests/bs_traces/`):
  319 shots on 59 holes, 112,404 passes, none different; needs `roms/`
- `node tools/odd_shots.mjs [shots a hole]` searches for shots that never end, climb a level or slip through something, and
  first checks the ones these notes name
- `node tools/find_aces.mjs [shots a hole]` searches for holes in one with the simulator and writes `docs/js/aces.js`,
  the hole viewer's list (hole 52's shots are put in order by hand: the first is one that went in on the real game);
  `tools/ballsim_check.mjs` replays each
- `node tools/fewest_shots.mjs` searches for the shortest route through each hole, `--abilities [held]` with abilities. For those
  `tools/ability.mjs` runs the cart's own ability code on the simulator's memory in a small 65816 (`tools/cpu65816.mjs`; run on its
  own it plays the cart's ball update against the port). `node tools/gold_routes.mjs [plan]` turns such routes into the viewer's best
  rounds (`docs/js/goldroutes.js`), or without a plan plays that file again; `tools/tests/route.lua` with `ROUND=1` plays a
  whole course of them on the real game
- `node tools/route_kinds.mjs easy|fast` searches for the most forgiving and the fastest routes (`docs/js/routekinds.js`), `check` plays them again;
  `tools/jp_holes.mjs` puts Kirby Bowl's own holes in a copy of the US cart for these searches; `tools/tests/bug_2p.lua` plays random two-player strokes
- `freecadcmd tools/snap_fit.py` (FreeCAD) makes the test piece for snap-together prints (`docs/print/`) and checks the site's clips and pockets as
  exact solids: they go in, can't drop out, hold the pieces together, and their arms don't bend further than PLA takes
- `docs/js/hole3d.js` is the viewer's 3D view (one hole or a whole course), ball cam and 3D prints
  (STL or 3MF, in colours; WebGL, no library), with sun, shadows, sky and its own plain shapes; none of the game's
  graphics are in it. `node tools/hole3d_check.mjs` checks that every part of a print is closed and that the solid, its
  colours and its cut pieces hold the volume the heights add up to, on made-up holes and on every cart hole in `roms/`,
  and that the simulator's rolling ball lies on the drawn surface (`us 1/3`: a third of one cart, to run side by side)
- `tools/hole_pics.py` draws the course maps and the old 2P layouts with the hole viewer in
  headless Edge or Chrome (`docs/img/holes/`); needs `roms/`
- `node tools/press_test.mjs` makes the test pieces for press-in colours and the marble hole's cup, `docs/print/press_test.stl` and `cup_test.stl`
- `tools/print_pics.py` draws the pictures of the ready-made prints on `print.html` (`docs/img/prints/`) the same way
- `tools/stories.py` writes the stories (`stories/`, their share pictures in `docs/img/stories/`);
  `node tools/check_stories.mjs` checks their pictures, links, share tags and that every quoted code is in these notes
- `tools/book.py` builds the book (`book/`, web pages and one PDF) from the chapters in `tools/book/`, which has a README of its own;
  `node tools/check_book.mjs` checks its pictures, links, holes and quoted codes
- `tools/menu.py` is the menu at the top of every page; `tools/build_page.py` and `tools/stories.py` put it in
- `tools/webp.py` makes the lossless WebP copies the page loads (the PNGs stay for these notes);
  `tools/cart_pages.py` writes the link-preview pages and pictures (`g/<cart>/`, `docs/og/`), `sitemap.xml` and
  `robots.txt`; `tools/check_notes.py` checks the notes' pictures, the WebP copies and the page's version, and runs
  with the page check on every push (`.github/workflows/checks.yml`, no ROMs needed)
- `tools/make_ips.py` writes and checks the patches in `patches/`; `tools/port_mapsel.py us.sfc jp.sfc out.sfc` builds the
  US cart with the ported map select
- `tools/emu/run.sh script.lua [us|eu|jp|tee]` runs a test headless from a blank save; `tools/emu/lib.lua` has the menu
  walks (`to_game1p`, `to_game2p`) and a savestate shot search (`shot_search`); `tools/tests/*.lua` are the checks above

## ★ How the code is built

The US cart, from the code and the emulator logs; the names are those of `disasm/us/labels/`. Kirby Bowl is built the same way, with the same names at other addresses (`disasm/jp/labels/`); what differs is at the end.

- **Two object systems,** both in bank `$80`. The first (`$8094C7`) has 16 slots at `$087E`, moved by a byte script with 61 commands and 8 short ones, but the cart
  holds only four scripts for it (`$809F0C`), for Kirby and his shadow, and they use six kinds of command. Everything else on the screen is the second (`$80E0C0`): 64 slots at `$4E1C`, each running its own
  piece of code, which gives up its turn with `$80E445` and goes on A + 1 frames later.
- **Object types.** `make_object` (`$80DFBA`) takes a type in A; `$80ED3A` has four bytes for each type `$00`–`$E9`, a long pointer to its code and the list it goes on.
- **A slot's fields** (`$4E1C`–`$689B`) are named for what most types keep there. Some types keep something else: the pair for the parent object is half of a 32-bit position in Dedede's minions (`$879705`).
- **Routines in RAM that take their arguments from the code.** `$80E67F` copies twelve small routines to `$1018`–`$120E`. Objects call them with `JSR $10xx` and put the arguments right after
  the call; the routine moves the return address past them. `$1018` makes another object of the caller's own type, and the byte after the call (kept at `$589C`) tells it which part it is; `$1030` takes a frame and how many frames to
  wait; the others set speeds and the like. A plain disassembly reads those bytes as instructions and loses its place.
- **Code reached through a slot alone.** An object can have a routine for every frame and one for drawing. Their addresses are only numbers stored into the slot
  (`LDA #$8AFB`, `STA object_step_routine,Y`), so no call shows them; the `entries*.txt` files list the ones that no emulator run reached.
- **A frame.** `$808F78` is one frame of play, `$808F5B` one frame of any other screen. The NMI, the interrupt at the end of each picture (`$80819E`), sends sprites, colours and up to `$1400` bytes of
  queued graphics. L + R + Start + Select starts the game again from a return point saved at `$16D9`.
- **Kirby's pictures** come from scripts too: 51 animations for each player (`$879ADE`), run by an interpreter with 45 commands (`$8780E9`). A script sets a sprite layout and sends a list of graphics.
- **Sprite layouts.** `$898000`–`$89F36D` holds nothing but sprite layouts and tables of their addresses, end to end. A layout is five bytes a sprite: y, tile, attributes, x, and a byte that says whether it is a big one (bit 0) and the last (bit 7).
- **Kirby Bowl.** Its object table is at `$80E8F6` and has 255 types: from `$09` on the numbers are 3 higher, and the opening story has 18 types of its own (`$E5`–`$F6`). Of its 2,668 routines and unnamed pieces 2,408 are the same as
  in the US cart ([the rest](kdc_versions.md#-kirby-bowls-program-against-the-us-carts)).
- **Special Tee Shot** has the first object system only, with 50 slots, and draws everything with it; the second one is new in Kirby Bowl ([what else became of its program](kdc_versions.md#-from-special-tee-shot-to-kirby-bowl)).
