# Kirby's Dream Course / Kirby Bowl: How it plays

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art).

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

Japan's routines are the same bytes (Stone `$82C6DA` … UFO `$82CA9E`), and so are Europe's, at the US addresses. ★ Run on
the European cart every ability gives the same numbers per frame (`tools/tests/ab_phys.lua`), but the ball physics
were not re-timed for 50 Hz, so in real time every shot and ability takes 1.2 times as long there: the UFO's fuel lasts
12.3 s against 10.25 s, Tornado about 7.9 s against 6.5 s. ★ Two slips in all three carts, from the code: Needle in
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
(`tools/tests/rn_ctrl.lua`); those shots made no random call.

★ **What draws random numbers** (31 call sites, the same in Europe; `tools/tests/rn_sites.lua`): the bursts of stars
when an enemy or Dedede is hit (one of 8 directions, `$84B86D`) and other bursts and particles (banks `$84`/`$85`), a
course-map effect (`$839338`), the 2P ORDER dice (`$83DB41`: the shuffle of 8 start delays `$83DBD1`, the dice's
first faces, and the second die drawn again until it differs, `$849552`), a warp with 3–4 exits (`$82ABF6`, drawn
again while past the exit count; never run), which of King Dedede's two minions comes out when both are gone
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
  friction in `$6A72`/`$DA3A` (`$81B245`). The real ball reads that only when a landing goes straight into rolling.
- Small slips: the +x clamp of the dash tiles (`$82A66B`) skips its store; `$819015` returns without storing `$DA4C`;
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
Not ported: abilities, where the moving Gordos and the lightning are during a shot, and random warp exits; the water
codes `60`, `62`, `63` hang the cart itself. Kirby Bowl's routines moved, so only the US and European carts are simulated.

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
- **Course colours** (US): nine ground palettes of `$120` bytes from `$98DF64`: four wall shades first, the dark check at `+$12`,
  the light one at `+$1C`. Courses 1-8 use them in order (blue, green, purple, pink, olive, brown, grey, orange), and so
  do extra courses 1-7; extra course 8 has the ninth, black and white. The 2P courses use the first four, DEMO PLAY the
  fifth to seventh. Read from the colour memory at the tee in Mesen, on hole 1 of courses 1-8, extra courses 2 and 8 and the 2P courses, and on every DEMO PLAY hole; the other extra courses are assumed to follow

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

**★ Kirby Bowl's test courses and drafts** (read from the data and drawn by the hole viewer, not played). Indexes
180–191 hold eleven small test holes, MAPE4–E7 and MAPF1–F7 (MAPE6 is a hill covered in conveyors); the US cart has
a MAPF0 filler there. Three of the spare object layers are drafts of MAPE4's (8 × 8): slot 242 (`$A4BF2B`) is the
same layer, slot 243 (`$A4BF5B`) has Hi-Jump (`48`) at (1,0) and Stone (`41`) at (7,6) where MAPE4 has two Fireballs
(`43`), and slot 240 (`$A4BFCC`) moves the tee from (7,0) to (5,2) and has two Cappys at (2,5) and (3,5) instead of
the three enemies. Slots 244–247 repeat the object layers of 180–183. Not settled: 249 (`$A49574`) and 254
(`$A4BCD5`) fit a 12 × 12 hole but match no test course (254 is a ring of the unused terrain `09` around a tee), and
250–252 hold codes `D0`, `D1`, `D4` and `D6`, outside every known object range.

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
| `5C`, `5D` | the water switch: drains or fills the hole's water, once a visit; the game stands still for 65 frames while it does |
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
