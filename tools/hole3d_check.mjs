// Checks docs/js/hole3d.js: node tools/hole3d_check.mjs [us | jp: only that cart, so the two can run side by side]
// The solid for 3D printing must be closed (every triangle edge has its opposite), face outwards and hold the volume the
// heights add up to: on made-up holes with all 27 shapes and random cliffs and gaps (no ROM needed), then on every hole
// of the carts in roms/. There, the simulator's rolling ball must also lie on the drawn surface.
import { readFileSync, existsSync } from "fs";
import { createRequire } from "module";
const BallSim = createRequire(import.meta.url)("../docs/js/ballsim.js");
const window = {};
for (const f of ["hole3d.js", "holeview.js"]) new Function("window", "matchMedia", readFileSync(new URL("../docs/js/" + f, import.meta.url), "utf8"))(window, null);
const { HoleView: HV, Hole3D: D3 } = window;
const CARTS = [["Kirby's Dream Course (USA).sfc", "us"], ["Kirby Bowl (Japan).sfc", "jp"]].filter(c => !process.argv[2] || c[1] === process.argv[2]);
let bad = 0; const fail = (...a) => { bad++; if (bad < 20) console.log(...a); };

function volume(t) { let v = 0; for (let i = 0; i < t.length; i += 9) v += t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]); return v / 6; }
function closed(t) {
  const n = new Map(), id = new Map(), P = i => { const k = t[i] + "," + t[i + 1] + "," + t[i + 2]; if (!id.has(k)) id.set(k, id.size); return id.get(k); };
  for (let i = 0; i < t.length; i += 9) { const c = [P(i), P(i + 3), P(i + 6)]; if (new Set(c).size < 3) return "a triangle without area";
    for (let j = 0; j < 3; j++) { const a = c[j], b = c[(j + 1) % 3], k = a < b ? a * 1e6 + b : b * 1e6 + a; n.set(k, (n.get(k) || 0) + (a < b ? 1 : -1)); } }
  let open = 0; for (const v of n.values()) if (v) open++; return open ? open + " open edges" : "";
}
// the same volume from the heights alone: each half-cell triangle's area times its mean height
function expected(h, mm, base, hz) {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0, lo = 1e9; const cells = [];
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) { const c = HV.SH[h.S[y * h.w + x]]; if (!c) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    const z = HV.cellTris(c).map(({ t }) => t.reduce((s, [u, v]) => { const q = HV.zAt(c, h.H[y * h.w + x], u, v); lo = Math.min(lo, q); return s + q / 3; }, 0) / 8); cells.push(z.reduce((a, b) => a + b, 0)); }
  const k = mm / Math.max(x1 - x0, y1 - y0); return k * k * ((x1 - x0) * (y1 - y0) * base + cells.reduce((s, z) => s + (z - lo + 0.5) * hz * k, 0));
}
function check(h, name) {
  for (const hz of [D3.HZ.look, D3.HZ.phys]) {
    const g = D3.solid(h, { mm: 150, base: 3, hz, marks: false }), c = closed(g.tris), v = volume(g.tris), want = expected(h, 150, 3, hz);
    if (c) fail(name, c); if (Math.abs(v / want - 1) > 1e-4) fail(name, "volume", v, "not", want);
    if (Math.abs(Math.max(g.size[0], g.size[1]) - 150) > 1e-6) fail(name, "size", g.size);
  }
  const m = D3.solid(h, { marks: true }), n = D3.solid(h, { marks: false }), c = closed(m.tris), s = D3.stl(m.tris, name);
  if (c) fail(name, "with markers:", c); if (volume(m.tris) < volume(n.tris) - 1e-3) fail(name, "a marker faces inwards");
  for (const full of [true, false]) { const v = D3.meshes(h, D3.HZ.look, full); if (v.data.length % 33 || !Number.isFinite(v.data.reduce((a, b) => a + b, 0))) fail(name, "the view's triangles", full); }   // 11 numbers a corner, all real
  if (s.length !== 84 + m.tris.length / 9 * 50 || new DataView(s.buffer).getUint32(80, true) !== m.tris.length / 9) fail(name, "STL length");
}
let seed = 1; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
for (let k = 0; k < 200; k++) {
  const w = 6 + rnd(6), d = 5 + rnd(6), n = w * d, h = { w, d, S: [], O: [], H: [] };
  for (let i = 0; i < n; i++) { h.S.push(k ? rnd(9) ? 1 + rnd(27) : 0 : i % 28); h.H.push(2 + rnd(k % 2 ? 3 : 9)); h.O.push([0, 0, 0, 2, 8, 12, 0x41, 0x72, 0x80, 0x98, 0xAC, 0xB0][rnd(12)]); }
  check(h, "made-up hole " + k);
}
console.log("200 made-up holes checked");
{ // the view's light: a flat hole is lit all over; a wall throws its shadow to the right (away from the sun) and not to the left
  const flat = { w: 12, d: 6, S: Array(72).fill(1), O: Array(72).fill(0), H: Array(72).fill(2) }, at = (h, x, y) => { const b = D3.bake(h, D3.HZ.look); return b.px[((y * 12) * b.w + x * 12) * 4 + 1]; };
  if (at(flat, 7, 3) !== 255) fail("a flat hole has a shadow"); for (let y = 0; y < 6; y++) flat.H[y * 12 + 5] = 8;
  if (at(flat, 6.5, 3) !== 0) fail("the wall throws no shadow"); if (at(flat, 4, 3) !== 255) fail("a shadow on the sunny side"); }
