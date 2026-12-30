/* Hole3D: the hole viewer's 3D side: a WebGL view with a ball cam, and a closed solid of a hole for 3D printing.
   Plain script, no library; it defines window.Hole3D and uses window.HoleView's shapes and codes (docs/js/holeview.js,
   loaded after it). The hole is the one HoleView.loadHole() read.

   Units: x and y in cells, z in cells too: a height step is HZ of a cell side.
     HZ.look 1/sqrt(6): the game's picture (32/16 px half cells, 16 px a step) taken as a camera 30 degrees up
     HZ.phys sin(45): what the ball physics uses ($5A82 / 65536), sqrt(3) times taller
   Hole3D.print(hole, options) -> { k: mm a cell, cm3, pieces: [{ name, size: [x, y, z], parts: [{ name, col, tris }] }] },
     tris: Float32Array, 9 numbers a triangle, mm. The options are listed at print() below
   Hole3D.stl(tris, name) -> Uint8Array (binary STL); Hole3D.threemf(piece, title) -> [[name, bytes], ...] to zip as a 3MF
   A whole course (HoleView.loadCourse) is a hole like any other here, with a sign over each part.
   Hole3D.view(canvas, overlay) -> the WebGL view, or null without WebGL. Checked by tools/hole3d_check.mjs.
   view.simple = true draws flat colours only (no sun, sky or detailed shapes). hole.pal gives the colours: { a, b: the
   checks, wall, edge, s0, s1: the sky's top and bottom, cl: clouds }. */
(() => {
const HZ = { look: 1 / Math.sqrt(6), phys: Math.SQRT1_2 };
const HV = () => window.HoleView;
const ground = h => { const { SH } = HV(); return (x, y) => x >= 0 && y >= 0 && x < h.w && y < h.d && SH[h.S[y * h.w + x]] || null; };
const heightAt = (h, x, y) => {    // surface height in steps under a point, null over nothing
  const cx = Math.floor(x), cy = Math.floor(y), c = ground(h)(cx, cy); return c ? HV().zAt(c, h.H[cy * h.w + cx], x - cx, y - cy) : null; };

const PAL = { a: "#4c5a9c", b: "#e6e2c4", wall: "#8a6e50", edge: "#4aa83c", s0: "#2a56c8", s1: "#a8d0ff", cl: "#ffffff" };
const SUN = [-0.60, -0.34, 0.62];  // from the left in the game's view, so walls throw shadows you can see

// ---------- markers: closed shapes turned from a profile of [radius, z], bottom to top ----------
const ring = (r, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n - 0.5); return [i % n ? r * Math.cos(a) : 0, r * Math.sin(a)]; });
const disc = (r, z0, z1) => [[0, z0], [r, z0], [r, z1], [0, z1]];
function lathe(prof, x, y, z, seg = 12) {
  const out = [], P = ([r, h], k) => { const a = 2 * Math.PI * (k % seg) / seg; return r ? [x + r * Math.cos(a), y + r * Math.sin(a), z + h] : [x, y, z + h]; };
  for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < seg; k++) {
    const p = prof[i], q = prof[i + 1];
    if (p[0]) out.push([P(p, k), P(p, k + 1), P(q, k)]);
    if (q[0]) out.push([P(p, k + 1), P(q, k + 1), P(q, k)]);
  }
  return out;
}
// the detailed shapes for the screen, plain game pieces: [[triangles, colour, 1 = shiny], ...]; printing keeps the simple ones
const pebble = (x, y, z, rx, rz, seg = 12) => lathe(ring(1, 8).map(([r, v]) => [r * rx, v * rz]), x, y, z, seg);
function piece(c, decal, label, x, y, z) {
  const L = (prof, col, shiny = 0, seg = 14) => [lathe(prof, x, y, z, seg), col, shiny];
  if (decal === "tee") return [L([[0, 0], [0.42, 0], [0.42, 0.03], [0, 0.03]], "#e8283c", 0, 4), L([[0, 0.03], [0.32, 0.03], [0.32, 0.045], [0, 0.045]], "#ffffff", 0, 4)];
  if (decal === "cup") return [L(disc(0.32, 0, 0.025), "#f4f4f4"), L(disc(0.26, 0.025, 0.035), "#181818")];
  if (decal === "post") return [L([[0, 0], [0.12, 0], [0.07, 0.14], [0.07, 0.42], [0, 0.42]], "#8a5a34"), ...[[0, 0, 0.5, 0.27, 0.19, "#2f9a3c"], [0.09, 0.08, 0.66, 0.2, 0.16, "#3cb44a"], [-0.03, -0.05, 0.8, 0.15, 0.13, "#58cc5c"]].map(([a, b, v, w, q, col]) => [pebble(x + a, y + b, z + v, w, q), col, 0])];
  if (!label) return null;
  if (c < 0x58) { if (label === "UFO") return [L([[0, 0.2], [0.18, 0.2], [0.34, 0.3], [0.18, 0.38], [0, 0.38]], "#b8c4d8", 1), L([[0, 0.38], [0.16, 0.38], [0.11, 0.5], [0, 0.55]], "#7fe0f0", 1)];
    const top = label === "Enemy" || label === "Cappy" ? "#ff8a2a" : "#ffd23f";   // a pawn; gold on top: it gives an ability
    return [L([[0, 0], [0.25, 0], [0.25, 0.07], [0.13, 0.15], [0.08, 0.36], [0, 0.36]], "#e8641a", 1), L(ring(0.16, 8).map(([r, v]) => [r, v + 0.46]), top, 1)]; }
  if (c >= 0x80 && c < 0x98) { const C = [x, y, z + 0.32], out = [[pebble(...C, 0.2, 0.2), "#2c2838", 1]];   // a spiked ball
    for (let i = 0; i < 26; i++) { const u = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996, q = Math.sqrt(1 - u * u), d = [q * Math.cos(a), q * Math.sin(a), u], p = unit(cross3(d, Math.abs(u) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross3(d, p);
      const b = [0, 1, 2, 3].map(k => C.map((v, j) => v + d[j] * 0.18 + (p[j] * Math.cos(k * Math.PI / 2) + w[j] * Math.sin(k * Math.PI / 2)) * 0.06)), tip = C.map((v, j) => v + d[j] * 0.34); out.push([[0, 1, 2, 3].map(k => [b[k], b[(k + 1) % 4], tip]), "#d8d4e4", 1]); }
    return out; }
  if (c >= 0xB0 && c < 0xBA) { const o = [], P = (a, v) => [x + v * Math.cos(a), y + v * Math.sin(a), z + 0.05]; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; o.push([P(a, 0.42), P(a + Math.PI / 5, 0.19), [x, y, z + 0.15]], [P(a - Math.PI / 5, 0.19), P(a, 0.42), [x, y, z + 0.15]]); } return [[o, "#ffd23f", 1]]; }
  return null;
}
function markers(h, hz) {          // [{ tris, col, label, at }], one for each tee, post, cup and object
  const { object, terrain, isObj } = HV(), g = ground(h), out = [];
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) {
    if (!g(x, y)) continue;
    const c = h.O[y * h.w + x], decal = isObj(c) ? null : terrain(c)[2]; let prof, col, label = "";
    if (isObj(c)) { [, label, col] = object(c);
      prof = c >= 0x80 && c < 0x98 ? [[0, -0.12], [0.3, 0.2], [0, 0.52]] : c >= 0xAC && c < 0xAF ? ring(0.4).map(([r, v]) => [r, v + 0.25])
        : c >= 0xB0 && c < 0xBA ? [[0, -0.1], [0.38, -0.1], [0.38, 0.04], [0, 0.2]]
        : c < 0x58 && label ? [[0, -0.1], [0.27, -0.1], [0.27, 0.08], [0.14, 0.17], [0.11, 0.3], [0.18, 0.38], [0.18, 0.48], [0, 0.6]] : disc(0.3, -0.1, 0.08); }   // enemies: a pawn
    else if (decal === "tee") { prof = disc(0.3, -0.1, 0.08); col = "#ffffff"; label = "Tee"; }
    else if (decal === "cup") { prof = [[0, -0.1], [0.32, -0.1], [0.32, 0.1], [0.22, 0.1], [0.22, 0.02], [0, 0.02]]; col = "#202020"; label = "Cup"; }
    else if (decal === "post") { prof = [[0, -0.1], [0.12, -0.1], [0.12, 0.15], [0.27, 0.28], [0, 0.85]]; col = "#3cb44a"; }   // a tree
    else continue;
    const z = heightAt(h, x + 0.5, y + 0.5) * hz, foot = Math.max(0, z - hz * Math.min(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => HV().zAt(g(x, y), h.H[y * h.w + x], u, v))));
    const raw = prof; prof = prof.map(([r, v]) => [r, v === -0.1 ? v - foot : v]);   // on a slope the foot goes down to the cell's lowest corner
    out.push({ nice: () => piece(c, decal, label, x + 0.5, y + 0.5, z), raw, cell: y * h.w + x, tris: lathe(prof, x + 0.5, y + 0.5, z), col, label, at: [x + 0.5, y + 0.5, z + prof[prof.length - 1][1] + 0.12] });
  }
  return out;
}

