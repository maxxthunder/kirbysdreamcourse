/* HoleEditor: what make.html needs to draw a hole, share it, play it, look for a way to the cup and put it on the cart. No DOM. Plain script like ballsim.js:
   window.HoleEditor in a page (after ballsim.js, holewrite.js), module.exports in Node. Checked by tools/check_make.mjs.

   D is a hole on its board, HoleWrite's own design: { w, d, S, O, H, E, name }, arrays of w * d numbers, y * w + x. Nothing here changes the D it is given.
     blank(w, d)  crop(D) -> { D, x, y } without the empty rows round the ground  seat(D, size) -> on a square board, in its middle  turn(D) a quarter, to the left on the board
     TOOLS, PIECES           what can be drawn: { id, group, name, help, turns }; STARTS: functions that make a hole to start from
     put(D, id, o)           -> { D } or { no: why not }. o = { x, y, side, turn, level, code, on }: the cell, its edge (rail), how often the tool is turned, the height, the
                             enemy's code, and for rails if one is put there or taken away
     check(D)                -> [{ text, cells: [[x, y], ...] }]: HoleWrite.validate's reasons, in the board's cells
     toLink(D), fromLink(s)  the hole as letters for an address; toFile(D), fromFile(text): JSON as tools/make_hole.mjs reads it. The from... ones are for strangers' holes: they
                             throw a plain sentence unless everything in it is something a hole can have
     image(rom)              -> { rom, set(D) }: a copy of the ROM (or of docs/js/holes.bin laid out as one) with D in slot SLOT, for BallSim and HoleView
     search(BallSim, rom, slot, seed)   an iterator that tries a shot at each next(); its last value is the route [[aim, power, side, top, fly], ...] or null
     cart(rom, [[slot, D], ...], near, tiles)  -> without a rom: from tiles, the text of docs/js/tiles.json, then no near and no sfc; { lacks: [{ n, D, cells, what }] } spots the game has no drawing for, or { ips, sfc, near, holes }: the patch, the patched ROM and the
                             holes as they went in */
(function () {
"use strict";
const node = typeof module !== "undefined" && module.exports, HW = node ? require("./holewrite.js") : window.HoleWrite, tools = () => import("../../tools/make_hole.mjs");
const MB = 0x100000, SLOT = 255, off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), LAYERS = ["S", "O", "H", "E"], TOP = 15 /* the highest ground in the game */, MOST = 24 /* the widest board */;
const copy = D => ({ ...D, S: [...D.S], O: [...D.O], H: [...D.H], E: [...D.E] }), blank = (w, d) => ({ w, d, S: Array(w * d).fill(0), O: Array(w * d).fill(0), H: Array(w * d).fill(0), E: Array(w * d).fill(0), name: "" });

function part(D, x0, y0, w, d) {                                            // the cells from (x0, y0) on, empty where D has none
  const o = { ...blank(w, d), name: D.name };
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0, k = Y * D.w + X; if (X >= 0 && Y >= 0 && X < D.w && Y < D.d && D.S[k]) for (const l of LAYERS) o[l][y * w + x] = D[l][k]; }
  return o;
}
function crop(D) {
  const at = D.S.flatMap((s, k) => s ? [k] : []), X = at.map(k => k % D.w), Y = at.map(k => k / D.w | 0); if (!at.length) return { D: blank(1, 1), x: 0, y: 0 };
  const x = Math.min(...X), y = Math.min(...Y); return { D: part(D, x, y, Math.max(...X) - x + 1, Math.max(...Y) - y + 1), x, y };
}
function seat(D, size) {
  const c = crop(D).D, w = Math.max(size, c.w), d = Math.max(size, c.d); return part(c, -(w - c.w >> 1), -(d - c.d >> 1), w, d);
}

