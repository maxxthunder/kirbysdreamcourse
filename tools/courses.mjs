// The new courses in courses/<1-8>/<1-8>.json: checked, solved, drawn. The rules and how a hole is written: courses/README.md. Needs the US cart in roms/ (or ROM).
//   node tools/courses.mjs check [1 | 1/3 ...]      no reason against it, no nearest tile, nothing important out of sight, the stored route drops, not like another hole;
//                                                    and figures that tell a dull hole from a good one. Exits 1 when a hole fails. No hole named = all of them
//   node tools/courses.mjs join 1/3 [--write]       finds the front cells (80 in "rails") that inner corners need, prints the rows or puts them in the file; what still has no tile, and
//                                 [--norail]        single changes that would help. --norail: outer rails that have no tile there are taken off (the ball can then fall off there)
//   node tools/courses.mjs solve 1/3 [--write]      fewest strokes with a plain ball (tools/fewest_shots.mjs, two threads, up to about half a minute a hole): its route goes in the file;
//                                 [--abilities]     then looks for a shorter one that uses abilities (told, not stored)
//   node tools/courses.mjs draw 1/3 out.png         the hole in the cart's own tiles and its course's colours, with codes on what stands there, the route and the cells numbered
//                                                    (a hole of the cart: draw #12). The picture holds the game's graphics: scratch only, never in the repo
//   node tools/courses.mjs parts [name] [out.png]   the tested parts to build from, as rows to copy; with a name just that one
//   node tools/courses.mjs cart                     the same figures for the cart's own 64 holes, to compare with
//   node tools/courses.mjs build out.ips            all 64 on the cart: the patch (.sfc = the patched ROM). The first eight courses, their medal limits and built-in rankings, and
//                                                    NEW HOLES in the title menu for the one-player game; the extra and two-player courses stay. What it wrote is checked byte by byte
//   node tools/courses.mjs routes 3                 a course's routes the way tools/tests/new_courses.lua, which plays it on the cart, wants them
//   node tools/courses.mjs page                     docs/js/newcourses.js, the same holes for the hole viewer
//   node tools/courses.mjs test                     the check of this tool: every part joins, copies of holes are refused, a bad route is refused. About a minute
// COURSES = another folder than courses/ (for tries).
import fs from "fs";
import zlib from "zlib";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { Worker } from "worker_threads";
import { design, patch, apply } from "./make_hole.mjs";
import { random } from "./ability.mjs";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), require = createRequire(import.meta.url), B = require("../docs/js/ballsim.js");
// the hole writer, with the parts of its drawing geometry it keeps to itself
const src = fs.readFileSync(at("docs/js/holewrite.js"), "utf8"), HW = {}; { const w = {}, s = src.replace("const api = {", "const api = { SH, TOP, size, paint,"); if (s === src) throw new Error("holewrite.js: its list of functions looks different"); new Function("window", "module", s)(w); Object.assign(HW, w.HoleWrite); }
const rom = new Uint8Array(fs.readFileSync(process.env.ROM || at("roms/Kirby's Dream Course (USA).sfc"))), DIR = process.env.COURSES || at("courses");
const SHOTS = 2000, ALIKE = 0.5, HIDDEN = 0.35;      // first strokes tried; from which likeness a hole is refused (see `test`); least part of an important square to be seen
const hex = c => c.toString(16), hx = c => hex(c).padStart(2, "0"), foe = c => c >= 0x40 && c < 0x53 || c === 0x57;
const thing = c => foe(c) || c === 2 || c === 0xC || c >= 0x80 && c < 0xBA && !(c >= 0x98 && c < 0xA3);

