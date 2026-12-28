// The facts of every hole in the book's atlas: node tools/book/holes.mjs [layers.json]
// Reads the US holes from docs/js/holes.bin, the routes in docs/js, Kirby Bowl's own holes and the prototype's from roms/, and writes
// tools/book/holes.json, which tools/book.py builds the atlas from (so building the book needs no ROM). layers.json: the holes
// as the hole viewer takes them, for tools/book/pics.py; it holds game data, so keep it in a scratch folder.
import fs from "fs";
import { createRequire } from "module";
import { unpack } from "../hole_data.mjs";
const at = p => new URL("../../" + p, import.meta.url), read = p => new Uint8Array(fs.readFileSync(at(p))), notes = fs.readFileSync(at("docs/kdc_play.md"), "utf8");
const win = { BallSim: createRequire(import.meta.url)("../../docs/js/ballsim.js") }, run = f => new Function("window", "matchMedia", fs.readFileSync(at("docs/js/" + f + ".js"), "utf8"))(win, null);
for (const f of ["holeview", "aces", "routes", "goldroutes"]) run(f);
const HV = win.HoleView, us = unpack(read("docs/js/holes.bin")), jp = read("roms/Kirby Bowl (Japan).sfc"), tee = read("roms/Special Tee Shot (USA) (Proto).sfc");
const GIVES = ["Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Spark", "Hi-Jump", "Freeze"], out = [], layers = {};

const times = (n, one, many) => n === 1 ? one : `${n} ${many}`;
const tally = (list, rows) => rows.map(([say, many, ok]) => { const n = list.filter(ok).length; return n && (many ? times(n, say, many) : say); }).filter(Boolean);   // many null: the ground's kinds, not counted
const is = (...r) => c => r.some(([a, b = a]) => c >= a && c <= b);
// Dream Course's codes (docs/kdc_play.md, "Every object code" and "Every terrain code")
const gives = c => c >= 0x41 && c < 0x4A ? GIVES[c - 0x41] : c === 0x4F || c === 0x52 ? "UFO" : c === 0x57 ? "roulette" : c === 0x40 || c >= 0x4A && c < 0x52 ? "none" : null;
const KDC = [["1 Gordo", "Gordos", is([0x80, 0x97])], ["1 Kracko", "Krackos", is([0xAC, 0xAE])], ["1 warp", "warps", is([0xB0, 0xB9])], ["1 bumper post", "bumper posts", is([2])], ["1 rotating tile", "rotating tiles", is([0x70, 0x7B])],
  ["water", null, is([0x60, 0x6F])], ["sand", null, is([4])], ["spikes", null, is([5])], ["gentle pushes", null, is([0x10, 0x13])], ["arrows", null, is([0x14, 0x17])], ["dash tiles", null, is([0x18, 0x1B])], ["jump strips", null, is([0x1C, 0x1D])],
  ["trampolines", null, is([0x20, 0x24])], ["conveyors", null, is([0x30, 0x3B])], ["guard rails", null, is([0x28, 0x2D])], ["Gordo rails", null, is([0x98, 0xA2])],
  ["a switch for the rotating tiles", null, is([0x5A, 0x5B])], ["a water switch", null, is([0x5C, 0x5D])], ["a day and night switch", null, is([0x58, 0x59])]];
// the prototype's (docs/tee.md, "What the ground can do"; water, turning tiles, rails and jump strips by the names in disasm/tee/labels)
const TEE = [["1 bumper or post", "bumpers and posts", is([1], [5, 6])], ["water", null, is([0x5D, 0x6E], [0xC0, 0xC7])], ["sand", null, is([2])], ["puddles (?)", null, is([0xB8])], ["conveyor belts", null, is([0x80, 0x96])], ["turning tiles", null, is([0x10, 0x13])],
  ["flaps", null, is([0x14, 0x1F])], ["bouncy floor (?)", null, is([0x20, 0x24])], ["corner slopes", null, is([0x38, 0x43])], ["a launcher with its pipe", null, is([0x45, 0x4A], [0xF0, 0xFB])], ["a floating slab", null, is([0x50, 0x51])],
  ["jump strips", null, is([0x7C, 0x7D])], ["a floor switch", null, is([0x98])], ["floor that comes and goes", null, is([0x9A, 0x9B])], ["a water switch", null, is([0x99])], ["corner kickers", null, is([0x9D, 0x9F])],
  ["guard rails", null, is([0xA0, 0xA5])], ["speed panels (?)", null, is([0xA8, 0xAC])], ["push tiles", null, is([0xB0, 0xB3])], ["turn lanes", null, is([0xC8, 0xCB])], ["a wave", null, is([0xD0, 0xEC])]];

