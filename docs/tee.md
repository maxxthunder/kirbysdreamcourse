# Special Tee Shot (USA) (Prototype)

The 1992 golf game Kirby's Dream Course was built from. The dump is a 1 MB LoROM image with no cartridge header (all
`$FF`), reset at `$808030`. It boots to its own title (1 PLAYER STROKE / 2 PLAYER STROKE), a members list with a
SIGN HERE name entry, a class select (BEGINNER, AMA., PRO., MASTER) and an attract demo. Read from its code
(`disasm/tee`) and run in Mesen 2. ★ = not in the saved prior art.

![title](img/tee_title.png)

## Button codes

| Where | Buttons | Effect | Status |
|---|---|---|---|
| During play (flag `$1A30` set) | Hold L + R + Select + Start | ★ Soft reset to SELECT CLASS (`$80830A`) | new, verified |
| Whenever `$0000` is not 0 | Hold L + R + Select + Start on controller 1 | ★ A second check that jumps to `$808004`, a full restart. `$0000` is set only by a main loop the game was never seen to reach | new, code only |

The scans used on the Dream Course carts (`tools/combos.py`, `tools/seqs.py` with this game's pad layout,
`tools/unset.py`) found nothing else: the other button runs are ordinary menus (an A / X / Y choice at `$82B324`, an
X / Y prompt at `$82BDDE`). Pad bytes here: held `$51`/`$53`, repeat `$55`/`$57`, new `$59`/`$5B`, and the current
player's copies at `$5D`/`$5F`/`$61`.

## ★ A graphics viewer nothing calls

`$858000` is a self-contained tile viewer: it shows one layer, fills it with a 16 × 16 grid of tiles, and loops on
controller 1. Up/Down page through the graphics data `$1000` bytes at a time, Left/Right pick one of eight
palettes. No code or table points at it, and none of the Kirby carts has it.

It was run in Mesen by rewriting the return address of the frame interrupt once the title was up
(`tools/tests/tee_viewer.lua`); it is not reachable with a code.

![viewer](img/tee_viewer1.png) ![viewer, another page and palette](img/tee_viewer2.png)

## ★ An input recorder

Every frame the pad routine can log controller 1: when `$6F` is set it writes each change of the held buttons, with
the number of frames since the last one, through the pointer at `$75`; `$808351` sets up the matching playback
(`$7D`). At power-on (`$80815F`) the game reads the first byte of the ROM: 0 starts recording to `$40:0000`, anything
else starts playback from there. This dump has 0, so it always "records" into an address with nothing behind it.
It looks like the tool the attract demos were captured with (that is a guess).

## ★ Hole names, placeholders included

Each hole intro prints the class, hole number, par and an internal name from the table at `$85D475` (offsets at
`$85D3D3`). The eight class lists at `$85C793` use every one of the 80 names, so the placeholders do appear:

| Class | Holes 1–8 | Holes 9–10 |
|---|---|---|
| Beginner | WELCOME, WATER_HOLE, STEPS, GAP, BIG_WAVE, STEPS2, TWIN_PARK, AIR_CURTAIN | MAP0A, MAP0B |
| Amateur | BLUE_LAKE, SPACE_SHIP, LAUNCHER, TOWER, SPOON, WATER_SQUARE, STADIUM, HILL_CLIMB | GATAGATA, RIGHTTABLE |
| Pro | CLIFF, BIG_SLIDER, DOUBLE_JUMP, DOWN_HILL, SPLASH, V_TURN, BUTTERFLY, HURDLE | EE, EE |
| Master | RIB, TWIN_BRIDGES, CREVASSE, HAMMER_HEAD, UP_DOWN, TOWER2, GUN_SHOT, NARROW_BRIDGE | DD, DD |
| Four extra classes | HOLEXA … HOLEXH | BONUS1, BONUS2 |