// ---- turning: x, y -> d - 1 - y, x. The directions go -y, +x, +y, -x (bits of E, codes in fours), so each becomes the next
const around = (c, from) => from + (c - from + 1 & 3);                      // the next of four codes
const turnS = s => s < 4 ? s : around(s, s & ~3);
function turnO(c) {
  if (c >= 0x10 && c < 0x1C || c >= 0x20 && c < 0x24 || c >= 0x30 && c < 0x34 || c >= 0x64 && c < 0x70 || c >= 0xB0 && c < 0xB8) return around(c, c & ~3);   // pushes, trampolines, conveyors, water, warps
  if (c === 0x1C || c === 0x1D || c === 0x28 || c === 0x29) return c ^ 1;   // jump strips, straight fences
  if (c >= 0x2A && c < 0x2E) return 0x2A + (c - 0x2A + 3 & 3);              // a fence's corners
  if (c >= 0x34 && c < 0x3C) return 0x34 + (c - 0x34 + 2 & 7);              // conveyors on slopes
  if (c >= 0x80 && c < 0x90 || c >= 0x98 && c < 0xA3) throw new Error("A Gordo on a track can't be turned.");
  return c;
}
function turn(D) {
  const o = { ...blank(D.d, D.w), name: D.name };
  D.S.forEach((s, k) => { const x = k % D.w, y = k / D.w | 0, i = x * D.d + D.d - 1 - y, e = D.E[k]; if (!s) return; o.S[i] = turnS(s); o.O[i] = turnO(D.O[k]); o.H[i] = D.H[k]; o.E[i] = e & 0x80 | (e << 1 | e >> 3 & 1) & 15; });
  return o;
}

// ---- what can be drawn
const TOOLS = [
  ["ground", "Ground", "Ground", "Tap or draw on the board: flat ground at this height."], ["erase", "Ground", "Rub out", "Takes the ground away."],
  ["up", "Ground", "Higher", "One step up."], ["down", "Ground", "Lower", "One step down."],
  ["slope", "Ground", "Slope", "Climbs one step, the way the arrow points.", 4], ["rail", "Ground", "Rail", "Touch an edge: the ball bounces off a rail. Again takes it off.", 4],
  ["tee", "Things", "Tee", "The ball starts here."], ["enemy", "Things", "Enemy", "The last one left turns into the cup."],
  ["post", "Things", "Tree", "The ball bounces off it."], ["gordo", "Things", "Gordo", "Bobs up and down and hurts. Its timing is only right on the cart."],
  ["warp", "Things", "Warp", "Place two: the ball goes in one and out of the other."], ["warp1", "Things", "Arrow warp", "Place two: the ball leaves the way the arrow points.", 4],
  ["clean", "Floor", "Plain floor", "Takes off what lies or stands there."], ["sand", "Floor", "Sand", "Stops the ball."], ["water", "Floor", "Water", "The ball sinks. It looks best in a bowl."],
  ["spikes", "Floor", "Spikes", "They hurt, and throw the ball up."], ["arrow", "Floor", "Arrow", "Sends the ball its way.", 4], ["dash", "Floor", "Dash", "A fast kick its way.", 4],
  ["push", "Floor", "Breeze", "A gentle push its way.", 4], ["belt", "Floor", "Conveyor", "Carries the ball. On a slope it always runs up.", 4],
  ["bounce", "Floor", "Trampoline", "A ball that lands here bounces."], ["jump", "Floor", "Jump strip", "Throws a rolling ball into the air.", 2], ["fence", "Floor", "Fence", "A low wall across the middle. Turn it for corners.", 6],
].map(([id, group, name, help, turns = 1]) => ({ id, group, name, help, turns }));
const CODE = { tee: [0x0C], post: [0x02], gordo: [0x94], warp: [0xB8], warp1: [0xB0, 0xB1, 0xB2, 0xB3], sand: [4], spikes: [5], arrow: [0x14, 0x15, 0x16, 0x17], dash: [0x18, 0x19, 0x1A, 0x1B], push: [0x10, 0x11, 0x12, 0x13],
  belt: [0x30, 0x31, 0x32, 0x33], jump: [0x1C, 0x1D], fence: [0x29, 0x28, 0x2C, 0x2B, 0x2A, 0x2D] };
