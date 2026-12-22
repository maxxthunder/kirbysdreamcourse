# Changelog

Changes to the Kirby's Dream Course codes page and research notes.

## Unreleased
- The hole viewer needs no ROM: it opens on every course straight away, 3D, shots, holes in one, videos and printing included.
  The page brings the US layouts and the physics' number tables along (`docs/js/holes.bin`, 54 KB, `tools/hole_data.mjs`:
  no graphics, sound, text or code). A ROM is only for Kirby Bowl or the European cart.
- Better graphics in the hole viewer: sun and shadows, earth walls with a grass edge, moving water, sand and spikes, solid
  shapes for enemies, trees, warps and rails, a sky, each course in its own colours as in the game, and a rainbow trail
  with stars where the ball lands. "Simple graphics" brings the flat look back for slow phones.
- Cleaner title screens and logos: no drifting light bubbles or glints over them (`tools/tests/titles.lua` leaves those
  sprites out), and no pale specks round the logos and Kirby on the dark page.
- Holes in one: 27 of the 128 one-player holes can be finished with the first shot, 81 shots in all, each one a player can dial in,
  listed in the hole viewer; one press plays it. Found with the simulator (`tools/find_aces.mjs`), and one for each
  hole played on the real game in Mesen too. No new hole turned up in two more searches of 60,000 shots a hole.
- The shot simulator plays shots to the end: warps, the water switch, spikes, Gordos and Kracko, hits that turn the last
  enemy into the cup, and the ball after each. Hit enemies vanish and the cup appears in the picture. Now matched on
  319 shots, 112,404 passes. Moving Gordos and lightning keep their own time, so shots that cross them say so.
- Whole courses in 3D: "All 8 holes" lays a course out as one scene to fly around, with a button for each hole, and it
  prints as one piece or as eight files at one scale.
- Save video: a shot, ball cam or not, recorded to a video file in the browser.
- The hole viewer in 3D: turn, tilt, move and zoom any hole freely (mouse, touch or keys), with the flat view one tick
  away. Shots play at the cart's own speed with pause, a time bar and 1/10 to 4x, and a ball cam rides behind the ball.
- 3D print this hole: any hole as an STL file made in the browser, one closed piece on a base plate, at the
  size you pick (`docs/js/hole3d.js`, checked by `tools/hole3d_check.mjs`).
- A ROM opened in the viewer is kept in this browser for the next visit (Forget ROM removes it), and Copy link gives an address that opens the hole and replays the last shot (`#hole=20&shot=...`).
- Easier on phones: pictures sit beside the text (the US cart is about a sixth shorter), the search box and section
  chips stay on screen while you scroll, a Tools button in the cart bar and a back-to-top button, and tap targets of
  about 44 px.
- A shot simulator in the hole viewer (US and European carts): aim, power, spin and fly, and the ball's path is
  drawn from the game's own physics, ported from the cart and matched against it pass by pass in Mesen. The cup can
  be set on any enemy. New on the physics: the launch power, turning tiles, switch set-up,
  the cup, water skips and the aiming guide's second ball.
- The European 50 Hz ball shown: the same shot on both carts side by side on one real-time clock, 160 frames each,
  2.66 s against 3.20 s (`tools/tests/gif_eu50.lua`; `tools/gif.py --realtime`), on its card and in its story.
- Stories: ten short reads about the best finds (Kirby from behind, the prototype's SUPER ball, Europe's un-re-timed
  ball, Kirby Bowl's debug menu, the US map select, the switched-off wobble, random numbers, the old 2P holes, the
  medal draft, practising a hole), each with a share picture, linked from its cart on the page.
- Course maps: every course's eight holes (and the 2P courses) drawn from the carts' own hole data, Kirby Bowl's
  eleven test courses, and its five old 2P enemy layouts as before/after sliders; the hole viewer lists the test
  courses and old layouts for Kirby Bowl. Three drafts of a test course's objects in Kirby Bowl's spare slots.
- The page: the picture viewer steps through the cart's pictures (Prev / Next, arrow keys) and opens the sliders
  large; Play all on the sound board; pictures load as WebP (4.5 MB down to 2.6 MB) and fall back to the PNG; link
  previews for the site and each cart (`g/<cart>/`); the tab names the cart on show; a not-found page, sitemap and
  robots.txt; checks on every push.
- The page: moving pictures on eight cards (the prototype's SUPER ball, retry the hole, low gravity, the debug menu,
  the roulette, the ending, the ball wobble), before/after sliders on eight side-by-side shots, and a sound board
  with every clip and its waveform. A hole viewer: open your ROM and see any hole (courses, 2P, DEMO PLAY, the
  Dedede room) drawn from the cart's own data, with what each of the 27 ground shapes and every terrain tile is. The course 3 intro (Kirby from behind) as a GIF in the notes.
