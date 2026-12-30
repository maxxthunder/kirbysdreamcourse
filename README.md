# Kirby's Dream Course: codes, secrets and every hole in 3D

**[Open the site →](https://maxxthunder.github.io/kirbysdreamcourse/)** &nbsp;[![v1.0.0](https://img.shields.io/badge/version-1.0.0-ff8fc4)](CHANGELOG.md) [![live site](https://img.shields.io/badge/live-github.io-3984ff)](https://maxxthunder.github.io/kirbysdreamcourse/)

A fan site about Kirby's Dream Course (Super NES, 1995), its Japanese original Kirby Bowl and the Special Tee Shot prototype.

[![Play the holes in 3D: the eight holes of course 1](docs/og/holes.jpg)](https://maxxthunder.github.io/kirbysdreamcourse/holes.html)

- **[Play the holes](https://maxxthunder.github.io/kirbysdreamcourse/holes.html)** in 3D in your browser, with the game's own ball physics. No ROM needed.
- **[Make your own holes](https://maxxthunder.github.io/kirbysdreamcourse/make.html)**, share them with a link, shuffle the whole game, or play 64 new holes.
- **[3D print](https://maxxthunder.github.io/kirbysdreamcourse/print.html)** any hole or whole course, in one colour or many.
- **[Codes and secrets](https://maxxthunder.github.io/kirbysdreamcourse/)**: debug menus, unused content, bugs and region differences, one card each with pictures. Also a save editor, a patcher and a Game Genie converter.
- **[Stories](https://maxxthunder.github.io/kirbysdreamcourse/stories/)**: seventeen short ones about what we found.
- **[The book](https://maxxthunder.github.io/kirbysdreamcourse/book/)**: an illustrated guide to all three games with every hole in it, also as a PDF to print.

Found a mistake? [Tell us here](https://github.com/maxxthunder/kirbysdreamcourse/issues).

This is a fan project. Kirby is a trademark of Nintendo and HAL Laboratory; this project is not affiliated with them. No ROMs are included.

## What we found

★ marks our own finds: not published before, as far as we know. Everything was read from the code of the US, European and Japanese carts, and most of it
was tested in the Mesen 2 emulator. Full notes: [docs/kdc.md](docs/kdc.md) (codes, with links to the other parts) and [docs/tee.md](docs/tee.md) (the prototype).
Codes as data: [docs/kdc_codes.json](docs/kdc_codes.json).

- ★ **Soft reset:** hold L + R + Select + Start during play (all three carts).
- ★ **Unlock everything:** `6DAD-4761` `6DA7-4FA1` (map select, sound room, dance select, extra courses) and
  `6DEC-3DA1` (every course on the map), with Japanese versions.
- ★ **Every enemy gives the ability you pick:** three Game Genie codes, same in all three carts, all ten run.
  An eleventh makes every enemy start the two-player game's ability roulette (A stops it).
- ★ **Why the medal editor wipes US and European saves:** Up/Down change a word only their checksum covers.
- ★ **A debug flag left in the US and European carts:** Action Replay `7EEDEF01` hides the controller picture in
  DEMO PLAY.
- ★ **The debug map select screen** (tilemap, letters and palette) is still in the US and European carts, with no
  code left to show it. `patches/kdc_debug_mapselect.ips` and `kdc_debug_mapselect_eu.ips` port the Japanese map
  select and sound test to the US and European carts, working. The Japanese cart has unused text, and five sound effects have no request in any cart.
- ★ **The ending** can be started from the course select with two bytes (`80F1E4:26 80F1E6:84`).
- ★ **Four unused colours** for the tee mat's flashing border.
- ★ **An unused HUD Kirby face** (frowning, open mouth) that no list loads, in every cart.
- ★ **The second copy-protection check** (`$878000`): it checksums the first check when a dance starts, and wipes the
  save and hangs if either fails (tripped on purpose in Mesen).
- ★ **VITAL SUPER** in the Japanese debug menu is the one-player tomato setting (0–1000); FLIGHT REC. drives an uncalled demo recorder
  that, wired up, records a shot and replays it; the other debug flags are read by nothing in play. Ability values `$0C`–`$15` show the HUD's Kirby faces.
- ★ **The uncalled number read-out works** when wired into the frame routine. The European cart's 4 → 5 is the
  camera's speed limit.
- ★ **IPS patches** in `patches/`: unlock everything (US/Europe and Japan), the Japanese debug menu, practice (no life
  lost, retry the hole) and Kirby Bowl's long draft medal message.
- ★ **Hold Y + B on OK** when naming a new member: saved, back to the members list instead of the course map.
- ★ **Japanese debug menu without a patch:** `A487-44D0` `E787-4400` `6687-4460` make Start open it.
- ★ **Japanese map select and sound test:** `0F3E-1F67` `3F3E-1FA7` replace the course select.
- ★ **New Game Genie codes:** no life lost when the tomatoes run out (`C2E5-4F64`), shot counter frozen (`82AD-14AF`),
  and the official US codes moved to the Japanese cart.
- ★ The Japanese cart once kept its debug settings in the save file; the loader is still there, uncalled.
- ★ Controller 2's X button is read during the King Dedede fight and flips a flag nothing uses.
- ★ **A cleared course, the score screens and game over** run in Mesen: CONTINUE / GAME END, and what each does.
- ★ **King Dedede's health** is `$7EED2D` (24 at the start); 0 wins the fight at the next shot and plays the ending.
  Only the ball from the air hurts him, by its height: a fly shot coming down on him takes 6, so four win the fight.
- ★ **Routines nothing calls**, two of them switched off by calls aimed one byte short; one, a ball wobble, works
  when wired back in (Kirby drifts at random and the shot never ends; `patches/kdc_wobble.ips`). The other is a spin
  decay that would have made a ground shot's curve wear off.
- ★ **A graphics viewer left in the Japanese cart**: `4687-44D0` `CC87-4400` `6D87-4460` make Start open it (four
  pages of video RAM, recolour, scroll; L + R + Select + Start leaves it for the title).
- ★ **Every US / European difference** explained: 50 Hz re-timing of the dances and scripts (music untouched), the
  region test, the copier warning's wording, the controller pictures (Kirby Bowl's coloured buttons, which only the US cart changed), a
  faster result-card count-up and faster members-list stars.
- ★ **More Game Genie codes:** low or high gravity, super bounce, no bounce, no rolling friction, max power every
  shot, keep your ability after a lost life, UFO fuel that never runs down (US/Europe and Japan).
- ★ **The save file mapped**, with a complete save (every course, gold everywhere) as Action Replay codes and
  `tools/sv_save.py`.
- ★ **Kirby Bowl against the US cart:** the game plays the same; the title, intro, Japanese sentences and one track
  differ. ★ **Scoring:** no par, the medal limits and built-in rankings of every course. ★ **Every terrain code**, with
  three unused water codes that freeze the game.
- ★ **Kirby Bowl's text in English**, next to the US wording: the intro, the twenty DEMO PLAY lessons (the US captions
  cut several details), the pause menus, medal messages and leftovers.
- ★ **The European cart's ball was not re-timed for 50 Hz:** every shot takes 1.2 times as long in real time.
- ★ **Practice codes:** retry the hole from the pause menu, and no life lost in the King Dedede fight (with the two
  older codes, no life is ever lost).
- ★ **What each ability does**, with its numbers; **random numbers** from a fixed seed, and the ability roulette uses none.
  King Dedede doesn't either (only his minions' order); a safe "counter random" code (a constant hangs the 2P dice).
- ★ **A Kirby sprite layout nothing points to.** (Kirby seen from behind, which the dances never ask for, turned out to
  be the course 3 and 5 intros.)
- ★ **OPENING DEMO** is Japan's only extra track; the other 33 tracks are byte for byte the same. The medal messages and
  the long draft shown on screen.
- ★ **Patches for Kirby Bowl:** the old 2P enemy layouts (`kirbybowl_old2p.ips`) and a working FLIGHT REC. demo
  recorder (`kirbybowl_flightrec.ips`).
- ★ **Kirby Bowl keeps older enemy layouts for five 2P holes**; every object code was hit in Mesen (four empty enemy
  slots, seven unused Gordo paths); two old demo endings sit between the demos with no pointer.
- ★ **Nineteen bugs** of the US and European game made to happen, most with a code against them: a Gordo you can roll through, King Dedede arriving
  although you hit him, won lives lost with COURSE SELECT SCREEN.
- ★ **King Dedede's unused pictures** on the screen with codes: a laugh (?), and a full turn curled up.
- ★ **The three programs as named source** (`disasm/`): `python tools/rebuild_check.py [us|jp|tee]` lists a cart from your own ROM, builds it again and compares it, byte for byte.
  [Cart against cart](docs/kdc_versions.md) says what changed from the prototype to Kirby Bowl to Dream Course.

**Special Tee Shot prototype** ([docs/tee.md](docs/tee.md)), the game Dream Course grew out of: ★ a tile viewer nothing
calls, ★ an input recorder switched by the first ROM byte that replays a recorded game exactly (the attract demo is
such a recording), ★ placeholder hole names (MAP0A, EE, DD, HOLEXA…) that show on screen, ★ four extra classes
("Extra.1"–"Extra.4") whose holes load and play, every one an old copy of WELCOME whose shorter step strip lets the
ball roll further, except the attract demo's hole, with the main classes' overviews shifted by a row, ★ holes 9 and 10
of each class, the bonus stages, which have no cup and crash when started as ordinary holes, ★ a switched-off camera dead zone, ★ a second L + R + Select + Start that
fully restarts the game, ★ the soft reset, which here returns to the class select, and ★ codes for max power and any
class. ★ Its ball physics are Dream Course's (a traced roll matches to the fraction) except the wall bounce, how bouncing
ends and the spin; the older WELCOME rolls further because of its layout. ★ A hidden SELECT BALL row (NORMAL / SUPER) in the shot menu,
reachable with `DD30-17A3` and meant as the reward for a class at 11 under par or better (`C230-14D3`), and a 120-update look-ahead behind every shot. ★ Bonus stages
reached by ordinary play, wind, a hidden hole select (`DF8D-1D08`), evening and night with a cup that switches them, and a code that opens the extra classes after Master (`6DAC-CDB4` + `D1AC-CD24`). None of its 80 holes made it into Dream Course.

## Build it yourself

- The pages are made by `python tools/build_codes.py`, `python tools/stories.py`, `python tools/build_page.py` and `python tools/book.py`. Edit the templates in `tools/`, not the pages.
- `node tools/check_page.mjs` checks the codes page. [The list of checks](.github/workflows/checks.yml) that need no ROM runs on every push.
- The tools that read the games want your own ROMs in `roms/`. They are described at the end of the notes.
- The 64 new holes are in `courses/`, the patches in `patches/`, the names for the three programs in `disasm/`.

## Licence

The code and the text written for this project are under the [MIT licence](LICENSE). That does not cover the games: Kirby, the screenshots, films, music, hole data
and other content from the carts belong to their owners. The fonts and icons keep [their own licences](docs/fonts/LICENSES.txt).
