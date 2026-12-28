// Checks docs/js/randomizer.js: node tools/randomizer_check.mjs [seeds = 200]
//   each seed twice (the same patch), then on the patch itself, laid over docs/js/holes.bin: its first instructions run (tools/cpu65816.mjs) for every slot give each hole
//   once, the title demos and all other slots get the cart's own; HoleWrite.validate takes every hole; the listed enemies are the ones there; ground, height and rails are the
//   cart's; every route ends in the cup clear of moving Gordos, within the gold limit. Every tenth seed has the extra game mixed in, others lack one of the two shuffles.
//   With the US ROM in roms/ also: only the bytes meant to change do, and the checksum is right.
// node tools/randomizer_check.mjs build seed out.sfc [extra]    the patched ROM, out.ips beside it, and out_flat.sfc: the same holes with each slot's own pointers changed instead, for
//   tools/make_hole.mjs log. Prints the list of what went where and the settings of tools/tests/randomizer.lua (all routes, a course a line)
import fs from "fs";
import { createRequire } from "module";
import { unpack } from "./hole_data.mjs";
import { apply } from "./make_hole.mjs";
import { cpu } from "./cpu65816.mjs";
const need = createRequire(import.meta.url), at = p => new URL("../" + p, import.meta.url), read = p => new Uint8Array(fs.readFileSync(p));
const R = need("../docs/js/randomizer.js"), B = need("../docs/js/ballsim.js"), HW = need("../docs/js/holewrite.js"), lib = { BallSim: B, HoleWrite: HW };
for (const f of ["aces", "routes", "routekinds"]) new Function("window", fs.readFileSync(at(`docs/js/${f}.js`), "utf8"))(lib);
const data = unpack(read(at("docs/js/holes.bin"))), cart = at("roms/Kirby's Dream Course (USA).sfc"), rom = fs.existsSync(cart) && read(cart);
const ok = (c, m) => { if (!c) throw new Error("BAD: " + m); }, off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), MB = 0x100000, HEAD = 0x7FD7, eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const a = process.argv.slice(2);

