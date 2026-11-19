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
    shows that same ramp, so only the later shots of those holes count here.) The extra holes look like slots wired
    to a stand-in, but only those few were played.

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
