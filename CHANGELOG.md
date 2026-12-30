# Changelog

Changes to the Kirby's Dream Course codes page and research notes.

## 1.0.0 (2026-12-30)
The first version on the web.
- The recordings of the games' music are no longer on the site; the unused sound effects and the BYOON jingle stay. `tools/emu/record_audio.py` records the music from your own ROM.
- The fonts, icons and flags are part of the site (`docs/fonts/`, `tools/fonts.py`): the pages load nothing from other sites, and look the same offline.
- A licence (MIT) for our own code and text, a Report a mistake link on the pages, and a README that starts with what the site is. Links to the notes open them on GitHub.
- Easier to play: a tap or click on the hole aims there, on an enemy straight at it. The Play page shows Aim, Power, Fly and Shoot; the shots to watch, practice, spin and the view
  are under More, and Next hole takes Shoot's place once the ball is in the cup. On a first visit three short steps say how it goes, and Show me plays an easy route for the hole.
  A right click or the mouse over a square still tells its codes.
- The game lists on the codes page start with their sections closed; a tap opens one. The US list is about 3 phone screens long instead of 27.
- Fix: Back, Forward or a link to another cart opens it at its top; before, the page stayed as far down as it was.
- Fix: the button back to the top no longer covers the version number at the end of the codes page.
- Every film has a pause button, on the codes page, in the picture viewer and in the stories; it stops on its first picture. For those who asked for less motion
  the films wait for that button. The pages load the films as lossless animated WebP, 6.6 MB in all instead of 15.9 (`tools/webp.py`, `docs/js/films.js`).
- Fix: Back with a picture open on the codes page closes the picture too.
- Fix: after one visit to the front page Play, Make and 3D print work offline; before, the pages were kept without their scripts.
- The Play page opens in a round, on the hole that is picked: every stroke goes on from where the ball lies, and Next hole follows the cup.
  Practice shots has the single shots from the tee; the listed shots and links to a shot play as before. `make.html`: on a touch screen
  a swipe on the board moves the page and a tap draws; a switch lets a swipe draw.
- Fixes: a stroke of your own after a shown route starts a new list; a stroke while a video is being saved ends the video; Can it be finished? waits until
  the 3D view is there; the site's scripts are always the newest when online, so that a new page never runs with old ones.
- Save editor: it works out from the checksums whether a save is from Dream Course or Kirby Bowl. Before, a Kirby Bowl save
  opened as a broken one until the cart was changed by hand. The Game Genie box says when an address is not in the ROM.
- After a round of trying the site as different visitors. Codes page: it always opens on the front page; what a code does is the heading, the code under it; the search
  says how many cards match, knows plain words ("cheat", "infinite lives", "level select") and goes up to the matches; the Game Genie box takes codes with spaces between
  them and says when one is for the Action Replay. Hole viewer: − and + beside Aim and Power, spin in steps to the left or right, the list of strokes, where the ball lies and
  which way the nearest enemy is, where everything is in words, links to your own strokes or a listed route, no shot controls in King Dedede's room. 3D prints: colour changes
  and the filament they waste are in the estimate, the P1 and X1 beds without their blocked corner, long beds used in full, which test piece to print first, the picture stays in sight on a phone.
  `make.html` says the column, row, slope and rails of a square. GIFs stand still for those who asked for less motion. Darker yellow in the light theme.
- Quicker fastest routes on ten holes: the search had passed over shots that were already in the other lists. All ten went in on the real game (`tools/route_kinds.mjs listed`,
  and `check` now compares the lists). All 16 courses take 41.8 minutes.
- A book: an illustrated guide to Kirby's Dream Course, Kirby Bowl and the Special Tee Shot prototype, with every hole in it, the secrets, what was cut, the
  differences between the carts, the bugs and the lost holes. As web pages in `book/` and as one PDF to print (`tools/book.py`, `tools/book/`, `tools/check_book.mjs`).
- Two shorter routes without abilities, course 7 hole 3 and extra course 5 hole 1, two shots each instead of three; both dropped on the real game.
- Corrected: the enemies, Gordos and Kracko on the holes were not sped up in Europe, only the waits, the dances, the star rides and the last fight; the European boot
  warning is not longer than the US one; arrows turn the ball at the speed it has; the turning tiles' switch stops them or starts them, a ball rolling over it is
  enough; which abilities sand, arrows, dash tiles and jump strips leave alone; the big flyer in the hole viewer is Kracko.
- Nineteen bugs of the US and European game, each made to happen in Mesen, some played with the pad (only the hole or the way into the fight set by a script), some with the balls or abilities placed by hand: a Gordo you can roll
  through, Wheel turning back after a warp, King Dedede arriving although you hit him, won lives lost with COURSE SELECT SCREEN. Fourteen have a Game Genie code
  against them or part of them (`docs/kdc_play.md`, `tools/tests/bug_*.lua`, `show_bugs_*.lua`).
