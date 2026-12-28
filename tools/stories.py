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

import menu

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
dict(slug="bugs-of-1995", cart="us", notes="kdc_play.md", frame=21,
     pic="gif/show_bugs_gordo.gif", crop=(0, 30, 256, 206), status="New finding",
     title="It wasn't you: four bugs from 1995",
     summary="A Gordo you can roll through, a warp that throws Wheel at the wall, a hit from nobody, and a King Dedede who shrugs off a hit. Four slips in the US cart, filmed.",
     lede="If Kirby's Dream Course ever seemed unfair to you, or oddly kind, you may have been right. Here are four slips in the "
          "game, each one brought about with button presses once the hole or the fight was set up.",
     body=[
"  <h2>The Gordo that forgets to hurt</h2>\n"
"  <p>Course 2, hole 7. A Gordo on its rail knocks Kirby aside and takes a tomato. Kirby runs into it again, and this time he rolls "
"right along inside it for about two squares, unhurt. Only when he comes out does it hit him again.</p>\n"
"  <p>The Gordo remembers that it has hit him, so that one touch counts once. Knocked off the rail like this, Kirby never makes it "
"forget.</p>",
fig("gif/show_bugs_gordo.gif", "Two pictures side by side of a checkered course with a black spiky ball on a track. On both sides it bumps the pink ball away and a tomato goes. On the left, as shipped, the pink ball then rolls along inside the spiky ball for two squares and loses nothing until it comes out, when it is hit again; on the right, with the code, it is thrown off after a moment, which costs a tomato, and rolls on into an enemy.",
    "Left as shipped. Right with <code>D3B4-34AC</code>, which cuts the free ride to about a third of a second."),
"  <h2>Wheel takes the warp, then the wall</h2>\n"
"  <p>Extra course 2, hole 6. Wheel drives into a warp, comes out the other side facing the right way, and at once turns back and "
"rams the wall behind him. He was in a short hop, and on landing the game gives him back the direction he had before the warp.</p>",
fig("gif/show_bugs_wheel.gif", "Two pictures side by side of the same warp plate in front of a brown wall. On the left, as shipped, the pink ball pops up against the wall behind the plate and stays there; on the right, with the codes, it drives out across the checkered floor to a tree.",
    "Left as shipped; right with three codes he keeps the warp's direction."),
"  <h2>Hit by nobody</h2>\n"
"  <p>In the King Dedede fight, Kirby stands at the tee, nobody near him, and is thrown into the air. The hit is an old one: "
"a helper touched the spot where the ball lay after the last shot was over. The game kept that touch and pays it out "
"when you next aim. It is rare.</p>",
fig("gif/show_dedede_late.gif", "Two films side by side with the same button presses. Left, as sold, Kirby is thrown into the air in a ring of stars although nobody is near him, and near the end the life counter drops from 2 to 1. Right, with the bug fixed, he stands at the tee and can aim.",
    "The same buttons twice, on the US cart. Right: with four codes, all together, that cancel the late hit."),
"  <h2>The king who won't budge</h2>\n"
"  <p>A hit from the air pushes King Dedede back. But hit him in his very last step before the tee and he takes the damage and stays "
"where he is. A second or so later he arrives, and that ends the fight, however many lives you have left.</p>",
fig("gif/show_dedede_knock.gif", "Two films side by side with the same button presses. Kirby hits King Dedede's machine right in front of the green strip with the tee. Left, as sold, the machine stays put and the life counter goes from 1 to 0. Right, with the code, the machine is pushed back and Kirby stands ready to aim again.",
    "Left as sold, on the US cart. With <code>A86E-3D92</code> he is pushed back; that buys one more shot, no more."),
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>Gordo: <code>D3B4-34AC</code>. Wheel, all three: <code>4D2D-446C</code> <code>BC2D-44AC</code> <code>2F2D-47DC</code>. Late hit, "
"all four: <code>993A-14F3</code> <code>323A-1493</code> <code>953A-1423</code> <code>323A-17F3</code>. King Dedede: "
"<code>A86E-3D92</code>. Tried in an emulator, not with a real Game Genie. Fifteen more slips are in the "
"<a href=\"../docs/kdc_play.md\">notes</a>.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Gordo: the word <code>$6A22</code>, skipped past at <code>$829977</code>. Wheel: <code>$82D807</code> loads the old speed. Late "
"hit: <code>$879820</code>, read at <code>$81A93A</code>. No push: <code>$878B9B</code> leaves early at <code>$878BC2</code>; his arrival "
"sets the lives to 0 at <code>$8788C5</code>. The first two were run on the US and European carts, the two of the fight on the US "
"cart only. Kirby Bowl has the same code; it was not run there. Tests: <code>show_bugs_gordo.lua</code>, "
"<code>show_bugs_wheel.lua</code>, <code>show_dedede_bugs.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="dedede-unseen", cart="us", notes="kdc_hidden.md", frame=None,
     pic="show_dedede_pose.png", crop=(260, 0, 516, 256), status="New finding",
     title="The laugh King Dedede never got to have",
     summary="King Dedede has a pose that is loaded for every fight and never shown, and a whole spin that is not even loaded. Game Genie codes bring both out.",
     lede="Before the last fight King Dedede drops in, looks round, raises a hand and jumps up to fetch his machine. All that time "
          "another picture of him sits ready in memory: leaning back, mouth wide open, one arm in the air.",
     body=[
fig("show_dedede_pose.png", "The same moment of King Dedede's entrance twice. Left, he stands with one hand raised. Right, he leans back, mouth wide open, one arm up.",
    "Left as the game is; right with <code>F566-14FE</code>."),
"  <h2>The laugh</h2>\n"
"  <p>It looks like a laugh, though nobody can say what it was drawn for. Its picture is unpacked for every fight, and no "
"part of the game asks for it. One code puts it into his entrance, where he otherwise just stands for a moment.</p>",
fig("gif/show_dedede_pose.gif", "King Dedede drops onto the chequered floor, looks round, then leans back with his mouth wide open and one arm up. He jumps off the top of the screen and comes down again in his big machine.",
    "His entrance with the unused pose in it."),
"  <h2>The spin</h2>\n"
"  <p>The other one is hidden deeper. Eight pictures show him curled up like a ball, turning once round: back, side, face, other side. "
"They are packed away on their own, and the game never even unpacks them.</p>\n"
"  <p>Five codes together play them when he is beaten and thrown out of his machine. There he normally sits on the floor and shakes his "
"head. With the codes he spins instead, for about half a second, and the ending goes on as usual.</p>",
fig("gif/show_dedede_roll.gif", "King Dedede lands on the chequered floor, curls up like a ball and turns once round: back, side, face, other side. In two of the eight pictures the red wreck of his machine shows behind him. Then he sits on the floor.",
    "The spin, slowed to a quarter. The red machine that flashes up behind him comes from forcing the pictures; it is not part of the drawing."),
"  <p>What the spin was for is not known either.</p>",
"  <h2>A faster fight?</h2>\n"
"  <p>One more thing in this fight goes unused. The timer for his helpers waits 360 frames. Behind that number "
"stand seven more: 240, 180, 120, 60, 60, 30 and 10. It looks as if they were meant to come faster and faster, but the game "
"only ever reads the first (from the code).</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>The laugh: <code>F566-14FE</code>. The spin, all five: <code>D43F-3DB2</code> <code>FCB5-44FA</code> <code>D0BC-4F2A</code> "
"<code>33BC-472A</code> <code>33B8-47FA</code>. For the US and European carts. Tried in an emulator, not with a real Game Genie.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>His frame table is <code>$87EBE4</code>: the laugh is frame <code>$17</code>, the spin <code>$1B</code>–<code>$22</code>, its "
"tiles <code>$8FE6A4</code>. The loader <code>$87EB48</code> would take them, but both its callers ask for the other set. The seven spare "
"waits: <code>$87895B</code>. Kirby Bowl holds the same pictures (tiles at <code>$928B40</code>); it was not run. Filmed with "
"<code>tools/tests/show_dedede_roll.lua</code>.</p>\n"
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
"a row with Freeze on, into a warp, out of its other end, and into it again. He loses a little speed on the way round and gets it "
"back just before the warp.</p>",
fig("gif/endless_ride.gif", "Animation: Kirby with Freeze rolling into the same warp again and again on extra course 8 hole 8",
    "No code needed: Freeze comes from one of the hole's own enemies."),
"  <p>On the real game he was still at it after 20,000 frames, five and a half minutes. In the rebuilt physics everything in "
"memory is the same again every 576 frames, so it can't end.</p>",
"  <h2>Your turn</h2>\n"
"  <p>The <a href=\"../holes.html#hole=40\">hole viewer</a> plays every one of these shots, no ROM needed. "
"Open it on hole 1 of a course and you are in a round of all eight holes, with the best round's ball rolling beside yours. "
"And if you just want to get round, the <b>Easy</b> routes use shots that still work when your aim or power is a little off.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The ability in hand is <code>$D9C4</code>, kept for the next hole in <code>$DA90</code>. The rounds were found with "
"<code>tools/fewest_shots.mjs</code> and <code>tools/gold_routes.mjs</code>, and played with <code>tools/tests/route.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="tee-bonus-stage", cart="tee", notes="tee.md", frame=14,
     pic="gif/show_bonus_stage.gif", status="New finding",
     title="The bonus stage Kirby never got",
     summary="Collect four golden figures in Special Tee Shot and a bowl opens in the floor. Drop in, and you are on a small course in the dark with 60 seconds on the clock. The later games dropped it.",
     lede="On the first holes of Special Tee Shot stand little golden figures. Roll through four of them and a round bowl "
          "opens in the floor. Putt the ball into it and the screen goes black.",
     body=[
fig("gif/show_bonus_way_in.gif", "The ball rolls into a golden figure beside the tee and a round bowl opens there. A putt drops the ball into the bowl, the screen goes black, and a purple course floating in the dark appears with BONUS! and TIME: 60.",
    "The fourth figure opens the bowl. No codes: played from power-on. The film is cut between the shots."),
"  <h2>Sixty seconds</h2>\n"
"  <p>You land on a small course floating in black. Four silver figures stand on it, and the clock runs down from 60, even "
"while you aim. Take all four and a second bowl opens.</p>\n"
"  <p>Each figure takes a stroke off your score. All four and the bowl take off six. Then the ball drops into the cup of the "
"hole you came from, and that hole is done too: in our run it counted as an eagle.</p>",
fig("gif/show_bonus_stage.gif", "On a purple course floating in black, the ball collects silver figures while the clock at the top runs from 59 down to 17. A bowl then opens and the ball rolls into it.",
    "Four silver figures, then the bowl. The film is cut, so the clock jumps."),
"  <h2>Eight of them</h2>\n"
"  <p>Each of the four classes has two: odd holes lead to one, even holes to the other. In the cart they are holes 9 and 10 of a "
"class that plays only eight. Forced to start as a normal hole they end in a black screen: they have a tee but no cup.</p>",
fig("show_bonus_stages.png", "Eight small checkered courses floating in black, each with a target-shaped tee and a clock reading 59, and silver figures in seven of them",
    "Top: Beginner and Amateur. Bottom: Pro and Master. Class and hole were set by hand, so the colours may differ in real play."),
"  <h2>Thirty seconds more?</h2>\n"
"  <p>The cart also holds a sign that reads <b>+30 sec</b>, in the lettering of the \"Special!\" that pops up over the ball. Nothing we "
"found loads it. Extra time for the bonus stage is our guess. Two codes put it on screen, but add no time.</p>",
fig("gif/show_bonus_30sec.gif", "The ball rolls past a golden figure onto a flashing square, the course goes dark and \"+30 sec\" lights up above the ball in white and green letters",
    "The unused sign, shown with two codes in place of \"Special!\"."),
"  <p>Kirby Bowl and Kirby's Dream Course have no bonus stage, no bowl and no clock like this one.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>On the prototype, <code>DFB1-C408</code> makes the first figure open the bowl. On Beginner hole 1 it stands two squares from "
"the tee. For the sign use <code>A7BE-1D6D</code> and <code>6EBE-1DAD</code> together and roll over the flashing square of Beginner "
"hole 2. Tried in an emulator, not with a real Game Genie.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Figures <code>$BB</code>, bowl <code>$BA</code>; the fourth figure <code>$829E68</code>, the stage's start "
"<code>$80DDD4</code>, the list of prizes <code>$83B329</code>. With two players the fourth figure opens nothing "
"(<code>$829E6D</code>, from the code). The sign's tiles: <code>$948FC3</code>. Played with "
"<code>tools/tests/show_bonus_play.lua</code>, the eight stages with <code>tools/tests/show_bonus_stages.lua</code>.</p>\n"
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
"the menu clears the flag first, so the row never shows.</p>\n"
"  <p>The flag was meant to be won. One player who finishes a class at 11 under par or better gets it, and the menu throws "
"it away: <a href=\"tee-prizes.html\">two prizes the game takes back</a>.</p>",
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
"the class score <code>$EAB6</code> is −11 or less. The sets are picked at <code>$808E4D</code>; NORMAL is <code>$82864E</code>. "
"Checked with <code>tools/tests/ph_c855.lua</code> and <code>tools/tests/ph_trace.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="eu-50hz-ball", cart="eu", notes="kdc_regions.md", frame=None,
     pic="eu_card.png", status="New finding",
     title="Europe re-timed the game, but not the ball",
     summary="The European cart runs at 50 Hz, and its waits, dances and last fight were re-timed. The ball was not: every shot takes 1.2 times as long.",
     lede="The European cart runs at 50 Hz, not 60. It was re-timed for that in hundreds of places, but not "
          "the ball itself.",
     body=[
"  <h2>What was re-timed</h2>\n"
"  <p>The music banks are the same as the US cart's, so the game's own waits were shortened instead. The cleared-course "
"waits of 30, 60, 60 and 16 frames become 25, 50, 50 and 13: exactly 5/6. About 260 waits in the course-clear dances "
"changed, where steps of 5 frames become 4, 3, 4, 3 ... to stay on the beat. The between-holes countdown goes from 15 "
"to 11 and 90 to 60. The star rides at the start and the end of a hole got speeds ×1.2 and times ×5/6, and the King Dedede fight's waits "
"about ×0.8.</p>\n"
"  <p>Even the camera changed: it may move 5 pixels a frame instead of 4. 5 at 50 Hz is close to 4 at 60 Hz, which is "
"probably why (a guess).</p>",
"  <h2>What wasn't</h2>\n"
"  <p>The ball's per-frame physics are the US numbers. Run on the European cart, every ability gives the same numbers "
"per frame as on the US one. So in real time every shot and every ability takes 1.2 times as long there. The "
"enemies and Gordos on the holes kept their American numbers too, so they are slowed just as much.</p>",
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
"  <p>The controller pictures differ too. Europe has Kirby Bowl's coloured buttons; the US cart was the one recoloured.</p>",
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
"value by 1. On some rows, such as SHOT and STOCK, holding Y, B, A or X makes the step 10, 100, 1000 or 10000. Start leaves. In a two-player game the "
"Start must come from the player whose turn it is.</p>\n"
"  <p>Page 3 starts as a blank blue screen, because the value it writes to the screen-layer register starts at 0. Add "
"Action Replay <code>7EED3D17</code> and it shows. Two more codes, <code>0F3E-1F67</code> <code>3F3E-1FA7</code>, turn "
"the course select into the map select and sound test.</p>",
fig("gif/debug_menu.gif", "Animation: the debug menu opening during play and paging through",
    "Start during play, with the three codes: the menu's pages, then back to the hole."),
"  <h2>Settings kept in the save</h2>\n"
"  <p>A loader nothing calls reads fourteen settings from battery RAM into the menu's flags, and the menu writes them "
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
"tee. Kirby Bowl has one more that may be an older draft (?), of 2P course 1, hole 7: a Gordo on a loop of rail round the tee, and no trees.</p>",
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
"code), and the King Dedede fight's own life loss. If King Dedede himself reaches the tee, that still empties the lives and ends "
"the fight.</p>\n"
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
"<code>6D3D-CF67</code> <code>093D-CFA7</code>. From the code, a 2P give-up restarts the hole too (not run). King Dedede's "
"arrival sets the lives to 0 at <code>$8788C5</code>. Run with <code>tools/tests/pr2_retry.lua</code>; on the European "
"cart the out-of-bounds byte is the same but was not exercised.</p>\n"
"  </details>",
     ]),

dict(slug="tee-wind", cart="tee", notes="tee.md", frame=None,
     pic="show_wind_day_night.png", status="New finding",
     title="Before Kirby, there was weather",
     summary="Special Tee Shot has wind that blows the ball off the course, evenings, nights, and a cup that switches day and night. A hidden hole select lets you see it all.",
     lede="Dream Course is always calm. The game it was built from is not: in Special Tee Shot the wind can carry your ball clean off "
          "the course, the sun goes down during a round, and one cup turns day into night.",
     body=[
"  <h2>Wind 9</h2>\n"
"  <p>After the class you pick your wind: none, I, II or III, up to strength 9. It pushes the ball while it is in the air. The "
"same shot straight up that comes down beside the tee on a calm day can end out of bounds.</p>",
fig("gif/show_wind_blown_off.gif", "The same shot straight up from the first tee, side by side. With no wind the red ball comes down beside the tee. With wind 9 it drifts off the edge of the course and a sign reads OB.",
    "The same shot with no wind and with wind 9, both set by a script."),
"  <p>Playing alone, you only get this menu for classes you have already finished, so it is easy to miss. Two players also "
"get a \"?\", which changes the wind before each stroke of player 1 (from the code).</p>",
"  <h2>The other cup</h2>\n"
"  <p>Holes 6 and 7 of a round are played at sunset and hole 8 at night. But night can come early. Some holes have two cups, and the "
"game draws one of them for you. Roll the ball across the other one and the whole course goes dark. Roll back, and it is day again.</p>",
fig("gif/show_wind_day_night.gif", "The red ball rolls over a striped cup with a blue middle and the whole course turns from day to night; the middle is now yellow. A second putt over it brings the day back.",
    "Beginner hole 4, GAP. The hole was picked with a code; the putts are played."),
"  <p>By the map data 15 holes have such a pair; GAP is the one we saw switch. On the two of them that are an eighth hole it does nothing: there it is night already.</p>",
"  <h2>The hidden hole select</h2>\n"
"  <p>To look at all this without playing a whole round, there is a hole select built in. The hole intro checks a "
"switch that is off in this cart. One code turns it on: R and L then step through the holes of the class, and A plays the one you see.</p>",
fig("gif/show_wind_hole_select.gif", "The hole intro of the Beginner class stepping from hole 1, WELCOME, to hole 8, AIR CURTAIN, each with its overview",
    "The Beginner class, hole by hole, with <code>DF8D-1D08</code>."),
"  <h2>What is left of it</h2>\n"
"  <p>Kirby's Dream Course has no wind. But the number that set how hard the wind pushes is still in its list of constants, at the same "
"spot in the list, and nothing we found uses it.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>For the prototype: <code>DF8D-1D08</code> hole select, <code>6D87-3D27</code> wind menu in every class, "
"<code>DD6B-34D4</code> every hole at night. Tried in an emulator, not with a real Game Genie.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>Wind strength <code>$9F55</code> and direction <code>$9F53</code>, push <code>$80E7A0</code>, menu test "
"<code>$84BF44</code>. Cups <code>$4C</code> and <code>$4D</code>, the draw <code>$82B87E</code>, the switch to night "
"<code>$83BF13</code>. Hole select <code>$82BC70</code>, its switch <code>$82BD01</code>. The factor <code>1C00</code> stands at "
"<code>$828642</code> in the prototype and <code>$80DD0B</code> in the US cart. Run with "
"<code>tools/tests/show_wind_tee.lua</code>.</p>\n"
"  </details>",
     ]),

dict(slug="tee-prizes", cart="tee", notes="tee.md", frame=16,
     pic="gif/show_wind_extra_opens.gif", status="New finding",
     title="Two prizes the game takes back",
     summary="Play Special Tee Shot well enough and it hands you a SUPER ball, then four extra classes. It takes both away again before you see them. A few codes give them back.",
     lede="Finish the Master class in Special Tee Shot and no new class opens. Finish a class far under par and nobody says a word about it. "
          "Both times the game had a prize ready, and took it back.",
     body=[
"  <h2>Prize one: the SUPER ball</h2>\n"
"  <p>Finish a class alone at 11 under par or better and the cart makes a note of it. That note should open a hidden row in the "
"shot menu: SELECT BALL, with a SUPER ball that <a href=\"tee-super-ball.html\">stops where it lands</a>. But the menu wipes the note before "
"it looks. Change that one step and the prize is there.</p>",
fig("show_wind_super_reward.png", "The shot menu on the first tee of the Amateur class, twice. Left, as the cart is, it reads SELECT SHOT with NORMAL lit. Right, with the code, it reads SELECT BALL with SUPER lit.",
    "After a Beginner class at 23 under: left as the cart is, right with <code>C230-14D3</code>. The scores were written in by a script."),
"  <p>The words for it may be there too. Two texts in the lettering of the class-finished scene are never shown: YOU GET A, and "
"SUPER BALL. That they belong to this prize is a guess.</p>",
fig("gif/show_wind_you_get.gif", "A reconstruction: the class-finished scene at night, in front of a fairground with a roller coaster and a Ferris wheel. Letters fly in over three cartoon ball characters and read YOU GET A SUPER BALL, SCORE -24.",
    "Reconstruction, not a real screen of the game: the two lost texts put where it normally reads YOU FINISHED."),
"  <h2>Prize two: four more classes</h2>\n"
"  <p>After Master the game counts one more class as open, takes it back at once and jumps over the scene that should follow. The scene is "
"still there: GO TO NEXT CLASS, the hillside slides over to a second page, and the stop sign in front of EXTRA 1 flies off. "
"Finish that one and EXTRA 2 opens, up to EXTRA 4.</p>",
fig("gif/show_wind_extra_opens.gif", "After the Master class the words GO TO NEXT CLASS appear, the hillside menu slides over to EXTRA 1 to EXTRA 4, and the stop sign in front of EXTRA 1 flies off",
    "Opened by two codes. A script forced the end of the round, and a few other codes were on in the film."),
"  <h2>What is behind the stop signs</h2>\n"
"  <p>The new classes were never finished. Of the 32 extra holes 31 are the same one, an older "
"copy of the very first hole, WELCOME. The last is the hole of the title's demo. Perhaps "
"that is why the page was closed again; nothing in the cart says so.</p>",
"  <div class=\"try\">\n    <h3>Try it</h3>\n"
"    <p>For the prototype: <code>C230-14D3</code> gives the SUPER ball for a class at 11 under (you also need a SPECIAL, the special shot counted by the stars in the panel; a round starts with one). "
"<code>6DAC-CDB4</code> and <code>D1AC-CD24</code> together open EXTRA 1 after Master. Tried in an emulator, not with a real Game "
"Genie.</p>\n  </div>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The ball: <code>$84CA83</code> sets <code>$EAFC</code> when the score <code>$EAB6</code> (against par, less the bonus strokes) is "
"−11 or less; <code>$83E948</code> clears it. The texts: <code>$84DF9B</code>, <code>$84DFAF</code>. The classes: raised, taken back and "
"skipped at <code>$84CA9D</code>–<code>$84CAA8</code>, the scene <code>$84CAAA</code>. The odd one out is Extra.4 hole 1. Run with "
"<code>tools/tests/show_wind_tee.lua</code>.</p>\n"
"  </details>",
     ]),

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

dict(slug="from-tee-to-dream", cart="tee", notes="kdc_versions.md", frame=None,
     pic="tee_title.png", status="New finding, read from the code",
     title="From Tee Shot to Dream Course: what survived",
     summary="Between the 1992 prototype and Kirby Bowl most of the program was written again. But the ball still obeys the same laws, and on flat ground it rolls just as far.",
     lede="In 1992 it was Special Tee Shot, a golf game with a red ball. In 1994 it was Kirby Bowl, and in 1995 Kirby's Dream Course. "
          "We laid the three programs side by side to see what lived through it.",
     body=[
fig("tee_title.png", "The title screen of Special Tee Shot: the logo over a checkered course at night, with ©1992 Nintendo", "Special Tee Shot's title."),
facts(("126 of 1,517", "of the prototype's routines kept, word for word or nearly"), ("0 of 80", "holes kept"), ("0", "songs kept"),
      ("1", "sound sample kept, of 29")),
"  <h2>The ball stayed</h2>\n"
"  <p>Not one hole made it across. Menus, scores and saves were written again, and so was what most kinds of ground do. What stayed is what you feel in "
"every shot: how the ball falls, rolls and slows. Set rolling at the same speed on flat ground, it covers the same distance in both "
"games, step for step, for all 50 steps we compared.</p>\n"
"  <p>A few numbers did change. Walls throw the ball back harder now, and small hops die out sooner.</p>",
"  <h2>A bumper becomes a Gordo</h2>\n"
"  <p>Some old parts got new jobs. The prototype has round bumpers. Dream Course has none, but when a Gordo knocks Kirby away, that is "
"the old bumper's bounce: 30 of its 31 instructions are the same.</p>\n"
"  <p>Other ideas were kept and built anew, like the switch that drains the water.</p>",
fig("gif/show_gadget_water.gif", "The ball rolls over a square switch at the end of a pier. The turquoise water dissolves and leaves a dry chequered floor, and the ball rolls on across it.",
    "The water switch in 1992, on BLUE LAKE. The tee was moved for a short film."),
"  <p>And much was dropped: the <a href=\"tee-wind.html\">wind</a>, the <a href=\"tee-bonus-stage.html\">bonus stage</a>, waves, lifts, "
"flaps, and pipes that launch the ball over the sea.</p>",
fig("gif/show_gadget_launch.gif", "The ball rolls off the tee into a golden track. A green cover with a mouth closes over it, carries it along to a yellow launch pad, and lets it out. The ball is thrown over the sea towards the next block.",
    "A launcher on Amateur hole 3. Nothing like it is in the later games."),
"  <h2>Leftovers on the way</h2>\n"
"  <p>Kirby Bowl still carries the prototype's routine for drawing text and menus, fitted to its own memory, and never calls it. "
"By Dream Course it is gone.</p>\n"
"  <p>The step from Japan to the US left a mark as well. Kirby Bowl's title takes turns between a story and a demo. In the US cart the "
"story was cut out, but the game still keeps track of whose turn it is.</p>",
fig("jp_us_title.png", "Four screens: the title and the title menu of Kirby Bowl on the left, of Kirby's Dream Course on the right",
    "Kirby Bowl (left) and Kirby's Dream Course: the title, and its menu."),
"  <p>Between those two the rules and the ball are the same: no difference was found.</p>",
"  <details>\n    <summary>Where it is</summary>\n"
"    <p>The comparison is by code, not by who wrote it; 73 more routines are changed but still half the same. The bounce: "
"<code>$80AD7D</code> in the prototype, <code>$82E464</code> in Kirby Bowl, <code>$82E6B4</code> in the US cart. The unused drawer: "
"<code>$88A1C6</code>–<code>$88A6F3</code>. The story's switch: <code>$6A66</code>, its branch <code>$80F166</code>. The rolling ball was "
"traced with <code>tools/tests/ph_trace.lua</code>.</p>\n"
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
<script>try {{ const t = JSON.parse(localStorage.getItem("kdc") || "{{}}").theme; if (t) document.documentElement.dataset.theme = t; }} catch (e) {{}}
document.addEventListener("load", e => {{ const i = e.target; if (i.tagName !== "IMG" || !/\\.gif$/.test(i.src) || !matchMedia("(prefers-reduced-motion: reduce)").matches) return; const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d").drawImage(i, 0, 0); try {{ i.src = c.toDataURL(); }} catch (x) {{}} }}, true);</script>
<link rel="stylesheet" href="story.css">
<style>
""" + menu.CSS.replace("{", "{{").replace("}", "}}") + """</style>
</head>
<body>
""" + menu.menu("Stories", "../")


def words(s):
    import re
    s = re.sub(r"<details>.*?</details>", " ", s, flags=re.S)
    return len(re.sub(r"<[^>]+>", " ", html.unescape(s)).split())


def item(s):
    return (f'    <li><a href="{s["slug"]}.html"><img src="../docs/img/stories/{s["slug"]}.webp" alt="" loading="lazy"><div><small>{html.escape(CART[s["cart"]])}</small><b>{html.escape(s["title"])}</b>\n'
            f'      <span>{html.escape(s["summary"])}</span></div></a></li>')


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
        f'  <h2>Next story</h2>\n  <ul class="list" style="margin-top:12px">\n{item(STORIES[(STORIES.index(s) + 1) % len(STORIES)])}\n  </ul>\n'
        f'  <p class="meta" style="border:0;margin-top:18px"><a href="./">All {len(STORIES)} stories →</a></p>\n</main>\n</body>\n</html>\n')


def index():
    items = "\n".join(map(item, STORIES))
    desc = "Short reads on the best finds in Kirby's Dream Course, Kirby Bowl and the Special Tee Shot prototype."
    return (HEAD.format(title="Stories", site=SITE, desc=desc, ogtype="website", ogtitle=f"Stories · {SITE}",
                        url=f"{BASE}stories/", image=f"{BASE}docs/img/stories/{STORIES[0]['slug']}_og.png") +
        '<main>\n'
        f'  <p class="kicker">{SITE}</p>\n  <h1>Stories</h1>\n'
        '  <p class="lede">The best finds in the three carts and the prototype, one at a time: what is hiding there, how it '
        'was found, and how to see it yourself.</p>\n'
        '  <ul class="list">\n    <li><a href="../book/"><img src="../book/img/cover.webp" alt=""><div><small>All of it in one place</small><b>The book</b>\n'
        '      <span>Every hole with a picture, every find, everything that was cut, and what changed from cart to cart. To read here, or as a PDF to print.</span></div></a></li>\n  </ul>\n'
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
    src.save(OG / f"{s['slug']}.webp", lossless=True)   # the picture on its tile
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
                        "cart": s["cart"], "pic": f"stories/{s['slug']}.webp", "og": f"docs/img/stories/{o.name}"})
        print(f"{s['slug']}: {n} words, og {o.stat().st_size // 1024} KB")
    write(OUT / "index.html", index())
    write(OUT / "stories.json", json.dumps(listing, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
