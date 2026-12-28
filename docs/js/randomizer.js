/* Randomizer: a seed gives a patch (IPS) for the US cart, always the same for the same seed and options. No DOM and no ROM: it works on docs/js/holes.bin laid
   out as one (unpack() of tools/hole_data.mjs; the hole viewer does the same). Plain script like ballsim.js: window.Randomizer in a page, module.exports in Node.
   Checked by tools/randomizer_check.mjs, played on the cart with tools/tests/randomizer.lua.

   const r = Randomizer.make(rom, seed, options, lib)      throws plain words if something is wrong
     options   holes: true    the holes change places (each still turns up once)
               enemies: true  so do the enemies, over all these holes: which one stands on each of the places the game uses, so which abilities there are. Those in the air change
                              places with each other only: a rolling ball passes under them
               extra: false   true = the 64 holes of the extra game are mixed in with the 64 of the normal game, over all sixteen courses. false = they stay as they are
     lib       BallSim, HoleWrite, HoleAces, HoleRoutes, FastRoutes and EasyRoutes (ballsim.js, holewrite.js, aces.js, routes.js, routekinds.js); window by itself
     r.ips     Uint8Array: the patch, for the US cart without a copier header
     r.seed, r.options    as used
     r.courses [{ course: 1-8, extra: false, gold, silver, bronze, holes: [{ hole: 1-8, slot, index, from: { course, hole, extra }, enemies: [{ x, y, code, was,
               ability }], route: [[aim, power, side spin, top spin, fly], ...], kept }] }]: what stands where now. index is the hole's own number (course * 8 + hole, extra + 64),
               as the hole viewer counts; route takes it to the cup; kept = 1 those of its enemies that hang in the air were put back as they were, because no known route
               finished it with the new ones; 2 all of them; 0 none
     r.kept    those holes again, as "course 3 hole 4" of the new order

   Every hole is played in the simulator, on the patch's own data, with a plain Kirby, and has to drop in the cup: with one of its known routes, none of which
   may cross a Gordo or lightning that moves, and whatever the aiming guide left behind (two tries). Enemies in the air ($4D-$52) hang at different
   heights, so a new one can be missed by a route: then the next route is tried, and last the hole gets its own back.

   What goes by the slot and what by the hole: colours, scenery, music, intro and map go by the course they are played on, as ever. Medal limits ($81C735) are set
   for the holes a course has now: gold = the strokes of the eight routes, at least two for each hole, silver 5 more, bronze 12 more, as far apart as in the game. The five built-in
   ranking entries start at the silver line again, 4 apart. Title demos and DEMO PLAY keep the holes they were recorded on. King Dedede is left alone.
   How: 67 bytes of our own code in new bank $A0 turn the number of a slot into the number of the hole ($82B0B2) and pick its new objects ($82B220). */
