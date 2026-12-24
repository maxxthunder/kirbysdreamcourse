"""Build the Stories section: stories/*.html, stories/index.html, stories/stories.json and the share pictures
docs/img/stories/<slug>_og.png (1200 x 630, from the story's main picture and its title).

Every fact below comes from the notes (docs/*.md); `node tools/check_stories.mjs` checks the pages, their pictures and
links, and that every <code> on a page is quoted from the notes.
    python tools/stories.py
"""
import html
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageSequence

BASE = "https://maxxthunder.github.io/kirbysdreamcourse/"
ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "docs" / "img"
OUT = ROOT / "stories"
OG = IMG / "stories"
SITE = "Kirby's Dream Course Codes and Secrets"
CART = {"us": "Kirby's Dream Course (USA)", "eu": "Kirby's Dream Course (Europe)",
        "jp": "Kirby Bowl (Japan)", "tee": "Special Tee Shot (prototype)"}


def fig(src, alt, cap):
    w, h = Image.open(IMG / src).size
    big = ' class="x2"' if w <= 300 else ""   # a single SNES screen is drawn at twice its size
    return (f'  <figure>\n    <img src="../docs/img/{src}"{big} width="{w}" height="{h}" alt="{html.escape(alt)}" loading="lazy">\n'
            f'    <figcaption>{cap}</figcaption>\n  </figure>')


def facts(*pairs):
    return '  <div class="facts">\n' + "\n".join(
        f'    <div class="fact"><b>{b}</b><small>{s}</small></div>' for b, s in pairs) + "\n  </div>"


