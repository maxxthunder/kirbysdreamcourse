# New courses: 8 courses of 8 holes

One hole is one file, `courses/<course>/<hole>.json`. `tools/courses.mjs` checks, solves and draws them. It reads the US cart in `roms/`; run it with `COURSES=D:/some/scratch/folder` to try things out elsewhere.

## Making a hole

1. Sketch it on squares. Take the ground from the tested parts: `node tools/courses.mjs parts`, or one with a picture: `parts ring D:/scratch/ring.png`.
2. `node tools/courses.mjs join 1/3 --write` works out `rails` for inner corners. What still has no tile is named, with single changes that help. `--norail` also takes off outer rails that have no tile there (the ball can then fall off at that spot).
3. `node tools/courses.mjs draw 1/3 D:/scratch/1-3.png`, and **open the picture**. Purple crosses are squares without a tile. The picture holds the game's graphics: never put it in the repo.
4. `node tools/courses.mjs solve 1/3 --write` finds the fewest strokes with a plain ball and stores the route (5 to 25 seconds in the tries, up to 210 squares). `--abilities` also looks for a shorter way with abilities, and only tells it.
5. `node tools/courses.mjs check 1/3` has to say `ok`. Then read its figures (below) and change the hole until it is a good one. After any change to the ground, do 2 to 5 again.

`check 1` does a course, `check` all. `node tools/courses.mjs draw '#12' out.png` draws hole 12 of the cart (course * 8 + hole, both from 0) and `cart` gives the figures of the cart's 64: look at them to learn, do not copy them. Turned and mirrored copies are found too.

## The file

```json
{ "name": "BASIN", "title": "The Basin",
  "shape": ["1 1 1 1", "..."], "height": ["..."], "objects": ["..."], "rails": ["..."],
  "route": "67:60:6:6:0/190:52:6:7:1", "strokes": 2 }
```

`name` is up to 12 capitals, `title` is what visitors read: both our own. A row is one y, from y = 0; its squares run from x = 0 with spaces between, in hex; `.` = nothing. On the screen **+x goes down to the right and +y up to the right**, so the player looks from the corner with the largest x and the smallest y.

- `shape`: `.` no ground, `1` flat, `4` rises along +y, `6` falls along +y, `7` rises along +x, `5` falls along +x. Corners of a dip: `9 6 a` / `5 1 7` / `8 4 b`. Corners of a hill: `f 4 c` / `7 1 5` / `e 6 d`.
- `height`: 1 to 15. For a slope it is the **upper** end. Leave it out for 1 everywhere.
- `rails`: leave it out for a rail on every outer side; `join` writes it. Bits 1 2 4 8 = the -y +x +y -x side; 80 = a front cell, drawn over what is behind it.
- `route`: strokes `aim:power:side:top:fly` with `/` between.

### What stands on a square

| Code | What |
|---|---|
| `c` | the tee, exactly one |
| `40`-`52`, `57` | enemies, two at least. The last one left turns into the cup, so the player picks which. On flat ground or slopes 4 and 5 only |
| `2` `4` `5` | bumper, sand, spikes |
| `10`-`13` `14`-`17` `18`-`1b` | gentle push, arrow, dash: to -y, +x, +y, -x |
| `1c` `1d` `24`, `20`-`23` | jump strips; trampoline, flat and on slopes 4-7 |
| `28` `29`, `2a`-`2d` | fence along y, along x, and corners |
| `30` `31` `33`, `34` `36` `3a` | conveyor to -y, +x, -x; up a slope 4, 5, 7 |
| `5a` `5b` `74` `75`, `70` `71` | switch and the squares it turns; squares that always turn |
| `61`, `64`-`6f`, `5c` `5d` | water on a floor, on slopes 4-f; the switch that drains it |
| `80`-`97`, `ac`-`ae` | Gordos (spiked, cannot be beaten), Krackos |
| `b0`-`b3`, `b4`-`b7`, `b8` twice | three pairs of warps |

All codes: `docs/kdc_play.md`.

### What enemies give

| Code | Gives | Code | Gives |
|---|---|---|---|
| `40` `4a`-`4e` | nothing | `45` | Tornado |
| `41` | Stone | `46` | Wheel |
| `42` | Parasol | `47` | Spark |
| `43` | Fireball | `48` | Hi-Jump |
| `44` | Needle | `49` | Freeze |
| `4f` `52` | UFO | `57` | one at random |