// ---- parts: small pieces of ground and what lies on it that the game has tiles for. No height = 1 everywhere, no rails = make_hole's own. `test` builds each one
export const PARTS = {}, part = (name, about, shape, height, objects, rails) => { PARTS[name] = { name, about, shape, height, objects, rails }; };
const box = (w, d, c = 1) => Array(d).fill(Array(w).fill(c).join(" ")), r = (...rows) => rows;
// outlines
part("ell", "L with the bend to the front or the back: needs nothing", r("1 1 1 . . .", "1 1 1 . . .", "1 1 1 1 1 1", "1 1 1 1 1 1"));
part("ell-right", "L whose gap is to the right on the screen: the arm along +x is a front cell (80) all the way", r("1 1 1 1 1", "1 1 1 1 1", "1 1 . . .", "1 1 . . ."), 0, 0, r("9 1 81 81 83", "8 0 84 84 86", "8 2 . . .", "c 6 . . ."));
part("ell-left", "L whose gap is to the left", r(". . . 1 1", ". . . 1 1", "1 1 1 1 1", "1 1 1 1 1"), 0, 0, r(". . . 89 83", ". . . 88 82", "9 1 1 80 82", "c 4 4 84 86"));
part("tee", "T", r("1 1 1 1 1 1", "1 1 1 1 1 1", ". . 1 1 . .", ". . 1 1 . ."), 0, 0, r("9 1 1 1 81 83", "c 4 0 0 84 86", ". . 8 2 . .", ". . c 6 . ."));
part("plus", "cross", r(". . 1 1 . .", ". . 1 1 . .", "1 1 1 1 1 1", "1 1 1 1 1 1", ". . 1 1 . .", ". . 1 1 . ."));
part("ring", "a hole in the middle, at least two squares of ground all round", r("1 1 1 1 1 1 1", "1 1 1 1 1 1 1", "1 1 . . . 1 1", "1 1 . . . 1 1", "1 1 . . . 1 1", "1 1 1 1 1 1 1", "1 1 1 1 1 1 1"));
part("zed", "the other way round: only where the fields share one row of squares, with no neck between", r(". . . 1 1 1", ". . . 1 1 1", ". . . 1 1 1", "1 1 1 1 . .", "1 1 1 1 . .", "1 1 1 1 . ."));
// H and I, with the neck in the middle, have no tiles whatever the sizes; with the neck at one side they are cee or you
part("cee", "a bay to +x", r("1 1 1 1", "1 1 1 1", "1 1 . .", "1 1 . .", "1 1 1 1", "1 1 1 1"));
part("cee-left", "a bay to -x", r("1 1 1 1", "1 1 1 1", ". . 1 1", ". . 1 1", "1 1 1 1", "1 1 1 1"));
part("you-back", "a bay to +y", r("1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 . . 1 1", "1 1 . . 1 1"));
part("tee-up", "T, its foot to -y", r(". . 1 1 . .", ". . 1 1 . .", "1 1 1 1 1 1", "1 1 1 1 1 1"));
part("tee-right", "T, its foot to +x", r("1 1 . .", "1 1 . .", "1 1 1 1", "1 1 1 1", "1 1 . .", "1 1 . ."));
part("tee-left", "T, its foot to -x", r(". . 1 1", ". . 1 1", "1 1 1 1", "1 1 1 1", ". . 1 1", ". . 1 1"));
part("you", "a bay to -y", r("1 1 . . 1 1", "1 1 . . 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1"));
part("zigzag", "fields shifted by two, going down the screen: as many as you like", r("1 1 1 1 . . .", "1 1 1 1 . . .", ". . 1 1 1 1 .", ". . 1 1 1 1 .", ". . . . 1 1 1", ". . . . 1 1 1"));
part("cut-corners", "single corners off a field: all four, for one square each", r(". 1 1 1 1 .", "1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1", ". 1 1 1 1 ."));
part("ess", "two fields joined by a neck, going down the screen: needs nothing", r("1 1 1 1 1 . . .", "1 1 1 1 1 . . .", ". . . 1 1 . . .", ". . . 1 1 . . .", ". . . 1 1 1 1 1", ". . . 1 1 1 1 1"));
part("stairs", "an outline in steps, x and y growing together: any length, one square a step or more. The other diagonal has no tiles", r("1 1 . . . .", "1 1 1 . . .", ". 1 1 1 . .", ". . 1 1 1 .", ". . . 1 1 1"));
part("bridge-x", "a narrow way between two fields, along the row with the largest y (in the middle it has to be two wide)", r("1 1 1 . . . 1 1 1", "1 1 1 . . . 1 1 1", "1 1 1 1 1 1 1 1 1"));
part("bridge-y", "the same along y, at the smallest x", r("1 1 1", "1 1 1", "1 . .", "1 . .", "1 1 1", "1 1 1"));
part("islands", "ground across a gap, on other heights: any size of gap", r("1 1 1 . . 1 1 1", "1 1 1 . . 1 1 1", "1 1 1 . . 1 1 1", ". . . . . . . .", ". . . . . . . .", "1 1 1 . . 1 1 1", "1 1 1 . . 1 1 1"), r("3 3 3 . . 1 1 1", "3 3 3 . . 1 1 1", "3 3 3 . . 1 1 1", ". . . . . . . .", ". . . . . . . .", "4 4 4 . . 2 2 2", "4 4 4 . . 2 2 2"));
// heights
part("ledges", "steps down to the front (+x or -y): any height, with or without a rail (bits 2 and 1)", box(6, 4), r("1 1 1 1 1 1", "3 3 3 2 2 1", "3 3 3 2 2 1", "3 3 3 2 2 1"), 0, r("1 1 1 1 1 3", "9 1 3 0 2 2", "8 0 2 0 2 2", "c 4 6 4 6 6"));
part("back-ledges", "steps down to the back (-x or +y): two or four high; one or three high is drawn from pieces that fit but no hole shows. Never a rail on such an edge (put a fence on the square before it), nor on the side of the square where it ends", box(6, 4), r("1 1 1 3 3 3", "1 1 1 3 3 3", "1 1 1 3 3 3", "1 1 1 1 1 1"), 0, r("9 1 1 1 1 3", "8 . . . . 2", "8 . . . . .", "c 4 4 4 4 6"));
part("block", "a raised block on a field, two high. It hides one square behind it for each step of height past the first", box(7, 7), r("1 1 1 1 1 1 1", "1 1 1 1 1 1 1", "1 1 3 3 3 1 1", "1 1 3 3 3 1 1", "1 1 3 3 3 1 1", "1 1 1 1 1 1 1", "1 1 1 1 1 1 1"));
part("pit", "a sunken floor two deep", box(7, 7), r("3 3 3 3 3 3 3", "3 3 3 3 3 3 3", "3 3 1 1 1 3 3", "3 3 1 1 1 3 3", "3 3 1 1 1 3 3", "3 3 3 3 3 3 3", "3 3 3 3 3 3 3"));
part("ramp-y", "up along +y (shape 4: its height is its upper end), then down again (6)", r("1 1 1", "4 4 4", "4 4 4", "1 1 1", "6 6 6", "6 6 6", "1 1 1"), r("1 1 1", "2 2 2", "3 3 3", "3 3 3", "3 3 3", "2 2 2", "1 1 1"));
part("ramp-x", "up along +x (7), then down (5)", box(1, 3, "1 7 7 1 5 5 1"), box(1, 3, "1 2 3 3 3 2 1"));
part("ramp-to-ledge", "a ledge with one way up: the slope stands out from the ledge, for any height", r("1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 4 4 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1"), r("1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 2 2 1 1", "2 2 2 2 2 2", "2 2 2 2 2 2"));
part("ramps-two", "a block with a way up on two sides across from each other. All four sides at once have no tiles. No outer rail this near", box(8, 8).map((t, y) => y === 3 || y === 4 ? "1 7 1 1 1 1 5 1" : t), box(8, 8).map((t, y) => y === 3 || y === 4 ? "1 2 2 2 2 2 2 1" : y === 2 || y === 5 ? "1 1 2 2 2 2 1 1" : t), 0, box(8, 8, "."));
part("ramp-in-ledge", "the slope cut into the ledge: only two or more high", box(6, 6).map((t, y) => y === 2 || y === 3 ? "1 1 4 4 1 1" : t), r("1 1 1 1 1 1", "1 1 1 1 1 1", "3 3 2 2 3 3", "3 3 3 3 3 3", "3 3 3 3 3 3", "3 3 3 3 3 3"));
part("hill", "a flat top with slopes all round", r("1 1 1 1 1 1", "1 f 4 4 c 1", "1 7 1 1 5 1", "1 7 1 1 5 1", "1 e 6 6 d 1", "1 1 1 1 1 1"), r("1 1 1 1 1 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 1 1 1 1 1"));
part("hill-round", "the same with the other corners", r("1 1 1 1 1 1", "1 17 4 4 14 1", "1 7 1 1 5 1", "1 7 1 1 5 1", "1 16 6 6 15 1", "1 1 1 1 1 1"), r("1 1 1 1 1 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 2 2 2 2 1", "1 1 1 1 1 1"));
part("bowl", "a dip with slopes all round", r("1 1 1 1 1 1", "1 9 6 6 a 1", "1 5 1 1 7 1", "1 5 1 1 7 1", "1 8 4 4 b 1", "1 1 1 1 1 1"), r("2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 1 1 2 2", "2 2 1 1 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2"));
part("bowl-round", "the same with the other corners", r("1 1 1 1 1 1", "1 11 6 6 12 1", "1 5 1 1 7 1", "1 5 1 1 7 1", "1 10 4 4 13 1", "1 1 1 1 1 1"), r("2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 1 1 2 2", "2 2 1 1 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2"));
part("channel-y", "a gutter that keeps the ball in line, along y", box(5, 5, 0).map(() => "1 5 1 7 1"), box(5, 5, 0).map(() => "2 2 1 2 2"));
part("channel-x", "the same along x", r("1 1 1 1 1", "6 6 6 6 6", "1 1 1 1 1", "4 4 4 4 4", "1 1 1 1 1"), r("2 2 2 2 2", "2 2 2 2 2", "1 1 1 1 1", "2 2 2 2 2", "2 2 2 2 2"));
part("ridge", "a hump along y: the ball rolls off to the sides", box(5, 5, 0).map(() => "1 7 1 5 1"), box(5, 5, 0).map(() => "1 2 2 2 1"));
part("diagonal-bowl", "a bowl with cut corners: 10-13 one corner low, 14-17 one corner high. No outer rail beside a slope", r("1 1 11 6 6 12 1 1", "1 11 15 1 1 16 12 1", "11 15 1 1 1 1 16 12", "5 1 1 1 1 1 1 7", "10 14 1 1 1 1 17 13", "1 10 14 1 1 17 13 1", "1 1 10 4 4 13 1 1"), r("2 2 2 2 2 2 2 2", "2 2 2 1 1 2 2 2", "2 2 1 1 1 1 2 2", "2 1 1 1 1 1 1 2", "2 2 1 1 1 1 2 2", "2 2 2 1 1 2 2 2", "2 2 2 2 2 2 2 2"), 0, box(8, 7, "."));
// what lies on it
part("sand", "4 on flat ground, any patch: stops the ball", box(5, 4), 0, r(". . . . .", ". 4 4 4 .", ". 4 4 . .", ". . . . ."));
part("spikes", "5 on flat ground, any patch", box(5, 4), 0, r(". . . . .", ". 5 5 5 .", ". 5 5 5 .", ". . . . ."));
part("fence", "28 along y, 29 along x, 2a-2d the corners of a pen: the ball bounces off, on both sides", box(6, 6), 0, r(". . . . . .", ". 2c 29 29 2b .", ". 28 . . 28 .", ". 28 . . 28 .", ". 2d 29 29 2a .", ". . . . . ."));
part("water", "a pond: 61 on the floor, 64-6b on its own slope each (6-pack 9 6 a / 5 1 7 / 8 4 b). Not together with conveyors", r("1 1 1 1 1 1", "1 9 6 6 a 1", "1 5 1 1 7 1", "1 8 4 4 b 1", "1 1 1 1 1 1"), r("2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 1 1 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2"), r(". . . . . .", ". 69 66 66 6a .", ". 65 61 61 67 .", ". 68 64 64 6b .", ". . . . . ."));
part("water-island", "a pond round an island: the island's slopes are 64-67 on 4-7 and 6c-6f on c-f", r("1 1 1 1 1 1 1 1 1", "1 9 6 6 6 6 6 a 1", "1 5 1 1 1 1 1 7 1", "1 5 1 f 4 c 1 7 1", "1 5 1 7 1 5 1 7 1", "1 5 1 e 6 d 1 7 1", "1 5 1 1 1 1 1 7 1", "1 8 4 4 4 4 4 b 1", "1 1 1 1 1 1 1 1 1"), r("2 2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2 2", "2 2 1 1 1 1 1 2 2", "2 2 1 2 2 2 1 2 2", "2 2 1 2 2 2 1 2 2", "2 2 1 2 2 2 1 2 2", "2 2 1 1 1 1 1 2 2", "2 2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2 2"), r(". . . . . . . . .", ". 69 66 66 66 66 66 6a .", ". 65 61 61 61 61 61 67 .", ". 65 61 6f 64 6c 61 67 .", ". 65 61 67 . 65 61 67 .", ". 65 61 6e 66 6d 61 67 .", ". 65 61 61 61 61 61 67 .", ". 68 64 64 64 64 64 6b .", ". . . . . . . . ."));
part("conveyors", "30 to -y, 31 to +x, 33 to -x, on flat ground, any patch, not next to an outer rail. 32 (to +y) has tiles in a few places only: use 33 or a turn of the hole", box(8, 7), 0, r(". . . . . . . .", ". 30 30 . . 30 30 .", ". 30 30 . . 30 30 .", ". . . . . . . .", ". 31 31 31 31 31 31 .", ". 33 33 33 33 33 33 .", ". . . . . . . ."));
part("conveyor-up", "a conveyor up a slope: 34 on 4", r("1 1 1 1 1", "4 4 4 4 4", "4 4 4 4 4", "1 1 1 1 1", "1 1 1 1 1"), r("1 1 1 1 1", "2 2 2 2 2", "3 3 3 3 3", "3 3 3 3 3", "3 3 3 3 3"), r(". . . . .", ". 34 34 34 .", ". 34 34 34 .", ". . . . .", ". . . . ."), box(5, 5, "."));
part("conveyor-up-x", "3a on 7 and 36 on 5, both up. 37 (on 5, down) and 38 (on 6) have tiles in a few places only", box(1, 5, "1 7 7 1 1 5 5 1"), box(1, 5, "1 2 3 3 3 3 2 1"), r(". . . . . . . .", ". 3a 3a . . 36 36 .", ". 3a 3a . . 36 36 .", ". 3a 3a . . 36 36 .", ". . . . . . . ."), box(8, 5, "."));
part("pushes", "gentle push 10-13, arrow 14-17, dash 18-1b: to -y, +x, +y, -x in that order. Pushes of two kinds do not touch", box(8, 7), 0, r("10 10 . 11 11 . 12 12", "10 10 . 11 11 . 12 12", ". . . . . . . .", "13 13 . 14 15 16 17 .", "13 13 . . . . . .", ". . . . . . . .", "18 19 1a 1b . . . ."));
part("jumps", "jump strips 1c (across x) and 1d (across y), trampoline 24 on flat ground", box(5, 5), 0, r(". . . . .", ". 1c . 1d .", ". . . . .", ". 24 24 24 .", ". 24 24 24 ."));
part("trampoline-y", "trampolines on slopes: 20 on 4, 22 on 6", r("1 1 1 1", "4 4 4 4", "1 1 1 1", "6 6 6 6", "1 1 1 1"), r("1 1 1 1", "2 2 2 2", "2 2 2 2", "2 2 2 2", "1 1 1 1"), r(". . . .", ". 20 20 .", ". . . .", ". 22 22 .", ". . . ."), box(4, 5, "."));
part("trampoline-x", "23 on 7, 21 on 5", box(1, 5, "1 7 7 1 1 5 5 1"), box(1, 5, "1 2 3 3 3 3 2 1"), r(". . . . . . . .", ". 23 23 . . 21 21 .", ". 23 23 . . 21 21 .", ". 23 23 . . 21 21 .", ". . . . . . . ."), box(8, 5, "."));
part("turning", "turning squares: 74 and 75 with a switch (5a: they start still, 5b: they start turning), 70 and 71 always turn", box(5, 4), 0, r(". . . . .", ". 74 75 . 5a", ". 74 75 . .", ". . . . ."));
part("warps", "two ends of a pair: b0-b3 one pair, b4-b7 another (+0 throws the ball to -y, +1 +x, +2 +y, +3 -x), b8 twice a third", box(5, 4), 0, r("b2 . . . b5", ". . . . .", ". . b8 . .", "b7 . b8 . b0"));
part("water-switch", "5c on flat ground: rolled over, it drains the water; 5d: the hole starts dry", box(3, 3), 0, r(". . .", ". 5c .", ". . ."));

