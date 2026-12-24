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
| Whenever `$0000` is not 0 (title, sign-in, in a game) | Hold L + R + Select + Start on controller 1 | ★ A second check that jumps to `$808004`, a full restart to the Nintendo logo. Run on the title and during sign-in; it does nothing on SELECT CLASS, where `$0000` is 0. In a one-player game the first check wins; on player 2's turn of a two-player game it should be this one (from the code) | new, verified |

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
★ **It works.** Pointed at free RAM (`$7F:F000`, through the operands at `$808169`/`$80816C` and the playback copies at
`$808175`/`$808178`), a run from power-on recorded 184 bytes: pairs of (frames since the last change, new buttons).
Reset with ROM byte `$808000` set to 1 and no input at all, the game signed in, picked the class and played the shot
by itself, every ball position the same frame for frame (`tools/tests/tee_recorder.lua`).

![recorded (top) and replayed with no input (bottom)](img/tee_recorder.png)

★ **The attract demo is such a recording.** `$84B2ED` starts the same playback (`$808351`) on 254 bytes at `$84B39E` in
the recorder's format: 357 idle frames, about 25 taps of Right that turn the aim to DIR 91°, Y held for about 260
frames with a few taps, then three presses of A (`tools/tests/tee_demo.lua`). The other bytes at the start of the ROM
(`$808002`, `$808003`, read by `$83A9BD`) look like more build settings.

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
screen that was still black 500 frames later (★ why, below).

![MAP0A](img/tee_map0a.png)

★ The same test with the class `$9E07` set too (`CLASS=`, written at the same moment) reaches everything else:

- **Holes 9 and 10 of every class** behave like Beginner's: the intro prints the name with par 0 (`Pro. :9 Par :0 "EE"`,
  `Master :A Par :0 "DD"`, `Extra.1 :9 Par :0 "BONUS1"`, `Extra.4 :A Par :0 "BONUS2"`), then the screen goes black. ★ They are not empty: every one unpacks to a small layout of its own (feature maps of
  72 bytes, 17 × 17, 32 × 32, 9 × 9), but none has a tee (code `$4C`/`$CC`). With no tee the pick at `$82B924` reads 0,
  `$82B945` makes an index of `$FF68` from it, and `$848540` hands `$8182F3` a pointer into nowhere; that walks
  "DMA lists" out of ROM until the last one copies 64 KB over low RAM. The palette upload in the frame interrupt then
  runs with a garbage index (`$BE`) and the interrupts nest forever: a black screen. With the tee code forced to `$4C`
  at `$82B93E`, Beginner holes 9 and 10 load a tee and a HUD ("BEG.9 PAR0"), then fall apart into garbage tiles. Only
  Beginner 9 and 10 were run.

![Beginner hole 9 (top) and 10 with a tee forced: tee, the overview arrows, then garbage](img/tee_hole9_10.png)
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
  the hole is the same. ★ **It plays differently.** The same shot aimed up the steps (`tools/tests/tee_shot.lua`,
  `AIM=8`) runs the same on both until the ball reaches them; on WELCOME it stalls on the red steps and stops at their
  top, on the copy it rolls about two squares further, to the potted plants. Aimed beside the steps (`AIM=0`) the two
  runs match frame for frame.

![the same shot on WELCOME (top) and the older copy (bottom)](img/tee_welcome_play.png)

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
  off. ★ It is a dead zone for the camera following the rolling ball (`$83A02C`, from the ball handler): once the ball
  slows (`$80F4E0` stores its position slot in `$C7F1`), the camera would stop moving while that point is 32 pixels or
  more inside the screen. With the `BRA` removed (`POKE="83A042:EA,83A043:EA"`, `tools/tests/tee_shot.lua`) the camera
  stopped dead once the ball slowed, where the game as shipped keeps panning after it.

![the camera as shipped (top) and with the check on (bottom)](img/tee_camera_check.png)

## ★ What reached Dream Course

**No hole.** All 80 slots were unpacked and compared with every US and Japanese hole (shape and height maps, every
rotation, flip and offset): none is the same or close; the best scores sit among those of unrelated retail holes. The
three nearest pairs, looked at in Mesen, are plainly different holes. ★ Parts of holes were compared too, every patch of 4 × 4 to 6 × 6
squares in all eight turns and flips: all that matches is plain straight slopes down to a flat floor (Amateur hole 9 with 2P 4-7,
DOWN_HILL with 6-6), which any two holes can share.

![nearest pairs: prototype overview, prototype tee, retail hole (RIB / US 5-1, DOWN_HILL / US 3-7, TWIN_PARK / US 4-5)](img/tee_vs_retail.png)

