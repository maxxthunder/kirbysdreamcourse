# Kirby's Dream Course / Kirby Bowl: The program, cart against cart

Part of the notes; see [kdc.md](kdc.md) for the codes, the other parts and the conventions (addresses are
`us/eu` then `jp`; ★ marks what was not in the saved prior art).

## ★ Kirby Bowl's program against the US cart's

[Region differences](kdc_regions.md) says what differs on the screen; this page is about the code, routine by routine.
`python tools/versions.py jp us -v` pairs the routines by their names in `disasm/` and leaves out what only moved.
**Everything here was read from the two programs; only Kirby Bowl's title was also run in Mesen.** A "?" marks a guess about what it looks like.
Known before, and only given their place in the code here: the story missing from the US attract mode and its dead switch, the prototype's
screen drawer, most of the shift in the save layout.

| Routines, unnamed pieces included | |
|---|---|
| In Kirby Bowl / in the US cart | 2,668 / 2,505 |
| The same | 2,408 |
| Same instructions, another number or address | 61: ten or so real (below), the rest pointers, banks and object numbers that moved |
| Other instructions | 20 (five only by a moved bank or a name missing in one listing) |
| Only in Kirby Bowl | 179 |
| Only in the US cart | 16, of which only 5 are new code |

The other 11 US ones are in Kirby Bowl too and are only not named in its listing (`$809B18` is `$809B1A`, `$83AEC2` is `$83AD42`).
Of the 137 tables named in both, 19 hold other bytes; those are pointers, banks and object numbers that moved too. What a pointer leads to
was mostly compared for 16 bytes only, so a difference deep inside a long script could have been missed.

### Rules and physics

No difference found: every named or traced routine that moves the ball, reads the ground, counts shots or tomatoes, or hands out medals is the
same code with the same numbers. The bug fixes below change what is drawn and when a save is checked, not where the ball goes.

### Bug fixes in the US cart

- **Player 2 out of a warp hole** (`$82AB89`, the same address in Japan). After a warp the ball's sprite frame is put back.
  Kirby Bowl reads player 1's word whoever is playing (`LDA $D960`); the US reads the player's own (`LDA $D95E,X`).
  In a two-player game Japan's player 2 can come out with player 1's frame until the next one is set (?).
- **Fireball's flame in a warp hole.** A word per player (`$6A3E,X`) says the ball is inside a warp. The Parasol, Tornado, Freeze and
  Spark pictures look at it on both carts; Japan's flame does not. The US gives the flame its own drawing routine that does
  (`$8583E3`, set at `$858327`; Japan `$858DE0`), so the flame no longer shows where the ball is not (?).
- **Burning Kirby's direction** (`$82CFC1` in `$82CF99`; Japan `$82CD52` lacks it). While Fireball's timer runs, the US
  copies the ball's direction to the word that picks Kirby's picture (`$D75E,X`) on every frame. Japan sets it once at
  the start, so after a bounce Kirby would still face the old way (?).
- **Spark's bolts in a course intro** (`$85883F`; Japan `$8592DF`). The US looks at the "this is an intro" flag (`$ECE9`)
  and draws them fixed to the screen there (?); Japan always scrolls them with the map.
- **What is in front in an intro** (`$86B520`, both). Where an object carries the ball, the US also sets the ball's drawing layer to one
  less than the object's (`$86B531`), which should put it on the other side of that object (?). These seven bytes are why the intros after it sit seven bytes later in the US cart.
- **The save is checked more often.** Kirby Bowl checks it only on the way to the title (`$88A6F4`). The US has one more routine (`$81C494`) that sums all
  five files and wipes any that do not add up. It runs at a new game (`$80F1DF`), on the way to the course choice (`$80F1F8`), at the start
  of a one-player course (`$80F24C`) and after a cleared hole (`$80F4D0`). So on the US cart a file changed by a code
  in the middle of a game should go at the next hole, not at the next title screen (?).
- **The file's sum takes in its progress word** (`$81C4B7`; Japan `$88A878` leaves it out). What that does to the
  Up/Down keys of the medal editor is in [the save file](kdc_play.md).