// ---------- printing: the ground as one closed piece on a plate, and what goes on it ----------
function frame(h) {                // the ground's bounding box in cells, and its lowest point in steps
  const { zAt } = HV(), g = ground(h); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, lo = 1e9;
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) { const c = g(x, y); if (!c) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) lo = Math.min(lo, zAt(c, h.H[y * h.w + x], u, v)); }
  if (x1 < 0) throw new Error("this hole has no ground");
  return { x0, y0, W: x1 - x0, D: y1 - y0, lo };
}
// The ground in the window of W x D cells from (x0, y0), from `floor` up, `low` steps under its real surface; cells
// without ground come up to `plate`, or are left out when that is null. Triangles as [x, y, z]: cells from the corner, steps.
// Everything is kept on a half-cell grid. A wall fills the gap between two cells' edges; where the edges cross, both
// tops get the crossing point, and a wall's upright sides are split at every height that meets there, so each
// triangle edge has exactly its opposite next to it.
function body(h, [x0, y0, W, D], floor, plate, low) {
  const { zAt, cellTris } = HV(), g = ground(h), flat = [0, 0, 0, 0, 0];
  const cell = (x, y) => x < 0 || y < 0 || x >= W || y >= D || h.pits && h.pits.has((y + y0) * h.w + x + x0) ? null : g(x + x0, y + y0) || (plate == null ? null : flat);
  const top = (x, y, u, v) => { const c = cell(x, y); return c === flat ? plate : zAt(c, h.H[(y + y0) * h.w + x + x0], u, v) - low; };
  const out = [], put = (a, b, c) => { out.push([a, b, c]); };
  const fan = (pts, n) => {        // a flat polygon facing n, round its middle when it has more than three corners
    let nx = 0, ny = 0, nz = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); });
    if (nx * n[0] + ny * n[1] + nz * n[2] < 0) pts = pts.slice().reverse();
    if (pts.length === 3) return put(...pts);
    const m = [0, 1, 2].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length);
    pts.forEach((p, i) => put(m, p, pts[(i + 1) % pts.length]));
  };
  // heights meeting at each half-cell grid point, and the crossing point of each half edge
  const at = new Map(), cross = new Map(), key = (i, j) => i * 4096 + j;
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (cell(x, y)) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const q = key(2 * x + i, 2 * y + j); if (!at.has(q)) at.set(q, new Set()); at.get(q).add(top(x, y, i / 2, j / 2)); }
  const walls = [];
  const half = (xa, ya, xb, yb, i0, j0, i1, j1, n) => {   // cells a and b share the half edge (i0, j0)-(i1, j1); n points from a to b
    const hgt = (x, y, i, j) => cell(x, y) ? top(x, y, i / 2 - x, j / 2 - y) : floor;
    const a0 = hgt(xa, ya, i0, j0), a1 = hgt(xa, ya, i1, j1), b0 = hgt(xb, yb, i0, j0), b1 = hgt(xb, yb, i1, j1), d0 = a0 - b0, d1 = a1 - b1;
    if (!d0 && !d1) return;
    const p0 = [i0 / 2, j0 / 2], p1 = [i1 / 2, j1 / 2];
    const side = (p, i, j, l, u) => l === u ? [[...p, l]] : [[...p, l], ...[...at.get(key(i, j))].filter(z => z > l && z < u).sort((s, t) => s - t).map(z => [...p, z]), [...p, u]];
    const L = side(p0, i0, j0, Math.min(a0, b0), Math.max(a0, b0)), R = side(p1, i1, j1, Math.min(a1, b1), Math.max(a1, b1));
    const face = d => d > 0 ? n : n.map(v => -v);
    if (d0 * d1 < 0) {
      const t = d0 / (d0 - d1), c = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, a0 + (a1 - a0) * t];
      cross.set(key(i0 + i1, j0 + j1), c); walls.push([[...L, c], face(d0)], [[...R, c], face(d1)]);
    } else walls.push([[...L.reverse(), ...R], face(d0 + d1)]);
  };
  for (let y = 0; y <= D; y++) for (let x = 0; x <= W; x++) for (const s of [0, 1]) {
    if (y < D) half(x - 1, y, x, y, 2 * x, 2 * y + s, 2 * x, 2 * y + s + 1, [1, 0, 0]);
    if (x < W) half(x, y - 1, x, y, 2 * x + s, 2 * y, 2 * x + s + 1, 2 * y, [0, 1, 0]);
  }
  for (const [pts, n] of walls) fan(pts, n);
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (cell(x, y)) for (const { t } of cellTris(cell(x, y))) {
    const pts = [];
    t.forEach(([u, v], i) => { const [u2, v2] = t[(i + 1) % 3]; pts.push([x + u, y + v, top(x, y, u, v)]);
      const c = (u === u2 || v === v2) && cross.get(key(4 * x + 2 * (u + u2), 4 * y + 2 * (v + v2))); if (c) pts.push(c); });
    fan(pts, [0, 0, 1]);
    fan(t.map(([u, v]) => [x + u, y + v, floor]), [0, 0, -1]);
  }
  return out;
}
// an upright block over a polygon (star-shaped from its first corner): each corner [x, y, z] runs from z + lo to z + hi; or from the level `down` up
function prism(pts, lo, hi, down = null) {
  if (pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) pts = pts.slice().reverse();
  const at = (p, d) => [p[0], p[1], down != null && d === lo ? down : p[2] + d], out = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push([at(pts[0], hi), at(pts[i], hi), at(pts[i + 1], hi)], [at(pts[0], lo), at(pts[i + 1], lo), at(pts[i], lo)]);
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], a0 = at(a, lo), a1 = at(a, hi), b0 = at(b, lo), b1 = at(b, hi);   // both neighbours cut a shared side the same way, so it cancels
    out.push(...(a[0] - b[0] || a[1] - b[1]) < 0 ? [[a0, b0, b1], [a0, b1, a1]] : [[a0, b0, a1], [b0, b1, a1]]); });
  return out;
}
// closed shapes with a round hole or pit. Their rings have a corner at each of the same angles round (cx, cy); one ring is joined to the next
const turns = (cx, cy, box) => { const a = Array.from({ length: 32 }, (_, i) => i / 16 * Math.PI); if (box) for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) a.push((Math.atan2(y - cy, x - cx) + 2 * Math.PI) % (2 * Math.PI));
  return a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 1e-6); };
const circle = (as, cx, cy, r, z) => as.map(a => [cx + r * Math.cos(a), cy + r * Math.sin(a), z]);
const square = (as, cx, cy, [x0, y0, x1, y1], z) => as.map(a => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(c > 1e-9 ? (x1 - cx) / c : c < -1e-9 ? (x0 - cx) / c : 1e9, s > 1e-9 ? (y1 - cy) / s : s < -1e-9 ? (y0 - cy) / s : 1e9); return [cx + c * t, cy + s * t, z]; });
function tube(rings, middle) {     // middle [cx, cy]: the first and the last ring are filled in; without it the last joins the first
  const out = [], n = rings[0].length; if (!middle) rings = [...rings, rings[0]];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b] = [rings[k], rings[k + 1]]; out.push([a[i], a[j], b[j]], [a[i], b[j], b[i]]); }
  if (middle) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rings[0], b = rings.at(-1); out.push([[...middle, a[0][2]], a[j], a[i]], [[...middle, b[0][2]], b[i], b[j]]); }
  return out;
}
const pit = (box, r, bottom, top, floor) => { const m = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], as = turns(...m, box); return tube([square(as, ...m, box, bottom), square(as, ...m, box, top), circle(as, ...m, r, top), circle(as, ...m, r, floor)], m); };   // a block with a round pit in its top
const holed = (box, r, z) => { const m = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], as = turns(...m, box); return tube([square(as, ...m, box, 0), square(as, ...m, box, z), circle(as, ...m, r, z), circle(as, ...m, r, 0)]); };      // a slab with a round hole through it
function merged(tris) {            // blocks side by side become one: the sides they share go
  const m = new Map(); for (const t of tris) { const k = t.map(p => p.join()).sort().join(" "); if (m.has(k)) m.delete(k); else m.set(k, t); } return [...m.values()];
}
// 5 x 7 letters for the nameplate: seven rows, each a base-32 digit
const FONT = Object.fromEntries(("Aehhvhhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehgnhhf Hhhhvhhh Ie44444e J72222ic Khikokih Lggggggv Mhrllhhh Nhhpljhh Oehhhhhe Puhhuggg Qehhhlid Ruhhukih "
  + "Sfgge11u Tv444444 Uhhhhhhe Vhhhhha4 Whhhllla Xhha4ahh Yhhha444 Zv1248gv 0ehjlphe 14c4444e 2eh1248v 3v2421he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c -000v000 .00000cc !4444404 '4480000").split(" ").map(g => [g[0], [...g.slice(1)].map(c => parseInt(c, 32))]));
