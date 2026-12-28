// Checks docs/js/hole3d.js: node tools/hole3d_check.mjs [us | jp | none: only that cart] [1/4: the first of four parts, to run side by side]
// The solid for 3D printing must be closed (every triangle edge has its opposite), face outwards and hold the volume the
// heights add up to: on made-up holes with all 27 shapes and random cliffs and gaps (no ROM needed), then on every hole
// of the carts in roms/. The colours, the pieces cut for a bed, the nameplate and the 3MF are held to the same. There, the simulator's rolling ball must also lie on the drawn surface.
import { readFileSync, existsSync } from "fs";
import { createRequire } from "module";
const BallSim = createRequire(import.meta.url)("../docs/js/ballsim.js");
const window = { BallSim };
for (const f of ["hole3d.js", "holeview.js"]) new Function("window", "matchMedia", readFileSync(new URL("../docs/js/" + f, import.meta.url), "utf8"))(window, null);
const { HoleView: HV, Hole3D: D3 } = window;
const CARTS = [["Kirby's Dream Course (USA).sfc", "us"], ["Kirby Bowl (Japan).sfc", "jp"]].filter(c => !process.argv[2] || c[1] === process.argv[2]);
const [PART, OF] = (process.argv[3] || "1/1").split("/").map(Number), mine = i => i % OF === PART - 1;
if (!(PART >= 1 && PART <= OF)) throw new Error("parts count from 1: " + process.argv[3]);
let bad = 0; const fail = (...a) => { bad++; if (bad < 20) console.log(...a); };