// ---- front cells. Where the ground has an inner corner to the left or right of the screen, or stands before other ground, two of its pieces meet in one tile, and the game
// has none that shows both. It draws the nearer one in its other layer, over everything (bit 80 of "rails"); so what is nearer still, and would be drawn over, has to go there too
const faces = D => { const z = HW.size(D), at = f => HW.paint(D, f, z), back = at(k => !(D.E[k] & 128)), all = at(() => true); at(k => D.E[k] & 128).forEach((v, i) => { if (v) back[i] = v; }); return [back, all]; };   // what each dot of the picture shows, and what it should
export const covered = D => { const [is, want] = faces(D), out = new Set(); is.forEach((v, i) => { if (v !== want[i]) out.add((want[i] - 1) / 3 | 0); }); return [...out]; };
export function join(D, book) {
  const { w, d } = D, near = E => HW.maps({ ...D, E }, book).missing, depth = k => k % w - (k / w | 0); let E = D.E.map(e => e & 127), miss = near(E), best = [miss, E];
  const put = (E, list) => { E = [...E]; for (let l = list; l.length; l = covered({ ...D, E })) for (const k of l) E[k] |= 128; return E; };       // these squares in front, and all they would be drawn over
  if (D.E.some(e => e & 128) && !covered(D).length) { const m = near(D.E); if (m.length < miss.length) best = [m, [...D.E]]; }
  while (miss.length) { const l = miss.filter(m => m[0].length > 1).map(([c]) => c.reduce((p, k) => depth(k) > depth(p) ? k : p)).filter(k => !(E[k] & 128)); if (!l.length) break; E = put(E, l); miss = near(E); if (miss.length < best[0].length) best = [miss, E]; }
  for (let go = 1, tries = 60; go && best[0].length;) { go = 0;                 // a rail or a wall may still be cut where the two layers meet: move that line further back
    const next = new Set(best[0].flatMap(m => m[0]).flatMap(k => [k, k % w ? k - 1 : k, k + w < w * d ? k + w : k, k % w < w - 1 ? k + 1 : k, k >= w ? k - w : k]));
    for (const k of next) if (D.S[k] && !(best[1][k] & 128) && tries-- > 0) { const F = put(best[1], [k]), m = near(F); if (m.length < best[0].length) { best = [m, F]; go = 1; break; } } }
  return { E: best[1], near: best[0] };
}
// what one change to a square without a tile would do: [squares still wrong, the change], the best first
export function hints(D, book, most = 8) {
  const out = [], wrong = m => new Set(m.flatMap(q => q[0])).size, near = HW.maps(D, book).missing, cells = [...new Set(near.flatMap(m => m[0]))].slice(0, 10), was = wrong(near), name = k => `${k % D.w},${k / D.w | 0}`;
  const tryit = (k, to, text) => { const C = { ...D, S: [...D.S], O: [...D.O], H: [...D.H], E: [...D.E] }; for (const l in to) C[l][k] = to[l]; const n = wrong(HW.maps(C, book).missing); if (n < was) out.push([n, `${name(k)} ${text}`]); };
  for (const k of cells) { for (const [b, t] of [[1, "-y"], [2, "+x"], [4, "+y"], [8, "-x"]]) if (D.E[k] & b) tryit(k, { E: D.E[k] & ~b }, `no rail on its ${t} side`); if (D.O[k] && !thing(D.O[k])) tryit(k, { O: 0 }, "nothing on it");
    for (let h = Math.max(0, D.H[k] - 1); h <= D.H[k] + 1; h++) for (let s = 1; s < 24; s++) if (s !== 3 && !(s === D.S[k] && h === D.H[k])) tryit(k, { S: s, H: h }, `shape ${hex(s)} height ${hex(h)}`); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, most);
}
// `join`, and if wanted without the rails that have no tile there: { E, near, off: rails taken off }
function fit(D, book, norail) { const r = { ...join(D, book), off: 0 }, { w } = D, near = E => HW.maps({ ...D, E }, book).missing, wrong = m => new Set(m.flatMap(q => q[0])).size; r.E = [...r.E];
  while (norail && r.near.length) { let best = [wrong(r.near)];                // one rail, or all along a slope: a rail cannot begin where a slope does
    for (const k of new Set(r.near.flatMap(m => m[0]))) for (const [b, step] of [[1, 1], [4, 1], [2, w], [8, w]]) if (r.E[k] & b) { const run = [k]; for (const s of [step, -step]) for (let c = k + s; D.S[k] > 1 && D.S[c] > 1 && r.E[c] & b && (step === w || (c / w | 0) === (k / w | 0)); c += s) run.push(c);
      for (const l of [[k], run]) { const E = [...r.E]; for (const c of l) E[c] &= ~b; const n = wrong(near(E)); if (n < best[0]) best = [n, E, l.length]; } }
    if (!best[1]) break; r.E = best[1]; r.off += best[2]; r.near = near(r.E); }
  return r; }