STORIES = [
dict(slug="course3-intro", cart="us", notes="kdc_hidden.md", frame=36,
     pic="gif/course3_intro.gif", status="New finding",
     title="Kirby from behind: the frames that looked unused",
     summary="Seven frames of Kirby facing away never come up in the game's pose tables. They are the course 3 and 5 intros, which load them their own way.",
     lede="Walk through every pose the game keeps for Kirby and seven frames of him seen from behind are never asked for. "
          "They look unused. They are not: they are some of the course intros.",
     body=[
"  <h2>Two ways to draw Kirby</h2>\n"
"  <p>In play, a script steps a frame number through tables of sprite layouts: 47 frames for player 1, the same 47 on "
"other tiles for player 2, and two shadow tables. Outside play (the dances, the medal catch, other scenes) poses come "
"from ten pose groups, each pose a layout plus one of 130 graphics lists. Every one of those lists has a pointer.</p>\n"
"  <p>Group 4 holds Kirby seen from behind, turning and swaying. The pose groups never ask for those seven frames: poses 0 and "
"2, and the first set of poses 1 and 3. The dances do ask for poses 1 and 3, but only in sets 1 to 6.</p>",
fig("pose_unused.png", "Kirby's normal pose, then seven frames of Kirby seen from behind",
    "The normal pose, then the seven from-behind frames of the course 3 intro."),
"  <h2>Where they really show up</h2>\n"
"  <p>The course intros do not go through the pose groups. They load the same graphics straight from their own lists, "
"one run of lists for player 1 and one for player 2. The intro object runs one script per course, and four of those scripts "
"play the from-behind animation: course 3 (the extra course 3 too), course 5, 2P course 3, and player 2 in 2P "
"course 4.</p>\n"
"  <p>With the intro forced to course 3 in an emulator, Kirby faces away, turns and sways, turns the line-up of enemies "
"into stars one by one, then curls up and rolls off.</p>",
fig("gif/course3_intro.gif", "Animation: the course 3 intro, Kirby seen from behind turning the enemies into stars",
    "The course 3 intro, forced in an emulator (the title still reads COURSE 1)."),
"  <h2>Why it looked unused</h2>\n"
"  <p>The earlier coverage runs only took the intros of courses 1, 2 and 8, so these frames never came up. Only the "
"course 3 script was run; the other three courses' scripts were read from the code.</p>\n"
"  <p>One layout really is spare: a sprite layout no table points to, between player 1's frames 8 and 9. It is player "
"2's frame 8 byte for byte, but reads player 1's priority word. It is not drawn, since it would show player 2's "
"tiles.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Pose groups <code>$87DB32</code>, graphics lists <code>$87DDE2</code>–<code>$87E553</code>; the from-behind "
"graphics <code>$8EAFC6</code>–<code>$8EB7A6</code>. The intros' own lists: <code>$86C259</code>–<code>$86C28F</code> "
"(player 1) and <code>$86DCDB</code>–<code>$86DD11</code> (player 2). Intro object <code>$869340</code>, scripts "
"table <code>$8693B0</code>; course 3's script <code>$86A2EA</code>. The spare layout is <code>$899684</code>. Poses "
"walked with <code>tools/tests/ps_poses.lua</code>, the intro run with <code>tools/tests/ps_p86.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="tee-super-ball", cart="tee", notes="tee.md", frame=None,
     pic="tee_select_ball.png", crop=(260, 0, 516, 224), status="New finding",
     title="The SUPER ball nobody could pick",
     summary="Special Tee Shot's shot menu has a second row, SELECT BALL, that the cursor can never reach. One Game Genie code opens it, and SUPER is a ball that stops where it lands.",
     lede="Special Tee Shot, the 1992 golf game Kirby's Dream Course was built from, has a small menu before some shots. "
          "It has two rows. Only one of them ever shows.",
     body=[
facts(("2", "rows in the shot menu"), ("1", "the player can reach"), ("3", "ball sets in the code"),
      ("153", "updates until SUPER stops (NORMAL: 268)")),
"  <h2>A row the cursor can't reach</h2>\n"
"  <p>When you hold a SPECIAL, a menu opens before the shot (Start while aiming reopens it). The row everyone sees is "
"SELECT SHOT: NORMAL or SPECIAL. Above it sits <b>SELECT BALL: NORMAL or SUPER</b>.</p>\n"
"  <p>The cursor starts on a row chosen by a flag, and can only go back up to the ball row when that flag is set. But "
"the menu clears the flag first, so the row never shows. One place does set it, on the hole-end screen, when a value "
"is −11 or less; what that value is was not found.</p>",
fig("tee_select_ball.png", "Three shot menus: none, SELECT BALL with the code, then SELECT SHOT",
    "The shot menu: as it is (none while aiming), with <code>83E94F:00</code> (SELECT BALL), then SELECT SHOT."),
"  <h2>Opening it</h2>\n"
"  <p>Game Genie <code>DD30-17A3</code> makes the menu open on SELECT BALL. You still need a SPECIAL in hand. In an "
"emulator one press of Down chose SUPER and the SUPER set was loaded.</p>",
fig("gif/sb_super_ball.gif", "Animation: the menu opening on SELECT BALL, SUPER picked, then the shot",
    "SELECT BALL, Down to SUPER, then the shot."),
"  <h2>What SUPER does</h2>\n"
"  <p>The ball's bounce and wall factors come from one of three sets, and play uses the middle one, NORMAL. Its ground "
"bounce (0.98 along, 0.65 up) is the one Kirby's Dream Course kept. SUPER has more rolling friction, a ground bounce "
"along of 0.30 against NORMAL's 0.98, and is not slowed in the air.</p>\n"
"  <p>Traced with the same shot: NORMAL lands with a hop and stops after 268 updates. SUPER loses nearly all its speed "
"on landing (1780 to about 45) and stops after 153, a square and a half short: a ball that stops where it lands.</p>\n"
"  <p>A third set is chosen by nothing. It lands flat with no hop, keeps its speed (1757) and stops after 192.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The menu is <code>$83E93D</code>; the ball row stores <code>$C855</code> (NORMAL 1, SUPER 0). "
"<code>$83E948</code> clears <code>$EAFC</code>, which the cursor needs; <code>$84CA83</code> sets it when "
"<code>$EAB6</code> is −11 or less. The sets are picked at <code>$808E4D</code>; NORMAL is <code>$82864E</code>. "
"Checked with <code>tools/tests/ph_c855.lua</code> and <code>tools/tests/ph_trace.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="eu-50hz-ball", cart="eu", notes="kdc_regions.md", frame=None,
     pic="eu_card.png", status="New finding",
     title="Europe re-timed the game, but not the ball",
     summary="The European cart runs at 50 Hz, and its waits, dances and enemies were re-timed. The ball was not: every shot takes 1.2 times as long.",
     lede="The European cart runs at 50 Hz, not 60. It was re-timed for that in hundreds of places, but not "
          "the ball itself.",
     body=[
"  <h2>What was re-timed</h2>\n"
"  <p>The music banks are the same as the US cart's, so the game's own waits were shortened instead. The cleared-course "
"waits of 30, 60, 60 and 16 frames become 25, 50, 50 and 13: exactly 5/6. About 260 waits in the course-clear dances "
"changed, where steps of 5 frames become 4, 3, 4, 3 ... to stay on the beat. The between-holes countdown goes from 15 "
"to 11 and 90 to 60. Object scripts in one bank got speeds ×1.2 and times ×5/6, and the King Dedede fight's waits "
"about ×0.8.</p>\n"
"  <p>Even the camera changed: it may move 5 pixels a frame instead of 4. 5 at 50 Hz is close to 4 at 60 Hz, which is "
"probably why (a guess).</p>",
"  <h2>What wasn't</h2>\n"
"  <p>The ball's per-frame physics are the US numbers. Run on the European cart, every ability gives the same numbers "
"per frame as on the US one. So in real time every shot and every ability takes 1.2 times as long there, while the "
"enemies around it were sped up.</p>",
fig("gif/eu_50hz.gif", "The same shot on the US cart and the European cart side by side, with a timer on each",
    "The same shot, frame for frame, on one real-time clock: 160 frames take 2.66 s on the US cart and 3.20 s on the European one."),
facts(("12.3 s", "UFO fuel in Europe (US: 10.25 s)"), ("7.9 s", "a Tornado, about (US: 6.5 s)"),
      ("48 s", "the near-endless bounce code (US: about 40 s)")),
"  <p>The DEMO PLAY captions were not re-timed either: the European block is the US one, byte for byte.</p>",
"  <h2>Two that don't match</h2>\n"
"  <p>Some changes overshoot. On the course RESULT card each hole's score appears after 18 frames in the US cart and 13 "
"in Europe; 5/6 would be 15, so the European count-up runs about 13% faster. And the star background of the members "
"list scrolls 15 pixels a second in the US cart and 25 in Europe. Keeping the speed would need a step every 3.3 "
"frames, so that one is faster on purpose, or a rounding choice.</p>",
fig("eu_card.png", "The RESULT card on the US and European carts at the same moments",
    "The RESULT card at the same real time: 0.9 s, and about 2 s (US left)."),
"  <p>One more change has nothing to do with time: the controller pictures were recoloured to the European pad's "
"coloured buttons.</p>",
fig("eu_demo_pad.png", "DEMO PLAY's controller picture on the US and European carts",
    "DEMO PLAY's controller, US and Europe; below, with A pressed."),
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Cleared-course waits <code>$80F5E5</code>, <code>$80F642</code>, <code>$80F670</code>, <code>$80F6AA</code>; "
"dances from <code>$83DFFE</code>; countdown <code>$83C753</code>/<code>$83C78F</code>; camera limit "
"<code>$80BA75</code>, <code>$80BA7A</code>, <code>$80BAA4</code>, <code>$80BAA9</code>; RESULT count-up "
"<code>$83CEE7</code>; stars <code>$81EBB5</code>. Ball physics run with <code>tools/tests/ab_phys.lua</code>, the "
"card with <code>tools/tests/eu_card.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="jp-debug-menu", cart="jp", notes="kdc_hidden.md", frame=15,
     pic="gif/debug_menu.gif", status="Known menu, new codes",
     title="Kirby Bowl's debug menu, without a patch",
     summary="The Japanese cart keeps a debug menu and a map select that nothing calls. Game Genie codes open both, and the menu's settings were even kept in the save.",
     lede="Kirby Bowl, the Japanese original, still holds a full debug menu and a map select with a sound test. Nothing "
          "in the game calls either. The menu and map select are already documented; the codes that open them on an "
          "unpatched cart are new.",
     body=[
"  <h2>Opening it</h2>\n"
"  <p>Three Game Genie codes, <code>A487-44D0</code> <code>E787-4400</code> <code>6687-4460</code>, turn the pause "
"into the debug menu: Start during play opens it. L and R change the page, Up and Down move, Left and Right change a "
"value by 1, and holding Y, B, A or X makes the step 10, 100, 1000 or 10000. Start leaves. In a two-player game the "
"Start must come from the player whose turn it is.</p>\n"
"  <p>Page 3 starts as a blank blue screen, because the value it writes to the screen-layer register starts at 0. Add "
"Action Replay <code>7EED3D17</code> and it shows. Two more codes, <code>0F3E-1F67</code> <code>3F3E-1FA7</code>, turn "
"the course select into the map select and sound test.</p>",
fig("gif/debug_menu.gif", "Animation: the debug menu opening during play and paging through",
    "Start during play, with the three codes: the menu's pages, then back to the hole."),
"  <h2>Settings kept in the save</h2>\n"
"  <p>A loader nothing calls reads thirteen settings from battery RAM into the menu's flags, and the menu writes them "
"back when it closes; in that loader, holding Select + X resets them all. Most of those flags do nothing: "
"ABILITY, FULLSHOT, MAPSELECT and others are touched only by the loader and the saver, and with every flag set from "
"power-on, a one-player game and a shot ran without any instruction reading them. Three are different: ANG-DIR is "
"read when a demo starts, and FLIGHT REC. and USER DEMO belong to a demo recorder and player nothing calls.</p>",
"  <h2>VITAL SUPER</h2>\n"
"  <p>Page 3's VITAL SUPER is the one-player row for tomatoes. In a one-player game it and VITAL UPDOWN both set the "
"count anywhere from 0 to 1000; in a two-player game VITAL SUPER shows dashes. It took the count from 4 to 14. The HUD "
"draws at most four, so the extra ones do not show, but they count: on the US cart with the count set to 9, "
"each shot took one and the ninth cost a life.</p>",
fig("jp_vital_super.png", "The debug menu's page 3 with VITAL SUPER at 14", "VITAL SUPER at 14."),
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>Use the codes above on Kirby Bowl, or <code>kirbybowl_debug.ips</code> from the <a href=\"../index.html#jp\">codes "
"page</a>, which has the menu and the map select.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Menu <code>$88F3C2</code>, map select <code>$88E141</code>; the pause call <code>JSL $83AE27</code> becomes "
"<code>JSL $88F3C2</code>. Settings: loader <code>$88F218</code>, saver <code>$88F356</code>, battery RAM "
"<code>$701B2E</code>–<code>$701B48</code>. VITAL SUPER <code>$88FC8C</code>. Run with "
"<code>tools/tests/jp_debug.lua</code>, <code>tools/tests/jp_vital.lua</code> and <code>tools/tests/jp_flags.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="us-map-select", cart="us", notes="kdc.md", frame=None,
     pic="us_mapsel_port.png", crop=(0, 0, 256, 224), status="New port",
     title="The map select screen the US cart kept",
     summary="Kirby Bowl's debug map select left its screen behind in the US and European carts. With the Japanese code ported over, it works again.",
     lede="The US and European carts have none of Kirby Bowl's debug code or text. But the screen of its map select is "
          "still in them, with nothing to show it.",
     body=[
"  <h2>The screen without its code</h2>\n"
"  <p>The US cart holds a tile map and tile graphics that unpack to exactly the bytes Kirby Bowl loads for its map "
"select: MAP SELECT, CLASS, HOLE NUM, SOUND TEST, SOUND, MUSIC, VOLUME. Its palette is there too. The code that used "
"them is gone, and no pointer to any of the three was found. The European cart has them as well.</p>\n"
"  <p>A small stub that repeats the Japanese map select's first lines with the US cart's own routines puts it on "
"screen. It only loads the screen: there is no cursor and no values, since the code that drew them is not in the "
"cart.</p>",
fig("us_mapsel.png", "The map select screen loaded on a US cart, without values", "The leftover screen on a US cart."),
"  <h2>Bringing the code over</h2>\n"
"  <p><code>tools/port_mapsel.py</code> copies the Japanese map select and sound test to the US cart. There is no room "
"at its own addresses, so the ROM grows to 2 MB and the code goes to a new bank at the same offsets, which keeps its "
"local jumps, jump tables and DMA list pointers valid.</p>\n"
"  <p>Then it retargets 57 operands: calls into the US cart's own routines, each found by its bytes; RAM that moved; "
"its own data reads; and the screen's graphics, tile map and palette, which are the US cart's own leftover copies. "
"The US cart has no OPENING DEMO track, so that name is dropped from the music list.</p>",
fig("us_mapsel_port.png", "Five screens of the ported map select on a US cart", "The ported map select on a US cart."),
"  <p>On the patched cart it opens from a two-player game's course select. The cursor highlight follows the rows, CLASS "
"and HOLE NUM change, SOUND names effect 5 (BOUND S) and A asks for it, MUSIC 4 is TITLE, and Start began ONE PLAYER MAP "
"3, hole 2. The European cart has every routine at the US addresses; only the screen's tiles and tile map moved, so "
"it gets its own patch. Both were run only in an emulator.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p><code>kdc_debug_mapselect.ips</code> (USA) and <code>kdc_debug_mapselect_eu.ips</code> (Europe) are on the "
"<a href=\"../index.html#us\">codes page</a>. Start a two-player game; the course select opens the map select.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>US tile map <code>$949CFF</code>, tiles <code>$94EBAB</code>, palette <code>$98CDA4</code>; Europe "
"<code>$949F64</code> and <code>$94EF59</code>. The Japanese code ported is <code>$88E141</code>–<code>$88F217</code>; "
"the course select call at <code>$80F1E3</code> opens it. Run with <code>tools/tests/us_mapsel.lua</code> and "
"<code>tools/tests/us_mapsel_port.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="switched-off", cart="us", notes="kdc_hidden.md", frame=60,
     pic="gif/wobble.gif", status="New finding",
     title="Switched off by one byte: the wobble and the spin decay",
     summary="Two pieces of ball physics sit in the cart, switched off the same way, it looks: the call to each lands one byte short, on a bare return.",
     lede="Two pieces of the ball's physics are in the cart, and nothing reaches them. Both look switched off "
          "the same way: the call that should reach each one lands one byte short, on a bare return.",
     body=[
"  <h2>The wobble</h2>\n"
"  <p>One routine adds a random amount, between −<code>$7F</code> and +<code>$80</code>, to two values that look like "
"the ball's speed. The stub just above it, also uncalled, jumps to the lone return one byte before it. Pointing that "
"stub at the routine, and calling the stub from the rolling ball's per-frame code, gives the ball a random push every "
"frame from the 16th of a shot on.</p>\n"
"  <p>The shot that stops after about 190 frames unchanged kept Kirby drifting at random, never stopping, for the 400 "
"frames watched: the shot never ends. It needs a new stub, so it cannot be a Game Genie code, but "
"<code>kdc_wobble.ips</code> makes the changes.</p>",
fig("gif/wobble.gif", "Animation: Kirby drifting at random after a shot with the wobble patch",
    "The wobble wired back in: Kirby drifts and never stops."),
"  <h2>The spin decay</h2>\n"
"  <p>The second routine is for a curving ground shot. It runs the spin down toward 0 each call and clears it once it "
"is small, so a curve would wear off. Its two callers both call the return one byte before it.</p>\n"
"  <p>Switched back on, it does something unexpected: the curve is gone after one frame and the ball rolls straight. "
"On a ground shot the spin panel leaves the value it runs down at 0, so the routine clears the curve at once. With "
"that value poked to something else, it drained over about 145 frames while the ball kept curving, then the ball "
"went straight: the curve was meant to wear off.</p>",
fig("spin_decay.png", "Two runs of a curved ground shot, without and with the spin decay",
    "A curved ground shot (top), and the same shot with the spin decay on (bottom)."),
"  <p>The prototype it came from, Special Tee Shot, does run its spin down, by 1 each update. In Dream Course the "
"velocity is turned each frame instead, and the decay is switched off.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Wobble <code>$8193A5</code> (counter <code>$D9EA</code>, values <code>$D9D4</code> and <code>$D9D6</code>), "
"stub <code>$8193A0</code> doing <code>JSR $93A4</code>; wired with <code>8193A1:A5</code> and a stub at "
"<code>$80F950</code>, <code>tools/tests/wobble.lua</code>. Spin decay <code>$818D53</code>, its callers "
"<code>$818107</code> and <code>$818113</code> both <code>JSL $818D52</code>; on with <code>818108:53</code>, "
"<code>818114:53</code>, <code>tools/tests/sd_spin.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="random-numbers", cart="us", notes="kdc_play.md", frame=None,
     pic="rng_dedede.png", status="New finding",
     title="Where Dream Course rolls the dice",
     summary="One routine makes every random number, seeded the same way each time. The roulette and King Dedede use none; his minions do.",
     lede="Kirby's Dream Course makes every random number in one small routine. It starts from the same seed every time "
          "and only moves when something asks it to.",
     body=[
"  <h2>One routine, one seed</h2>\n"
"  <p>Power-on and the soft reset both seed it the same way, so the first values are always "
"<code>00 70 44 F0 F3 77 FA DC</code>. No frame counter or input stirs it; in a played one-player game most frames had "
"no call at all. Each demo stores its own random state with the recording, which is how the demos replay exactly.</p>\n"
"  <p>31 places ask for a number: the bursts of stars when an enemy or King Dedede is hit, other bursts and particles, a "
"course-map effect, the 2P ORDER dice, a warp with several exits (never run), which "
"of King Dedede's two minions comes out when both are gone, and objects after a Dedede game over.</p>",
"  <h2>What isn't random</h2>\n"
"  <p>The ability roulette uses no random numbers. It counts from the ability it started on, one step every 3 frames, "
"so the result is fixed by the frame you press A.</p>\n"
"  <p>King Dedede himself uses none either. Replaying the fight from one savestate, his path was the same every time. "
"A changed random state brought the right-hand minion out first instead of the left.</p>",
fig("rng_dedede.png", "The same moment of the King Dedede fight with two random states",
    "The same moment of the fight with a different random state: left minion, right minion."),
"  <h2>Taking the dice away</h2>\n"
"  <p>Making the routine always return 0 does not work: a 2P game froze on a black ORDER screen, its shuffle drawing "
"over two million times for a free slot. \"Counter random\" is safe: the routine returns its own step instead, which "
"goes up by an odd number on each call, so every value comes round and every retry loop ends within 16 draws. The "
"only change seen: when both players stop their dice on the same frame, they tie every time.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>Counter random (US and Europe, all four): <code>C26D-4764</code> <code>586D-47A4</code> <code>DD6F-4DD4</code> "
"<code>6D6F-4D04</code>. King Dedede's right-hand minion always first: <code>CB61-C4B3</code>. More on the "
"<a href=\"../index.html#us\">codes page</a>.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The routine is <code>$8087DD</code>, state <code>$79</code> and <code>$7B</code>; seeded at "
"<code>$80BF90</code> and <code>$80BFD3</code>. Minion pick <code>$878A66</code>; ORDER shuffle <code>$83DBD1</code>. "
"Run with <code>tools/tests/rn_sites.lua</code>, <code>tools/tests/rn_ctrl.lua</code> and "
"<code>tools/tests/rn_dd.lua</code>. The Japanese minion code was not run.</p>\n"
"  </details>",
     ]),

dict(slug="jp-old-2p-holes", cart="jp", notes="kdc_play.md", frame=None,
     pic="jp_old2p_a6.png", status="New finding",
     title="Five 2P holes with their old enemies",
     summary="Kirby Bowl keeps older enemy layouts for five two-player holes, in slots only the debug map select reaches. A patch puts them back in play.",
     lede="Kirby Bowl has hole slots that only its debug map select can reach. Five of them hold older enemy layouts for "
          "two-player holes that are still in the game.",
     body=[
"  <h2>Same holes, other enemies</h2>\n"
"  <p>Each hole is stored as packed layers: shape, objects, height, edges and so on. The slots past the real courses "
"hold spare object layers, and five of them fit a current 2P hole exactly. They agree on its rails, rotating tiles "
"and tee, but place other enemies. Loaded in place of the real ones in an emulator, each hole plays.</p>\n"
"  <p>On MAPA6 (2P course 3, hole 7) there are Gordos on rails instead of the UFO, and always-turning tiles 70 "
"and 71 instead of tiles 74 and 75. MAPB3 (course 4, hole 4) uses a Gordo code that no reachable hole uses, on a rail row. "
"MAPA2 (course 3, hole 3) has other enemies and no Kracko. MAPB1 and MAP83 place their enemies differently.</p>",
fig("jp_old2p_a6.png", "Hole MAPA6 as it is, and with its old object layer",
    "MAPA6 as it is (top) and with its old object layer (bottom), across the hole."),
"  <p>The other ten spare layers fit no current hole's size: layouts of holes whose ground is gone, read from the "
"data only. The US and European carts have none of this; their spare slots repeat King Dedede's room or hold a lone "
"tee.</p>",
"  <h2>Playing them</h2>\n"
"  <p><code>kirbybowl_old2p.ips</code> points the five holes' object layers at the old ones, 10 bytes in all, so a "
"normal 2P game plays them. The 2P extra holes keep theirs, since each old layer is much closer to the normal hole's. "
"All five were played with the patched cart, and the copy-protection result stayed 0.</p>",
fig("jp_old2p_patch.png", "MAPA6, MAPB3 and MAPA2 in a two-player game with the patch",
    "MAPA6, MAPB3 and MAPA2 in a 2P game with the patch."),
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Slots 224–238 hold the object layers. Old layers: MAPA6 <code>$A48A51</code>, MAPB3 <code>$A3FA40</code> (Gordo "
"code <code>8D</code>), MAPA2 <code>$A3F463</code>, MAPB1 <code>$A4A6DA</code>, MAP83 <code>$A4A6FA</code>. The patch "
"changes the table at <code>$8AAC70</code>. Run with <code>tools/tests/co_hole.lua</code> and "
"<code>tools/tests/kp_old2p.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="jp-medal-draft", cart="jp", notes="kdc_text.md", frame=None,
     pic="medal_msgs_jp.png", crop=(486, 210, 729, 420), status="Known text, shown on screen",
     title="The medal message that was rewritten",
     summary="Behind Kirby Bowl's medal messages sit drafts with no pointer, one of them a longer message about EXTRA and MAP SELECT, and a menu title saying the place is closed for refurbishment.",
     lede="Win a medal on every course and Kirby Bowl congratulates you and promises a lovely present on the title "
          "menu. Behind the messages in use sit drafts of others, never shown.",
     body=[
"  <h2>The messages in use</h2>\n"
"  <p>Six messages follow a cleared course once every course has the medal named: a medal, silver or better, or gold, "
"on the normal or the extra courses. The Japanese ones all say congratulations and promise \"a lovely present\", then "
"send you back to the title to look at the menu. The US ones vary the opener (Congratulations!, Great job!, Way to "
"go!) and drop the present. All six were shown in an emulator on both carts.</p>",
fig("medal_msgs_jp.png", "The six Japanese medal messages, then the long draft",
    "The six Japanese medal messages, then the draft."),
"  <h2>The draft</h2>\n"
"  <p>After the six, with no pointer, sit the ends of text rewritten in place. One ends \"...you can watch Kirby's fun "
"dances\", presumably about DANCE SELECT. The long one reads, in English: \"Congratulations! You who have taken gold or "
"better on every course get a present. Guess what: EXTRA can now be played in MAP SELECT too. Go back to the title and "
"pick it on the menu, and you can select a map and play.\"</p>\n"
"  <p>The game as shipped gives EXTRA its own title entry, PLAY EXTRA COURSE. Pointed to by the first message's entry, "
"the draft shows whole in the same box: seven lines, one row higher than the messages in use.</p>",
"  <h2>Closed for refurbishment</h2>\n"
"  <p>Right after the MAP SELECT menu sits the title of a menu with no items: a shop-door notice. \"We are currently "
"closed for refurbishment and not open for business. We sincerely look forward to your next visit.\" With the unlock "
"codes and one more byte, MAP SELECT on the title shows it; A then goes on to the map select and B goes back. It is "
"probably what MAP SELECT said before it was opened up.</p>",
fig("jp_closed_notice.png", "The closed notice in the title's oval", "The \"closed\" notice."),
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p><code>kirbybowl_draft_medal.ips</code> puts the long draft in place of the message for gold on every course. "
"It is on the <a href=\"../index.html#jp\">codes page</a>.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Messages at <code>$84F05E</code> (US <code>$83FADA</code>); drafts <code>$84F383</code>–<code>$84F4E5</code>, "
"the long one at <code>$84F3A7</code>, shown with <code>84F05E:A7 84F05F:F3</code>. The notice is "
"<code>$83BBEC</code>, its menu <code>$83B7D9</code>, shown with <code>83B790:D9</code>. Run with "
"<code>tools/tests/md_medal.lua</code> and <code>tools/tests/tx_screens.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="gold-rounds", cart="us", notes="kdc_play.md", frame=40,
     pic="gif/nine_in_one.gif", status="New finding",
     title="Ten enemies, one shot, and a ride that never ends",
     summary="We let the cart's own ball physics play millions of shots. Out came gold medal rounds shot by shot, a ten-enemy hole in one, and a warp Kirby never gets out of.",
     lede="Course 6 opens with ten enemies on one hole. The gold medal wants the whole course, all eight holes, in 16 shots. "
          "So how few can you really do it in? We rebuilt the game's ball physics to find out.",
     body=[
facts(("12 of 16", "courses with a gold medal round"), ("242", "shots for all 128 holes"), ("13", "shots for extra course 6 (gold: 16)"),
      ("7", "shots to the ride that never ends")),
"  <h2>One shot</h2>\n"
"  <p>The first hole of course 6 can be finished from the tee. A soft fly shot starts it; Kirby picks up Fireball from an "
"enemy on the way, B goes down 224 frames after the launch, and the burst sends him through seven more. Nine enemies go, the tenth "
"turns into the cup, and he drops in.</p>",
fig("gif/nine_in_one.gif", "Animation: one shot on course 6 hole 1 knocks out nine enemies and drops into the cup",
    "Course 6 hole 1 on the real game, aim and power set by a script."),
"  <h2>Carry it with you</h2>\n"
"  <p>Without abilities the search reached gold on four courses. With them, on twelve. The trick is in "
"something easy to miss: <b>the ability in your hand goes along to the next hole</b>. A Fireball you had no use for on one hole "
"can save a shot on the next. The best rounds are planned as a whole for that reason.</p>\n"
"  <p>Each of the 16 rounds was then played on the US cart in one go, first tee to last cup. The game's own total and "
"medal matched every time.</p>",
"  <h2>The ride</h2>\n"
"  <p>Some shots never came back. On the very last hole, extra course 8 hole 8, seven shots from the tee leave Kirby rolling along "
"a row with Spark on, into a warp, out of its other end, and into it again. He loses a little speed on the way round and gets it "
"back just before the warp.</p>",
fig("gif/endless_ride.gif", "Animation: Kirby with Spark rolling into the same warp again and again on extra course 8 hole 8",
    "No code needed: Spark comes from one of the hole's own enemies."),
"  <p>On the real game he was still at it after 20,000 frames, five and a half minutes. In the rebuilt physics everything in "
"memory is the same again every 576 frames, so it can't end.</p>",
"  <h2>Your turn</h2>\n"
"  <p>The <a href=\"../holes.html#hole=40\">hole viewer</a> plays every one of these shots, no ROM needed. "
"<b>Play this course</b> gives you all eight holes to try yourself, with the best round's ball rolling beside yours. "
"And if you just want to get round, the <b>Easy</b> routes use shots that still work when your aim or power is a little off.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The ability in hand is <code>$D9C4</code>, kept for the next hole in <code>$DA90</code>. The rounds were found with "
"<code>tools/fewest_shots.mjs</code> and <code>tools/gold_routes.mjs</code>, and played with <code>tools/tests/route.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="retry-the-hole", cart="us", notes="kdc.md", frame=30,
     pic="gif/retry_hole.gif", status="New codes",
     title="Practice a hole without losing a life",
     summary="Four Game Genie codes make the pause menu's COURSE SELECT SCREEN restart the hole you're on, and three more stop every life loss. Together they make a practice mode.",
     lede="Fluffed a shot? The one-player pause menu offers CONTINUE, COURSE SELECT SCREEN and QUIT. Four codes make "
          "COURSE SELECT SCREEN put you straight back on the tee of the same hole.",
     body=[
"  <h2>Retry the hole</h2>\n"
"  <p>With the four codes, the option's return skips the lives reset and the course map, and goes to the start "
"of the course instead, on the hole you were playing. You are back on the "
"tee, on shot 1, with the enemies reset. Lives and tomatoes stay as they were, and earlier holes keep their scores. "
"The course's play count in the save goes up with each retry.</p>",
fig("gif/retry_hole.gif", "Animation: pausing, picking COURSE SELECT SCREEN and landing on the tee of the same hole",
    "Pause, COURSE SELECT SCREEN, and back on the tee of hole 3."),
"  <h2>Never lose a life</h2>\n"
"  <p>Three more codes stop every life loss in the game: when the tomatoes run out, out of bounds (an official "
"code), and the King Dedede fight's own life loss. A separate event in the fight still empties the lives and ends "
"it.</p>\n"
"  <p>The seven together make a practice mode, and there is a patch for it. Run with all seven, the retry went back "
"to hole 3, and when the last tomato ran out the lives stayed at 5 and the tomatoes refilled.</p>",
fig("retry_hole.png", "The pause menu, and the tee of hole 3 after a retry",
    "The pause menu, and back on the tee of hole 3."),
"  <p>If you only want to pick a hole, no code is needed: once unlocked, MAP SELECT on the title offers COURSE NUMBER "
"and HOLE NUMBER.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>Retry (US and Europe): <code>8CEE-1D0D</code> <code>60EE-1D6D</code> <code>6DEE-1FDD</code> "
"<code>0BEE-1F0D</code>. No life lost: <code>C2E5-4F64</code> (tomatoes), <code>82E2-4DD4</code> (out of bounds), "
"<code>3C3A-4F23</code> (King Dedede). Or <code>kdc_practice.ips</code> (<code>kirbybowl_practice.ips</code> for "
"Kirby Bowl), on the <a href=\"../index.html#us\">codes page</a>.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Retry: <code>80F1F1:BA 80F1F2:84 80F1F4:80 80F1F5:49</code>; the option's return <code>$80F1F0</code> goes to "
"the course start <code>$80F23F</code>. Kirby Bowl: <code>8A3D-CDA7</code> <code>603D-CFD7</code> "
"<code>6D3D-CF67</code> <code>093D-CFA7</code>. From the code, a 2P give-up restarts the hole too (not run). The fight "
"event that still ends it is <code>$8788C2</code>. Run with <code>tools/tests/pr2_retry.lua</code>; on the European "
"cart the out-of-bounds byte is the same but was not exercised.</p>\n"
"  </details>",
     ]),
]


HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {site}</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="{ogtype}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#17121c">
<link rel="icon" type="image/png" href="../docs/img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mochiy+Pop+One&family=Zen+Maru+Gothic:wght@500;700;900&family=M+PLUS+1+Code:wght@600&display=swap">
<script>try {{ const t = JSON.parse(localStorage.getItem("kdc") || "{{}}").theme; if (t) document.documentElement.dataset.theme = t; }} catch (e) {{}}</script>
<link rel="stylesheet" href="story.css">
</head>
<body>
"""


def words(s):
    import re
    s = re.sub(r"<details>.*?</details>", " ", s, flags=re.S)
    return len(re.sub(r"<[^>]+>", " ", html.unescape(s)).split())


def page(s):
    e = html.escape
    body = "\n".join(s["body"])
    n = words(s["lede"] + body)
    head = HEAD.format(title=e(s["title"]), site=SITE, desc=e(s["summary"]), ogtype="article", ogtitle=e(s["title"]),
                       url=f"{BASE}stories/{s['slug']}.html", image=f"{BASE}docs/img/stories/{s['slug']}_og.png")
    return n, (head +
        f'<nav><a href="../index.html#{s["cart"]}">← Codes: {e(CART[s["cart"]])}</a> · <a href="./">All stories</a></nav>\n'
        f'<main>\n  <p class="kicker">Story · {e(CART[s["cart"]])}</p>\n  <h1>{e(s["title"])}</h1>\n'
        f'  <p class="lede">{s["lede"]}</p>\n'
        f'  <p class="meta">{max(1, round(n / 200))} min read · {s["status"]} · From the notes: '
        f'<a href="../docs/{s["notes"]}">{s["notes"]}</a></p>\n\n{body}\n\n'
        f'  <p class="meta" style="border:0"><a href="./">More stories →</a></p>\n</main>\n</body>\n</html>\n')


def index():
    items = "\n".join(
        f'    <li><a href="{s["slug"]}.html"><small>{html.escape(CART[s["cart"]])}</small><b>{html.escape(s["title"])}</b>\n'
        f'      <span>{html.escape(s["summary"])}</span></a></li>' for s in STORIES)
    desc = "Short reads on the best finds in Kirby's Dream Course, Kirby Bowl and the Special Tee Shot prototype."
    return (HEAD.format(title="Stories", site=SITE, desc=desc, ogtype="website", ogtitle=f"Stories · {SITE}",
                        url=f"{BASE}stories/", image=f"{BASE}docs/img/stories/{STORIES[0]['slug']}_og.png") +
        '<nav><a href="../index.html">← Codes and secrets</a></nav>\n<main>\n'
        f'  <p class="kicker">{SITE}</p>\n  <h1>Stories</h1>\n'
        '  <p class="lede">The best finds in the three carts and the prototype, one at a time: what is hiding there, how it '
        'was found, and how to see it yourself.</p>\n'
        f'  <ul class="list">\n{items}\n  </ul>\n</main>\n</body>\n</html>\n')


FONT = "C:/Windows/Fonts/arialbd.ttf"


def og(s):
    """1200 x 630: the story's picture (nearest-neighbour, whole-number scale where it fits) beside or above the title."""
    W, H, M = 1200, 630, 44
    src = Image.open(IMG / s["pic"])
    if s["frame"] is not None:
        frames = [f.convert("RGB") for f in ImageSequence.Iterator(src)]
        src = frames[min(s["frame"], len(frames) - 1)]
    src = src.convert("RGB")
    if s.get("crop"):
        src = src.crop(s["crop"])
    im = Image.new("RGB", (W, H), (0x17, 0x12, 0x1c))
    d = ImageDraw.Draw(im)
    wide = src.width / src.height > 2.2
    box = (W - 2 * M, 330) if wide else (600, H - 2 * M)
    k = min(box[0] / src.width, box[1] / src.height)
    k = int(k) if k >= 2 else k
    pic = src.resize((round(src.width * k), round(src.height * k)), Image.NEAREST)
    if wide:
        im.paste(pic, ((W - pic.width) // 2, M)); tx, ty, tw = M, M + pic.height + 26, W - 2 * M
    else:
        im.paste(pic, (M, (H - pic.height) // 2)); tx, ty, tw = M + pic.width + 40, M + 10, W - M - (M + pic.width + 40)
    small = ImageFont.truetype(FONT, 22)
    d.text((tx, ty), f"STORY · {CART[s['cart']].upper()}", font=small, fill=(0xff, 0x8f, 0xc4))
    size = 56 if not wide else 50
    while True:
        f = ImageFont.truetype(FONT, size)
        lines, cur = [], ""
        for w in s["title"].split():
            t = (cur + " " + w).strip()
            if d.textlength(t, font=f) <= tw: cur = t
            else: lines.append(cur); cur = w
        lines.append(cur)
        if len(lines) * size * 1.15 <= H - M - 40 - (ty + 38) or size <= 30: break
        size -= 4
    y = ty + 38
    for l in lines:
        d.text((tx, y), l, font=f, fill=(0xf6, 0xf0, 0xf4)); y += int(size * 1.15)
    kirby = Image.open(IMG / "kirby.png").convert("RGBA")
    foot = "Kirby's Dream Course Codes and Secrets"
    if tx + d.textlength(foot, font=small) < W - M - 78 - 12:
        im.paste(kirby, (W - M - 78, H - M - 78), kirby)
    d.text((tx, H - M - 22), foot, font=small, fill=(0xb0, 0xa4, 0xb8))
    out = OG / f"{s['slug']}_og.png"
    im.quantize(256).save(out, optimize=True)
    assert Image.open(out).size == (W, H) and out.stat().st_size < 250_000, out
    return out


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main():
    OG.mkdir(exist_ok=True)
    listing = []
    for s in STORIES:
        n, text = page(s)
        write(OUT / f"{s['slug']}.html", text)
        o = og(s)
        listing.append({"file": f"{s['slug']}.html", "title": s["title"], "summary": s["summary"],
                        "cart": s["cart"], "og": f"docs/img/stories/{o.name}"})
        print(f"{s['slug']}: {n} words, og {o.stat().st_size // 1024} KB")
    write(OUT / "index.html", index())
    write(OUT / "stories.json", json.dumps(listing, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