### Screens and text

- **Title** (`$83B557`; Japan `$83B3DE`). The US starts the music (`$82`) before the fade-in and sets off three bouncing
  balls (`$84FA1D`). They turn round at x 4 and 252 and y 4 and 136 (`$84FAE4`), and their speeds come from one of four sets
  (`$84FAB4`), picked by the number of the next demo. Kirby Bowl fades in on the logo and the cup, then plays the BYOON jingle (`$81`, `$889D18`)
  while the logo shakes. Kirby leaps out of the cup by himself (`$889C38`), and as he lands, about two seconds later, the title music (`$82`) starts.
  A or Start during the leap skips it (`$83B4D3`): Kirby is in place at once, with the music, and the menu opens. Both give up and go to the demos after 1,200 frames.
- **The title's shine** (`$848BF4`, both). The US waits 119 frames, then runs four steps of 5 colours three times. All the while it swaps two
  sets of colours every 2 frames (`$848C87`, US only). Japan has eight steps of 14 colours (`$988E3E`): the first two, the next three
  three times over, then the last three. Both rest 299 frames.
- **Attract mode.** Japan takes turns between the story (`$89D156`) and a demo. The US still flips the same switch (`$6A66`), but its branch
  goes to the very next instruction (`$80F166`): the story was cut out and the test for it left behind.
- **The small logo.** The course intros' sprites (`$91C57D`; Japan `$94A704`) and the game over screen (`$8BBEAB`; Japan
  `$8DC339`, 30 tiles) carry the game's logo, so both were redrawn: KIRBY'S DREAM COURSE in red and orange for Japan's
  yellow kana and the cup. 13 sprite colours (`$98C184`; Japan `$988184`) changed too, for the logo it seems (?).
- **Fight won** (`$87F020`; Japan `$89D041`) unpacks four blocks in the US and six in Japan, for the same picture but for three tiles. Two of Japan's six are
  its title screen's (`$8EE478`, `$9490EB`). The US title was redrawn, so the US cart has copies of the tiles the picture needs from them,
  packed into its own blocks (`$91F829`, `$908A80`).
- **Fonts.** The main font (`$90FBBC`; Japan `$93A7BC`) has small letters where Japan has katakana, and empty boxes for most of
  the rest. The second one (`$92C1F2`; Japan `$93886C`: title, map select, medal messages, ending) differs as well.
- **The controller pictures.** The coloured buttons did not start in Europe: Kirby Bowl has them, and the US cart is the one that was changed.
  - NAME ENTRY: the eight button colours (`$98F1E8`; Japan `$98B5FC`) are lavender and purple in the US, and in Europe exactly Japan's.
    The tiles with the small "Nintendo" and the captions are Japan's in the US cart; Europe's are new.
  - DEMO PLAY: the sprites (`$94CFA1`, Europe `$94BD57`, Japan `$96DDEB`) are byte for byte the same in Europe and Japan, as are the button colours in
    the sprite lists (`$899247`; Japan `$8B9883`).