const ENEMIES = [[0x4C, "no ability"], [0x41, "Stone"], [0x42, "Parasol"], [0x43, "Fireball"], [0x44, "Needle"], [0x45, "Tornado"], [0x46, "Wheel"], [0x47, "Spark"], [0x48, "Hi-Jump"], [0x49, "Freeze"], [0x4F, "UFO, in the air"], [0x57, "a random one"]];
// ready pieces: shapes, heights over the ground they are put on, codes. On level ground the game has a drawing for all of them, the ramp's two far sides excepted
const rows = t => t.split("/").map(r => r.trim().split(/\s+/).map(c => c === "." ? 0 : parseInt(c, 16)));
const PIECES = [
  ["field", "Field", "Flat ground, 6 by 6.", "1 1 1 1 1 1/1 1 1 1 1 1/1 1 1 1 1 1/1 1 1 1 1 1/1 1 1 1 1 1/1 1 1 1 1 1"],
  ["ramp", "Ramp", "Two steps up to a ledge.", "1 1/1 1/6 6/6 6", "2 2/2 2/2 2/1 1"],
  ["hill", "Hill", "A flat top with slopes all round.", "f 4 4 c/7 1 1 5/7 1 1 5/e 6 6 d", "1 1 1 1/1 1 1 1/1 1 1 1/1 1 1 1"],
  ["block", "Block", "A step too high to roll up.", "1 1 1/1 1 1/1 1 1", "2 2 2/2 2 2/2 2 2"],
  ["bowl", "Bowl", "A dip that gathers the ball.", "9 6 6 a/5 1 1 7/5 1 1 7/8 4 4 b", "0 0 0 0/0 -1 -1 0/0 -1 -1 0/0 0 0 0"],
  ["pond", "Pond", "A bowl full of water.", "9 6 6 a/5 1 1 7/5 1 1 7/8 4 4 b", "0 0 0 0/0 -1 -1 0/0 -1 -1 0/0 0 0 0", "69 66 66 6a/65 61 61 67/65 61 61 67/68 64 64 6b"],
  ["trap", "Sand trap", "Three by two.", "1 1 1/1 1 1", "", "4 4 4/4 4 4"],
  ["pen", "Pen", "A fence with one way in.", "1 1 1 1/1 1 1 1/1 1 1 1/1 1 1 1", "", "2c 29 29 2b/28 . . 28/28 . . 28/28 . . 28"],
].map(([id, name, help, s, h, o]) => { const S = rows(s), n = S.length * S[0].length, D = { ...blank(S[0].length, S.length), S: S.flat(), O: o ? rows(o).flat() : Array(n).fill(0) }; D.H = h ? h.split(/[\s/]+/).map(Number) : Array(n).fill(0); return { id, group: "Pieces", name, help, turns: 4, D }; });

// holes to start from, made with the same tools; the page adds the three of tools/make_hole.mjs
const made = (name, l) => () => l.reduce((D, [id, x, y, o]) => put(D, id, { x, y, ...o }).D, { ...blank(16, 16), name });
const STARTS = [made("BY THE POND", [["field", 3, 3], ["field", 8, 3], ["field", 3, 8], ["field", 8, 8], ["hill", 3, 3], ["pond", 8, 3], ["ramp", 3, 8, { turn: 1 }], ["trap", 8, 8], ["tee", 10, 10], ["enemy", 3, 3, { code: 0x41 }], ["enemy", 1, 10, { code: 0x47 }], ["enemy", 10, 1], ["post", 6, 6]]),
  made("TWO ISLANDS", [["field", 2, 2], ["field", 10, 10], ["pen", 2, 2, { turn: 1 }], ["bowl", 10, 10], ["tee", 0, 5], ["warp", 5, 5], ["warp", 8, 8], ["enemy", 10, 10, { code: 0x44 }], ["enemy", 2, 2], ["enemy", 13, 8, { code: 0x42 }]])];