function add(key, group, set, name, h, more, off) {   // off: height steps under the ground that count as none
  const cells = []; for (let i = 0; i < h.w * h.d; i++) if (HV.SH[h.S[i]]) cells.push(i);
  const xs = cells.map(i => i % h.w), ys = cells.map(i => Math.floor(i / h.w)), O = cells.map(i => h.O[i]), T = h.tee;
  const e = { key, group, set, name, size: [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1], squares: cells.length };
  if (!T) { const en = {}; for (const c of O) { const g = gives(c); if (g) en[g] = (en[g] || 0) + 1; }
    e.enemies = [...GIVES, "UFO", "roulette", "none"].filter(g => en[g]).map(g => [g, en[g]]); }
  e.has = tally(O, T ? TEE : KDC); layers[key] = { ...h, S: [...h.S], O: [...h.O], H: [...h.H], E: [...h.E] };
  out.push(Object.assign(e, more));
}

// ---------- Kirby's Dream Course ----------
const steps = i => win.HoleAces[i] ? 1 : win.HoleRoutes[i] ? win.HoleRoutes[i].length : null, ABIL = [...GIVES, "UFO"];
const game = (i, key, group, set, name, more = {}) => { const g = win.GoldRoutes[i], n = steps(i), used = g && [...new Set(g.s.map(s => s[6]).filter(Boolean))].map(a => ABIL[a - 1]);
  add(key, group, set, name, HV.loadHole(us, HV.BASE.us, i), { index: i, ...(n && { fewest: n }), ...(g && { best: g.s.length }), ...(used && used.length && { used }), ...more }); };
for (const [group, first, courses, pre, say] of [["courses", 0, 8, "", "Course"], ["extra", 64, 8, "x", "Extra course"], ["2p", 128, 4, "2p", "2P course"], ["2p-extra", 192, 4, "2px", "2P extra course"]])
  for (let c = 1; c <= courses; c++) for (let h = 1; h <= 8; h++) game(first + c * 8 + h - 9, `${pre}${c}-${h}`, group, `${say} ${c}`, `Hole ${h}`,
    [57, 61, 121, 125].includes(first + c * 8 + h - 9) ? { note: "Kirby Bowl stores this hole in another place on its grid; it plays the same." } : {});
const DEMOS = [170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 161, 164, 168, 162, 167, 166, 163, 160, 165, 169];   // the holes of demos 1-20, from the demo table ($88C870)
const TITLES = [...fs.readFileSync(at("docs/kdc_text.md"), "utf8").matchAll(/^\| \d+ \|(?:[^|]*\|){3} ([^|]+) \|/gm)].map(m => m[1]);
DEMOS.forEach((i, n) => game(i, `demo-${n + 1}`, "demo", "DEMO PLAY", `Demo ${n + 1}: ${TITLES[n]}`));
game(184, "dedede", "demo", "The last fight", "King Dedede's room");

// ---------- Kirby Bowl only ----------
const row = (re, k) => { const m = notes.match(re); if (!m) throw new Error("the notes' table has moved: " + re); return m[1].split("|").map(Number)[k]; };
const bowl = (key, set, name, i, oi, more) => add(key, "bowl", set, name, HV.loadHole(jp, HV.BASE.jp, i, oi), { index: i, ...(oi !== i && { objects: oi }), ...more });
[180, 181, 182, 183, 185, 186, 187, 188, 189, 190, 191].forEach((i, k) => bowl("test-" + (i < 184 ? "e" + (i - 176) : "f" + (i - 184)), "Test courses", "MAP" + (i < 184 ? "E" + (i - 176) : "F" + (i - 184)), i, i, { fewest: row(/^\| Fewest shots \|(.*)\|$/m, k) }));
bowl("test-f0", "Test courses", "MAPF0", 184, 184, { note: "The empty King Dedede room." });
[["1-4", 131, 233], ["3-3", 146, 238], ["3-7", 150, 228], ["4-2", 153, 229], ["4-4", 155, 230]].forEach(([n, i, oi], k) => bowl("old-" + n, "Older enemies on two-player holes", `2P course ${n[0]}, hole ${n[2]}`, i, oi,
  { fewest: row(/^\| Older enemies \|(.*)\|$/m, k), now: row(/^\| As released \|(.*)\|$/m, k), today: "2p" + n }));