// what the game would load: the two places the patch changes, run on the patched ROM; without one, on the patched data with a line or two of our own around them
const RTL = 0x6B;
function loader(ips) {
  const r = apply(rom || data, ips), m = new Uint8Array(0x20000), w = (i, v) => { m[i] = v & 255; m[i + 1] = v >> 8; }, c = cpu(r, m, {}); r[0x1322D] = RTL;
  if (!rom) { r.set([0xAD, 0x5E, 0x6A, 0x80, 0], 0x130AD); r[0x130B6] = RTL; }                      // the slot in A, then on into the patch
  return (slot, demo) => { w(0x6A5A, rom ? slot >> 3 : 0); w(0x6A5E, rom ? slot & 7 : slot); w(0xC2, demo); c.call(rom ? 0x82B0A4 : 0x82B0AD); const index = m[0xABB2]; if (!rom) w(0xABB6, index * 3);
    ok((m[0xABB6] | m[0xABB7] << 8) === index * 3, "index times 3"); c.call(0x82B220); return [index, (c.r.A & 255) << 16 | c.r.X]; };
}
function check(r, N, o) {                                                    // one seed; the image of the patch on what the page has
  const img = apply(data, r.ips), load = loader(r.ips), seen = new Set(), sim = img.slice(); let kept = 0;
  for (let s = 0; s < 256; s++) { const own = HW.pointer(data, 2, s); ok(eq(load(s, 1), [s, own]), `slot ${s} in a demo`); if (s >= N) ok(eq(load(s, 0), [s, own]), `slot ${s} is not the cart's`); }
  ok(r.courses.length === N / 8, "courses");
  r.courses.forEach((c, k) => { const lim = img.subarray(0xC735 + 4 * k, 0xC738 + 4 * k); ok(eq([...lim], [c.bronze, c.silver, c.gold]) && c.bronze < 256, "medal limits");
    ok(c.holes.reduce((n, h) => n + h.route.length, 0) <= c.gold, "gold is out of reach");
    for (let i = 0; i < 5; i++) { const e = img.subarray(0xCAD7 + 70 * k + 14 * i), t = e[1] | e[2] << 8; ok(t === c.silver + 4 * i && e.subarray(6, 14).reduce((x, y) => x + y) === t, "ranking entry"); }
    c.holes.forEach((h, j) => { const [index, p] = load(8 * k + j, 0); ok(h.slot === 8 * k + j && index === h.index && !seen.has(index) && index < N && index === (h.from.extra ? 64 : 0) + h.from.course * 8 + h.from.hole - 9, "order"); seen.add(index); if (!o.holes) ok(index === h.slot, "a hole moved");
      const D = HW.read(data, index), O = HW.unpack(img, off(p)), bad = HW.validate({ ...D, O }), foe = v => v >= 0x40 && v < 0x58; ok(!bad.length, `hole ${index}: ${bad}`); ok((off(p) & 0x7FFF) + O.size <= 0x8000, "over the end of a bank");
      ok(O.every((v, i) => foe(v) ? foe(D.O[i]) && h.enemies.some(e => e.x === i % D.w && e.y === (i / D.w | 0) && e.code === v && e.was === D.O[i]) : v === D.O[i]) && h.enemies.length === D.O.filter(foe).length, "objects"); if (!o.enemies) ok(eq(O, D.O), "an enemy changed");
      const t = off(0x88AD70) + 3 * index; sim.set([p & 255, p >> 8 & 255, p >> 16], t); const b = B.create(sim, "us", index);
      const used = [0, 1].map(slope => { b.reset(); let e, n = 0; while (e !== "cup") { ok(n < h.route.length && (!n || e === "stopped"), `hole ${index} after stroke ${n}: ${e}`); const [aim, power, side, top, fly] = h.route[n++];
        b.launch({ aim, power, spin: [side, top], fly: !!fly }); if (slope) { b.ram[0x6A72] = 2; b.ram[0xDA3A] = 0xB0; b.ram[0xDA3B] = 7; } e = b.run(4000).pop().end; ok(!b.events.some(v => v.moving != null), `hole ${index}: a moving Gordo`); } return n; });
      ok(Math.max(...used) === h.route.length, "a stroke too many");
      kept += h.kept > 0; }); });
  ok(seen.size === N, "a hole is missing");
  if (rom) { const n = apply(rom, r.ips); let sum = 0, old = 0; const may = i => i >= HEAD && i < HEAD + 9 || i >= 0x130B2 && i < 0x130B6 || i >= 0x13220 && i < 0x13226 || i >= 0xC735 && i < 0xC735 + N / 2 || i >= 0xCAD7 && i < 0xCAD7 + N / 8 * 70 && ((i - 0xCAD7) % 14 > 5 || [1, 2].includes((i - 0xCAD7) % 14));
    for (let i = 0; i < n.length; i++) { sum += n[i]; if (i < MB && n[i] !== rom[i]) ok(may(i), "changed byte " + i.toString(16)); } old = n[HEAD + 7] | n[HEAD + 8] << 8;
    ok((sum & 0xFFFF) === old && (old ^ 0xFFFF) === (n[HEAD + 5] | n[HEAD + 6] << 8), "checksum"); }
  return kept;
}
if (a[0] === "build") {
  const N = a[3] ? 128 : 64, r = R.make(data, a[1], { extra: !!a[3] }, lib); check(r, N, r.options); const out = apply(rom, r.ips), flat = out.slice(), table = off(0x88A770), order = [...out.subarray(MB + 67, MB + 67 + N)];
  order.forEach((i, s) => { for (let t = 0; t < 11; t++) for (let k = 0; k < 3; k++) flat[table + t * 0x300 + s * 3 + k] = t === 2 ? out[MB + 67 + N + 3 * i + k] : rom[table + t * 0x300 + i * 3 + k]; });
  fs.writeFileSync(a[2], out); fs.writeFileSync(a[2].replace(/\.sfc$/, ".ips"), r.ips); fs.writeFileSync(a[2].replace(/\.sfc$/, "_flat.sfc"), flat);
  for (const c of r.courses) { console.log(`${c.extra ? "extra " : ""}course ${c.course}: gold ${c.gold}, silver ${c.silver}, bronze ${c.bronze}`);
    for (const h of c.holes) console.log(`  hole ${h.hole} (slot ${h.slot}): ${h.from.extra ? "extra " : ""}${h.from.course}-${h.from.hole}, ${h.enemies.map(e => e.code.toString(16) + (e.ability && " " + e.ability)).join(", ")}; ${h.route.length} strokes${h.kept ? ["", ", in the air as before", ", enemies as before"][h.kept] : ""}`);
    console.log(`  ROUTES="${c.holes.map(h => h.slot + " " + h.route.map(s => s.join(":")).join("/")).join(";")}"`); }
} else {
  const n = +a[0] || 200, t0 = Date.now(), patches = new Set(); let kept = 0, holes = 0, most = 0, slow = 0;
  for (let i = 0; i < n; i++) { const o = { holes: i % 10 !== 1, enemies: i % 10 !== 2, extra: i % 10 === 3 }, t = Date.now(), r = R.make(data, "seed " + i, o, lib); slow = Math.max(slow, Date.now() - t); const N = o.extra ? 128 : 64;
    kept += check(r, N, o); holes += N; most = Math.max(most, r.ips.length); patches.add(Buffer.from(r.ips).toString("latin1")); if (i < 5) ok(eq(R.make(data, ` seed ${i} `, o, lib).ips, r.ips), "the same seed gave another patch"); }
  ok(patches.size === n, "two seeds alike"); let e = ""; try { R.make(data, "  ", {}, lib); } catch (x) { e = x.message; } ok(/seed/.test(e), "an empty seed was taken");
  console.log(`${n} seeds, ${holes} holes, all finished; enemies in the air put back on ${kept}; patches up to ${most} bytes, ${slow} ms at most to make one; ${Math.round((Date.now() - t0) / 1000)} s${rom ? "" : "; no ROM: checksum not checked"}\nrandomizer ok`);
}
