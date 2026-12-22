/* Hole3D: the hole viewer's 3D side: a WebGL view with a ball cam, and a closed solid of a hole for 3D printing.
   Plain script, no library; it defines window.Hole3D and uses window.HoleView's shapes and codes (docs/js/holeview.js,
   loaded after it). The hole is the one HoleView.loadHole() read.

   Units: x and y in cells, z in cells too: a height step is HZ of a cell side.
     HZ.look 1/sqrt(6): the game's picture (32/16 px half cells, 16 px a step) taken as a camera 30 degrees up
     HZ.phys sin(45): what the ball physics uses ($5A82 / 65536), sqrt(3) times taller
   Hole3D.solid(hole, { mm, base, hz, marks }) -> { tris: Float32Array (9 numbers a triangle, mm), size: [x, y, z] }
   Hole3D.stl(tris, name) -> Uint8Array (binary STL)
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
        : c < 0x58 ? ring(0.26).map(([r, v]) => [r, v + 0.14]) : disc(0.3, -0.1, 0.08); }
    else if (decal === "tee") { prof = disc(0.28, -0.1, 0.05); col = "#ffffff"; label = "Tee"; }
    else if (decal === "cup") { prof = disc(0.28, -0.1, 0.03); col = "#202020"; label = "Cup"; }
    else if (decal === "post") { prof = disc(0.14, -0.1, 0.5); col = "#d0d0d8"; }
    else continue;
    const z = heightAt(h, x + 0.5, y + 0.5) * hz;
    out.push({ nice: () => piece(c, decal, label, x + 0.5, y + 0.5, z), cell: y * h.w + x, tris: lathe(prof, x + 0.5, y + 0.5, z), col, label, at: [x + 0.5, y + 0.5, z + prof[prof.length - 1][1] + 0.12] });
  }
  return out;
}

// ---------- the solid: one closed piece, the hole standing on a plate the size of its bounding box ----------
// Everything is kept on a half-cell grid. A wall fills the gap between two cells' edges; where the edges cross, both
// tops get the crossing point, and a wall's upright sides are split at every height that meets there, so each
// triangle edge has exactly its opposite next to it.
function solid(h, { mm = 150, base = 3, hz = HZ.look, marks = true } = {}) {
  const { zAt, cellTris } = HV(), g = ground(h);
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, lo = 1e9;
  for (let y = 0; y < h.d; y++) for (let x = 0; x < h.w; x++) { const c = g(x, y); if (!c) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) lo = Math.min(lo, zAt(c, h.H[y * h.w + x], u, v)); }
  if (x1 < 0) throw new Error("this hole has no ground");
  const W = x1 - x0, D = y1 - y0, k = mm / Math.max(W, D), plate = lo - 0.5, floor = plate - base / (k * hz);
  const flat = [0, 0, 0, 0, 0], cell = (x, y) => x < 0 || y < 0 || x >= W || y >= D ? null : g(x + x0, y + y0) || flat;
  const top = (x, y, u, v) => { const c = cell(x, y); return c === flat ? plate : zAt(c, h.H[(y + y0) * h.w + x + x0], u, v); };
  const out = [], put = (a, b, c) => { for (const p of [a, b, c]) out.push(p[0] * k, p[1] * k, (p[2] - floor) * hz * k); };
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
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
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
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) for (const { t } of cellTris(cell(x, y))) {
    const pts = [];
    t.forEach(([u, v], i) => { const [u2, v2] = t[(i + 1) % 3]; pts.push([x + u, y + v, top(x, y, u, v)]);
      const c = (u === u2 || v === v2) && cross.get(key(4 * x + 2 * (u + u2), 4 * y + 2 * (v + v2))); if (c) pts.push(c); });
    fan(pts, [0, 0, 1]);
    fan(t.map(([u, v]) => [x + u, y + v, floor]), [0, 0, -1]);
  }
  // markers are closed shapes of their own, sunk into the ground; slicers join them to it
  if (marks) for (const m of markers(h, hz)) for (const t of m.tris) put(...t.map(([a, b, z]) => [a - x0, b - y0, z / hz]));
  const tris = new Float32Array(out); let hi = 0; for (let i = 2; i < tris.length; i += 3) hi = Math.max(hi, tris[i]);
  return { tris, size: [W * k, D * k, hi] };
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
  const { SH, zAt, terrain, isObj, cellTris, decalPolys, RAIL } = HV(), g = ground(h), out = [], pick = [], marks = markers(h, hz);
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
    if (decal === "rail") { const [a, b, s, e] = RAIL[code - 0x28], p = M(a, b), q = M(s, e), p2 = M(a, b, 0.2), q2 = M(s, e, 0.2), col = rgb("#2ec040");
      if (!full) { tri(p, q, q2, col); tri(p, q2, p2, col); } else {   // a bar, square across
        const d = unit([q[0] - p[0], q[1] - p[1], 0]), A = (P, k) => [P[0] - d[1] * k, P[1] + d[0] * k, P[2]], w = 0.05;
        for (const k of [-w, w]) { const t = [A(p, k), A(q, k), A(q2, k), A(p2, k)]; if (k > 0) t.reverse(); tri(t[0], t[1], t[2], col, 0, SHINY); tri(t[0], t[2], t[3], col, 0, SHINY); }
        for (const [t0, t1, f] of [[p, p2, 1], [q, q2, -1]]) { tri(A(t0, w * f), A(t0, -w * f), A(t1, -w * f), col, 0, SHINY); tri(A(t0, w * f), A(t1, -w * f), A(t1, w * f), col, 0, SHINY); }
        tri(A(p2, -w), A(q2, -w), A(q2, w), col, true, SHINY); tri(A(p2, -w), A(q2, w), A(p2, w), col, true, SHINY); } }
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
  function setHole(h, z, keep) {
    const m = meshes(h, z, !simple); mesh = m; bursts = []; hole = h; hz = z; tr = null; gone = new Map(); cup = null; if (!m) return; load("hole", m.data);
    if (!simple) { const { px, w, d } = bake(h, z); if (!light) { light = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, light); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, d, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const [x0, y0, z0, x1, y1, z1] = m.box;
    if (!keep) { cam.at = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; cam.zoom = 1; }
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
  function render(t, ballCam, labels, bg, secs = 0) {   // secs: a clock for the water; t: the frame to show (a fraction is between two), null without a shot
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
    if (!labels || ballCam) return;
    const far2 = hole.parts && cam.zoom < 2.5;   // a course from afar: only the holes' signs
    o2.textAlign = "center"; o2.lineWidth = 3 * dpr; o2.strokeStyle = "#1a1020"; o2.fillStyle = "#fff"; o2.lineJoin = "round";
    for (const m of open ? [...mesh.marks, { label: cup.label, at: cup.pos }] : mesh.marks) if (m.label && here(m) && !(far2 && !m.big)) { o2.font = `bold ${(m.big ? 15 : 12) * dpr}px sans-serif`; const p = project(m.at); if (p) { o2.strokeText(m.label, p[0] * dpr, p[1] * dpr); o2.fillText(m.label, p[0] * dpr, p[1] * dpr); } }
  }
  function project(p) {            // a point's place on the canvas in CSS pixels, null behind the camera
    const V = last.V, c = [0, 1, 3].map(k => V[k] * p[0] + V[4 + k] * p[1] + V[8 + k] * p[2] + V[12 + k]); return c[2] > 0 ? [(c[0] / c[2] + 1) / 2 * cv.clientWidth, (1 - c[1] / c[2]) / 2 * cv.clientHeight] : null;
  }
  function cellAt(px, py) {        // the cell under a CSS pixel, [x, y] or null
    if (!last || !mesh) return null; const { eye, r, u, b, tan, asp } = last, a = (px / cv.clientWidth * 2 - 1) * tan * asp, c = (1 - py / cv.clientHeight * 2) * tan, d = [0, 1, 2].map(k => r[k] * a + u[k] * c - b[k]);
    let best = 1e9, hit = null;
    for (const [[p, q, s], x, y] of mesh.pick) { const e = sub(q, p), f = sub(s, p), h = cross3(d, f), det = dot(e, h); if (Math.abs(det) < 1e-9) continue;
      const w = sub(eye, p), v = dot(w, h) / det; if (v < 0 || v > 1) continue; const g = cross3(w, e), v2 = dot(d, g) / det; if (v2 < 0 || v + v2 > 1) continue; const t = dot(f, g) / det; if (t > 0 && t < best) { best = t; hit = [x, y]; } }
    return hit;
  }
  const orbit = (dx, dy) => { cam.yaw -= dx * 0.008; cam.pitch = Math.min(Math.PI / 2, Math.max(0.09, cam.pitch + dy * 0.008)); };
  const pan = (dx, dy) => { if (!last || !mesh) return; const s = 2 * last.tan * Math.hypot(...sub(last.eye, cam.at)) / cv.clientHeight, [x0, y0, z0, x1, y1, z1] = mesh.box, lo = [x0, y0, z0], hi = [x1, y1, z1];
    cam.at = cam.at.map((v, k) => Math.min(hi[k], Math.max(lo[k], v + (last.u[k] * dy - last.r[k] * dx) * s))); };
  init();
  return { cam, get simple() { return simple; }, set simple(v) { simple = !!v; }, box: () => mesh && mesh.box, setHole, setPath, render, cellAt, project, orbit, pan, init, ball: () => lastBall, free() { const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); } };
}
window.Hole3D = { HZ, solid, stl, view, heightAt, track, BALL, meshes, bake };
})();
