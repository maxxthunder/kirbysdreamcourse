# Changelog

Changes to the Kirby's Dream Course codes page and research notes.

## Unreleased
- This changelog; the page footer shows the version and links here.

## 0.11.0 (2026-11-20)
- Kirby Bowl: FLIGHT REC. in the debug menu drives a demo recorder left in uncalled code. Wired up in Mesen it
  records a shot and USER DEMO replays it, frame for frame once four stale bytes are fixed.
- The save file mapped byte by byte, with its checksum. A complete save (every course, gold everywhere) as Action
  Replay codes for all three carts, and `tools/sv_save.py` for .srm files.
- Nine Game Genie codes for US/Europe and Japan: low and high gravity, super and near-endless bounce, no bounce, no
  rolling friction, max power every shot, keep your ability after a lost life, endless UFO fuel. Two for the
  prototype: max power and any class.
- Kirby Bowl keeps older enemy layouts for five 2P holes; every object code placed and hit (four empty enemy slots,
  seven unused Gordo paths); two old demo endings with no pointer; the spare course copy in bank `$A5` played.
- None of the prototype's 80 holes made it into Dream Course. Its menus, demos and music hide nothing more.

## 0.10.0 (2026-11-20)
- The codes page redone like the sibling sites: a card per cart with its title screen, every finding as a card by
  section (secrets, hidden screens, debug, region differences, unused content, patches), search, section links,
  screenshots that open full size, a light/dark toggle and Kirby in the header.

## 0.9.0 (2026-11-20)
- The four unplaced European graphics changes are the controller pictures, recoloured for the European pad; the
  result card's count-up and the members-list stars are faster in Europe.
- The routine switched off at `$818D53` is a spin decay; Dedede is hurt only by the ball from the air, by its height.
- `patches/kdc_wobble.ips`; the Japanese VRAM viewer is left with the soft reset.
- Prototype: the input recorder replays a game exactly and the attract demo is such a recording; holes 9 and 10 have
  layouts but no tee and crash; the older WELCOME plays differently; a switched-off camera dead zone; the second
  L + R + Select + Start restarts the game.

## 0.8.0 (2026-11-19)
- Kirby Bowl's VRAM viewer at `$80AA28`, opened with three Game Genie codes; the debug menu's step sizes.
- The ball wobble works when wired back in. Every US/European difference listed. The Japanese unreached list sorted.
- Prototype: the stored Master overviews are byte for byte Master's own.

## 0.7.0 (2026-11-19)
- Prototype: every extra hole plays an older WELCOME. Pictures and patch links on the codes page.

## 0.6.0 (2026-11-19)
- A cleared course, the ranking and game over run in Mesen; Dedede beaten and the ending played.
- The Japanese map select ported to the European cart. Prototype: how the extra holes are chosen. The US unreached
  list sorted.

## 0.5.0 (2026-11-19)
- The Japanese map select ported to the US cart as an IPS patch; the ending started from the course select; the
  second protection check tripped; the tee mat's unused colours. Prototype: the extra classes played.

## 0.4.0 (2026-11-19)
- The leftover debug map select screen shown on the US cart; the second copy-protection check; an unused HUD face;
  the Japanese debug flags read in play. Prototype: four extra classes found.

## 0.3.0 (2026-11-15)
- How the ability roulette works and a code to start it; why the medal editor wipes US/European files; the ANG-DIR
  flag; the debug map select screen left in the US/European carts; unused text, sounds and routines.
- All ten ability codes run in Mesen; the unreached-routine sweep (`tools/orphans.py`, `tools/emu/cov.lua`).

## 0.2.0 (2026-11-14)
- Special Tee Shot prototype (`docs/tee.md`): an uncalled tile viewer, the input recorder, placeholder hole names,
  the soft reset. A prototype tab on the codes page.

## 0.1.0 (2026-11-13)
- Kirby's Dream Course and Kirby Bowl: soft reset, unlock-everything and every-course codes, every-enemy-gives-an-
  ability codes, the Japanese debug menu and map select without a patch, new Game Genie codes and the official US
  codes moved to Japan. Notes in `docs/kdc.md`, an offline codes page, IPS patches, scanners and Mesen tests.