const rows = (E, w) => Array.from({ length: E.length / w }, (_, y) => E.slice(y * w, y * w + w).map(e => e ? hex(e) : ".").join(" "));

// ---- likeness: squares with the same corners and heights and the same things on them, one hole laid over the other in all eight ways, against all squares of both
const kind = c => foe(c) ? "e" : c >= 0x28 && c < 0x2E ? "f" : c >= 0x80 && c < 0xA3 ? "g" : c >= 0xAC && c < 0xAF ? "k" : c >= 0xB0 && c < 0xBA ? "w" : c >= 0x60 && c < 0x70 ? "~" : c >= 0x30 && c < 0x3C ? "c" : c >= 0x10 && c < 0x1C ? "p" : c >= 0x20 && c < 0x25 ? "t" : c >= 0x70 && c < 0x7C ? "r" : c ? String(c) : "";
function views(D) {
  const cells = []; let lo = 99; for (let k = 0; k < D.w * D.d; k++) if (D.S[k]) { cells.push([k % D.w, k / D.w | 0, HW.SH[D.S[k]].map(v => v + D.H[k]), kind(D.O[k])]); lo = Math.min(lo, D.H[k]); }
  return Array.from({ length: 8 }, (_, g) => { const c = cells.map(([x, y, q, o]) => { if (g & 1) { x = -x; q = [q[1], q[0], q[3], q[2]]; } if (g & 2) { y = -y; q = [q[2], q[3], q[0], q[1]]; } if (g & 4) { [x, y] = [y, x]; q = [q[0], q[2], q[1], q[3]]; } return [x, y, q[0], q.map(v => v - q[0]).join(), o]; });
    const x0 = Math.min(...c.map(v => v[0])), y0 = Math.min(...c.map(v => v[1])), w = Math.max(...c.map(v => v[0])) - x0 + 1, d = Math.max(...c.map(v => v[1])) - y0 + 1, m = new Map(); for (const [x, y, ...r] of c) m.set((x - x0) * 200 + y - y0, r);
    return { w, d, m }; });
}
function alike(P, Q) {                        // two results of views(): 0 to 1
  let best = 0; const a = P[0], na = a.m.size, nb = Q[0].m.size; if (Math.min(na, nb) < Math.max(na, nb) * 0.4) return 0;
  for (const b of Q) { const X = b.w - a.w, Y = b.d - a.d; for (let u = Math.min(0, X) - 1; u <= Math.max(0, X) + 1; u++) for (let v = Math.min(0, Y) - 1; v <= Math.max(0, Y) + 1; v++) { const by = {}; let both = 0, things = 0;
    for (const [k, p] of a.m) { const q = b.m.get(k + u * 200 + v); if (!q) { things += p[2] ? 3 : 0; continue; } both++; const t = p[2] || q[2] ? 3 : 0; things += t; if (p[1] === q[1]) { const h = p[0] - q[0]; by[h] = (by[h] || 0) + 1 + (t && p[2] === q[2] ? t : 0); } }   // what stands there counts as three more
    best = Math.max(best, Math.max(0, ...Object.values(by)) / (na + nb - both + things)); } }
  return best;
}

// ---- playing
const TEE = [[0, 0xC00], [2, 0x7B0]];         // the friction the aiming guide can leave before a stroke, after flat ground and after a slope
function play(sim, v, [i, f] = TEE[0], path) {
  sim.launch({ aim: v[0], power: v[1], spin: [v[2], v[3]], fly: !!v[4] }); const m = sim.ram; m[0x6A72] = i; m[0xDA3A] = f & 255; m[0xDA3B] = f >> 8;
  let s; for (let n = 0; n < 3000; n++) { s = sim.step(); if (path) path.push([s.x, s.y, s.z]); if (s.end) return s; } return { ...s, end: "never" };
}
const cupOf = sim => { for (let i = 0; i < sim.width * sim.depth; i++) if (sim.ram[0x8390 + i] === 8) return i; return -1; };
const strokes = r => r ? r.split("/").map(t => t.split(":").map(Number)) : [];
function replay(sim, route, path) {           // [] = drops in the cup on the last stroke, whatever the guide leaves; or what is wrong
  const out = []; for (const [v, t] of [...strokes(route).entries()]) if (!(t.length === 5 && t.every(Number.isInteger) && t[0] >= 0 && t[0] < 360 && t[1] > 0 && t[1] < 64 && t[2] >= 0 && t[2] < 13 && t[3] >= 0 && t[3] < 13 && (t[4] === 0 && t[3] === 6 || t[4] === 1))) return [`stroke ${v + 1} (${t.join(":")}) cannot be played: aim 0-359, power 1-63, spins 0-12, top spin 6 on a ground shot, fly 0 or 1`];
  for (const f of TEE) { sim.reset(); strokes(route).forEach((v, i, all) => { const s = play(sim, v, f, f === TEE[0] && path), last = i === all.length - 1;
    if (sim.events.some(e => e.moving != null)) out.push(`stroke ${i + 1} crosses a moving Gordo or lightning: it may miss on the cart`);
    if (last ? s.end !== "cup" : s.end !== "stopped") out.push(`stroke ${i + 1} ends "${s.end}" at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}${f === TEE[0] ? "" : " (after the aiming guide ran over a slope)"}`); }); if (out.length) break; }
  return out;
}
const shot = r => { const fly = r(2); return [r(360), 1 + r(63), r(2) ? 6 : r(13), fly && r(2) ? r(13) : 6, fly]; };
function figures(sim, most) {                 // random first strokes, and a quick look for different ways to the cup in up to `most` strokes
  const r = random(77), W = sim.width, n = { off: 0, hurt: 0, hit: 0, ace: 0, never: 0 }; sim.reset(); const tee = sim.keep(), ways = new Map(); let places = [];
  const go = (p, v) => { sim.back(p.kept); const s = play(sim, v), E = sim.events; if (E.some(e => e.moving != null) || s.end === "never") { if (!p.how.length && s.end === "never") n.never++; return; }
    const how = [...p.how, ...E.filter(e => e.enemy != null || e.warp != null || e.switch != null).map(e => e.warp != null ? "warp" : e.switch != null ? "switch" : e.enemy)], c = cupOf(sim), goal = c >= 0 ? [c] : [...sim.foes];
    const far = Math.min(...goal.map(c => Math.hypot(c % W + 0.5 - s.x, (c / W | 0) + 0.5 - s.y)));
    return { s, E, q: { kept: null, from: p, v, how, n: p.n + 1, score: sim.foes.size + far / 100, key: how.join() + "," + (s.x | 0) + "," + (s.y | 0) } }; };
  const root = { kept: tee, how: [], n: 0 }, end = q => { const k = [...new Set(q.how)].join(" "); if (!ways.has(k)) ways.set(k, q.n); };
  const pick = all => { const seen = new Map(), out = []; for (const q of all.sort((a, b) => a.score - b.score)) { const g = q.how.join(), c = seen.get(g) || 0; if (c < 3 && !out.some(o => o.key === q.key)) { seen.set(g, c + 1); out.push(q); } if (out.length === 14) break; }   // the best places, of each order of enemies three at most
    for (const q of out) { sim.back(q.from.kept); play(sim, q.v); q.kept = sim.keep(); } return out; };
  let all = []; for (let i = 0; i < SHOTS; i++) { const o = go(root, shot(r)); if (!o) continue; const { s, E, q } = o; if (s.end === "out" || s.end === "fell") n.off++; if (E.some(e => e.spikes != null || e.gordo != null || e.kracko != null || e.water != null)) n.hurt++; if (E.some(e => e.enemy != null)) n.hit++;
    if (s.end === "cup") { n.ace++; end(q); } else if (s.end === "stopped") all.push(q); }
  for (let k = 2; k <= most; k++) { places = pick(all); all = []; for (const p of places) for (let i = 0; i < 350; i++) { const o = go(p, shot(r)); if (!o) continue; if (o.s.end === "cup") end(o.q); else if (o.s.end === "stopped") all.push(o.q); } }
  return { ...n, ways };
}