const slopeable = c => c >= 0x40 && c < 0x58, wet = s => s === 1 || s > 3 && s < 16;   // enemies may stand on a slope; the shapes water lies on
function lies(c, s) {                                                       // code c on ground of shape s: what it becomes there, 0 = it can't be there
  if (!c) return 0; if (c >= 0x60 && c < 0x70) return wet(s) ? s === 1 ? 0x61 : 0x60 + s : 0;
  if (c >= 0x20 && c < 0x25) return s === 1 ? 0x24 : s > 3 && s < 8 ? 0x1C + s : 0;
  if (c >= 0x30 && c < 0x3C) return s === 1 ? c < 0x34 ? c : 0x30 : s > 3 && s < 8 ? 0x2C + 2 * s : 0;   // on a slope: the one that runs up
  return s === 1 || slopeable(c) && (s === 4 || s === 5) ? c : 0;
}
const NEXT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const beside = (D, x, y, i) => { const X = x + NEXT[i][0], Y = y + NEXT[i][1]; return X >= 0 && Y >= 0 && X < D.w && Y < D.d && D.S[Y * D.w + X] ? Y * D.w + X : -1; };
function ground(D, x, y, s, h) {                                            // a cell becomes this; rails go up where the ground now ends and down where it no longer does
  const k = y * D.w + x, was = D.S[k]; D.S[k] = s; D.H[k] = s ? h : 0; D.O[k] = lies(D.O[k], s); if (!s) D.E[k] = 0;
  if (!!s !== !!was) for (let i = 0; i < 4; i++) { const n = beside(D, x, y, i); if (s && n < 0) D.E[k] |= 1 << i; if (n >= 0) { if (s) D.E[n] &= ~(1 << (i ^ 2)); else D.E[n] |= 1 << (i ^ 2); } }
}
const no = text => ({ no: text });
function put(D, id, { x, y, side = 0, turn: t = 0, level = 2, code = 0x4C, on } = {}) {
  const piece = PIECES.find(p => p.id === id); D = copy(D); const k = y * D.w + x, s = D.S[k];
  if (piece) { let P = piece.D; for (let i = 0; i < (t & 3); i++) P = turn(P);
    if (P.w > D.w || P.d > D.d) return no("The board is too small for this piece."); x = Math.max(0, Math.min(D.w - P.w, x - (P.w - 1 >> 1))); y = Math.max(0, Math.min(D.d - P.d, y - (P.d - 1 >> 1)));
    if (P.H.some(h => level + h < 0 || level + h > TOP)) return no("At this height the piece goes past the lowest or the highest ground.");
    P.S.forEach((c, i) => { const X = x + i % P.w, Y = y + (i / P.w | 0), k = Y * D.w + X; ground(D, X, Y, c, level + P.H[i]); D.O[k] = P.O[i]; }); return { D }; }
  if (id === "ground") ground(D, x, y, 1, level);
  else if (id === "erase") ground(D, x, y, 0, 0);
  else if (id === "up" || id === "down") { if (!s) return no("There is no ground here."); const h = D.H[k] + (id === "up" ? 1 : -1); if (h < (s === 1 ? 0 : 1) || h > TOP) return no(id === "up" ? "This is as high as it goes." : "This is as low as it goes."); D.H[k] = h; }
  else if (id === "slope") { if (level >= TOP) return no("This is as high as it goes."); ground(D, x, y, 4 + (t + 2 & 3), level + 1); }   // shape 4 + i goes down to side i
  else if (id === "rail") { if (!s) return no("A rail needs ground."); const n = beside(D, x, y, side), bit = 1 << side, up = on === undefined ? !(D.E[k] & bit) : on;
    if (up && n >= 0 && D.H[n] >= D.H[k]) return no("A rail goes where the ground ends or drops. Inside the hole use a fence."); D.E[k] = up ? D.E[k] | bit : D.E[k] & ~bit; }
  else if (id === "clean") { if (!s) return no("There is no ground here."); D.O[k] = 0; }
  else { const c = id === "enemy" ? code : id === "water" ? 0x61 : id === "bounce" ? 0x24 : CODE[id][t % CODE[id].length], there = lies(c, s || 1);
    if (!there) return no(`${TOOLS.find(q => q.id === id).name} can't go on this slope.`);
    if (!s) ground(D, x, y, 1, level); if (id === "tee") D.O = D.O.map(v => v === 0x0C ? 0 : v); D.O[k] = there; }
  return { D };
}