for (const e of out) if (e.today) out.find(q => q.key === e.today).fewest = e.now;
bowl("draft-240", "Drafts and strays", "MAPE4, a draft: the tee moved", 180, 240, { note: "Another tee and two Cappys, where MAPE4 has three enemies." });
bowl("draft-243", "Drafts and strays", "MAPE4, a draft: two other enemies", 180, 243, { note: "Hi-Jump and Stone where MAPE4 has two Fireballs." });
bowl("draft-239", "Drafts and strays", "2P course 1, hole 7, older draft (?)", 134, 239, { note: "A spare layout that fits this hole's floor; that it belongs here is a guess." });

// ---------- Special Tee Shot ----------
const o = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), w = a => tee[o(a)] | tee[o(a) + 1] << 8, D = (t, i) => win.BallSim.decomp(tee, w(t + i * 3) | tee[o(t + i * 3) + 2] << 16), CLASS = ["Beginner", "Amateur", "Pro", "Master"];
const proto = i => ({ tee: true, w: w(0x85DB69 + 2 * i), d: w(0x85DC09 + 2 * i), S: D(0x85CA73, i), H: D(0x85CB63, i), E: D(0x85CC53, i), O: D(0x85CD43, i) });
const label = i => { let s = ""; for (let p = 0x85D475 + w(0x85D3D3 + 2 * i), e = 0x85D475 + w(0x85D3D5 + 2 * i); p < e; p++) s += String.fromCharCode(tee[o(p)]); return s; };
const same = new Map(); for (let i = 40; i < 80; i++) { const h = proto(i), k = [h.S, h.H, h.E, h.O].map(l => Buffer.from(l).toString("latin1")).join("|"); same.set(k, [...same.get(k) || [], i]); }
const slots = i => { const h = proto(i), k = [h.S, h.H, h.E, h.O].map(l => Buffer.from(l).toString("latin1")).join("|"); return same.get(k) || []; }, spot = i => `Extra.${(i - i % 10) / 10 - 3} hole ${i % 10 + 1}`;
const teeHole = (i, key, set, name, more = {}) => { const h = proto(i), figures = h.O.filter(c => c === 0xBB).length, cups = [0x4C, 0x4D].filter(c => h.O.includes(c)).length;
  add(key, "tee", set, name, h, { slots: [...(i < 40 ? [i] : []), ...slots(i)], ...(i % 10 < 8 && { par: tee[o(0x85D691 + i)] }), figures, ...(cups > 1 && { cups }), ...more }); };
for (let c = 0; c < 4; c++) for (let h = 0; h < 8; h++) teeHole(c * 10 + h, `tee-${CLASS[c].toLowerCase()}-${h + 1}`, CLASS[c], `Hole ${h + 1}: ${label(c * 10 + h).replace(/_/g, " ")}`);
for (let c = 0; c < 4; c++) for (const h of [8, 9]) { const more = slots(c * 10 + h); teeHole(c * 10 + h, `tee-${CLASS[c].toLowerCase()}-bonus-${h - 7}`, "Bonus stages", `${CLASS[c]}, bonus stage ${h - 7} (${label(c * 10 + h)})`, more.length ? { note: `Also stored for ${more.map(spot).join(", ")}.` } : {}); }
teeHole(40, "tee-extra-old", "The extra classes", "The older WELCOME", { note: "What 31 of the 32 extra holes (HOLEXA to HOLEXH) play." });
teeHole(70, "tee-extra-demo", "The extra classes", "Extra.4 hole 1: HOLEXA", { note: "The hole of the title's demo." });

// ---------- checks, then write ----------
const sum = (k, a) => out.filter(e => e.set === k).reduce((n, e) => n + e[a], 0);
for (const [head, col] of [["### ★ The fewest shots", "fewest"], ["### ★ The best rounds", "best"]]) { const part = notes.split(head)[1];
  for (const [, n, list, total] of part.split("\n### ")[0].matchAll(/^\| ((?:Extra )?\d) \| ([\d ]+) \| (\d+) \|/gm)) { const set = n.length > 1 ? "Extra course " + n.slice(6) : "Course " + n, mine = out.filter(e => e.set === set).map(e => e[col]).join(" ");
    if (mine !== list || sum(set, col) !== +total) console.log(`${set}, ${col}: the notes say ${list} = ${total}, the routes ${mine} = ${sum(set, col)}`); } }
const left = Array.from({ length: 80 }, (_, i) => i).filter(i => !out.some(e => e.slots && e.slots.includes(i)));
if (left.length) console.log("prototype slots no entry stands for: " + left.map(i => `${i} (${spot(i)})`).join(", "));
fs.writeFileSync(at("tools/book/holes.json"), "[\n" + out.map(e => JSON.stringify(e)).join(",\n") + "\n]\n");
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(layers));
console.log(`tools/book/holes.json: ${out.length} holes; ${new Set(out.map(e => e.key)).size} keys`);
