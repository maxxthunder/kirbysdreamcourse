// Check docs/js/holewrite.js against every hole on the cart: node tools/holewrite_check.mjs [us|eu] [-v]
//   pack      every packed layer of all 256 table slots and both tile sheets: packed again and unpacked by two decoders (HoleWrite's strict
//             one, BallSim's port of the cart's), the same bytes back; sizes against the cart's, each block counted once
//   layers    header and layers 5-10 made from layers 1-4 alone for each of the 213 slots with a hole, against the cart's bytes
//   left out  the tile maps of each distinct hole again, drawn with a book learnt from all the others; exact, the same picture, and what is not
//   reject    designs the cart cannot hold or play are refused, and an L-shaped one of our own is built
// Every number that has to hold is asserted (KNOWN: the few the cart breaks itself); exits 1 on a mismatch. About a minute.
import fs from "fs";
import path from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const HW = require(path.join(root, "docs/js/holewrite.js")), BallSim = require(path.join(root, "docs/js/ballsim.js"));
const rom = new Uint8Array(fs.readFileSync(path.join(root, "roms", `Kirby's Dream Course (${process.argv.includes("eu") ? "Europe" : "USA"}).sfc`)));
const verbose = process.argv.includes("-v"), eq = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0, words = b => Array.from({ length: b.length >> 1 }, (_, i) => b[2 * i] | b[2 * i + 1] << 8);
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i), DISTINCT = [...range(0, 64), ...range(128, 180), 184], REAL = [...range(0, 180), 184, ...range(192, 224)];
let bad = 0; const ok = (v, text) => { if (!v) { bad++; console.log("BAD " + text); } };
// slot: [layer, words]. One tile each of holes 53 and 153 is drawn unlike the same place in every other hole; layer 10 of hole 15 is made for a
// row of ground that is no longer there; slot 126 shares hole 62's picture, but two of its warps have other codes. 117, 217 and 79 are 53, 153, 15.
const KNOWN = { 53: [8, 1], 117: [8, 1], 153: [8, 1], 217: [8, 1], 15: [10, 8], 79: [10, 8], 126: [9, 2] };

// pack
const blocks = new Map([[0x909E9E, "sheet"], [0x8BDAB1, "sheet"]]); let skipped = new Set();
for (let i = 0; i < 256; i++) for (let t = 1; t <= 10; t++) blocks.set(HW.pointer(rom, t, i), t);
let was = 0, now = 0, n = 0, worse = 0, big = 0;
for (const [a] of blocks) {
  const p = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF); let b; try { b = HW.unpack(rom, p); } catch (e) { skipped.add(a); continue; }
  const k = HW.pack(b), u = HW.unpack(k); n++; was += b.size; now += k.length; worse += k.length > b.size; big = Math.max(big, k.length);
  ok(eq(u, b) && u.size === k.length && eq(BallSim.decomp(k, 0), b) && eq(BallSim.decomp(rom, a), b), "pack " + a.toString(16));
}
console.log(`pack: ${n} blocks the same after packing and unpacking, ${now} bytes against the cart's ${was}, ${worse} longer than the cart's, longest ${big}${skipped.size ? `; ${skipped.size} not packed data` : ""}`);
for (const [name, b] of Object.entries({ empty: [], one: [7], run: Array(3000).fill(0), up: range(0, 700).map(v => v & 255), noise: range(0, 5000).map(v => (v * v * 31 + (v >> 3) * 7919) >> 5 & 255) })) ok(eq(HW.unpack(HW.pack(Uint8Array.from(b))), b), "pack " + name);