// ---- what can be seen: for each square the part of its top that nothing stands in front of
function seen(D) {
  const got = new Array(D.w * D.d).fill(0); faces(D)[0].forEach(v => { if (v && (v - 1) % 3 === 0) got[(v - 1) / 3]++; });
  return got.map((g, k) => D.S[k] ? g / Math.max(1, HW.TOP[D.S[k]].reduce((t, [p, q]) => t + q - p, 0)) : 1);
}

// dots of the ground that no tile covers, by square: the backdrop would show through there
function gaps(D, book) {
  const { layers } = HW.maps(D, book), [s, e, p, a, b] = layers.map(l => Array.from({ length: l.length / 2 }, (_, i) => l[2 * i] | l[2 * i + 1] << 8)), z = HW.size(D), W = z.cols * 8, got = new Uint8Array(W * z.rows * 8), n = {};
  for (const map of [a, b]) for (let r = 0; r < z.rows; r++) if (s[r] !== 0xFFFF) for (let c = s[r]; c <= e[r]; c++) { const v = map[p[r] + c - s[r]], t = v && book.px(v); if (t) for (let i = 0; i < 64; i++) if (t[i] !== "a") got[(r * 8 + (i >> 3)) * W + c * 8 + (i & 7)] = 1; }
  faces(D)[1].forEach((v, i) => { if (v && !got[i]) { const k = (v - 1) / 3 | 0, t = `${k % D.w},${k / D.w | 0}`; n[t] = (n[t] || 0) + 1; } }); return Object.keys(n);
}

// ---- a picture
const FONT = "75557 26227 71747 71717 55711 74717 74757 71111 75757 75717 25755 65656 34443 65556 74647 74644".split(" ");      // 3 x 5 dots a digit, a row a number
function png(w, h, px) {
  const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }, u = v => Buffer.from([v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255]);
  const chunk = (t, b) => { const q = Buffer.concat([Buffer.from(t), b]); return Buffer.concat([u(b.length), q, u(crc(q))]); }, raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) px.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", Buffer.concat([u(w), u(h), Buffer.from([8, 2, 0, 0, 0])])), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const COLOURS = [[0x27, 0, 8], [0x32, 0x10, 13], [0x51, 0x2A, 8], [0x61, 0x3A, 9], [0x72, 0x4C, 13]], PAL = 0x18 * 0x8000 + 0x5F64;   // $80D8ED: first colour, where in the course's $120 bytes, how many
function draw(D, course, book, file, paths = []) {
  const { layers, missing } = HW.maps(D, book), [s, e, p, a, b] = layers.map(l => Array.from({ length: l.length / 2 }, (_, i) => l[2 * i] | l[2 * i + 1] << 8)), z = HW.size(D), W = z.cols * 8, H = z.rows * 8, px = Buffer.alloc(W * H * 3);
  const pal = Array.from({ length: 128 }, (_, i) => i >> 4 === 4 ? [40, 90 + 8 * (i & 15), 200] : [150, 150, 150 + (i & 15)]);          // water and conveyors have colours of their own, which run
  for (const [to, from, n] of COLOURS) for (let i = 0; i < n; i++) { const o = PAL + course * 0x120 + from + 2 * i, v = rom[o] | rom[o + 1] << 8; pal[to + i] = [v & 31, v >> 5 & 31, v >> 10 & 31].map(c => c << 3); }
  const dot = (x, y, c, t = 1) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) for (let i = 0, o = (y * W + x) * 3; i < 3; i++) px[o + i] = px[o + i] * (1 - t) + c[i] * t; };
  for (const [map, first] of [[a, 0], [b, 1], [a, 1]]) for (let r = 0; r < z.rows; r++) if (s[r] !== 0xFFFF) for (let c = s[r]; c <= e[r]; c++) { const v = map[p[r] + c - s[r]], t = v && (v >> 13 & 1) === first && book.px(v); if (t) for (let i = 0; i < 64; i++) if (t[i] !== "a") dot(c * 8 + (i & 7), r * 8 + (i >> 3), pal[(v >> 10 & 7) << 4 | t.charCodeAt(i) - 97]); }
  const text = (t, x, y, c, k = 2) => { x -= t.length * 2 * k; for (const g of t) { if (g !== " ") [...FONT[parseInt(g, 16)]].forEach((v, j) => { for (let i = 0; i < 3; i++) if (v >> 2 - i & 1) for (let q = 0; q < k * k; q++) dot(x + i * k + q % k, y + j * k + (q / k | 0), c); }); x += 4 * k; } };
  const spot = (x, y, h) => [32 * (x + y), z.zero * 8 - 16 + 16 * (x - y) - 16 * h], wrong = new Set(missing.flatMap(m => m[0]));
  for (let k = 0; k < D.w * D.d; k++) if (D.S[k]) { const x = k % D.w, y = k / D.w | 0, o = D.O[k], [X, Y] = spot(x + 0.5, y + 0.5, D.H[k] + HW.SH[D.S[k]].reduce((t, v) => t + v / 4, 0));
    if (wrong.has(k)) for (let i = -12; i <= 12; i++) for (const j of [0, 1]) { dot(X + i + j, Y + i / 2, [255, 0, 255]); dot(X + i + j, Y - i / 2, [255, 0, 255]); }
    if (thing(o)) { const c = o === 0xC ? [255, 255, 255] : foe(o) ? [255, 140, 30] : o === 2 ? [220, 220, 160] : o >= 0xB0 ? [255, 220, 60] : [220, 60, 60]; for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) if (i * i + j * j <= 100) dot(X + i, Y - 8 + j, i * i + j * j > 72 ? [0, 0, 0] : c); text(hx(o), X + 1, Y - 13, [0, 0, 0]); }
    text(`${x} ${y}`, X, Y + 4, [0, 0, 0], x > 9 && y > 9 ? 1 : 2); if (o && !thing(o)) text(hx(o), X, Y - 8, [200, 0, 0]); }
  paths.forEach((q, n) => q.forEach(([x, y, h], i) => { if (i % 3 === 0) { const [X, Y] = spot(x, y, h), c = [[255, 0, 120], [0, 200, 255], [120, 255, 0], [255, 255, 0]][n % 4]; for (const j of [0, 1, 2, 3]) dot(X + (j & 1), Y + (j >> 1), c); } }));
  let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let i = 0; i < W * H; i++) if (px[3 * i] | px[3 * i + 1] | px[3 * i + 2]) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, cut = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) px.copy(cut, y * w * 3, ((y + y0) * W + x0) * 3, ((y + y0) * W + x1 + 1) * 3); fs.writeFileSync(file, png(w, h, cut));
}

