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
   index). { own: index } as the fourth argument is for one hole that changes (make.html, tools/make_template.html): no pickers, and Shoot plays on from where the ball lies until it is
   in the cup; show() again after each change, play(route) runs a route from the tee. With "jp" the pickers add Kirby Bowl's test courses and its five older 2P enemy layouts. Page colours come from its CSS variables (--panel, --panel-2,
   --ink, --muted, --line, --mono), read at each draw and again when the colour scheme changes.

   Needs docs/js/ballsim.js loaded first (for its unpacker). With docs/js/hole3d.js loaded first too the holes come up in 3D (flat view one tick away); without it, or without
   WebGL, only the flat view is there (tools/hole_pics.py uses it that way).

   Data (see tools/holes.py): eleven tables of 3-byte pointers, $300 apart, from $88A770 (US/EU) or $8AA670 (JP),
   indexed by hole: a 32-byte header (width at 2-3, depth at 4-5, "MAPnn" at 16) and ten HAL-packed layers;
   layer 1 = shape, 2 = terrain/object codes, 3 = height, 4 = rails. */
(() => {
const BASE = { us: 0x88A770, eu: 0x88A770, jp: 0x8AA670 };
const off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const { decomp } = window.BallSim;   // the game's unpacker (docs/js/ballsim.js, loaded first)
const courseName = i => { const c = i >> 3; return c < 8 ? `Course ${c + 1}` : c < 16 ? `Extra course ${c - 7}` : c < 20 ? `2P course ${c - 15}` : `2P extra course ${c - 23}`; };   // of a hole's index

function loadHole(r, base, i, oi = i) {   // oi: take the object layer from another index (Kirby Bowl's spare layers)
  const ptr = (t, j = i) => { const q = off(base + t * 0x300 + j * 3); return r[q] | r[q + 1] << 8 | r[q + 2] << 16; };
  const h = off(ptr(0)), w = r[h + 2] | r[h + 3] << 8, d = r[h + 4] | r[h + 5] << 8;
  return { w, d, name: String.fromCharCode(...r.subarray(h + 16, h + 28)).trim(), S: decomp(r, ptr(1)), O: decomp(r, ptr(2, oi)), H: decomp(r, ptr(3)), E: decomp(r, ptr(4)) };
}

// Eight holes on one grid, two cells apart, in the rows that make the most compact block, each cut to its ground and standing on its lowest cell: a
// hole like any other to everything below, plus `parts`: [{ i, n, x, y, w, d }], where each one is
function loadCourse(r, base, first) {      // first: the index of its first hole, or a list of any holes
  const GAP = 2, ids = Array.isArray(first) ? first : Array.from({ length: 8 }, (_, n) => first + n), hs = ids.map(i => { const h = loadHole(r, base, i), at = []; for (let i = 0; i < h.w * h.d; i++) if (SH[h.S[i]]) at.push([i % h.w, Math.floor(i / h.w), h.H[i]]);
    const lim = k => { const v = at.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = lim(0), [y0, y1] = lim(1);
    return { h, x0, y0, w: x1 - x0 + 1, d: y1 - y0 + 1, lo: lim(2)[0] }; });
  const lay = each => { const parts = []; let w = 0, y = 0;
    for (let k = 0; k < hs.length; k += each) { const row = hs.slice(k, k + each), d = Math.max(...row.map(q => q.d)); let x = 0;
      for (const q of row) { parts.push({ i: ids[parts.length], n: parts.length + 1, x, y: y + (d - q.d >> 1), w: q.w, d: q.d }); x += q.w + GAP; } w = Math.max(w, x - GAP); y += d + GAP; }
    return { parts, w, d: y - GAP }; };
  const { parts, w, d } = [...hs.length < 8 ? [1] : [], 2, 3, 4, 8].map(lay).sort((a, b) => a.w + a.d - b.w - b.d)[0], out = { w, d, name: "", S: new Uint8Array(w * d), O: new Uint8Array(w * d), H: new Uint8Array(w * d), parts };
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
const ABIL = ["Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Spark", "Hi-Jump", "Freeze"];
const isObj = c => c >= 0x40 && !(c >= 0x58 && c < 0x70);
function terrain(c) {               // [name, colour or null, decal]
  const d = dir(c & 3);
  if (c === 0x02) return ["bumper post", null, "post"];
  if (c === 0x04) return ["sand", "#e6c87a"];
  if (c === 0x05) return ["spikes", "#a09aa8", "spikes"];
  if (c === 0x08) return ["cup", null, "cup"];
  if (c === 0x0C) return ["tee", null, "tee"];
  if (c === 0x0D) return ["King Dedede's place", null];
  if (c >= 0x10 && c < 0x14) return ["gentle push " + d, "#a8e0a0", "arrow"];
  if (c >= 0x14 && c < 0x18) return ["arrow " + d, "#ffd84a", "arrow"];
  if (c >= 0x18 && c < 0x1C) return ["dash tile " + d, "#ff9a4a", "dash"];
  if (c === 0x1C || c === 0x1D) return ["jump strip", null, "jump"];
  if (c >= 0x20 && c < 0x25) return ["trampoline", "#ff9ccc"];
  if (c >= 0x28 && c < 0x2E) return ["guard rail", null, "rail"];
  if (c >= 0x30 && c < 0x3C) return ["conveyor " + dir(CONV[c - 0x30]), "#8c8c9c", "conv"];
  if (c === 0x58 || c === 0x59) return ["day and night switch (2P)", "#c8a0ff"];
  if (c === 0x5A || c === 0x5B) return ["switch (stops or starts the rotating tiles)", "#7fe0e0"];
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
  if (c >= 0xAC && c < 0xAF) return ["Kracko", "Kracko", "#a070e0"];
  if (c >= 0xB0 && c < 0xBA) return ["warp " + (c - 0xB0), "Warp", "#ffd23f"];
  if (c === 0xC3) return ["tee (King Dedede's room)", "Tee", "#ffffff"];
  if (c >= 0xC0 && c < 0xC3) return ["King Dedede fight object (only in his room)", "", "#b0b0c0"];
  return ["object", "?", "#999"];
}
// rails ($28-$2D) run between edge midpoints: N-S, W-E, N-W, W-S, E-S, N-E
const RAIL = [[0.5, 0, 0.5, 1], [0, 0.5, 1, 0.5], [0.5, 0, 0, 0.5], [0, 0.5, 0.5, 1], [1, 0.5, 0.5, 1], [0.5, 0, 1, 0.5]];
const VEC = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const edgeRails = (h, i) => h.E ? [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]].filter((e, k) => h.E[i] >> k & 1) : [];   // the rails on a cell's edges (layer 4), as lines across it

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

// printers' beds, mm: width, and depth where it differs (from Bambu Studio's printer profiles; the newer Prusas from their maker). The P1 and X1 keep 18 mm at the left of their 256 free at the front
const BEDS = [["Any printer", [["Not sure (18 cm, fits nearly all)", 180]]],
  ["Bambu Lab", [["Bambu Lab A1 mini", 180], ["Bambu Lab A1", 256], ["Bambu Lab P1P, P1S", 238, 256], ["Bambu Lab X1, X1C, X1E", 238, 256], ["Bambu Lab P2S, X2D", 256], ["Bambu Lab A2L", 330, 320], ["Bambu Lab H2S", 340, 320], ["Bambu Lab H2D", 350, 320], ["Bambu Lab H2C", 330, 320]]],
  ["Prusa", [["Prusa MINI", 180], ["Prusa MK3, MK4", 250, 210], ["Prusa CORE One", 250, 220], ["Prusa XL", 360]]],
  ["Creality", [["Creality Ender-3 (S1, V2, V3, KE)", 220], ["Creality Ender-3 V3 Plus", 300], ["Creality Ender-5", 220], ["Creality CR-10", 300], ["Creality K1, K1C", 220], ["Creality K1 Max", 300]]],
  ["Elegoo", [["Elegoo Neptune 2, 3", 220], ["Elegoo Neptune 3 Pro, 4", 225], ["Elegoo Neptune 4 Pro", 235, 230], ["Elegoo Neptune 3 Plus, 4 Plus", 320], ["Elegoo Neptune 3 Max, 4 Max", 420]]],
  ["Anycubic", [["Anycubic Kobra 2", 220], ["Anycubic Vyper", 250, 255], ["Anycubic Kobra Plus", 300], ["Anycubic Kobra Max", 400]]],
  ["Others", [["Anker M5", 235], ["Anker M5C", 220], ["Qidi Q1 Pro", 245], ["Qidi X-Plus 3", 280], ["Qidi X-Max 3", 325], ["Voron 0.1", 120], ["Voron 250", 250], ["Voron 300", 300], ["Voron 350", 350]]]];
// what to make of a hole: its sizes (small, medium, large: mm, or a square's side for the marble hole, whose ball follows from it) and Hole3D.print()'s options
const KINDS = {
  hole: { name: "The hole" },
  marble: { name: "Marble hole", cell: [14, 22, 34], say: ["10 mm ball", "16 mm marble", "25 mm ball"], o: { cup: true, rim: { t: 6, h: 14 } } },
  press: { name: "Press-in colours", mm: [120, 170, 220], square: 12, o: {} },
  key: { name: "Keychain", mm: [38, 46, 60], o: { loop: true, marks: false, details: false, base: 2.4 } },
  magnet: { name: "Fridge magnet", mm: [40, 50, 70], o: { magnet: true, marks: false, details: false, base: 3.6 } },
  coaster: { name: "Coaster", mm: [90, 96, 110], o: { flat: true, rim: { t: 2, h: 2 }, marks: false, details: false, base: 3 } },
  tray: { name: "Desk tray", mm: [150, 190, 240], o: { marks: false, details: false, base: 2.4 } } };
// the ready-made prints on print.html (pictures: tools/print_pics.py). i: index in the hole table
const PRINTS = [
  { pic: "bowl", name: "The bowl", about: "Course 5, hole 1. Four colours.", i: 32, col: "4", mm: 130 },
  { pic: "marble", name: "Marble hole", about: "Course 1, hole 1, with a cup and a rim for a 16 mm marble. Four colours.", i: 0, col: "4", kind: "marble" },
  { pic: "course_1", name: "Course 1, all of it", about: "Tiles that clip together, in four colours.", i: 0, all: true, col: "4", size: "s" },
  { pic: "key", name: "Keychain", about: "Course 5, hole 1, with an eye for the ring. Four colours.", i: 32, col: "4", kind: "key" },
  { pic: "coaster", name: "Coaster", about: "Course 5, hole 1, as a level picture with a rim. Four colours.", i: 32, col: "4", kind: "coaster" },
  { pic: "tray", name: "Desk tray", about: "Course 5, hole 1. Its water holds pens, clips and keys. Four colours.", i: 32, col: "4", kind: "tray" },
  { pic: "stairs", name: "The stairs", about: "Course 5, hole 7. Every colour, nine of them.", i: 38, col: "99" },
  { pic: "magnet", name: "Fridge magnet", about: "Course 1, hole 6, with a slot for a 10 × 2 mm magnet. One colour.", i: 5, col: "0", kind: "magnet" },
  { pic: "walls", name: "The high walls", about: "Course 1, hole 6. One colour, with raised checks.", i: 5, col: "0" },
  { pic: "island", name: "The island", about: "Course 3, hole 7. Every colour, nine of them.", i: 22, col: "99" },
  { pic: "course_5", name: "Course 5, all of it", about: "Tiles that clip together, in four colours.", i: 32, all: true, col: "4" },
  { pic: "ramp", name: "The big ramp", about: "Course 8, hole 6. One colour, with raised checks.", i: 61, col: "0" },
  { pic: "harbour", name: "The harbour", about: "Course 4, hole 4. Four colours.", i: 27, col: "4" },
  { pic: "press", name: "Press-in colours", about: "Course 1, hole 1, in three colours without a colour printer: parts to press together.", i: 0, col: "0", kind: "press" }];
const nudge = (k, by, say, sign) => `<button type="button" data-nudge="${k},${by}" aria-label="${say}">${sign}</button>`;
function mount(box, rom, version, opts = {}) {
  const base = BASE[version] || BASE.us, parts = version === "jp" ? PARTS.concat(JP_PARTS) : PARTS, css = n => getComputedStyle(box).getPropertyValue(n).trim();
  cancelAnimationFrame(box._hvTimer); box.style.minWidth = "0"; box.style.maxWidth = "100%";
  box.innerHTML = `<div class="hv-bar" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;max-width:100%">
<select data-k="part" aria-label="Part of the game">${parts.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select>
<select data-k="course" aria-label="Course"></select><select data-k="hole" aria-label="Hole"></select>
<label data-k="oldl" title="The older object layer Kirby Bowl keeps for this hole"><input data-k="old" type="checkbox" checked> Old enemies</label>
</div>
<div data-k="wrap" style="position:relative;overflow:auto;max-height:80vh;max-width:100%;border:1px solid var(--line);border-radius:6px">
<canvas data-k="cv" style="display:block;max-width:100%;height:auto"></canvas>
<canvas data-k="gl" tabindex="0" role="img" aria-label="The hole in 3D. Arrow keys turn it, plus and minus zoom, 0 resets the view." aria-describedby="hv-where" style="display:none;width:100%;height:min(56vh,75vw,560px);touch-action:none;cursor:grab;background:var(--panel-2)"></canvas>
<canvas data-k="over" style="display:none;position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
<div data-k="tip" style="position:absolute;display:none;pointer-events:none;padding:4px 7px;border-radius:5px;font:12px var(--mono, monospace);white-space:pre;background:var(--panel);color:var(--ink);border:1px solid var(--line)"></div></div>
<div data-k="tour" style="display:none;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;max-width:100%"><b>Fly to</b> <button data-k="t0">All</button>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button data-k="t${n}" aria-label="Hole ${n}">${n}</button>`).join("")} <button data-k="open">Open this hole</button></div>
<p data-k="rule" style="display:none;margin:8px 0 0"></p>
<div data-k="guide" class="guide" style="display:none"><ol data-k="gsteps"><li>Tap or click the hole to aim.</li><li>Set the power with its slider.</li><li>Press Shoot.</li></ol><p data-k="gsay" style="display:none;margin:0">Watch the ball. When you have seen enough, it is your turn.</p>
<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" data-k="gshow"></button><button type="button" data-k="gok">Got it</button></div></div>
<div data-k="shot" style="display:none;flex-direction:column;gap:10px;margin-top:10px;max-width:100%">
<div style="display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center"><div style="min-width:0;flex:1 1 15em;display:flex;gap:8px;align-items:center">Aim ${nudge("aim", -1, "Aim one degree less", "&minus;")}<input data-k="aim" type="range" min="0" max="359" value="0" aria-label="Aim" style="flex:1;min-width:0">${nudge("aim", 1, "Aim one degree more", "+")} <span data-k="aimv" style="min-width:2.6em"></span></div>
<div style="min-width:0;flex:1 1 15em;display:flex;gap:8px;align-items:center">Power ${nudge("pow", -1, "One step less power", "&minus;")}<input data-k="pow" type="range" min="1" max="63" value="30" aria-label="Power" style="flex:1;min-width:0">${nudge("pow", 1, "One step more power", "+")} <span data-k="powv" style="min-width:2.6em"></span></div>
<label class="tick"><input data-k="fly" type="checkbox"> Fly (into the air)</label></div>
<div data-k="acts" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn" data-k="start" style="display:none" title="All eight holes of this course, stroke by stroke, with your own shots">Play this course</button><button type="button" class="btn" data-k="go" style="min-width:7em">Shoot</button><button type="button" class="btn" data-k="rn">Next hole</button></div>
<div data-k="res" aria-live="polite"></div>
<div data-k="rnd" style="display:none;flex-wrap:wrap;gap:6px 12px;align-items:center;max-width:100%"><b data-k="rs" aria-live="polite" style="flex:1 1 16em;min-width:0"></b>
<button type="button" data-k="rq">End the round</button></div>
<div data-k="play" style="display:none;flex-wrap:wrap;gap:6px 12px;align-items:center;max-width:100%">
<button data-k="pp" style="min-width:5em">Pause</button><input data-k="bar" type="range" min="0" max="1" step="1" value="0" aria-label="Place in the shot" style="flex:1 1 10em;min-width:0">
<label>Speed <select data-k="rate"><option value="0.1">1/10</option><option value="0.25">1/4</option><option value="0.5">1/2</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option></select></label>
<label class="tick" data-k="camlab"><input data-k="cam" type="checkbox"> Ball cam</label><button data-k="clip" title="Plays the shot once at the speed picked and saves it as a video">Save video</button><button data-k="clear">Clear</button><span data-k="time" style="font-variant-numeric:tabular-nums"></span></div>
<ol data-k="list" aria-live="polite" aria-label="The strokes"></ol></div>
<div style="margin-top:10px"><button type="button" data-k="toprint" style="display:none"></button></div>
<div data-k="plays">
<details data-k="more" style="margin-top:8px"><summary data-k="mores">More</summary>
<div data-k="watch" style="display:none;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px"><b>Watch</b>
<label data-k="acel" style="display:none;min-width:0;max-width:100%" title="Shots that go in with one stroke, found with the simulator">Hole in one <select data-k="ace" style="max-width:100%"></select></label>
<button type="button" data-k="route" style="display:none" title="The fewest strokes the simulator search found for this hole, with no ability used"></button>
<button type="button" data-k="gold" style="display:none" title="This hole's part of a round that earns the course's gold medal, abilities used"></button>
<button type="button" data-k="easy" style="display:none" title="The most forgiving strokes found: nearly always the same result with the aim and the power up to 4 off"></button>
<button type="button" data-k="fast" style="display:none" title="The least time found from tee to cup, with no ability used"></button>
<small data-k="what" style="flex:1 1 100%;color:var(--muted)"></small></div>
<div data-k="extra" style="display:none;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:10px"><button type="button" data-k="pr" title="Single shots from the tee, as often as you like, and the best shots to watch">Practice shots</button> <button type="button" data-k="how">How to play</button>
<label data-k="rgl" title="The same stroke of the best round we found, abilities used, as a pale ball"><input data-k="rg" type="checkbox" checked> Best round's ball</label></div>
<div data-k="spin" style="display:none;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:6px"><label>Side spin <input data-k="side" type="range" min="0" max="12" value="6" style="width:7em"> <span data-k="sidev" style="display:inline-block;min-width:3.5em"></span></label>
<label title="Top and back spin: fly shots only, as in the game">Top spin <input data-k="top" type="range" min="0" max="12" value="6" style="width:7em"> <span data-k="topv" style="display:inline-block;min-width:3.5em"></span></label>
<label>Cup <select data-k="cup"></select></label>
<small style="flex:1 1 100%;color:var(--muted)">Spin goes six steps either way, as on the game's panel. Top and back spin work on fly shots only. Aim 0° points to the lower right in the game's view, 90° to the upper right, 180° to the upper left.</small></div>
<div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:8px"><span><button data-k="l" title="Turn the view left" aria-label="Turn the view left">&#x27F2;</button> <button data-k="r" title="Turn the view right" aria-label="Turn the view right">&#x27F3;</button></span>
<label>Zoom <input data-k="zoom" type="range" min="0.25" max="2" step="0.25" value="1"></label>
<span data-k="d3" style="display:none"><label>Height <select data-k="hz" title="The game draws its hills flatter than its ball physics treats them"><option value="look">as the game draws it</option><option value="phys">as the ball feels it</option></select></label>
<label class="tick"><input data-k="names" type="checkbox" checked> Names</label> <button data-k="home">Reset view</button>
<label class="tick" title="Flat colours, no sun or sky: easier on a slow phone"><input data-k="simple" type="checkbox"> Simple graphics</label></span>
<label class="tick" data-k="flatl" style="display:none"><input data-k="flat" type="checkbox"> Flat view</label></div>
<div data-k="info" style="margin-top:8px;font-size:13px;color:var(--muted)"></div>
<details style="margin-top:8px"><summary>Where everything is, in words</summary><p data-k="where" id="hv-where" style="margin:6px 0 0"></p></details>
<details style="margin-top:8px"><summary>Colours and controls</summary>
<div data-k="legend" style="max-width:100%;display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:13px;color:var(--muted)"></div></details>
<details data-k="aces" style="display:none;margin-top:8px"><summary></summary><div data-k="acelist" style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:6px"></div></details></details>
</div>
<div data-k="print" style="display:none;margin-top:10px"><div data-k="popt" style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px"><fieldset class="seg"><legend>Show it</legend><label><input type="radio" name="hv-pview" value="bed" checked><span>On the printer</span></label><label><input type="radio" name="hv-pview" value="done"><span>Put together</span></label></fieldset>
<div class="segs"><fieldset data-k="pwhatf" class="seg"><legend>What</legend><label><input type="radio" name="hv-pwhat" value="one" checked><span>This hole</span></label><label><input type="radio" name="hv-pwhat" value="all"><span>The whole course</span></label><label><input type="radio" name="hv-pwhat" value="mix"><span>Build your own course</span></label></fieldset>
<div data-k="pmix" class="mix"><b>Tap holes to add them or take them out</b><select data-k="mixc" aria-label="Course to pick from" style="max-width:14em">${parts.filter(p => p[3] === 8).flatMap(p => Array.from({ length: p[2] }, (_, c) => `<option value="${p[1] + c * 8}">${courseName(p[1] + c * 8)}</option>`)).join("")}</select>
<div data-k="mixpick" class="tiles"></div><b data-k="mixn" aria-live="polite"></b><div data-k="mixown" class="tiles"></div></div>
<fieldset data-k="pkindf" class="seg"><legend>Make it</legend>${Object.entries(KINDS).map(([k, q]) => `<label><input type="radio" name="hv-pkind" value="${k}"${k === "hole" ? " checked" : ""}><span>${q.name}</span></label>`).join("")}</fieldset>
<fieldset class="seg"><legend>Size</legend><label><input type="radio" name="hv-psize" value="s"><span data-k="szs"></span></label><label><input type="radio" name="hv-psize" value="m" checked><span data-k="szm"></span></label><label><input type="radio" name="hv-psize" value="l"><span data-k="szl"></span></label><label><input type="radio" name="hv-psize" value="own"><span>My own</span></label></fieldset>
<fieldset data-k="pcolf" class="seg"><legend>Colours</legend><label><input type="radio" name="hv-pcol" value="0" checked><span>One</span></label><label title="Walls, light squares, dark squares and everything else"><input type="radio" name="hv-pcol" value="4"><span>Four</span></label><label title="Each colour a filament of its own"><input type="radio" name="hv-pcol" value="99"><span>All</span></label></fieldset>
<fieldset class="seg"><legend>Your printer</legend><select data-k="pbed" aria-label="Your printer">${BEDS.map(([brand, list]) => `<optgroup label="${brand}">${list.map(([n, w, d = w]) => `<option value="${n}" data-bed="${w},${d}">${n}</option>`).join("")}</optgroup>`).join("")}<option value="own">Not listed: type its size</option></select>
<span data-k="pownl"><input data-k="pbw" type="number" min="80" max="1000" value="200" aria-label="Bed width in mm" style="width:4.5em"> × <input data-k="pbd" type="number" min="80" max="1000" value="200" aria-label="Bed depth in mm" style="width:4.5em"> mm</span></fieldset></div>
<div data-k="pmine"><select data-k="pby" aria-label="What the size is"><option value="mm">Longest side</option><option value="cell">One square</option></select> <input data-k="mm" type="number" min="40" max="1200" step="any" value="150" aria-label="Size in millimetres" style="width:5em"> mm</div>
<div><b data-k="stlres" aria-live="polite"></b><div data-k="pnote" style="font-size:13px;color:var(--muted)"></div><div data-k="pest" class="est"></div><div data-k="pwarn" style="color:var(--star)"></div><p data-k="pclip" style="margin:8px 0 0"></p></div>
<div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center"><button class="btn big" data-k="stl" style="margin:0"><i class="fa-solid fa-download" aria-hidden="true"></i>Download</button>
</div>
<p data-k="psaved" aria-live="polite" style="margin:0"></p>
<details><summary>More options</summary><div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:8px">
<label data-k="pfilel">Colour file <select data-k="pfile"><option value="3mf">3MF</option><option value="stls">an STL for each colour (ZIP)</option></select></label>
<label>Height <select data-k="phz"><option value="look">as the game draws it</option><option value="phys">as the ball feels it (1.7x)</option><option value="low">flatter (half)</option></select></label>
<label data-k="pbasel" title="A print with clips has at least 4 mm: the clips sit in it">Base <input data-k="pbase" type="number" min="0.8" max="20" step="0.2" value="3" style="width:4em"> mm</label>
<label title="Off: only the ground stands there, without the plate round it. A print with clips always has it"><input data-k="pplate" type="checkbox" checked> Plate</label>
<label data-k="marksl"><input data-k="marks" type="checkbox" checked> Tee, trees, enemies</label>
<label data-k="pdetl"><input data-k="pdet" type="checkbox" checked> Arrows, rails, spikes</label>
<label data-k="pchkl" title="Every other square 0.4 mm higher, so the checks show in one colour"><input data-k="pchk" type="checkbox" checked> Raised checks</label>
<label data-k="pfitl" title="The gap round the light sheets, the dark squares and the pits. The test piece shows which one suits your printer: one dot for 0.1 up to four dots for 0.4">Gap <input data-k="pfit" type="number" min="0.05" max="0.5" step="0.05" value="0.2" style="width:4em"> mm <a href="docs/print/press_test.stl" download>Test piece</a> <small>one dot is 0.1, four dots 0.4</small></label>
<a data-k="pcup" href="docs/print/cup_test.stl" download title="The cups for a 10, 16 and 25 mm ball: print it first to see how yours drops in">Cup test piece</a>
<label data-k="pshotl" title="Dots on the ground wherever the ball rolled"><input data-k="pshot" type="checkbox"> Your last shot</label>
<span data-k="psignl"><label><input data-k="psign" type="checkbox"> Nameplate</label> <input data-k="ptext" type="text" maxlength="24" aria-label="Text on the nameplate" style="width:15em;font:inherit;letter-spacing:0;padding:4px 8px"></span>
<span><label title="A print too big for your printer is cut into pieces, a course between its holes. Clips pushed in from below hold them together, without glue. Off: plain cuts, to glue"><input data-k="psnap" type="checkbox" checked> Clips between pieces</label> <label data-k="pgripl" style="margin:0 6px 0 8px" title="How hard the clips' springy arms press. The test piece shows which grip suits your printer: its clips have one dot for 0.1 up to five dots for 0.5">grip <input data-k="pgrip" type="number" min="0" max="0.5" step="0.1" value="0.4" style="width:4em"> mm</label> <a data-k="ptest" href="docs/print/snap_test.stl" download>Test piece</a> <small data-k="pgrips">one dot is 0.1, five dots 0.5</small></span>
<button data-k="set" style="display:none" title="All at the same scale, each a file of its own, without clips">Download the holes one by one</button><button data-k="preset">Reset options</button></div></details></div></div>`;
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
  let printing = false, looked = false, was = 0, mix = null, picks = [], mine = null, hold = () => {};    // print mode: the options and the print itself instead of the shots; looked: how to show it was picked by hand; was: the last single hole, to come back to from a whole course; mix: the holes of the course being built, null when none is; picks: the last one built
  const leave = () => { if (printing && !opts.print) { if (mix) { mix = null; load(); } printing = false; mode(); } };
  let play1 = () => {};              // a route from the tee
  let tell = null;                   // says how the shot on show ended, once it has
  const WAIT = 131;                  // frames, the soonest the next stroke can start (tools/route_kinds.mjs)
  const rounds = opts.own == null && !opts.print; let practice = false, guide = 0; try { guide = rounds && !localStorage.getItem("kdc-hv-knows") ? 1 : 0; } catch (e) {}   // guide: the first-shot help, 1 while it is up, 2 while it shows an easy route. The Play page opens in a round; practice: single shots from the tee instead, until Play is pressed again
  let GAME = null;                   // the round being played: { c: course, h: hole 0-7, n: strokes here, log: those strokes, sim, gone, open, over, done: scores, from: the hole it began on, ghost }

  function pickers() {
    mix = null;
    const p = parts[$("part").value], list = p[4];
    if (list) { $("course").style.display = "none"; $("hole").style.display = "";
      $("hole").innerHTML = list.map(([n, i], k) => `<option value="${k}">${n || loadHole(rom, base, i).name}</option>`).join(""); return; }
    $("course").innerHTML = Array.from({ length: p[2] }, (_, i) => `<option value="${i}">Course ${i + 1}</option>`).join("");
    $("course").style.display = p[2] > 1 ? "" : "none";
    $("hole").innerHTML = Array.from({ length: p[3] }, (_, i) => `<option value="${i}">Hole ${i + 1}</option>`).join("") + (p[3] === 8 ? `<option value="all">All 8 holes</option>` : "");
    $("hole").style.display = p[3] > 1 ? "" : "none";
  }
  function load() {
    if (GAME && !GAME.moving) { GAME = null; roundBar(); }     // another hole picked by hand ends the round
    const p = parts[$("part").value], item = p[4] && p[4][$("hole").value], all = !!mix || $("hole").value === "all"; if ($("hole").value !== "all") was = $("hole").value;
    idx = mix ? mix[0] : item ? item[1] : p[1] + $("course").value * p[3] + (all ? 0 : +$("hole").value);
    $("oldl").style.display = item && item[2] ? "" : "none";
    oidx = item && item[2] && $("old").checked ? item[2] : idx;
    try { hole = all ? loadCourse(rom, base, mix || idx) : loadHole(rom, base, idx, oidx); if (all) hole.name = mix ? "Your course" : courseName(idx); } catch (e) { hole = null; $("more").open = true; $("info").textContent = "Can't read this hole: " + e.message; }
    if (hole) hole.pal = look(idx);
    path = null; last = null; tell = null; stop(); $("res").textContent = ""; strokes([]); cupList(); if (near) $("zoom").value = 1;
    if (guide === 2) { guide = 1; practice = false; $("side").value = $("top").value = 6; $("fly").checked = false; $("aim").value = 0; $("pow").value = 30; $("aim").oninput(); }   // after Show me: a round again, without the route's settings
    mode(); draw(); if (rounds && !practice && !GAME) begin();   // the zoom of a flight to one hole of a course ends with it
  }
  const learnt = () => { guide = 0; try { localStorage.setItem("kdc-hv-knows", "1"); } catch (e) {} draw(); };   // the first-shot help is done with
  const teed = () => !!hole && (opts.own != null || hole.O.includes(0x0C));   // the room of the last fight has none
  function mode() {                  // a whole course has the fly-to buttons and its own print, a single hole the shot row
    const all = !!(hole && hole.parts); near = 0; cancelAnimationFrame(glide);
    $("tour").style.display = all && v3 && !flat && !printing ? "flex" : "none"; if (SIM) { $("spin").style.display = all || !teed() ? "none" : "flex"; $("shot").style.display = all || !teed() || printing ? "none" : "flex"; } box.classList.toggle("printing", printing); $("gl").setAttribute("aria-label", $("gl").getAttribute("aria-label").replace(/^.*? in 3D/, `${opts.own != null ? "Your hole" : titleOf(idx, all)} in 3D`));
    $("rule").style.display = all || !SIM || printing ? "none" : ""; $("rule").textContent = teed() ? "Hit the enemies. The last one left turns into the cup: roll into it." : "The room of the last fight, to look at only. The fight can't be played here."; where();
    $("plays").style.display = printing ? "none" : ""; $("print").style.display = printing ? "" : "none"; $("toprint").style.display = D3 && opts.own == null && !(mix && opts.print) ? "" : "none";
    $("toprint").innerHTML = printing ? `<i class="fa-solid fa-flag" aria-hidden="true"></i> ${mix ? "Back to playing" : `Play this ${all ? "course" : "hole"}`}` : `<i class="fa-solid fa-cube" aria-hidden="true"></i> 3D print this ${all ? "course" : "hole"}`;
    $("set").style.display = all ? "" : "none";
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

  // ---------- 3D printing: the options, and the print they make of the hole on show (kept until one of them changes) ----------
  const cellsOf = h => { const at = [[], []]; for (let i = 0; i < h.w * h.d; i++) if (SH[h.S[i]]) { at[0].push(i % h.w); at[1].push(Math.floor(i / h.w)); } return at.map(v => Math.max(...v) - Math.min(...v) + 1); };
  const loadCell = i => { const h = loadHole(rom, base, i); h.pal = look(i); return h; };
  const titleOf = (i, all) => { if (all && mix) return "My course"; return PARTS.some(q => q[3] === 8 && i >= q[1] && i < q[1] + q[2] * 8) ? `${courseName(i).replace("xtra course", "xtra")}${all ? "" : ` hole ${i % 8 + 1}`}` : hole.name; };
  const val = k => { const q = box.querySelectorAll(`[name="hv-${k}"]`); return q.length ? [...q].find(e => e.checked).value : $(k).type === "checkbox" ? $(k).checked : $(k).value; };
  const setVal = (k, v) => { const q = [...box.querySelectorAll(`[name="hv-${k}"]`)]; if (q.length) (q.find(e => e.value === v) || q[0]).checked = true; else if ($(k).type === "checkbox") $(k).checked = v; else { const was = $(k).value; $(k).value = v; if (!$(k).value) $(k).value = was; } };
  const longest = h => Math.max(...cellsOf(h));
  const bedIn = (w, d, [W, D]) => w <= W - 6 && d <= D - 6;
  // the bed, turned a quarter if the print only fits that way
  const bedFor = p => { const [W, D] = bedOf(), all = b => p.pieces.every(q => bedIn(q.size[0], q.size[1], b)); return !all([W, D]) && all([D, W]) ? [D, W] : [W, D]; };
  const bedOf = () => $("pbed").value === "own" ? ["pbw", "pbd"].map(k => Math.min(1000, Math.max(80, +$(k).value || 200))) : $("pbed").selectedOptions[0].dataset.bed.split(",").map(Number);
  // Small, medium and large: a hole by its longest side, but no square under 5 mm, where the markers get too fine; a course by its squares, 6 mm the least with room for clips
  const rimOf = () => (KINDS[kind()].o || {}).rim;
  const kind = () => hole && hole.parts ? "hole" : val("pkind");
  const sized = z => { const q = KINDS[kind()], n = "sml".indexOf(z); if (q.cell) return { cell: q.cell[n] }; if (q.mm) return { mm: Math.max(q.mm[n], (q.square || 0) * longest(hole)) }; return plain(z); };
  const plain = z => hole.parts ? { cell: { s: 6, m: 8, l: 11 }[z] } : { mm: Math.max({ s: 100, m: 150, l: 220 }[z], 5 * longest(hole)) };
  function options(fix) {          // fix: put a size out of range right in its box too, but never while it is being typed
    const by = $("pby").value, [lo, hi] = by === "cell" ? [2, 50] : [30, 1200]; $("mm").min = lo; $("mm").max = hi; const num = (k, lo, hi, or) => { const v = Math.min(hi, Math.max(lo, +$(k).value || or)); if (fix && +$(k).value !== v) $(k).value = v; return v; };
    const what = kind(), q = KINDS[what], own = val("psize") === "own", size = own ? { [by]: num("mm", lo, hi, by === "cell" ? 8 : 150) } : sized(val("psize")), colours = +val("pcol");   // 3 mm of the bed left free all round
    const over = rimOf() ? 2 * rimOf().t : 0, side = size.mm ? size.mm : size.cell * longest(hole) + over, short = q.o && q.o.flat ? side : (side - over) * Math.min(...cellsOf(hole)) / longest(hole) + over, pad = $("psign").checked ? 10 : 0, whole1 = bedIn(side + pad, short + pad, [Math.max(...bedOf()), Math.min(...bedOf())]), bed = (whole1 ? Math.max(...bedOf()) : Math.min(...bedOf())) - 6,   // ponytail: once it has to be cut, a long bed counts as its short side
      whole = !["key", "magnet"].includes(what);
    return { ...size, base: num("pbase", 0.8, 20, 3), hz: { ...D3.HZ, low: D3.HZ.look / 2 }[$("phz").value], plate: $("pplate").checked, marks: $("marks").checked, details: $("pdet").checked, checks: !colours && $("pchk").checked,
      path: $("pshot").checked && path || null, text: $("psign").checked ? $("ptext").value.trim() || $("ptext").placeholder : "", bed, snap: $("psnap").checked && whole && side > bed, grip: num("pgrip", 0, 0.5, 0), colours, ...(q.o ? { plate: true, path: null, text: "", ...q.o } : {}), ...(what === "marble" ? { checks: false, rim: { t: 6, h: Math.max(6, 0.64 * (size.cell || (size.mm - over) / longest(hole))) } } : what === "press" ? { press: num("pfit", 0.05, 0.5, 0.2), colours: 0, checks: false } : {}) };
  }
  let print = null, tiled = "";
  const thumb = i => { const c = i >> 3, sheet = version === "jp" ? null : c < 8 ? `course_${c + 1}` : c >= 16 && c < 20 ? `course_2p_${c - 15}` : null; return sheet ? `background-image:url(docs/img/holes/${sheet}.webp);background-position:${i % 4 * 100 / 3}% ${(i >> 2) % 2 * 100}%` : ""; };   // from the course maps
  function tiles() {                 // the course builder's two rows of holes
    const key = mix && JSON.stringify([mix, $("mixc").value]); if (key === tiled) return; tiled = key; if (!mix) return; $("mixn").textContent = `Your course: ${mix.length} hole${mix.length > 1 ? "s" : ""}`;
    const from = +$("mixc").value, at = document.activeElement && document.activeElement.dataset.tile;
    $("mixpick").innerHTML = Array.from({ length: 8 }, (_, n) => from + n).map(i => `<button type="button" class="tile" data-tile="p${i}" data-pick="${i}" aria-pressed="${mix.includes(i)}" aria-label="${titleOf(i)}" style="${thumb(i)}">${thumb(i) ? "" : `Hole ${i % 8 + 1}`}</button>`).join("");
    $("mixown").innerHTML = mix.map((i, n) => `<div><span class="tile" style="${thumb(i)}">${thumb(i) ? "" : `Hole ${i % 8 + 1}`}</span><small>${titleOf(i)}</small><span><button type="button" data-tile="l${i}" data-move="${n},-1" aria-label="Move ${titleOf(i)} forward"${n ? "" : " disabled"}>&#x2190;</button> <button type="button" data-tile="r${i}" data-move="${n},1" aria-label="Move ${titleOf(i)} back"${n < mix.length - 1 ? "" : " disabled"}>&#x2192;</button> <button type="button" data-tile="x${i}" data-pick="${i}" aria-label="Take out ${titleOf(i)}"${mix.length > 1 ? "" : " disabled"}>&times;</button></span></div>`).join("");
    if (at) { const q = s => $("pmix").querySelector(`[data-tile="${s}${at.slice(1)}"]:not(:disabled)`), b = q(at[0]) || q("l") || q("r") || $("mixpick").firstChild; b.focus({ preventScroll: true }); }   // the button pressed, or one near it when it is gone
  }
  function printed() {
    if (!hole) return null;
    const all = !!hole.parts, col = +val("pcol"), show = (k, on) => { $(k).style.display = on ? "" : "none"; }, cm = v => (v / 10).toFixed(1), inch = v => (v / 25.4).toFixed(1);
    $("ptext").placeholder = titleOf(idx, all); show("pfilel", col); show("pchkl", !col); show("pshotl", path); show("pgripl", $("psnap").checked); show("ptest", $("psnap").checked); show("pgrips", $("psnap").checked); show("pownl", $("pbed").value === "own"); show("pmine", val("psize") === "own");
    const what = kind(), q = KINDS[what], bare = !!(q.o && q.o.marks === false), press = what === "press"; show("pwhatf", opts.own == null && (all || parts[$("part").value][3] === 8)); setVal("pwhat", mix ? "mix" : all ? "all" : "one"); show("pmix", mix); show("pkindf", !all); show("pcolf", !press); show("pfitl", press); show("pcup", what === "marble");
    show("pbasel", !(q.o && q.o.base)); show("marksl", !bare); show("pdetl", !bare); show("psignl", what === "hole"); if (what === "marble" || press) show("pchkl", false); if (press) show("pfilel", false); if (what !== "hole") show("pshotl", false); $("pplate").parentElement.style.display = what === "hole" ? "" : "none"; tiles();
    for (const [z, name] of [["s", "Small"], ["m", "Medium"], ["l", "Large"]]) { const q = sized(z); $("sz" + z).textContent = KINDS[what].say ? KINDS[what].say["sml".indexOf(z)] : `${name}, ${(v => v < 10 ? +v.toFixed(1) : Math.round(v))((q.mm || q.cell * longest(hole)) / 10)} cm`; }
    const o = options(), key = JSON.stringify({ ...o, path: 0 }); if (print && print.hole === hole && print.path === o.path && print.key === key) return print.made;
    print = { hole, path: o.path, key, made: null }; $("psaved").textContent = $("pwarn").textContent = $("pnote").textContent = $("pest").textContent = $("pclip").textContent = "";
    try { const p = print.made = D3.print(hole, o), own = p.pieces.filter(q => !q.side), n = own.length, span = c => Math.max(...own.map(q => q.at[c] * p.k + q.size[c])) - Math.min(...own.map(q => q.at[c] * p.k)), size = [span(0), span(1), Math.max(...own.map(q => q.size[2]))], cols = new Set(p.pieces.flatMap(q => q.parts.map(r => r.col))).size, bed2 = bedFor(p), lay = D3.plates(p, bed2), plates = lay.beds.length, tall = Math.max(...own.map(q => q.size[2]));
      $("stlres").textContent = `${size.map(cm).join(" × ")} cm (${size.map(inch).join(" × ")} in), ` + (n > 1 ? `in ${n} pieces${p.keys ? ` with ${p.keys} clips` : " to glue together"}` : "in one piece");
      $("pnote").textContent = `${plates > 1 ? `About ${plates} plates on your printer` : "Fits on one plate"} · a square is ${p.k.toFixed(1)} mm · ${p.cm3.toFixed(0)} cm³ if solid` + (o.colours || press ? ` · ${cols} colours` : "");
      const e = D3.estimate(hole, o, plates, lay.beds.map((_, b) => p.pieces.filter((_, i) => lay.on[i] === b))), hrs = e.min / 60, big = hrs < 1 ? `${Math.max(5, Math.round(e.min / 5) * 5)} minutes` : `${(Math.round(hrs * 2) / 2).toString().replace(".5", "½").replace(/^0½/, "½")} hour${hrs >= 1.25 ? "s" : ""}`, box3 = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`;
      $("pest").innerHTML = box3(`${Math.max(1, Math.round(e.g))} g`, `of filament, ${Math.max(1, Math.round(e.g / 3.03))} m${e.changes ? `, ${Math.round(e.waste)} g of it thrown away` : ""}`) + box3(big, e.changes ? `on a fast printer with one nozzle, ${e.changes} colour changes included` : "on a fast printer, slower ones take longer") + box3(`about $${(e.g * 0.02).toFixed(2)}`, "at $20 a kilo");
      $("pwarn").textContent = [what === "marble" && `Takes a ball up to ${Math.round(p.k * 0.73)} mm. Turn it over to get the ball back.`, tall > Math.min(...bedOf()) && `It is ${cm(tall)} cm tall: check that your printer reaches that high.`, o.colours && p.pieces.some(q => !bedIn(q.size[0] + 39, q.size[1], bed2) && !bedIn(q.size[0], q.size[1] + 39, bed2)) && "In colours a slicer sets a waste tower of about 4 cm beside the print, and there is no room for it on this bed: pick a smaller size, or one colour.", press && (p.sheets ? "Print the base in the dark colour, the sheets in the light one, the trees and enemies in a third." : "This hole has no level ground for light sheets: pick a flatter one."), press && p.k < 10 && "At this size the parts are too fine to press together: make it larger.", !press && what !== "hole" && p.k < 2.4 && "This hole has too many squares for this size: they come out too fine to see. Pick a smaller hole or a larger size.", p.bare === "magnet" && `This hole is too narrow for the magnet's slot at this size${n > 1 ? "" : `: it needs a longest side of ${Math.ceil(14 * longest(hole) / Math.min(...cellsOf(hole)) / 10)} cm`}. Glue the magnet on its back instead, or pick a wider hole.`, p.bare === "eye" && "A print cut into pieces has no eye for the ring: make it smaller.", p.loose && "At this size some pieces have no room for clips and need glue: a larger size helps.", !press && p.k < 5 && (o.marks || o.details) && "At this size the markers are too fine for a 0.4 mm nozzle: make it larger, or leave them out under More options.",
        o.text && D3.lettersOf(o.text) !== o.text.trim().toUpperCase() && "The nameplate can only have A to Z, digits, spaces and - . ! '"].filter(Boolean).join(" ");
      const dots = Math.round(o.grip * 10); $("pclip").innerHTML = press ? `Print the <a href="docs/print/press_test.stl" download>test piece</a> first: the gap with one dot is 0.1 mm, with four dots 0.4. It is ${o.press} here; change it under More options.`
        : p.keys ? `Print the <a href="docs/print/snap_test.stl" download>clip test piece</a> first, it is small and quick. ${dots ? `The clip with ${dots} dot${dots > 1 ? "s" : ""} is the grip set here, ${o.grip} mm.` : "Its clips have one dot for a grip of 0.1 mm up to five for 0.5."} Too loose: take one with more dots. Won't go in: fewer. Set the one that fits under More options.` : "";
      if (!looked) setVal("pview", n > 1 ? "done" : "bed"); }
    catch (e) { $("stlres").textContent = "Can't make this one: " + e.message; }
    return print.made;
  }

  function draw() {
    if (!box.contains(cv)) return;   // the box was emptied or remounted
    if (GAME && GAME.tell && !playing && shown >= path.length) GAME.tell(); else if (tell && !playing && path && shown >= path.length) { const t = tell; tell = null; t(); }
    const tries = !GAME && $("start").style.display !== "none"; $("go").textContent = GAME && GAME.tell ? "Skip" : GAME || !tries ? "Shoot" : "Try a shot"; $("go").classList.toggle("btn", !tries); $("go").disabled = !!(GAME && GAME.over && !GAME.tell); const next = GAME && !GAME.own && GAME.over && !GAME.tell && GAME.h < 7, had = document.activeElement === $("go"); $("rn").style.display = next ? "" : "none"; $("go").style.display = next ? "none" : ""; if (next && had) $("rn").focus({ preventScroll: true });   // in the cup: on to the next hole in the place of Shoot. The round is the real game, so its button stands out
    const own = $("spin").style.display !== "none" && (+$("side").value !== 6 || +$("top").value !== 6 ? "spin is on" : "") + ($("cup").value ? `${+$("side").value !== 6 || +$("top").value !== 6 ? ", " : ""}cup picked` : "");
    const round = GAME && rounds; $("mores").textContent = $("spin").style.display === "none" ? "More: the view" : `More: ${$("watch").style.display === "none" ? "" : "shots to watch, "}${round ? "practice, " : ""}spin and the view${own ? ` (${own})` : ""}`; $("extra").style.display = round ? "flex" : "none";
    const help = guide && SIM && !printing && hole && !hole.parts && teed() && (round || guide === 2), demo = guide === 2, easy = demo || GAME && !GAME.n && !GAME.done.length && oidx === idx && EASY[idx];
    $("guide").style.display = help ? "grid" : "none"; $("gsteps").style.display = $("gok").style.display = demo ? "none" : ""; $("gsay").style.display = demo ? "" : "none"; $("acts").style.display = demo ? "none" : "flex"; $("gshow").style.display = easy ? "" : "none"; $("gshow").textContent = demo ? "My turn" : "Show me";
    if (hole && hole.parts) $("info").textContent = `${hole.name}: ${mix ? `${mix.length} hole${mix.length > 1 ? "s" : ""}` : "all eight holes"}`;
    else if (hole) $("info").textContent = `${hole.name}${opts.own != null ? "" : ` · index ${idx}`}${oidx !== idx ? ` · objects of index ${oidx}` : ""} · ${hole.w}×${hole.d}`;
    for (const [k, on] of [["cv", flat], ["gl", !flat], ["over", !flat]]) $(k).style.display = on ? "block" : "none";
    $("d3").style.display = flat ? "none" : ""; $("camlab").style.display = flat ? "none" : ""; $("clip").style.display = flat || !window.MediaRecorder || !$("gl").captureStream ? "none" : ""; $("clip").textContent = rec ? "Recording, press to cancel" : "Save video";
    $("play").style.display = path ? "flex" : "none"; $("clear").style.display = path && !GAME ? "" : "none";
    if (path) { $("bar").max = path.length; $("bar").value = shown; $("pp").textContent = playing ? "Pause" : shown >= path.length ? "Replay" : "Play"; $("time").textContent = `${(shown / FPS).toFixed(2)} s`; }
    for (const b of $("list").querySelectorAll("button")) { const t = +b.dataset.at; b.parentNode[path && shown >= t && shown < +b.dataset.end ? "setAttribute" : "removeAttribute"]("aria-current", "step"); }
    const model = D3 && printing ? printed() : null;
    if (flat) drawFlat(); else draw3(model);
  }
  function draw3(model) {
    if (model) { clearTimeout(box._hvWave); const bed = val("pview") === "bed" ? bedFor(model).join() : ""; if (!built || built[0] !== model || built[1] !== bed) v3.setPrint(hole, model, bed && bed.split(",").map(Number)); built = [model, bed, null, null];
      v3.cam.zoom = +$("zoom").value; return v3.render(null, false, false, null); }
    const hz = D3.HZ[$("hz").value], want = [hole, hz, path, hole];
    if (!built || built[0] !== hole || built[1] !== hz) { v3.setHole(hole || { w: 0, d: 0 }, hz, built && built[3] === hole); v3.setPath(path, ZK, last ? last.aim : 0, hitAt, opens); }
    else if (built[2] !== path) v3.setPath(path, ZK, last ? last.aim : 0, hitAt, opens);
    const c = $("over").getContext("2d"), px = () => $("over").width / $("over").clientWidth || 1, on = p => { const q = v3.project(p); return q && q.map(v => v * px()); };
    const line = !$("cam").checked && aimLine(), under = line ? () => arrow(c, line.map(([x, y, z]) => on([x, y, z * hz + 0.05])), px()) : null;   // the aim arrow, below the names
    built = want; v3.cam.zoom = +$("zoom").value; v3.render(path ? Math.max(0, shown - 1) : null, $("cam").checked, $("names").checked, rec && (css("--panel-2") || "#222222"), performance.now() / 1000, under);
    const dpr = px(), g = GAME && path && $("rg").checked && GAME.ghost[GAME.n - 1], s = g && g[Math.min(g.length - 1, Math.max(0, Math.floor(shown) - 1))];   // the best round's ball on the same stroke
    if (s) { const p = [s.x, s.y, (s.z * ZK - 1) * hz + D3.BALL], a = on(p), b = on([p[0], p[1], p[2] + D3.BALL]);
      if (a && b) { c.beginPath(); c.arc(a[0], a[1], Math.max(4 * dpr, Math.hypot(a[0] - b[0], a[1] - b[1])), 0, 7); c.fillStyle = "rgba(160,225,255,.6)"; c.fill(); c.lineWidth = 1.5 * dpr; c.strokeStyle = "#1a4a70"; c.stroke(); } }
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
      ctx.lineWidth = 3; ctx.strokeStyle = "#2ec040"; for (const [u0, v0, u1, v1] of edgeRails(hole, i)) { ctx.beginPath(); ctx.moveTo(...M(u0, v0)); ctx.lineTo(...M(u1, v1)); ctx.stroke(); }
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
    for (const [[sx, sy], , , col] of objs) {
      ctx.beginPath(); ctx.arc(sx, sy - 6 * big, 8 * big, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#1a1020"; ctx.stroke();
    }
    const line = aimLine(); if (line) arrow(ctx, line.map(([x, y, z]) => P(x, y, z)), big);
    ctx.lineWidth = 3; ctx.strokeStyle = "#1a1020"; ctx.fillStyle = "#fff";
    const names = objs.filter(o => o[2]).map(([[x, y], , label]) => ({ x, y: y - 18 * big, label }));
    for (const l of D3 ? D3.spread(names, 12 * big, l => ctx.measureText(l.label).width) : names) { ctx.strokeText(l.label, l.x, l.y); ctx.fillText(l.label, l.x, l.y); }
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
  function aimTo(e) {                // a tap on the hole aims there; false when there is nothing to aim, so that the tap tells the cell instead
    if (!$("shot").offsetParent || playing || guide === 2 || GAME && (!GAME.sim || GAME.over || GAME.tell)) return false;
    const b = ballAt(), hz = flat ? 0 : D3.HZ[$("hz").value], mid = i => [i % hole.w + 0.5, Math.floor(i / hole.w) + 0.5];
    const near = flat ? null : goals().map(g => { const p = mid(g.i), q = v3.project([...p, (D3.heightAt(hole, ...p) || 0) * hz + 0.4]); return { p, far: q ? Math.hypot(q[0] - e.offsetX, q[1] - e.offsetY) : 1e9 }; }).sort((x, y) => x.far - y.far)[0];   // an enemy stands up from its cell, so a tap on it can land behind
    const at = near && near.far < 20 ? near.p : (c => c && (c.length > 2 ? c.slice(2) : [c[0] + 0.5, c[1] + 0.5]))(flat ? flatCell(e) : v3.cellAt(e.offsetX, e.offsetY));
    if (!at) return false; $("tip").style.display = "none"; if (Math.hypot(at[0] - b[0], at[1] - b[1]) < 0.3) return true;   // on the ball itself
    if (path) { if (GAME) shown = path.length; else $("clear").onclick(); } $("cam").checked = false;
    $("aim").value = (Math.round(Math.atan2(at[1] - b[1], at[0] - b[0]) * 180 / Math.PI) + 360) % 360; $("aim").oninput(); return true;
  }
  function flatCell(e) {
    const r = cv.getBoundingClientRect(), m = new DOMMatrix(ctx.getTransform()).inverse();
    const px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height, p = m.transformPoint({ x: px, y: py });
    const inside = (pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const hit = [...hits].reverse().find(h => inside(h[0]));
    return hit && [hit[1], hit[2]];
  }

  const ACES = SIM && opts.own == null && window.HoleAces || {}, ROUTES = SIM && window.HoleRoutes || {}, ROUND = SIM && version === "us" && window.GoldRoutes || {}, EASY = SIM && window.EasyRoutes || {}, FAST = SIM && window.FastRoutes || {};      // docs/js/aces.js, found by tools/find_aces.mjs and tools/fewest_shots.mjs; goldroutes.js by tools/gold_routes.mjs
  const LISTS = { route: ROUTES, gold: ROUND, easy: EASY, fast: FAST };   // the Watch buttons, and what &watch= in a link can be
  const GOLD = [14, 14, 17, 17, 18, 16, 14, 18, 13, 15, 17, 17, 15, 16, 16, 15];   // $81C735: a course total that earns gold
  const round = c => { let n = 0; for (let i = c * 8; i < c * 8 + 8; i++) n += ROUND[i] ? ROUND[i].s.length : 0; return n; };
  const ABILITY = ["", "Stone", "Parasol", "Fireball", "Needle", "Tornado", "Wheel", "Spark", "Hi-Jump", "Freeze", "UFO"];
  // spin as the game's panel has it: steps from the middle. Left on the pad takes from the side spin ($81C14A), which bends the ball to its left; little top spin is the kind that rolls on
  const steps = (v, less, more) => v === 6 ? "none" : `${Math.abs(v - 6)} ${v < 6 ? less : more}`, sideOf = v => steps(v, "left", "right"), topOf = v => steps(v, "top", "back");
  const said = ([a, p, s, t, f, b, ab]) => `${f ? "fly, " : ""}aim ${a}°, power ${p}${s !== 6 ? `, side spin ${sideOf(s)}` : ""}${f && t !== 6 ? `, ${topOf(t)} spin` : ""}${ab ? `, B for ${ABILITY[ab]} after ${b} frames` : ""}`;
  const took = n => `${(n / FPS).toFixed(2)} s (${n} frames)`;
  // the strokes of what is on show: [text, first frame, last]; with more than one, each a button to its place in the playback. more: add to the ones there
  function strokes(l, more) { const html = l.map(([t, from, to]) => `<li>${l.length > 1 ? `<button type="button" data-at="${from}" data-end="${to}">${t}</button>` : t}</li>`).join(""); if (more) $("list").insertAdjacentHTML("beforeend", html); else $("list").innerHTML = html; }
  // where things are, in words: squares as the pointer names them, directions in the Aim slider's degrees
  const ballAt = () => { const m = GAME && GAME.n && GAME.sim && GAME.sim.ram, w = a => m[a] | m[a + 1] << 8, t = hole.O.indexOf(0x0C); return m ? [w(0xD9F2) + w(0xD9F0) / 65536, w(0xD9F6) + w(0xD9F4) / 65536] : t < 0 ? null : [t % hole.w + 0.5, Math.floor(t / hole.w) + 0.5]; };
  const squareOf = (x, y) => `${Math.floor(x)},${Math.floor(y)}`, foes = () => GAME && GAME.sim ? [...GAME.sim.foes] : [...hole.O].flatMap((c, i) => isObj(c) && /enemy|Cappy/.test(object(c)[0]) && !/empty/.test(object(c)[0]) ? [i] : []);
  const goals = () => { const b = ballAt(), cup = GAME && GAME.open; return !b ? [] : (cup ? [cup[0]] : foes()).map(i => { const dx = i % hole.w + 0.5 - b[0], dy = Math.floor(i / hole.w) + 0.5 - b[1]; return { i, far: Math.hypot(dx, dy), what: cup ? "cup" : "enemy", say: `aim ${(Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360}°, ${Math.hypot(dx, dy).toFixed(1)} squares away` }; }).sort((a, b) => a.far - b.far); };
  const near1 = () => { const [g] = goals(); return `The ball is at ${squareOf(...ballAt())}${g ? `; the ${g.what === "cup" ? "cup" : "nearest enemy"}: ${g.say}` : ""}.`; };
  function where() { const b = hole && !hole.parts && hole.O && ballAt(); $("where").parentNode.style.display = b ? "" : "none"; $("where").textContent = !b ? "" : `Squares are counted from 0,0 at the left corner: first towards the lower right, then towards the upper right. Aim 0° points to the lower right, 90° to the upper right. ${GAME && GAME.n ? "Ball" : "Tee"} at ${squareOf(...b)}. ` + goals().map(g => `${g.what === "cup" ? "Cup" : "Enemy"} at ${squareOf(g.i % hole.w, g.i / hole.w)}: ${g.say}.`).join(" "); }
  function unpack(g) {   // a gold round's ball path (see tools/gold_routes.mjs): every second pass, the ones between halfway
    const b = atob(g.p), at = [0, 0, 0], out = [], byte = i => b.charCodeAt(i) << 24 >> 24;
    for (let i = 0; i < b.length;) {
      for (let k = 0; k < 3; k++) { let d = byte(i++); if (d === -128) { d = b.charCodeAt(i) | byte(i + 1) << 8; i += 2; } at[k] += d; }
      const s = { x: at[0] / 64, y: at[1] / 64, z: (at[2] >> 1) / 16, air: at[2] & 1 }, l = out[out.length - 1];
      if (l) out.push(Math.hypot(s.x - l.x, s.y - l.y) > 1 ? l : { x: (s.x + l.x) / 2, y: (s.y + l.y) / 2, z: (s.z + l.z) / 2, air: l.air }); out.push(s);
    }
    while (out.length < g.n) out.push(out[out.length - 1]); out[g.n - 1] = { ...out[g.n - 1], end: "cup" }; return out;
  }
  function cupList() {   // the last enemy left turns into the cup by itself; or start with it on one, as after earlier strokes
    if (!SIM || !hole || hole.parts) return;
    const aces = oidx === idx && ACES[idx] || []; $("acel").style.display = aces.length ? "" : "none";
    const route = oidx === idx && ROUTES[idx]; $("route").style.display = route ? "" : "none"; if (route) $("route").textContent = `Fewest: ${route.length} shots`;
    const g = oidx === idx && ROUND[idx]; $("gold").style.display = g ? "" : "none"; if (g) { const all = round(idx >> 3), c = idx >> 3, gold = all <= GOLD[c]; $("gold").textContent = `${gold ? "Gold" : "Best"} round: ${g.s.length} shot${g.s.length > 1 ? "s" : ""}`; $("gold").title = `This hole's part of ${gold ? "a round that earns the course's gold medal" : `the best round found for the course, a ${medal(c, all)} medal: ${all}, gold is at ${GOLD[c]}`}, abilities used`; }
    const easy = oidx === idx && EASY[idx], fast = oidx === idx && FAST[idx], shots = r => `${r.length} shot${r.length > 1 ? "s" : ""}`; $("easy").style.display = easy ? "" : "none"; $("fast").style.display = fast ? "" : "none";
    if (easy) $("easy").textContent = `Easy: ${shots(easy)}`; if (fast) $("fast").textContent = `Fastest: ${shots(fast)}`;
    $("start").style.display = !GAME && (idx < 128 || rounds && oidx === idx) ? "" : "none"; $("start").textContent = idx < 128 ? "Play this course" : "Play this hole"; if (GAME && (!rounds || GAME.n || GAME.done.length)) for (const k of ["acel", "route", "gold", "easy", "fast"]) $(k).style.display = "none";
    $("watch").style.display = [...$("watch").children].some((e, i) => i && e !== $("what") && e.style.display !== "none") ? "flex" : "none";
    $("what").textContent = [route && "Fewest: the fewest shots found.", g && `${$("gold").textContent.split(":")[0]}: ${$("gold").title[0].toLowerCase()}${$("gold").title.slice(1)}.`, easy && "Easy: still works when you are a little off.", fast && "Fastest: the least time from tee to cup, no ability."].filter(Boolean).join(" ");
    $("cup").parentElement.style.display = GAME ? "none" : "";
    $("ace").innerHTML = `<option value="">${aces.length} found</option>` + aces.map((a, k) => `<option value="${k}">${a[4] ? "fly, " : ""}aim ${a[0]}°, power ${a[1]}${a[2] !== 6 ? `, side spin ${sideOf(a[2])}` : ""}${a[4] && a[3] !== 6 ? `, ${topOf(a[3])} spin` : ""}${a[7] ? "" : " (if nothing moving is in the way)"}</option>`).join("");
    $("cup").innerHTML = `<option value="">on the last enemy left</option>` + foes().map(i => `<option value="${i}">there already: ${object(hole.O[i])[1] || "enemy"} at ${i % hole.w},${Math.floor(i / hole.w)}</option>`).join("");
  }
  // ---------- a round of your own: all eight holes, each stroke from where the last one stopped ----------
  const COURSE = c => courseName(c * 8), sum = a => a.reduce((x, y) => x + y, 0), medal = (c, n) => ["gold", "silver", "bronze"][[0, 5, 12].findIndex(d => n <= GOLD[c] + d)];   // $81C735: silver 5, bronze 12 over gold
  const kept = () => { try { return JSON.parse(localStorage.getItem("kdc-hv-rounds")) || {}; } catch (e) { return {}; } };
  const HINT = "Tap or click the hole to aim. Only strokes count here: no abilities, tomatoes or lives.";
  function begin() {                 // a round from the hole that is open; a hole outside the one-player courses is played by itself
    if (!SIM || !hole || hole.parts || !teed() || oidx !== idx) return;
    if (idx < 128) { GAME = { c: idx >> 3, from: idx & 7, done: [] }; tee(idx & 7, true); } else { fresh(); draw(); }
    cupList(); if (GAME.sim) $("res").textContent = HINT;
  }
  function single() { if (GAME && rounds) { practice = true; GAME = null; roundBar(); cupList(); } }   // out of the round, to watch a shot or practise
  function tee(h, here) {            // on to hole h of the course; here: it is open already
    strokes([]); GAME = { ...GAME, h, n: 0, log: [], over: false, gone: [], open: null, ghost: ghosts(GAME.c * 8 + h), moving: true }; if (!here) select(GAME.c * 8 + h); GAME.moving = false;
    try { GAME.sim = SIM.create(rom, version, idx, {}); } catch (e) { $("res").textContent = "Can't simulate this hole: " + e.message; }
    roundBar(); where(); draw();
  }
  function ghosts(i) {               // the best round's strokes on hole i, a path each
    const g = ROUND[i]; if (!g) return []; if (g.p) { const p = unpack(g); return g.at.map((t, k) => p.slice(t, g.at[k + 1])); }
    const s = SIM.create(rom, version, i, {}); return g.s.map(([aim, power, side, top, fly]) => { s.launch({ aim, power, spin: [side, top], fly: !!fly }); return s.run(5000); });
  }
  function roundBar() {
    $("rnd").style.display = GAME ? "flex" : "none"; if (!GAME) return;
    const { c, h, n, over, done, ghost, from } = GAME; if (GAME.own) { const left = GAME.sim ? GAME.sim.foes.size : 0; $("rgl").style.display = "none"; $("rq").textContent = "Start over"; $("rq").style.display = n ? "" : "none";
      $("rs").textContent = !GAME.sim ? "" : over ? `In the cup with ${n} stroke${n > 1 ? "s" : ""}!` : `Stroke ${n + 1}` + (GAME.open ? ", now for the cup" : `, ${left} ${left === 1 ? "enemy" : "enemies"} left`); return; }
    const all = sum(done) + (over ? 0 : n), end = over && h === 7; $("rgl").style.display = ghost.length ? "" : "none"; $("rq").textContent = rounds ? "Play it again" : end ? "Done" : "End the round"; $("rq").style.display = rounds && !end ? "none" : "";
    if (!end) { $("rs").textContent = `${COURSE(c)}, hole ${h + 1}: ${over ? `in with ${n}${ghost.length ? `, the best round took ${ghost.length}` : ""}` : `stroke ${n + 1}`} · ${all} so far${from ? "" : `, gold at ${GOLD[c]}`}`; return; }
    if (from) { $("rs").textContent = `${COURSE(c)}, ${from < 7 ? `holes ${from + 1} to 8` : "hole 8"} done in ${all} (${done.join(" ")}). A medal takes all eight holes, from hole 1.`; return; }
    const m = medal(c, all), was = kept()[c]; $("rs").textContent = `${COURSE(c)} done in ${all} (${done.join(" ")}): ${m ? `a ${m} medal!` : `no medal, bronze is at ${GOLD[c] + 12}`} Gold is at ${GOLD[c]}${round(c) ? `, our best round took ${round(c)}` : ""}.${was && was < all ? ` Your best is ${was}.` : ""}`;
    if (!was || all < was) try { localStorage.setItem("kdc-hv-rounds", JSON.stringify({ ...kept(), [c]: all })); } catch (e) {}
  }
  function fresh() {                 // opts.own: back to the tee
    strokes([]); GAME = { own: true, c: 0, h: 0, n: 0, log: [], over: false, done: [], gone: [], open: null, ghost: [] }; stop(); path = null; last = null; $("res").textContent = "";
    try { GAME.sim = SIM.create(rom, version, idx, {}); } catch (e) { $("res").textContent = "Can't simulate this hole: " + e.message; }
    if (GAME.sim && GAME.sim.tee < 0) { GAME.sim = null; $("res").textContent = "Put a tee on it to play."; }
    roundBar(); where();
  }
  // out of bounds: the ball is back where it lay, but enemies hit stay hit and an opened cup stays open
  function putBack(sim, from) { const [ram, foes, cup] = sim.keep(); if (cup >= 0) { from[0][0x8390 + cup] = 8; from[0].set(ram.subarray(0x6A68, 0x6A6C), 0x6A68); } sim.back([from[0], foes, cup]); }
  function strike() {
    if (GAME.tell) { stop(); shown = path.length; return draw(); }     // Skip
    const G = GAME; if (G.over || !G.sim) return; stop(); if (!G.n) strokes([]);   // a video being saved ends here, and a route shown before the first stroke goes
    const from = G.sim.keep(); let p;
    last = { aim: +$("aim").value, power: +$("pow").value, side: +$("side").value, top: +$("top").value, fly: $("fly").checked, cup: null };
    try { G.sim.launch({ aim: last.aim, power: last.power, spin: [last.side, last.top], fly: last.fly }); p = G.sim.run(3000); }
    catch (e) { G.sim.back(from); $("res").textContent = "Can't simulate this stroke: " + e.message.replace(/^BallSim: /, ""); return; }
    const end = p[p.length - 1].end, counts = end === "stopped" || end === "cup" || end === "out" || end === "fell"; path = p; hitAt = new Map(G.gone.map(c => [c, 0])); opens = G.open;
    for (const e of G.sim.events) { if ("enemy" in e && !hitAt.has(e.enemy)) hitAt.set(e.enemy, e.pass); if ("opens" in e) { opens = [e.opens, e.pass]; hitAt.set(e.opens, e.pass); } }
    if (counts) G.n++; if (G.n === 1 && !G.own) cupList();   // from now on leaving would cost the round: no Watch row
    if (counts) { G.gone = [...hitAt.keys()]; G.open = opens && [opens[0], 0]; }
    if (!counts) G.sim.back(from);
    else if (end !== "stopped" && end !== "cup") putBack(G.sim, from);
    if (counts) G.log.push([last.aim, last.power, last.side, last.top, last.fly ? 1 : 0]);
    if (end === "cup") { G.over = true; G.done = [...G.done, G.n]; }
    const left = G.sim.foes.size, say = `${took(p.length)}: ` + (end === "cup" ? G.n === 1 ? "a hole in one!" : "in the cup!" : end === "stopped" ? (left > 1 ? `stopped, ${left} enemies left` : "stopped, now for the cup") : counts ? `out of bounds: the stroke counts, and you play again from the same place${left > 1 ? "" : ", now for the cup"}` : `${end ? "the simulator stops here, " + end : "still moving after 3000 frames"}: this one doesn't count, try another`);
    $("res").textContent = ""; const line = said([last.aim, last.power, last.side, last.top, last.fly]);
    G.tell = () => { G.tell = null; $("res").textContent = say + (counts && end !== "cup" ? ". " + near1() : ""); if (counts) strokes([[`${line}: ${p.length} frames${end === "stopped" || end === "cup" ? "" : ", out of bounds"}`]], true); where(); roundBar(); }; shown = 0;     // told when the ball is there
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = path.length; draw(); } else play();
  }
  function aimLine() {               // where the next stroke starts and points, [[x, y, height step], ...]: longer with more power
    if (!SIM || !D3 || !hole || hole.parts || playing || !hole.H || GAME && GAME.over || path && shown < path.length || path && !GAME) return null;
    let x, y; if (GAME && GAME.sim) { const m = GAME.sim.ram, w = a => m[a] | m[a + 1] << 8; if (GAME.n) { x = w(0xD9F2) + w(0xD9F0) / 65536; y = w(0xD9F6) + w(0xD9F4) / 65536; } }
    if (x == null) { const t = hole.O.indexOf(0x0C); if (t < 0) return null; x = t % hole.w + 0.5; y = Math.floor(t / hole.w) + 0.5; }
    const a = $("aim").value * Math.PI / 180, long = 1 + $("pow").value / 63 * 5, out = []; let z = D3.heightAt(hole, x, y);
    for (let k = 0; k <= 12; k++) { const X = x + Math.cos(a) * long * k / 12, Y = y + Math.sin(a) * long * k / 12, h = D3.heightAt(hole, X, Y); if (h != null) z = Math.max(h, $("fly").checked ? z : h); out.push([X, Y, (z || 0) + 0.15]); }
    return out;
  }
  function arrow(c, pts, k) {        // the aim line on a canvas, k = pixels a CSS pixel
    pts = pts.filter(Boolean); if (pts.length < 2) return; const e = pts[pts.length - 1], b = pts[pts.length - 3] || pts[0], a = Math.atan2(e[1] - b[1], e[0] - b[0]), tip = d => [e[0] - Math.cos(a + d) * 13 * k, e[1] - Math.sin(a + d) * 13 * k];
    c.lineJoin = c.lineCap = "round"; for (const [w, s] of [[7, "#1a1020"], [3.5, $("fly").checked ? "#ffd23f" : "#ffffff"]]) { c.lineWidth = w * k; c.strokeStyle = s; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.moveTo(...tip(0.5)); c.lineTo(...e); c.lineTo(...tip(-0.5)); c.stroke(); }
  }
  function shoot(route, round, watch) {      // route: a list of strokes [aim, power, side, top, fly, B, ability], each from where the last one stopped; round: with abilities, its path comes along
    if (GAME && !Array.isArray(route)) return strike();
    stop(); leave();
    last = { aim: +$("aim").value, power: +$("pow").value, side: +$("side").value, top: +$("top").value, fly: $("fly").checked, cup: $("cup").value === "" ? null : +$("cup").value, route: Array.isArray(route) ? route : null, watch };   // route: more than one stroke; watch: the button it came from
    let sim; if (!(round && round.p)) try { sim = SIM.create(rom, version, idx, $("cup").value ? { cup: +$("cup").value } : {}); }
    catch (e) { $("res").textContent = "Can't simulate this hole: " + e.message; return; }
    path = []; hitAt = new Map(); opens = null; tell = null; const all = [], at = [0];   // when each enemy goes, and the cup the last one leaves
    if (!sim) { path = unpack(round); at.push(...round.at.slice(1), path.length); all.push(...round.hits.map(h => ({ enemy: h[0] }))); hitAt = new Map(round.hits); opens = round.opens; if (opens) hitAt.set(...opens); }
    else for (const [aim, power, side, top, fly] of Array.isArray(route) ? route : [[last.aim, last.power, last.side, last.top, last.fly]]) {
      const from = sim.keep(); try { sim.launch({ aim, power, spin: [side, top], fly: !!fly }); }
      catch (e) { path = null; strokes([]); $("res").textContent = "Can't simulate this hole: " + e.message.replace(/^BallSim: /, ""); draw(); return; }
      const t = path.length; path = path.concat(sim.run(3000)); at.push(path.length); all.push(...sim.events); if (/^(out|fell)$/.test(path[path.length - 1].end)) putBack(sim, from);
      for (const e of sim.events) { if ("enemy" in e && !hitAt.has(e.enemy)) hitAt.set(e.enemy, t + e.pass); if ("opens" in e) { opens = [e.opens, t + e.pass]; hitAt.set(e.opens, t + e.pass); } }
    }
    const end = path[path.length - 1], count = k => all.filter(e => k in e).length, hit = count("enemy"), hurt = count("spikes") + count("gordo") + count("kracko"), risk = count("moving");
    const left = sim && !opens && last.cup == null ? sim.foes.size : 0, list = last.route || [[last.aim, last.power, last.side, last.top, last.fly]], n = path.length;
    const why = { stopped: "stopped" + (left > 1 ? `, ${left} enemies left` : sim ? ", now for the cup" : ""), cup: last.cup == null && list.length === 1 ? "a hole in one!" : "in the cup!", out: "out of bounds", fell: "fell off" }[end.end] || (end.end ? "the simulator stops here, " + end.end : "still moving after 3000 frames");
    const say = (list.length > 1 ? `${took(n)} of rolling, ${((n + WAIT * (list.length - 1)) / FPS).toFixed(1)} s with the shortest waits between shots` : took(n)) + `: ${why}` + (hit && end.end !== "stopped" ? ` · ${hit} enem${hit > 1 ? "ies" : "y"} hit` : "") + (count("warp") ? " · warped" : "") + (hurt ? ` · hurt ${hurt > 1 ? hurt + " times" : "once"}` : "")
      + (end.end === "stopped" ? ` · the ball is at ${squareOf(end.x, end.y)}` : "") + (risk ? " · it crosses the path of a Gordo or lightning, which move on their own clock: this is the shot when they are out of the way" : "");
    $("res").textContent = ""; tell = () => { $("res").textContent = say; }; strokes(list.map((q, k) => [said(q), at[k], at[k + 1]]));     // told when the ball is there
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
    stop(true); if (!path) return; leave(); if (shown >= path.length) shown = 0; playing = true; lastT = performance.now();
    const tick = now => { if (!box.contains(cv)) return stop();
      if (!box.offsetParent) stop();   // the tab was closed
      else { shown = Math.min(path.length, shown + Math.min(0.1, Math.max(0, now - lastT) / 1000) * FPS * $("rate").value); lastT = now; if (shown >= path.length) { stop(true); if (rec) { const r = rec; setTimeout(() => { if (rec === r) { rec = null; r.stop(); draw(); } }, 800); } } else box._hvTimer = requestAnimationFrame(tick); }
      draw(); };
    box._hvTimer = requestAnimationFrame(tick); draw();
  }
  if (SIM) { $("shot").style.display = $("spin").style.display = "flex";
    const lab = () => { $("top").disabled = !$("fly").checked; if ($("top").disabled) $("top").value = 6; $("aimv").textContent = $("aim").value + "°"; $("powv").textContent = $("pow").value; $("sidev").textContent = sideOf(+$("side").value); $("topv").textContent = topOf(+$("top").value); }; lab();
    const see = () => $("wrap").scrollIntoView({ block: "nearest" }), ready = () => $("go").focus({ preventScroll: true });   // see: the shot plays up there; ready: the button pressed is gone or off now
    $("shot").onclick = e => { const b = e.target.closest("[data-nudge], [data-at]"); if (!b) return; if (b.dataset.at) { stop(); shown = +b.dataset.at + 1; see(); return play(); }
      const [k, by] = b.dataset.nudge.split(","), v = +$(k).value + +by; $(k).value = k === "aim" ? (v + 360) % 360 : v; $(k).oninput(); };
    $("aim").oninput = $("pow").oninput = $("fly").onchange = $("side").oninput = $("top").oninput = $("cup").onchange = () => { lab(); if (!playing) draw(); };
    $("pr").onclick = () => { single(); load(); see(); ready(); };
    $("how").onclick = () => { guide = 1; draw(); $("guide").scrollIntoView({ block: "nearest" }); $("gok").focus({ preventScroll: true }); };
    $("gok").onclick = () => { learnt(); ready(); };
    $("gshow").onclick = () => { if (guide === 2) { load(); learnt(); return ready(); } guide = 2; single(); play1(EASY[idx]); see(); };
    $("start").onclick = () => { practice = false; if (guide) learnt(); if (idx > 127) { begin(); return ready(); } GAME = { c: idx >> 3, from: 0, done: [] }; tee(0); if (GAME.sim) $("res").textContent = HINT; $("wrap").scrollIntoView({ block: "start" }); ready(); }; $("rn").onclick = () => { tee(GAME.h + 1); ready(); }; $("rq").onclick = () => { if (GAME.own) { fresh(); cupList(); draw(); return ready(); } if (rounds) return $("start").onclick(); GAME = null; roundBar(); load(); $("start").focus({ preventScroll: true }); }; $("rg").onchange = draw; $("go").onclick = e => { if (guide) learnt(); shoot(e); }; $("clear").onclick = () => { stop(); path = null; last = null; tell = null; $("res").textContent = ""; strokes([]); draw(); };
    $("ace").onchange = () => { const a = ACES[idx][$("ace").value]; if (!a) return; single(); aimAt({ aim: a[0], power: a[1], side: a[2], top: a[3], fly: !!a[4], cup: null }); see(); }; $("clip").onclick = clip;
    play1 = (r, g, w) => { const [a, p, s, t, f] = r[0]; $("aim").value = a; $("pow").value = p; $("side").value = s; $("top").value = t; $("fly").checked = !!f; $("cup").value = ""; lab(); shoot(r, g, w); };
    for (const [k, l] of Object.entries(LISTS)) $(k).onclick = () => { const r = l[idx]; single(); play1(r.s || r, r.s && r, k); see(); }; }
  function aimAt(s) {
    $("aim").value = s.aim; $("pow").value = s.power; $("side").value = s.side; $("top").value = s.top; $("fly").checked = s.fly;
    $("cup").value = s.cup == null ? "" : s.cup; $("aim").oninput(); shoot();
  }
  // every hole in one, by course: a press opens the hole and plays the first one listed for it
  const found = Object.keys(ACES).map(Number); $("aces").style.display = found.length ? "" : "none"; $("aces").firstElementChild.textContent = `Holes in one: ${found.length} holes that go in with a single shot${ROUTES[3] ? ", and the fewest shots found for each course without abilities" : ""}`;
  const fewest = c => { let n = 0; for (let i = c * 8; i < c * 8 + 8; i++) n += (ROUTES[i] || [0]).length; return n; };   // a hole without a route goes in with one shot
  $("acelist").innerHTML = [...new Set([...found, ...Object.keys(ROUTES)].map(i => i >> 3))].sort((a, b) => a - b).map(c => `<span>${COURSE(c)}${ROUTES[3] ? `: ${fewest(c)} shots for all 8 without abilities, ${round(c) && round(c) < fewest(c) ? round(c) + " with, " : ""}gold at ${GOLD[c]}` : ""}</span><span style="display:flex;flex-wrap:wrap;gap:6px">${found.filter(i => i >> 3 === c).map(i => `<button data-ace="${i}">Hole ${i % 8 + 1}</button>`).join("")}</span>`).join("");
  $("acelist").onclick = e => { const i = e.target.dataset && e.target.dataset.ace; if (i == null) return; select(+i); $("ace").value = 0; $("ace").onchange(); $("wrap").scrollIntoView({ block: "start" }); };
  for (let n = 0; n < 9; n++) $("t" + n).onclick = () => flyTo(n);
  $("open").onclick = () => { $("hole").value = near - 1; load(); };
  $("legend").innerHTML = [["#e6e2c4", "ground"], ["#e6c87a", "sand"], ["#4a90e8", "water"], ["#ffd84a", "arrow"], ["#ff9a4a", "dash tile"],
    ["#a8e0a0", "gentle push"], ["#8c8c9c", "conveyor"], ["#ff9ccc", "trampoline"], ["#a09aa8", "spikes"], ["#2ec040", "guard rail"],
    ["#e04ad0", "jump strip"], ["#7fe0e0", "switch"], ["#c8a0ff", "day and night switch (2P)"], ["#ff8a2a", "enemy (label: ability)"], ["#3a3048", "Gordo"],
    ["#ffd23f", "warp"], ["#60d0f0", "rotating tile"], ["#a070e0", "Kracko"], ["#c08040", "Gordo rail"], ["#d0d0d8", "bumper post (a tree in 3D)"], ["#b8b8d8", "water switch"], ["#ffffff", "tee"]]
    .map(([c, n]) => `<span><i style="display:inline-block;width:.9em;height:.9em;border-radius:2px;vertical-align:-1px;background:${c};border:1px solid var(--line)"></i> ${n}</span>`).join("")
    + `<span>The game's view is the first one; ${SIM ? "tap or click to aim, hover over a cell for its codes" : "hover or tap a cell for its codes"}. In 3D: drag to turn, right-drag or two fingers to move and pinch, click it once for the wheel to zoom.</span>`;
  $("part").onchange = () => { mine = null; pickers(); load(); };
  $("course").onchange = $("hole").onchange = $("old").onchange = () => { mix = mine = null; load(); };
  $("zoom").oninput = () => { cancelAnimationFrame(glide); draw(); };   // your hand on it ends a flight
  const turn = k => { rot = (rot + k) % 4; if (v3) v3.cam.yaw -= (k === 1 ? 1 : -1) * Math.PI / 2; $("tip").style.display = "none"; if (!flat) $("cam").checked = false; draw(); };
  $("l").onclick = () => turn(3);
  $("r").onclick = () => turn(1);
  cv.onclick = aimTo; cv.onmousemove = tip; cv.onmouseleave = () => { $("tip").style.display = "none"; };
  $("pp").onclick = () => { if (playing) { stop(); draw(); } else play(); };
  $("bar").oninput = () => { stop(); leave(); shown = +$("bar").value; draw(); };
  $("cam").onchange = $("names").onchange = $("hz").onchange = draw;
  if (v3) { try { v3.simple = $("simple").checked = localStorage.getItem("kdc-hv-simple") === "1"; } catch (e) {}
    $("simple").onchange = () => { v3.simple = $("simple").checked; built = built && [null, null, null, built[3]]; try { localStorage.setItem("kdc-hv-simple", v3.simple ? "1" : "0"); } catch (e) {} draw(); };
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
    c.onpointerup = c.onpointercancel = e => { if (e.type === "pointerup" && moved < 5 && on.size === 1 && (e.button || !aimTo(e))) tip(e); on.delete(e.pointerId); c.style.cursor = "grab"; };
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
  if (D3) {
    const keys = ["psize", "pcol", "pbed", "pbw", "pbd", "pfile", "pby", "mm", "phz", "pbase", "pplate", "marks", "pdet", "pchk", "psign", "psnap", "pgrip", "pkind", "pfit"], start = keys.map(val);
    const put = vals => keys.forEach((k, i) => { if (typeof vals[i] === typeof start[i]) setVal(k, vals[i]); });
    const known = v => { const b = $("pbed"), old = b.value === v[2] ? -1 : [...b.options].findIndex(o => o.value.slice(0, 12) === String(v[2]).slice(0, 12)); if (old >= 0) b.selectedIndex = old; };   // a printer saved under an older name of its row
    const keep = () => { const v = keys.map(val); if (mine) keys.forEach((k, i) => { if (["pbed", "pbw", "pbd", "pfile", "pgrip", "pfit"].includes(k)) mine[i] = v[i]; });   // trying a ready-made print keeps only what is about the printer
      try { localStorage.setItem("kdc-print", JSON.stringify(mine || v)); } catch (e) {} };
    hold = () => { mine = mine || keys.map(val); };
    try { const v = JSON.parse(localStorage.getItem("kdc-print")) || []; put(v); known(v); } catch (e) {}
    $("toprint").onclick = () => { if (opts.print) { location.href = `holes.html#hole=${idx}${hole && hole.parts ? "&all" : oidx !== idx ? `&objects=${oidx}` : ""}&v=${version}`; return; }
      stop(); printing = !printing; $("zoom").value = 1; if (mix) { mix = null; load(); } if (printing && flat && v3) setFlat(false); else { mode(); draw(); } $("wrap").scrollIntoView({ block: "nearest" }); };
    $("popt").onchange = e => { const t = e.target;
      if (t === $("mixc")) return tiles();
      if (t.name === "hv-pwhat") { if (t.value === "mix") return build(picks.length ? picks : [idx]); mix = null; $("hole").value = t.value === "all" ? "all" : was; return load(); }
      if (t.name === "hv-pview") looked = true; else if (hole && (t === $("pby") || t.name === "hv-psize" && t.value === "own")) { const p = print && print.made; if (p) $("mm").value = +($("pby").value === "cell" ? p.k : p.k * longest(hole) + (rimOf() ? 2 * rimOf().t : 0)).toFixed($("pby").value === "cell" ? 2 : 1); }   // the same size, said the other way
      if (t === $("pbw") || t === $("pbd")) [$("pbw").value, $("pbd").value] = bedOf();
      options(true); keep(); draw(); };
    const build = list => { mix = picks = list; try { localStorage.setItem("kdc-mix", JSON.stringify(list)); } catch (e) {} load(); };
    try { const v = JSON.parse(localStorage.getItem("kdc-mix")); if (Array.isArray(v)) picks = v.filter(i => parts.some(p => p[3] === 8 && i >= p[1] && i < p[1] + p[2] * 8)).slice(0, 18); } catch (e) {}
    $("pmix").onclick = e => { const b = e.target.closest("button"); if (!b) return; const list = mix.slice();
      if (b.dataset.pick) { const i = +b.dataset.pick, n = list.indexOf(i); if (n < 0) { if (list.length >= 18) { $("mixn").textContent = "Your course: 18 holes, the most it can have"; return; } list.push(i); } else if (list.length > 1) list.splice(n, 1); else { $("mixn").textContent = "Your course: it needs at least one hole, so add another first"; return; } }
      else { const [n, d] = b.dataset.move.split(",").map(Number); [list[n], list[n + d]] = [list[n + d], list[n]]; }
      build(list); };
    $("preset").onclick = () => { mine = null; put(start); $("ptext").value = ""; $("pshot").checked = looked = false; keep(); draw(); };
    const col = () => kind() === "press" ? 0 : +val("pcol"), file = (p, base) => col() && $("pfile").value === "stls" ? p.pieces.flatMap(q => q.parts.map(r => [`${base}${p.pieces.length > 1 ? "_" + q.name : ""}_${r.name}`.replace(/\W+/g, "_") + ".stl", D3.stl(r.tris, r.name)]))
      : p.pieces.map(q => { const n = `${base}${p.pieces.length > 1 ? "_" + q.name.replace(/\W+/g, "_") : ""}`; return col() ? [n + ".3mf", join(zip(D3.threemf(q, base)))] : [n + ".stl", D3.stl(D3.joined(q), n)]; });
    const join = a => { const out = new Uint8Array(a.reduce((s, b) => s + b.length, 0)); let at = 0; for (const b of a) { out.set(b, at); at += b.length; } return out; };
    const send = (files, name) => { if (files.length === 1) save([files[0][1]], /3mf$/.test(files[0][0]) ? "model/3mf" : "model/stl", name = files[0][0]); else save(zip(files), "application/zip", name += ".zip"); $("psaved").textContent = `Saved ${name}` + (files.length > 1 ? ` with ${files.length} files.` : ".") + (kind() === "press" ? " Print every file as it lies, without supports. Then press the light sheets over the dark squares, and the trees and enemies into their pits." : "") + (kind() === "press" && !files.some(f => /_clips/.test(f[0])) ? "" : col() && $("pfile").value === "stls" ? ` Load the files of one piece together, as one object with several parts, and give each part its filament.${files.some(f => /_clips/.test(f[0])) ? " Then lay the pieces face down and push the clips in, the side that was on the bed first." : ""}` : files.some(f => /_clips/.test(f[0])) ? " Print every file as it lies, without supports. Then lay the pieces face down and push the clips in, the side that was on the bed first." : ` Print ${files.length > 1 ? "them as they lie" : "it as it lies"}, without supports.${kind() === "magnet" ? ` Then glue the magnet ${print && print.made && print.made.bare ? "on the back" : "into the slot underneath"}.` : ""}`); };
    const slug = () => { const o = options(); return `kdc_${(titleOf(idx, !!hole.parts) || "hole_" + idx).replace(/\W+/g, "_").toLowerCase()}${kind() === "hole" ? "" : "_" + kind()}_${Math.round((o.mm || o.cell * longest(hole)) / 10)}cm`; };   // its size, so that two tries can be told apart
    $("stl").onclick = () => { const p = printed(); if (p) send(file(p, slug()), slug() + "_print"); };
    $("set").onclick = () => { try { const o = options(), big = Math.max(...hole.parts.flatMap(p => [p.w, p.d])), k = o.cell || o.mm / big;
      const all = hole.parts.map(q => D3.print(loadCell(q.i), { ...o, cell: k, snap: false, path: null, text: $("psign").checked ? titleOf(q.i) : "" })); D3.slots(all.flatMap(p => p.pieces));
      send(all.flatMap((p, i) => file(p, mix ? `${i + 1}_${titleOf(mix[i]).replace(/\W+/g, "_").toLowerCase()}` : "hole_" + hole.parts[i].n)), slug() + "_set"); }
    catch (e) { $("psaved").textContent = "Can't make this set: " + e.message; } }; }
  if (box._hvTheme) matchMedia("(prefers-color-scheme: light)").removeEventListener("change", box._hvTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", box._hvTheme = draw);   // one per container
  printing = !!(opts.print && D3); if (v3) setFlat(false); pickers(); if (opts.own != null) box.querySelector(".hv-bar").style.display = "none"; else load();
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
  const api = { print(p) {               // one of PRINTS, on the printer picked here
      hold(); select(p.i, p.i, p.all); setVal("pkind", p.kind || "hole"); setVal("psize", p.mm ? "own" : p.size || "m"); if (p.mm) { setVal("pby", "mm"); setVal("mm", p.mm); } setVal("pcol", p.col); $("psign").checked = false; $("ptext").value = ""; looked = false; draw(); },
    save() { $("stl").onclick(); },
    draw,   // again, after the page's colours change
    show(i, oi = i) { if (GAME && opts.own == null) { GAME = null; roundBar(); } hole = loadHole(rom, base, i, oi); idx = i; oidx = oi; hole.pal = look(opts.own != null ? 0 : i); path = null; last = null; tell = null; stop(); $("res").textContent = ""; strokes([]); if (opts.own != null) fresh(); cupList(); mode(); draw(); },   // any table index, pickers left as they are
    get: () => ({ i: idx, oi: oidx, shot: GAME || last && last.route ? null : last, watch: last && last.watch, strokes: GAME && opts.own == null ? GAME.log : last && last.route, all: !!(hole && hole.parts), mix }),
    set({ i, oi = i, shot, watch, strokes: own, all, mix: list }) {   // a hole and, on the US and European carts, a shot to replay
      practice = !!(shot || watch || own && own.length);   // a link to a shot plays that shot, a link to a hole opens a round on it
      if (!select(i, oi, all)) this.show(i, oi);
      if (list && list.length && D3) { if (!opts.print) printing = true; mix = picks = list; load(); }
      if (!SIM || all) return; if (shot) aimAt(shot); else if (LISTS[watch] && LISTS[watch][idx] && oidx === idx) $(watch).onclick(); else if (own && own.length) play1(own);
    },
    play(route) { if (GAME && GAME.own) fresh(); play1(route); },     // a route from the tee
  };
  if (opts.own != null) api.show(opts.own);
  return api;
}
window.HoleView = { mount, PRINTS, KINDS, loadHole, loadCourse, zip, SH, BASE, zAt, terrain, object, isObj, cellTris, decalPolys, RAIL, edgeRails };
})();