const lettersOf = text => [...String(text).toUpperCase()].map(c => FONT[c] ? c : " ").join("").trim();
const SIGN = 9;                    // the nameplate's depth, mm
function sign(text, w, deep, high) {   // [its block, its letters], mm; the block runs `deep` from y = 0
  const px = Math.min(1, (w - 4) / (text.length * 6 - 1)), x0 = (w - px * (text.length * 6 - 1)) / 2, y0 = (SIGN - 7 * px) / 2, out = [], X = i => x0 + i * px, Y = j => y0 + j * px;
  [...text].forEach((c, n) => (FONT[c] || []).forEach((row, j) => { for (let i = 0; i < 5; i++) if (row >> 4 - i & 1) { const a = n * 6 + i, b = 6 - j; out.push(...prism([[X(a), Y(b), high], [X(a + 1), Y(b), high], [X(a + 1), Y(b + 1), high], [X(a), Y(b + 1), high]], -0.3, 0.8)); } }));
  return { block: prism([[0, 0, 0], [w, 0, 0], [w, deep, 0], [0, deep, 0]], 0, high), letters: merged(out) };
}
// Snap keys: clips pushed in from below, half in each of two pieces, until the hooks on their two springy arms click behind a lip in the pocket. mm.
// A pocket is a channel (neck wide) from the cut to `hook`, then widens over `ramp` to `end`, up to `reach`; above lipz it is wider by lip all round.
// lead: the chamfer at its mouth, for a squashed first layer; arm: how thick a key's arm is; grip: how far the arms stay bent once in. Read by tools/snap_fit.py too.
const SNAP = {"depth": 3, "neck": 7, "end": 11, "hook": 8, "ramp": 1, "reach": 11, "lead": 0.4, "lip": 0.2, "lipz": 1.1, "slack": 0.3, "tall": 2.4, "arm": 1.2, "grip": 0.4};
// a solid between outlines with the same corners, counterclockwise, one for each height; the first and the last are filled in (ear clipping)
function loft(rings, zs) {
  const out = [], n = rings[0].length, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const fill = (r, z, up) => { const left = r.map((_, i) => i); while (left.length > 2) {
    const i = left.findIndex((q, j) => { const a = r[left.at(j - 1)], b = r[q], c = r[left[(j + 1) % left.length]]; return turn(a, b, c) > 1e-6 && !left.some(o => { const p = r[o]; return p !== a && p !== b && p !== c && turn(a, b, p) > -1e-6 && turn(b, c, p) > -1e-6 && turn(c, a, p) > -1e-6; }); });   // rounding must not hide a corner that lies on the cut
    if (i < 0) throw new Error("an outline that can't be filled"); const t = [left.at(i - 1), left[i], left[(i + 1) % left.length]].map(q => [...r[q], z]); out.push(up ? t : t.reverse()); left.splice(i, 1); } };
  fill(rings[0], zs[0], false); fill(rings.at(-1), zs.at(-1), true);
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [...rings[k][i], zs[k]], b = [...rings[k][j], zs[k]], c = [...rings[k + 1][j], zs[k + 1]], d = [...rings[k + 1][i], zs[k + 1]]; out.push([a, b, c], [a, c, d]); }
  return out;
}
function snapKey(grip = SNAP.grip) {     // the key itself, lying as it prints, round (0, 0): the side on the bed goes in first
  const { neck, end, hook, ramp, reach, lip, tall, arm } = SNAP, body = neck / 2 - 0.3, tip = end / 2 + lip + grip - 0.2, l = reach - 0.8, core = body - arm - 1.5 * (lip + grip) - 0.3, root = 1;   // a bent arm's far end moves half as far again as its hook, and must not reach the core
  const ring = (c, b) => { const y = tip - c, o = body - b, at = v => hook + (v + c - neck / 2 - lip - grip) * ramp / ((end - neck) / 2);      // the hook's slope lies along the pocket's, so the arms pull the pieces together
    const up = [[l - c, core - b], [root - b, core - b], [root - b, body - arm + b], [l - c, body - arm + b], [l - c, y], [at(y), y], [at(o), o]], half = [...up.map(([u, v]) => [u, -v]).reverse(), ...up]; return [...half, ...half.map(([u, v]) => [-u, -v])]; };
  return loft([ring(0.5, 0.2), ring(0, 0), ring(0, 0), ring(lip + 0.1, 0), ring(lip + 0.1, 0)], [0, 0.5, 1.4, 1.5, tall]);
}
// The keys' places: pieces are rectangles [x, y, w, d] in mm. Gives each piece its pockets (own), [side 0-3 from the front counterclockwise, mm along it], and counts the keys
function snapPlaces(rects) {
  const { end, reach } = SNAP, near = 2, a = end / 2 + near, b = reach + near, own = rects.map(() => []), used = rects.map(() => []); let n = 0, group = rects.map((_, i) => i);
  rects.forEach(([x, y, w, d], i) => rects.forEach(([X, Y, W, D], j) => { for (const v of [0, 1]) {      // v: piece j is behind piece i, else to its right
    if (Math.abs(v ? y + d - Y : x + w - X) > 1e-6) continue; const lo = v ? Math.max(x, X) : Math.max(y, Y), hi = v ? Math.min(x + w, X + W) : Math.min(y + d, Y + D), E = hi - lo; if (E < 2 * a) continue;
    const c = E < 56 ? 1 : Math.max(2, Math.round(E / 70)); for (let q = 0; q < c; q++) { const at = lo + (q + 0.5) * E / c, line = v ? Y : X;
      const box = s => v ? [at - a, s ? line : line - b, at + a, s ? line + b : line] : [s ? line : line - b, at - a, s ? line + b : line, at + a];
      const free = (k, r) => { const [p, o, s, t] = rects[k]; return r[0] >= p - 1e-6 && r[1] >= o - 1e-6 && r[2] <= p + s + 1e-6 && r[3] <= o + t + 1e-6 && !used[k].some(u => r[0] < u[2] && u[0] < r[2] && r[1] < u[3] && u[1] < r[3]); };
      if (!free(i, box(0)) || !free(j, box(1))) continue; used[i].push(box(0)); used[j].push(box(1)); n++; const g = group[j]; group = group.map(v => v === g ? group[i] : v); own[i].push(v ? [2, at - x] : [1, at - y]); own[j].push(v ? [0, at - X] : [3, at - Y]); } } }));
  return { own, n, loose: rects.length - Math.max(...group.map(g => group.filter(v => v === g).length)) };   // loose: pieces no key ties to the rest, on a print too small for them
}
function snapSlab(w, d, pockets) {     // the lowest layer of a piece, w x d mm, with its pockets
  const { neck, end, hook, ramp, reach, lead, lip, lipz, depth } = SNAP, side = [[1, 0, 0, 0], [0, 1, w, 0], [-1, 0, w, d], [0, -1, 0, d]];   // each side's direction and first corner
  const ring = c => side.flatMap(([dx, dy, x, y], s) => { const len = s % 2 ? d : w, P = (t, q) => [x + dx * t - dy * q, y + dy * t + dx * q];
    return [P(0, 0), ...pockets.filter(p => p[0] === s).map(p => s > 1 ? len - p[1] : p[1]).sort((a, b) => a - b).flatMap(t => [P(t - neck / 2 - c, 0), P(t - neck / 2 - c, hook), P(t - end / 2 - c, hook + ramp), P(t - end / 2 - c, reach + c), P(t + end / 2 + c, reach + c), P(t + end / 2 + c, hook + ramp), P(t + neck / 2 + c, hook), P(t + neck / 2 + c, 0)])]; });
  return loft([ring(lead), ring(0), ring(0), ring(lip), ring(lip)], [0, lead, lipz, lipz + 0.1, depth]);
}
// ---------- other things to make of a hole ----------
function level(h) {                // the ground as a level picture: only its coloured cells are kept
  const { SH, terrain, isObj } = HV(); return { ...h, S: Array.from(h.S, s => SH[s] ? 1 : 0), H: Array.from(h.H, () => 2), O: Array.from(h.O, c => !isObj(c) && terrain(c)[1] && terrain(c)[2] !== "spikes" ? c : 0) };
}
function cupCell(h, even) {        // where a ball's cup goes: the level cell of the enemy farthest from the tee, else the farthest plain one
  const { isObj, object, terrain } = HV(), tee = Math.max(0, h.O.findIndex(c => c === 12 || c === 13)), far = i => Math.hypot(i % h.w - tee % h.w, Math.floor(i / h.w) - Math.floor(tee / h.w)), pick = ok => Array.from(h.O, (c, i) => i).filter(i => i !== tee && even(i) && ok(h.O[i])).sort((a, b) => far(b) - far(a))[0];
  const at = pick(c => c === 8) ?? pick(c => isObj(c) && /enemy|Cappy/.test(object(c)[0])) ?? pick(c => !isObj(c) && !terrain(c)[1] && !terrain(c)[2]) ?? pick(() => true); if (at == null) throw new Error("this hole has no level square for a cup"); return at;
}
const SHEET = 1.6, EDGE = 1.2;     // press-in colours, mm: how thick a light sheet is, and how wide the bars round its windows
function peg(m, k, deep) {         // a marker that stands in a pit by its own foot, in mm from the ground up: { cell, r: the foot's radius, prof }
  const top = m.raw.map(([r, v]) => [r * k, v * k]), disc = m.raw[1][1] === -0.1, i = disc ? 2 : top.findIndex(p => p[0] > 0.15 * k), [a, b] = [top[i - 1], top[i]], r = disc ? top[1][0] : 0.15 * k;
  const foot = [[0, -deep], [r - 0.3, -deep], [r, 0.3 - deep]]; return { cell: m.cell, r, prof: [...foot, ...disc ? [] : [[r, a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0])]], ...top.slice(i)] };
}
// the light sheets over `cells`, one for each patch of the same height: [{ cells, tris }], in mm, lying on 0. Each light square is whole, each dark one a
// window with bars round it; the outline is `gap` smaller than the patch. Corners carry a 1 to tell them from the rails' own
function sheetsOf(h, cells, k, gap) {
  const left = new Set(cells), out = [], e = EDGE / k, at = i => Math.floor(i / 3) / 2 + [0, e, 0.5 - e][i % 3];
  while (left.size) { const first = left.values().next().value, own = new Set([first]); left.delete(first);
    for (const i of own) for (const d of [1, -1, h.w, -h.w]) if (left.has(i + d) && (Math.abs(d) > 1 || Math.floor((i + d) / h.w) === Math.floor(i / h.w)) && h.H[i + d] === h.H[i]) { left.delete(i + d); own.add(i + d); }
    const has = (x, y) => x >= 0 && x < h.w && own.has(y * h.w + x), full = (i, j) => has(Math.floor(i / 6), Math.floor(j / 6)) && !(i % 3 === 1 && j % 3 === 1 && (Math.floor(i / 3) + Math.floor(j / 3)) % 2), memo = new Map(), tris = [];
    const P = (i, j, z) => { const key = i * 4096 + j; if (!memo.has(key)) { const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => +has(Math.floor((i - 1 + u) / 6), Math.floor((j - 1 + v) / 6))); memo.set(key, [at(i) * k + gap * Math.sign(b + d - a - c), at(j) * k + gap * Math.sign(c + d - a - b)]); } return [...memo.get(key), z, 1]; };
    for (const n of own) for (let j = Math.floor(n / h.w) * 6, J = j + 6; j < J; j++) for (let i = n % h.w * 6, I = i + 6; i < I; i++) { if (!full(i, j)) continue; const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], T = q.map(c => P(...c, SHEET)), B = q.map(c => P(...c, 0));
      tris.push([T[0], T[1], T[2]], [T[0], T[2], T[3]], [B[0], B[2], B[1]], [B[0], B[3], B[2]]); [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], s) => { if (!full(i + dx, j + dy)) { const t = (s + 1) % 4; tris.push([B[s], B[t], T[t]], [B[s], T[t], T[s]]); } }); }
    out.push({ cells: [...own], tris }); }
  return out;
}
/* A hole made ready to print. Options:
     mm: its longest side, or cell: one cell, in mm     hz: how tall a step is (HZ)     base: the plate's thickness, mm
     plate: false leaves out the cells without ground     marks: tee, trees, enemies...     details: arrows, rails, spikes
     checks: every other square a little higher, to see them in one colour     path: a shot's passes, as dots on the ground
     text: a nameplate along the front     bed: cut it into pieces no longer than this, mm (0: one piece)
     snap: pockets for keys (SNAP) where it is cut, and the keys, their arms bent `grip` mm once in; a course is then cut between its holes first
     cup: a round cup in place of the enemy farthest from the tee, for a ball of 0.72 of a square; no tee, no other cup
     rim: { t, h }: a wall t mm thick round the ground, h mm over its edge     flat: the hole as a level picture, on a square plate
     loop: an eye for a key ring     magnet: a slot under it for a round magnet of 10 x 2 mm
     press: colours without a colour printer: a dark base, light sheets for its level ground, and what stands on it, each printed alone; the number is the gap, mm
     colours: 0 for one part, 4 for four (walls, light, dark, the rest), 99 for each its own: a thin coloured skin over
       the walls' colour, so a printer changes filament near the surface only */