(function () {
"use strict";
const MB = 0x100000, BANK = 0xA08000, CODE = 67, HEAD = 0x7FD7, OBJECTS = 0x88AD70, off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const SUM = 0xEEAE, OLD = { 64: 4311, 128: 7107 };                                // what the bytes of the cart add up to: all of it, and those replaced by one or both games' patch
const ABILITY = ["", "Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Spark", "Hi-Jump", "Freeze"];
const kind = c => c > 0x4F && c < 0x53 ? c - 3 : c, enemy = c => c >= 0x40 && c < 0x53 || c === 0x57, ability = c => c === 0x57 ? "any" : kind(c) === 0x4F ? "UFO" : ABILITY[c - 0x40] || "";
const word = v => [v & 255, v >> 8 & 255], long = v => [...word(v), v >> 16];

function dice(text) {                                                       // numbers from 0 to k - 1, the same for the same text (FNV-1a, then mulberry32 as in tools/ability.mjs)
  let a = 0x811C9DC5; for (const c of text) a = Math.imul(a ^ c.codePointAt(0), 0x01000193);
  return k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; };
}
function mix(l, rnd) { for (let i = l.length - 1; i > 0; i--) { const j = rnd(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }

// new codes on the enemies' places of all holes. Those in the air ($4D-$52) change places with each other only: a rolling ball passes under them, so a hole has to have them where
// it was made for them. At most 8 kinds in a hole (the ninth freezes the cart), and 50-52 on flat ground alone, as in every hole of the game
const flies = c => c > 0x4C && c < 0x53;
function deal(designs, rnd) {
  const cells = designs.flatMap((D, h) => [...D.O].flatMap((c, k) => enemy(c) ? [[h, k]] : [])), at = designs.map((D, h) => cells.filter(c => c[0] === h).map(c => c[1])), code = ([h, k]) => designs[h].O[k];
  for (const up of [true, false]) { const l = cells.filter(c => flies(code(c)) === up), codes = mix(l.map(code), rnd); l.forEach(([h, k], i) => { designs[h].O[k] = codes[i]; }); }
  const bad = h => { const D = designs[h]; return Math.max(0, new Set(at[h].map(k => kind(D.O[k]))).size - 8) + at[h].filter(k => D.O[k] > 0x4F && D.O[k] < 0x53 && D.S[k] !== 1).length; };
  const swap = ([h, k], [i, j]) => { const c = designs[h].O[k]; designs[h].O[k] = designs[i].O[j]; designs[i].O[j] = c; };
  for (let tries = 0; ; tries++) { const h = at.findIndex((l, i) => bad(i)); if (h < 0) return;
    if (tries > 1e5) throw new Error("the enemies do not fit");
    const a = [h, at[h][rnd(at[h].length)]], b = cells[rnd(cells.length)]; if (b[0] === h || flies(code(a)) !== flies(code(b))) continue;
    const was = bad(h) + bad(b[0]); swap(a, b); if (bad(h) + bad(b[0]) >= was) swap(a, b); }
}

function plays(BallSim, rom, index, route) {                               // the strokes it takes to the cup, on both frictions the guide can leave, clear of all that moves; or 0
  const sim = BallSim.create(rom, "us", index); let most = 0;
  for (const slope of [0, 1]) { sim.reset(); let s, n = 0;
    while (n < route.length && (!s || s.end === "stopped")) { const [aim, power, side, top, fly] = route[n++]; sim.launch({ aim, power, spin: [side, top], fly: !!fly });
      if (slope) { sim.ram[0x6A72] = 2; sim.ram[0xDA3A] = 0xB0; sim.ram[0xDA3B] = 7; }
      for (let i = 0; i < 4000 && !(s = sim.step()).end; i++); if (sim.events.some(e => e.moving != null)) return 0; }
    if (s.end !== "cup") return 0; most = Math.max(most, n); }
  return most;
}

function make(rom, seed, options, lib) {
  const { BallSim, HoleWrite, HoleAces, HoleRoutes, FastRoutes, EasyRoutes } = lib || window, o = Object.assign({ holes: true, enemies: true, extra: false }, options), N = o.extra ? 128 : 64;
  seed = String(seed).trim(); if (!seed) throw new Error("a seed needs at least one letter or digit");
  const rnd = dice([seed, +!!o.holes, +!!o.enemies, N].join("|")), all = Array.from({ length: N }, (_, i) => i), was = all.map(i => HoleWrite.read(rom, i)), now = was.map(D => Object.assign({}, D, { O: D.O.slice() }));
  const order = o.holes ? mix(all.slice(), rnd) : all; if (o.enemies) deal(now, rnd);

  // bank $A0: the code, slot -> hole, hole -> objects, the objects
  const map = BANK + CODE, table = map + N, data = new Uint8Array(0x8000).fill(255), img = new Uint8Array(MB + 0x8000); img.set(rom); let end = CODE + 4 * N;
  data.set([0xC9, N, 0, 0xB0, 0x12, 0xDA, 0xAA, 0xAF, 0xC2, 0, 0x7E, 0xD0, 8, 0xBF, ...long(map), 0x29, 0xFF, 0, 0xAA, 0x8A, 0xFA,   // a slot of these courses, and no title demo ($C2): the hole of the list
    0x8D, 0xB2, 0xAB, 0x0A, 0x5C, 0xB6, 0xB0, 0x82,                                                  // and back to where it came from
    0xAE, 0xB6, 0xAB, 0xE0, ...word(3 * N), 0xB0, 0x11, 0xAF, 0xC2, 0, 0x7E, 0xD0, 0x0B, 0xBF, ...long(table), 0xA8, 0xBF, ...long(table + 2), 0xBB, 0x6B,   // its objects: the new list's
    0xBF, ...long(OBJECTS), 0xA8, 0xBF, ...long(OBJECTS + 2), 0xBB, 0x6B]);                              // or, in a demo or any other hole, the cart's
  data.set(order, CODE);
  const point = (i, a) => { data.set(long(a), CODE + N + 3 * i); img.set(long(a), off(OBJECTS) + 3 * i); };                      // in img, for the simulator, in the cart's own list
  const holes = all.map(i => {
    const ways = [...(HoleAces[i] || []).map(a => [a.slice(0, 5)]), HoleRoutes[i], FastRoutes[i], EasyRoutes[i]].filter(Boolean).map(l => l.map(s => s.slice(0, 5))).sort((a, b) => a.length - b.length);
    const own = HoleWrite.pointer(rom, 2, i), new_ = now[i], back = f => Object.assign({}, new_, { O: new_.O.map((c, k) => f(c) ? was[i].O[k] : c) });
    let route, kept = -1;                                                    // as dealt; or those in the air as they were; or all of them, which always works
    for (const D of [new_, back(flies), was[i]]) { kept++;
      const same = !D.O.some((c, k) => c !== was[i].O[k]), p = same ? [] : HoleWrite.pack(D.O); if (HoleWrite.validate(D).length && !same) continue;
      if (end + p.length > 0x8000) throw new Error("the objects do not fit in a bank");
      img.set(p, MB + end); point(i, same ? own : BANK + end); for (const w of ways) { const n = plays(BallSim, img, i, w); if (n) { route = w.slice(0, n); break; } }
      if (route) { now[i] = D; data.set(p, end); end += p.length; break; } }
    if (!route) throw new Error("hole " + i + " has no known route");
    return { route, kept }; });

  const rec = [[0x130B2, [0x5C, 0, 0x80, 0xA0]], [0x13220, [0x22, 31, 0x80, 0xA0, 0x80, 7]]], courses = [], name = i => ({ course: (i >> 3 & 7) + 1, hole: (i & 7) + 1, extra: i > 63 });
  for (let c = 0; c < N / 8; c++) {
    const list = order.slice(8 * c, 8 * c + 8), need = list.map(i => Math.max(2, holes[i].route.length)), gold = need.reduce((a, b) => a + b);
    rec.push([0xC735 + 4 * c, [gold + 12, gold + 5, gold]]);
    for (let k = 0; k < 5; k++) { const s = need.slice(); for (let j = 0; j < 5 + 4 * k; j++) s[(j * 3 + c) % 8]++;                 // the five in the ranking: a total and eight holes that add up to it
      rec.push([0xCAD7 + 70 * c + 14 * k + 1, word(gold + 5 + 4 * k)], [0xCAD7 + 70 * c + 14 * k + 6, s]); }
    courses.push({ course: c % 8 + 1, extra: c > 7, gold, silver: gold + 5, bronze: gold + 12, holes: list.map((i, h) => Object.assign({ hole: h + 1, slot: 8 * c + h, index: i, from: name(i),
      enemies: [...now[i].O].flatMap((code, k) => enemy(code) ? [{ x: k % now[i].w, y: k / now[i].w | 0, code, was: was[i].O[k], ability: ability(code) }] : []) }, holes[i])) });
  }
  let sum = SUM + 1 - OLD[N]; for (const [, b] of rec) for (const v of b) sum += v; for (const v of data) sum += v - 255;   // 1: the size byte goes from $0A to $0B; a megabyte of $FF adds nothing
  sum &= 0xFFFF; rec.push([HEAD, [0x0B]], [HEAD + 5, [...word(~sum), ...word(sum)]]); rec.sort((a, b) => a[0] - b[0]); rec.push([MB, [...data.subarray(0, end)]], [MB + end, 0x8000 - end]);
  for (let i = 1; i < 32; i++) rec.push([MB + i * 0x8000, 0x8000]);        // a number = that many $FF: the ROM grows to 2 MB
  const text = s => [...s].map(c => c.charCodeAt(0)), be = v => [v >> 8, v & 255];
  const ips = Uint8Array.from([...text("PATCH"), ...rec.flatMap(([a, b]) => [a >> 16, ...be(a & 0xFFFF), ...(b.length ? [...be(b.length), ...b] : [0, 0, ...be(b), 255])]), ...text("EOF")]);
  return { ips, seed, options: o, courses, kept: courses.flatMap(c => c.holes.filter(h => h.kept).map(h => `${c.extra ? "extra " : ""}course ${c.course} hole ${h.hole}`)) };
}

const api = { make };
if (typeof module !== "undefined" && module.exports) module.exports = api; else window.Randomizer = api;
})();