// ---- the holes
const file = id => `${DIR}/${id}.json`, read = id => JSON.parse(fs.readFileSync(file(id), "utf8")), slotOf = id => { const [c, h] = id.split("/").map(Number); return c * 8 + h - 9; };
const all = () => Array.from({ length: 64 }, (_, i) => `${(i >> 3) + 1}/${(i & 7) + 1}`).filter(id => fs.existsSync(file(id)));
const named = a => { const l = a.flatMap(t => /^[1-8]$/.test(t) ? all().filter(id => id[0] === t) : /^[1-8]\/[1-8]$/.test(t) ? [t] : (() => { throw new Error(t + ": a course (1-8) or a hole (1/3)"); })()); return a.length ? l : all(); };
const save = (id, j) => fs.writeFileSync(file(id), "{\n" + Object.entries(j).map(([k, v]) => `  ${JSON.stringify(k)}: ` + (Array.isArray(v) ? "[\n    " + v.map(r => JSON.stringify(r)).join(",\n    ") + "\n  ]" : JSON.stringify(v))).join(",\n") + "\n}\n");
const cartWith = (slot, h) => apply(rom, patch([[slot, h]]));                     // in memory only
let old; const cartHoles = () => old || (old = [...Array(64).keys(), ...Array(52).keys()].map((n, i) => i < 64 ? n : n + 128).map(i => [`the cart's hole ${i < 64 ? `${(i >> 3) + 1}-${(i & 7) + 1}` : "#" + i}`, views(HW.read(rom, i))]));
function stats(D) {
  const g = [...D.S].map((s, k) => s ? D.H[k] : -1).filter(h => h >= 0), of = f => [...D.O].filter(f).length, k = c => of(o => kind(o) === c);
  return `${D.w} x ${D.d}, ${g.length} squares, ${[...D.S].filter(s => s > 1).length} sloping, heights ${Math.min(...g)}-${Math.max(...g)}; ${of(foe)} enemies (${[...D.O].filter(foe).map(hx).join(" ")})` + Object.entries({ "~": "water", 4: "sand", 5: "spikes", 2: "bumpers", g: "Gordo and rail", k: "Krackos", w: "warp ends", c: "conveyor", p: "pushes, arrows, dashes", t: "trampoline", r: "turning", f: "fence" }).map(([c, t]) => k(c) ? `, ${k(c)} ${t}` : "").join("");
}
const tell = f => { const p = n => (100 * n / SHOTS).toFixed(1) + "%"; return `first strokes at random: ${p(f.off)} fall off, ${p(f.hurt)} meet a hazard, ${p(f.hit)} hit an enemy, ${f.ace} of ${SHOTS} drop in the cup; ways to the cup found: ${f.ways.size}`; };
export function check(id, j, book, others) {                                      // [what is wrong, what to know]
  const bad = [], say = []; let D; try { D = design(j); } catch (e) { return [[e.message], say]; }
  for (const k of ["title", "route", "strokes"]) if (!j[k]) bad.push(`no "${k}"`); if (String(j.name).length > 12) bad.push(`"${j.name}": 12 letters at most`);
  const v = HW.validate(D, book); bad.push(...v.slice(0, 8)); if (v.length > 8) bad.push(`and ${v.length - 8} more`); if (v.some(t => /no drawing/.test(t))) bad.push(join(D, book).near.length ? "see `parts` for pieces that join" : "`join` can put this right"); if (v.length) return [bad, say];
  const h = HW.build(D, book); say.push(stats(D)); if (h.made.length) say.push(`${h.made.length} tiles that no hole of the game shows like that (they fit to the dot), at ${[...new Set(h.made.flatMap(m => m[0]))].slice(0, 12).map(k => `${k % D.w},${k / D.w | 0}`).join(" ")}`);
  const over = covered(D); if (over.length) bad.push(`front cells (80) are drawn over ground nearer to the player at ${over.slice(0, 9).map(k => `${k % D.w},${k / D.w | 0}`).join(" ")}: \`join\` puts them right`); const open = gaps(D, book); if (open.length) bad.push(`the backdrop shows through the ground at ${open.slice(0, 9).join(" ")}`);
  const see = seen(D); see.forEach((s, k) => { if (s < HIDDEN && thing(D.O[k])) bad.push(`${hx(D.O[k])} at ${k % D.w}, ${k / D.w | 0} is hidden: ${Math.round(s * 100)}% of its square can be seen`); }); const lost = see.filter(s => s < HIDDEN).length; if (lost) say.push(`${lost} squares are mostly behind others`);
  const me = views(D); let near = [0]; for (const [name, q] of others) { const a = alike(me, q); if (a > near[0]) near = [a, name]; } if (near[0]) say.push(`most like ${near[1]}: ${near[0].toFixed(2)}`); if (near[0] >= ALIKE) bad.push(`too much like ${near[1]} (${near[0].toFixed(2)}, ${ALIKE} is the limit)`);
  const sim = B.create(cartWith(slotOf(id), h), "us", slotOf(id)); if (j.route) { bad.push(...replay(sim, j.route)); if (strokes(j.route).length !== j.strokes) bad.push(`"strokes" says ${j.strokes}, the route has ${strokes(j.route).length}`); }
  if (bad.some(t => !/^too much like/.test(t))) return [bad, say];        // the figures take a few seconds: for a hole that can be played
  const f = figures(sim, Math.min(6, (j.strokes || 3) + 1)); say.push(`${j.strokes || "?"} strokes; ` + tell(f)); if (f.never) say.push(`${f.never} strokes never end: the ball is trapped`); if ((f.ace || j.strokes === 1) && +id[0] > 2) say.push("easy: " + (f.ace ? "a first stroke at random can drop in the cup" : "one stroke is enough")); if (f.ways.size < 2) say.push("dull? one way at most was found");
  return [bad, say];
}
const work = (cart, msg) => new Promise((ok, no) => { const k = new Worker(at("tools/fewest_shots.mjs"), { workerData: cart }); k.on("message", r => { k.terminate(); ok(r); }); k.on("error", no); k.postMessage(msg); });

