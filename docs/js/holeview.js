/* HoleView: an isometric hole viewer for Kirby's Dream Course / Kirby Bowl, decoded in the browser from the
   player's own ROM (nothing is shipped). Plain script, no build step; it defines window.HoleView.

   Page use:
     <div id="hv"></div>
     <script src="docs/js/holeview.js"></script>
     HoleView.mount(document.getElementById("hv"), rom, "us");   // rom: Uint8Array, copier header already cut
   version is "us" | "eu" | "jp"; the Switch Online dumps use "us" / "jp" (same tables). On the codes page the
   patcher's file input already has the bytes (rom) and the dump (DUMPS[crc][0]: "(USA" -> us, "(Europe)" -> eu,
   "Japan" -> jp). Calling mount() again on the same container replaces the viewer (e.g. for another ROM); it
   returns { show(index, objectIndex) } for a raw table index (objectIndex, optional: take the object layer from another
   index). With "jp" the pickers add Kirby Bowl's test courses and its five older 2P enemy layouts. Page colours come from its CSS variables (--panel, --panel-2,
   --ink, --muted, --line, --mono), read at each draw and again when the colour scheme changes.

   Data (see tools/holes.py): eleven tables of 3-byte pointers, $300 apart, from $88A770 (US/EU) or $8AA670 (JP),
   indexed by hole: a 32-byte header (width at 2-3, depth at 4-5, "MAPnn" at 16) and ten HAL-packed layers;
   layer 1 = shape, 2 = terrain/object codes, 3 = height. */
(() => {
const BASE = { us: 0x88A770, eu: 0x88A770, jp: 0x8AA670 };
const off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const REV = Uint8Array.from({ length: 256 }, (_, i) => parseInt(i.toString(2).padStart(8, "0").split("").reverse().join(""), 2));

// HAL LZ (the game's $809F18), as decomp() in tools/holes.py
function decomp(r, a) {
  let p = off(a); const out = [];
  for (;;) {
    const c = r[p]; let cmd, n;
    if (c === 0xFF || c === undefined) return Uint8Array.from(out);
    if ((c & 0xE0) === 0xE0) { cmd = c << 3 & 0xE0; n = ((c & 3) << 8 | r[p + 1]) + 1; p += 2; }
    else { cmd = c & 0xE0; n = (c & 0x1F) + 1; p++; }
    if (cmd === 0x00) { for (let i = 0; i < n; i++) out.push(r[p + i]); p += n; }
    else if (cmd === 0x20) { for (let i = 0; i < n; i++) out.push(r[p]); p++; }
    else if (cmd === 0x40) { for (let i = 0; i < n; i++) out.push(r[p], r[p + 1]); p += 2; }
    else if (cmd === 0x60) { for (let i = 0; i < n; i++) out.push(r[p] + i & 0xFF); p++; }
    else { const o = r[p] << 8 | r[p + 1]; p += 2;
      for (let i = 0; i < n; i++) out.push((cmd === 0xA0 ? REV[out[o + i]] : cmd === 0xC0 ? out[o - i] : out[o + i]) | 0); }
    if (out.length > 0x10000) throw new Error("hole data does not unpack");
  }
}

function loadHole(r, base, i, oi = i) {   // oi: take the object layer from another index (Kirby Bowl's spare layers)
  const ptr = (t, j = i) => { const q = off(base + t * 0x300 + j * 3); return r[q] | r[q + 1] << 8 | r[q + 2] << 16; };
  const h = off(ptr(0)), w = r[h + 2] | r[h + 3] << 8, d = r[h + 4] | r[h + 5] << 8;
  return { w, d, name: String.fromCharCode(...r.subarray(h + 16, h + 28)).trim(), S: decomp(r, ptr(1)), O: decomp(r, ptr(2, oi)), H: decomp(r, ptr(3)) };
}

// Shape codes: heights of the corners (x,y) (x+1,y) (x,y+1) (x+1,y+1) against the cell's height value (in the game's
// view: the left, bottom, top and right corners of the diamond), and how the top is folded:
// 0 = left-right crease, 1 = top-bottom crease, 2 = peak (centre half a step above the corners), 3 = dip. Matches
// the game's per-quarter slope classes ($819D81) and joins neighbouring cells on 97% of edges (the rest are cliffs).
const SH = { 1: [0, 0, 0, 0, 0], 2: [-1, -1, -1, -1, 2], 3: [0, 0, 0, 0, 3],
  4: [-1, -1, 0, 0, 0], 5: [0, -1, 0, -1, 0], 6: [0, 0, -1, -1, 0], 7: [-1, 0, -1, 0, 0],
  8: [0, -1, 0, 0, 1], 9: [0, 0, 0, -1, 0], 10: [0, 0, -1, 0, 1], 11: [-1, 0, 0, 0, 0],
  12: [-1, -1, 0, -1, 1], 13: [0, -1, -1, -1, 0], 14: [-1, 0, -1, -1, 1], 15: [-1, -1, -1, 0, 0],
  16: [0, -1, 0, 0, 0], 17: [0, 0, 0, -1, 1], 18: [0, 0, -1, 0, 0], 19: [-1, 0, 0, 0, 1],
  20: [-1, -1, 0, -1, 0], 21: [0, -1, -1, -1, 1], 22: [-1, 0, -1, -1, 0], 23: [-1, -1, -1, 0, 1],
  24: [0, -1, 1, 0, 0], 25: [1, 0, 0, -1, 0], 26: [0, 1, -1, 0, 0], 27: [-1, 0, 0, 1, 0] };
// screen words for -y, +x, +y, -x and for corners (x+1,y) (x+1,y+1) (x,y+1) (x,y) in the game's view; each turn shifts them by one
const DIRS = ["down-left", "down-right", "up-right", "up-left"], CORN = ["bottom", "right", "top", "left"];
let ROT = 0;
const dir = k => DIRS[(k + ROT) & 3], corn = k => CORN[(k + ROT) & 3];
function shapeName(s) {
  if (!s) return "no ground"; if (s === 1) return "flat"; if (s === 2) return "peak"; if (s === 3) return "dip";
  if (s < 8) return "slope down to " + dir(s - 4);
  if (s < 12) return "hollow corner, " + corn(s - 8) + " low";
  if (s < 16) return "hollow, only " + corn(s - 10) + " high";
  if (s < 20) return "corner, " + corn(s - 16) + " low";
  if (s < 24) return "corner, only " + corn(s - 18) + " high";
  if (s < 28) return "diagonal slope down to " + corn(s - 24);
  return "shape past the table";
}
function zAt(c, h, u, v) {             // surface height at (u, v) in the cell, u along x, v along y, 0..1
  const [a, b, s, e, f] = c;
  if (f > 1) { const m = 0.5 - Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)); return h + a + (f === 2 ? m : -m); }
  if (f === 0) return u >= v ? h + a + (b - a) * u + (e - b) * v : h + a + (s - a) * v + (e - s) * u;
  return u + v <= 1 ? h + a + (b - a) * u + (s - a) * v : h + e + (s - e) * (1 - u) + (b - e) * (1 - v);
}

