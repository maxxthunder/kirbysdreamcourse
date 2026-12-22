/* HoleView: an isometric hole viewer for Kirby's Dream Course / Kirby Bowl, decoded in the browser from
   docs/js/holes.bin (the US layouts, tools/hole_data.mjs) or from the player's own ROM. Plain script, no build step; it defines window.HoleView.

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

   With docs/js/hole3d.js loaded first the holes come up in 3D (flat view one tick away); without it, or without
   WebGL, only the flat view is there (tools/hole_pics.py uses it that way).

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

// Eight holes on one grid, two cells apart, in the rows that make the most compact block, each cut to its ground and standing on its lowest cell: a
// hole like any other to everything below, plus `parts`: [{ i, n, x, y, w, d }], where each one is
function loadCourse(r, base, first) {
  const GAP = 2, hs = Array.from({ length: 8 }, (_, n) => { const h = loadHole(r, base, first + n), at = []; for (let i = 0; i < h.w * h.d; i++) if (SH[h.S[i]]) at.push([i % h.w, Math.floor(i / h.w), h.H[i]]);
    const lim = k => { const v = at.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = lim(0), [y0, y1] = lim(1);
    return { h, x0, y0, w: x1 - x0 + 1, d: y1 - y0 + 1, lo: lim(2)[0] }; });
  const lay = each => { const parts = []; let w = 0, y = 0;
    for (let k = 0; k < 8; k += each) { const row = hs.slice(k, k + each), d = Math.max(...row.map(q => q.d)); let x = 0;
      for (const q of row) { parts.push({ i: first + parts.length, n: parts.length + 1, x, y: y + (d - q.d >> 1), w: q.w, d: q.d }); x += q.w + GAP; } w = Math.max(w, x - GAP); y += d + GAP; }
    return { parts, w, d: y - GAP }; };
  const { parts, w, d } = [2, 3, 4, 8].map(lay).sort((a, b) => a.w + a.d - b.w - b.d)[0], out = { w, d, name: "", S: new Uint8Array(w * d), O: new Uint8Array(w * d), H: new Uint8Array(w * d), parts };
  hs.forEach(({ h, x0, y0, lo }, k) => { const p = parts[k]; for (let v = 0; v < p.d; v++) for (let u = 0; u < p.w; u++) { const i = (y0 + v) * h.w + x0 + u, j = (p.y + v) * w + p.x + u; if (!SH[h.S[i]]) continue;
    out.S[j] = h.S[i]; out.O[j] = h.O[i]; out.H[j] = h.H[i] - lo + 2; } });
  return out;
}

// a ZIP of [name, bytes] files, stored as they are
function zip(files) {
  const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
  const le = (...v) => v.flatMap(([n, k]) => Array.from({ length: k }, (_, i) => Math.floor(n / 256 ** i) & 255)), out = [], dir = []; let at = 0;
  for (const [name, b] of files) { const nm = [...name].map(c => c.charCodeAt(0)), info = le([20, 2], [0, 2], [0, 2], [0, 2], [0x21, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [nm.length, 2], [0, 2]);
    const head = Uint8Array.from([...le([0x04034B50, 4]), ...info, ...nm]); out.push(head, b);
    dir.push(...le([0x02014B50, 4], [20, 2]), ...info, ...le([0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), ...nm); at += head.length + b.length; }
  return [...out, Uint8Array.from([...dir, ...le([0x06054B50, 4], [0, 4], [files.length, 2], [files.length, 2], [dir.length, 4], [at, 4], [0, 2])])];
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
  if (c === 0x5C || c === 0x5D) return ["water switch (drains or fills the hole)", "#b8b8d8"];
  if (c >= 0x60 && c < 0x70) return [c === 0x60 || c === 0x62 || c === 0x63 ? "water (this code freezes the game)" : "water", "#4a90e8"];
  return [c ? "plain ground (code unused)" : "ground", null];
}
function object(c) {                // [name, short label, colour]
  if (c === 0x40) return ["Cappy: no ability", "Cappy", "#ff8a2a"];
  if (c < 0x4A) return ["enemy: gives " + ABIL[c - 0x41], ABIL[c - 0x41], "#ff8a2a"];
  if (c < 0x4F) return ["enemy: no ability", "Enemy", "#ff8a2a"];
  if (c === 0x4F) return ["enemy: gives UFO", "UFO", "#ff8a2a"];
  if (c < 0x53) return ["moving enemy (as " + (c - 3).toString(16).toUpperCase() + ")" + (c === 0x52 ? ": gives UFO" : ""), c === 0x52 ? "UFO" : "Enemy", "#ff8a2a"];
  if (c < 0x57) return ["empty enemy slot", "", "#c0a0b0"];
  if (c === 0x57) return ["roulette enemy: a random ability", "Roulette", "#ff8a2a"];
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

// a cell's top: 2x2 checks, each two triangles folded like the cell; corners are (u, v) in the cell
function cellTris(c) {
  const out = [];
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const u = k / 2, v = j / 2, f = c[4] === 0 || (c[4] > 1 && j === k) ? 0 : 1;
    const q = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]];   // NW NE SE SW
    for (const t of f === 0 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) out.push({ t, check: k + j });
  }
  return out;
}
function decalPolys(decal, code) {   // [corners (u, v), fill, outline] of what is painted on the top
  if (decal === "arrow" || decal === "dash" || decal === "conv") {
    const e = VEC[decal === "conv" ? CONV[code - 0x30] : code & 3], p2 = [-e[1], e[0]], A = (s, t) => [0.5 + e[0] * s + p2[0] * t, 0.5 + e[1] * s + p2[1] * t];
    return (decal === "arrow" ? [0] : [-0.2, 0.15]).map(s0 => [[A(s0 + 0.3, 0), A(s0 - 0.05, 0.28), A(s0 - 0.05, 0.12), A(s0 - 0.3, 0.12), A(s0 - 0.3, -0.12), A(s0 - 0.05, -0.12), A(s0 - 0.05, -0.28)],
      decal === "conv" ? "#e0e0e8" : "#d0402a", "#40201a"]);
  }
  if (decal === "jump") return [[code === 0x1C ? [[0.4, 0], [0.6, 0], [0.6, 1], [0.4, 1]] : [[0, 0.4], [1, 0.4], [1, 0.6], [0, 0.6]], "#e04ad0"]];
  if (decal === "spikes") return [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([a, b]) => [[[a - 0.1, b], [a, b - 0.1], [a + 0.1, b], [a, b + 0.1]], "#e84040"]);
  return [];
}

// Each course's own colours: the checks and the wall are the game's (US $98DF64 on, $120 bytes a course; read in Mesen);
// the sky's top, bottom and clouds are ours, after the backdrop the game shows there.
const LOOKS = [["#525a8c", "#dedec6", "#847363", "#2a56c8", "#a8d0ff", "#ffffff"], ["#42735a", "#d6dec6", "#8c6b5a", "#4a1c58", "#b0608c", "#d89ab8"],
  ["#733184", "#ded6d6", "#736352", "#2f8fd8", "#a6e0b0", "#f4fff4"], ["#ad6b7b", "#dedec6", "#846b52", "#e0408c", "#ffd890", "#fff0d0"],
  ["#948439", "#f7e7d6", "#6b3921", "#3a1450", "#b05c8c", "#d88ab0"], ["#735252", "#d6d6c6", "#736b52", "#c08a34", "#f6e0a0", "#fff6e0"],
  ["#525a5a", "#d6d6c6", "#946b52", "#1f8f5a", "#a8ecc0", "#f0fff4"], ["#ad634a", "#ded6bd", "#736339", "#0a0a50", "#5a5ad0", "#a8a0f0"],
  ["#424242", "#c6c6ce", "#7b6b63", "#4868a8", "#e4ecf8", "#ffffff"], ["#213921", "#635a94", "#8c6b63", "#429cff", "#d6e7ff", "#ffffff", "#ef2100"]].map(([a, b, wall, s0, s1, cl, edge = "#4aa83c"]) => ({ a, b, wall, s0, s1, cl, edge }));
const look = i => LOOKS[i === 184 ? 9 : i >> 3 === 15 ? 8 : i >> 3 & 7];   // extra course 8 and the Dedede room have their own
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
  cancelAnimationFrame(box._hvTimer); box.style.minWidth = "0"; box.style.maxWidth = "100%";
  box.innerHTML = `<div class="hv-bar" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;max-width:100%">
<select data-k="part">${parts.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select>
<select data-k="course"></select><select data-k="hole"></select>
<label data-k="oldl" title="The older object layer Kirby Bowl keeps for this hole"><input data-k="old" type="checkbox" checked> Old enemies</label>
<button data-k="l" title="Turn the view left">&#x27F2;</button><button data-k="r" title="Turn the view right">&#x27F3;</button>
<label>Zoom <input data-k="zoom" type="range" min="0.25" max="2" step="0.25" value="1"></label>
<span data-k="d3" style="display:none"><label>Height <select data-k="hz" title="The game draws its hills flatter than its ball physics treats them"><option value="look">as the game draws it</option><option value="phys">as the ball feels it</option></select></label>
<label><input data-k="names" type="checkbox" checked> Names</label> <button data-k="home">Reset view</button>
<label title="Flat colours, no sun or sky: easier on a slow phone"><input data-k="simple" type="checkbox"> Simple graphics</label></span>
<label data-k="flatl" style="display:none"><input data-k="flat" type="checkbox"> Flat view</label><span data-k="info" style="flex:1 1 12em;min-width:0"></span></div>
<div data-k="shot" style="display:none;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-bottom:6px;max-width:100%">
<b>Shot</b><label>Aim <input data-k="aim" type="range" min="0" max="359" value="0" style="width:9em"> <span data-k="aimv"></span></label>
<label>Power <input data-k="pow" type="range" min="1" max="63" value="30" style="width:7em"> <span data-k="powv"></span></label>
<label>Side spin <input data-k="side" type="range" min="0" max="12" value="6" style="width:5em"></label>
<label title="Top and back spin: fly shots only, as in the game">Top spin <input data-k="top" type="range" min="0" max="12" value="6" style="width:5em"></label>
<label><input data-k="fly" type="checkbox"> Fly</label><label>Cup <select data-k="cup"></select></label>
<label data-k="acel" style="display:none" title="Shots that go in with one stroke, found with the simulator">Hole in one <select data-k="ace"></select></label>
<button data-k="go">Shoot</button><button data-k="clear">Clear</button><span data-k="res" style="flex:1 1 14em;min-width:0"></span></div>
<div data-k="play" style="display:none;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-bottom:6px;max-width:100%">
<button data-k="pp" style="min-width:5em">Pause</button><input data-k="bar" type="range" min="0" max="1" step="1" value="0" aria-label="Place in the shot" style="flex:1 1 10em;min-width:0">
<label>Speed <select data-k="rate"><option value="0.1">1/10</option><option value="0.25">1/4</option><option value="0.5">1/2</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option></select></label>
<label data-k="camlab"><input data-k="cam" type="checkbox"> Ball cam</label><button data-k="clip" title="Plays the shot once at the speed picked and saves it as a video">Save video</button><span data-k="time" style="font-variant-numeric:tabular-nums"></span></div>
<div data-k="tour" style="display:none;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;max-width:100%"><b>Fly to</b> <button data-k="t0">All</button>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button data-k="t${n}" aria-label="Hole ${n}">${n}</button>`).join("")} <button data-k="open">Open this hole</button></div>
<div data-k="wrap" style="position:relative;overflow:auto;max-height:80vh;max-width:100%;border:1px solid var(--line);border-radius:6px">
<canvas data-k="cv" style="display:block;max-width:100%;height:auto"></canvas>
<canvas data-k="gl" tabindex="0" role="img" aria-label="The hole in 3D. Arrow keys turn it, plus and minus zoom, 0 resets the view." style="display:none;width:100%;height:min(70vh,75vw,560px);touch-action:none;cursor:grab;background:var(--panel-2)"></canvas>
<canvas data-k="over" style="display:none;position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
<div data-k="tip" style="position:absolute;display:none;pointer-events:none;padding:4px 7px;border-radius:5px;font:12px var(--mono, monospace);white-space:pre;background:var(--panel);color:var(--ink);border:1px solid var(--line)"></div></div>
<div data-k="legend" style="max-width:100%;display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:13px;color:var(--muted)"></div>
<details data-k="aces" style="display:none;margin-top:8px"><summary></summary><div data-k="acelist" style="display:grid;grid-template-columns:max-content 1fr;gap:4px 10px;align-items:center;margin-top:6px"></div></details>
<details data-k="print" style="display:none;margin-top:8px"><summary data-k="prints">3D print this hole</summary>
<div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:6px"><label>Longest side <input data-k="mm" type="number" min="40" max="400" value="150" style="width:5em"> mm</label>
<label><input data-k="marks" type="checkbox" checked> Tee, enemies and other markers</label><button data-k="stl">Download STL</button><button data-k="set" style="display:none" title="Eight STL files in a ZIP, all at the same scale; the longest hole gets the size above">Download the 8 holes one by one</button><span data-k="stlres" aria-live="polite"></span></div></details>`;
  const $ = k => box.querySelector(`[data-k="${k}"]`), cv = $("cv"), ctx = cv.getContext("2d");
  let rot = 0, hole = null, idx = 0, oidx = 0, hits = [], path = null, hitAt = new Map(), opens = null, shown = 0, last = null;
  // shot simulator (docs/js/ballsim.js, US and European carts): the ball's path, pass by pass, from the cart's own physics
  const SIM = window.BallSim && version !== "jp" ? window.BallSim : null;
  const ZK = 65536 / 0x5A82;         // the simulator's z: (height step + 1) x $5A82 / 65536 on flat ground
  // the 3D view (docs/js/hole3d.js); without that file or WebGL the flat view is all there is
  const D3 = window.Hole3D || null, FPS = version === "eu" ? 50.007 : 60.0988;
  clearTimeout(box._hvWave); if (box._hv3) box._hv3.free();   // browsers allow only so many WebGL views
  let v3 = null; try { v3 = D3 && D3.view($("gl"), $("over")); } catch (e) { console.warn(e); } box._hv3 = v3;
  let flat = !v3, built = null, playing = false, lastT = 0, rec = null, near = 0, glide = 0;

  function pickers() {
    const p = parts[$("part").value], list = p[4];
    if (list) { $("course").style.display = "none"; $("hole").style.display = "";
      $("hole").innerHTML = list.map(([n, i], k) => `<option value="${k}">${n || loadHole(rom, base, i).name}</option>`).join(""); return; }
    $("course").innerHTML = Array.from({ length: p[2] }, (_, i) => `<option value="${i}">Course ${i + 1}</option>`).join("");
    $("course").style.display = p[2] > 1 ? "" : "none";
    $("hole").innerHTML = Array.from({ length: p[3] }, (_, i) => `<option value="${i}">Hole ${i + 1}</option>`).join("") + (p[3] === 8 ? `<option value="all">All 8 holes</option>` : "");
    $("hole").style.display = p[3] > 1 ? "" : "none";
  }
  function load() {
    const p = parts[$("part").value], item = p[4] && p[4][$("hole").value], all = $("hole").value === "all";
    idx = item ? item[1] : p[1] + $("course").value * p[3] + (all ? 0 : +$("hole").value);
    $("oldl").style.display = item && item[2] ? "" : "none";
    oidx = item && item[2] && $("old").checked ? item[2] : idx;
    try { hole = all ? loadCourse(rom, base, idx) : loadHole(rom, base, idx, oidx); if (all) hole.name = `${{ 0: "Course", 64: "Extra course", 128: "2P course", 192: "2P extra course" }[p[1]]} ${+$("course").value + 1}`; } catch (e) { hole = null; $("info").textContent = "Can't read this hole: " + e.message; }
    if (hole) hole.pal = look(idx);
    path = null; last = null; stop(); $("res").textContent = $("stlres").textContent = ""; cupList(); mode(); draw();
  }
  function mode() {                  // a whole course has the fly-to buttons and its own print, a single hole the shot row
    const all = !!(hole && hole.parts); near = 0; cancelAnimationFrame(glide);
    $("tour").style.display = all && v3 && !flat ? "flex" : "none"; if (SIM) $("shot").style.display = all ? "none" : "flex";
    $("prints").textContent = all ? "3D print this course" : "3D print this hole"; $("set").style.display = all ? "" : "none";
    for (let n = 0; n < 9; n++) $("t" + n).setAttribute("aria-pressed", n === 0); $("open").style.display = "none";
  }
  function flyTo(n) {                // glide the camera to hole n of the course, 0 = all of it
    const p = hole.parts[n - 1], z0 = +$("zoom").value, a = v3.cam.at.slice(), b = v3.box(), mid = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], t0 = performance.now();
    near = n; const to = p ? [p.x + p.w / 2, p.y + p.d / 2, mid[2]] : mid, z1 = p ? Math.min(8, 0.95 * Math.hypot(b[3] - b[0], b[4] - b[1]) / Math.hypot(p.w, p.d)) : 1;
    for (let k = 0; k < 9; k++) $("t" + k).setAttribute("aria-pressed", k === n); $("open").style.display = p ? "" : "none"; $("tip").style.display = "none";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, far = Math.hypot(to[0] - a[0], to[1] - a[1]) / Math.hypot(b[3] - b[0], b[4] - b[1]);
    const step = now => { if (!box.contains(cv) || !hole.parts) return; const s = still ? 1 : Math.min(1, (now - t0) / 1100), e = s * s * (3 - 2 * s);
      v3.cam.at = a.map((v, k) => v + (to[k] - v) * e); $("zoom").value = Math.exp(Math.log(z0) + Math.log(z1 / z0) * e - (n && z0 > 1.5 ? far * 2 * e * (1 - e) : 0)); draw();
      if (s < 1) glide = requestAnimationFrame(step); };
    cancelAnimationFrame(glide); step(performance.now());
  }

  function draw() {
    if (!box.contains(cv)) return;   // the box was emptied or remounted
    if (hole && hole.parts) $("info").textContent = `${hole.name}: all eight holes`;
    else if (hole) $("info").textContent = `${hole.name} · index ${idx}${oidx !== idx ? ` · objects of index ${oidx}` : ""} · ${hole.w}×${hole.d}`;
    for (const [k, on] of [["cv", flat], ["gl", !flat], ["over", !flat]]) $(k).style.display = on ? "block" : "none";
    $("d3").style.display = flat ? "none" : ""; $("camlab").style.display = flat ? "none" : ""; $("clip").style.display = flat || !window.MediaRecorder || !$("gl").captureStream ? "none" : ""; $("clip").textContent = rec ? "Recording, press to cancel" : "Save video";
    $("play").style.display = path ? "flex" : "none";
    if (path) { $("bar").max = path.length; $("bar").value = shown; $("pp").textContent = playing ? "Pause" : shown >= path.length ? "Replay" : "Play"; $("time").textContent = `${(shown / FPS).toFixed(2)} s`; }
    if (flat) drawFlat(); else draw3();
  }
  function draw3() {
    const hz = D3.HZ[$("hz").value], want = [hole, hz, path];
    if (!built || built[0] !== hole || built[1] !== hz) { v3.setHole(hole || { w: 0, d: 0 }, hz, built && built[0] === hole); v3.setPath(path, ZK, last ? last.aim : 0, hitAt, opens); }
    else if (built[2] !== path) v3.setPath(path, ZK, last ? last.aim : 0, hitAt, opens);
    built = want; v3.cam.zoom = +$("zoom").value; v3.render(path ? Math.max(0, shown - 1) : null, $("cam").checked, $("names").checked, rec && (css("--panel-2") || "#222222"), performance.now() / 1000);
    clearTimeout(box._hvWave);       // water keeps moving, about 20 times a second, while it is on screen
    if (!playing && !v3.simple && hole && hole.O.some(c => c >= 0x60 && c < 0x70) && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const wave = () => { const q = $("gl") && $("gl").getBoundingClientRect(); if (!box.contains(cv) || flat || playing) return; if (!document.hidden && q.width && q.bottom > 0 && q.top < innerHeight) draw3(); else box._hvWave = setTimeout(wave, 500); }; box._hvWave = setTimeout(wave, 50); }
  }
  function setFlat(on) {
    flat = on; $("flat").checked = on; const z = $("zoom"); [z.min, z.max, z.step] = on ? [0.25, 2, 0.25] : [0.5, 8, 0.1]; z.value = 1; if (hole) mode(); draw();
  }
  function drawFlat() {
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
        poly([M(u0, v0), M(u1, v1), P(x + u1, y + v1, bottom), P(x + u0, y + v0, bottom)], shade(hole.pal.wall, k), shade(hole.pal.wall, k * 0.8));
      }
      for (const { t, check } of cellTris(c)) {
        const odd = (x * 2 + y * 2 + check) % 2, col = tcol || (odd ? hole.pal.a : hole.pal.b), alt = tcol && odd ? 0.9 : 1;
        const fill = shade(col, alt * light(t.map(([a, b]) => [x + a, y + b, z(a, b)])));
        poly(t.map(([a, b]) => M(a, b)), fill, fill);
      }
      // decals on the top
      ctx.lineWidth = 1;
      for (const [pts, fill, line] of decalPolys(decal, code)) poly(pts.map(([a, b]) => M(a, b)), fill, line);
      if (decal === "rail") { const r = RAIL[code - 0x28]; ctx.lineWidth = 3; ctx.strokeStyle = "#2ec040";
        ctx.beginPath(); ctx.moveTo(...M(r[0], r[1])); ctx.lineTo(...M(r[2], r[3])); ctx.stroke(); ctx.lineWidth = 1; }
      if (path && opens && opens[0] === i && opens[1] <= shown) objs.push([M(0.5, 0.5), "", "Cup", "#202020"]);
      if (path && hitAt.get(i) <= shown) ;   // hit already
      else if (decal === "tee" || decal === "post" || decal === "cup" || isObj(code))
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
      const pts = path.slice(0, Math.floor(shown)).map(s => [P(s.x, s.y, s.z * ZK - 1), s.air]);
      ctx.lineWidth = 2.5 * big; ctx.lineCap = "round";
      for (let k = 1; k < pts.length; k++) { if (Math.hypot(path[k].x - path[k - 1].x, path[k].y - path[k - 1].y) > 1) continue; ctx.strokeStyle = pts[k][1] ? "#ffd23f" : "#ffffff"; ctx.beginPath(); ctx.moveTo(...pts[k - 1][0]); ctx.lineTo(...pts[k][0]); ctx.stroke(); }
      const e = pts[pts.length - 1]; if (e) { ctx.beginPath(); ctx.arc(e[0][0], e[0][1] - 5 * big, 5 * big, 0, 7); ctx.fillStyle = "#ff8a2a"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#1a1020"; ctx.stroke(); }
    }
  }

  function tip(e) {
    if (!hole) return;
    const at = flat ? flatCell(e) : v3.cellAt(e.offsetX, e.offsetY), t = $("tip");
    if (!at) { t.style.display = "none"; return; }
    const [x, y] = at, i = y * hole.w + x, part = hole.parts && hole.parts.find(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d), tname = isObj(hole.O[i]) ? "" : terrain(hole.O[i])[0], s = hole.S[i], c = hole.O[i], hx = n => n.toString(16).toUpperCase().padStart(2, "0");
    ROT = flat ? rot : 0; t.textContent = (part ? `hole ${part.n}` : `x ${x}, y ${y}  height ${hole.H[i]}`) + `\nshape ${hx(s)}: ${shapeName(s)}\ncode ${hx(c)}: ${isObj(c) ? object(c)[0] : tname}`;
    t.style.display = "block";
    const wr = $("wrap").getBoundingClientRect(), left = e.clientX - wr.left + 14;
    t.style.left = Math.max(0, Math.min(left, wr.width - t.offsetWidth - 4)) + $("wrap").scrollLeft + "px"; t.style.top = Math.min(e.clientY - wr.top + 14, Math.max(0, wr.height - t.offsetHeight - 4)) + $("wrap").scrollTop + "px";
  }
  function flatCell(e) {
    const r = cv.getBoundingClientRect(), m = new DOMMatrix(ctx.getTransform()).inverse();
    const px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height, p = m.transformPoint({ x: px, y: py });
    const inside = (pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const hit = [...hits].reverse().find(h => inside(h[0]));
    return hit && [hit[1], hit[2]];
  }

  const ACES = SIM && window.HoleAces || {};      // docs/js/aces.js, found by tools/find_aces.mjs
  function cupList() {   // the last enemy left turns into the cup by itself; or start with it on one, as after earlier strokes
    if (!SIM || !hole || hole.parts) return;
    const aces = oidx === idx && ACES[idx] || []; $("acel").style.display = aces.length ? "" : "none";
    $("ace").innerHTML = `<option value="">${aces.length} found</option>` + aces.map((a, k) => `<option value="${k}">${a[4] ? "fly, " : ""}aim ${a[0]}°, power ${a[1]}${a[2] !== 6 || a[3] !== 6 ? ", spin" : ""}${a[7] ? "" : " (if nothing moving is in the way)"}</option>`).join("");
    const cells = []; for (let i = 0; i < hole.w * hole.d; i++) if (isObj(hole.O[i]) && /enemy|Cappy/.test(object(hole.O[i])[0]) && !/empty/.test(object(hole.O[i])[0])) cells.push(i);
    $("cup").innerHTML = `<option value="">on the last enemy left</option>` + cells.map(i => `<option value="${i}">there already: ${object(hole.O[i])[1] || "enemy"} at ${i % hole.w},${Math.floor(i / hole.w)}</option>`).join("");
  }
  function shoot() {
    stop();
    last = { aim: +$("aim").value, power: +$("pow").value, side: +$("side").value, top: +$("top").value, fly: $("fly").checked, cup: $("cup").value === "" ? null : +$("cup").value };
    let sim; try { sim = SIM.create(rom, version, idx, $("cup").value ? { cup: +$("cup").value } : {}); }
    catch (e) { $("res").textContent = "Can't simulate this hole: " + e.message; return; }
    try { sim.launch({ aim: +$("aim").value, power: +$("pow").value, spin: [+$("side").value, +$("top").value], fly: $("fly").checked }); }
    catch (e) { path = null; $("res").textContent = "Can't simulate this hole: " + e.message.replace(/^BallSim: /, ""); draw(); return; }
    path = sim.run(3000); hitAt = new Map(); opens = null;   // when each enemy goes, and the cup the last one leaves
    for (const e of sim.events) { if ("enemy" in e && !hitAt.has(e.enemy)) hitAt.set(e.enemy, e.pass); if ("opens" in e) { opens = [e.opens, e.pass]; hitAt.set(e.opens, e.pass); } }
    const end = path[path.length - 1], count = k => sim.events.filter(e => k in e).length, hit = count("enemy"), hurt = count("spikes") + count("gordo") + count("kracko"), risk = count("moving");
    const why = { stopped: "stopped", cup: last.cup == null ? "a hole in one!" : "in the cup!", out: "out of bounds", fell: "fell off" }[end.end] || (end.end ? "the simulator stops here, " + end.end : "still moving after 3000 frames");
    $("res").textContent = `${path.length} frames (${(path.length / FPS).toFixed(2)} s): ${why}` + (hit ? ` · ${hit} enem${hit > 1 ? "ies" : "y"} hit` : "") + (count("warp") ? " · warped" : "") + (hurt ? ` · hurt ${hurt > 1 ? hurt + " times" : "once"}` : "")
      + (risk ? " · it crosses the path of a Gordo or lightning, which move on their own clock: this is the shot when they are out of the way" : "");
    shown = 0; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = path.length; stop(); draw(); } else play();
  }
  // playback, at the cart's own speed (60 or 50 passes a second) times the Speed picked
  function stop(go) { playing = false; cancelAnimationFrame(box._hvTimer); if (rec && !go) { rec.drop = true; rec.stop(); rec = null; } }
  function clip() {                  // the shot played once into a video file, by the browser's own recorder
    if (rec) { stop(); return draw(); } if (!path) return;
    const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => MediaRecorder.isTypeSupported(t));
    stop(); shown = 0;
    try { const r = new MediaRecorder($("gl").captureStream(60), { mimeType: type, videoBitsPerSecond: 1e7 }), parts = [], name = `kdc_${(hole.name || "hole_" + idx).replace(/\W/g, "")}_${last.aim}_${last.power}.${/mp4/.test(type) ? "mp4" : "webm"}`;
      r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      r.onstop = () => { if (r.drop) return; save(parts, r.mimeType, name); $("res").textContent = `Saved ${name}`; };
      r.onerror = e => { $("res").textContent = "Can't record here: " + e.error; };
      rec = r; r.start(); play(); }
    catch (e) { rec = null; $("res").textContent = "Can't record here: " + e.message; draw(); }
  }
  function save(parts, type, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(parts, { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
  function play() {
    stop(true); if (!path) return; if (shown >= path.length) shown = 0; playing = true; lastT = performance.now();
    const tick = now => { if (!box.contains(cv)) return stop();
      if (!box.offsetParent) stop();   // the tab was closed
      else { shown = Math.min(path.length, shown + Math.min(0.1, Math.max(0, now - lastT) / 1000) * FPS * $("rate").value); lastT = now; if (shown >= path.length) { stop(true); if (rec) { const r = rec; setTimeout(() => { if (rec === r) { rec = null; r.stop(); draw(); } }, 800); } } else box._hvTimer = requestAnimationFrame(tick); }
      draw(); };
    box._hvTimer = requestAnimationFrame(tick); draw();
  }
  if (SIM) { $("shot").style.display = "flex";
    const lab = () => { $("top").disabled = !$("fly").checked; if ($("top").disabled) $("top").value = 6; $("aimv").textContent = $("aim").value + "°"; $("powv").textContent = $("pow").value; }; lab();
    $("aim").oninput = $("pow").oninput = $("fly").onchange = lab; $("go").onclick = shoot; $("clear").onclick = () => { stop(); path = null; last = null; $("res").textContent = ""; draw(); };
    $("ace").onchange = () => { const a = ACES[idx][$("ace").value]; if (!a) return; aimAt({ aim: a[0], power: a[1], side: a[2], top: a[3], fly: !!a[4], cup: null }); }; $("clip").onclick = clip; }
  function aimAt(s) {
    $("aim").value = s.aim; $("pow").value = s.power; $("side").value = s.side; $("top").value = s.top; $("fly").checked = s.fly;
    $("cup").value = s.cup == null ? "" : s.cup; $("aim").oninput(); shoot();
  }
  // every hole in one, by course: a press opens the hole and plays the first one listed for it
  const found = Object.keys(ACES).map(Number); $("aces").style.display = found.length ? "" : "none"; $("aces").firstElementChild.textContent = `Holes in one: ${found.length} holes that go in with a single shot`;
  $("acelist").innerHTML = [...new Set(found.map(i => i >> 3))].sort((a, b) => a - b).map(c => `<span>${c < 8 ? "Course " + (c + 1) : "Extra course " + (c - 7)}</span><span style="display:flex;flex-wrap:wrap;gap:6px">${found.filter(i => i >> 3 === c).map(i => `<button data-ace="${i}">Hole ${i % 8 + 1}</button>`).join("")}</span>`).join("");
  $("acelist").onclick = e => { const i = e.target.dataset && e.target.dataset.ace; if (i == null) return; select(+i); $("ace").value = 0; $("ace").onchange(); $("shot").scrollIntoView({ block: "start" }); };
  for (let n = 0; n < 9; n++) $("t" + n).onclick = () => flyTo(n);
  $("open").onclick = () => { $("hole").value = near - 1; load(); };
  $("legend").innerHTML = [["#e6e2c4", "ground"], ["#e6c87a", "sand"], ["#4a90e8", "water"], ["#ffd84a", "arrow"], ["#ff9a4a", "dash tile"],
    ["#a8e0a0", "gentle push"], ["#8c8c9c", "conveyor"], ["#ff9ccc", "trampoline"], ["#a09aa8", "spikes"], ["#2ec040", "guard rail"],
    ["#e04ad0", "jump strip"], ["#7fe0e0", "switch"], ["#c8a0ff", "counter (2P)"], ["#ff8a2a", "enemy (label: ability)"], ["#3a3048", "Gordo"],
    ["#ffd23f", "warp"], ["#60d0f0", "rotating tile"], ["#a070e0", "flyer"], ["#c08040", "Gordo rail"], ["#d0d0d8", "bumper post (a tree in 3D)"], ["#b8b8d8", "water switch"], ["#ffffff", "tee"]]
    .map(([c, n]) => `<span><i style="display:inline-block;width:.9em;height:.9em;border-radius:2px;vertical-align:-1px;background:${c};border:1px solid var(--line)"></i> ${n}</span>`).join("")
    + `<span>The game's view is the first one; hover or tap a cell for its codes. In 3D: drag to turn, right-drag or two fingers to move and pinch, click it once for the wheel to zoom.</span>`;
  $("part").onchange = () => { pickers(); load(); };
  $("course").onchange = $("hole").onchange = $("old").onchange = load;
  $("zoom").oninput = () => { cancelAnimationFrame(glide); draw(); };   // your hand on it ends a flight
  const turn = k => { rot = (rot + k) % 4; if (v3) v3.cam.yaw -= (k === 1 ? 1 : -1) * Math.PI / 2; $("tip").style.display = "none"; if (!flat) $("cam").checked = false; draw(); };
  $("l").onclick = () => turn(3);
  $("r").onclick = () => turn(1);
  cv.onmousemove = tip; cv.onmouseleave = () => { $("tip").style.display = "none"; };
  $("pp").onclick = () => { if (playing) { stop(); draw(); } else play(); };
  $("bar").oninput = () => { stop(); shown = +$("bar").value; draw(); };
  $("cam").onchange = $("names").onchange = $("hz").onchange = draw;
  if (v3) { try { v3.simple = $("simple").checked = localStorage.getItem("kdc-hv-simple") === "1"; } catch (e) {}
    $("simple").onchange = () => { v3.simple = $("simple").checked; built = built && [built[0], null, null]; try { localStorage.setItem("kdc-hv-simple", v3.simple ? "1" : "0"); } catch (e) {} draw(); };
    controls(); }
  function controls() {
    const c = $("gl"), on = new Map(); let moved = 0;
    const free = () => { cancelAnimationFrame(glide); $("cam").checked = false; $("tip").style.display = "none"; }, zoom = f => { cancelAnimationFrame(glide); const z = $("zoom"); z.value = Math.min(z.max, Math.max(z.min, z.value * f)); };
    $("flatl").style.display = ""; $("flat").onchange = () => { $("tip").style.display = "none"; setFlat($("flat").checked); };
    $("home").onclick = () => { free(); Object.assign(v3.cam, { yaw: -Math.PI / 4, pitch: Math.PI / 6 }); rot = 0; built = null; $("zoom").value = 1; if (hole) mode(); draw(); };
    c.onpointerdown = e => { on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 1) moved = 0; try { c.setPointerCapture(e.pointerId); } catch (err) {} c.style.cursor = "grabbing"; };
    c.onpointermove = e => {
      const o = on.get(e.pointerId); if (!o) { if (e.pointerType === "mouse") tip(e); return; }
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; if (moved + Math.abs(dx) + Math.abs(dy) < 5) return;   // a tap, so far
      moved = 5; free(); on.set(e.pointerId, [e.clientX, e.clientY]);
      if (on.size > 1) { const p = [...on.entries()].find(([k]) => k !== e.pointerId)[1], d = q => Math.hypot(q[0] - p[0], q[1] - p[1]); zoom(d([e.clientX, e.clientY]) / Math.max(1, d(o))); v3.pan(dx / 2, dy / 2); }
      else if (e.buttons & 2 || e.shiftKey) v3.pan(dx, dy); else v3.orbit(dx, dy);
      draw();
    };
    c.onpointerup = c.onpointercancel = e => { if (e.type === "pointerup" && moved < 5 && on.size === 1) tip(e); on.delete(e.pointerId); c.style.cursor = "grab"; };
    c.onpointerleave = e => { if (e.pointerType === "mouse") $("tip").style.display = "none"; };
    c.oncontextmenu = e => e.preventDefault();
    c.onwheel = e => { if (document.activeElement !== c) return; e.preventDefault(); $("tip").style.display = "none"; zoom(Math.exp(-e.deltaY * 0.0015)); draw(); };   // only once clicked, so the page still scrolls
    c.onkeydown = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 14], ArrowDown: [0, -14] }[e.key];
      if (k) { free(); v3.orbit(...k); } else if (e.key === "+" || e.key === "=") zoom(1.2); else if (e.key === "-") zoom(1 / 1.2); else if (e.key === "0") $("home").onclick(); else return;
      e.preventDefault(); draw(); };
    c.addEventListener("webglcontextlost", e => e.preventDefault());
    c.addEventListener("webglcontextrestored", () => { v3.init(); built = null; draw(); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (!flat && !playing) draw(); }).observe(c);
  }
  if (D3) { $("print").style.display = ""; $("stl").onclick = () => {
    try { const mm = Math.min(400, Math.max(40, +$("mm").value || 150)); $("mm").value = mm;
      const g = D3.solid(hole, { mm, hz: D3.HZ[$("hz").value], marks: $("marks").checked }), name = `kdc_${(hole.name || "hole_" + idx).replace(/\W+/g, "_")}.stl`;
      save([D3.stl(g.tris, hole.name)], "model/stl", name);
      $("stlres").textContent = `${name}: ${g.size.map(v => v.toFixed(0)).join(" × ")} mm`; }
    catch (e) { $("stlres").textContent = "Can't make this one: " + e.message; } };
    $("set").onclick = () => { try { const mm = Math.min(400, Math.max(40, +$("mm").value || 150)), big = Math.max(...hole.parts.flatMap(p => [p.w, p.d])); $("mm").value = mm;
      const files = hole.parts.map(p => { const h = loadHole(rom, base, p.i); return [`hole_${p.n}.stl`, D3.stl(D3.solid(h, { mm: mm * Math.max(p.w, p.d) / big, hz: D3.HZ[$("hz").value], marks: $("marks").checked }).tris, h.name)]; });
      const name = `kdc_${hole.name.replace(/\W+/g, "_")}_set.zip`; save(zip(files), "application/zip", name); $("stlres").textContent = `${name}: 8 holes at ${(mm / big).toFixed(1)} mm a cell`; }
    catch (e) { $("stlres").textContent = "Can't make this set: " + e.message; } }; }
  if (box._hvTheme) matchMedia("(prefers-color-scheme: light)").removeEventListener("change", box._hvTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", box._hvTheme = draw);   // one per container
  if (v3) setFlat(false); pickers(); load();
  // set the pickers to table index i (oi: an object layer listed for it), so a link can open a hole
  function select(i, oi = i, all) {
    const old = parts.some(p => p[4] && p[4].some(it => it[1] === i && it[2] === oi));   // an older layer is only on its own list
    for (let n = 0; n < parts.length; n++) { const p = parts[n], list = p[4];
      const k = list ? list.findIndex(it => it[1] === i) : !old && i >= p[1] && i < p[1] + p[2] * p[3] ? i - p[1] : -1;
      if (k < 0) continue;
      $("part").value = n; pickers();
      if (list) { $("hole").value = k; $("old").checked = list[k][2] === oi; } else { $("course").value = Math.floor(k / p[3]); $("hole").value = all && p[3] === 8 ? "all" : k % p[3]; }
      load(); return true; }
    return false;
  }
  return {
    show(i, oi = i) { hole = loadHole(rom, base, i, oi); idx = i; oidx = oi; hole.pal = look(i); path = null; last = null; stop(); $("res").textContent = ""; cupList(); mode(); $("stlres").textContent = ""; draw(); },   // any table index, pickers left as they are
    get: () => ({ i: idx, oi: oidx, shot: last, all: !!(hole && hole.parts) }),
    set({ i, oi = i, shot, all }) {   // a hole and, on the US and European carts, a shot to replay
      if (!select(i, oi, all)) this.show(i, oi);
      if (shot && SIM && !all) aimAt(shot);
    },
  };
}
window.HoleView = { mount, decomp, loadHole, loadCourse, zip, SH, BASE, zAt, terrain, object, isObj, cellTris, decalPolys, RAIL };
})();