// ---- all of them on the cart
const course = c => Array.from({ length: 8 }, (_, h) => read(`${c + 1}/${h + 1}`));
// The cart's gold is close to the best round known for each of its courses (3 2 0 6 0 0 -1 -3 above it with abilities, 2 0 0 6 -1 -4 -7 -10 with a plain ball), silver is 5 more and bronze 12.
// Its best built-in ranking entry is at the silver line, the next ones 4 apart. So here gold = the eight stored routes together, and the rest as there
const limits = c => { const gold = course(c).reduce((n, j) => n + j.strokes, 0); return [gold + 12, gold + 5, gold]; };
const RANK = c => 0x81CAD7 + 70 * c, MENU = 0x83BC88, off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);      // five entries of 14 bytes: picture, total, times played, order, eight holes; the menu's 1PLAY GAME
function build(file, book) {
  const holes = Array.from({ length: 64 }, (_, i) => HW.build(design(read(`${(i >> 3) + 1}/${(i & 7) + 1}`)), book)), ips = patch(holes.map((h, i) => [i, h])), img = apply(rom, ips), rec = [];
  const put = (a, b) => { img.set(b, off(a)); rec.push(off(a) >> 16, off(a) >> 8 & 255, off(a) & 255, 0, b.length, ...b); };
  for (let c = 0; c < 8; c++) { const l = limits(c); put(0x81C735 + 4 * c, l);
    for (let k = 0; k < 5; k++) { const n = l[1] + 4 * k, s = course(c).map(j => j.strokes); for (let i = l[2]; i < n; i++) s[(3 * i + c) % 8]++; put(RANK(c) + 14 * k + 1, [n & 255, n >> 8]); put(RANK(c) + 14 * k + 6, s); } }
  put(MENU, [..."NEW HOLES"].map(t => t === " " ? 0x1F : t.charCodeAt(0) - 32).concat(0xFE, 0xFF));
  // the checksum, written again where patch() has it
  const HEAD = 0x7FDC, at = Buffer.from(ips).indexOf(Buffer.from([0, HEAD >> 8, HEAD & 255, 0, 4])) + 5; let sum = 0; for (let i = 0; i < img.length; i++) sum += i < HEAD || i > HEAD + 3 ? img[i] : 0; sum = sum + 510 & 0xFFFF;
  ips.set([~sum & 255, ~sum >> 8 & 255, sum & 255, sum >> 8], at);
  const all = Uint8Array.from([...ips.slice(0, 5), ...rec, ...ips.slice(5)]), out = apply(rom, all), ok = (v, t) => { if (!v) throw new Error("BAD: " + t); }, same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  ok((out.reduce((a, v) => a + v, 0) & 0xFFFF) === sum && (out[HEAD + 2] | out[HEAD + 3] << 8) === sum && (out[HEAD] | out[HEAD + 1] << 8) === (sum ^ 0xFFFF), "checksum");
  const table = off(0x88A770), demo = off(0x88C870), may = i => i === 0x7FD7 || i >= HEAD && i < HEAD + 4 || i >= off(MENU) && i < off(MENU) + 11 || i >= 0xC735 && i < 0xC755 && i % 4 !== 0 || i >= off(RANK(0)) && i < off(RANK(8)) && [1, 2, 6, 7, 8, 9, 10, 11, 12, 13].includes((i - off(RANK(0))) % 14)
    || i >= table && i < table + 11 * 0x300 && (i - table) % 0x300 < 64 * 3 || i >= demo && i < demo + 12;
  for (let i = 0; i < rom.length; i++) if (out[i] !== rom[i]) ok(may(i), "changed byte " + i.toString(16));
  holes.forEach((h, i) => ok(same(out.subarray(off(HW.pointer(out, 0, i)), off(HW.pointer(out, 0, i)) + 32), h.header) && h.layers.every((l, t) => same(HW.layer(out, t + 1, i), l) && (HW.pointer(out, t + 1, i) & 0x7FFF) + h.packed[t].length <= 0x8000), `slot ${i} does not read back`));
  for (const i of [0, 1, 2]) ok(same(out.subarray(demo + 4 * i, demo + 4 * i + 2), rom.subarray(demo + 12, demo + 14)), "title demo " + i);
  for (let c = 0; c < 8; c++) for (let k = 0; k < 5; k++) { const e = out.subarray(off(RANK(c)) + 14 * k); ok((e[1] | e[2] << 8) === limits(c)[1] + 4 * k && e.subarray(6, 14).reduce((a, v) => a + v) === limits(c)[1] + 4 * k, "ranking entry"); }
  fs.writeFileSync(file, file.endsWith(".sfc") ? out : all);
  console.log(`${file}: 64 holes, ${holes.reduce((n, h) => n + h.packed.reduce((a, b) => a + b.length, 32), 0)} bytes, patch ${all.length} bytes\nbronze / silver / gold: ${[...Array(8).keys()].map(c => limits(c).join("/")).join("  ")}`);
}
// for the hole viewer: each square is five signs, shape, height and rails (16 more: a front cell) in base 36 and what lies there in hex
function page() {
  const l = Array.from({ length: 64 }, (_, i) => { const j = read(`${(i >> 3) + 1}/${(i & 7) + 1}`), D = design(j); return [j.name, j.title, D.w, j.route, [...D.S].map((s, k) => s ? s.toString(36) + D.H[k].toString(36) + ((D.E[k] & 15) + (D.E[k] >> 7) * 16).toString(36) + hx(D.O[k]) : "00000").join("")]; });
  const js = `// The 64 new holes for the hole viewer, made by tools/courses.mjs page from courses/. NewCourses[course * 8 + hole] = { course, hole (both from 1), name, title, route: [[aim, power, side spin,
// top spin, fly], ...], w, d, S, O, H, E }: w to E are a design as docs/js/holewrite.js has it. NewCourses.medals[course] = [bronze, silver, gold]
window.NewCourses = [\n${l.map(r => JSON.stringify(r)).join(",\n")}\n].map(([name, title, w, route, s], i) => { const n = s.length / 5, get = (at, f) => Array.from({ length: n }, (_, k) => f(s.slice(5 * k + at)));
  return { course: (i >> 3) + 1, hole: (i & 7) + 1, name, title, route: route.split("/").map(t => t.split(":").map(Number)), w, d: n / w, S: get(0, t => parseInt(t[0], 36)), H: get(1, t => parseInt(t[0], 36)),
    E: get(2, t => { const v = parseInt(t[0], 36); return v & 15 | (v >> 4) * 128; }), O: get(3, t => parseInt(t.slice(0, 2), 16)) }; });
window.NewCourses.medals = ${JSON.stringify([...Array(8).keys()].map(limits))};
`, w = {}; new Function("window", js)(w);
  w.NewCourses.forEach((n, i) => { const D = design(read(`${n.course}/${n.hole}`)); for (const k of "SOHE") if (n[k].some((v, q) => D.S[q] && v !== D[k][q]) || n[k].length !== D.w * D.d) throw new Error(`BAD: ${i} ${k}`); });
  fs.writeFileSync(at("docs/js/newcourses.js"), js); console.log(`docs/js/newcourses.js: ${js.length} bytes, reads back`);
}