// Layer 2 codes (docs/kdc_play.md, "Every terrain code" / "Every object code")
const CONV = [0, 1, 2, 3, 2, 0, 3, 1, 0, 2, 1, 3];   // $30-$3B: which way each handler pushes ($829DB3 etc.), as DIRS
const ABIL = ["Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Freeze", "Hi-Jump", "Spark"];
const isObj = c => c >= 0x40 && !(c >= 0x58 && c < 0x70);
function terrain(c) {               // [name, colour or null, decal]
  const d = dir(c & 3);
  if (c === 0x02) return ["bumper post", null, "post"];
  if (c === 0x04) return ["sand", "#e6c87a"];
  if (c === 0x05) return ["spikes", "#a09aa8", "spikes"];
  if (c === 0x08) return ["cup", null, "cup"];
  if (c === 0x0C) return ["tee", null, "tee"];
  if (c === 0x0D) return ["tee (Dedede room)", null, "tee"];
  if (c >= 0x10 && c < 0x14) return ["gentle push " + d, "#a8e0a0", "arrow"];
  if (c >= 0x14 && c < 0x18) return ["arrow " + d, "#ffd84a", "arrow"];
  if (c >= 0x18 && c < 0x1C) return ["dash tile " + d, "#ff9a4a", "dash"];
  if (c === 0x1C || c === 0x1D) return ["jump strip", null, "jump"];
  if (c >= 0x20 && c < 0x25) return ["trampoline", "#ff9ccc"];
  if (c >= 0x28 && c < 0x2E) return ["guard rail", null, "rail"];
  if (c >= 0x30 && c < 0x3C) return ["conveyor " + dir(CONV[c - 0x30]), "#8c8c9c", "conv"];
  if (c === 0x58 || c === 0x59) return ["landing counter (2P)", "#c8a0ff"];
  if (c === 0x5A || c === 0x5B) return ["switch (flips the rotating tiles)", "#7fe0e0"];
  if (c === 0x5C || c === 0x5D) return ["holds the ball still", "#b8b8d8"];
  if (c >= 0x60 && c < 0x70) return [c === 0x60 || c === 0x62 || c === 0x63 ? "water (this code freezes the game)" : "water", "#4a90e8"];
  return [c ? "plain ground (code unused)" : "ground", null];
}
function object(c) {                // [name, short label, colour]
  if (c === 0x40) return ["Cappy: no ability", "Cappy", "#ff8fc4"];
  if (c < 0x4A) return ["enemy: gives " + ABIL[c - 0x41], ABIL[c - 0x41], "#ff8fc4"];
  if (c < 0x4F) return ["enemy: no ability", "Enemy", "#ff8fc4"];
  if (c === 0x4F) return ["enemy: gives UFO", "UFO", "#ff8fc4"];
  if (c < 0x53) return ["moving enemy (as " + (c - 3).toString(16).toUpperCase() + ")" + (c === 0x52 ? ": gives UFO" : ""), c === 0x52 ? "UFO" : "Enemy", "#ff8fc4"];
  if (c < 0x57) return ["empty enemy slot", "", "#c0a0b0"];
  if (c === 0x57) return ["roulette enemy: a random ability", "Roulette", "#ff8fc4"];
  if (c >= 0x70 && c < 0x7C) return ["rotating tile" + (c < 0x72 ? " (always turning)" : ""), "Turn", "#60d0f0"];
  if (c >= 0x80 && c < 0x98) return ["Gordo", "Gordo", "#3a3048"];
  if (c >= 0x98 && c < 0xA3) return ["Gordo rail piece", "", "#c08040"];
  if (c >= 0xAC && c < 0xAF) return ["big flyer", "Flyer", "#a070e0"];
  if (c >= 0xB0 && c < 0xBA) return ["warp " + (c - 0xB0), "Warp", "#ffd23f"];
  if (c >= 0xC0 && c < 0xC4) return ["King Dedede fight object (only in his room)", "", "#b0b0c0"];
  return ["object", "?", "#999"];
}
// rails ($28-$2D) run between edge midpoints: N-S, W-E, N-W, W-S, E-S, N-E
const RAIL = [[0.5, 0, 0.5, 1], [0, 0.5, 1, 0.5], [0.5, 0, 0, 0.5], [0, 0.5, 0.5, 1], [1, 0.5, 0.5, 1], [0.5, 0, 1, 0.5]];
const VEC = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const PARTS = [["Courses", 0, 8, 8], ["Extra game", 64, 8, 8], ["2P courses", 128, 4, 8], ["2P extra", 192, 4, 8],
  ["DEMO PLAY", 160, 1, 20], ["King Dedede", 184, 1, 1]];