Each class plays ten holes in order (Beginner 0–9, Amateur 10–19 and so on); the names come from the offset table, so
the two-letter ones are two separate holes. Beginner holes 9 and 10 were reached in Mesen by setting the hole counter
`$9E0D` when the game looks it up (`tools/tests/tee_holes.lua`): the intro reads "Beginner :9 Par :0 MAP0A" and
"Beginner :A Par :0 MAP0B" (par 0, and hole 10 printed as the hex digit A). After the intro, hole 9 went to a black
screen that was still black 500 frames later.

![MAP0A](img/tee_map0a.png)

★ The same test with the class `$9E07` set too (`CLASS=`, written at the same moment) reaches everything else:

- **Holes 9 and 10 of every class** behave like Beginner's: the intro prints the name with par 0 (`Pro. :9 Par :0 "EE"`,
  `Master :A Par :0 "DD"`, `Extra.1 :9 Par :0 "BONUS1"`, `Extra.4 :A Par :0 "BONUS2"`), then the screen goes black. They are empty slots.
- **The four extra classes load and play.** The menu offers only the four main classes, but classes 4–7 print as
  "Extra.1" to "Extra.4", and all 32 of their holes 1–8 (HOLEXA to HOLEXH) were run:
  - **Intros:** every one shows "Par :5" and an overview of the hole. Extra.1 and Extra.2 show the same eight
    layouts with different backdrops, and Extra.1 hole 1 is the same layout as Beginner hole 1 (WELCOME). Extra.3's
    overviews come out as scrambled tiles. Extra.4 has eight other layouts.
  - **Play:** each hole goes on to the tee with a HUD naming it ("EX1.5 PAR4", "EX3.2 PAR4", "EX4.3 PAR3": the HUD's
    par is not the intro's), and a shot counts. The backdrop and palette change with the class and the hole number
    (daytime, sunset and night versions).
  - **Not their own layouts:** in play, Extra.1 hole 5, Extra.3 hole 2 and Extra.4 hole 3 all start on the same tee
    area (a mat in front of a ramp with red steps), where their overviews differ; Extra.4 hole 1 has a tee of its
    own, and Beginner hole 2 plays its own layout. (200 frames after any intro, Beginner hole 1 included, the game
    shows that same ramp, so only the later shots of those holes count here.)

★ **How a hole is chosen, from the code.** `$80FDA7` reads the class's list at `$85C793` (all eight are simply 0, 1,
2 … so the slot is class × 10 + hole) into `$9E1F`. With it, `$8288F8` and `$828803` unpack the hole's map tables
(long pointers at `$85CA73`, `$85CB63`, `$85CC53`, `$85CD43`, `$85CE33`, `$85CF23`, `$85D013`, `$85D103`, `$85D1F3`),
`$83AAD0` its object table (`$85D2E3`), and word tables at `$85DA29`–`$85DD49` give its sizes. Unpacking all 80 slots
and comparing them:
- **Every extra hole plays WELCOME.** Classes 4–7, holes 1–8, each have their own stored copy of the map data, and
  every copy is Beginner hole 1 (WELCOME) in an older state. That is the ramp seen in play. The one exception is
  Extra.4 hole 1.
- ★ **What the older WELCOME lacks:** two of its ten tables differ. In the 8 × 16 feature map (`$85CD43`, unpacked to
  `$7EE1E3`) the real hole has `$81` at row 3, column 3 and `$82` below it in rows 3 and 4 (cells 59 and 67); the copy
  has the `$81` but 0 for both `$82`s. In the big tile map (`$85D103`, to `$7F0C00`) the 50 differing bytes are the
  tiles that draw those two cells, zero in the copy. In Mesen (`tools/tests/tee_holes.lua`, `CLASS=0` and `CLASS=4`,
  hole 1) the red step strip up the ramp is three blocks long on WELCOME and one block long on the copy; the rest of
  the hole is the same. Whether the shorter strip plays differently was not tried.

![WELCOME, and the older copy every extra hole uses](img/tee_welcome_old.png)
- **Extra.4 hole 1 is the attract demo's hole.** After 600 idle frames on the title (`$81F17C`), `$84B2ED` sets class
  7, hole 0 and plays it; that is why it has a tee of its own.
