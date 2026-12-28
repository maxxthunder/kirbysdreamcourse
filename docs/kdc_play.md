# Kirby's Dream Course / Kirby Bowl: How it plays

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art).

## ★ Abilities

Ability numbers, read from the ten ability demos in DEMO PLAY (demos 10–19, the last two rows of the demo menu):
1 Stone, 2 Parasol, 3 Fireball, 4 Needle, 5 Tornado, 6 Wheel, 7 Spark, 8 Hi-Jump, 9 Freeze, 10 UFO. The current
player's ability is `$D85A,X` (and `$D9C8`); the game hangs on purpose (`$80C843`) on anything from `$16` up.
Writing the number into RAM does not work as a cheat: Kirby and the icon stay plain, because the ability's graphics
are only loaded when an enemy gives it.

When Kirby hits an enemy, `$828A4F` copies the enemy's ability (`$531C,X`) to `$D9C4`; 0 means none. Three bytes
there make every enemy give one chosen ability. Same address in all three carts:

| Ability | Game Genie (all carts) |
|---|---|
| Stone / Parasol / Fireball / Needle / Tornado | `CB60-C7AC` `DD69-CD0C` plus `DF69-CDDC` / `D469-CDDC` / `D769-CDDC` / `D069-CDDC` / `D969-CDDC` |
| Wheel / Spark / Hi-Jump / Freeze / UFO | `CB60-C7AC` `DD69-CD0C` plus `D169-CDDC` / `D569-CDDC` / `D669-CDDC` / `DB69-CDDC` / `DC69-CDDC` |

All ten were run on all three carts through the Stone demo (its recorded shot hits an enemy): Kirby got the chosen
ability each time and the HUD showed it (`tools/tests/ability.lua`).