- Pause menu, medal messages and DEMO PLAY captions: the same code with other text; see
  [Kirby Bowl's text in English](kdc_text.md).

### Debug and leftovers

Of Japan's 179 routines, most belong to things the US cart does not have:
- the story, 18 kinds of object and its player (`$898000`–`$899A2E`, `$89D156`–`$89D543`);
- the title's own objects (`$889C38`–`$88A02C`);
- the debug menu and the map select with its sound test (`$88F218`–`$88FD1C`, `$88E141`–`$88E7CD`), see
  [Debug features](kdc_hidden.md);
- the prototype's screen drawer (`$88A1C6`–`$88A6B6`), which works through a list of text and tiles. Nothing calls it, and it matches
  the one at `$828004` in Special Tee Shot;
- an older lookup of hiding places in a course (`$82EE3C`), also uncalled.

**Repeated ends.** Behind the last routine or data of at least nine banks its last bytes stand once more, some with an address moved by exactly the length of the
repeat. So they look like what stuck out when a build got shorter (?). Nothing found points to them. The rows with a ★ are new:

| Kirby Bowl | Bytes | |
|---|---|---|
| ★ `$80F418` | 10 | the 10 bytes before it |
| ★ `$81D836` | 13 | the 13 before it; the jump at the end goes 13 bytes further than the live one |
| `$82EE3C` | 73 | the hiding-place lookup above, reading its list 2 bytes lower in RAM; possibly such an end too (?) |
| ★ `$82EE85` | 280 | the 8 bytes before it, then the code of `$82ED2C`–`$82EE3B` as it stood `$161` bytes further on, with the ball's variables `$A` lower |
| `$84F4DE` | 8 | the last of the shorter and shorter copies behind the [draft medal messages](kdc_text.md) |
| ★ `$85F235` | 12 | the 12 before it, with an address 12 bytes further on |
| ★ `$86FC8E` | 16 | the 16 before it |
| ★ `$88FD1D` | 12 | the end of the debug menu's TM SELECT |
| `$89D7D1` | 80 | the end of the [story's text](kdc_text.md) |
| ★ `$9CD796` | 45 | the end of the EPILOGUE music |

### Sound

The same driver calls. Track `$83` is the story's, so every later number is one lower outside Japan; each `play_music` call was
compared with that in mind, and all ask for the same tune.

### Region work

- **Boot.** The switch to the processor's full mode moved from the reset routine (`$808000` in Japan) to the start vector
  (`$80FF00` in the US).
- **Saves do not fit each other.** Nearly everything sits 16 bytes later in the US cart's battery RAM; the DEMO PLAY bytes are the exception, 12 bytes
  earlier (`$701B3E`; Japan `$701B4A`). These moves are all that differs in the ranking, the drawn names and the medal list.
- **Object numbers.** Types from `$09` on are 3 higher in Japan, because its title has more objects, and the story's 18 come near the end of the list.
- **RAM** is mostly 2 bytes higher in Japan, `$2C` higher around `$17FB`, and more towards the top of the bank, so a RAM code
  for one cart needs its address looked up for the other (`tools/port.py`).

## The European cart against the US one

Every change of code is already in [Region differences](kdc_regions.md): the PAL test, the camera's limit, and waits and
speeds for 50 Hz (`tools/codediff.py`, then paired by the US names: of about 2,500 routines 62 differ, and none does anything new). ★ To add
to its list of re-timed places:
- the ending's sky scrolls 1.8 pixels a frame for 1.5 (`$85F5AA`; Europe `$85F5A3`), and its letters wait 5 and 24 frames for 7 and 29;
- the flash after the last fight (`$85F239`) goes from 59 to 49 frames, and the wait on its screen (`$87F0CE`) from 60 to 50;
- the conveyor's sound repeats after 28 frames for 34 (`$848803`).

## ★ From Special Tee Shot to Kirby Bowl

What became of the prototype's program, routine by routine. Everything here is read from the code of the three carts unless
a line says otherwise; nothing new was run. Addresses are given as prototype → Kirby Bowl / Dream Course; one address after the arrow
means the two final carts agree (most of the ball's code in bank `$82` does). What survived of the holes, art, sounds and constants is in
[tee.md](tee.md).

**In short:** Kirby Bowl was not written from nothing, and it was not the prototype with new pictures either. The bottom layer (multiply and
divide, unpacking, the DMA lists, map drawing, the script engine for sprites) and the sums that move the ball were kept. The
handlers for each kind of ground and nearly everything that makes up a game (shots, menus, scoring, saves) were written again.

### ★ The count

1,517 routines of the prototype (everything that is called, jumped to through a table, or a vector) were compared with both final carts, with
addresses left out of the comparison and constants left in.

| | Routines | Instructions | Meaning |
|---|---|---|---|
| Word for word | 74 | 1,173 | only addresses and near or far calls differ |
| Nearly so | 52 | 1,418 | also the way local variables are made, a constant, or one or two instructions |
| Changed | 73 | 2,479 | at least half of the instructions are still there in the same order |
| Written again | 96 | 4,100 | same job, less than half the same |
| Doors | 131 | 262 | two instructions: a far entry to a near routine |
| No counterpart found | 1,091 | 28,408 | dropped, or replaced by something that shares neither code nor name |

- 126 routines were kept, 199 with the changed ones. 25 of the 74 are under eight instructions long, too short to prove much alone, though most
  sit next to longer ones that match.
- "No counterpart" is not the same as dropped. At least 304 of those routines (9,500 instructions) belong to things the final game does not have
  (below), counted by name; the rest are mostly the prototype's own menus, score cards, panels, effects and loaders.
- Kirby Bowl and Dream Course are equally close to the prototype. The one piece only Kirby Bowl has is the drawer nobody calls (tee.md).

### ★ How the code style changed

**Local variables.** 302 of the prototype's routines open by moving the direct page down onto the stack to get a few private
words (`PHD`, `TDC`, `SBC #n`, `TCD`). In the final carts this is all but gone: the lines are the same, the words are fixed places. Two
survive in Kirby Bowl: the DMA list sender (`$8182F3` → `$808698` / `$808696`) and one in the unused drawer (`$88A215`). Dream Course has only the first.
So whoever carried a routine over rewrote its opening by hand, or the tool that made those openings was given up.

**Doors.** The prototype has 131 pairs of a near routine and a far entry that only calls it. Each final cart has 25, and calls far
directly instead: about two calls in three, against one in two.

### ★ Kept

| What | Special Tee Shot | Kirby Bowl / Dream Course |
|---|---|---|
| Signed multiply, 16 × 16 | `$8086C4` | `$80A37A` / `$80A378` |
| Multiply 16 × 16 and 16 × 8 | `$808749`, `$8087A3` | `$80A3F7`, `$80A455` / `$80A3F5`, `$80A453` |
| Divide | `$8087D5` | `$80A487` / `$80A485` |
| Random numbers | `$81884B` | `$8087DF` / `$8087DD` |
| Unpacker, 159 instructions | `$838E13` | `$809F1A` / `$809F18` |
| Return point, for jumping out of a game | `$8084CA` | `$80841C` / `$80841A` |
| Colours and HDMA in the frame interrupt | `$8081EC`, `$808474` | `$808252`, `$8083D4` / `$808250`, `$8083D2` |
| Drawing the hole's picture: a row, what was uncovered | `$83A1C2`, `$83A4F7` | `$8182B1`, `$8185CB` / `$80BBD8`, `$80BEF2` |
| Height of the step to the next cell | `$80EC0E` | `$819B1C` / `$81925E` |
| Which wall is there | `$80EC5A` | `$819B6A` / `$8192AC` |
| Launch speed from power and angle | `$80F513` | `$81C2CC` / `$81BA0E` |
| Keeping and returning the ball while the guide runs | `$80F854`, `$80F87D` | `$81C3B1`, `$81C3D6` / `$81BAF3`, `$81BB18` |
| Guard rails: hit, no hit, the three bounces | `$80C306`, `$80C385`, `$80C451` | `$829019`, `$82908A`, `$82914A` |
| Cup: rattle on the rim, pull | `$80FD18`, `$80FD6C` | `$82AF09`, `$82AF51` |
| Cup: its floor, 27 of 39 instructions. The prototype's serves the bonus game's bowl too, with a second table | `$80C118` | `$82AFE9` |
| Turning tiles: the push round the middle of the tile, all 42 instructions; off and on the speed | `$809EA3`, `$809F0D`, `$809F2C` | `$82A111`, `$82A0D9`, `$82A0F9` |
| Drag under water | `$80E5EA` | `$82836E` |
| Camera glide | `$82B7A9` | `$81C348` / `$81BA8A` (vertical limit 10 dots a frame, now 5) |
| Script engine: free a slot, take a thread | `$838C53`, `$838CB5` | `$809CB3`, `$809D0B` / `$809CB1`, `$809D09` |

**★ An old part in a new use.**
- The bounce off a round bumper (`$80AD7D`) became the bounce off a **Gordo** (`$82E464` / `$82E6B4`), 30 of 31 instructions. The round bumper itself
  has no cell code any more.

**★ Kept and never used.** The routine that picks the screen mode (`$8180A2` → `$8084F1` / `$8084EF`) is called from five places in the prototype and from
nowhere in the final carts. The same goes for the slope friction (`$80EF9D` → `$81949F` / `$818BE1`), the screen's sprite setup
(`$8180BB` → `$80850A` / `$808508`), emptying the draw lists (`$818553` → `$808AE3` / `$808AE1`) and thread counting (`$838D15` → `$809D5C` / `$809D5A`).

### ★ The ball

The skeleton is the prototype's: step, find the cell, look up its code in one of two tables of 256 handlers (landing, rolling), test walls. Each
table names plain ground for the codes nobody uses, in all carts.

| | Special Tee Shot | Kirby Bowl / Dream Course | |
|---|---|---|---|
| One pass | `$80DF07` | `$8188DA` / `$81801C` | written again |
| Walls and edges | `$80EA0A` | `$8198BF` / `$819001` | 209 of 217 the same; it now also notes which side was crossed |
| Move through the air | `$80E52F` | `$8190C3` / `$818805` | the drag is one routine; the prototype picked one of several by kind of ball |
| Bounce on plain ground | `$80E62A` | `$8191C3` / `$818905` | written again |
| Roll on plain ground | `$80EDC0` | `$819314` / `$818A56` | written again |
| Side spin | `$80E814` | `$8195DF` / `$818D21` | the prototype adds a sixteenth of a fixed push each pass; now the direction is turned |
| Spin at landing | `$80E7EF` | `$8195A0` / `$818CE2` | same sum; afterwards the spin is cleared, where the prototype marks it as spent |
| Spin at launch | `$80F594` | `$81CBBD` / `$81C1D5` | changed: a ground shot now keeps side and top spin as they are |
| End of the shot | `$80F488` | `$81AE8B` / `$81A5CD` | the look-ahead's part cut out |
| Cup | `$80FBA7`, `$80FAC6` | `$82AD8E`, `$82AD36` | written again round the kept parts |

**★ The list of constants came along too.** From the shortest hop on, both games have nearly the same run of words in the same order (`$828632` →
`$80D8B9` / `$80DCFD`): shortest hop 5, now 16; then `00A0`, `0001`, the power factor `1300`, the spin's `04AD`, the step of the camera when looking
around `0006`, and `1C00`. Three things differ. The prototype holds `1300` three times, one for each kind of ball; in the final game one is left. The
final game has a `0003` after the `0006`: looking up and down got a slower step of its own. And in the prototype the five words of the SUPER ball (`1400 2666 5332
3FFF 6665`) stand before those of the NORMAL ball; they are gone. The NORMAL ball's `0C00 7D6F 5332` follow in both, with the wall bounce after them changed
from `3FFF` to `5332`.

**★ A trace of the wind.** In the prototype that `1C00` (`$828642`) is the factor of the wind (`$80E7B2`). The final carts have no wind, but the word is
still in the list (`$80D8C7` / `$80DD0B`), and no instruction names its address.

**★ The cell codes were dealt out again.** (Tables `$80DFEE` and `$80E1FA` → `$8189F4` and `$818D0F` / `$818136` and `$818451`.) Kirby Bowl's tables use
the same codes as Dream Course's.

| Ground | Code in the prototype | Code in the final game | Code behind it |
|---|---|---|---|
| Sand | `$02` | `$04` | written again |
| Bumper post | `$05` | `$02` | written again; the box test kept |
| Turning tiles | `$10`–`$13` | `$70`–`$7B` | the push is kept; a circle was the edge, now a bitmap; `$74`–`$7B` with a switch are new |
| Bouncy floor, trampoline | `$20`–`$24` | `$20`–`$24` | written again. The prototype has one set of factors (friction `0800`, bounce along `7D70`, up `7332`; `$828682`); the final game keeps it for `$24` alone (`$80DD7D` in Dream Course, one off in the second) and is livelier on the others (`7FDE` both ways) |
| Cup | `$4C`–`$4F` | `$08` | see above. One of `$4C` and `$4D` is drawn at random; `$4E` and `$4F` are a second set, never used as the cup, with a second tee `$07`, whose switch (`$C9D5`) is only ever cleared |
| Water | `$5D`–`$6E`, `$C0`–`$C7` | `$60`–`$6F` | written again |
| Jump strips | `$7C`, `$7D` | `$1C`, `$1D` | the kick is 69 of 92 the same, now with a ceiling (`$8498AC` → `$8293E3`) |
| Conveyors | `$80`–`$96` | `$30`–`$3B` | written again |
| Switches | `$98`, `$99` | `$58`–`$59`, `$5C`–`$5D` | written again |
| Guard rails | `$A0`–`$A5` | `$28`–`$2D` | kept |
| Push tiles | `$B0`–`$B3` | `$10`–`$13` | kept, strength changed |
| Turn lanes, arrows | `$C8`–`$CB` | `$14`–`$17` | same idea; only the long side of the box in the cell is the same, and the turn is new code |

**★ Conveyors show the difference best.** In the prototype a belt has moving ribs with a height of their own, the ball bounces off each
(`$809D09`), and a rolling ball is simply given the belt's speed, `0401` (`$80A29D`). In the final game a belt is flat and adds `40` to the
speed each pass (`$829D61`), or carries a ball that is nearly still.

### ★ Camera, drawing and the frame

- **Camera.** The look-ahead is the prototype's (`$83A077` → `$81818D` / `$80BAB4`), 114 of 148 instructions. New is what is
  wrapped round it (`$81801C` / `$80B943`): one state per player that starts, closes in and then locks onto the ball. The dead zone the prototype had already
  switched off (`$83A044`) is gone. Turning the camera to the cup keeps its last 33 instructions (`$83AA2A` → `$80C498` / `$80C902`).
- **Drawing order.** Both draw ten lists from back to front (`$818661` → `$808C0A` / `$808C08`). The prototype asks before each list whether the players
  come next (`$3002`), so they can stand between any two. The final game draws them before the first list or not at all (`$2882`).
- **Ball against the scenery.** The test whether a point is in an object's box survives (`$829A3E` → `$82E395` / `$82E5E5`). The choice
  made from it is new (`$829538` → `$82E01B` / `$82E26B`), and the prototype's way of drawing pieces of wall over the ball (`$849BDB`) went.
- **The frame.** Demo playback and the recorder sat in the interrupt's pad reader (`$808273`); that reader now only reads
  the pads (`$8082D0` / `$8082CE`), and playback waits its turn in the main loop (`$808465` / `$808463`). The second set of
  scroll values the interrupt sent is gone (`$808366` → `$808349` / `$808347`).
- **Tile dissolve.** The pixel by pixel change of tiles is the same idea with a new body (`$82A126` → `$809122` / `$809120`).

### ★ Objects

The prototype has one system for everything that is drawn: an engine for little scripts (`$838000`–`$838E12` → `$80933E`–`$809DAA` / `$80933C`–`$809DA8`).

| | Special Tee Shot | Final game |
|---|---|---|
| Slots, threads | 50, 55 | 16, 32 |
| Script pointer | a 24-bit pointer moved a byte at a time | an index |
| Short instructions start at | `$30`, in groups of 8 | `$70`, in groups of 16 |
| An object can hang on another | yes (`$838A53`) | no |

Its list handling was kept word for word, most script instructions were changed, and the main loop was written again (`$838180` → `$8094C9` / `$8094C7`).
It got smaller because it lost most of its work. **A second system of 64 objects** is new (`$80DC7C` / `$80E0C0`), with a step routine and a
draw routine for each, and enemies, Gordos and the things on the holes run on that.

### ★ Sound

The calls changed completely while part of the driver stayed (tee.md). The prototype has one priority for all effects, sent to port 3 (`$8085B5`). In the
final game each effect names the channels it needs, is compared on each of the three, and goes to port 1 (`$80B721` / `$80B542`). The
loader keeps 43 of its 92 instructions (`$848000` → `$80AC07` / `$80AA28`): it always sends the same driver now, and no longer
follows data over a bank's end. The hole's song came from a table by class (`$8286EE`) and now comes from a list by course (`$80C4FD` / `$80C967`).

### ★ Scoring, menus and saves

Hardly any code was kept, though the plan of the screens was: a members list to play, look at rankings, add and erase.

| | Special Tee Shot | Kirby Bowl / Dream Course |
|---|---|---|
| Play as | `$83FC3D` | `$88D690` / `$81F2D8` |
| New member | `$83FD80` | `$88DE01` / `$81FA49` |
| Erase | `$83FDE1` | `$88D744` / `$81F38C` |
| Ranking | `$83F8FF` | `$88DA6E` / `$81F6B6` |
| Members | 10, with a class each | 5 files, with a course each |
| Aiming loop | `$82B180` | `$81AED7` / `$81A619`, 61 of 221 the same |
| Turning the aim | `$82B5B0` | `$81BE13` / `$81B555`, 50 of 145 |

The aiming guide works on the same plan (put the ball down as if shot, run it ahead with the ball's own wall and bounce routines, put it back: `$83C934` → `$81B276` / `$81A9B8`), with new
code. Classes, the match play card and each member's five best rounds of a class made way for courses, tomatoes and medals.

### ★ The recorder

The prototype's input recorder (tee.md) is the parent of the FLIGHT REC. code left in Kirby Bowl. The part that stores a change of the pad
(`$8082EB`–`$808308` → `$81D730`–`$81D75F`) is the same sequence with other addresses, and writes the same pairs of frames and
buttons. Kirby Bowl adds a limit of `$17FC` bytes, an end mark and the state of the game at the start. It was taken out of the interrupt and nothing
calls it. The same kind of recording, made ready in the ROM, plays the demos of all carts: `$80827E` in the prototype, `$81D4AC` / `$83DAAA` later. Dream Course has only that half.

### ★ Dropped

| What | Where in the prototype |
|---|---|
| Waves, codes `$D0`–`$EC` | `$80B2B0`–`$80BEC8` |
| Launchers and pipes, `$45`–`$4A`, `$F0`–`$FB` (80 routines) | `$80D4F3`, `$82A687`, `$83AC76`–`$83AF0F` |
| Flaps, `$14`–`$1F` (59 routines) | `$84907A` |
| Lifts, `$70`–`$79` (in no hole) | `$80B0C9`–`$80B2A9` |
| Slabs `$50`, `$51`; low post `$06`; puddle `$B8` | `$80AEDC` and others |
| Corner slopes, `$38`–`$43`, `$9D`–`$9F` | `$80A526` |
| Wind, with SELECT WIND | `$80E7A0`, `$84BF26` |
| Bonus stage with its bowl, `$BA` | `$80DDD4`, `$80C170`, `$83B1DC` |
| SPECIAL shots, their menu, the kinds of ball | `$83E93D`, `$808E4D` |
| The look-ahead of the shot | `$80F7B8` |
| The flight over the hole | `$85E139` |
| Scenery that hides the ball piece by piece | `$849BDB` |

### ★ New

No forerunner was found in the prototype for: abilities, enemies, Gordos, Kracko and the last fight; warps, spikes, dash tiles and the
switch that changes the scene; the press that makes a ball bounce (`$82DA51` in Dream Course); lives, tomatoes and medals; the course map; and Kirby Bowl's
opening story (`$89D156`).

### Not certain

- The matching finds shared code, not shared authors: a routine under "written again" may have been changed a little at a time.
- Counts by feature go by the names given to the routines. Pairs under eight instructions are weak evidence.
- That the stack openings came from a tool, and why they were given up, is a guess.