- **The overviews belong to the main classes.** Each extra slot's data also stores the overview of the same hole one
  row up (class − 4), but the overview pointers (`$85D782`, 4 bytes a slot) for classes 5–7 point at the previous
  class's copies: Extra.1 and Extra.2 show Beginner's overviews, Extra.3 Amateur's, Extra.4 Pro's, and the stored copies
  of Master's overviews are never used. ★ Those copies are byte for byte the same as Master's own overviews (Master hole h's block at
  `$8DA742`, `$8F87B3`, `$8F90E0`, `$8F9AD3`, `$8FA485`, `$8FAE36`, `$8FB79E`, `$8FC051`), so nothing new is hidden in
  them. With Extra.4 hole 2's pointer set to its copy (`tools/tests/tee_holes.lua`, `CLASS=7 HOLE=2`,
  `POKE="85D89E:B3,85D89F:87,85D8A0:8F"`) the intro shows Master hole 2's picture, placed by Extra.4's own coordinates.

![Master hole 2; Extra.4 hole 2; Extra.4 hole 2 showing the stored copy](img/tee_master_copy.png)
 The marker positions (`$85D8E9`, `$85D989`) follow the stored order, so they
  sit wrong on Extra.2–4.
- **Why Extra.3's overviews are scrambled:** the overview's tile graphics are chosen by class (`$8484BD` reads
  `$8484CB`): classes 0, 1, 4, 5 get one set and 2, 3, 6, 7 the other. Extra.3 (6) shows Amateur's pictures (which
  need the first set) with the second. Run in Mesen with class 6's entry pointed at the first set
  (`tools/tests/tee_holes.lua` with `POKE="8484D7:DB"`): Extra.3 holes 2 and 5 then show clean overviews.

![Extra.3 hole 2 and hole 5 overviews, each as is and with the other tile set](img/tee_extra3_tiles.png)
- **Two par sources.** The intro's par is `$85D691` by slot (5 for every extra hole, 0 for holes 9 and 10). The HUD's is
  an 8-byte copy at `$EAAD` that `$84AECD` fills from the class list at the start of a round, so with the class forced
  after that, the HUD showed Beginner's pars (EX1.5 PAR4, EX3.2 PAR4, EX4.3 PAR3 are Beginner holes 5, 2 and 3).

![every extra class's holes 1-8: intros](img/tee_extra_intros.png)

![Pro hole 9](img/tee_pro9.png) ![Extra.1 hole 1](img/tee_extra_c4_h1.png) ![Extra.2 hole 1](img/tee_extra_c5_h1.png)
![Extra.4 hole 1](img/tee_extra_c7_h1.png) ![Extra.4 hole 1 on the tee](img/tee_extra4_play.png)

![in play: Extra.1 hole 5, Extra.4 hole 3, Extra.3 hole 2 (rows), before and after a shot](img/tee_extra_play.png)

## ★ Code that never runs

`tools/orphans.py` over three coverage runs (`tools/emu/cov.lua` with `MODE="tee"` twice from SELECT CLASS and once
from the title, 60,000 frames each) leaves 63 pieces, mostly data the tracer read as code. Two are real, from the code:

- `$809B28` rotates the point `$9F39`/`$9F3B` by an angle (sine and cosine from `$859DC9`). Nothing calls it.
- `$83A044` checks whether an object (`$C7D3`/`$C7D7`) is on screen, 32 pixels in from each edge, and jumps on if so.
  The code just before it ends with `BNE $83A077` / `BRA $83A077`, which always skips it: a check that was switched
  off.

## Playing it in Mesen

`tools/emu/run.sh script.lua tee`. `to_tee_member()` in `tools/emu/lib.lua` gets from power-on to SELECT CLASS: the
name entry needs a mark in the box and then A on OK, and the pencil is steered by its position (`$FB94`, `$FB96`;
OK is X `$D0`–`$DF`, Y `$7C`–`$8B`, the drawing area X `$A0`–`$DF`, Y `$50`–`$6F`).