**Shared bytes:** the course-block and slope tables (`$858CE8` = US `$88938F`, 4321 bytes; `$85B259` = `$888990`), a
sine table (`$83BAF9` = `$888000`), about 770 bytes of course-edge tiles (`$9584EA` = `$91EE13`), part of the sound
driver, and code such as the decompressor. No music is shared.

**★ The prototype's screen drawer is still in Kirby Bowl,** at `$88A1C6`–`$88A6F3` (1.3 KB). It is the prototype's `$828004`–`$828531`,
the routine that draws its text and menus from little scripts and that 91 calls there use (`$828000`, `$82804E`). Of its first 620
instructions 619 are the same; the other is a return changed from near to far. Only the addresses of its variables differ: `$0956`–`$0980` became
`$16ED`–`$1717`. So it was carried over and fitted to the new game's memory, then dropped: nothing in Kirby Bowl calls either entry
or uses those variables, and the US and European carts do not have it.

**★ Nothing in the empty space.** (Corrected: these notes used to say that Kirby Bowl's bank ends hold scraps of prototype data.) The bank ends of
both carts, 128 KB of Kirby Bowl's among them, are filled with rows of 32 `$00` and 32 `$FF` with a few stray bits, and it is those
stripes that match. Everything longer that is not part of the stripes was looked at: known tables and copies, no scrap of another version.

**Nothing else hidden.** The demo at `$84B39E` is the only recording in the ROM. Every pad read on every screen (title,
menus, sign-in, SELECT CLASS, play, pause) was logged in Mesen with buttons pressed (`tools/tests/pr_tee_padreads.lua`):
all are single buttons or "any of" tests besides the two soft resets. There is no sound test or option screen, and
all 14 song blocks (`$8480B4`, table `$8480C9`) are requested by some screen (blocks 8 and 11, and 9 and 13, are the
same bytes). The sound driver's own block holds more, below.

**★ The top of an older menu.** A packed block at `$9299C0`, right after the title's tilemap, is 234 tiles of joined-up lettering:
Game Select, Stroke, Exercise, Match, World, Floor, 1 2 3 4 Player, Class, Play, Ama, S.Pro. Nothing found in the ROM points at it and
no run unpacked it.

![the older menu's lettering, in its own greys](img/tee_old_menu.png)

**Art and sounds that survived.** Hardly any: of the prototype's 6,353 different packed tiles 165 are in Dream Course too,
nearly all flat fill, and one of its 29 sound samples (`$E0D3` in APU RAM, Dream Course's `$B8F3`).

**★ Who asks for each song block.** A request uploads the block; the screen then starts it with `$10` on APU port 0.
Logged in Mesen (`tools/tests/pr_tee_music.lua`) for the title, the attract demo, sign-in and a Beginner hole, the
rest read from the code. Block 0 uploads the sound driver (`$9A8000`) and falls into block 1. Clips of the 12
distinct songs are in `docs/audio/tee/song_NN.mp3`, recorded in BizHawk (`tools/emu/record_audio.py`: each boots with
block N in place of block 1 and the title's demo countdown and effects NOPed).

| Block | Requested by |
|---|---|
| 0 | Boot (`$8089CE`): driver, then block 1 |
| 1 | The title (loaded at boot), and again when the attract demo hands back to it (`$84B392`) |
| 2 | Seen on the way from the title into sign-in and SELECT CLASS; from the code `$84BD8F` (called at `$80DBD3`) and `$83F37E` |
| 3 | `$84C8D0`, called at `$80DDA6` once a hole is over: the hole-end path (`$80DD61`) writes the score and sets `$FC98` (not run) |
| 4 | `$83D6F0`, inside the routine that shows how a hole went (`$83D670`): on the eighth hole (`$9E0D` = 7) it replaces the usual sound (from the code) |
| 5 | `$83B25B`, after a wait on `$EA75` (screen not identified) |
| 6–13 | The hole intro (`$8286EE`, table `$828716`) by class: Beginner and Extra.1 6 / 7, Amateur and Extra.2 8 / 9, Pro and Extra.3 10 / 11, Master and Extra.4 12 / 13; the first on holes 1, 3, 5, 7, the second on 2, 4, 6. Seen: Beginner hole 1 asks for 6, the attract demo (Extra.4 hole 1) for 12 |
| 14 | The same request on the eighth hole of any class (`$9E11`, set when `$9E0D` = 7) |

**★ One song nothing asks for.** The sound driver's own block holds a 16-entry song table (`$0440` in APU RAM, `$9AA5EA` in the ROM).
Entry 16 is where each song block above goes, 9 is the logo's jingle, and 1, 2, 3 and 7 are short openings that all run into the same
loop, which is entry 4. Three of them are the tunes for how a hole went (`$83D670`, from the code): 3 (`$E8D1`) for a hole in one or three
or more under par, 2 (`$EB5A`) for par to two under, 1 (`$EA54`) for over par. No request in the code asks for 7 (`$EC32`; 8 is the same).
Clips: `unheard_song`, `over_par`, `par_or_better` and `hole_in_one` in `docs/audio/tee/`, recorded in BizHawk with the song's pointer put in entry 16 for the title to start
(`tools/emu/record_audio.py`).

**★ Eight sound effects nothing asks for.** The driver has 92 effects (`$1519` in APU RAM), started by `$8085E5` or `$8085B1` with `$03nn`.
The code asks for all but `$29`, `$2A`, `$2B`, `$36`, `$47`, `$49`, `$4A` and `$57` (`tools/tee_effects.py`; from the code). Clips:
`effect_29` … `effect_57` in `docs/audio/tee/`, recorded in BizHawk with the number put in the title's last effect request and its song empty.
Effects depend on the ground: six kinds of ground have four each, one for a soft landing, three for harder ones or a shot's strength.

## ★ Ball physics against Dream Course

**The same physics, a few numbers changed.** Both games keep the ball as 16-bit positions with a fraction, add the
velocity each update and use the same fixed-point multiply. The prototype's ball is at `$9F2D`–`$9FC5` (update
`$80DF07`, constants `$828608`–`$8286DB`); the US cart's in `$D9xx`/`$DAxx` (constants `$80DB6D`–`$80DD4D`, copied to RAM
by `$80C688`). The prototype's bounce and wall factors come from one of three 5-word sets (`$808E4D`, by `$C855`); in
play the middle one, `$82864E`, is used: the NORMAL ball of a hidden menu row (below).

| | Prototype | Dream Course (US) | |
|---|---|---|---|
| Gravity per update | `$828608` −64 | `$80DB6D` −64 | same |
| Rolling friction, flat / slope | `0C00` / `$82860C` `07B0` | `$80DC49` `0C00` / `07B0` | same; the US adds a row per ability |
| Slope pull | `$82860A` `FF7A`, 5 slope shapes | `FF7A`, 9 slope shapes | same value; the US varies it per ability |
| Ground bounce, along / up | 0.98 / 0.65 | 0.98 / 0.65 (`$80DD0F`) | same |
| Wall bounce | 0.5 (`3FFF`) | 0.65 (`$80DD13`) | changed (US value from the code; not seen in a run) |
| Bouncing ends when a hop is shorter than | 5 updates (`$828632`) | 16 (`$80DCFD`) | changed: US bounces die sooner |
| Shot power | gauge table `$83D1A6` × `1300` | `$88A670` × `1300`, plus a fly-shot table `$88A6F0` | same curve but its first entry; the fly table is new |
| Spin | a sideways push added each update and run down by 1 per update (`$80E814`, `$80E834`) | the velocity turned each frame (`$818D17`), its decay switched off | changed |

★ **Traced in Mesen** (`tools/tests/ph_trace.lua`, `us` and `tee`): a ground roll on flat ground started at the same
speed (3337) loses 12 per update and moves the same distance, down to the fraction, for all 50 updates compared. One
difference in timing: early in a shot the prototype runs 4 to 15 physics updates in one video frame, then one per
frame, while the US cart always runs one, so the same roll takes 4 frames in the prototype and 50 in the US cart: the
prototype's look-ahead (below).

★ **The older WELCOME is the layout, not the physics:** both holes run on the same ROM with the same constants, and the
two traces (`AIM=8`) match until update 66, where the ball comes over cell code `$82` on WELCOME and plain ground (0)
on the copy. The step-strip cells (`$80`–`$82`, handlers `$80A1F9` landing and `$80A266` rolling) roughly halve the
speed at each landing (2320 → 1221, then 1160 → 534), while plain ground keeps most of it (2346 → 2289). WELCOME stops
after 270 updates; the copy rolls on for 373, about two squares further.

Not checked: the speed caps (`$82869E`–`$8286B0`) and special-terrain words against the US cart, and the power gauge's
range and speed in the US cart.

### ★ A hidden SUPER ball

The menu that opens before a shot while you hold a SPECIAL (`$83E93D`, entered when `$EA5F` is not 0; Start while aiming
reopens it) has two rows. SELECT SHOT (NORMAL / SPECIAL) is the one seen. Above it is **SELECT BALL, NORMAL / SUPER**,
which stores `$C855` (NORMAL 1, SUPER 0, `$83EA00`). The cursor starts on row `$EAFC` xor 1 and can only go back to the
ball row when `$EAFC` is set, but `$83E948` clears `$EAFC` first, so the row never shows. (`$84CA83` sets it on the
hole-end screen when `$EAB6` is −11 or less; what `$EAB6` is was not found.) With `83E94F:00` (`DD30-17A3`) the
menu opens on SELECT BALL; in Mesen one press of Down chose SUPER and the SUPER set was loaded
(`tools/tests/ph_c855.lua`). A third set, 2, is chosen by nothing.

| | SUPER (0) | NORMAL (1) | unused (2) |
|---|---|---|---|
| Flat friction | `1400` | `0C00` | `1400` |
| Ground bounce, along | 0.30 | 0.98 | 0.995 |
| Ground bounce, up | 0.65 | 0.65 | 0.40 |
| Slowed by 1/256 each update in the air (`$80E5AA`) | no | yes | no |
| Speed caps `$8286AA` / `$8286B0` | `1800` / `2800` | `1500` / `2000` | `1800` / `2800` |

Traced in Mesen (`tools/tests/ph_trace.lua`, `SET=0..2`, the default shot): NORMAL lands with a hop and stops after
268 updates; SUPER loses nearly all its speed on landing (1780 → about 45) and stops after 153, a square and a half
short: a ball that stops where it lands. Set 2 lands flat with no hop, keeps its speed (1757) and stops after 192.

![the shot menu: as is (none while aiming), with 83E94F:00 (SELECT BALL), then SELECT SHOT](img/tee_select_ball.png)

### ★ The look-ahead: why the prototype runs many updates in one frame

Before the ball is shown, the shot is played ahead with no frame wait (`$80F7B8`–`$80F7C9`) into a 256-slot ring
(`$9FC7`) until 120 updates are stored or the ball has rested for 30 updates (`$80F488` sets `$C7F3`, and `$C7F1`, where
the ball began to slow, which the camera reads at `$83A16F`). The ball on screen then plays back one update a frame,
120 behind (`$80F810`, shown slot `$9FC9`). So the camera can know where the ball ends up. In Mesen 122 updates ran in
frames 2787–2806 while the shown ball stayed put. With `80F7C7:01` (`DFEA-3FAF`) the look-ahead is one update: one update
a frame, every position the same as before, 300 updates in 300 frames instead of 198. What the camera does with it off
was not checked.

### ★ Spin

After the power gauge a meter swings through 0, 1, 2, 3, 4, 3, 2, 1 (`$C919`, table `$83D043`, one step every `$C915`
frames) and A stops it; a SPECIAL shot forces 2, no spin. `$80F594` turns it into a push sideways to the aim, (power ×
3/4 + `04AD`) × 2 times +20, +10, 0, −10 or −20 (`$82861C`), run down by 1 each update (`$80E834`). Fly shots use
`$828621` and Left/Right held at the stop (`$82862B`; not run). The default shot traced above stops the meter on 1; with
`SPIN=0` (twice the push) it curved more and stopped after 285 updates instead of 268.

## ★ Game Genie codes

★ New: `DD30-17A3` (`83E94F:00`) opens the shot menu on the hidden SELECT BALL row (needs a SPECIAL in hand); Down picks
SUPER, a ball that stops where it lands. `DFEA-3FAF` (`80F7C7:01`) turns the look-ahead off, so the ball moves from the
first frame. Both run in Mesen as ROM pokes.

Run in Mesen (`tools/tests/gg_tee.lua`).

| Effect | Codes |
|---|---|
| The power gauge fills at once and stays full (max power) | `0DAA-3FDE` + `7E26-47DA` (`83CFC4:40`, `83D08C:3F`) |
| Play any class, the four extra ones included: the class cursor starts there and a new member can't move it | `CB88-1D27` + `DD88-1F97` + one of `DD88-1FF7` (Beginner), `DF88-1FF7` (Amateur), `D488-1FF7` (Pro), `D788-1FF7` (Master), `D088-1FF7` / `D988-1FF7` / `D188-1FF7` / `D588-1FF7` (Extra.1–4) (`84BDB3:A9 00 0X`) |

Only Extra.2 was played with the class codes: SELECT CLASS showed the extra page with EXTRA 2 lit, and the hole read
"EX2.1 PAR5".

![the gauge after the same 20 frames, as is and with the codes](img/gg_tee_power.png) ![Extra.2 picked with the class codes](img/gg_tee_class.png)

## Playing it in Mesen

`tools/emu/run.sh script.lua tee`. `to_tee_member()` in `tools/emu/lib.lua` gets from power-on to SELECT CLASS: the
name entry needs a mark in the box and then A on OK, and the pencil is steered by its position (`$FB94`, `$FB96`;
OK is X `$D0`–`$DF`, Y `$7C`–`$8B`, the drawing area X `$A0`–`$DF`, Y `$50`–`$6F`).
