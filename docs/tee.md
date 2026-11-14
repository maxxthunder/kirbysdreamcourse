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
screen that was still black 500 frames later. The menu shows only the four main classes; the extra classes were not
reached.

![MAP0A](img/tee_map0a.png)

## Playing it in Mesen

`tools/emu/run.sh script.lua tee`. `to_tee_member()` in `tools/emu/lib.lua` gets from power-on to SELECT CLASS: the
name entry needs a mark in the box and then A on OK, and the pencil is steered by its position (`$FB94`, `$FB96`;
OK is X `$D0`–`$DF`, Y `$7C`–`$8B`, the drawing area X `$A0`–`$DF`, Y `$50`–`$6F`).