// HoleWrite's reasons for the ones a drawing can run into, said for somebody who draws, and the codes they are about; any other comes as HoleWrite has it
const SAY = [[/^a hole needs one tee, this has 0/, "Put down a tee: the ball starts there."], [/^a hole needs one tee/, "Only one tee, please.", c => c === 0x0C], [/^a hole needs two enemies/, "Put down at least two enemies. The last one left turns into the cup."],
  [/^the warps 0 to 3/, "A one-way warp needs one partner: place exactly two.", c => c >> 2 === 0x2C], [/^the warps/, "A warp needs one partner: place exactly two.", c => c > 0xB3 && c < 0xBA], [/kinds of enemy/, "Too many kinds of enemies: the cart takes 8 in a hole."],
  [/enemies, Gordos/, "Too many enemies, trees and Gordos: 14 is the most."], [/moves at once/, "Too much moves at once here for the cart: take away a few enemies or Gordos."], [/^conveyors and water/, "Conveyors or water, not both: the cart can only draw one of them in a hole.", c => c > 0x2F && c < 0x3C || c > 0x5F && c < 0x70], [/^too many gaps/, "Too many gaps in the ground for the cart."]];
function check(D) {
  const c = crop(D); return HW.validate(c.D).map(m => { const s = SAY.find(q => q[0].test(m));
    return s ? { text: s[1], cells: s[2] ? D.O.flatMap((v, k) => s[2](v) ? [[k % D.w, k / D.w | 0]] : []) : [] } : { text: m.replace(/^cell \d+, \d+: /, "").replace(/^./, a => a.toUpperCase()) + ".", cells: cells(m, c) }; });
}
const cells = (m, c) => [...m.matchAll(/cell (\d+), (\d+)/g)].map(q => [+q[1] + c.x, +q[2] + c.y]);

// ---- holes that come from somewhere else
let known; const codes = () => known ||= new Set(Array.from({ length: 256 }, (_, c) => c).filter(c => !HW.validate({ w: 1, d: 1, S: [1], O: [c], H: [1], E: [0] }).some(m => /^cell 0, 0: (code|this water code)/.test(m))));   // those HoleWrite has nothing against
function clean(D) {
  const bad = () => { throw new Error("There is something in this hole that no hole can have."); };
  if (![D.w, D.d].every(v => Number.isInteger(v) && v > 0 && v < 128) || D.w * D.d > 0x800) throw new Error("This hole has an impossible size.");
  const n = D.w * D.d, o = { w: D.w, d: D.d, name: named(D.name) }, may = { S: v => v < 28 && v !== 3, O: v => codes().has(v), H: v => v <= TOP, E: v => !(v & 0x70) };
  for (const l of LAYERS) { if (!D[l] || D[l].length !== n) bad(); o[l] = Array.from(D[l]); for (const v of o[l]) if (!Number.isInteger(v) || v < 0 || v > 255 || !may[l](v)) bad(); }
  if (o.S.some((s, k) => !s && o.O[k])) bad(); return o;
}
const named = s => (typeof s === "string" ? s : "").toUpperCase().replace(/[^A-Z0-9 .!-]/g, "").slice(0, 12).trim();
const sum = b => { let a = 0x811C9DC5; for (const v of b) a = Math.imul(a ^ v, 0x01000193); return [a >>> 24, a >>> 16 & 255]; };
function toLink(D) {                                                        // version, size, name and the four layers, packed as the cart packs, and two bytes to know a broken link by
  const c = crop(D).D, name = [...named(D.name)].map(a => a.charCodeAt(0)), raw = [1, c.w, c.d, name.length, ...name, ...LAYERS.flatMap(l => c[l])];
  return btoa(String.fromCharCode(...HW.pack(Uint8Array.from([...raw, ...sum(raw)])))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromLink(s) {
  let b; try { if (s.length > 20000) throw 0; b = HW.unpack(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), a => a.charCodeAt(0))); } catch (e) { throw new Error("This link is broken: some of it is missing or changed."); }
  const raw = b.subarray(0, -2), [, w, d, len] = raw, n = w * d, at = 4 + len; if (raw.length < 4 || String(sum(raw)) !== String([...b.subarray(-2)])) throw new Error("This link is broken: some of it is missing or changed.");
  if (raw[0] !== 1) throw new Error("This link was made by a newer version of this page: reload it."); if (raw.length !== at + 4 * n) throw new Error("This link is broken: some of it is missing or changed.");
  const l = i => raw.subarray(at + i * n, at + i * n + n); return clean({ w, d, name: String.fromCharCode(...raw.subarray(4, at)), S: l(0), O: l(1), H: l(2), E: l(3) });
}
function toFile(D) {
  const c = crop(D).D, r = l => Array.from({ length: c.d }, (_, y) => c[l].slice(y * c.w, (y + 1) * c.w).map(v => v ? v.toString(16) : ".").join(" "));
  return JSON.stringify({ name: named(D.name) || "HOLE", shape: r("S"), height: r("H"), objects: r("O"), rails: r("E") }, null, 1) + "\n";
}
async function fromFile(text) {
  const { design } = await tools(); let D; try { if (text.length > 1e5) throw 0; const j = JSON.parse(text); D = design({ name: "", shape: j.shape, height: j.height, objects: j.objects, rails: j.rails }); D.name = j.name; } catch (e) { throw new Error("This file is not a hole."); }
  return clean(D);
}