- King Dedede's unused pictures, on the screen with Game Genie codes: a pose that looks like a laugh, and eight frames in which he curls up and turns round once.
- Much more of the Special Tee Shot prototype: its bonus stages, played from power-on with the pad, and what its ground can do (launcher, waves, belts,
  bridges). Seen with codes or values set by a script: the wind, a hidden hole select, evening and night, the extra classes opening after Master, SELECT BALL as the
  reward for a very good round, flaps that swallow the ball, and lifts no hole uses. New Game Genie codes for much of it (`docs/tee.md`, `tools/tests/show_*.lua`).
- From the code, not run: more pictures, lists and routines nothing asks for, scraps of other data behind the last bytes of some of the US cart's banks, ends that
  stand twice in Kirby Bowl's, the eleven blocks of a hole, the settings each player has in a two-player game (`docs/kdc_hidden.md`, `docs/kdc_play.md`).
- The program compared cart against cart, read from the code: Kirby Bowl against the US cart, the European cart against the US one, and what became of
  the prototype's 1,517 routines (new page `docs/kdc_versions.md`, `tools/versions.py`).
- All three programs as named source that builds the same ROM again: after the US cart also Kirby Bowl and the prototype, every routine named
  (`disasm/us/`, `disasm/jp/`, `disasm/tee/`, `tools/asm.py`, `tools/rebuild_check.py`). Of the US cart half a percent of the bytes is still unknown, of Kirby Bowl 1.1%, of the prototype 0.1%.
- 24 new cards on the codes page, most with a moving picture, and a section for bugs. Six new stories: the bonus stage, the wind, two prizes the
  prototype takes back, King Dedede's unseen pictures, four bugs from 1995, and what survived from Special Tee Shot to Dream Course.
- Corrected: terrain codes 58 and 59 are the day and night switch of the 2P holes, not landing counters (from the code); the lives value in RAM is the number on the screen, not one less; the controller pictures with coloured buttons are Kirby Bowl's own, and the US
  cart is the one that changed them; Kirby Bowl's debug loader reads fourteen settings, not thirteen; the prototype has nine sound effects that are never heard, not eight.
- Make your own hole on the new page `make.html`: draw it on a board, play it in 3D right there with the game's own ball physics, ask whether it can be
  finished and see the shots, share it as a link that holds the whole hole, keep it in the browser or as a file. No ROM needed, not even for a
  patch that puts your holes on the cart: the page has a list of which tile goes where, numbers only (`docs/js/tiles.json`, `tools/make_template.html`, `docs/js/editor.js`, `tools/check_make.mjs`).
- Shuffle the game, on the same page: a word gives a patch that puts the holes and enemies in a new order, and a list of what went where. Every hole is
  played once to see that it can be finished (`docs/js/randomizer.js`, `tools/randomizer_check.mjs`).
- 64 new holes, eight courses of eight: play them on `make.html`, or put them on the US cart with `patches/kdc_new_courses.ips`. Each one was played to the cup on the
  real game with the shots the page shows (`courses/`, `tools/courses.mjs`, `tools/tests/new_courses.lua`).
- New holes on the real game: `docs/js/holewrite.js` writes a hole the way the cart keeps it, `tools/make_hole.mjs` makes the patch from a small text file.
- Corrected: two abilities had each other's names. The code 47 enemy gives Spark and the code 49 one Freeze.
- The Palette flash card gave way to a launch angle you could choose.
- Names in the hole viewer no longer lie on top of each other or under the aim arrow: a crowded one moves up, and a plain "Enemy" with no room is left
  out. A cart's stories fold into one line, so the search is near the top, and each story ends with the next one and its picture.
- Friendlier for a first visit. The codes page opens on six finds worth seeing first and the stories, all with pictures; press Codes in the menu to get
  back there from a cart. Long sections on a cart show six cards and a "Show all" button (a search still shows every match). The print page starts with
  the ready-made prints. Every page has the same menu at the top (`tools/menu.py`).
- More to print on `print.html`: a marble hole with a real cup and a rim, press-in colours for printers with one colour, a keychain, a fridge magnet, a
  coaster and a desk tray, six of them ready made. Build your own course from any holes: tap them, put them in order, share the link. Every print now says
  how much filament and time it takes, fitted to Bambu Studio's own figures. Test pieces find the gap for press-in colours and show how a ball drops in the cup (`tools/press_test.mjs`).
- 3D printing has a page of its own, `print.html`, with a button on the codes page and one under the hole viewer's picture. It asks for four things: this
  hole or the whole course, how big, how many colours, and which printer (about 40 are listed). The view shows the print on that printer's bed or put
  together; what is too big is cut into pieces with clips by itself. Eight ready-made prints with pictures (`tools/print_pics.py`). The four-colour print
  of a hole with water now has blue water.
- Player 2 wears player 1's colours while charging a shot under water, and the green set made for it sits unused in every cart: a one-byte Game Genie code
  puts it back. Kirby Bowl still holds the prototype's screen drawer. Corrected: its empty space holds no scraps of the prototype, only stripes.
- Every byte of the US cart was sorted, its unused palettes looked for, and the picture of Kirby's dropped pose searched for in both carts: it seems to be gone.
- The hole viewer has a page of its own, `holes.html`, with a "Play the holes" button at the top of the codes page; old links to a hole still work. The
  picture comes first, then Shoot, aim and power; spin, cup and the view's options fold away, as does the colour key, and the buttons match the site.