// layers
const T = [0, 5, 6, 7, 8, 9, 10], book = HW.learn(rom), hits = Object.fromEntries(T.map(t => [t, 0])), distinct = { ...hits }, slips = [], refused = [];
for (const i of REAL) {
  const D = HW.read(rom, i), h = (HW.pointer(rom, 0, i) >> 16 & 0x7F) * 0x8000 + (HW.pointer(rom, 0, i) & 0x7FFF), m = HW.maps(D, book), mine = { 0: HW.header(D).subarray(0, 28), 10: HW.hidden(D) }; m.layers.forEach((l, j) => mine[5 + j] = l);
  for (const t of T) { const theirs = t ? HW.layer(rom, t, i) : rom.subarray(h, h + 28); if (eq(theirs, mine[t])) { hits[t]++; if (DISTINCT.includes(i)) distinct[t]++; continue; }
    const a = words(theirs), b = words(mine[t]), off = a.length === b.length ? a.filter((v, j) => v !== b[j]).length : -1, K = KNOWN[i]; slips.push(`${i} layer ${t} (${off < 0 ? "another length" : off + " of " + a.length})`);
    ok(K && K[0] === t && K[1] === off, `hole ${i}, layer ${t}: ${off} words differ`); }
  const v = HW.validate(D, book); if (v.length) refused.push(`${i}: ${v[0]}`); else if (verbose) console.log(i, "accepted");
}
console.log(`layers: exact of ${REAL.length} slots (${DISTINCT.length} distinct holes) ` + T.map(t => `${t ? "layer " + t : "header"} ${hits[t]} (${distinct[t]})`).join(", ") + `; not: ${slips.join(", ")}; refused: ${refused.join(", ")}`);
ok(refused.map(t => t.split(":")[0]).join() === "126,184", "validate refuses other holes of the game than 126 and 184");

// left out
const L = { exact: 0, same: 0, A: 0, B: 0, tiles: 0, off: 0, seen: 0 }, by = { real: [0, 0, 0], made: [0, 0, 0], near: [0, 0, 0] }, whole = [], blank = "a".repeat(64), looks = v => (v ? book.px(v) || v : blank);
for (const i of DISTINCT) {
  const m = HW.maps(HW.read(rom, i), HW.learn(rom, [i])), spans = [5, 6, 7].every((t, j) => eq(HW.layer(rom, t, i), m.layers[j])); ok(spans, `left out ${i}: rows`); if (!spans) continue;
  const [s, , p] = m.layers.map(words), cols = 4 * (words(HW.header(HW.read(rom, i)))[1] + words(HW.header(HW.read(rom, i)))[2]), how = {}; for (const [l, k] of [[m.made, "made"], [m.missing, "near"]]) for (const [, , , layer, t] of l) how[layer + " " + (p[t / cols | 0] + t % cols - s[t / cols | 0])] = k;
  const d = [0, 0], w = [0, 0]; for (const j of [0, 1]) { const a = words(HW.layer(rom, 8 + j, i)), b = words(m.layers[3 + j]); L.tiles += a.length;
    a.forEach((v, q) => { const c = by[how[8 + j + " " + q] || "real"]; c[0]++; if (v === b[q]) return; c[1]++; d[j]++; if (looks(v) !== looks(b[q]) || v && b[q] && (v ^ b[q]) & 0x1C00) { c[2]++; w[j]++; } }); }
  L.A += !d[0]; L.B += !d[1]; L.exact += !(d[0] + d[1]); L.same += !(w[0] + w[1]); L.off += d[0] + d[1]; L.seen += w[0] + w[1];
  if (!m.missing.length && !m.made.length) { whole.push(i); ok(!(d[0] + d[1]) || KNOWN[i], `left out ${i}: every tile is in other holes, and it differs`); }
  if (verbose && d[0] + d[1]) console.log(`left out ${i}: ${d} tiles differ, ${w} look different, ${m.missing.length} near, ${m.made.length} made`);
}
console.log(`left out: of ${DISTINCT.length} holes ${L.exact} exact (layer 8: ${L.A}, layer 9: ${L.B}), ${L.same} the same picture; ${L.off} of ${L.tiles} words differ, ${L.seen} look different`);
for (const k in by) console.log(`  ${{ real: "as in another hole", made: "put together", near: "nearest" }[k]}: ${by[k][0]} tiles, ${by[k][1]} differ, ${by[k][2]} look different`);
console.log(`  ${whole.length} holes have only tiles that other holes have; of those ${whole.filter(i => !KNOWN[i] || KNOWN[i][0] !== 8).length} are exact`);
ok(by.real[1] <= 2 && L.exact >= 70 && L.same >= 84 && L.seen <= 387, "left out: worse than before");   // the 2: holes 53 and 153