let holes = 0, rolled = 0, off = 0, worst = 0;
for (const [name, ver] of CARTS) {
  if (!existsSync("roms/" + name)) { console.log("skip", name); continue; }
  const rom = new Uint8Array(readFileSync("roms/" + name));
  for (let i = 0; i < 256; i++) { let h; try { h = HV.loadHole(rom, HV.BASE[ver], i); } catch { continue; } if (!h.S.some(s => HV.SH[s]) || h.S.length < h.w * h.d) continue; holes++; check(h, name + " " + i); }
  if (ver === "us") for (let i = 0; i < 64; i++) for (const aim of [0, 90, 200]) {
    const h = HV.loadHole(rom, HV.BASE.us, i), sim = BallSim.create(rom, "us", i, {}); try { sim.launch({ aim, power: 25, spin: [6, 6], fly: false }); } catch { continue; }
    for (const s of sim.run(1500)) { if (s.air || s.end) continue; const z = D3.heightAt(h, s.x, s.y); if (z == null) continue; const e = Math.abs(s.z * 65536 / 0x5A82 - 1 - z); rolled++; if (e > 0.15) off++; else worst = Math.max(worst, e); }
  }
}
if (rolled) { console.log(`${rolled} rolling passes: ${(100 - off / rolled * 100).toFixed(2)}% on the surface (within 0.15 of a step; those are at most ${worst.toFixed(3)} off)`); if (off / rolled > 0.02) fail("the ball leaves the drawn surface"); }
// whole courses: every cell of the eight holes is on the grid once, and the grid is a closed solid too; the print set's ZIP is read back
let courses = 0;
for (const [name, ver] of CARTS) if (existsSync("roms/" + name)) {
  const rom = new Uint8Array(readFileSync("roms/" + name));
  for (const c of [...Array(20).keys(), 24, 25, 26, 27]) { const g = HV.loadCourse(rom, HV.BASE[ver], c * 8), n = a => a.reduce((s, v) => s + !!HV.SH[v], 0); let want = 0; courses++;
    g.parts.forEach(p => { const h = HV.loadHole(rom, HV.BASE[ver], p.i); want += n([...h.S].slice(0, h.w * h.d)); });
    if (n([...g.S]) !== want) fail(name, "course", c, "cells", n([...g.S]), "not", want); const e = closed(D3.solid(g, { mm: 300 }).tris); if (e) fail(name, "course", c, e); }
}
const crc32 = b => { let c = 0xFFFFFFFF; for (const v of b) { c = (c ^ v) >>> 0; for (let k = 0; k < 8; k++) c = c % 2 ? (c >>> 1 ^ 0xEDB88320) >>> 0 : c >>> 1; } return (c ^ 0xFFFFFFFF) >>> 0; };
if (crc32(Buffer.from("123456789")) !== 0xCBF43926) fail("the check's own CRC");
const files = [["a.stl", Uint8Array.of(1, 2, 3)], ["b.stl", new Uint8Array(1000).fill(7)]], z = Buffer.concat(HV.zip(files)), end = z.length - 22;
if (z.readUInt32LE(end) !== 0x06054B50 || z.readUInt16LE(end + 10) !== 2) fail("ZIP end record");
for (let at = z.readUInt32LE(end + 16), k = 0; k < 2; k++) { const len = z.readUInt32LE(at + 20), o = z.readUInt32LE(at + 42), nl = z.readUInt16LE(at + 28), d = z.subarray(o + 30 + nl, o + 30 + nl + len);
  if (z.toString("latin1", at + 46, at + 46 + nl) !== files[k][0] || Buffer.compare(d, Buffer.from(files[k][1])) || z.readUInt32LE(at + 16) !== crc32(d)) fail("ZIP entry", k); at += 46 + nl; }
console.log(bad ? bad + " bad" : `ok: ${holes} cart holes, ${courses} whole courses, the print set`);
process.exit(bad ? 1 : 0);