- ★ New marks only what the latest update added, with a button that shows just those; a magnifying glass marks our own finds.
- Play a round in the hole viewer: your own shots through all eight holes of a course, a running score, the medal at the end and the best round's ball beside
  yours. It keeps the game's rule for out of bounds: the stroke counts, the ball goes back, enemies hit stay hit.
- The fastest and the easiest route for each hole, with buttons in the hole viewer (`tools/route_kinds.mjs`, `docs/js/routekinds.js`).
- Two players: bumping the other player swaps the abilities in hand; what each ability costs the player it hits; and a pair of states that freezes the game
  when put in by hand (`tools/tests/bug_2p.lua`).
- Kirby Bowl's test courses and older 2P enemy layouts got the fewest-shots search too (`tools/jp_holes.mjs`), three holes in one among them.
- 3D prints that snap together: a course comes as a tile for each hole, with small clips pushed in underneath, no glue. Their springy arms click behind
  a lip in the pocket. Prints cut for the printer's bed can have them too. A test piece finds the right grip for a printer (`docs/print/`, made and
  checked in FreeCAD by `tools/snap_fit.py`).
- A story about the gold rounds, with the ten-enemy hole in one and the endless ride as moving pictures.
- Fixed in the shot simulator: with an ability on, a ball that hits an edge leaves the ground, as in the game. None of the listed shots changes.
- The best rounds with abilities, for all 16 courses: twelve gold medals and four silver, 242 shots, each round played in one go on the real
  game with the same total and medal. A button in the hole viewer plays each hole's shots, B presses included (`tools/gold_routes.mjs`,
  `docs/js/goldroutes.js`; the abilities run from the cart's own code in `tools/ability.mjs` and `tools/cpu65816.mjs`).
- Shots that never end, with an ability: seven shots from the tee on extra course 8 hole 8, no code, leave Kirby riding a warp forever
  with Freeze. Another needs Parasol, which no enemy of that course gives. Thirteen shorter routes without abilities.
- The fewest shots found for all 128 one-player holes, no abilities used: the hole viewer plays each route from tee to cup and
  shows each course's total beside its gold medal limit. Every route was replayed on the real game (`tools/fewest_shots.mjs`, `docs/js/routes.js`).
- More bugs looked at: the shot that never ends is on the European and Japanese carts too; waiting in the King Dedede fight ends in
  a game over however many lives are left; whoever gives up a 2P course loses (the notes said player 1 giving up was a draw);
  Needle's and UFO's slips in the code do no harm where tried; an all-zero ranking record puts a nameless player first with a gold medal.
- King Dedede beaten in four shots on the real game, the fewest possible (corrected: he can never lose 8 at once).
- Eight sound effects the prototype never asks for, with clips (`tools/tee_effects.py`). Every enemy picture in the US cart is used
  (`tools/enemy_pics.py`), and Kirby's pose 8 really is used by nothing. Why one shot sank in the simulator and stopped at the cup's rim in
  the game: the aiming guide leaves its last slope's friction behind for the ball.
- More hidden content: a song the prototype never asks for, with a clip, and its three hole-result tunes; lettering for an older
  menu in the prototype; Kirby's pose 8, the one play pose no use was found for;
  SLOWMOTION is read by nothing; the two spare object layers left over belong to no hole on any cart.
- Better 3D printing in the hole viewer: the view shows the print while its options are open. Colour prints as a 3MF (each
  colour a part with its own filament, a thin skin over the walls' colour) or as an STL for each colour, in four colours or
  all of them; size by longest side or by cell, height, base, no plate, raised checks, a nameplate, your last shot as dots,
  and large prints cut into pieces for the printer's bed. Arrows, rails and spikes now print, and enemies and trees have
  shapes of their own.
- The hole viewer needs no ROM: it opens on every course straight away, 3D, shots, holes in one, videos and printing included.
  The page brings the US layouts and the physics' number tables along (`docs/js/holes.bin`, 54 KB, `tools/hole_data.mjs`:
  no graphics, sound, text or code). A ROM is only for Kirby Bowl or the European cart.
- Better graphics in the hole viewer: sun and shadows, earth walls with a grass edge, moving water, sand and spikes, solid
  shapes for enemies, trees, warps and rails, a sky, each course in its own colours as in the game, and a rainbow trail
  with stars where the ball lands. "Simple graphics" brings the flat look back for slow phones.
- A hunt for bugs: a shot on course 4 hole 4 that never ends, a slip at the corners that can lift Kirby a level, what a
  damaged save does, warps with one to five ends, and what a course total of 0 or 792 gets (`tools/odd_shots.mjs`,
  `tools/tests/bug_*.lua`). The UFO's wrong height byte made no difference on the ledge tried.
- Kirby Bowl's twelve test courses all play, and its codes `D0`, `D1`, `D4` and `D6` do nothing. The extra
  game's King Dedede takes half damage, and winning while going out on the last life loses.
- The course maps and old 2P layouts are redrawn in each course's own colours, and 107 hole pictures nothing used are gone
  (2.1 MB with their WebP copies).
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