// ---- playing
function image(rom) {
  const out = new Uint8Array(MB + 0x8000); out.set(rom);
  const raw = b => { const o = []; for (let i = 0; i < b.length; i += 1024) { const n = Math.min(1024, b.length - i); o.push(0xE0 | n - 1 >> 8, n - 1 & 255, ...b.slice(i, i + n)); } return [...o, 0xFF]; };   // the cart's packing, only without the work of packing
  return { rom: out, set(D) { let at = 0; [HW.header(D), ...LAYERS.map(l => raw(D[l]))].forEach((b, t) => { const p = off(0x88A770) + t * 0x300 + SLOT * 3; out.set(b, MB + at); out.set([at & 255, at >> 8 | 0x80, 0xA0], p); at += b.length; }); } };
}
// From the best places so far a few shots more each, a stroke deeper, until the ball drops: tools/fewest_shots.mjs, smaller, and in small steps so that a page stays alive.
// Plain ball, no shot across a Gordo or lightning that moves, and it has to drop whatever slope the aiming guide rolled over last (its friction stays behind)
function* search(BallSim, rom, slot, seed = 1) {
  const sim = BallSim.create(rom, "us", slot), m = sim.ram, W = sim.width, w = a => m[a] | m[a + 1] << 8; if (sim.tee < 0) return null;
  let a = seed; const rnd = k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; };
  const goal = () => { const c = m.subarray(0x8390, 0x8390 + W * sim.depth).indexOf(8); return c < 0 ? [...sim.foes] : [c]; };
  const play = (v, slope) => { sim.launch({ aim: v[0], power: v[1], spin: [v[2], v[3]], fly: !!v[4] }); if (slope) { m[0x6A72] = 2; m[0xDA3A] = 0xB0; m[0xDA3B] = 7; } return sim.run(3000).pop(); };
  const tee = sim.keep(), drops = route => { let s; sim.back(tee); for (const v of route) s = play(v, true); return s.end === "cup"; };
  for (let size = 1; ; size *= 2) { let places = [{ kept: tee, route: [] }];
    for (let stroke = 1; stroke < 9 && places.length; stroke++) { const next = new Map();
      for (const p of places) for (let i = 0; i < (stroke > 1 ? 100 : 700) * size; i++) { sim.back(p.kept);
        const x0 = w(0xD9F2) + w(0xD9F0) / 65536, y0 = w(0xD9F6) + w(0xD9F4) / 65536, to = goal(), c = to[rnd(to.length)], fly = +(rnd(3) === 0);
        const v = [c !== undefined && rnd(2) ? Math.round(Math.atan2((c / W | 0) + .5 - y0, c % W + .5 - x0) * 180 / Math.PI + 360 + rnd(31) - 15) % 360 : rnd(360), 1 + rnd(63), rnd(3) ? 6 : rnd(13), fly && !rnd(3) ? rnd(13) : 6, fly];
        const s = play(v), ok = !sim.events.some(e => e.moving != null), route = [...p.route, v];
        if (ok && s.end === "cup" && drops(route)) return route;
        if (ok && s.end === "stopped") { const far = Math.min(99, ...goal().map(c => Math.hypot(c % W + .5 - s.x, (c / W | 0) + .5 - s.y))), score = sim.foes.size + far / 100, k = [sim.foes.size, s.x | 0, s.y | 0].join(); if (!next.has(k) || next.get(k).score > score) next.set(k, { score, route, kept: null, from: p.kept, v }); }
        yield { stroke, size }; }
      places = [...next.values()].sort((a, b) => a.score - b.score).slice(0, 6 + 4 * size); for (const p of places) { sim.back(p.from); play(p.v); p.kept = sim.keep(); } } }
}