`50`-`52` are `4d`-`4f` that move. All six float above the ground (one to four steps), so a rolling ball goes under them: use `40`-`4c` for enemies to be rolled into. An enemy is hit only in the middle half of its square. An ability is kept to the next hole and is empty at the start of a course, so every hole must work without one: the stored route always is a plain ball's.

## Limits (checked)

14 enemies, Gordos, Krackos and bumpers together; 8 kinds of enemy; not too much that moves; no conveyors together with water; warps in pairs; tee and everything that matters at least a third in sight.

## What the game can draw

The game has a fixed set of ground tiles, so not every shape can be drawn. Keep to these and it joins:

- **Outlines.** Any rectangle. L, T, cross, ring, zigzag and bays on any side, arms two squares wide or more; for a T with its foot to -x and a bay to +y one rail has to go (`--norail`). **H and I**, two fields with a neck in the middle, have no tiles: put the neck at one side. A diagonal edge only where x and y grow together (up and down on the screen), or single corners cut off. A one-wide bridge only along the row with the largest y or the smallest x. Islands anywhere.
- **Steps down to the front** (+x or -y): any height, with or without a rail.
- **Steps down to the back** (-x or +y): best two or four high (other heights are put together from pieces), and no rail on that edge; put a fence on the square before it.
- **Ramps** one square long for each step of height: across the whole width, or standing out from a ledge. Cut into a ledge only if it is two or more high. A block can have ramps on two sides across from each other, not on all four.
- **Slopes at the edge** often have no tile with an outer rail: keep them a square inside, or use `--norail`.
- **Leave one plain square between different markings** (sand, spikes, pushes, conveyors, fences, warps...). A patch of one kind is fine. A marking lies on flat ground unless the table names a slope.
- Keep a plain square between a trampoline and the foot of a ramp, else its rim comes out jagged. At the outer edge or under a ledge it needs a whole patch of marking in front (80) or none of it: else the backdrop shows through, which `check` reports.
- High ground hides what is behind it (-x and +y side): one square for each step of height past the first. Put the tall part at the back: small x, large y.

"Tiles that no hole of the game shows like that" is fine: they are put together from its pieces and fit to the dot.

## How the ball goes

Measured with a plain ball at full power:

- A ground shot rolls about 14.6 squares on the flat and loses 4 to 5 for each step of a ramp. Two squares of sand stop it.
- A fly shot lands after 3.7 squares and gets up a step 4 or 5 high from close by, never 6. No rail on the lip of a jump: the ball stops there.
- A trampoline gives back the height of the fall and adds none; a jump strip lifts the ball 5 steps, a dash square throws it over a gap of 5 squares to lower ground.
- An arrow turns the ball and keeps its speed: arrows at the corners of a lane send it round. A gentle push moves a crossing ball by less than a square.
- A conveyor lets go about one square past its end. It is the sure way up a slope.
- A ball in water lies there and can be played on.

## What makes the game's holes good

Measured on the cart, holes 1 to 8 of each course:

| Course | Ground squares | Slopes | Enemies in a hole (sum) | Fewest strokes | Gold at |
|---|---|---|---|---|---|
| 1 | 63-154 | 44% | 3-4 (25) | 12 | 14 |
| 2 | 49-117 | 58% | 2-4 (28) | 14 | 14 |
| 3 | 77-189 | 51% | 3-5 (30) | 17 | 17 |
| 4 | 54-161 | 58% | 3-7 (31) | 11 | 17 |
| 5 | 45-176 | 69% | 2-6 (34) | 19 | 18 |
| 6 | 74-175 | 48% | 2-10 (43) | 20 | 16 |
| 7 | 30-391 | 62% | 3-7 (36) | 21 | 14 |
| 8 | 50-310 | 60% | 3-11 (49) | 28 | 18 |

(Fewest strokes = the best routes known, with a plain ball.)

- **The ground is the puzzle.** About half of it slopes. The flat field is the exception.
- **One idea a hole**, seen at first sight: a bowl, a gutter, a block with a warp. Two or three kinds of marking, not ten.
- **The order of the enemies matters.** Any of them can become the cup, and a good hole has a better and a worse one to leave.
- **Hazards sit where a lazy shot goes**, not on the only way.
- **Later courses get harder by** more enemies, height (rises up to 14), length and narrow ground, and by needing two or three strokes where course 1 needs one. Not by hiding things.
- **Abilities** come from few enemies: 3 of 25 on course 1, 22 of 49 on course 8. The rest give nothing.

What each course has. The number is how many of its 8 holes have it, or how many enemies give it:

| Course | Hazards | Other things | Enemies that give an ability |
|---|---|---|---|
| 1 | Gordos 2, water 2, spikes 1 | bumpers 7, fences 5, pushes 4, warps 3 | Hi-Jump 2, Parasol 1 |
| 2 | sand 4, Gordos 3, Krackos 2, water 1 | bumpers 3, fences 3, pushes 2, turning 1, warps 1 | Spark, Wheel, Parasol |
| 3 | Gordos 4, sand 3, water 3, spikes 1, Kracko 1 | bumpers 4, pushes 4, fences 4, conveyors 2, trampolines 2, warps 2, turning 1 | Stone 3, Hi-Jump, Parasol, Spark, Freeze |
| 4 | Gordos 4, water 2, spikes 2, sand 1 | bumpers 7, fences 4, warps 3, pushes 2, turning 2, trampolines 1 | Needle 3, Stone 2, Tornado, Freeze |
| 5 | water 3, sand 3, Gordos 1, spikes 1, Kracko 1 | pushes 4, bumpers 3, trampolines 2, conveyors 1, warps 1, fences 1 | Tornado 3, Freeze 2, Hi-Jump 2, Needle, Parasol, Stone, Spark |
| 6 | sand 5, spikes 3, Gordos 1, Kracko 1 | pushes 5, bumpers 4, fences 4, conveyors 2, trampolines 2, warps 2, turning 1 | Fireball 4, Stone, Hi-Jump, Spark, Tornado, Needle |
| 7 | Krackos 3, water 3 | pushes 7, conveyors 3, bumpers 2, warps 2, trampolines 1, fences 1 | Spark 3, Hi-Jump 3, Parasol 2, UFO 2, Stone 2, Tornado, Needle |
| 8 | water 3, Gordos 1, spikes 1 | bumpers 6, fences 6, warps 4, pushes 4, trampolines 3, conveyors 1 | Hi-Jump 4, Stone 3, Fireball 3, Tornado 3, UFO 3, Wheel 2, Freeze 2, Spark, Needle |

### Reading the figures

| Figure | On the cart (middle hole of a course) | Think again when |
|---|---|---|
| random first strokes that fall off | 22-46% | over 70%, or under 3% on a late course |
| that hit an enemy | 4-13% | under 1%: the first stroke is guesswork |
| that drop in the cup, of 2,000 | 0 | any, from course 3 on |
| ways to the cup found (different enemy orders and routes) | 0-4 | under 2: only one way, or a very hard hole |
| likeness to another hole | up to 0.48, once 0.56 | from 0.5 it is refused. A plain small rectangle with two enemies already is: give the ground a shape |

These are hints, not marks: some of the cart's hardest holes show no way at all in the quick search. A flat field in the tries: 1 stroke, 2 ways, 0.62 like a hole of the cart, refused. The same with a bowl in the middle: 2 strokes, 6 ways.

## The eight courses

The colours and the backdrop come with the course number.

| Course | Ground, backdrop | Theme | Strokes a hole, enemies |
|---|---|---|---|
| 1 | blue; windmills in the clouds | **Up in the breeze**: wide lawns, one soft bowl, ramp or bumper each | 2, 3 |
| 2 | green; moon and stars | **Craters**: dips, rims and sand; the first Gordo | 2-3, 3-4 |
| 3 | purple; woods, a river and a waterfall | **River crossings**: ponds, causeways, the first conveyors and warps | 2-4, 3-4 |
| 4 | pink; jigsaw pieces and candy canes | **Puzzle box**: crosses, rings and bays, switches and warps | 2-4, 3-4 |
| 5 | olive; moon and stars | **Night climb**: terraces, long ramps, trampolines | 2-4, 3-4 |
| 6 | brown; cakes and ice cream | **Layer cake**: blocks on blocks, belts and spikes around them | 2-4, 3-5 |
| 7 | grey; woods, a river and a waterfall | **White water**: long gutters, narrow banks, drained lakes | 2-5, 3-5 |
| 8 | orange; blue crystals | **Crystal peaks**: high islands, thin ridges, all of it together | 3-6, 4-7 |

Give hole 1 of a course its idea at its plainest, and hole 8 all of it at once.

## All 64 on the cart

`node tools/courses.mjs build patches/kdc_new_courses.ips` makes the patch, `page` the file for the hole viewer; run both after any change to a hole. A course's gold medal is the eight stored routes together, silver 5 strokes more, bronze 12, the built-in ranking starts at silver: as far apart as in the game, whose gold is also close to the best rounds known. `tools/tests/new_courses.lua` plays a course on the cart.