function volume(t) { let v = 0; for (let i = 0; i < t.length; i += 9) v += t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]); return v / 6; }
function closed(t) {
  const n = new Map(), num = new Map(), id = new Map(), N = v => { let k = num.get(v); if (k == null) num.set(v, k = num.size); return k; };   // each number, then each corner, gets a small whole number
  const P = i => { const q = (N(t[i]) * 131072 + N(t[i + 1])) * 131072 + N(t[i + 2]); let k = id.get(q); if (k == null) id.set(q, k = id.size); return k; };
  for (let i = 0; i < t.length; i += 9) { const c = [P(i), P(i + 3), P(i + 6)]; if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) return "a triangle without area";
    for (let j = 0; j < 3; j++) { const a = c[j], b = c[(j + 1) % 3], k = a < b ? a * 67108864 + b : b * 67108864 + a; n.set(k, (n.get(k) || 0) + (a < b ? 1 : -1)); } }
  let open = 0; for (const v of n.values()) if (v) open++; if (num.size > 131072) return "too many numbers to check"; return open ? open + " open edges" : "";
}
// the same volume from the heights alone: each half-cell triangle's area times its mean height
const solid = (h, o) => { const p = D3.print(h, { details: false, ...o }).pieces[0]; return { tris: D3.joined(p), size: p.size }; };
function expected(h, mm, base, hz, plate = true) {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0, lo = 1e9; const cells = [];
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) { const c = HV.SH[h.S[y * h.w + x]]; if (!c) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    const z = HV.cellTris(c).map(({ t }) => t.reduce((s, [u, v]) => { const q = HV.zAt(c, h.H[y * h.w + x], u, v); lo = Math.min(lo, q); return s + q / 3; }, 0) / 8); cells.push(z.reduce((a, b) => a + b, 0)); }
  const k = mm / Math.max(x1 - x0, y1 - y0); return k * k * ((plate ? (x1 - x0) * (y1 - y0) : cells.length) * base + cells.reduce((s, z) => s + (z - lo + 0.5) * hz * k, 0));
}
function check(h, name) {
  for (const hz of [D3.HZ.look, D3.HZ.phys]) {
    const g = solid(h, { mm: 150, base: 3, hz, marks: false }), c = closed(g.tris), v = volume(g.tris), want = expected(h, 150, 3, hz);
    if (c) fail(name, c); if (Math.abs(v / want - 1) > 1e-4) fail(name, "volume", v, "not", want);
    if (Math.abs(Math.max(g.size[0], g.size[1]) - 150) > 1e-6) fail(name, "size", g.size);
  }
  const m = solid(h, { marks: true }), n = solid(h, { marks: false }), c = closed(m.tris), s = D3.stl(m.tris, name);
  if (c) fail(name, "with markers:", c); if (volume(m.tris) < volume(n.tris) - 1e-3) fail(name, "a marker faces inwards");
  for (const full of [true, false]) { const v = D3.meshes(h, D3.HZ.look, full); if (v.data.length % 33 || !Number.isFinite(v.data.reduce((a, b) => a + b, 0))) fail(name, "the view's triangles", full); }   // 11 numbers a corner, all real
  if (s.length !== 84 + m.tris.length / 9 * 50 || new DataView(s.buffer).getUint32(80, true) !== m.tris.length / 9) fail(name, "STL length");
  // every part of every piece closed; the colours, and the pieces cut for a bed, are the same ground shared out
  const want = expected(h, 150, 3, D3.HZ.look), all = (what, o, vol, most) => { let v = 0; const p = D3.print(h, o); for (const q of p.pieces) { if (most && Math.max(q.size[0], q.size[1]) > most + 0.01) fail(name, what, "a piece is", q.size); for (const r of q.parts) { const c = closed(r.tris), w = volume(r.tris); if (c) fail(name, what, q.name, r.name, c); if (w <= 0) fail(name, what, r.name, "faces inwards"); v += w; } }
    if (vol && Math.abs(v / vol - 1) > 1e-4) fail(name, what, "volume", v, "not", vol); if (Math.abs(p.cm3 * 1000 / v - 1) > 1e-4) fail(name, what, "cm3"); return p; };
  const bare = { marks: false, details: false };
  all("colours", { ...bare, colours: 99 }, want); all("cut", { ...bare, bed: 70 }, want, 70); all("no plate", { ...bare, plate: false }, expected(h, 150, 3, D3.HZ.look, false));
  const full = all("everything", { colours: 4, checks: true, text: "Hole 1", path: [{ x: 1.5, y: 1.5 }, { x: 2.5, y: 1.5 }] }); if (full.pieces[0].parts.length > 4) fail(name, "more than four colours");
  // what stands on the ground stays inside its piece, so cut pieces fit together; no two parts of a piece share a name (each is a file)
  const dots = Array.from({ length: h.w * h.d * 3 }, (_, i) => ({ x: (i * 0.37) % h.w, y: Math.floor(i * 0.37 / h.w) % h.d + 0.99 })), cutUp = all("cut, with everything", { colours: 99, bed: 70, path: dots }, 0, 70);
  for (const q of cutUp.pieces) { const names = q.parts.map(r => r.name); if (new Set(names).size < names.length) fail(name, "two parts with one name", names.join()); if (q.size.slice(0, 2).some(v => Math.abs(v / cutUp.k - Math.round(v / cutUp.k)) > 1e-3)) fail(name, "something sticks out of a piece", q.size.map(v => v / cutUp.k)); }
  if (cut3mf++ % 8 === 0) { const f = D3.threemf(full.pieces[0], "a & b"), xml = new TextDecoder().decode(f[2][1]); let i = 0;   // the 3MF read back: the same parts, closed
    for (const [, o] of xml.matchAll(/<mesh>(.*?)<\/mesh>/g)) { const v = [...o.matchAll(/<vertex x="(.*?)" y="(.*?)" z="(.*?)"/g)].map(m => m.slice(1).map(Number)), t = [...o.matchAll(/v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].flatMap(m => m.slice(1).flatMap(k => v[k])), c = closed(t), was = volume(full.pieces[0].parts[i++].tris);
      if (c) fail(name, "3MF", c); if (Math.abs(volume(t) / was - 1) > 1e-3) fail(name, "3MF volume"); }
    if (i !== full.pieces[0].parts.length || !xml.includes("a &#38; b")) fail(name, "3MF parts"); }
}
let cut3mf = 0, seed = 1; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
for (let k = 0; k < 200; k++) {
  const w = 6 + rnd(6), d = 5 + rnd(6), n = w * d, h = { w, d, S: [], O: [], H: [] };
  for (let i = 0; i < n; i++) { h.S.push(k ? rnd(9) ? 1 + rnd(27) : 0 : i % 28); h.H.push(2 + rnd(k % 2 ? 3 : 9)); h.O.push([0, 0, 0, 2, 8, 12, 0x41, 0x72, 0x80, 0x98, 0xAC, 0xB0][rnd(12)]); }
  if (mine(k)) check(h, "made-up hole " + k);
}
console.log("200 made-up holes checked");
{ // the view's light: a flat hole is lit all over; a wall throws its shadow to the right (away from the sun) and not to the left
  const flat = { w: 12, d: 6, S: Array(72).fill(1), O: Array(72).fill(0), H: Array(72).fill(2) }, at = (h, x, y) => { const b = D3.bake(h, D3.HZ.look); return b.px[((y * 12) * b.w + x * 12) * 4 + 1]; };
  if (at(flat, 7, 3) !== 255) fail("a flat hole has a shadow"); for (let y = 0; y < 6; y++) flat.H[y * 12 + 5] = 8;
  if (at(flat, 6.5, 3) !== 0) fail("the wall throws no shadow"); if (at(flat, 4, 3) !== 255) fail("a shadow on the sunny side"); }
{ // the nameplate: on the plate, or a piece of its own when the hole is cut or has no plate; letters it lacks are left out
  const h = { w: 12, d: 6, S: Array(72).fill(1), O: Array(72).fill(0), H: Array(72).fill(2) }, n = o => D3.print(h, { text: "Course 1", ...o }).pieces.map(p => p.name).join();
  if (n({}) !== "hole" || n({ plate: false }) !== "hole,nameplate" || n({ bed: 100 }) !== "row 1 piece 1,row 1 piece 2,nameplate") fail("nameplate", n({}), n({ plate: false }), n({ bed: 100 }));
  if (Math.abs(D3.print(h, { text: "x" }).pieces[0].size[1] - 84) > 0.01 || D3.lettersOf("a_b") !== "A B") fail("nameplate size");
  for (const code of [0x0C, 0x08, 0x70, 0xB0, 0x41]) { const one = { w: 5, d: 5, S: Array(25).fill(1), O: Array.from({ length: 25 }, (_, i) => i === 12 ? code : 0), H: Array(25).fill(2) }, top = q => q.tris.reduce((m, v, i) => i % 3 === 2 ? Math.max(m, v) : m, 0);   // raised checks bury no marker and no dot, however small the print
    const on = o => D3.print(one, { cell: 3, colours: 99, checks: true, ...o }).pieces[0].parts, ps = on({ path: [{ x: 1.2, y: 1.2 }] }), sq = top(ps.find(q => q.name === "dark squares")); if (top(ps.find(q => q.name === "shot")) < sq + 0.3) fail("a shot's dot is buried");
    const mid = q => { for (let i = 0; i < q.tris.length; i += 9) { const c = j => (q.tris[i + j] + q.tris[i + j + 3] + q.tris[i + j + 6]) / 3; if (c(0) > 6.01 && c(0) < 8.99 && c(1) > 6.01 && c(1) < 8.99 && c(2) > sq - 0.1) return true; } return false; };
    if (mid(ps.find(q => q.name === "dark squares"))) fail("raised squares round marker", code.toString(16)); }
  const thin = { w: 2, d: 6, S: Array(12).fill(1), O: Array(12).fill(0), H: Array(12).fill(2) }, plate = D3.print(thin, { cell: 2, text: "2P extra course 1 hole 1" }).pieces.at(-1);   // too narrow for its letters: a plate of its own, at a size that prints
  if (plate.name !== "nameplate" || plate.size[0] < 70) fail("a nameplate too small to read", plate.name, plate.size);
  const slope = { w: 1, d: 1, S: [5], O: [0x41], H: [2] }, on = D3.print(slope, { mm: 40, hz: D3.HZ.phys, colours: 99 }).pieces[0].parts.find(p => p.name === "enemies").tris; let low = 1e9; for (let i = 0; i < on.length; i += 3) low = Math.min(low, on[i + 2]);
  if (low > 3 + 0.5 * D3.HZ.phys * 40 + 0.23 * D3.HZ.phys * 40) fail("an enemy on a slope hangs over it", low);
  for (const o of [{ mm: 60, hz: D3.HZ.look / 2 }, { mm: 150 }]) { const p = D3.print({ ...h, w: 24, d: 3 }, { colours: 4, marks: false, ...o }).pieces[0].parts.find(q => q.name === "dark squares").tris; let a = 1e9, b = 0; for (let i = 2; i < p.length; i += 3) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } if (b - a < 0.79) fail("the colour is too thin to print:", b - a, "mm"); }
  const t = D3.print(h, { text: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.!'", colours: 99, plate: false, marks: false }).pieces[1].parts[1].tris; if (closed(t)) fail("letters", closed(t)); }
// marble holes, coasters, key rings, magnets and press-in colours: every part closed and facing outwards, nothing off the bed, cup, rim and gaps where they belong
const span = (t, c) => { let a = 1e9, b = -1e9; for (let i = c; i < t.length; i += 3) { a = Math.min(a, t[i]); b = Math.max(b, t[i]); } return [a, b]; };
function under(t, x, y) { let z = -1e9; for (let i = 0; i < t.length; i += 9) { const [ax, ay, , bx, by, , cx, cy] = t.subarray(i, i + 9), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) z = Math.max(z, u * t[i + 2] + v * t[i + 5] + (1 - u - v) * t[i + 8]); } return z; }   // the top surface at a point
let made = 0, laid = 0;
const page = k => ({ base: 3, marks: true, details: true, ...HV.KINDS[k].o });   // as the page asks for it
function kinds(h, name) {
  const go = (what, o, most) => { let p; try { p = D3.print(h, o); } catch (e) { if (!/no level square/.test(e.message)) fail(name, what, e.message); return null; } made++; for (const q of p.pieces) { for (const r of q.parts) { const c = closed(r.tris), v = volume(r.tris); if (c) fail(name, what, q.name, r.name, c); if (!(v > 0)) fail(name, what, r.name, "volume", v); }
    if (most && Math.max(q.size[0], q.size[1]) > most + 0.01) fail(name, what, "a piece is", q.size); if (q.placed && closed(q.placed.tris)) fail(name, what, "in place", closed(q.placed.tris)); } return p; };
  for (const colours of [0, 4]) { const k = 22, o = { cell: k, ...page("marble"), colours }, p = go("marble", o); if (!p) continue; go("marble, cut", { ...o, bed: 174, snap: true }, 174);
    const t = D3.joined(p.pieces[0]), plain = D3.print(h, { cell: k }).pieces[0].size, deep = []; if (p.pieces[0].size.slice(0, 2).some((v, c) => v < plain[c] || v > plain[c] + 12.01)) fail(name, "the rim", p.pieces[0].size, plain);
    const [x0, y0] = p.pieces[0].at.map(v => v * k); for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) if (HV.SH[h.S[y * h.w + x]]) { const z = [[0.5, 0.5], [0.2, 0.5], [0.02, 0.02]].map(([u, v]) => under(t, (x + u) * k - x0, (y + v) * k - y0)); if (z[2] - z[0] > 14.9 && z[2] - z[1] > 14.9 && z[2] - z[0] < 15.1) deep.push(z[0]); }
    if (deep.length !== 1 || deep[0] < 1.19) fail(name, "cups", deep.join()); }
  const c = go("coaster", { mm: 96, ...page("coaster"), colours: 4 }), s = c && c.pieces[0].size; if (s && (Math.abs(s[0] - 96) > 0.01 || Math.abs(s[1] - 96) > 0.01 || s[2] > 5.01)) fail(name, "coaster", s);
  go("key ring", { mm: 46, ...page("key"), colours: 4 }); go("magnet", { mm: 50, ...page("magnet") }); go("tray", { mm: 190, ...page("tray"), colours: 4 });
  for (const o of [{ cell: 14 }, { cell: 12, bed: 120, snap: true }]) { const p = go("press-in", { ...o, press: 0.2 }, o.bed); if (!p) continue;
    const base = p.pieces.filter(q => !q.side), light = p.pieces.filter(q => /light sheets$/.test(q.name)); if (light.length) laid++;
    if (!!p.sheets !== !!light.length && !o.bed) fail(name, "sheets", p.sheets, light.length);
    for (const q of light) { const b = base.find(r => (r.name + " light sheets").endsWith(q.name) || r.name + " light sheets" === q.name || base.length === 1), bt = D3.joined(b), off = [0, 1].map(c => (q.from[c] - b.at[c]) * p.k), t = q.placed.tris; let hit = 0, n = 0;   // in place, the sheet lies on its base and touches nothing beside it
      if (Math.abs(span(D3.joined(q), 2)[0]) > 1e-3) fail(name, "a sheet that doesn't lie flat"); if (o.bed) continue;
      for (let i = 0; i < t.length; i += 9 * 7) { const m = [0, 1, 2].map(c => (t[i + c] + t[i + 3 + c] + t[i + 6 + c]) / 3), N = D3.stl(t.subarray(i, i + 9)), z = new DataView(N.buffer).getFloat32(92, true); if (z > -0.9) continue; n++; const g = under(bt, m[0] + off[0], m[1] + off[1]); if (g > m[2] + 1e-3) hit++; else if (m[2] - g > 1e-3 && m[2] - g < 1.3 && Math.abs(m[2] - g - 0.2) > 0.01) hit++; }   // a rail passes 0.2 mm over the dark squares
      if (!n || hit) fail(name, "a sheet that doesn't fit", hit, "of", n); } }
}
let holes = 0, rolled = 0, off = 0, worst = 0;
for (const [name, ver] of CARTS) {
  if (!existsSync("roms/" + name)) { console.log("skip", name); continue; }
  const rom = new Uint8Array(readFileSync("roms/" + name));
  for (let i = 0; i < 256; i++) { if (!mine(i)) continue; let h; try { h = HV.loadHole(rom, HV.BASE[ver], i); } catch { continue; } if (!h.S.some(s => HV.SH[s]) || h.S.length < h.w * h.d) continue; holes++; check(h, name + " " + i); if (ver === "us" && i < 64 || i % 8 === 0) kinds(h, name + " " + i); }
  if (ver === "us") for (let i = 0; i < 64; i++) if (mine(i)) for (const aim of [0, 90, 200]) {
    const h = HV.loadHole(rom, HV.BASE.us, i), sim = BallSim.create(rom, "us", i, {}); try { sim.launch({ aim, power: 25, spin: [6, 6], fly: false }); } catch { continue; }
    for (const s of sim.run(1500)) { if (s.air || s.end) continue; const z = D3.heightAt(h, s.x, s.y); if (z == null) continue; const e = Math.abs(s.z * 65536 / 0x5A82 - 1 - z); rolled++; if (e > 0.15) off++; else worst = Math.max(worst, e); }
  }
}
{ // courses built from any holes, and press-in colours: one colour a bed
  const f = "roms/" + CARTS[0]?.[0]; if (CARTS[0]?.[1] === "us" && existsSync(f)) { const rom = new Uint8Array(readFileSync(f)), any = [...Array(160).keys(), ...Array(32).keys()].map((v, i) => i < 160 ? v : 192 + v);
    for (let n = 1; n <= 18; n++) { if (n % OF !== PART % OF) continue; const ids = [...new Set(Array.from({ length: n }, (_, j) => any[(n * 53 + j * 71) % 192]))], h = HV.loadCourse(rom, HV.BASE.us, ids), p = D3.print(h, { cell: 8, bed: 174, snap: true, colours: n % 2 * 4 });
      if (h.parts.map(q => q.i).join() !== ids.join()) fail("built course", n, "order"); for (const q of p.pieces) { if (Math.max(q.size[0], q.size[1]) > 174.01) fail("built course", n, q.size); for (const r of q.parts) if (closed(r.tris)) fail("built course", n, q.name, closed(r.tris)); } }
    const p = D3.print(HV.loadHole(rom, HV.BASE.us, 0), { mm: 220, press: 0.2, bed: 174, snap: true }), at = D3.plates(p, [180, 180]), on = new Map(); if (new Set(p.pieces.flatMap(q => q.parts.map(r => r.col))).size !== 3) fail("press-in", "not three colours");
    p.pieces.forEach((q, i) => { const b = at.beds.findIndex(([x, y]) => at.at[i][0] >= x && at.at[i][0] < x + 180 && at.at[i][1] >= y && at.at[i][1] < y + 180), c = q.parts[0].col; if (b < 0 || on.has(b) && on.get(b) !== c) fail("press-in", "colours share a bed", q.name, b); on.set(b, c); }); } }
{ // the estimate against Bambu Studio 2.8, X1 Carbon, 0.2 mm, 15% inside: [hole, size, grams, minutes]
  const f = "roms/" + CARTS[0]?.[0]; if (CARTS[0]?.[1] === "us" && PART === 1 && existsSync(f)) { const rom = new Uint8Array(readFileSync(f));
    for (const [i, o, g, min] of [[0, { mm: 100 }, 37.5, 70], [0, { mm: 150 }, 91.9, 143], [0, { mm: 220 }, 220, 292], [5, { mm: 150 }, 152, 192], [32, { mm: 150 }, 146, 187], [38, { mm: 220 }, 186, 201], [22, { mm: 150 }, 76.1, 108], [0, { cell: 22, ...page("marble"), checks: false }, 299, 311], [22, { cell: 14, ...page("marble"), rim: { t: 6, h: 9 }, checks: false }, 174, 202], [32, { mm: 96, ...page("coaster"), checks: false }, 24.2, 35.4], [32, { mm: 190, ...page("tray"), checks: false }, 254, 257], [32, { mm: 46, ...page("key"), checks: false }, 9.45, 22.5], [5, { mm: 50, ...page("magnet"), checks: false }, 12.5, 25.8], [0, { mm: 170, press: 0.2, checks: false }, 139, 228]]) {
      const e = D3.estimate(HV.loadHole(rom, HV.BASE.us, i), { checks: true, ...o }, o.press ? 3 : 1); if (Math.abs(e.g / g - 1) > 0.07 || Math.abs(e.min / min - 1) > 0.12) fail("estimate", i, o.mm, e, g, min); }
    // and in four colours, one plate: changes of filament with it
    for (const [i, o, g, min, n] of [[32, { mm: 150 }, 278, 810, 352], [32, { mm: 46, ...page("key") }, 40, 210, 99], [27, { mm: 150 }, 253, 1074, 519], [0, { cell: 22, ...page("marble") }, 392, 768, 225]]) {
      const q = { ...o, colours: 4 }, h = HV.loadHole(rom, HV.BASE.us, i), e = D3.estimate(h, q, 1, [D3.print(h, q).pieces]); if (Math.abs(e.g / g - 1) > 0.14 || Math.abs(e.min / min - 1) > 0.12 || Math.abs(e.changes / n - 1) > 0.1) fail("estimate in colours", i, o.mm, e, g, min, n); } } }
if (rolled) { console.log(`${rolled} rolling passes: ${(100 - off / rolled * 100).toFixed(2)}% on the surface (within 0.15 of a step; those are at most ${worst.toFixed(3)} off)`); if (off / rolled > 0.02) fail("the ball leaves the drawn surface"); }
// whole courses: every cell of the eight holes is on the grid once, and the grid is a closed solid too; the print set's ZIP is read back
let courses = 0, snapped = 0;
function snapTest(g, name, o) {    // every piece closed, inside the bed, tied to all the others by keys; both halves of each pocket in one place
  const p = D3.print(g, { marks: false, details: false, snap: true, ...o }), own = p.pieces.filter(q => !/^clips/.test(q.name)), S = D3.SNAP; if (own.length < 2) return; snapped++;
  for (const q of p.pieces) { for (const r of q.parts) { const c = closed(r.tris); if (c) fail(name, "snap", q.name, c); } if (o.bed && Math.max(...q.size.slice(0, 2)) > o.bed + 0.01) fail(name, "snap piece", q.name, q.size); }
  const rects = own.map(q => [q.at[0] * p.k, q.at[1] * p.k, q.size[0], q.size[1]]), { own: at, n } = D3.snapPlaces(rects), spots = new Map(), group = own.map((_, i) => i), root = i => group[i] === i ? i : root(group[i]);
  const slot = new Map(); for (const r of p.pieces.flatMap(q => q.parts)) { if (slot.has(r.col) && slot.get(r.col) !== r.slot || !r.slot) fail(name, "a colour changes filament between pieces", r.name); slot.set(r.col, r.slot); }
  if (n !== p.keys) fail(name, "keys", n, p.keys);
  if (o.bed) { const b = [o.bed + 6, o.bed + 6], l = D3.plates(p, b), box = l.at.map(([x, y], i) => [x, y, x + p.pieces[i].size[0], y + p.pieces[i].size[1]]);   // as the view lays it out: every piece on a bed, none over another
    box.forEach((q, i) => { if (!l.beds.some(([x, y]) => q[0] > x - 0.01 && q[1] > y - 0.01 && q[2] < x + b[0] + 0.01 && q[3] < y + b[1] + 0.01)) fail(name, "off the bed", p.pieces[i].name); if (box.some((r, j) => j > i && q[0] < r[2] && r[0] < q[2] && q[1] < r[3] && r[1] < q[3])) fail(name, "pieces overlap on the bed", p.pieces[i].name); }); }
  at.forEach((list, i) => list.forEach(([s, t]) => { const [x, y, w, d] = rects[i], key = [[x + t, y], [x + w, y + t], [x + t, y + d], [x, y + t]][s].map(v => v.toFixed(3)).join(); if (!spots.has(key)) spots.set(key, []); spots.get(key).push([i, s]); }));
  for (const [key, two] of spots) { if (two.length !== 2 || Math.abs(two[0][1] - two[1][1]) !== 2) fail(name, "half a pocket at", key); else group[root(two[0][0])] = root(two[1][0]); }
  const loose = new Set(own.map((_, i) => root(i))).size - 1; if (!loose !== !p.loose || loose && o.cell >= 6) fail(name, "snap", JSON.stringify(o), loose + " loose pieces");
  // the pockets are really gone from the solid: the ground alone, plus the 0.05 mm it stands in the lowest layer, less two halves a key
  const v = q => q.parts.reduce((s, r) => s + volume(r.tris), 0), hold = 2 * S.depth * (S.neck * S.hook + (S.neck + S.end) / 2 * S.ramp + S.end * (S.reach - S.hook - S.ramp)), mouth = (S.lead + S.lip * S.depth) * (2 * S.reach + 2 * S.end);
  const whole = own.reduce((s, q) => s + v(q), 0), full = D3.print(g, { marks: false, details: false, bed: o.bed, cell: p.k, base: S.depth + 1 }).pieces, area = a => a.reduce((s, q) => s + q.size[0] * q.size[1], 0);
  const gone = full.reduce((s, q) => s + v(q), 0) - (area(full) - area(own)) * (S.depth + 1) + area(own) * 0.05 - whole;   // empty plate go where a row of holes is shorter than the course
  if (gone < n * hold - 1 || gone > n * (hold + 2 * mouth) + 1) fail(name, "pockets", gone, "for", n, "keys of", hold);
}
snapTest({ w: 24, d: 18, S: Array(432).fill(1), O: Array(432).fill(0), H: Array(432).fill(2) }, "a flat hole", { cell: 10, bed: 100 }); if (!snapped) fail("nothing to snap together");
for (const [name, ver] of CARTS) if (existsSync("roms/" + name)) {
  const rom = new Uint8Array(readFileSync("roms/" + name));
  for (const c of [...Array(20).keys(), 24, 25, 26, 27]) { if (!mine(c)) continue; const g = HV.loadCourse(rom, HV.BASE[ver], c * 8), n = a => a.reduce((s, v) => s + !!HV.SH[v], 0); let want = 0; courses++;
    g.parts.forEach(p => { const h = HV.loadHole(rom, HV.BASE[ver], p.i); want += n([...h.S].slice(0, h.w * h.d)); });
    if (n([...g.S]) !== want) fail(name, "course", c, "cells", n([...g.S]), "not", want); const e = closed(solid(g, { mm: 300 }).tris); if (e) fail(name, "course", c, e);
    for (const o of [{ cell: 6, bed: 180 }, { cell: 8 }, { cell: 10, bed: 220, colours: 4 }, { mm: 150 }, { mm: 40 }, { mm: 300 }]) snapTest(g, `${name} course ${c}`, o); snapTest(HV.loadHole(rom, HV.BASE[ver], g.parts[0].i), `${name} hole ${g.parts[0].i}`, { cell: 20, bed: 180 }); }
}
const crc32 = b => { let c = 0xFFFFFFFF; for (const v of b) { c = (c ^ v) >>> 0; for (let k = 0; k < 8; k++) c = c % 2 ? (c >>> 1 ^ 0xEDB88320) >>> 0 : c >>> 1; } return (c ^ 0xFFFFFFFF) >>> 0; };
if (crc32(Buffer.from("123456789")) !== 0xCBF43926) fail("the check's own CRC");
const files = [["a.stl", Uint8Array.of(1, 2, 3)], ["b.stl", new Uint8Array(1000).fill(7)]], z = Buffer.concat(HV.zip(files)), end = z.length - 22;
if (z.readUInt32LE(end) !== 0x06054B50 || z.readUInt16LE(end + 10) !== 2) fail("ZIP end record");
for (let at = z.readUInt32LE(end + 16), k = 0; k < 2; k++) { const len = z.readUInt32LE(at + 20), o = z.readUInt32LE(at + 42), nl = z.readUInt16LE(at + 28), d = z.subarray(o + 30 + nl, o + 30 + nl + len);
  if (z.toString("latin1", at + 46, at + 46 + nl) !== files[k][0] || Buffer.compare(d, Buffer.from(files[k][1])) || z.readUInt32LE(at + 16) !== crc32(d)) fail("ZIP entry", k); at += 46 + nl; }
// names on the picture: none on top of another, tee and cup stay put, only a plain "Enemy" is ever left out
const wide = l => l.label.length * 7, some = [["Enemy", 100, 50], ["Tee", 104, 52], ["Fire", 98, 51], ["Enemy", 103, 49], ["Enemy", 300, 50], ["Cup", 110, 200], ["UFO", 108, 205]].map(([label, x, y]) => ({ label, x, y }));
const put = D3.spread(some, 13, wide); for (const a of put) for (const b of put) if (a !== b && Math.abs(a.x - b.x) < (wide(a) + wide(b)) / 2 && Math.abs(a.y - b.y) < 13) fail("names overlap", a.label, b.label);
if (["Tee", "Cup"].some(n => put.find(l => l.label === n).y !== some.find(l => l.label === n).y) || ["Fire", "UFO"].some(n => !put.some(l => l.label === n)) || put.filter(l => l.label === "Enemy").length !== 1) fail("names kept", JSON.stringify(put));
console.log(bad ? bad + " bad" : `ok: ${holes} cart holes, ${courses} whole courses, ${snapped} snap-together prints, ${made} other kinds (${laid} with sheets), the print set`);
process.exit(bad ? 1 : 0);