function print(h, { mm = 150, cell = 0, hz = HZ.look, base = 3, plate = true, marks = true, details = true, checks = false, path = null, text = "", bed = 0, colours = 0, snap = false, grip = SNAP.grip, cup = false, rim = null, flat = false, loop = false, magnet = false, press = null } = {}) {
  if (snap) { plate = true; base = Math.max(base, SNAP.depth + 1); }
  if (press != null) { colours = 0; checks = false; plate = true; } if (flat) h = level(h);
  const { SH, zAt, terrain, isObj, cellTris, decalPolys, RAIL } = HV(), f = frame(h), pal = { ...PAL, ...h.pal }; if (flat) { const m = Math.max(f.W, f.D); f.x0 -= m - f.W >> 1; f.y0 -= m - f.D >> 1; f.W = f.D = m; }
  const k = cell || (mm - (rim ? 2 * rim.t : 0)) / Math.max(f.W, f.D), step = hz * k;   // step: mm a height step
  const low = f.lo - (flat ? 0 : 0.5), even = i => { const c = SH[h.S[i]]; return c && [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].every(([u, v]) => zAt(c, h.H[i], u, v) === zAt(c, h.H[i], 0, 0)); }, zOf = i => zAt(SH[h.S[i]], h.H[i], 0, 0);
  const pits = new Map(), under = snap ? SNAP.depth + 0.8 : 1.2, sheet = new Set();   // pits: cell -> [its radius, its depth], mm; sheet: the cells a light sheet lies on
  if (cup) { const at = cupCell(h, even), O = Array.from(h.O, c => c === 8 || c === 12 || c === 13 ? 0 : c); O[at] = 0; h = { ...h, O }; pits.set(at, [0.46 * k, 0.68 * k]); }
  const pegs = press != null && marks ? markers(h, hz).filter(m => even(m.cell)).map(m => peg(m, k, 3)) : [];
  if (press != null) { for (const m of pegs) pits.set(m.cell, [m.r + press, 3.2]);
    h.O.forEach((c, i) => { if (SH[h.S[i]] && !pits.has(i) && even(i) && (isObj(c) ? !marks : !terrain(c)[1] && !["tee", "cup", "post", "spikes"].includes(terrain(c)[2]))) sheet.add(i); });
    for (const i of [...sheet]) if (![1, -1, h.w, -h.w].some(d => sheet.has(i + d) && (Math.abs(d) > 1 || Math.floor((i + d) / h.w) === Math.floor(i / h.w)) && h.H[i + d] === h.H[i])) sheet.delete(i); }   // no sheet for a single square
  for (const [i, [, deep]] of pits) base = Math.max(base, deep + under - (zOf(i) - low) * step); if (sheet.size) base = Math.max(base, SHEET + under - 0.5 * step);
  h = { ...h, pits }; const lain = sheet.size ? { ...h, H: Array.from(h.H, (z, i) => sheet.has(i) ? z - SHEET / step : z) } : h;   // the ground a sheet lies on is lower by its thickness
  const floor = low - base / step, skin = colours ? 0.8 / step : 0, up = 0.4 / step;
  const per = bed ? Math.floor((bed - (rim ? 2 * rim.t : 0)) / k + 1e-9) : 1e9; if (per < 1) throw new Error(`a single cell (${k.toFixed(0)} mm) is longer than the bed`);
  const cuts = (n, at = []) => { const m = [0, ...at, n], out = [0]; for (let q = 0; q + 1 < m.length; q++) { const l = m[q + 1] - m[q], c = Math.ceil(l / per); for (let i = 1; i <= c; i++) out.push(m[q] + Math.round(i * l / c)); } return out; };
  const tiles = snap && h.parts, firsts = tiles ? tiles.filter(q => !q.x) : [], lines = firsts.slice(1).map((q, i) => Math.max(...tiles.slice(tiles.indexOf(firsts[i]), tiles.indexOf(q)).map(r => r.y + r.d)) + 1);   // between two rows of holes, and between two holes of a row
  const spots = [], cy = cuts(f.D, lines); for (let j = 0; j + 1 < cy.length; j++) { const row = lines.filter(v => v <= cy[j]).length, a = tiles ? tiles.indexOf(firsts[row]) : 0, own = tiles ? tiles.slice(a, row + 1 < firsts.length ? tiles.indexOf(firsts[row + 1]) : tiles.length) : [], cx = cuts(tiles ? own.at(-1).x + own.at(-1).w : f.W, own.slice(1).map(q => q.x - 1));   // a row of holes ends with its last one
    for (let i = 0; i + 1 < cx.length; i++) spots.push({ i, j, X: f.x0 + cx[i], Y: f.y0 + cy[j], W: cx[i + 1] - cx[i], D: cy[j + 1] - cy[j], hole: own.filter(q => q.x - 1 <= cx[i]).at(-1) }); }
  const pegged = new Set(pegs.map(m => m.cell)), things = marks ? markers(h, hz).filter(m => !pegged.has(m.cell) && !pits.has(m.cell)) : [], pieces = [], name = lettersOf(text), split = spots.length > 1; let cm3 = 0, hidden = 0;   // hidden: the area of the faces inside, where two blocks of a piece meet, mm2
  const rest = !h.parts && h.O.some((c, i) => c >= 0x60 && c < 0x70 && SH[h.S[i]]) ? terrain(0x60)[1] : "#ffc52e";   // of four colours, the last: blue on a hole with water
  const dot = Math.max(0.08, 0.5 / k); if (path) { let was = null; for (const s of path) { const z = s.air ? null : heightAt(h, s.x, s.y); if (z == null || was && Math.hypot(s.x - was.x, s.y - was.y) < 0.35) continue; was = s;
    things.push({ cell: Math.floor(s.y) * h.w + Math.floor(s.x), label: "Shot", col: "#e8283c", tris: lathe(disc(dot, -0.1, Math.max(0.07, 0.8 / k)), s.x, s.y, z * hz, 8), x: s.x, y: s.y }); } }
  const piece = (title, at, grid = [0, 0], more = null) => {   // gathers triangles by colour; add() takes them in cells and steps, addMm() in mm
    const by = new Map(), addMm = (what, col, tris) => { if (!tris.length) return; if (press != null) { if (!more || !more.placed) [what, col] = ["base", pal.a]; } else if (!colours) [what, col] = ["hole", "#d4d2cc"]; else if (colours < 99 && !["walls", "light squares", "dark squares"].includes(what)) [what, col] = ["the rest", rest];
      if (!by.has(col)) by.set(col, { name: what, col, out: [] }); const o = by.get(col).out; for (const t of tris) for (const p of t) o.push(p[0], p[1], p[2]); };
    return { title, addMm, add: (what, col, tris) => addMm(what, col, tris.map(t => t.map(p => [(p[0] - at[0]) * k, (p[1] - at[1]) * k, (p[2] - floor) * step]))),
      done() { if (!by.size) return; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { out } of by.values()) for (let c = 0; c < 3; c++) { let a = lo[c], b = hi[c]; for (let i = c; i < out.length; i += 3) { const v = out[i]; if (v < a) a = v; if (v > b) b = v; } lo[c] = a; hi[c] = b; }
        const used = {}, parts = [...by.values()].map(({ name, col, out }) => ({ name: (used[name] = (used[name] || 0) + 1) > 1 ? `${name} ${used[name]}` : name, col, tris: new Float32Array(out) })); for (const { tris: t } of parts) for (let i = 0; i < t.length; i++) t[i] -= lo[i % 3];
        for (const { tris: t } of parts) for (let i = 0; i < t.length; i += 9) cm3 += (t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6])) / 6000;
        pieces.push({ name: title, grid, at: [at[0] + lo[0] / k, at[1] + lo[1] / k], from: at, size: hi.map((v, i) => v - lo[i]), parts, ...more }); } };
  };
  const w0 = f.W * k, taken = new Set(things.filter(m => m.x == null).map(m => m.cell)), front = plate && !split && !(bed && f.D * k + SIGN > bed) && w0 > name.length * 3 + 4;   // the nameplate joins the plate if it fits there with letters of 3.5 mm or more, else it is a piece of its own
  const keys = snap && split ? snapPlaces(spots.map(q => [q.X * k, q.Y * k, q.W * k, q.D * k])) : null, slot = magnet && !split && Math.min(f.W, f.D) * k >= 14, sink = keys ? (SNAP.depth - 0.05) / step : slot ? 2.15 / step : 0;   // the ground stands 0.05 mm deep in the layer with the pockets
  const wallOf = mine => {           // the rim's blocks that stand on one piece: outside the plate they start on the bed, else on the plate
    const g = ground(h), inside = (x, y) => flat ? x >= f.x0 && y >= f.y0 && x < f.x0 + f.W && y < f.y0 + f.D : !!g(x, y), z = (x, y, u, v) => g(x, y) ? zAt(g(x, y), h.H[y * h.w + x], u, v) : low, t = flat ? rim.t / k : Math.min(rim.t / k, 0.4), out = [];
    const put = (pts, x, y, side) => { const cx = Math.min(f.x0 + f.W - 1, Math.max(f.x0, x)), cy = Math.min(f.y0 + f.D - 1, Math.max(f.y0, y)); if (!mine(cx, cy)) return; const from = cx === x && cy === y ? low - 0.3 / step : floor; out.push(...prism(pts, -1, rim.h / step, from)); if (side) hidden += k * step * ((pts[0][2] + pts[1][2]) / 2 - from); };   // half a square long, two faces
    for (let y = f.y0; y < f.y0 + f.D; y++) for (let x = f.x0; x < f.x0 + f.W; x++) if (inside(x, y)) {
      for (const [dx, dy, a, b] of [[0, -1, [0, 0], [1, 0]], [1, 0, [1, 0], [1, 1]], [0, 1, [1, 1], [0, 1]], [-1, 0, [0, 1], [0, 0]]]) { if (inside(x + dx, y + dy)) continue;
        for (const s of [0, 0.5]) { const [p, q] = [s, s + 0.5].map(e => [0, 1].map(c => a[c] + (b[c] - a[c]) * e)), P = ([u, v], o) => [x + u + dx * o, y + v + dy * o, z(x, y, u, v)]; put([P(p, 0), P(q, 0), P(q, t), P(p, t)], x + dx, y + dy, true); } }
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (!inside(x + dx, y) && !inside(x, y + dy) && !inside(x + dx, y + dy)) { const u = (dx + 1) / 2, v = (dy + 1) / 2, h0 = z(x, y, u, v);
        put([[0, 0], [t, 0], [t, t], [0, t]].map(([a, b]) => [x + u + dx * a, y + v + dy * b, h0]), x + dx, y + dy); } }
    return merged(out); };
  spots.forEach(({ i, j, X, Y, W, D, hole }, spot) => {
    const mates = spots.filter(q => q.hole === hole), p = piece(hole ? `hole ${hole.n}` + (mates.length > 1 ? ` piece ${mates.indexOf(spots[spot]) + 1}` : "") : split ? `row ${j + 1} piece ${i + 1}` : "hole", [X, Y], [i, j]), tiles = new Map();
    if (keys) p.addMm("walls", pal.wall, snapSlab(W * k, D * k, keys.own[spot])); else if (slot) p.addMm("walls", pal.wall, holed([0, 0, W * k, D * k], 5.2, 2.2)); if (sink) hidden += 2 * W * D * k * k;
    const mine = (x, y) => x >= X && x < X + W && y >= Y && y < Y + D, up2 = z => (z - floor) * step;
    for (const [n, [r, deep]] of pits) { const x = n % h.w, y = Math.floor(n / h.w), top = up2(zOf(n)); if (mine(x, y)) { p.addMm("walls", pal.wall, pit([(x - X) * k, (y - Y) * k, (x + 1 - X) * k, (y + 1 - Y) * k], r, sink * step, top, top - deep)); hidden += 8 * k * (top - sink * step); } }
    if (rim) p.add("walls", pal.wall, wallOf(mine));
    if (loop && !split) { const as = turns(0, 0), at = [6.2, -4], R = (r, z) => circle(as, ...at, r, z); p.addMm("walls", pal.wall, tube([R(6.2, 0), R(6.2, base), R(2.6, base), R(2.6, 0)])); }
    p.add("walls", pal.wall, body(lain, [X, Y, W, D], floor + sink, plate ? low : null, skin).map(t => t.map(q => [q[0] + X, q[1] + Y, q[2]])));
    const lay = (what, col, pts, a, b) => { if (!tiles.has(col)) tiles.set(col, [what, []]); tiles.get(col)[1].push(...prism(pts, a, b)); }, extra = [], rails = [];
    const railed = (n, x, y, rail) => { const z = zOf(n) - SHEET / step, a = (EDGE + press) / k; for (const [u, v] of [[0.5, 0], [0, 0.5]]) extra.push(["base", pal.a, prism([[a, a], [0.5 - a, a], [0.5 - a, 0.5 - a], [a, 0.5 - a]].map(([s, t]) => [x + u + s, y + v + t, z]), -0.3 / step, (SHEET - (rail ? 0.4 : 0)) / step)]); };   // the dark squares that fill the sheet's windows, a little lower under a rail
    for (let y = Y; y < Y + D; y++) for (let x = X; x < X + W; x++) {
      const n = y * h.w + x, c = SH[h.S[n]], code = h.O[n]; if (!c) continue;
      if (pits.has(n)) continue; const [what, tcol, decal] = isObj(code) ? terrain(0) : terrain(code), M = ([u, v]) => [x + u, y + v, zAt(c, h.H[n], u, v)];
      for (const { t, check } of cellTris(c)) { const odd = check % 2, high = checks && odd && !tcol && !taken.has(n);   // water, sand and the like stay smooth, and so does the ground under a marker
        if (colours) lay(...tcol ? [what.replace(/ (down|up)-.*/, ""), tcol] : odd ? ["dark squares", pal.a] : ["light squares", pal.b], t.map(M), -skin, high ? up : 0);
        else if (high) lay("squares", "", t.map(M), -0.1 / hz, up); }
      if (sheet.has(n)) railed(n, x, y, decal === "rail" && details);
      if (!details) continue;
      if (decal === "spikes") for (const q of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const s = M(q); extra.push(["spikes", "#e84040", lathe([[0, -0.1], [0.16, -0.1], [0.16, 0.02], [0, 0.32]], s[0], s[1], s[2] * hz, 8).map(t => t.map(p => [p[0], p[1], p[2] / hz]))]); }
      else if (press == null) for (const [pts, fill] of decalPolys(decal, code)) extra.push([...colours === 4 && tcol ? ["dark squares", pal.a] : [decal === "jump" ? "jump strips" : "arrows", fill], prism(pts.map(M), -0.1 / hz, 0.6 / step)]);
      if (decal === "rail") { const [a, b, s, e] = RAIL[code - 0x28], l = Math.hypot(s - a, e - b), w = Math.max(0.05, 0.42 / k), dx = (e - b) / l * w, dy = -(s - a) / l * w, z0 = M([a, b])[2], z1 = M([s, e])[2];   // at least two 0.4 mm lines wide
        (sheet.has(n) ? rails : extra).push(["guard rails", "#2ec040", prism([[a + dx, b + dy, z0], [s + dx, e + dy, z1], [s - dx, e - dy, z1], [a - dx, b - dy, z0]].map(([u, v, z]) => [x + Math.min(1, Math.max(0, u)), y + Math.min(1, Math.max(0, v)), z]), sheet.has(n) ? -0.2 / step : -0.1 / hz, 0.2 / hz), n]); }
    }
    for (const [col, [what, t]] of tiles) p.add(what, col, merged(t));
    for (const e of extra) p.add(...e);
    for (const m of things) { const x = m.cell % h.w, y = Math.floor(m.cell / h.w); if (x >= X && x < X + W && y >= Y && y < Y + D && !(m.x - dot < X || m.x + dot > X + W || m.y - dot < Y || m.y + dot > Y + D)) p.add(m.col === "#ff8a2a" ? "enemies" : m.label ? m.label.toLowerCase() : "markers", m.col, m.tris.map(t => t.map(q => [q[0], q[1], q[2] / hz]))); }
    if (name && front) { const s = sign(name, w0, SIGN + 0.6, base), down = t => t.map(q => [q[0], q[1] - SIGN, q[2]]); p.addMm("walls", pal.wall, s.block.map(down)); p.addMm("light squares", pal.b, s.letters.map(down)); }
    p.done();
    if (press == null) return;
    const pre = split ? p.title + " " : "", put = (name, col, all) => { if (!all.length) return; const lie = [], stand = []; for (const [a, b] of all) { lie.push(...a); stand.push(...b); }   // lie: as it prints; stand: where it goes
      const q = piece(pre + name, [X, Y], [i, j], { side: true, placed: { col, tris: new Float32Array(stand.flat(2)) } }); q.addMm(name, col, lie); q.done(); };
    put("light sheets", pal.b, sheetsOf(h, [...sheet].filter(n => mine(n % h.w, Math.floor(n / h.w))), k, press).map(({ cells, tris }) => { const top = up2(zOf(cells[0])), own = new Set(cells);
      const all = [...tris, ...rails.filter(r => own.has(r[3])).flatMap(r => r[2].map(t => t.map(q => [(q[0] - X) * k, (q[1] - Y) * k, up2(q[2]) - top + SHEET])))].map(t => t.map(q => q[3] ? [q[0] - X * k, q[1] - Y * k, q[2]] : q));
      return [all, all.map(t => t.map(q => [q[0], q[1], q[2] + top - SHEET]))]; }));
    const own = pegs.filter(m => mine(m.cell % h.w, Math.floor(m.cell / h.w))), s = 0.8 * k + 3, per = Math.max(1, Math.floor(Math.min(bed || 200, W * k) / s));
    put("trees and enemies", "#ffc52e", own.map((m, n) => { const x = m.cell % h.w - X, y = Math.floor(m.cell / h.w) - Y; return [lathe(m.prof, (n % per + 0.5) * s, (Math.floor(n / per) + 0.5) * s, 3), lathe(m.prof, (x + 0.5) * k, (y + 0.5) * k, up2(zOf(m.cell)))]; }));
  });
  if (name && !front) { const w = Math.min(bed || 1e9, name.length * 6 + 5), s = sign(name, w, SIGN, base), p = piece("nameplate", [f.x0 + (f.W - w / k) / 2, f.y0 - 1 - SIGN / k], [0, 0], { side: true }); p.addMm("walls", pal.wall, s.block); p.addMm("light squares", pal.b, s.letters); p.done(); }
  if (keys && keys.n) { const l = 2 * SNAP.reach + 2, w = SNAP.end + 2, per = Math.max(1, Math.floor(Math.min(bed || 200, f.W * k) / l)), most = per * Math.max(1, Math.floor((bed || 1e9) / w));   // no sheet of them longer than the bed
    for (let from = 0; from < keys.n; from += most) { const n = Math.min(most, keys.n - from), p = piece(from ? `clips ${from / most + 1}` : "clips", [f.x0, f.y0 - 2 - (SIGN + (from + n) / per * w) / k], [0, 0], { side: true });
    p.addMm("walls", pal.wall, Array.from({ length: n }, (_, i) => snapKey(grip).map(t => t.map(q => [q[0] + (i % per + 0.5) * l, q[1] + (Math.floor(i / per) + 0.5) * w, q[2]]))).flat()); p.done(); } }
  return { k, cm3, floor: floor * hz, keys: keys ? keys.n : 0, loose: keys ? keys.loose : 0, hidden, sheets: sheet.size, bare: magnet && !slot ? "magnet" : loop && split ? "eye" : "", pieces: slots(pieces) };
}
// what a print takes: { g: grams of PLA, min: minutes on a fast printer }, with two walls and 15% inside, from its volume and outer surface. Fitted to
// Bambu Studio's figures for an X1 Carbon at 0.2 mm (tools/hole3d_check.mjs has them): the grams within 3%, the time within 8%. In colours each change of
// filament adds 1.85 minutes and 0.33 g thrown away, for a printer with one nozzle; { changes, waste } say how many and how much.
function changes(pieces) {         // on a plate with these on it: the colours each 0.2 mm layer needs, starting with the one the layer below ended on
  const cols = [...new Set(pieces.flatMap(q => q.parts.map(r => r.col)))], top = Math.ceil(Math.max(...pieces.map(q => q.size[2])) / 0.2) + 1, on = cols.map(() => new Int32Array(top + 1));
  for (const q of pieces) for (const { tris: t, col } of q.parts) { const l = on[cols.indexOf(col)]; for (let i = 0; i < t.length; i += 9) { const a = Math.min(t[i + 2], t[i + 5], t[i + 8]), b = Math.max(t[i + 2], t[i + 5], t[i + 8]), from = Math.max(0, Math.floor(a / 0.2 + 0.01)); l[Math.min(from, Math.max(0, Math.ceil(b / 0.2 - 0.01) - 1))]++; l[Math.max(from + 1, Math.ceil(b / 0.2 - 0.01))]--; } }
  let n = 0, ends = null; for (let z = 0, sum = cols.map(() => 0); z < top; z++) { const now = []; on.forEach((l, c) => { if (sum[c] += l[z]) now.push(c); }); if (!now.length) continue;
    const goes = ends && now.filter(c => ends.includes(c)); n += now.length - (ends && goes.length ? 1 : 0) - (ends ? 0 : 1); ends = now.length > 1 && goes && goes.length === 1 ? now.filter(c => c !== goes[0]) : now; }
  return n;
}
function estimate(h, o, plates = 1, laid = []) {   // laid: the pieces on each plate, for their colours
  const p = print(h, { ...o, colours: 0, checks: false }); let v = 0, a = -p.hidden / 100;
  for (const q of p.pieces) for (const { tris: t } of q.parts) for (let i = 0; i < t.length; i += 9) { const c = cross3([t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]]); a += Math.hypot(...c) / 200; v += (t[i] * c[0] + t[i + 1] * c[1] + t[i + 2] * c[2]) / 6000; }
  const shell = Math.min(v, a * 0.085), g = 1.26 * (shell + 0.15 * (v - shell)); const n = o.colours ? laid.reduce((s, q) => s + changes(q), 0) : 0;
  return { g: g + 0.33 * n, changes: n, waste: 0.33 * n, min: 1.85 * n + (o.checks || o.press ? 8.6 * plates + 0.574 * g + 0.125 * a : 13 * plates + g) };   // the edges of all those raised squares take time
}
const joined = piece => { const n = piece.parts.reduce((s, p) => s + p.tris.length, 0), out = new Float32Array(n); let at = 0; for (const p of piece.parts) { out.set(p.tris, at); at += p.tris.length; } return out; };
// a filament for each colour, the same one in every piece: walls 1, light squares 2, dark squares 3, then the others as they come
function slots(pieces) {
  const parts = pieces.flatMap(q => q.parts), cols = ["walls", "light squares", "dark squares"].map(n => (parts.find(r => r.name === n) || {}).col); for (const r of parts) if (!cols.includes(r.col)) cols.push(r.col);
  for (const r of parts) r.slot = cols.indexOf(r.col) + 1; return pieces;
}
// a piece as the files of a 3MF: one object made of a part for each colour, with the colours as materials
function threemf(piece, title) {
  const esc = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), enc = v => new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>\n` + v), P = piece.parts, n = P.length + 2;
  const mesh = t => { const ids = new Map(), v = [], f = []; for (let i = 0; i < t.length; i += 9) { const c = [0, 3, 6].map(j => { const k = `x="${+t[i + j].toFixed(4)}" y="${+t[i + j + 1].toFixed(4)}" z="${+t[i + j + 2].toFixed(4)}"`; let q = ids.get(k); if (q == null) { ids.set(k, q = ids.size); v.push(`<vertex ${k}/>`); } return q; });
    if (c[0] !== c[1] && c[1] !== c[2] && c[0] !== c[2]) f.push(`<triangle v1="${c[0]}" v2="${c[1]}" v3="${c[2]}"/>`); } return `<mesh><vertices>${v.join("")}</vertices><triangles>${f.join("")}</triangles></mesh>`; };
  return [["[Content_Types].xml", enc(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`)],
    ["_rels/.rels", enc(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`)],
    ["3D/3dmodel.model", enc(`<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${esc(title)}</metadata><resources>`
      + `<basematerials id="1">${P.map(p => `<base name="${esc(p.name)}" displaycolor="${p.col.toUpperCase()}FF"/>`).join("")}</basematerials>`
      + P.map((p, i) => `<object id="${i + 2}" type="model" name="${esc(p.name)}" pid="1" pindex="${i}">${mesh(p.tris)}</object>`).join("")
      + `<object id="${n}" type="model" name="${esc(title)}"><components>${P.map((_, i) => `<component objectid="${i + 2}"/>`).join("")}</components></object></resources><build><item objectid="${n}"/></build></model>`)],
    ["Metadata/model_settings.config", enc(`<config><object id="${n}"><metadata key="name" value="${esc(title)}"/><metadata key="extruder" value="1"/>${P.map((p, i) => `<part id="${i + 2}" subtype="normal_part"><metadata key="name" value="${esc(p.name)}"/><metadata key="extruder" value="${p.slot}"/></part>`).join("")}</object></config>`)]];   // which filament prints which part, as Bambu Studio and OrcaSlicer write it
}
// the pieces laid out on as many beds [w, d] (mm) as they need, in rows, 3 mm in from the edge and 4 mm apart; a slicer may pack them tighter
function plates(p, [w, d]) {
  const at = [], beds = [], rows = [], own = [], apart = p.pieces.some(q => q.placed), of = q => apart ? q.parts[0].col : "";   // rows: a bed's rows of pieces [bed, y, depth, how far it is filled]; own: a bed's colour, when each is printed alone
  p.pieces.map((q, i) => [q, i]).sort((a, b) => b[0].size[1] - a[0].size[1]).forEach(([q, i]) => {
    const [W, D] = q.size, c = of(q); let r = rows.find(r => own[r[0]] === c && D <= r[2] && r[3] + W <= w - 3);
    if (!r) { let b = beds.findIndex((y, n) => own[n] === c && y + D <= d - 3); if (b < 0) { b = beds.push(3) - 1; own.push(c); } rows.push(r = [b, beds[b], D, 3]); beds[b] += D + 4; }
    at[i] = [r[0], r[3], r[1]]; r[3] += W + 4; });
  const across = Math.ceil(Math.sqrt(beds.length)), corner = beds.map((_, b) => [(b % across) * (w + 25), -Math.floor(b / across) * (d + 25)]);
  const mid = beds.map((y, b) => [(w - 1 - Math.max(...rows.filter(r => r[0] === b).map(r => r[3]))) / 2 + 1, (d - 1 - y) / 2 + 1].map(v => Math.max(0, v)));   // each bed's pieces in its middle
  return { beds: corner, on: at.map(([b]) => b), at: at.map(([b, x, y]) => [corner[b][0] + mid[b][0] + x, corner[b][1] + mid[b][1] + y]) };
}
function printMesh(p, bed) {       // the pieces as the view draws them: put together, with a gap where they are cut, or on beds [w, d] mm
  const lay = bed && plates(p, bed), extra = [], [w, d] = bed || [];
  if (lay) for (const [x, y] of lay.beds) { const slab = (x0, y0, x1, y1, a, b, col) => prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => [q[0] / p.k, q[1] / p.k, 0]), a / p.k, b / p.k).forEach(t => extra.push([t, rgb(col)]));
    slab(x, y, x + w, y + d, -4, -0.6, "#34323c"); for (let g = 0; g <= w; g += 20) slab(x + g - 0.3, y, x + g + 0.3, y + d, -0.7, -0.3, "#6a6676"); for (let g = 0; g <= d; g += 20) slab(x, y + g - 0.3, x + w, y + g + 0.3, -0.7, -0.3, "#6a6676"); }   // lines 2 cm apart
  const shown = lay ? p.pieces : p.pieces.filter(q => !/^clips/.test(q.name)), of = q => !lay && q.placed ? [q.placed] : q.parts, n = shown.reduce((s, q) => s + of(q).reduce((a, r) => a + r.tris.length / 3, 0), 0) + extra.length * 3, data = new Float32Array(n * STEP), box = [1e9, 1e9, 0, -1e9, -1e9, 0]; let o = 0;
  box[2] = box[5] = p.floor; const grow = (X, Y, W, D) => { box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[3] = Math.max(box[3], X + W); box[4] = Math.max(box[4], Y + D); };
  if (lay) for (const [x, y] of lay.beds) grow(x / p.k, y / p.k, w / p.k, d / p.k);
  for (const [t, c] of extra) { const N = normal(t.flat()); for (const q of t) { data.set([q[0], q[1], p.floor + q[2], ...c, ...N, 0, 0], o); o += STEP; } }
  shown.forEach((q, i) => { const [X, Y] = lay ? lay.at[i].map(v => v / p.k) : (q.placed ? q.from : q.at).map((v, c) => v + q.grid[c] * 0.8);
    grow(X, Y, q.size[0] / p.k, q.size[1] / p.k); box[5] = Math.max(box[5], p.floor + q.size[2] / p.k);
    for (const { col, tris } of of(q)) { const c = rgb(col); for (let i = 0; i < tris.length; i += 9) { const N = normal(tris.subarray(i, i + 9)); for (let j = 0; j < 9; j += 3) { data.set([X + tris[i + j] / p.k, Y + tris[i + j + 1] / p.k, p.floor + tris[i + j + 2] / p.k, ...c, ...N, 0, 0], o); o += STEP; } } } });
  return { data, land: n, pick: [], marks: [], box };
}
function stl(tris, name = "hole") {
  const n = tris.length / 9, buf = new Uint8Array(84 + n * 50), dv = new DataView(buf.buffer);
  [...name.slice(0, 79)].forEach((c, i) => { buf[i] = c.charCodeAt(0) & 0x7F; }); dv.setUint32(80, n, true);
  for (let i = 0; i < n; i++) { const o = 84 + i * 50, t = tris.subarray(i * 9, i * 9 + 9), N = normal(t);
    for (let j = 0; j < 3; j++) dv.setFloat32(o + j * 4, N[j], true);
    for (let j = 0; j < 9; j++) dv.setFloat32(o + 12 + j * 4, t[j], true); }
  return buf;
}
function normal(t) {
  const a = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], b = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
  return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
}
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);

// ---------- the view's meshes: 11 floats a corner (position, colour, normal, what it is made of, one number for it) ----------
const FLAT = 0, GROUND = 1, EARTH = 2, WATER = 3, SAND = 4, SHINY = 5, SHADE = 6, STEP = 11;   // EARTH: depth below its edge; SHADE: how dark
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => v / 255); };
function smooth(ts) {              // rounded shapes: each corner's normal, averaged over the faces that nearly agree there
  const at = new Map(), N = ts.map(t => normal(t.flat())), key = p => p.map(v => Math.round(v * 1e4)).join();
  ts.forEach((t, i) => t.forEach(p => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push(N[i]); }));
  return ts.map((t, i) => t.map(p => unit(at.get(key(p)).filter(n => dot(n, N[i]) > 0.6).reduce((a, n) => a.map((v, k) => v + n[k]), [0, 0, 0]))));
}
function meshes(h, hz, full) {
  const { SH, zAt, terrain, isObj, cellTris, decalPolys, RAIL, edgeRails } = HV(), g = ground(h), out = [], pick = [], marks = markers(h, hz);
  const pal = { ...PAL, ...h.pal }, checks = [pal.b, pal.a].map(rgb);
  const tri = (a, b, c, col, up, m = FLAT, e = 0) => { let n = normal([...a, ...b, ...c]); if (up && n[2] < 0) n = n.map(v => -v); [a, b, c].forEach((p, i) => out.push(...p, ...col, ...n, m, e ? e[i] : 0)); };
  let lo = 1e9, hi = -1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) if (g(x, y)) { const z = h.H[y * h.w + x]; lo = Math.min(lo, z - 1); hi = Math.max(hi, z + 1);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 < x0) return null;
  const wall = rgb(pal.wall), floor = (lo - 0.5) * hz;
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) {
    const c = g(x, y); if (!c) continue;
    const i = y * h.w + x, H = h.H[i], code = h.O[i], [, tcol, decal] = isObj(code) ? terrain(0) : terrain(code);
    const M = (u, v, up = 0) => [x + u, y + v, zAt(c, H, u, v) * hz + up];
    for (const { t, check } of cellTris(c)) {
      const odd = (x * 2 + y * 2 + check) % 2, col = tcol ? rgb(tcol).map(v => v * (odd ? 0.9 : 1)) : checks[odd], p = t.map(([u, v]) => M(u, v));
      tri(...p, col, true, code >= 0x60 && code < 0x70 ? WATER : code === 4 ? SAND : GROUND); pick.push([p, x, y]);
    }
    for (const [nx, ny, u0, v0, u1, v1] of [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1], [-1, 0, 0, 1, 0, 0]]) {
      const o = g(x + nx, y + ny), oz = (u, v) => zAt(o, h.H[(y + ny) * h.w + x + nx], u - nx, v - ny), a = M(u0, v0), b = M(u1, v1);
      if (o && oz(u0, v0) * hz >= a[2] && oz(u1, v1) * hz >= b[2]) continue;
      const a2 = [a[0], a[1], floor], b2 = [b[0], b[1], floor], ea = a[2] - floor, eb = b[2] - floor; tri(a2, b2, b, wall, 0, EARTH, [ea, eb, 0]); tri(a2, b, a, wall, 0, EARTH, [ea, 0, 0]);
    }
    if (full && decal === "spikes") for (const [u, v] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) for (const t of lathe([[0.11, 0], [0, 0.3]], x + u, y + v, M(u, v)[2], 8)) tri(...t, rgb("#e84040"), 0, SHINY);
    else for (const [pts, fill] of decalPolys(decal, code)) for (let k = 1; k + 1 < pts.length; k++) tri(...[pts[0], pts[k], pts[k + 1]].map(([u, v]) => M(u, v, 0.02)), rgb(fill), true);
    const col = rgb("#2ec040"), bar = ([a, b, s, e], up, w) => { const p = M(a, b), q = M(s, e), p2 = M(a, b, up), q2 = M(s, e, up);   // a fence, or a rail on an edge
      if (!full) { tri(p, q, q2, col); tri(p, q2, p2, col); } else {   // a bar, square across
        const d = unit([q[0] - p[0], q[1] - p[1], 0]), A = (P, k) => [P[0] - d[1] * k, P[1] + d[0] * k, P[2]];
        for (const k of [-w, w]) { const t = [A(p, k), A(q, k), A(q2, k), A(p2, k)]; if (k > 0) t.reverse(); tri(t[0], t[1], t[2], col, 0, SHINY); tri(t[0], t[2], t[3], col, 0, SHINY); }
        for (const [t0, t1, f] of [[p, p2, 1], [q, q2, -1]]) { tri(A(t0, w * f), A(t0, -w * f), A(t1, -w * f), col, 0, SHINY); tri(A(t0, w * f), A(t1, -w * f), A(t1, w * f), col, 0, SHINY); }
        tri(A(p2, -w), A(q2, -w), A(q2, w), col, true, SHINY); tri(A(p2, -w), A(q2, w), A(p2, w), col, true, SHINY); } };
    if (decal === "rail") bar(RAIL[code - 0x28], 0.2, 0.05); for (const r of edgeRails(h, i)) bar(r, 0.1, 0.04);
  }
  const land = out.length / STEP;     // the markers follow the ground, each drawn on its own: a shot takes enemies away
  for (const m of marks) {
    m.from = out.length / STEP; const nice = full && m.nice(); if (nice) m.at[2] = nice.reduce((z, [ts]) => ts.reduce((v, t) => Math.max(v, t[0][2], t[1][2], t[2][2]), z), -99) + 0.12;
    for (const [ts, col, shiny] of nice || [[m.tris, m.col, 0]]) { const N = full && smooth(ts), c = rgb(col); if (!full) { for (const t of ts) tri(...t, c); continue; }
      ts.forEach((t, i) => t.forEach((p, k) => out.push(...p, ...c, ...N[i][k], shiny ? SHINY : FLAT, 0))); }
    m.n = out.length / STEP - m.from; m.from2 = out.length / STEP;   // and its shadow, laid over the ground away from the sun
    const [x, y, top] = m.at, z = heightAt(h, x, y) * hz, tall = top - 0.12 - z, l = Math.hypot(SUN[0], SUN[1]), a = [-SUN[0] / l, -SUN[1] / l], len = tall * l / SUN[2] * 0.6;
    if (full && tall > 0.2) { const P = (k, v) => { const c = Math.cos(k * Math.PI / 8) * v, s = Math.sin(k * Math.PI / 8) * v * 0.24, f = len / 2 + c * (len / 2 + 0.2), X = x + a[0] * f - a[1] * s, Y = y + a[1] * f + a[0] * s, g = heightAt(h, X, Y); return [X, Y, (g == null || Math.abs(g * hz - z) > 0.6 ? z : g * hz) + 0.03]; };
      const mid = P(0, 0), dark = [0, 0, 0]; for (let k = 0; k < 16; k++) { tri(mid, P(k, 0.6), P(k + 1, 0.6), dark, true, SHADE, [0.42, 0.36, 0.36]); tri(P(k, 0.6), P(k, 1), P(k + 1, 1), dark, true, SHADE, [0.36, 0, 0]); tri(P(k, 0.6), P(k + 1, 1), P(k + 1, 0.6), dark, true, SHADE, [0.36, 0, 0.36]); } }
    m.n2 = out.length / STEP - m.from2;
  }
  for (const p of h.parts || []) marks.push({ tris: [], label: "Hole " + p.n, big: true, at: [p.x + p.w / 2, p.y + p.d / 2, hi * hz + 1] });   // a whole course: a sign over each hole
  return { data: new Float32Array(out), land, pick, marks, box: [x0, y0, lo * hz, x1, y1, hi * hz] };
}
const BALL = 0.18;                 // the ball's radius in cells: about the 16 px sprite against the 45 px cell side
function ballMesh() {              // white with a blue band and red ends, so you can see it roll
  const out = []; for (const t of lathe(ring(1, 16), 0, 0, 0, 24)) { const mz = Math.abs(t[0][2] + t[1][2] + t[2][2]) / 3, col = rgb(mz < 0.25 ? "#2f6fe0" : mz > 0.93 ? "#e84040" : "#fbfaf4"); for (const p of t) out.push(...p, ...col, ...p, SHINY, 0); }
  return new Float32Array(out);
}
// a hole's light: how open each spot is (red) and whether the sun reaches it (green), worked out once from the heights
function bake(h, hz) {
  const R = h.w * h.d > 900 ? 6 : 12, w = h.w * R, d = h.d * R, px = new Uint8Array(w * d * 4).fill(255), Z = new Float32Array(w * d).fill(-99); let top = -99;
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { const z = heightAt(h, (x + 0.5) / R, (y + 0.5) / R); if (z != null) top = Math.max(top, Z[y * w + x] = z * hz); }
  const zz = (x, y) => x < 0 || y < 0 || x >= w || y >= d ? -99 : Z[(y | 0) * w + (x | 0)], round = Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 6, q = [2, 6, 12][i / 12 | 0] * R / 12; return [Math.cos(a) * q, Math.sin(a) * q, q]; });
  const l = Math.hypot(SUN[0], SUN[1]), sx = SUN[0] / l, sy = SUN[1] / l, rise = SUN[2] / l / R;
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { const i = y * w + x, z = Z[i]; if (z < -90) continue; let shut = 0, lit = 1;
    for (const [a, b, q] of round) { const o = zz(x + 0.5 + a, y + 0.5 + b); if (o > z) shut += Math.min(1, (o - z) * R / q / 1.6) / 36; }
    for (let k = 1; lit > 0 && z + rise * k < top; k++) { const o = zz(x + 0.5 + sx * k, y + 0.5 + sy * k); lit = Math.min(lit, 1 - (o - z - rise * k - 0.01) * R / Math.max(1.2, k * 0.1)); }
    px[i * 4] = 255 * Math.max(0, 1 - shut * 1.35); px[i * 4 + 1] = 255 * Math.max(0, lit); }
  return { px, w, d };
}

// A shot made ready to play: positions, how far the ball has rolled over, and the ball cam, worked out for every frame
// beforehand so the time bar can jump anywhere and slow motion looks the same.
const jumped = (P, i) => i > 0 && Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) > 1;   // through a warp: no ball goes a cell a pass
function track(h, path, hz, zk, aim) {
  const n = path.length, P = path.map(s => [s.x, s.y, (s.z * zk - 1) * hz + BALL]), turn = [], cam = [];
  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], yaw = aim * Math.PI / 180, dir = yaw, high = null;
  for (let i = 0; i < n; i++) {
    const p = P[i], o = jumped(P, i) ? p : P[Math.max(0, i - 1)], dx = p[0] - o[0], dy = p[1] - o[1], len = Math.hypot(dx, dy);
    if (len > 1e-6) {              // roll about the level axis across the way it moves
      const a = len / BALL, x = -dy / len, y = dx / len, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
      const Q = [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c];
      R = [0, 1, 2].flatMap(r => [0, 1, 2].map(k => Q[r * 3] * R[k] + Q[r * 3 + 1] * R[3 + k] + Q[r * 3 + 2] * R[6 + k]));
    }
    turn.push(R);
    if (len > 0.004) dir = Math.atan2(dy, dx);   // hold the heading when it hardly moves
    yaw += Math.atan2(Math.sin(dir - yaw), Math.cos(dir - yaw)) * 0.05;
    const back = 3.4, cx = Math.cos(yaw), cy = Math.sin(yaw); let need = p[2] + 1.5;
    for (const s of [0.15, 0.3, 0.45, 0.6, 0.8, 1]) {   // high enough that no hill stands between
      const z = heightAt(h, p[0] - cx * back * s, p[1] - cy * back * s); if (z != null) need = Math.max(need, p[2] + (z * hz + 0.25 - p[2]) / s); }
    need = Math.min(need, p[2] + 7); high = high == null ? need : high + (need - high) * (need > high ? 0.15 : 0.04);
    cam.push([[p[0] - cx * back, p[1] - cy * back, high], [p[0] + cx * 0.8, p[1] + cy * 0.8, p[2]]]);
  }
  return { P, turn, cam };
}

// ---------- WebGL ----------
const VS = `attribute vec3 p, c, n; attribute vec2 e; uniform mat4 V, M; varying vec3 C, N, W; varying vec2 X; void main() { C = c; X = e; N = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * n; vec4 w = M * vec4(p, 1.); W = w.xyz; gl_Position = V * w; }`;
const HEAD = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
float h(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); }
float vn(vec2 p) { vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(p), h(p + vec2(1, 0)), f.x), mix(h(p + vec2(0, 1)), h(p + vec2(1, 1)), f.x), f.y); }
`;
// T: lit or not, brightness, opacity, detailed or not. B: the hole's size. K: seconds, for the water. G: the wall's top edge
const FS = HEAD + `varying vec3 C, N, W; varying vec2 X; uniform vec4 T; uniform vec3 E, G; uniform vec2 B; uniform float K; uniform sampler2D S;
vec2 px(vec2 v) {
#ifdef GL_OES_standard_derivatives
  return max(fwidth(v), vec2(.001));
#else
  return vec2(.04);
#endif
}
void main() {
  float m = floor(X.x + .5); vec3 n = normalize(N), c = C;
  if (m == 6.) { gl_FragColor = vec4(0., 0., 0., X.y); return; }
  if (T.x == 0.) { gl_FragColor = vec4(c * T.y, 1.) * T.z; return; }
  if (T.w == 0.) { gl_FragColor = vec4(c * (.5 + .55 * max(0., dot(n, normalize(vec3(-.35, -.5, .85))))), 1.); return; }
  vec3 l = normalize(vec3(SUN)), v = normalize(E - W); float open = 1., sun = 1., glint = 0.;
  if (m > .5 && m < 4.5 && m != 2.) { vec4 s = texture2D(S, W.xy / B); open = s.r; sun = s.g; }
  if (m == 1.) { vec2 g = abs(fract(W.xy * 2. + .5) - .5), w = px(W.xy * 2.); float k = 1. - smoothstep(0., w.x + .02, g.x) * smoothstep(0., w.y + .02, g.y);
    c *= (1. - .16 * k * clamp(.4 / max(w.x, w.y), 0., 1.)) * (.96 + .08 * vn(W.xy * 9.)); glint = .1; }
  else if (m == 2.) { float u = W.x + W.y, y = W.z * 5. + vn(vec2(u * 1.3, 3.)) * .9; c *= .8 + .28 * vn(vec2(u * 3., y * 2.2)) + .14 * step(.5, fract(y * .6));
    float edge = .09 + .05 * vn(vec2(u * 7., 1.)); if (X.y < edge) c = mix(G, G * .65, X.y / edge); c *= mix(1., .66, clamp(X.y / 2.4, 0., 1.)); }
  else if (m == 3.) { vec2 q = W.xy * 5.; float a = vn(q + K) + .5 * vn(q * 2.1 - K * 1.3); n = normalize(vec3(vn(q * 1.4 + 4. + K * .7) - .5, vn(q * 1.4 + 9. - K * .6) - .5, 4.));
    c = mix(vec3(.13, .42, .85), vec3(.34, .72, .98), a * .6) + smoothstep(.05, 0., abs(a - .78)) * .3; glint = 1.2; }
  else if (m == 4.) c *= (.9 + .2 * h(W.xy * 42.) * clamp(.03 / px(W.xy).x, 0., 1.)) * (.93 + .1 * sin((W.x + W.y * .4 + vn(W.xy * 3.) * .5) * 24.));
  else if (m == 5.) glint = .6;
  float d = max(0., dot(n, l)); vec3 sky = mix(vec3(.42, .38, .46), vec3(.58, .63, .78), n.z * .5 + .5), o = c * (sky * open + vec3(.69, .63, .50) * d * sun);
  o += glint * pow(max(0., dot(n, normalize(l + v))), 48.) * sun * vec3(1., .97, .88);
  if (m == 5.) o += c * pow(1. - max(0., dot(n, v)), 3.) * .3;
  gl_FragColor = vec4(o * T.y, 1.);
}`.replace("SUN", SUN.join());
const SKYV = `attribute vec3 p; varying vec2 Q; void main() { Q = p.xy; gl_Position = vec4(p.xy, .9999, 1.); }`;
const SKYF = HEAD + `varying vec2 Q; uniform vec3 a, b, c; uniform vec3 o;   // o: wide against high, and where the camera looks
void main() { vec2 q = vec2(Q.x * o.x, Q.y * 2.2) * 1.3 + 7. + o.yz; float f = vn(q) * .5 + vn(q * 2.1) * .28 + vn(q * 4.3) * .14 + vn(q * 9.) * .07, y = Q.y * .5 + .5, k = smoothstep(.5, .66, f + (.35 - y) * .22);
  gl_FragColor = vec4(mix(mix(b, a, y * y * (3. - 2. * y)), mix(c * .88, c, smoothstep(.55, .8, f)), k * .9), 1.); }`;
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// labels that would lie on top of each other: the later one moves up, tee and cup first; a plain "Enemy" or "Turn" with no room near it is left out
// ls: [{ x, y (baseline), label, big }], lh: a line's height, wide: a label's width
function spread(ls, lh, wide) {
  const rank = l => l.label === "Enemy" || l.label === "Turn" ? 2 : l.big || l.label === "Tee" || l.label === "Cup" ? 0 : 1, put = [];
  for (const l of [...ls].sort((a, b) => rank(a) - rank(b))) {
    const w = wide(l) / 2; let y = l.y, hit;
    while ((hit = put.find(p => Math.abs(p.x - l.x) < p.w + w + lh / 4 && Math.abs(p.y - y) < lh))) y = hit.y - lh - 0.01;
    if (rank(l) < 2 || l.y - y < 0.7 * lh) put.push({ ...l, y, w });
  }
  return put;
}
function view(cv, over) {
  const gl = cv.getContext("webgl", { antialias: true }); if (!gl) return null;
  const o2 = over.getContext("2d");
  let U, P0, P1, UQ, light = null, simple = false, turned = 0, yaw0 = null, bursts = [], bufs = {}, mesh = null, hole = null, hz = HZ.look, tr = null, gone = new Map(), cup = null, last = null, lastBall = null;
  const cam = { yaw: -Math.PI / 4, pitch: Math.PI / 6, zoom: 1, at: [0, 0, 0] };
  function init() {
    gl.getExtension("OES_standard_derivatives"); bufs = {}; light = null;
    const make = (vs, fs) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("the 3D view did not start: " + gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); }
      ["p", "c", "n", "e"].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("the 3D view did not start: " + gl.getProgramInfoLog(pr)); return pr; };
    P0 = make(VS, FS); P1 = make(SKYV, SKYF); U = ["V", "M", "T", "E", "B", "K", "G"].map(k => gl.getUniformLocation(P0, k)); UQ = ["a", "b", "c", "o"].map(k => gl.getUniformLocation(P1, k));
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    load("sky", new Float32Array([[-1, -1], [3, -1], [-1, 3]].flatMap(p => [...p, 0, 0, 0, 0, 0, 0, 1, 0, 0])));
    ["#ffe04a", "#ffffff", "#8fd8ff"].forEach((c, k) => load("star" + k, new Float32Array(Array.from({ length: 10 }, (_, i) => [[0, 0], ...[i, i + 1].map(j => { const a = Math.PI / 2 + j * Math.PI / 5, v = j % 2 ? 0.45 : 1; return [Math.cos(a) * v, Math.sin(a) * v]; })]).flatMap(t => t.flatMap(p => [...p, 0, ...rgb(c), 0, 0, 1, 0, 0])))));
    load("ball", ballMesh()); load("shade", new Float32Array(lathe([[0, 0], [1, 0]], 0, 0, 0, 20).flatMap(t => t.flatMap(p => [...p, 0, 0, 0, 0, 0, 1, 0, 0]))));
  }
  function load(name, data) {
    if (bufs[name]) gl.deleteBuffer(bufs[name].b); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); bufs[name] = { b, n: data.length / STEP };
  }
  function feed(name) { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name].b); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i, i < 3 ? 3 : 2, gl.FLOAT, false, STEP * 4, i * 12); }
  function show(name, V, M, lit, dim, alpha, n, from = 0) {
    const f = bufs[name]; if (!f) return; feed(name);
    gl.uniformMatrix4fv(U[0], false, V); gl.uniformMatrix4fv(U[1], false, M); gl.uniform4f(U[2], lit, dim, alpha, simple ? 0 : 1); gl.drawArrays(gl.TRIANGLES, from, n == null ? f.n : Math.min(n, f.n));
  }
  function setPrint(h, p, bed) {   // the print of hole h instead of the hole; bed: laid out on beds of this size
    mesh = printMesh(p, bed); bursts = []; hole = h; tr = null; gone = new Map(); cup = null; load("hole", mesh.data); centre();
  }
  function centre() { const b = mesh.box; cam.at = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; cam.zoom = 1; }
  function setHole(h, z, keep) {
    const m = meshes(h, z, !simple); mesh = m; bursts = []; hole = h; hz = z; tr = null; gone = new Map(); cup = null; if (!m) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); o2.clearRect(0, 0, over.width, over.height); return; } load("hole", m.data);
    if (!simple) { const { px, w, d } = bake(h, z); if (!light) { light = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, light); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, d, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    if (!keep) centre();
  }
  function setPath(path, zk, aim, hits, opens) {   // hits: Map cell -> frame its enemy goes; opens: [cell, frame] of the cup that appears
    tr = path && hole ? track(hole, path, hz, zk, aim) : null; gone = tr && hits || new Map(); cup = null; bursts = []; if (!tr) return;
    if (!simple) { const n = path.length; for (let i = 1, up = 0; i < n; i++) { if (path[i].air) up++; else { if (up > 12) bursts.push([i, tr.P[i], 7, 0.5]); up = 0; } } if (path[n - 1].end === "cup") bursts.push([Math.max(0, n - 40), tr.P[n - 1], 16, 1]); }   // [from frame, where, stars, how far]
    if (opens) { const [c, at] = opens, x = c % hole.w + 0.5, y = Math.floor(c / hole.w) + 0.5, z = heightAt(hole, x, y) * hz, t = lathe(disc(0.32, -0.1, 0.05), x, y, z), f = lathe(disc(0.03, 0, 0.9), x, y, z), flag = [[x, y, z + 0.9], [x, y, z + 0.6], [x + 0.35, y, z + 0.75]];
      cup = { at, label: "Cup", pos: [x, y, z + 1.05] }; load("cup", new Float32Array([[t, "#202020"], [f, "#ffffff"], [[flag], "#e84040"]].flatMap(([ts, c]) => ts.flatMap(q => { const n = normal(q.flat()); return q.flatMap(p => [...p, ...rgb(c), ...n, 0, 0]); })))); }
    const out = [], w = simple ? 0.035 : 0.045;     // the trail: two crossed ribbons, 12 corners a frame
    for (let i = 1; i < path.length; i++) { const b = tr.P[i], a = jumped(tr.P, i) ? b : tr.P[i - 1], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, s = [-d[1] / l * w, d[0] / l * w, 0], col = simple ? rgb(path[i].air ? "#ffd23f" : "#ffffff") : [0, 1, 2].map(k => Math.max(0, Math.min(1, Math.abs((i / 45 + k / 3) % 1 * 6 - 3) - 1)) * 0.65 + 0.35);
      for (const o of [s, [0, 0, w]]) { const q = (p, k) => [p[0] + o[0] * k, p[1] + o[1] * k, p[2] + o[2] * k - BALL * 0.6];
        for (const p of [q(a, -1), q(b, -1), q(b, 1), q(a, -1), q(b, 1), q(a, 1)]) out.push(...p, ...col, 0, 0, 1, 0, 0); } }
    load("path", new Float32Array(out));
  }
  function fit(tan, asp) {         // how far back the whole hole fits at zoom 1, whichever way it is turned
    const [x0, y0, z0, x1, y1, z1] = mesh.box, c = Math.cos(Math.PI / 6), s = 0.5, m = 0.93; let d = 1;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, b = [c * Math.cos(a), c * Math.sin(a), s], r = [-Math.sin(a), Math.cos(a), 0], u = cross3(b, r);
      for (const X of [-1, 1]) for (const Y of [-1, 1]) for (const Z of [-1, 1]) { const p = [X * (x1 - x0) / 2, Y * (y1 - y0) / 2, Z * (z1 - z0) / 2]; d = Math.max(d, dot(b, p) + Math.max(Math.abs(dot(r, p)) / asp, Math.abs(dot(u, p))) / (tan * m)); } }
    return d;
  }
  function render(t, ballCam, labels, bg, secs = 0, under = null) {   // secs: a clock for the water; under: draws below the labels; t: the frame to show (a fraction is between two), null without a shot
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H || !mesh) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } over.width = W; over.height = H;
    const asp = W / H, tan = Math.tan(17.5 * Math.PI / 180); let eye, at = cam.at, ball = null, i = 0;
    if (tr && t != null) { i = Math.min(tr.P.length - 1, Math.max(0, Math.floor(t))); const j = jumped(tr.P, i + 1 < tr.P.length ? i + 1 : 0) ? i : Math.min(tr.P.length - 1, i + 1), f = Math.min(1, Math.max(0, t - i)), mix = (a, b) => a.map((v, k) => v + (b[k] - v) * f);
      ball = mix(tr.P[i], tr.P[j]); if (ballCam) { eye = mix(tr.cam[i][0], tr.cam[j][0]); at = mix(tr.cam[i][1], tr.cam[j][1]); } }
    if (!eye) { const d = fit(tan, asp) / cam.zoom, c = Math.cos(cam.pitch); eye = [at[0] + d * c * Math.cos(cam.yaw), at[1] + d * c * Math.sin(cam.yaw), at[2] + d * Math.sin(cam.pitch)]; }
    const b = unit(sub(eye, at)), dist = Math.hypot(...sub(eye, at)), r = Math.abs(b[2]) > 0.9999 ? [-Math.sin(cam.yaw), Math.cos(cam.yaw), 0] : unit(cross3([0, 0, 1], b)), u = cross3(b, r), near = Math.max(0.05, dist * 0.01), far = 900, fx = 1 / (tan * asp), fy = 1 / tan, q = (far + near) / (near - far);
    const V = []; for (let k = 0; k < 4; k++) { const v = k < 3 ? [r[k], u[k], b[k]] : [-dot(r, eye), -dot(u, eye), -dot(b, eye)]; V.push(fx * v[0], fy * v[1], q * v[2] + (k === 3 ? 2 * far * near / (near - far) : 0), -v[2]); }
    last = { eye, r, u, b, tan, asp, V }; lastBall = ball;
    gl.viewport(0, 0, W, H); gl.clearColor(...(bg ? rgb(bg) : [0, 0, 0]), bg ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const pal = { ...PAL, ...hole.pal };
    if (!simple) { const y = Math.atan2(b[1], b[0]); turned += yaw0 == null ? y : Math.atan2(Math.sin(y - yaw0), Math.cos(y - yaw0)); yaw0 = y;   // the clouds turn with the camera
      gl.useProgram(P1); feed("sky"); [pal.s0, pal.s1, pal.cl].forEach((c, k) => gl.uniform3fv(UQ[k], rgb(c))); gl.uniform3f(UQ[3], asp, -turned * 1.5, (Math.PI / 6 - Math.asin(b[2])) * 1.5); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); }
    gl.useProgram(P0); gl.uniform3fv(U[3], eye); gl.uniform2f(U[4], hole.w, hole.d); gl.uniform1f(U[5], secs % 1000); gl.uniform3fv(U[6], rgb(pal.edge));
    const here = m => !(gone.get(m.cell) <= (tr && t != null ? t + 1 : 0)), open = cup && t != null && cup.at <= t + 1;
    show("hole", V, ID, 1, 1, 1, mesh.land); for (const m of mesh.marks) if (m.n && here(m)) show("hole", V, ID, 1, 1, 1, m.n, m.from);
    if (!simple) { gl.enable(gl.BLEND); gl.depthMask(false); for (const m of mesh.marks) if (m.n2 && here(m)) show("hole", V, ID, 1, 1, 1, m.n2, m.from2); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (open) show("cup", V, ID, 1, 1, 1);
    if (ball) {
      show("path", V, ID, 0, 1, 1, i * 12);
      const R = tr.turn[i], s = BALL; show("ball", V, [R[0] * s, R[3] * s, R[6] * s, 0, R[1] * s, R[4] * s, R[7] * s, 0, R[2] * s, R[5] * s, R[8] * s, 0, ...ball, 1], 1, 1, 1);
      const z = heightAt(hole, ball[0], ball[1]);
      if (z != null && z * hz < ball[2]) { const e = 0.02, slope = (dx, dy) => { const w = heightAt(hole, ball[0] + dx, ball[1] + dy); return w == null || Math.abs(w - z) > 0.1 ? 0 : (w - z) * hz / e; }, w = BALL * 0.9;   // its shadow, lying on the slope
        gl.enable(gl.BLEND); gl.depthMask(false); show("shade", V, [w, 0, slope(e, 0) * w, 0, 0, w, slope(0, e) * w, 0, 0, 0, w, 0, ball[0], ball[1], z * hz + 0.03, 1], 0, 0, 0.45); gl.depthMask(true); gl.disable(gl.BLEND); }
      for (const [from, p, n, far3] of bursts) { const a = (t - from) / 40; if (a < 0 || a > 1) continue;   // stars fly out where it lands, and out of the cup
        for (let k = 0; k < n; k++) { const g = k * 2.39996, w = far3 * (0.25 + 0.75 * (k + 1) / n) * Math.sqrt(a), z = 0.15 + far3 * (0.9 * a - 0.8 * a * a) * (1 + k % 3 / 2), s = 0.11 * (1 - a * 0.7), R2 = r.map(v => v * s), U2 = u.map(v => v * s);
          show("star" + k % 3, V, [...R2, 0, ...U2, 0, ...b.map(v => v * s), 0, p[0] + Math.cos(g) * w, p[1] + Math.sin(g) * w, p[2] + z, 1], 0, 1, 1); } }
    }
    if (under) under(o2);
    if (!labels || ballCam) return;
    const far2 = hole.parts && cam.zoom < 2.5;   // a course from afar: only the holes' signs
    o2.textAlign = "center"; o2.lineWidth = 3 * dpr; o2.strokeStyle = "#1a1020"; o2.fillStyle = "#fff"; o2.lineJoin = "round";
    const font = m => { o2.font = `bold ${(m.big ? 15 : 12) * dpr}px sans-serif`; }, ls = [];
    for (const m of open ? [...mesh.marks, { label: cup.label, at: cup.pos }] : mesh.marks) if (m.label && here(m) && !(far2 && !m.big)) { const p = project(m.at); if (p) ls.push({ x: p[0] * dpr, y: p[1] * dpr, label: m.label, big: m.big }); }
    for (const l of spread(ls, (hole.parts ? 17 : 13) * dpr, l => { font(l); return o2.measureText(l.label).width; })) { font(l); o2.strokeText(l.label, l.x, l.y); o2.fillText(l.label, l.x, l.y); }
  }
  function project(p) {            // a point's place on the canvas in CSS pixels, null behind the camera
    const V = last.V, c = [0, 1, 3].map(k => V[k] * p[0] + V[4 + k] * p[1] + V[8 + k] * p[2] + V[12 + k]); return c[2] > 0 ? [(c[0] / c[2] + 1) / 2 * cv.clientWidth, (1 - c[1] / c[2]) / 2 * cv.clientHeight] : null;
  }
  function cellAt(px, py) {        // the cell under a CSS pixel and the point in it, [x, y, across, up] or null
    if (!last || !mesh) return null; const { eye, r, u, b, tan, asp } = last, a = (px / cv.clientWidth * 2 - 1) * tan * asp, c = (1 - py / cv.clientHeight * 2) * tan, d = [0, 1, 2].map(k => r[k] * a + u[k] * c - b[k]);
    let best = 1e9, hit = null;
    for (const [[p, q, s], x, y] of mesh.pick) { const e = sub(q, p), f = sub(s, p), h = cross3(d, f), det = dot(e, h); if (Math.abs(det) < 1e-9) continue;
      const w = sub(eye, p), v = dot(w, h) / det; if (v < 0 || v > 1) continue; const g = cross3(w, e), v2 = dot(d, g) / det; if (v2 < 0 || v + v2 > 1) continue; const t = dot(f, g) / det; if (t > 0 && t < best) { best = t; hit = [x, y, eye[0] + d[0] * t, eye[1] + d[1] * t]; } }
    return hit;
  }
  const orbit = (dx, dy) => { cam.yaw -= dx * 0.008; cam.pitch = Math.min(Math.PI / 2, Math.max(0.09, cam.pitch + dy * 0.008)); };
  const pan = (dx, dy) => { if (!last || !mesh) return; const s = 2 * last.tan * Math.hypot(...sub(last.eye, cam.at)) / cv.clientHeight, [x0, y0, z0, x1, y1, z1] = mesh.box, lo = [x0, y0, z0], hi = [x1, y1, z1];
    cam.at = cam.at.map((v, k) => Math.min(hi[k], Math.max(lo[k], v + (last.u[k] * dy - last.r[k] * dx) * s))); };
  init();
  return { cam, get simple() { return simple; }, set simple(v) { simple = !!v; }, box: () => mesh && mesh.box, setHole, setPrint, setPath, render, cellAt, project, orbit, pan, init, ball: () => lastBall, free() { const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); } };
}
window.Hole3D = { HZ, SNAP, SHEET, snapKey, snapPlaces, snapSlab, print, estimate, plates, slots, joined, lettersOf, threemf, stl, view, heightAt, BALL, meshes, bake, spread };
})();