// Kirby Bowl only: listed holes [label, index, object layer index] (docs/kdc_play.md, "Holes, objects and demos").
// The test courses are indexes 180-191 less the Dedede room (184); slots 244-247 repeat their object layers exactly,
// 248-255 hold other layers (two fit a 12x12 hole, none clearly the hole in its slot), so they are left out.
const JP_PARTS = [["Test courses", 0, 1, 0, [180, 181, 182, 183, 185, 186, 187, 188, 189, 190, 191].map(i => [null, i])],
  ["Old 2P enemies", 0, 1, 0, [["2P 1-4 (MAP83)", 131, 233], ["2P 3-3 (MAPA2)", 146, 238], ["2P 3-7 (MAPA6)", 150, 228],
    ["2P 4-2 (MAPB1)", 153, 229], ["2P 4-4 (MAPB3)", 155, 230]]]];
const CW = 32, CH = 16, U = 16;     // half a cell's width and height on screen, pixels per height step (the game's)
const ZS = 0.75;                    // height step against a cell side, for shading only

function mount(box, rom, version) {
  const base = BASE[version] || BASE.us, parts = version === "jp" ? PARTS.concat(JP_PARTS) : PARTS, css = n => getComputedStyle(box).getPropertyValue(n).trim();
  clearTimeout(box._hvTimer); box.style.minWidth = "0"; box.style.maxWidth = "100%";
  box.innerHTML = `<div class="hv-bar" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;max-width:100%">
<select data-k="part">${parts.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select>
<select data-k="course"></select><select data-k="hole"></select>
<label data-k="oldl" title="The older object layer Kirby Bowl keeps for this hole"><input data-k="old" type="checkbox" checked> Old enemies</label>
<button data-k="l" title="Turn the view left">&#x27F2;</button><button data-k="r" title="Turn the view right">&#x27F3;</button>
<label>Zoom <input data-k="zoom" type="range" min="0.25" max="2" step="0.25" value="1"></label><span data-k="info" style="flex:1 1 12em;min-width:0"></span></div>
<div data-k="shot" style="display:none;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-bottom:6px;max-width:100%">
<b>Shot</b><label>Aim <input data-k="aim" type="range" min="0" max="359" value="0" style="width:9em"> <span data-k="aimv"></span></label>
<label>Power <input data-k="pow" type="range" min="1" max="63" value="30" style="width:7em"> <span data-k="powv"></span></label>
<label>Side spin <input data-k="side" type="range" min="0" max="12" value="6" style="width:5em"></label>
<label>Top spin <input data-k="top" type="range" min="0" max="12" value="6" style="width:5em"></label>
<label><input data-k="fly" type="checkbox"> Fly</label><label>Cup <select data-k="cup"></select></label>
<button data-k="go">Shoot</button><button data-k="clear">Clear</button><span data-k="res" style="flex:1 1 14em;min-width:0"></span></div>
<div data-k="wrap" style="position:relative;overflow:auto;max-height:80vh;max-width:100%;border:1px solid var(--line);border-radius:6px">
<canvas data-k="cv" style="display:block;max-width:100%;height:auto"></canvas>
<div data-k="tip" style="position:absolute;display:none;pointer-events:none;padding:4px 7px;border-radius:5px;font:12px var(--mono, monospace);white-space:pre;background:var(--panel);color:var(--ink);border:1px solid var(--line)"></div></div>
<div data-k="legend" style="max-width:100%;display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:13px;color:var(--muted)"></div>`;
  const $ = k => box.querySelector(`[data-k="${k}"]`), cv = $("cv"), ctx = cv.getContext("2d");
  let rot = 0, hole = null, idx = 0, oidx = 0, hits = [], path = null, shown = 0;
  // shot simulator (docs/js/ballsim.js, US and European carts): the ball's path, pass by pass, from the cart's own physics
  const SIM = window.BallSim && version !== "jp" ? window.BallSim : null;
  const ZK = 65536 / 0x5A82;         // the simulator's z: (height step + 1) x $5A82 / 65536 on flat ground

  function pickers() {
    const p = parts[$("part").value], list = p[4];
    if (list) { $("course").style.display = "none"; $("hole").style.display = "";
      $("hole").innerHTML = list.map(([n, i], k) => `<option value="${k}">${n || loadHole(rom, base, i).name}</option>`).join(""); return; }
    $("course").innerHTML = Array.from({ length: p[2] }, (_, i) => `<option value="${i}">Course ${i + 1}</option>`).join("");
    $("course").style.display = p[2] > 1 ? "" : "none";
    $("hole").innerHTML = Array.from({ length: p[3] }, (_, i) => `<option value="${i}">Hole ${i + 1}</option>`).join("");
    $("hole").style.display = p[3] > 1 ? "" : "none";
  }
  function load() {
    const p = parts[$("part").value], item = p[4] && p[4][$("hole").value];
    idx = item ? item[1] : p[1] + $("course").value * p[3] + +$("hole").value;
    $("oldl").style.display = item && item[2] ? "" : "none";
    oidx = item && item[2] && $("old").checked ? item[2] : idx;
    try { hole = loadHole(rom, base, idx, oidx); } catch (e) { hole = null; $("info").textContent = "Can't read this hole: " + e.message; }
    path = null; clearTimeout(box._hvTimer); $("res").textContent = ""; cupList(); draw();
  }

  function draw() {
    if (!box.contains(cv)) return;   // the box was emptied or remounted
    if (!hole) { cv.width = cv.height = 0; return; }
    const { w, d, S, O, H } = hole, zoom = +$("zoom").value; ROT = rot;
    const R = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]][rot];
    const P = (x, y, z) => { const [a, b] = R(x, y); return [CW * (a + b), CH * (a - b) - z * U]; };   // the game: +x down-right, +y up-right
    let lo = 99, hi = -99;
    for (let i = 0; i < w * d; i++) if (S[i]) { lo = Math.min(lo, H[i] - 1); hi = Math.max(hi, H[i] + 1); }
    const bottom = lo, cells = [];
    for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) if (SH[S[y * w + x]]) { const [a, b] = R(x + 0.5, y + 0.5); cells.push([a - b, x, y]); }
    cells.sort((p, q) => p[0] - q[0]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [, x, y] of cells) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]])
      for (const z of [bottom, hi + 1]) { const [sx, sy] = P(x + u, y + v, z); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    if (!cells.length) { x0 = y0 = 0; x1 = y1 = 10; }
    if (path) for (const s of path) { const [sx, sy] = P(s.x, s.y, s.z * ZK - 1); x0 = Math.min(x0, sx - 12); x1 = Math.max(x1, sx + 12); y0 = Math.min(y0, sy - 16); y1 = Math.max(y1, sy + 8); }
    cv.width = Math.ceil((x1 - x0 + 40) * zoom); cv.height = Math.ceil((y1 - y0 + 40) * zoom);
    ctx.setTransform(zoom, 0, 0, zoom, (20 - x0) * zoom, (20 - y0) * zoom);
    ctx.fillStyle = css("--panel-2") || "#222"; ctx.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
    ctx.lineJoin = "round"; hits = [];
    const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
      return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
    const light = (p) => {            // brightness of a triangle of [x, y, z] map points, lit from the screen's left, like the game
      const r = p.map(([x, y, z]) => [...R(x, y), z * ZS]);
      const ux = r[1][0] - r[0][0], uy = r[1][1] - r[0][1], uz = r[1][2] - r[0][2], vx = r[2][0] - r[0][0], vy = r[2][1] - r[0][1], vz = r[2][2] - r[0][2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz); return 1 + 0.9 * ((-0.6 * nx - 0.45 * ny + 0.6 * nz) / l - 0.6);
    };
    const objs = [];
    for (const [, x, y] of cells) {
      const i = y * w + x, c = SH[S[i]], h = H[i], code = O[i], [tname, tcol, decal] = isObj(code) ? terrain(0) : terrain(code);
      const z = (u, v) => zAt(c, h, u, v), M = (u, v) => P(x + u, y + v, z(u, v));
      // walls facing the viewer, from the edge down to the floor
      for (const [u0, v0, u1, v1, nx, ny] of [[0, 0, 1, 0, 0, -1], [1, 0, 1, 1, 1, 0], [1, 1, 0, 1, 0, 1], [0, 1, 0, 0, -1, 0]]) {
        const [a, b] = R(nx, ny); if (a - b <= 0) continue;
        const k = b < 0 ? 0.95 : 0.7;
        poly([M(u0, v0), M(u1, v1), P(x + u1, y + v1, bottom), P(x + u0, y + v0, bottom)], shade("#8a6e50", k), shade("#8a6e50", k * 0.8));
      }
      // the top: 2x2 checks, each two triangles folded like the cell
      for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
        const u = k / 2, v = j / 2, f = c[4] === 0 || (c[4] > 1 && j === k) ? 0 : 1, col = tcol || ((x * 2 + k + y * 2 + j) % 2 ? "#4c5a9c" : "#e6e2c4");
        const q = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]];   // NW NE SE SW
        const tris = f === 0 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]];
        for (const t of tris) {
          const alt = tcol && (x * 2 + k + y * 2 + j) % 2 ? 0.9 : 1;
          const fill = shade(col, alt * light(t.map(([a, b]) => [x + a, y + b, z(a, b)])));
          poly(t.map(([a, b]) => M(a, b)), fill, fill);
        }
      }
      // decals on the top
      ctx.lineWidth = 1;
      if (decal === "arrow" || decal === "dash" || decal === "conv") {
        const k = decal === "conv" ? CONV[code - 0x30] : code & 3, e = VEC[k], p2 = [-e[1], e[0]];
        const A = (s, t) => M(0.5 + e[0] * s + p2[0] * t, 0.5 + e[1] * s + p2[1] * t);
        for (const s0 of decal === "arrow" ? [0] : [-0.2, 0.15])
          poly([A(s0 + 0.3, 0), A(s0 - 0.05, 0.28), A(s0 - 0.05, 0.12), A(s0 - 0.3, 0.12), A(s0 - 0.3, -0.12), A(s0 - 0.05, -0.12), A(s0 - 0.05, -0.28)],
            decal === "conv" ? "#e0e0e8" : "#d0402a", "#40201a");
      } else if (decal === "jump") poly(code === 0x1C ? [M(0.4, 0), M(0.6, 0), M(0.6, 1), M(0.4, 1)] : [M(0, 0.4), M(1, 0.4), M(1, 0.6), M(0, 0.6)], "#e04ad0");
      else if (decal === "spikes") for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) poly([M(a - 0.1, b), M(a, b - 0.1), M(a + 0.1, b), M(a, b + 0.1)], "#e84040");
      else if (decal === "rail") { const r = RAIL[code - 0x28]; ctx.lineWidth = 3; ctx.strokeStyle = "#2ec040";
        ctx.beginPath(); ctx.moveTo(...M(r[0], r[1])); ctx.lineTo(...M(r[2], r[3])); ctx.stroke(); ctx.lineWidth = 1; }
      if (decal === "tee" || decal === "post" || decal === "cup" || isObj(code))
        objs.push([M(0.5, 0.5), ...(isObj(code) ? object(code) : decal === "tee" ? ["", "Tee", "#ffffff"] : decal === "cup" ? ["", "Cup", "#202020"] : ["", "Post", "#d0d0d8"])]);
      hits.push([[M(0, 0), M(1, 0), M(1, 1), M(0, 1)], x, y, i, tname]);
    }
    // object markers last, so labels stay readable
    const big = Math.max(1, 0.8 / zoom);   // markers and labels stay readable when zoomed out
    ctx.font = `bold ${11 * big}px sans-serif`; ctx.textAlign = "center";
    for (const [[sx, sy], , label, col] of objs) {
      ctx.beginPath(); ctx.arc(sx, sy - 6 * big, 8 * big, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#1a1020"; ctx.stroke();
      if (label) { ctx.lineWidth = 3; ctx.strokeStyle = "#1a1020"; ctx.strokeText(label, sx, sy - 18 * big); ctx.fillStyle = "#fff"; ctx.fillText(label, sx, sy - 18 * big); }
    }
    if (path) {   // the ball's path: yellow in the air, white rolling, a dot where it is
      const pts = path.slice(0, shown).map(s => [P(s.x, s.y, s.z * ZK - 1), s.air]);
      ctx.lineWidth = 2.5 * big; ctx.lineCap = "round";
      for (let k = 1; k < pts.length; k++) { ctx.strokeStyle = pts[k][1] ? "#ffd23f" : "#ffffff"; ctx.beginPath(); ctx.moveTo(...pts[k - 1][0]); ctx.lineTo(...pts[k][0]); ctx.stroke(); }
      const e = pts[pts.length - 1]; if (e) { ctx.beginPath(); ctx.arc(e[0][0], e[0][1] - 5 * big, 5 * big, 0, 7); ctx.fillStyle = "#ff8fc4"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#1a1020"; ctx.stroke(); }
    }
    $("info").textContent = `${hole.name} · index ${idx}${oidx !== idx ? ` · objects of index ${oidx}` : ""} · ${w}×${d}`;
  }

  function tip(e) {
    const t = $("tip"), r = cv.getBoundingClientRect(), m = new DOMMatrix(ctx.getTransform()).inverse();
    const px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height, p = m.transformPoint({ x: px, y: py });
    const inside = (pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const hit = [...hits].reverse().find(h => inside(h[0]));
    if (!hit) { t.style.display = "none"; return; }
    const [, x, y, i, tname] = hit, s = hole.S[i], c = hole.O[i], hx = n => n.toString(16).toUpperCase().padStart(2, "0");
    ROT = rot; t.textContent = `x ${x}, y ${y}  height ${hole.H[i]}\nshape ${hx(s)}: ${shapeName(s)}\ncode ${hx(c)}: ${isObj(c) ? object(c)[0] : tname}`;
    t.style.display = "block";
    const wr = $("wrap").getBoundingClientRect();
    t.style.left = e.clientX - wr.left + $("wrap").scrollLeft + 14 + "px"; t.style.top = e.clientY - wr.top + $("wrap").scrollTop + 14 + "px";
  }

  function cupList() {   // the cup appears on the last enemy hit; let the reader pick which
    if (!SIM || !hole) return;
    const cells = []; for (let i = 0; i < hole.w * hole.d; i++) if (isObj(hole.O[i]) && /enemy|Cappy/.test(object(hole.O[i])[0]) && !/empty/.test(object(hole.O[i])[0])) cells.push(i);
    $("cup").innerHTML = `<option value="">none</option>` + cells.map(i => `<option value="${i}">on ${object(hole.O[i])[1] || "enemy"} at ${i % hole.w},${Math.floor(i / hole.w)}</option>`).join("");
  }
  function shoot() {
    clearTimeout(box._hvTimer);
    let sim; try { sim = SIM.create(rom, version, idx, $("cup").value ? { cup: +$("cup").value } : {}); }
    catch (e) { $("res").textContent = "Can't simulate this hole: " + e.message; return; }
    try { sim.launch({ aim: +$("aim").value, power: +$("pow").value, spin: [+$("side").value, +$("top").value], fly: $("fly").checked }); }
    catch (e) { path = null; $("res").textContent = "Can't simulate this hole: " + e.message.replace(/^BallSim: /, ""); draw(); return; }
    path = sim.run(3000); const end = path[path.length - 1], hit = sim.events.filter(e => "enemy" in e).length;
    const why = { stopped: "stopped", cup: "in the cup!", out: "out of bounds", fell: "fell off" }[end.end] || (end.end ? "the simulator stops here, " + end.end : "still moving after 3000 frames");
    $("res").textContent = `${path.length} frames (${(path.length / (version === "eu" ? 50.007 : 60.0988)).toFixed(2)} s): ${why}` + (hit ? ` · ${hit} enem${hit > 1 ? "ies" : "y"} hit` : "");
    shown = 0; const tick = () => { shown = Math.min(path.length, shown + 4); draw(); if (shown < path.length) box._hvTimer = setTimeout(tick, 16); }; tick();
  }
  if (SIM) { $("shot").style.display = "flex";
    const lab = () => { $("aimv").textContent = $("aim").value + "°"; $("powv").textContent = $("pow").value; }; lab();
    $("aim").oninput = $("pow").oninput = lab; $("go").onclick = shoot; $("clear").onclick = () => { clearTimeout(box._hvTimer); path = null; $("res").textContent = ""; draw(); }; }
  $("legend").innerHTML = [["#e6e2c4", "ground"], ["#e6c87a", "sand"], ["#4a90e8", "water"], ["#ffd84a", "arrow"], ["#ff9a4a", "dash tile"],
    ["#a8e0a0", "gentle push"], ["#8c8c9c", "conveyor"], ["#ff9ccc", "trampoline"], ["#a09aa8", "spikes"], ["#2ec040", "guard rail"],
    ["#e04ad0", "jump strip"], ["#7fe0e0", "switch"], ["#c8a0ff", "counter (2P)"], ["#ff8fc4", "enemy (label: ability)"], ["#3a3048", "Gordo"],
    ["#ffd23f", "warp"], ["#60d0f0", "rotating tile"], ["#a070e0", "flyer"], ["#c08040", "Gordo rail"], ["#d0d0d8", "bumper post"], ["#b8b8d8", "hold tile"], ["#ffffff", "tee"]]
    .map(([c, n]) => `<span><i style="display:inline-block;width:.9em;height:.9em;border-radius:2px;vertical-align:-1px;background:${c};border:1px solid var(--line)"></i> ${n}</span>`).join("")
    + `<span>The game's view is the first one; hover a cell for its codes.</span>`;
  $("part").onchange = () => { pickers(); load(); };
  $("course").onchange = $("hole").onchange = $("old").onchange = load;
  $("zoom").oninput = draw;
  $("l").onclick = () => { rot = (rot + 3) % 4; draw(); };
  $("r").onclick = () => { rot = (rot + 1) % 4; draw(); };
  cv.onmousemove = tip; cv.onmouseleave = () => { $("tip").style.display = "none"; };
  if (box._hvTheme) matchMedia("(prefers-color-scheme: light)").removeEventListener("change", box._hvTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", box._hvTheme = draw);   // one per container
  pickers(); load();
  return { show(i, oi = i) { idx = i; oidx = oi; hole = loadHole(rom, base, i, oi); path = null; clearTimeout(box._hvTimer); $("res").textContent = ""; cupList(); draw(); } };   // any table index (oi: another object layer), pickers left as they are
}
window.HoleView = { mount, decomp, loadHole, SH, BASE };
})();