- The European cart run through the newer tests (abilities, practice codes, physics and tomato codes, medal messages,
  random numbers): all as on the US cart, but the ball was not re-timed for 50 Hz, so shots take 1.2 times as long.
- Random numbers in action: every call site, a changed state shown changing which of Dedede's minions comes out
  (Dedede himself uses none), why a constant hangs the 2P dice, and a safe "counter random" code; a code for Dedede's
  minion order.
- Patches: practice (no life lost, retry the hole) for every cart, and Kirby Bowl's long draft medal message back in.
- The notes split into five files: codes (`docs/kdc.md`, with a contents list), how it plays, debug and unused
  content, Kirby Bowl's text in English, region differences.
- A RAM address table, with Kirby Bowl's offsets checked against its code. Wide and tall screenshot strips get a
  re-flowed card thumbnail (`tools/thumbs.py`).
- Practice codes: retry the hole from the one-player pause menu (four codes, US/Europe and Japan), and no life lost in
  the King Dedede fight.
- What each of the ten abilities does, with its speeds, gravity, friction and timers, and two slips in the code. The
  random-number routine, its fixed seed and its callers; the ability roulette uses none.
- Kirby's poses: a sprite layout nothing points to. Kirby seen from behind, which the dances never ask for, is the
  course 3 and 5 intros (shown in Mesen, `tools/tests/ps_p86.lua`).
- OPENING DEMO recorded from the Japanese intro; the other 33 tracks checked byte for byte. The six medal messages and
  the long draft shown in Mesen on both carts.
- Prototype: its ball physics against Dream Course (`tools/tests/ph_trace.lua`): the same but for the wall bounce, how
  bouncing ends, the spin and the fly-shot table; the older WELCOME's longer roll is its layout. A hidden SELECT BALL
  row (NORMAL / SUPER) in the shot menu and a code to reach it; the 120-update look-ahead behind every shot and a code
  to turn it off; how the spin meter works.
- Kirby Bowl's text in English: the intro, all twenty DEMO PLAY lessons (with what the US captions cut), the pause
  menus, medal messages, the drafts, the closed notice (now shown in Mesen), the copier warning and the sound-test
  names. `tools/tx_text.py` decodes the Japanese text.
- The block left unidentified beside DEMO PLAY is its caption table. DEMO PLAY, not DANCE SELECT, owns the menu at
  `$82F5BA` and the save bytes `$1B3E`-`$1B56` (the notes had them mixed up).
- The dances: twelve, each a different pairing of openings and finishes, all used; the medal segment; what opens DANCE
  SELECT and SOUND ROOM.
- Every difference between Kirby Bowl and the US cart: the game plays the same (holes, rules, tables, demos, timings);
  the title, intro, Japanese sentences and one track differ. The Japanese pause menu read correctly.
- Every terrain code: sand, spikes, arrows, dash tiles, jump strips, trampolines, walls, conveyors, switches, water;
  27 unused codes, and three unused water codes (60, 62, 63) that freeze the game.
- Scoring: no par, a score of 98 never shows, the medal thresholds and built-in rankings of all 16 courses, ranking
  ties, the hole-in-one life, and a 2P give-up that should count as a draw.
- Patches for Kirby Bowl: the five old 2P enemy layouts, and a working FLIGHT REC. recorder that keeps off the save.
  IPS files now put neighbouring bytes in one record.
- `tools/check_page.mjs` runs the built page's script against a fake page: every cart renders, every screenshot, clip
  and patch it names exists, every Game Genie code round-trips, and the save editor and patcher work (on the dumps in
  `roms/` when present).

## 0.12.0 (2026-11-21)
- Tools on the page, all in the browser: a save editor (open a .srm, see each member's progress and medals, download
  a copy with one member completed and the checksum redone), an IPS patcher (recognises the dump by CRC32 and offers
  only its patches, which can be combined), and a Game Genie converter (code to address:byte and back, the byte in
  your ROM, and the cards that use it).
- The carts' logos on the cart cards and in the header band: the US logo and the header's Kirby drawn from the title
  screen's own logo layer in video RAM (`tools/layer_cut.py`, `tools/tests/title_sprites.lua`), so no checker panel,
  stars or bubbles come with them; the Kirby Bowl and prototype logos cut out by colour (`tools/logos.py`).
- Play buttons on cards with recordings: the five sound effects nothing requests and the BYOON jingle (US cart), and
  the prototype's twelve songs, recorded in BizHawk (`tools/emu/record_audio.py`).
- This changelog; the page footer shows the version and links here. The ending code is two Game Genie codes, not three.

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