![Needle from the Stone demo's enemy](img/ability_needle.png)

### The ability roulette

Ability `$0B` is not an ability: an enemy carrying it starts a roulette (`$828DD2`). The pending ability steps through
none, Stone … UFO every three frames with a tick (sound `$43`, named MIX in the Japanese sound test) and the HUD icon
flips with it. A on the current player's pad stops it on the ability showing; left alone it stops by itself after
100 steps (300 frames), one step past where it started. Stopping on "none" gives nothing.

The table at `$82B6EB` gives each enemy type (`$40`–`$57`) its ability, and only type `$57` carries `$0B`. It is part
of the normal game: the roulette ran in an unchanged two-player game during the coverage runs (see [Routines nothing reaches](kdc_hidden.md#-routines-nothing-reaches)). What is new is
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
rolling ball on US hole 1-1 (`tools/tests/ab_phys.lua`). B uses the ability once a shot, and again after each pickup (`$82C875`, Japan `$82C62E`),
only while the ball moves. On use, `$82C90A` runs the ability's start routine; then each frame `$82CDE8` (in the air)
or `$82D572` (on the ground). Every ability but Spark clears the spin. Per-ability tables in bank `$80` (Japan has the
same bytes 1,092 lower, from `$80D729`): slope pull `$80DB6D`, gravity `$80DC1D`, rolling friction `$80DC49`, and which
terrain each ability ignores (`$80DD8B`–`$80DED1`). Speeds are in 1/65536 of a unit per frame; a plain ball has gravity
−64 and friction `0C00` (−12 per frame).

| Ability | Start (US) | What it does |
|---|---|---|
| Stone | `$82C921` | In the air: stops dead and drops (z `F800`), one small rebound on landing. On the ground: stops at once (friction `7800`, ten times the plain one). Ignores jump strips, arrows, dash tiles, and sand when it lands |
| Parasol | `$82C965` | In the air: horizontal speed × 0.51, rises 24 a frame, then falls no faster than 448, Left/Right steer. Closes near the ground. Ground friction `4000` |
| Fireball | `$82C9D4` | A dash at 8000 along the aim (traced: 7999) with no gravity or friction for 20 frames, then 10 frames of braking by 256. A wall ends it with a hop |
| Needle | `$82CAA5` | Stops the ball and pins it to the ground (traced: 893 → 0); gravity −96, friction `2C00` |
| Tornado | `$82CB01` | Lifts the ball (+640) at speed 3000, gravity −32, low friction; airborne 42 frames, about 392 frames in all. On the ground Left/Right curve it; a wall gives four times the speed for 8 frames |
| Wheel | `$82CB77` | Speed 6000 (5000 on the gentle push tiles `10`–`13`, `$82D17D`) with no friction (traced: 5999, held). A wall gives a hop and the ability ends on landing. Stays on top of water, as the UFO does until it drops (`$828020`) |
| Spark | `$82CC0E` | Plain physics (traced −12 a frame); throws bolts and sparkles (objects `$25`, `$26`). Kracko's lightning does nothing to Spark, Stone or UFO (`$828681`), and Spark clears Kracko and bumper posts out of its way (`$82EE9A`) |
| Hi-Jump | `$82CC43` | A new launch at power `11A9`, steep (traced: up 4097, along 1909, 2 units higher, 337 frames in the air). ★ It ends at a wall or 37 frames after the top: Kirby's animation there, six pictures of six frames, clears its timer `$D762` itself (`$87A9D1`). From then on it is a plain ball |
| Freeze | `$82CCAE` | Ice round the ball and a cold mist (object `$1B`); friction `0A00` (−10 a frame). Water it touches freezes (`$828034`), and it slides over the ice |
| UFO | `$82CCE5` | Holds speed 1800 at a fixed height, Left/Right turn; fuel 615 frames (`$82CD28`). B drops it (z `FD00` for 60 frames). |

Japan's routines are the same bytes (Stone `$82C6DA` … UFO `$82CA9E`), and so are Europe's, at the US addresses. ★ Run on
the European cart every ability gives the same numbers per frame (`tools/tests/ab_phys.lua`), but the ball physics
were not re-timed for 50 Hz, so in real time every shot and ability takes 1.2 times as long there: the UFO's fuel lasts
12.3 s against 10.25 s, Tornado about 7.9 s against 6.5 s. ★ Two slips in all three carts: Needle in
the air (`$82CACF`) stores the ground's height into the fraction word `$D9F8` instead of `$D9FA`, and the
UFO's height test (`$82D257`) subtracts `$DA06` where its siblings use `$DA08`. The UFO one made no difference where tried: the test only
runs on the pass the UFO leaves the ground, and rolled off a ledge where it goes wrong (course 2 hole 6) a UFO placed there flew the
same path as with the byte put right (`82D258:08`, `tools/tests/bug_ufo.lua`). The Needle one runs when B comes in the four or five frames a bouncing ball touches the ground, and made no difference either: on
course 1 hole 1, on the flat and on a slope, the shot ended as with the byte put right (`82CAD3:FA`, `tools/tests/bug_needle.lua`).
Spark's ground routine is a bare `RTL`. The rows for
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
(`tools/tests/rn_ctrl.lua`); those shots made no random call.

★ **What draws random numbers** (31 call sites, the same in Europe; `tools/tests/rn_sites.lua`): the bursts of stars
when an enemy or Dedede is hit (one of 8 directions, `$84B86D`) and other bursts and particles (banks `$84`/`$85`), a
course-map effect (`$839338`), the 2P ORDER dice (`$83DB41`: the shuffle of 8 start delays `$83DBD1`, the dice's
first faces, and the second die drawn again until it differs, `$849552`), a warp with 3–4 exits (`$82ABF6`, drawn
again while past the exit count; no hole has one, see below), which of King Dedede's two minions comes out when both are gone
(`$878A66`), and objects after a Dedede game over (`$859B67`). The Dedede fight also steps it every frame without using
the value (`$81A875`), as do the dice while they roll. **King Dedede himself uses none:** replaying the fight from one
savestate (`tools/tests/rn_dd.lua`), his path was the same every time, while a changed state (`$79` = `$1234`) brought
the right-hand minion out first instead of the left. Japan has six more sites, timers and particle offsets.

![the same moment of the Dedede fight with a different random state: left minion, right minion](img/rng_dedede.png)

★ **A constant does not work:** making the routine return 0 (`808810:A9 808811:00`) froze a 2P game on a black ORDER
screen, the shuffle at `$83DBD1` drawing over two million times for a free slot. ★ **"Counter random"** is safe: the
routine returns its own step byte `$7B` instead, which goes up by `$6D` (odd, so every value comes round) on each call.
Results are then a plain sequence, and every retry loop ends within 16 draws. Tested on the title, a 1P game, the
Dedede fight and a 2P game (US), and 1P and 2P up to ORDER (Europe, Japan); the only change seen: when both players stop
their dice on the same frame they tie every time.

| Code | US / Europe | Japan |
|---|---|---|
| ★ Counter random (all four) | `C26D-4764` `586D-47A4` `DD6F-4DD4` `6D6F-4D04` (`80880E:AD 80880F:7B 808810:00 808811:80`) | `C26F-4DD4` `586F-4D04` `DD6F-4D64` `6D6F-4DA4` (`808810:AD`…`808813:80`) |
| ★ King Dedede's right-hand minion always comes first | `CB61-C4B3` (`878A6A:A9`) | `CBB8-CDC5` (`899EB2:A9`, not run) |

### Start on any hole

No code is needed: the unlock codes add MAP SELECT to the title menu, and it offers COURSE (normal or extra),
COURSE NUMBER and HOLE NUMBER (checked in Mesen on the US cart).

### ★ The ball physics, ported

The ball update (`$81801C`, once a frame per ball from `$82C056`), its landing and rolling handlers (tables `$818136`,
`$818451`) and the launch (`$81C2E9` power, `$81C1D5` spin, `$81BA0B` velocity) are ported to `docs/js/ballsim.js`
and match the US and European carts pass for pass (319 shots on 59 holes in Mesen, 112,404 passes; `tools/ballsim_check.mjs`).
What the port turned up:
- **What the tee can dial:** any degree of aim (a tap turns it by 1, holding by 3, L and R to the next multiple of 45); power 0–63, one step a frame; side
  spin 0–12 while the gauge waits (`$81C12E`). ★ Top and back spin move only on a fly shot (`$81C170`; the gauge puts
  `$6B52` back to 6 first, `$81BF56`), so a ground shot never has any.
- **Power:** `$6ADC` is the gauge table entry (`$88A670` ground, `$88A6F0` fly) times `$80DD03`, high word, shifted
  left twice; the aim's sine and cosine come from `$80A5A2`/`$80A656`.
- **Turning tiles:** `$82A086` stores the `$889190` bitmap byte in `$B6` at `$82A0C7`, over the factor its caller left
  there, so a rolling ball is turned by the bitmap byte and `$80DDED`/`$80DDF1` are never used; landing keeps its factor.
- **Switches:** `$82B345` counts each code into `$B3B8` (`$B410` for `58`/`59`, `$B412` for `5A`/`5B`, `$B414` for
  `5C`/`5D`) and `$82BC59` reads the counts: the turning tiles' switch `$6A2A` starts on in a hole with `5B` and no `5A`.
- **The cup:** `$828B5C` puts it in place (`$828BC0`, then `STZ $6A68`); its bowl table is `$888990`, and the cart stops
  calling the ball update the pass the ball is in.
- **Water:** a skip needs top spin at least 4 from neutral: one skip at 4–5, two at 6.
- **The aiming guide moves a second ball:** `$81AF82` → `$81B1F2`, looped up to `$6AD2` times, and it leaves its last
  friction in `$6A72`/`$DA3A` (`$81B245`). The real ball reads that only when a landing goes straight into rolling. ★ So the slope the
  guide last ran over can change a shot: on extra course 7 hole 5 one stopped at the cup's rim with a slope's `07B0` left there and drops with
  the flat `0C00`. The simulator starts from `0C00`; of the 101 routes and 81 holes in one listed, two shots depend on it.
- **The guide has three lengths** (`$81AA3E`, from the code): 40 passes for a ground shot, 80 after Down on a ground shot, which also follows the ball off an edge, and 496 for a
  fly shot. A fly shot's guide first runs to its first landing; 16 frames later it is worked out again with all the landings it may show.
- **The launch angle** `$D9B6` is in degrees: 0 on the ground, 60 for a fly shot, 65 for Hi-Jump.
- **Hard hits stop the game for a moment** (from the code): a landing at an up-and-down speed of `$900` or more for 4 frames (`$818C79`), a hit on a step at `$300` or more
  for 2 (`$818C48`). Buttons pressed meanwhile are kept.
- **The bounce button** (`$82DA51`, `$82DB20`, from the code): A pressed just before a bounce adds 39/256 to the ball's speed; Y takes 25/256 off, which the cart never
  mentions. The press counts for 3 frames while rolling and 15 in the air, and the next is locked out for 22 frames.
- **Splashes** (`$828604`): small for a fall slower than `$110`, medium under `$1F0`, big from there on.
- Small slips: a branch for shallow water in the straight shores `64`–`67` can never be taken (`$82842F`); the +x clamp of the dash tiles (`$82A66B`) skips its store; `$819015` returns without storing `$DA4C`;
  sand (`$828F4E`) compares A, not Y, with 5.
- **Warps** (`B0`–`B9`, `$82AA02`): `B0`–`B3` are one group, `B4`–`B7` another, `B8` and `B9` one each; the ball comes
  out in the middle of the group's other tile, turned to the way that tile points (`$82AC6C`), and with three or more
  tiles the exit is drawn at random. The stored spin turns with it, from `$DA2C`, the
  ball's direction at the start of the pass (`$82F03E`).
- **`5C`/`5D` are a water switch:** the ball in the middle of the tile flips `$69CA` (`$82A45D`), once a visit, which
  drains or fills the hole's water; a hole with `5D` and no `5C` starts drained.
- **Hurt:** spikes, Gordos and Kracko only leave a state in `$D780`; `$82DB9A` applies it after the frame's checks. Spikes
  (`13`) throw the ball on the way it was going, `$474` a pass and `$880` up, until its next landing; a Gordo (`14`)
  bounces it off, and that state is gone on the next frame.
- **Gordos keep their own time:** bobbing ones (`90`–`97`) step through 12 heights, `$3B00`–`$B770` (`$82967B`), 9 frames
  each, a 198-frame round that runs from before the shot; rail Gordos and Kracko's lightning run on too. `A2`, a rail piece with no
  neighbour, is a Gordo that stands still.
- **Hole in one:** the hit that leaves one enemy turns that one into the cup on the spot (`$828B5C`), the game stands
  still for about 150 frames to show it, and the ball rolls on. ★ So a hole in one means hitting every enemy but one
  and running into the last one's place: 27 of the 128 one-player holes have such a shot that the search found
  (`tools/find_aces.mjs`), one for each checked in Mesen at two different moments. The other 101 got three searches of 60,000 shots each; that is not proof that none has one.
Not ported: abilities (`tools/ability.mjs` runs the cart's own code for them on the simulator's memory, with the ROM at hand), where the moving Gordos and the lightning are during a shot, and random warp exits; the water
codes `60`, `62`, `63` hang the cart itself. Kirby Bowl's routines moved, so only the US and European carts are simulated.

### ★ When the physics go wrong

Found by playing about 3.5 million random shots in the simulator (all 160 US holes, no abilities but where said;
`node tools/odd_shots.mjs [shots a hole]` searches again), then played on the real game in Mesen.

- **A shot that never ends.** Course 4 hole 4, a plain ground shot at aim 79 and power 59: Kirby ends up bouncing off one
  Gordo for good. In Mesen he was still at it after 30,000 frames, over eight minutes (`tools/tests/bug_endless.lua`), and in the
  simulator after 200,000. ★ The European and Japanese carts do the same with the same shot (still bouncing after 9,000 frames,
  reset working). The tomatoes are gone but no life is lost, because the shot is never over, and Start does
  not open the pause menu. Holding L + R + Select + Start does get out, to the title. Aim 70,
  power 42 and side spin 1 does the same in the simulator. It is the only hole
  where a shot without an ability was found that never ends.

  ![the shot that never ends](img/gif/endless_shot.gif)

- **Very long shots** that do end: the longest is 17 minutes (60,826 frames) of rolling round on a turning tile, 2P course 1
  hole 7, aim 205, power 32, side spin 12; course 2 hole 8 has one of 31,837 frames. Simulator only.
  With Freeze in hand (written into RAM; no enemy of that course gives it) one on course 2 hole 8 lasts 61,731: fly shot, aim 357, power 15, side spin 12,
  top spin 5, B after 72 frames. In Mesen it was still going after 20,000.
- ★ **Two more, with an ability in hand**, found by about 400,000 random shots with one in hand in the simulator
  (`node tools/odd_shots.mjs 1000 0-127 1 --abilities` searches again, and always plays these) and still going after 20,000 frames in Mesen:
  - **Freeze on extra course 8 hole 8.** With Freeze on, Kirby rolls along the row into the warp, comes out at its other end and rolls in again,
    regaining before the warp the speed he loses on the way; in the simulator everything in memory is the same again every 576 frames, two trips, so it cannot end. It takes no code: Freeze is on one of the hole's own enemies (code `49`), and these seven shots from the
    tee, within one life's tomatoes by the simulator's count, ended in it (aim, power, side spin, top spin, neutral 6; f = fly shot; B = frames after the launch): 157 50 1 4 f / 147 24 0 6 / 331 62 6 6, B 115 /
    176 14 1 6 f / 176 62 6 6 / 0 30 6 3 f / 2 51 2 6, B 2.
  - **Parasol on extra course 6 hole 8.** He bounces on the spikes, for a million frames and more in the simulator (aim 49, power 10, side spin 7, B after 198 frames, from the tee).
    No enemy of that course gives Parasol, so it was written into RAM (`$D9C4`) for the run.

  ![Freeze, seven shots from the tee, still rolling after 20,000 frames](img/endless_freeze.png)

  All ten abilities were also used on course 7 holes 1–6 in Mesen, six aims a hole (Wheel on course 4 too): all 396 shots ended,
  the longest after 999 frames (`tools/tests/bug_long_ability.lua`). The hole viewer's own simulator has no abilities.
- **The corner slip.** A ball that crosses exactly over the corner where four squares meet reads the height of the wrong square
  for one frame, and is lifted onto it. Mostly it drops straight back, but sometimes Kirby stays up on the higher level.
  Three such shots matched the real game from launch to rest: course 4 hole 2 (aim 28, power 53, side spin 3, top
  spin 2), course 6 hole 5 (225, 62, 6, 5) and course 7 hole 6 (173, 63, 10, 6), all fly shots.
- **What did not turn up:** no ball sank under the floor, and none rolled through a straight guard rail.
- **Warps with other than two ends.** No hole has any. Built by hand (`tools/tests/bug_warp.lua`), three and four ends work: the
  exit is random and always a real one. A warp alone freezes the game: `$82ABF6` draws random numbers for an exit
  that cannot exist (120,000 draws in half a minute). With five ends, the code stops for good (`$82ABD3`) if the ball
  enters by the fifth; that one is from the code.

## ★ Scoring, medals and ranking

From the code, run in Mesen on the US cart (`tools/tests/sc_score.lua`, `sc_tomato.lua`, `sc_giveup.lua`); the tables are
the same bytes in all three carts (Japan's addresses in brackets).

- **There is no par.** A hole's score is the shots taken: `$83D4F6` [`$83D338`] stores the shot counter `$D82A` less one.
  The counter stops at 99 and 99 is stored as it is, so ★ a score of 98 never appears (98 shots and more store 99).
  The course total (`$81C66D`) adds the eight; continues cost nothing.
- ★ **At the limits** (run with the scores poked in): a course total of 0, which is what the frozen shot counter code should give, is gold and first place
  in the ranking, ahead of everyone. The worst total, 8 × 99 = 792, wins no medal and goes last. A hole in one with 99 lives leaves 99.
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
  real cup-in. ★ Leaving a course with COURSE SELECT SCREEN takes the won lives away again
  ([below](#-bugs-of-the-us-and-european-game)); finishing it does not.
- **Two players** (from the code): 6 tomatoes each and no lives; the first to knock out an enemy takes its star, and
  hitting one in the other player's colour steals it; the player who holes out gets 2 tomatoes and tees off first;
  more stars over the course wins. ★ Giving up from the 2P pause menu (COURSE SELECT SCREEN, `$81BE24`) is a
  win for the other player, whichever of the two gives up (both run, `tools/tests/sc_giveup.lua`). Level on stars is a draw
  (`$80F816`). ★ Both balls dropping into the cup on the same shot is no trouble: the hole ends as usual and the results come up
  (`tools/tests/bug_bothcup.lua`, the balls placed over the cup).

### ★ When two balls meet

From the code of the US cart (`$82C199`), with the collisions of about 230 random strokes logged in Mesen (`tools/tests/bug_2p.lua`).

- **If neither ability is in use, the abilities in hand change places** (`$82C3FB`): bump the other player and you get what they were holding, and they get yours.
- **Tomatoes** (`$82C3B2`, table `$82C41E`): what touching the other ball costs, by the ability the player whose turn it is has in use:

| The player hit is | Plain | Stone | Parasol | Fireball | Needle | Tornado | Wheel | Spark | Hi-Jump | Freeze | UFO |
|---|---|---|---|---|---|---|---|---|---|---|---|
| plain | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 0 | 2 |
| still in Stone | 0 | 0 | 0 | 2 | you 1 | 0 | 0 | 2 | 0 | 0 | 0 |
| still in Needle | you 2 | 1 | you 2 | 2 | 0 | you 2 | you 2 | 2 | you 2 | you 2 | 0 |

  Hazards the other ball is knocked into (water, spikes, out of bounds) take theirs on top. Stone and Needle are the two that stay on between turns.
- **Hurt states** (`$D85A`): Tornado leaves the other player in state `$0D`, Wheel flat (`$0E`), Spark shocked (`$0F`; Kracko's lightning does the same), Freeze frozen (`$10`), Fireball burnt (`$0C`).
- **★ Player 2 wears player 1's colours under water.** A ball lying in water is tinted: player 1 dusky purple (`$98C796`), player 2 dusky green
  (`$98C7A4`). While the power gauge runs the ball fades through eight shades of its colours, from a set picked at `$84CB5F` (Japan `$84CB40`): pink
  `$98F552`, yellow `$98F5CE`, purple `$98F64A`. For a wet ball both players get the purple one, so player 2 turns purple while charging and green again when the ball
  leaves. The green set was made, right behind the others at `$98F6C6` (Japan `$98BADA`), and nothing loads it. One byte puts it back: `A1A5-34B4` (US and Europe,
  `$84CB7A` = `$C6`), `2CA9-3424` (Japan, `$84CB5B` = `$DA`, not run). Seen in Mesen with the under-water words
  (`$D872`, `$D874`) set by hand; that they mean water is from the code (`$82A4AE`). `tools/tests/p2_water.lua`.

  ![player 2's wet ball charging: as it is (left) and with the code (right)](img/p2_water.png)
- **A slip beside it.** Balls that meet under water throw out four extra small objects (type `$44`, `$85E883`, scattered at random) only if player 1 is in the water: `$82C349` tests
  `$D872` twice instead of both players' words. US and Europe; from the code.
- **A freeze in waiting.** What the bounce does comes from two more tables (`$82C6BA`, `$82C728`), and a value they do not have ends in an endless loop
  on purpose (`$82C4A5`, `$82C600`). The pair "you in state `$0F`, the other flat" reads past the end of its row: put in by hand as the balls touched, the game stopped there for good,
  while a plain ball hitting a flat one played on. The turn change (`$80C71E`) clears nearly every state that could get there; from the code it takes one
  stroke that flattens the other player with Wheel, then runs through Kracko's lightning (which sets `$0F`, `$82869E`, `$8287AE`) and touches them again. Spikes set a state (`$13`, `$82A576`) that reads past the row too. None of this has been seen in play.
- **Another slip, for player 2.** The squashed ball's fall speed goes to the wrong word when player 2 is the one squashed (`$82DF68`, from the code).

**Each player's own settings** (from the code, not run). After the dice a 2P game has a menu with three settings per player, 0 to 2 (`$83DD62`; kept at `$ECFB`, `$ECFF` and `$ED03`, a word per
player). `$83DFC0` applies them for the player whose turn it is: where the power gauge turns back (63, 58 or 50), how many bounces the guide shows (3, 2 or 1),
and how many frames each step of a fly shot's spin takes (3, 2 or 1).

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

### ★ The fewest shots, hole by hole

A search in the shot simulator (`tools/fewest_shots.mjs`, about 40,000 shots a hole or more) played on from where each stroke ended until
the ball dropped in the cup. It uses no abilities, so these are totals to beat, not the least possible: only on courses 1 to 4 did
the search get down to the gold medal's limit. The hole viewer plays each route.

| Course | Holes 1–8 | Total | Gold at |
|---|---|---|---|
| 1 | 1 1 1 2 2 1 2 2 | 12 | 14 |
| 2 | 1 2 1 4 2 2 1 1 | 14 | 14 |
| 3 | 2 2 2 3 2 1 3 2 | 17 | 17 |
| 4 | 1 2 1 1 1 2 1 2 | 11 | 17 |
| 5 | 2 2 2 2 3 3 2 3 | 19 | 18 |
| 6 | 4 2 3 1 3 2 1 4 | 20 | 16 |
| 7 | 5 2 2 2 1 2 2 4 | 20 | 14 |
| 8 | 2 3 1 2 4 5 3 8 | 28 | 18 |
| Extra 1 | 1 2 3 2 2 2 3 2 | 17 | 13 |
| Extra 2 | 2 2 2 3 3 3 1 2 | 18 | 15 |
| Extra 3 | 2 2 1 2 4 2 3 4 | 20 | 17 |
| Extra 4 | 2 3 1 2 2 4 1 3 | 18 | 17 |
| Extra 5 | 2 2 3 1 2 4 3 2 | 19 | 15 |
| Extra 6 | 4 1 2 2 4 3 1 3 | 20 | 16 |
| Extra 7 | 4 4 2 4 2 3 1 2 | 22 | 16 |
| Extra 8 | 5 4 2 2 4 3 4 5 | 29 | 15 |

All 101 routes of more than one stroke (15 of them made shorter since) were replayed on the US cart (`tools/tests/route.lua`: aim, power and spin set, the rest the
game's own) and every one dropped in the cup on its last stroke. One first missed: on extra course 7 hole 5 a ball the simulator put in the
cup stopped at its rim (the aiming guide had left another friction, see [the ball physics](#-the-ball-physics-ported)), so that hole has another route of two. On all 27 holes in one
a listed shot dropped there too. On course 7 hole 5, where every shot found crosses a moving Kracko, one of the four listed missed and three went in.
None of these routes uses the corner slip, though the search would have marked one: as a shortcut it saved no stroke.

★ **Kirby Bowl's own holes** got the same search, no abilities (`tools/jp_holes.mjs` puts them in a copy of the US cart for the simulator).
Every other one-player hole is the US one, so only these can differ:

| Test courses | MAPE4 | E5 | E6 | E7 | F1 | F2 | F3 | F4 | F5 | F6 | F7 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Fewest shots | 3 | 2 | 2 | 3 | 1 | 2 | 3 | 3 | 2 | 1 | 1 |

| 2P holes with [older enemies](#-holes-objects-and-demos) | MAP83 | MAPA2 | MAPA6 | MAPB1 | MAPB3 | Total |
|---|---|---|---|---|---|---|
| Older enemies | 4 | 4 | 4 | 4 | 4 | 20 |
| As released | 3 | 3 | 4 | 4 | 4 | 18 |

So the released enemies made two of the five a shot easier for one player, as far as this search shows. MAPF0, the empty King Dedede room, has no cup.
The three holes in one, MAPF1 (aim 179, power 32), MAPF6 (254, 25, side spin 0) and MAPF7 (27, 31, side spin 10), dropped on the Japanese cart too
(`tools/tests/bug_endless.lua` with `HOLE` set).

★ **Out of bounds** costs the stroke and puts the ball back where it lay, but the enemies that stroke hit stay hit. On course 2 hole 1 a stroke that opened
the cup and then left the course was followed by one straight into that cup, on the US cart (`tools/tests/route.lua`).

### ★ The fastest and the easiest routes

Two more searches with a plain Kirby (`tools/route_kinds.mjs`), both played by the hole viewer (Fastest, Easy).

- **Fastest:** the seconds the ball moves, plus 131 frames (2.2 seconds) before each further stroke: with A mashed on the US cart that was the soonest the next
  one started (131 to 254 in five tries). All 16 courses add up to 41.8 minutes, against 44.3 for the routes with the fewest shots; on 13 holes a stroke more is quicker.
  Aiming takes a real player longer, and the walk between holes is not counted.
- **Easiest:** each stroke was tried with aim and power 0, 2 and 4 off either way, 25 ways, and counts as good when it still hits the same enemies and stops within a square of
  the same place, or still drops in the cup. On average 23.8 of the 25 do. Walls and enemies stop the ball, which is what makes such strokes easy. The next stroke
  has to be aimed afresh from where the ball lies. The search found none for course 8 hole 8 and extra course 2 hole 4.

| Course | Fastest, seconds on holes 1–8 | Total | Fewest shots take | Easiest, strokes on holes 1–8 |
|---|---|---|---|---|
| 1 | 4.1 6.8 7.2 9.0 13.2 8.9 10.1 20.6 | 80 s | 89 s | 2 1 3 3 4 3 3 4 |
| 2 | 3.2 17.3 3.7 24.4 11.8 19.0 5.7 11.3 | 97 s | 107 s | 2 4 3 6 5 4 3 6 |
| 3 | 15.3 20.4 7.9 36.6 12.4 10.5 21.4 19.5 | 144 s | 154 s | 4 3 4 6 5 7 6 3 |
| 4 | 8.8 11.3 9.0 15.1 2.9 17.1 5.7 13.6 | 83 s | 97 s | 4 3 3 3 5 4 3 4 |
| 5 | 12.6 11.5 18.8 17.0 26.4 35.3 18.3 35.1 | 175 s | 181 s | 4 6 6 6 5 7 6 5 |
| 6 | 28.6 18.2 20.8 5.1 28.5 39.6 7.5 34.7 | 183 s | 191 s | 6 4 7 3 6 5 4 6 |
| 7 | 51.3 24.3 21.1 25.6 8.7 26.0 17.3 37.1 | 212 s | 217 s | 7 7 7 2 5 5 6 6 |
| 8 | 18.1 21.5 10.5 8.8 35.1 39.4 25.2 63.8 | 222 s | 225 s | 7 6 7 3 6 5 5 – |
| Extra 1 | 4.0 8.3 13.4 15.8 13.9 10.2 13.8 11.9 | 91 s | 116 s | 4 3 3 5 3 3 6 4 |
| Extra 2 | 12.8 17.6 9.7 19.8 18.5 21.9 3.5 14.9 | 119 s | 142 s | 4 5 6 – 5 5 2 4 |
| Extra 3 | 16.1 11.8 6.0 16.7 28.2 17.0 24.1 33.0 | 153 s | 160 s | 3 5 3 6 7 5 6 7 |
| Extra 4 | 19.1 18.3 7.1 21.9 17.9 30.7 7.8 26.1 | 149 s | 161 s | 4 4 3 5 3 6 2 6 |
| Extra 5 | 16.5 13.9 25.5 6.6 21.6 33.1 32.9 14.1 | 164 s | 165 s | 6 4 6 3 7 5 7 4 |
| Extra 6 | 27.8 11.8 19.7 16.0 34.1 39.6 7.5 27.8 | 184 s | 192 s | 7 5 5 4 7 6 6 4 |
| Extra 7 | 28.9 40.3 18.2 44.3 22.1 30.5 10.3 21.2 | 216 s | 220 s | 7 6 5 6 5 3 6 5 |
| Extra 8 | 55.1 26.6 8.3 15.2 26.8 24.2 33.3 45.2 | 235 s | 240 s | 6 7 4 5 5 6 7 7 |

48 fastest routes that were neither the fewest-shots route nor a hole in one were played on the US cart in Mesen (`tools/tests/route.lua`), and so were the easy routes of 24 holes:
all 72 went in. Ten of the fastest routes have since given way to quicker ones, found among the shots already listed; those ten were played there too and went in. The other easy routes have only been played in the simulator.

### ★ The best rounds, with abilities

The same search with each ability's own code run on the ball (`tools/ability.mjs`), an enemy's ability put in hand when it is hit and B
pressed at the best moment, one hole after the other, because **the ability in hand goes along to the next hole**. It is empty at the start of a course
and, from the code, after a lost life (`$DA90`, cleared at `$80F5B7`). Every round was then played from the first tee to the last cup on the US cart in
one go (`tools/tests/route.lua` with `ROUND=1`): the total the game added up was the one here on all 16 courses, and it gave the medal shown.

| Course | Holes 1–8 | Total | Gold at | Medal | Abilities used |
|---|---|---|---|---|---|
| 1 | 1 1 1 2 1 1 2 2 | 11 | 14 | gold | Hi-Jump |
| 2 | 1 2 1 2 2 2 1 1 | 12 | 14 | gold | Wheel |
| 3 | 2 2 2 3 2 1 3 2 | 17 | 17 | gold | none |
| 4 | 1 2 1 1 1 2 1 2 | 11 | 17 | gold | none |
| 5 | 2 2 2 2 3 3 2 2 | 18 | 18 | gold | Spark |
| 6 | 1 2 3 1 3 2 1 3 | 16 | 16 | gold | Fireball |
| 7 | 2 2 2 2 1 2 2 2 | 15 | 14 | silver | UFO, Spark |
| 8 | 2 2 1 2 3 4 3 4 | 21 | 18 | silver | Hi-Jump, Fireball, Tornado, UFO |
| Extra 1 | 1 1 3 1 2 2 2 1 | 13 | 13 | gold | Tornado, Fireball, Freeze |
| Extra 2 | 2 1 2 3 2 2 1 2 | 15 | 15 | gold | Fireball, Hi-Jump, Wheel |
| Extra 3 | 2 2 1 2 3 2 3 3 | 18 | 17 | silver | Needle, Stone, Hi-Jump, UFO |
| Extra 4 | 2 2 1 2 2 3 1 3 | 16 | 17 | gold | Hi-Jump, Fireball |
| Extra 5 | 2 1 2 1 2 3 2 2 | 15 | 15 | gold | Hi-Jump, UFO, Spark |
| Extra 6 | 2 1 2 2 3 1 1 1 | 13 | 16 | gold | Fireball, Hi-Jump, Tornado |
| Extra 7 | 2 3 1 2 2 2 1 2 | 15 | 16 | gold | Hi-Jump, Fireball |
| Extra 8 | 2 2 1 1 2 3 2 3 | 16 | 15 | silver | Wheel, Freeze, Fireball, Tornado |

Twelve gold medals, 242 shots in all. On the other four the search stopped one shot short of gold (three on course 8); that does not show gold is out of
reach there, least of all as most of that search ran before two slips in the simulator's abilities were put right. The hole viewer plays each hole's shots, and `node tools/gold_routes.mjs` plays them all again. A few of the shots leave little room:
B has to go down on the frame given.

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

★ **What a damaged save does** (US cart, `tools/tests/bug_save.lua`, each damage put in a good save). The boot check (`$81C310`)
looks at two things only, the progress word (`$0010`; 16 and up is refused) and the checksum. A file that fails is
wiped without a word; a save of all `$FF` or all `$44` starts as an empty one.
- **Put right at boot:** ranking records of files that do not exist (cleared), the ranking order, the members count, the next number and the places on the list.
- **Let through:** anything else, as long as the sum fits. Medal words of `$FF` show as gold on every course. The drawn name
  is not in the sum, so a damaged one loads as it is. The sum is a plain one, so damage that evens out passes too: 7 taken from
  the flags and added to the progress opened the map at course 8.
- Every damaged save tried got to the map or, wiped, to NAME ENTRY.
- The US cart sums all the files again at four places in play and wipes a bad one there too (`$81C494`, from the code); Kirby Bowl does it only on the way to the title. See
  [the program, cart against cart](kdc_versions.md).
- ★ **The ranking screen** opens with every damaged record tried (`RANK=1`); damaged records had all been put right at boot. One
  gets through: a record that is all zeros stays, and shows a player with no name in first place, 0 shots and a gold medal.

![an all-zero record: nobody, first, 0 shots, gold](img/rank_zero.png)

![a completed file 1: the title, the members list, the map at Dedede](img/complete_save.png)

## ★ Holes, objects and demos

**How a hole is stored.** `$82B0A4` makes an index from the course and hole (`$6A5A`/`$6A5E`; Japan `$81CCCE`) and
eleven tables of long pointers (`$88A770` on, `$300` apart; Japan `$8AA670`) give the hole's header and ten packed layers
(below). Indexes 0–63 are the eight courses,
64–127 the extra game (only the object layer differs), 128–159 the 2P courses, 160–179 the DEMO PLAY holes, 184 the
Dedede room, 192–223 the 2P extras and 224–255 slots only the Japanese debug map select reaches. `tools/holes.py`
lists them.
- **Course colours** (US): nine ground palettes of `$120` bytes from `$98DF64`: four wall shades first, the dark check at `+$12`,
  the light one at `+$1C`. Courses 1-8 use them in order (blue, green, purple, pink, olive, brown, grey, orange), and so
  do extra courses 1-7; extra course 8 has the ninth, black and white. The 2P courses use the first four, DEMO PLAY the
  fifth to seventh. Read from the colour memory at the tee in Mesen, on hole 1 of courses 1-8, extra courses 2 and 8 and the 2P courses, and on every DEMO PLAY hole; the other extra courses are assumed to follow

**★ The eleven blocks of a hole** (US and Europe). The first four layers are the design, one byte a cell, row by row; the other six can be worked out from them:

| Block | In memory | What it is |
|---|---|---|
| header | `$8B90` | 28 bytes: number of cells, width, depth, the picture's size in tiles and the row of its origin, then the map's name (`MAP05`, 12 bytes with blanks), which nothing reads. The loader (`$82B1EB`) copies 32, so the first four bytes of the next header come along; nothing reads those either |
| 1 | `$6B90` | the shape of the ground, `00`–`1B`; `00` is no ground |
| 2 | `$8390` | terrain and objects (the codes below) |
| 3 | `$7390` | height |
| 4 | `$7B90` | edges: bits 0–3 a rail on the −y, +x, +y, −x side. Bit 7 is read by no code: a mark of the tool the holes were made with, for a cell drawn in front of the others |
| 5, 6 | `$93B0`, `$9BB0` | first and last tile column of each row of the picture, `FFFF` for an empty row |
| 7 | `$8BB0` | where each row starts in the two tile lists |
| 8 | `7F:3000` | the ground's tiles: tops and walls |
| 9 | `7F:9800` | the markings' tiles: rails, arrows, sand, water, spikes, warps |
| 10 | `$A3B2` | where a ball that is over no ground is hidden behind some: for each half-cell column of the picture, stretches of x with the sprite priority to use (`$82F4FD`) |

- In a front cell (bit 7) the ground is in layer 9 and the markings in layer 8. 17 of the 117 different holes have some, mostly where raised ground stands in
  front of other ground across a gap.
- The packing (`$809F18`): a command byte with a length of 1–32, or two bytes with one of 1–1,024, then plain bytes, a byte or word to repeat, a byte to count up from, or a place in what is already unpacked to copy from, as it is, with each byte's bits mirrored, or backwards.
- Oddities: two holes have one tile drawn unlike the same place in every other hole (indexes 53 and 153), and hole 15's layer 10 still hides the ball behind a
  row of ground that is no longer there. The game has almost no L-shaped ground: inner corners occur a handful of times, and there are no tiles for most of them.

`docs/js/holewrite.js` makes all of this from a design; how the ground is drawn it learns from the ROM at hand. Against the cart (`tools/holewrite_check.mjs`): header and
layers 5–7 are the same in all 213 slots, layer 8 in 209, layer 9 in 212, layer 10 in 211. With each hole left out of the learning, 70 of the 117 come
out exact and 84 look the same. Its packing is 9% smaller than the cart's.

**★ New holes on the real game.** `tools/make_hole.mjs` puts new holes on the US cart: the ROM grows to 2 MB, the holes go to banks `$A0` up, and the slots'
pointers go there (each block has to stay inside one bank). Three of our own, set in front of the cart's own course 1 hole 4, were played as one round from a blank save, each to the cup: all ten layers
were the same in memory as in the ROM and every stroke went as in the simulator (`tools/tests/new_hole.lua`). The rules the game sets, which `HoleWrite.validate` checks:
- **Two enemies at least.** The last one left turns into the cup when the one before it is hit; with a single one there is never a cup.
- **Enemies on shapes 1, 4 and 5 only** (flat, or a straight slope along y or x): on shape 6 the game freezes when it has to make the cup there (`$828BCB`).
  In the game's own holes 933 enemies stand on shape 1, 52 on 4 and 63 on 5; the tee, warps, Gordos, Krackos and bumper posts are all on shape 1, but whether they have to be was not tried.
  Trampolines lie on slopes too.
- **Eight kinds of enemy at most:** video memory has eight places for their pictures (`$82B761`), and the ninth freezes the game (`$82B745`).
- **No conveyors and water in one hole:** `$82BCD7` loads one of the two sets of moving tiles, and the water comes out as rubbish.
- **At most 64 moving things at once.** When the last place is taken, the search for the next free one never ends (`$80DFE4`) and the game freezes; seen with nine
  of the Krackos `AD` on a flat hole. `AD` and `AE` take 9 places each, because the bolt they throw is eight objects; an `AC`, enemy, Gordo or bumper
  post takes one, and so does each kind of glowing or turning tile in the hole. The game itself was seen to take up to 19 more in play, and 36 for the
  letters and fireworks after a hole in one. The fullest hole of the game takes 27 (index 208); `validate` lets 32 through, and holes of 40 were played without a freeze.
- **Codes nobody can see:** `35`, `39`, `3B`, `59`, `72`, `73`, `76`–`7B` and `B9` work, by the tables, but no US or European hole has them, so how the game would draw them
  is not known. `validate` refuses them, and the codes that do nothing. It also refuses the dimple, shape `03`, where the ball never comes to rest.
- **Off the ground:** the ball goes back where it lay before the stroke, and enemies hit on the way stay hit (seen on a hole without rails).
- **Title demos:** a demo ends only when the ball drops in the cup. The four (`$88C870`) play on course 1 hole 1, course 6 holes 3 and 5 and extra course 2 hole 6; with another
  hole there the demo runs on until a button is pressed, so the patch points such a demo to one whose hole is still the game's own.
- Ground colours and background go by course, music by course and hole, and the medal limits (`$81C735`) are not part of a hole.
- The game's own holes take 561 to 3,750 bytes, 1,928 in the middle; the 64 of the normal game take 129,344.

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

**Kirby Bowl's test courses and drafts.** The twelve test courses are known: indexes 180–191, MAPE4–E7 and MAPF0–F7,
where the US cart has empty Dedede rooms; MAPF0 is that empty room here too. ★ All twelve play: put in place of course 1 hole 1 on
the Japanese cart (`tools/tests/co_hole.lua`), each loaded and took a shot from its tee, and none hung.
★ Three of the spare object layers are drafts of MAPE4's (8 × 8): slot 242 (`$A4BF2B`) is the
same layer, slot 243 (`$A4BF5B`) has Hi-Jump (`48`) at (1,0) and Stone (`41`) at (7,6) where MAPE4 has two Fireballs
(`43`), and slot 240 (`$A4BFCC`) moves the tee from (7,0) to (5,2) and has two Cappys at (2,5) and (3,5) instead of
the three enemies. Slots 244–247 repeat the object layers of 180–183. ★ 249 (`$A49574`: rail
pieces and three enemies) and 254 (`$A4BCD5`: a ring of the unused terrain `09` around a tee) fit a 12 × 12 hole but belong to
no hole left on any of the carts, the prototype's 80 included; no spare layer is a prototype layer either.
★ Two more spare layers of 12 × 12: **239** (`$A4951E`) looks like an older draft of 2P course 1 hole 7 (MAP86, index 134) (?): a Gordo and four enemies on a loop of
rail round a tee on that hole's own tee cell (6,5). The loop lies on its floor, with its four corners on the four raised corner cells. Today's hole has a rail of another shape, trees, and turning
tiles round the tee. The tiles' swirls still show under the spare layout, because the floor picture is stored apart, but the layout has no such tiles. Forced: loaded in place of course 1 hole 1 in a
one-player game, it plays (`tools/tests/show_gadget_jp.lua`). **241** (`$A4A538`): two Cappys in opposite corners, (0,0) and (11,11), and four rows of jump strips round a tee at (5,6). It fits
no hole left; MAP87 is the only 12 × 12 two-player ground with land in both corners, but most of the strips would lie on its slopes.
★ **Codes `D0`, `D1`, `D4` and `D6`** in slots 250–253 and 255 draw nothing and do nothing: both type tables have no object for
any code from `BA` up, the terrain tables treat them as plain ground, and put on course 1 hole 1 of the US cart, the same shot
came to rest on the same spot as with an empty square (`tools/tests/co_obj.lua`). ★ They may be older than the game: Special Tee
Shot's own layers use `D0`, `D1`, `D3` and `D4` too, in rows of six (slot 4).

![Kirby Bowl's twelve test courses in play](img/jp_test_courses.png)

![2P course 1 hole 7 of Kirby Bowl: today, with trees and a rail with stepped corners (top), and with spare layout 239, a Gordo on an eight-sided rail (bottom)](img/show_gadget_jp239.png)

![MAPA6 as it is (top) and with its old object layer (bottom), across the hole](img/jp_old2p_a6.png)

![MAPB3 as it is (top) and with its old object layer (bottom)](img/jp_old2p_b3.png)

★ `patches/kirbybowl_old2p.ips` points the five holes' object layers at the old ones (10 bytes in the table at
`$8AAC70`), so a normal 2P game plays them; the 2P extra holes keep theirs, since each old layer is much closer to the
normal hole's. All five were played with the patched cart (`tools/tests/kp_old2p.lua`) and the copy-protection result
stayed 0.

![MAPA6, MAPB3 and MAPA2 in a 2P game with the patch](img/jp_old2p_patch.png)

**★ Every object code.** `$82BDBC` turns each object-layer code into an object type (the same table in all carts):
`40`–`4F` and `57` are enemies, `80`–`97` Gordos, `70`–`7B` rotating tiles, `98`–`A2` rail pieces, `B0`–`B9` warps,
`AC`–`AE` Kracko: `AC` throws nothing, `AD` and `AE` throw lightning. The enemy codes and what each gives, hit in Mesen (`tools/tests/co_obj.lua`): `40` Cappy
(nothing), `41` Stone, `42` Parasol, `43` Fireball, `44` Needle, `45` Tornado, `46` Wheel, `47` Spark, `48` Hi-Jump,
`49` Freeze, `4A`–`4E` nothing, `4F` UFO, `57` the roulette (`50`–`52` are moving copies of `4D`–`4F`). Unused:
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
| `00` | ground; `0C` the tee mark. In the Dedede rooms `C3` is the tee (`$82ACBF` looks for either) and `0D` the place where Dedede stands |
| `02` | bumper post |
| `04` | sand: the ball stops dead |
| `05` | spikes: Kirby is thrown up and loses tomatoes |
| `08` | the cup: in no hole's data, written when the last enemy is beaten (`$828BC0`); a slow ball drops in, a fast one rolls over |
| `10`–`13` | a gentle push one way |
| `14`–`17` | arrows: in the middle of the cell the ball is turned that way, at the speed it has, and its spin is cleared (`$80DE79`: not for Stone, Fireball, Needle, Wheel or UFO) |
| `18`–`1B` | dash tiles (not for Stone, Needle or UFO) |
| `1C`, `1D` | a jump strip down the middle of the cell (not for Stone, Fireball or UFO: `$80DD8B` rolling, `$80DDB7` landing) |
| `20`–`24` | trampoline: a landing bounces |
| `28`–`2D` | guard-rail walls |
| `30`–`3B` | conveyors, three codes per direction |
| `58`, `59` | the day and night switch, in 2P holes only: a touch flips `$6A2E`, which picks a darker set of backdrop and ground colours, and a sun or a moon comes by (`$82A335`, `$80CC3D`). With two players every star, the one over the cup too, then goes to the other player (`$84F0B9`, `$84F939`). From the code and the tiles, not run |
| `5A`, `5B` | switch: a ball in the middle of the tile, rolling or landing, stops the rotating tiles or starts them again (`$6A2A`), once a visit |
| `5C`, `5D` | the water switch: drains or fills the hole's water, once a visit; the game stands still for 65 frames while it does |
| `61`, `64`–`6F` | water and its edges: Kirby sinks and loses a tomato |

★ **Unused:** `01`, `03`, `06`, `07`, `09`–`0B`, `0E`, `0F`, `1E`, `1F`, `25`–`27`, `2E`, `2F`, `3C`–`3F`, `5E`, `5F` are
plain ground; `35`, `39`, `3B` are conveyors like the ones used and `59` a switch like `58`. ★ **Water codes `60`, `62`
and `63` freeze the game:** their edge table entry (`$8283EE`) points at `$82840E`, a branch to itself, so the moment
the ball reaches the cell everything stops (run: the ball held still, the loop ran 8 million times). `03`, `09`, `0E`,
`0F`, `35` and `39` appear only in the Japanese test courses; MAPE5 has a tee in each corner (`0C`–`0F`), though only
`0C` and `0D` are read by any code. The shape layer is a full set of slopes (`00`–`1B`); only the dimple `03` is unused
(the ball keeps rocking in it), and shapes past `1B` read into other data.

![water code 61 (top), and unused code 62 freezing the game: the same picture 150 frames apart (bottom)](img/terrain_water_hang.png)

**★ Two old demo endings.** The demo table (`$88C870`, 24 entries: 4 title demos, 20 in DEMO PLAY) is all in use,
but between its records sit two tails with no pointer, the same in all three carts: `$88D47A`–`$88D53B` (194 bytes,
its steps add up to about 950 frames, holding L + R with taps of Y, which no demo does) is the end of a longer, earlier take of demo 16,
and `$88D712`–`$88D733` the end of an earlier demo 20. Their starts were overwritten. Replayed in Mesen from demo 16's
start (`tools/tests/pr_orphan_demo.lua`) the first drives Kirby through a few shot set-ups and then waits: out of step
with the hole, as a tail would be.

![the demo 16 tail replayed](img/demo_tail.png)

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

★ **Waiting is not free, and nowhere is safe.** Dedede and two helpers walk at Kirby while he takes aim. Left alone from the
start of the fight (`tools/tests/bug_wait.lua`, US cart), a helper reached him after 719 frames, about 12 seconds; Dedede
reached the front 212 frames later, and that ended the fight at once, with nine lives on the counter: his arrival sets the lives to 0
(`$8788C5`), then GAME OVER. A second try that spent one weak shot first lost a life to a helper and then
the fight, 1,243 frames after it came up. Helpers only go for Kirby
in the front row (`$879440`, `$D8B6` = `$6B66`), but Dedede's own arrival does not look at where Kirby is (`$878B9B`), so
standing further up only avoids the helpers (that part from the code). The music changes when he is three rows away (`$878AE2`), but not on the last life
(see [the bugs of this fight](#-bugs-of-the-us-and-european-game)). ★ The helpers may have been meant to come faster and faster (?): the table of waits at `$878959` goes
360, 240, 180, 120, 60, 60, 30, 10 frames, but its index is only ever cleared (`$8786B7`), so it is always 360 (from the code).

![waiting: a helper comes, hits, and Dedede ends the fight](img/dedede_wait.png)

★ **What hurts him.** Only the ball itself, and only from the air. `$87EEEE` runs every frame after the ball physics
(from `$82C05A`) and checks the ball (`$D9F0`/`$D9F4`/`$D9F8`) against a box round Dedede (`$ED2F`/`$ED33`/`$ED37`). The
damage comes from the ball's height above the floor under it (`$87EF36`, table `$87EF88`), not from its power:

| Height above the floor | Damage | Hits from 24 |
|---|---|---|
| under `$4000` (rolling) | 0 | - |
| under `$10000` | 2 | 12 |
| under `$16000` | 4 | 6 |
| under `$1D000` | 6 | 4 |
| higher | 8, but he can't be touched there | - |

★ **Four shots are the fewest that can win.** The 8 is out of reach: the box ends at the height of Dedede's own floor plus
`$1D000` (`$87EEEA`), just where that row starts, and the fight's floor (hole index 184) is flat. A hit also ends the shot
(`$D74A`), so 6 is the most one shot takes, and 24 needs four. Eight in the extra game. From the code and the hole's data.

★ **The damage is halved in the extra game** (`$EAB9`, copied from the menu choice `$ED99`): with every extra course done, PLAY EXTRA COURSE
has its own fight on the map, and there a fly shot took 3 instead of 6 (`tools/tests/sv_complete.lua` with `EXTRA=1`
`FIGHT=1`). So that fight takes eight. In Mesen
(`tools/tests/sd_dd.lua`, the ball placed on him at each height) the bands took 24 to 24, 22, 20 and 18. Played shots
(`tools/tests/sd_ddfly.lua`): a ground shot that ran into him took no health, only pushed him back half a cell (0.516, in the runs of `bug_dedede_late.lua`) and ended (which is why the earlier search, all ground
shots, never found a hit), and all 15 fly shots tried came down on him for 6. So a fight takes four good fly shots.
★ **The fastest fight, won with four shots** from the button presses alone on the US cart (`tools/tests/dedede_hits.lua`, `TIMED=1
NEED=6 KS={0,2,0,2}`): 6 off each time, no life lost, then the win and the credits. Dedede moves the same way each time, so waiting
before a shot is how to line it up. The shots are the same high fly shot, the 2nd and 4th after waiting 100 frames (1.7 seconds).
★ **Winning on your last life** works, but not if the same shot also goes out: `$87E7DA` looks at the ball before Dedede's health,
so with health 0, no lives left and the ball out, the fight is lost. With lives left it costs one, and the next shot wins
(`tools/tests/bug_dedede_last.lua`: health and the out flag poked in).
 Controller 2's X was
pressed through these runs; nothing new.

![the fight; the ending after the win](img/dedede_win.png) ![a fly shot coming down on him: 6 off](img/dedede_hit.png)

## ★ Bugs of the US and European game

Nineteen slips (one of them, the lost lives, may be a rule), found in the US cart's code and then made to happen in Mesen. Others are above, under
[the physics](#-when-the-physics-go-wrong) and [two balls](#-when-two-balls-meet).

- **Played** means from button presses, with only the start written into RAM (the hole, or the way into the King Dedede fight). **Forced** means balls, abilities or flags were written in too.
- Europe has the same code at the same addresses; "both" means run on the US and the European cart. In brackets: the same code in Kirby Bowl. Only the lives were run there.
- Tests are in `tools/tests/`. A "?" marks what the game was meant to do where that is a guess.

### Out on the course

- **A Gordo you can roll through** (played, both). On course 2 hole 7 (aim 16, gauge 15, straight from the tee) a Gordo on rails knocks Kirby aside and takes a tomato. When they meet again he
  rolls along inside it for about two squares, 156 frames, unhurt; the Gordo hits him again only when he has come out. It is not rare: 10 of 21 starting moments on the US cart did it.
  The word `$6A22` says "this Gordo has hit already", so that one touch counts once. On rails only a pass on the strip without a touch clears it (`$829B23`, or `$829939` on landing); a ball
  knocked straight off the strip goes past that (`$829977`), and the next touch is taken for the old one (`$829B2B`). Neither the next stroke nor the next hole clears it, and both players share
  it, so it should carry over (from the code). `bug_object_gordo.lua`, `show_bugs_gordo.lua` [same addresses, word `$6A24`]

  ![left: Kirby rolls along inside the Gordo, unhurt until he comes out; right, with the code, it throws him off after a moment, which costs a tomato](img/gif/show_bugs_gordo.gif)

- **Wheel turns back after a warp** (played, both). On extra course 2 hole 6, in three strokes, a warp turns Wheel from 93 to 270 degrees; one pass later he is back at 93, rams the wall behind the
  exit and the ability is lost. When Wheel comes down from a short hop, `$82D807` loads the speed worked out earlier (`$D764`/`$D766`), and the warp (`$82AA32`) does not update it. In the simulator
  the same old direction can come back without a warp, if the heading changed between B and the landing (?). `show_bugs_wheel.lua` (buttons only), `bug_ability_turn.lua` [`$82D5B7`]

  ![left: Wheel comes out of the warp, pops up against the wall behind it and stays there; right, with the code, it drives out across the course](img/gif/show_bugs_wheel.gif)

- **Fireball speeds up when it should brake** (played, US; the test here writes aim and gauge in, and ran on both). Its brake is worked out once, against the direction of the start (`$82C9E3`), and added in the last ten passes
  (`$82CFE0`). If a warp turns the ball in between, it pushes the wrong way: on extra course 1 hole 4 the speed went from 7,989 up to 9,560, with a swing of 11 degrees, where the
  code would brake it to about 5,440. How much and which way depends on the warp. No fix was tried: the push would have to be worked out again after the warp. `bug_ability_turn.lua` with
  `ROUTES='67 163:60:6:6:0/276:18:6:6:0:60'` [`$82CD90`]
- **Landing on a gentle push tile** (`10`–`13`) (forced, both). `$80DDE3` holds a factor and a limit for the plain ball (25, 200) and for Wheel (6, 50). `$82A809` takes index 2 for Wheel where 4
  is right, so it reads factor 200 and limit 6; and the fall speed is negative, so the product comes out over the limit, and `$82A82E` then loads the factor in the limit's place. Wheel is pushed by
  200 where 50 is right, the plain ball always by 25, which is probably too little (?). The difference is 1 to 3 degrees, nothing you would notice. `bug_ability_push.lua` (extra course 2 hole 7) [`$82A809`]
- **Bubbles at odd times** (played, both). A ball lying in water sends up bubbles; the wait before the next one is picked at `$85E80A` from the six bytes at `$85E87D`. Every second pick goes past their end, into the
  code behind them: 185, 83 or 69 frames, and 240, the second 60 and 15 are never used. `ORA #$0600` (`$85E813`) should probably be `#$0100` (?). `bug_object_bubbles.lua` (course 4 hole 4) [`$8899FC`, table `$889A66`]

### Two players

- **The ice is gone, the turn is lost anyway** (forced, both). Freeze sets a "loses a turn" word on the player it freezes (`$D79A,X`, `$82DCD1`). Fire and lightning (`$82E1C6`) and water (`$82E1AD`) clear it when they thaw
  him; spikes and Gordos knock the ice off and leave it, and `turn_begin` (`$80C774`) skips his turn. Seen on 2P course 4 hole 5 on spikes, and with a Gordo on 2P course 4 hole 2 (one run, Europe).
  That it is an oversight is a guess (?). [`$82DA81`, `$80C30A`, `$82DF76`]
- **Frozen twice, no turn lost** (forced, both): the same word's other effect. If a Gordo or spikes take the ice off and he is frozen again in the same stroke, the word goes to 2, and only exactly 1 skips a
  turn: he comes out of the ice and aims. A second touch while he is still iced does not count. From the code, later freezes on that hole then cost him nothing either, until something clears the word.
  Both by `bug_ball_thaw.lua`. From the data, play could lead there on 2P course 2 hole 8 and 2P course 4 hole 1, which have a Freeze enemy and Gordos; not tried.

  ![Set up by hand. Left: player 2 loses the ice on the spikes, and player 1 shoots again; right, with the code, player 2 gets his turn. The square-cut patch of spikes at the top left at the start comes from putting the balls there by hand (?)](img/gif/show_bugs_lost_turn.gif)

- **Freeze on a pond treats the two players differently** (forced, both). The ice should melt once both balls are still (?), but the test at `$82D83F`–`$82D852` always reads player 2's speeds. So when player 1
  freezes the pond and hits the other ball, the ice stays, player 2 is a block of ice and loses his turn; when player 2 does the same, the ice melts at the hit, both balls sink, and player 1 is
  thawed and plays. Player 1's side is not clean either: the ice was still there when the run ended. The other ball was put on the ice in mid-stroke, and nobody has shown
  that play can lead there. `bug_twop_ice.lua`, `show_bugs_twop.lua` (2P course 3 hole 6) [`$82D5EF`]

  ![Set up by hand; the film starts just after the hit. Left: player 1 has Freeze, the pond stays ice; right: player 2 has it, the pond melts and both balls sink](img/gif/show_bugs_freeze_water.gif)

- **The winner's box blinks green after a give-up** (played, both). Choose COURSE SELECT SCREEN in the two-player pause menu and the other player wins, but his box on the course select blinks in the colour
  of a draw, not his own pink or yellow, whichever player gives up. `$81BE24` sets the winner (`$D7FA`) but not the copy the blink reads (`$D7FC`, `$848DAF`), which is a draw from the start of a session. After a
  full course it would hold that course's result (from the code).
  A fix of the same length (19 bytes) ran on the US cart. `bug_twop_menu.lua` [`$81C6E2`]
- **EXIT has a setting** (played, both). In the handicap menu Left and Right also work on the EXIT row: `$83DE10` does not look at the row, takes code for an address (`$83DE42`) and changes a word in
  a buffer of hole data (`$7EA99B`) between 0 and 2. Nothing on the screen changes. `bug_twop_menu.lua` [`$83DE72`]
- **Two at once are silent** (played, both). If both players change a handicap in exactly the same frame, both settings move but there is no sound. `$80B587` marks a new sound by flipping bit 7 of its number, and the
  same sound asked for twice in one frame flips it back. `bug_menu_small.lua` [`$80B76C`, `$83DDC4`]

### In the King Dedede fight

All three are in `bug_dedede_late.lua`, the films of the first two in `show_dedede_bugs.lua`; these two were timed for the US cart and not seen on the European one.

- **Hit at the last moment, he is not pushed back** (played, US). The push (`$8787F0`) goes through the routine for his arrival (`$878B9B`), which leaves without moving him once he is in his last step before the
  tee (`$878BC2`). A fly shot that hit him 1.969 cells away pushed him back 0.853; at 1.906 it took its 4 health but did not move him, and 82 frames later he arrived, which ends the fight however many lives are left.
  The moment lasts one of his steps: 6 to 30 frames, by the stage of the fight and which of his two steps it is (table `$878979`, from the code). A hit that takes his last health still wins (from the code). [`$899C38`, `$89A00A`]

  ![the same buttons twice: left, he stays put and the life counter drops to 0; right, with the code, he is pushed back and Kirby gets another shot](img/gif/show_dedede_knock.gif)

- **Knocked away with nobody near** (played, US; rare). A helper touches the spot where the ball lay after the shot was over; the game remembers it and hits Kirby at the next aim, back at the tee. `$87E7D4` ends the shot
  the moment the ball stops, and from then on `$879820` takes any touch for one on a waiting Kirby, though the ball is only moved to the tee some 50 frames later (`$87E94C`). The flag (`$ED55`/`$ED57`) is read as the
  aim starts (`$81A93A`). [`$89C7F5`, `$89AC68`]

  ![the same buttons twice: left, Kirby is thrown into the air at the tee with nobody near him and loses a life; right, with the four codes that cancel the late hit, he stands and can aim](img/gif/show_dedede_late.gif)

- **No warning music on the last life** (played, both). If King Dedede crosses the line three rows from the tee while the life counter is at 0, the music does not change (`$878AF1`). The test is there on purpose, probably to
  keep the GAME OVER music safe (?), but 0 is also the normal last life. [`$899F39`]

### Menus, lives and sound

- **COURSE SELECT SCREEN takes the lives you won** (played on all three carts). Three holes in one on course 1 make 5 lives; pause, choose COURSE SELECT SCREEN, and the map shows 2. Finishing the course keeps them. The
  routine for leaving (`$80C0A1`) copies `$D7F8` into the lives, and only a new game writes that word, always 2 (`$80C05B`). This may well be a rule and not a slip: it stops you from making an easy hole in one and leaving,
  over and over. `bug_score_lives.lua`, `show_bugs_lives.lua` [`$80BC37`]

  ![left: 5 lives become 2 on the course map; right, with the code, they stay 5](img/gif/show_bugs_lives.gif)

- **A reset on a DEMO PLAY caption can make a later reset freeze the game** (freeze played, US only). A caption box sets `$0008`, so that the pads are read even while the game is busy (`$82F80D`). L + R + Start + Select in the box (hold
  L + R, then Start and Select together; from the code, not on the last page) skips the line that clears it (`$82F899`). From then on a reset can cut the game short: 1, 2 or 3 frames after the GAME OVER song begins
  to load (`$83D90F`) it leaves a black screen for good, waiting for the sound chip. On the European cart the switch stays on too, but no freeze was found in 1 to 4 frames tried.
  - **It can also wipe a file** (forced, US): a reset on one frame, of ten tried, while the game saved after a course's last hole left a wrong sum, and the boot check cleared file 1. The last-hole flag (`$6A62`) was written in on hole 1.
  - `bug_menu_reset.lua`, `show_bugs_reset.lua` [`$87DE26`, `$87DEB2`, `$808333`; Kirby Bowl's save routines differ, so the wipe is not checked there]

  ![a caption reset, the last tomato lost, a second reset: the left half stays black because the game has stopped; right, with the codes, the title comes back](img/gif/show_bugs_reset.gif)

- **The music jumps instead of fading** (played, both). When the power gauge opens after A the music drops to half volume in one step, and it jumps back when the gauge closes. The two fades have their signs swapped (`$81BF34` goes down
  with +6, `$81C0B4` up with −6), so each ends at once (`$80B620`). It was probably meant to glide (?). `$87E7AA`, in the King Dedede fight, has the same sign (from the code). `bug_menu_small.lua` [`$81C7F2`, `$81C972`, `$89C7CB`]
- **The course map ignores A while Up is held** at the last open course, and B and Start too; the same with Down at the first (played; Up with A on both, the rest US). `$839963` looks at the held cross first and goes straight back when
  there is no further course. Letting go cures it. `bug_menu_small.lua` [`$8397DF`]
- **A refused sound silences the next** (played, both; SOUND ROOM only, opened with a patched medal check). Play 062 (`$3E`), then quickly 064 (`$40`) and 066 (`$42`): 064 is refused, as it should be, but it keeps the channels it had already
  taken (`$80B55D`–`$80B585`), so 066 is silent as well. Without 064 it sounds. It never came up in 13,000 frames of title and demos or in 70 shots. `bug_menu_small.lua` [`$80B73C`]

### Codes against them

For the US and European carts; tried as changes to the ROM in Mesen, none typed into a real Game Genie. There are no Japanese ones.

| What it does | Game Genie | Bytes | Run on |
|---|---|---|---|
| The free ride through a rail Gordo ends after 15 passes and costs its tomato. It shortens the ride; the full fix takes 12 bytes (`bug_object_gordo.lua`) | `D3B4-34AC` | `829B2B:0E` | US, Europe |
| Wheel keeps the direction the warp gave him (all three; of 1,200 random shots in the simulator 3 came out different) | `4D2D-446C` `BC2D-44AC` `2F2D-47DC` | `82D80A:20 82D80B:9A 82D80C:D1` | US, Europe |
| Whatever knocks the ice off gives the turn back too, and a second freeze costs one turn (that part was run with the equal `82E1D6:EA 82E1D7:EA`) | `DD32-1FA6` | `82E1D7:00` | US |
| The pond's ice melts for both players: fair, but not the rule that seems meant | `DD20-4DAC` | `82D843:00` | US |
| King Dedede is pushed back by a late hit too. It buys one more shot: he still comes, about 300 frames later | `A86E-3D92` | `8787F1:CB` | US; Europe a won fight only |
| No late hit from a helper (all four, as in the film) | `993A-14F3` `323A-1493` `953A-1423` `323A-17F3` | `87E9C8:55 87E9C9:ED 87E9CB:57 87E9CC:ED` | US; Europe a won fight only |
| The same with one code: the ball knocks the helper away, but he comes back and may hit Kirby at the tee | `C232-3FF2` | `87E7D4:AD` | US; Europe a won fight only |
| Won lives stay when you leave a course (and can be collected on hole 1 for ever) | `E0AC-4D6D` | `80C0A2:F4` | US, Europe |
| A reset clears the caption's switch (both) | `BA67-3FDD` `D667-3F0D` | `808334:9C 808335:08` | US, Europe |
| The music fades when the gauge opens and closes (both) | `EC87-3F65` `D1A8-4F60` | `81BF36:FA 81C0B6:06` | US |
| The warning music starts on the last life too (both); what it does to the GAME OVER music was not tried | `3C6E-CFF3` `3C6E-CF93` | `878AF4:EA 878AF5:EA` | US |
| Bubbles use their own table | `DF3F-4F91` | `85E815:01` | US |
| Wheel's own row and the real limit on push tiles (both). Not a full fix: the push is then always the limit | `D0CD-446C` `D0C4-47AC` | `82A80A:04 82A82F:04` | US, Europe |
| A works on the course map with Up held, but holding Up or Down no longer repeats (from the code) | `9EB1-1DD3` | `839960:5F` | US |

`DD32-1FA6` was also run together with the three codes that make every enemy give Freeze (`CB60-C7AC` `DD69-CD0C` `DB69-CDDC`), in the same hand-made scene.