// reject
const flat = (w, d, change = {}) => { const n = w * d, D = { w, d, S: Array(n).fill(1), O: Array(n).fill(0), H: Array(n).fill(1), E: Array(n).fill(0) }; D.O[0] = 0x0C; D.O[n - 1] = D.O[n - 2] = 0x4C; for (const k in change) for (const c in change[k]) D[k][c] = change[k][c]; return D; };
for (const [D, why] of [[flat(6, 5), ""], [flat(60, 60), /2,048/], [flat(6, 5, { O: { 7: 0x62 } }), /freezes/], [flat(6, 5, { O: { 7: 0x61, 9: 0x30 } }), /only one of them/], [flat(6, 5, { O: { 29: 0 } }), /two enemies/], [flat(6, 5, { S: { 29: 6 } }), /stand on/], [flat(9, 5, { O: Object.fromEntries(range(20, 28).map(k => [k, k + 0x2D])) }), /9 kinds/], [flat(9, 5, { O: Object.fromEntries(range(20, 27).map(k => [k, k + 0x2D])) }), ""], [flat(6, 5, { O: { 7: 0xB0 } }), /warps/], [flat(6, 5, { S: { 7: 28 } }), /shape/],
  [flat(6, 5, { O: { 0: 0 } }), /one tee/], [flat(6, 5, { S: { 7: 0 }, O: { 7: 4 } }), /no ground/], [flat(8, 5, { O: Object.fromEntries(range(8, 28).map(k => [k, 2])) }), /most any hole/],
  [flat(10, 10, { O: Object.fromEntries(range(30, 39).map(k => [k, 0xAC + k % 3])) }), /freezes when they run out/], [flat(10, 10, { O: Object.fromEntries(range(30, 33).map(k => [k, 0xAD])) }), ""],   // 9 big Krackos froze the cart
  [flat(10, 10, { O: { ...Object.fromEntries(range(30, 33).map(k => [k, 0xAD])), 50: 2, 51: 0x80, 52: 0xAC, 53: 0x18 } }), /33 of/],
  [flat(10, 10, { O: { ...Object.fromEntries(range(30, 33).map(k => [k, 0xAD])), 50: 2, 51: 0x80, 52: 0xAC } }), ""],   // 32, the most that is let through
  ...[1, 0x27, 0x53, 0x56, 0x7C, 0xA3, 0xAF].map(c => [flat(6, 5, { O: { 7: c } }), /does nothing/]), ...[0x35, 0x59, 0x72, 0x7B].map(c => [flat(6, 5, { O: { 7: c } }), /would not be seen/]), [{ ...flat(6, 5), H: [1] }, /bytes/]]) {
  const v = HW.validate(D, book); ok(why ? v.some(t => why.test(t)) : !v.length, `validate: ${why || "a flat hole"} gave "${v}"`); }
for (const D of [flat(6, 5, { S: { 8: 3 } })]) for (const v of [HW.validate(D), HW.validate(D, book, true)]) ok(v.length === 1 && /dimple/.test(v), `validate: a dimple gave "${v}"`);
for (const [k, v] of [["S", -1], ["S", 1.5], ["S", "1"], ["S", NaN], ["H", -3], ["H", undefined], ["E", 300], ["O", -5], ["O", 2.5], ["O", null]]) for (const r of [HW.validate(flat(6, 5, { [k]: { 8: v } })), HW.validate(flat(6, 5, { [k]: { 8: v } }), book, true)]) ok(r.length === 1 && /^cell 2, 1: layer . has .* whole number/.test(r), `validate: ${k} = ${v} gave "${r}"`);
const gap = flat(6, 5); delete gap.H[8]; ok(/whole number/.test(HW.validate(gap)), "validate: a cell left out");
const l = flat(7, 8); for (let k = 0; k < 56; k++) if (k % 7 > 2 && k > 27) l.S[k] = l.O[k] = 0; l.O[51] = l.O[44] = 0x4C;
ok(HW.validate(l, book).some(t => /no drawing/.test(t)), "an L: its inner corner should have no drawing"); const made = HW.build(l, book, true);
ok(made.near.length && made.packed.length === 10 && made.layers.every((x, j) => eq(HW.unpack(made.packed[j]), x)), "an L: built with the nearest tiles");
console.log(bad ? `${bad} BAD` : "holewrite ok"); process.exit(bad ? 1 : 0);