// ---- on the cart
const isUS = rom => rom.length === MB && rom.reduce((a, v) => a + v, 0) % 65536 === 0xEEAE;   // the bytes of the US cart add up to this ($FFDE)
// Round a gap in the ground two pieces of it can meet in one tile, and the game has none that shows both: it draws the nearer square in its other layer, over everything (bit 80 of
// E), and with it whatever is nearer still. This finds the squares that need it, as join() of tools/courses.mjs does
function fronts(D, book) {
  const { w, H, S } = D, near = E => HW.maps({ ...D, E }, book).missing, col = k => k % w + (k / w | 0), depth = k => k % w - (k / w | 0);
  const hides = (k, j) => S[j] && depth(j) > depth(k) && Math.abs(col(j) - col(k)) < 2 && depth(j) - H[j] < depth(k) + 3;   // j is nearer and stands before k or its wall
  const put = (E, l) => { E = [...E]; for (const k of l = [...l]) { E[k] |= 128; S.forEach((_, j) => { if (!(E[j] & 128) && hides(k, j)) { E[j] |= 128; l.push(j); } }); } return E; };
  let E = D.E.map(e => e & 127), miss = near(E), best = [miss.length, E];
  while (miss.length) { const l = miss.filter(m => m[0].length > 1).map(([c]) => c.reduce((p, k) => depth(k) > depth(p) ? k : p)).filter(k => !(E[k] & 128)); if (!l.length) break; E = put(E, l); miss = near(E); if (miss.length < best[0]) best = [miss.length, E]; }
  return { ...D, E: best[1] };
}
async function cart(rom, list, near, tiles) {
  const { patch, apply, words } = await tools(); if (rom ? !isUS(rom) : near) throw new Error("This is not the US cart.");
  const book = rom ? HW.learn(rom) : words(tiles), holes = list.map(([slot, D]) => { const c = crop(D); c.D = fronts(c.D, book); return [slot, HW.build(c.D, book, true), c]; });
  const lacks = holes.flatMap(([, h, c], n) => h.near.map(([k, what]) => ({ n, what, D: list[n][1], cells: k.map(k => [k % c.D.w + c.x, (k / c.D.w | 0) + c.y]) })));
  if (lacks.length && !near) return { lacks };
  const ips = patch(holes.map(([slot, h]) => [slot, h])); return { lacks: [], near: lacks.length, ips, sfc: rom && apply(rom, ips), holes: holes.map(h => h[2].D) };
}

const api = { SLOT, MOST, TOP, TOOLS, PIECES, STARTS, ENEMIES, blank, crop, seat, turn, put, check, clean, named, toLink, fromLink, toFile, fromFile, image, search, isUS, fronts, cart };
if (node) module.exports = api; else window.HoleEditor = api;
})();