function test(book) {
  let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log((v ? "ok   " : "BAD  ") + t); };
  for (const p of Object.values(PARTS)) { const D = design(p); let m = HW.maps(D, book), how = ""; if (m.missing.length) { const f = fit(D, book, true); D.E = f.E; m = HW.maps(D, book); how = " after `join`" + (f.off ? `, ${f.off} rail${f.off > 1 ? "s" : ""} taken off` : ""); }
    const over = covered(D).length; ok(!m.missing.length && !over, `${p.name}${over ? ", drawn over nearer ground," : ""}${how}${m.made.length ? `, ${m.made.length} tiles put together` : ""}${m.missing.length ? `: no tile at ${[...new Set(m.missing.map(q => q[0].map(k => `${k % D.w},${k / D.w | 0}`).join("+") + " " + q[1] + " " + q[2]))].slice(0, 6).join("; ")}` : ""}`); }
  // likeness: a hole of the cart turned and mirrored, and one with a few squares changed, are found out; the cart's own holes are not
  const turn = (D, to = [1, 3, 0, 2]) => { const f = L => Array.from({ length: D.w * D.d }, (_, k) => L[(to[0] ? D.w - 1 - (k / D.d | 0) : k / D.d | 0) + (k % D.d) * D.w]), S = D.S.map(s => { if (!s) return 0; const c = to.map(i => HW.SH[s][i]).join(); return HW.SH.findIndex((v, i) => i && v.join() === c); }); return { ...D, w: D.d, d: D.w, S: f(S), O: f(D.O), H: f(D.H), E: f(D.E) }; };
  for (const i of [1, 24, 38]) { const D = HW.read(rom, i), me = views(D), other = { ...D, O: D.O.map(o => foe(o) ? 0 : o), H: D.H.map(h => h + 2) }, a = [turn(D), other, turn(D, [0, 2, 1, 3])].map(q => alike(views(q), me)); ok(a[0] === 1 && a[2] === 1 && a[1] >= ALIKE, `hole #${i} turned a quarter: likeness ${a[0].toFixed(2)}; mirrored: ${a[2].toFixed(2)}; two higher and without its enemies: ${a[1].toFixed(2)}`); }
  const own = cartHoles().slice(0, 64), pairs = own.flatMap(([n, a], i) => own.slice(i + 1).map(([m, b]) => [alike(a, b), n + " and " + m])).filter(p => p[0] >= ALIKE); ok(pairs.length < 2, `the cart's own 64 holes: ${pairs.map(p => `${p[1]} ${p[0].toFixed(2)}`).join(", ") || "none"} would be refused as too alike`);
  // check: a good hole passes, and each thing that can be wrong is found
  const good = { name: "TEST", title: "Test", shape: box(6, 9), objects: r(". . . . . .", ". . c . . .", ". . . . . .", ". . . . . .", ". . . 4c . .", ". . . . . .", ". 4b . . . .", ". . . . 4c .", ". . . . . ."), route: "236:36:6:6:0/347:57:4:6:0", strokes: 2 }, say = (j, others = []) => check("1/1", { ...good, ...j }, book, others)[0].join("; ");
  ok(!say({}), "a good hole passes: " + say({})); for (const [j, why, o] of [[{ route: "236:36:6:6:0" }, /ends "stopped"/], [{ strokes: 3 }, /the route has 2/], [{ route: "236:99:6:6:0/1:2:3:6:0" }, /cannot be played/], [{ title: "" }, /no "title"/], [{ shape: good.shape.map((t, y) => y > 6 ? "1 1 1 . . ." : t), objects: good.objects.map((t, y) => y === 7 ? "4c . . . . ." : t) }, /`join`/], [{}, /too much like/, [["itself", views(design(good))]]],
    [{ height: good.shape.map((t, y) => y === 3 ? "1 1 9 9 9 1" : t), objects: good.objects.map((t, y) => y === 4 ? ". . . 4c . ." : t), rails: box(6, 9, ".") }, /is hidden/]]) ok(why.test(say(j, o)), `refused: ${say(j, o)}`);
  console.log(bad ? `${bad} BAD` : "courses ok"); process.exit(bad ? 1 : 0);
}
if (/courses\.mjs$/.test(process.argv[1] || "")) {
  const [what, ...rest] = process.argv.slice(2), flag = f => { const i = rest.indexOf(f); return i >= 0 && !!rest.splice(i, 1); }, write = flag("--write"), norail = flag("--norail"), abilities = flag("--abilities"), book = ["parts", "check", "join", "solve", "draw", "build", "test"].includes(what) && HW.learn(rom);
  if (what === "check") { let wrong = 0; const list = named(rest), holes = all().map(id => { try { return [id, views(design(read(id)))]; } catch (e) { return [id, null]; } }).filter(h => h[1]);
    for (const id of list) { const j = read(id), twin = all().find(i => i !== id && read(i).title === j.title), [bad, say] = check(id, j, book, [...cartHoles(), ...holes.filter(h => h[0] !== id).map(([i, v]) => ["new hole " + i, v])]); if (twin) bad.push(`${twin} has the same title`); console.log(`${id} ${j.title || j.name}: ${bad.length ? "NO" : "ok"}`); bad.forEach(t => console.log("  BAD  " + t)); say.forEach(t => console.log("       " + t)); wrong += bad.length > 0; }
    console.log(`${list.length} holes, ${wrong ? wrong + " with something wrong" : list.length ? "all right" : "none drawn yet"}`); process.exit(wrong || !list.length ? 1 : 0);
  } else if (what === "join") for (const id of named(rest)) { const j = read(id), D = design(j), r = fit(D, book, norail), off = r.off; const t = rows(r.E, D.w); if (write) save(id, { ...j, rails: t }); console.log(`${id}: ${r.near.length ? "still no drawing at " + [...new Set(r.near.flatMap(m => m[0]))].map(k => `${k % D.w},${k / D.w | 0}`).join(" ") : "everything joins"}${off ? `, ${off} rails taken off` : ""}${r.near.length ? hints({ ...D, E: r.E }, book).map(h => `\n  try ${h[1]}: ${h[0]} squares left`).join("") : ""}${write ? ", written" : "\n  " + t.join("\n  ")}`); }
  else if (what === "solve") for (const id of named(rest)) { const j = read(id); let h; try { h = HW.build(design(j), book); } catch (e) { console.log(`${id} ${j.title || j.name}: cannot be built (\`join\` and \`check\` help): ${e.message}`); process.exitCode = 1; continue; } const slot = slotOf(id), cart = cartWith(slot, h), t = Date.now(), sec = () => `${(Date.now() - t) / 1000 | 0} s`;
    const best = l => l.filter(r => r.strokes && !(r.up && l.some(q => q.strokes === r.strokes && !q.up))).sort((a, b) => a.strokes - b.strokes)[0], r = best(await Promise.all([0, 1].map(seed => work(cart, [slot, 24, 1000, -1, 7, seed]))));
    const wrong = r && replay(B.create(cart, "us", slot), r.route.join("/")); console.log(`${id} ${j.title || j.name}: ${r ? `${r.strokes} strokes, ${r.route.join("/")}${r.up ? " (uses the corner slip)" : ""}${wrong.length ? " BUT " + wrong[0] : ""}` : "no way to the cup found"}, ${sec()}`);
    if (r && write && !wrong.length) { if (j.route && j.strokes < r.strokes && !replay(B.create(cart, "us", slot), j.route).length) console.log(`  the one in the file is better (${j.strokes}), kept`); else save(id, { ...j, route: r.route.join("/"), strokes: r.strokes }); }
    if (abilities && r && r.strokes > 1) { const q = best(await Promise.all([0, 1].map(seed => work(cart, [slot, 16, 600, 0, r.strokes - 1, seed])))); console.log(`  with abilities: ${q ? `${q.strokes} strokes, ${q.route.join("/")} (the sixth number: B after that many frames)` : "nothing shorter found"}, ${sec()}`); } }
  else if (what === "draw") { const [id, out] = rest; if (/^#\d+$/.test(id)) draw(HW.read(rom, +id.slice(1)), +id.slice(1) >> 3 & 7, book, out);
    else { const j = read(id), D = design(j), paths = []; if (j.route && !HW.validate(D, book).length) { const sim = B.create(cartWith(slotOf(id), HW.build(D, book)), "us", slotOf(id)); for (const v of strokes(j.route)) { const p = []; play(sim, v, TEE[0], p); paths.push(p); } } draw(D, id[0] - 1, book, out, paths);
      const see = seen(D), l = see.map((s, k) => [s, k]).filter(([s]) => s < HIDDEN); console.log(`${out}: every square as x y, things with their codes, the route's strokes in turn pink, blue, green, yellow; crossed in purple = no tile. ${l.length ? "Mostly hidden: " + l.map(([, k]) => `${k % D.w},${k / D.w | 0}`).join(" ") : "Nothing is hidden"}`); } }
  else if (what === "parts") { const l = Object.values(PARTS).filter(p => !rest[0] || p.name === rest[0]); if (!l.length) throw new Error("no such part"); for (const p of l) { console.log(`\n${p.name}: ${p.about}`); const D = design(p); if (HW.maps(D, book).missing.length) { D.E = fit(D, book, true).E; p.rails = rows(D.E, D.w); } const all = { shape: p.shape, height: p.height, objects: p.objects, rails: p.rails }, w = Object.values(all).filter(r => r).map(r => r[0].length + 4); for (let y = 0; y < D.d; y++) console.log("  " + Object.entries(all).filter(e => e[1]).map(([k, r], i) => r[y].padEnd(w[i])).join("")); if (rest[1]) draw(D, 0, book, rest[1]); } }
  else if (what === "cart") { const win = {}; for (const f of ["aces", "routes"]) new Function("window", fs.readFileSync(at(`docs/js/${f}.js`), "utf8"))(win);
    for (let i = 0; i < 64; i++) { const D = HW.read(rom, i), n = win.HoleAces[i] ? 1 : win.HoleRoutes[i].length, f = figures(B.create(rom, "us", i), Math.min(6, n + 1)), l = seen(D).filter(s => s < HIDDEN).length, me = views(D), near = Math.max(...cartHoles().filter((_, k) => k !== i).map(h => alike(me, h[1]))); console.log(`${(i >> 3) + 1}-${(i & 7) + 1} ${n} strokes; ${tell(f)}; ${l} squares mostly hidden; like another ${near.toFixed(2)}`); } }
  else if (what === "build") build(rest[0], book);
  else if (what === "routes") console.log(named(rest).map(id => `${slotOf(id)} ${read(id).route}`).join(";"));
  else if (what === "page") page();
  else if (what === "test") test(book);
  else { console.error("node tools/courses.mjs check | join | solve | draw | parts | cart | build | routes | page | test   (see the top of the file)"); process.exit(1); }
}
