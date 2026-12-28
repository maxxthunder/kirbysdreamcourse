/* HoleWrite: turns a hole design into everything the US or European cart stores for a hole. No DOM, and no game data in here: how the ground is
   drawn is learnt from the holes of the ROM it is given (about two seconds, once per ROM), or comes from docs/js/tiles.json (tools/make_hole.mjs). Plain script like ballsim.js:
   window.HoleWrite in a page, module.exports in Node. Checked by tools/holewrite_check.mjs.

   design = { w, d, S, O, H, E, name }: cells along x and y, then w * d bytes each, row by row (y * w + x): S shape 0-27 (0 no ground), O terrain
     and object codes, H height, E edges (bits 0-3 a rail on the -y, +x, +y, -x side; bit 7 a front cell: drawn over the others, and over a ball
     behind it); name is up to 12 characters. These are the cart's own layers 1-4 (docs/kdc_play.md).

   Without a ROM:
     HoleWrite.pack(bytes), unpack(packed)     the cart's packing; unpack throws where the cart's own unpacker ($809F18) would go wrong
     HoleWrite.header(design)                  the 32-byte header
     HoleWrite.hidden(design)                  layer 10: where a ball beside the ground is hidden behind it
     HoleWrite.validate(design)                [] or plain reasons why the cart could not hold or play it. [] is no promise that the hole can be finished
   With one (a Uint8Array without a copier header):
     book = HoleWrite.learn(rom, skip)         how the cart draws each piece of ground and marking (skip: hole indexes to leave out)
     HoleWrite.validate(design, book)          the same, and a reason for each spot the game has no drawing for
     HoleWrite.build(design, book, near)       { header, layers: layers 1-10 unpacked, packed: the same packed, near, made }; throws what validate says.
                                               near = true: such a spot gets the game's nearest tile, and is listed in near: [cells, what, pixels off]. The hole
                                               plays the same, but it can look broken: show the list, or use the strict mode
                                               made lists the same way tiles no real hole shows like that, put together from the game's to the pixel
     HoleWrite.maps(design, book)              { layers: 5-9, missing: the near list, made }, without the checks
     HoleWrite.read(rom, index), layer(rom, t, index), pointer(rom, t, index)    a hole's design, one unpacked layer, a table entry
   To put it into a ROM: the header anywhere, each packed layer inside one 32 KB bank, a 3-byte pointer to each at
   $88A770 + $300 * (0 header, 1-10 layer) + 3 * index. Tried on the cart: four holes, all layers the same in its memory. */
(function () {
"use strict";
const BASE = 0x88A770, SHEETS = [[0x909E9E, 0], [0x8BDAB1, 0x100]];      // hole tables; the ground's packed tile sheets and their first tile
const off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const REV = Uint8Array.from({ length: 256 }, (_, i) => parseInt(i.toString(2).padStart(8, "0").split("").reverse().join(""), 2));
const words = b => Array.from({ length: b.length >> 1 }, (_, i) => b[2 * i] | b[2 * i + 1] << 8), bytes = w => Uint8Array.from(w.flatMap(v => [v & 255, v >> 8 & 255]));

// ---- the packing: commands of 1-32 (one byte) or 1-1024 (two bytes) units, then their data; copies carry a big-endian offset from the start
function unpack(r, p = 0) {
  const out = [], s = p, bad = m => { throw new Error("packed data: " + m + " at " + (p - s)); };
  for (;;) {
    if (p >= r.length) bad("no end mark");
    const c = r[p]; let cmd = c >> 5, n = (c & 31) + 1, q = p + 1;
    if (c === 0xFF) return Object.assign(Uint8Array.from(out), { size: q - s });
    if (cmd === 7) { cmd = c >> 2 & 7; n = ((c & 3) << 8 | r[q++]) + 1; if (cmd === 7) bad("command 7"); }
    if (cmd === 0) for (let i = 0; i < n; i++) out.push(r[q++]);
    else if (cmd === 1) { for (let i = 0; i < n; i++) out.push(r[q]); q++; }
    else if (cmd === 2) { for (let i = 0; i < n; i++) out.push(r[q], r[q + 1]); q += 2; }
    else if (cmd === 3) { for (let i = 0; i < n; i++) out.push(r[q] + i & 255); q++; }
    else { const o = r[q] << 8 | r[q + 1]; q += 2;
      for (let i = 0; i < n; i++) { const a = cmd === 6 ? o - i : o + i; if (a < 0 || a >= out.length) bad("a copy from outside what is written"); out.push(cmd === 5 ? REV[out[a]] : out[a]); } }
    if (out.length > 0x10000) bad("more than 64 KB"); p = q;
  }
}
function pack(d) {
  const N = d.length, cost = new Uint32Array(N + 1), pick = new Array(N), at = new Map(), key = (a, b, c) => a | b << 8 | c << 16;
  if (N > 0x10000) throw new Error("more than 64 KB");
  const copies = new Array(N);                                             // the longest copy of each kind from what comes before each byte
  for (let i = 0; i < N; i++) {
    const best = copies[i] = [];
    if (i + 2 < N) [[4, key(d[i], d[i + 1], d[i + 2]), 0], [5, key(REV[d[i]], REV[d[i + 1]], REV[d[i + 2]]), 0], [6, key(d[i + 2], d[i + 1], d[i]), 2]].forEach(([cmd, k, add]) => {
      const l = at.get(k) || []; let n = 0, from = 0;
      for (let j = l.length - 1, tries = 0; j >= 0 && tries < 400 && n < 1024 && i + n < N; j--, tries++) {   // ponytail: the 400 latest places; raise it for a last few bytes
        const o = l[j] + add; let m = 0; if (cmd === 6 ? o < n || d[o - n] !== d[i + n] : (cmd === 5 ? REV[d[o + n]] : d[o + n]) !== d[i + n]) continue;   // cannot be longer
        if (cmd === 6) while (m < 1024 && i + m < N && m <= o && d[o - m] === d[i + m]) m++;
        else if (cmd === 5) while (m < 1024 && i + m < N && REV[d[o + m]] === d[i + m]) m++;
        else while (m < 1024 && i + m < N && d[o + m] === d[i + m]) m++;
        if (m > n) { n = m; from = o; }
      }
      if (n > 2) best.push([cmd, n, from]);
    });
    if (i > 1) { const k = key(d[i - 2], d[i - 1], d[i]), l = at.get(k); if (l) l.push(i - 2); else at.set(k, [i - 2]); }
  }
  for (let i = N - 1; i >= 0; i--) {                                       // cheapest way to the end from each byte
    let c = Infinity, b;
    const use = (cmd, n, data, len, from) => { const v = (n > 32 ? 2 : 1) + data + cost[i + len]; if (v < c) { c = v; b = [cmd, n, len, from]; } };
    const both = (cmd, n, data, step, from) => { use(cmd, n, data, n * step, from); if (n > 32) use(cmd, 32, data, 32 * step, from); };
    for (let n = 1; n <= 1024 && i + n <= N && n < c; n++) use(0, n, n, n);
    const run = f => { let n = 1; while (n < 1024 && f(n)) n++; return n; };
    both(1, run(n => i + n < N && d[i + n] === d[i]), 1, 1); both(3, run(n => i + n < N && d[i + n] === (d[i] + n & 255)), 1, 1);
    if (i + 1 < N) both(2, run(n => i + 2 * n + 1 < N && d[i + 2 * n] === d[i] && d[i + 2 * n + 1] === d[i + 1]), 2, 2);
    for (const [cmd, n, from] of copies[i]) both(cmd, n, 2, 1, from);
    cost[i] = c; pick[i] = b;
  }
  const out = [];
  for (let i = 0; i < N;) { const [cmd, n, len, from] = pick[i];
    if (n > 32) out.push(0xE0 | cmd << 2 | n - 1 >> 8, n - 1 & 255); else out.push(cmd << 5 | n - 1);
    if (cmd === 0) for (let j = 0; j < n; j++) out.push(d[i + j]); else if (cmd === 2) out.push(d[i], d[i + 1]); else if (cmd < 4) out.push(d[i]); else out.push(from >> 8, from & 255);
    i += len; }
  return Uint8Array.from([...out, 0xFF]);
}

// ---- the picture's geometry: a cell is a diamond 64 x 32 pixels, a height step 16; +x runs down-right, +y up-right; walls go down to height -1
// heights of a shape's corners (x, y) (x+1, y) (x, y+1) (x+1, y+1) against the cell's height, as in holeview.js
const SH = [0, [0, 0, 0, 0], [-1, -1, -1, -1], [0, 0, 0, 0], [-1, -1, 0, 0], [0, -1, 0, -1], [0, 0, -1, -1], [-1, 0, -1, 0], [0, -1, 0, 0], [0, 0, 0, -1], [0, 0, -1, 0], [-1, 0, 0, 0],
  [-1, -1, 0, -1], [0, -1, -1, -1], [-1, 0, -1, -1], [-1, -1, -1, 0], [0, -1, 0, 0], [0, 0, 0, -1], [0, 0, -1, 0], [-1, 0, 0, 0], [-1, -1, 0, -1], [0, -1, -1, -1], [-1, 0, -1, -1], [-1, -1, -1, 0],
  [0, -1, 1, 0], [1, 0, 0, -1], [0, 1, -1, 0], [-1, 0, 0, 1]];
const px = (x, x0, y0, x1, y1) => Math.ceil(y0 + (y1 - y0) * (x + .5 - x0) / (x1 - x0) - .5);
const TOP = SH.map(c => c && Array.from({ length: 64 }, (_, x) => { const l = -16 * c[0], b = 16 - 16 * c[1], t = -16 - 16 * c[2], r = -16 * c[3];   // each pixel column's top and end, from the left corner
  return x < 32 ? [px(x, 0, l, 32, t), px(x, 0, l, 32, b)] : [px(x, 32, t, 64, r), px(x, 32, b, 64, r)]; }));
const FOOT = Array.from({ length: 64 }, (_, x) => x < 32 ? px(x, 0, 0, 32, 16) : px(x, 32, 16, 64, 0));
// the tiles near a shape's top: [column, row, which edges run through it (as E's bits), the top's own pixels in it or "" for none]
const NEAR = SH.map((c, s) => { const o = [], sp = TOP[s]; if (c) for (let dr = -5; dr < 5; dr++) for (let dc = -1; dc < 9; dc++) {
  let near = 0, own = "", any = 0, e = 0;
  for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const X = dc * 8 + x, Y = dr * 8 + y, on = X >= 0 && X < 64 && Y >= sp[X][0] && Y < sp[X][1]; near |= on; if (x >= 0 && x < 8 && y >= 0 && y < 8) { own += on ? 1 : 0; any |= on; } }
  const P = [[0, -16 * c[0]], [32, 16 - 16 * c[1]], [32, -16 - 16 * c[2]], [64, -16 * c[3]]];
  [[0, 1], [1, 3], [2, 3], [0, 2]].forEach(([a, b], i) => { for (let x = P[a][0]; x <= P[b][0]; x++) { const y = P[a][1] + (P[b][1] - P[a][1]) * (x - P[a][0]) / 32; if (x >= dc * 8 && x <= dc * 8 + 8 && y >= dr * 8 && y <= dr * 8 + 8) { e |= 1 << i; break; } } });
  if (near) o.push([dc, dr, e, any ? own : ""]); } return o; });
const EDGE = NEAR.map(l => new Map(l.map(([dc, dr, e]) => [dc + "," + dr, e])));

function size({ w, d, S, H }) {                                             // the row of (0, 0)'s left corner at height 1 (less for each step up), rows, columns
  let up = 0; for (let k = 0; k < w * d; k++) if (S[k]) up = Math.max(up, H[k] + (k / w | 0) - k % w - d + 1);
  const zero = 2 * d + 5 + 2 * up; return { zero, rows: zero + 2 * w + 4, cols: 4 * (w + d) };
}
function paint({ w, d, S, H }, front, z) {                                  // which face each pixel shows: 0 nothing, else 1 + cell * 3 + (0 top, 1 left wall, 2 right wall)
  const W = z.cols * 8, buf = new Int32Array(W * z.rows * 8);
  for (let q = 1 - d; q < w; q++) for (let x = Math.max(0, q); x < w && x - q < d; x++) {   // back to front
    const y = x - q, k = y * w + x, s = S[k]; if (!s || !front(k)) continue;
    const X0 = 32 * (x + y), Y0 = z.zero * 8 - 16 + 16 * q - 16 * H[k], foot = z.zero * 8 + 16 * q;
    for (let i = 0; i < 64; i++) { const [a, b] = TOP[s][i]; let p = (Y0 + a) * W + X0 + i, Y = Y0 + a;
      for (; Y < Y0 + b; Y++, p += W) buf[p] = k * 3 + 1;
      for (const f = k * 3 + (i < 32 ? 2 : 3), end = foot + FOOT[i]; Y < end; Y++, p += W) buf[p] = f; }
  }
  return buf;
}
// tile -> { key, parts, mask, cells }: what the ground shows in it. A part is a piece of a face named by the place in its cell, so equal keys look alike
function ground({ w, S, H, E }, z, buf) {
  const W = z.cols * 8, out = new Map();
  for (let r = 0; r < z.rows; r++) for (let c = 0; c < z.cols; c++) {
    const ids = [], mask = new Uint8Array(64); let any = 0;
    for (let y = 0, i = 0; y < 8; y++) for (let x = 0, p = (r * 8 + y) * W + c * 8; x < 8; x++, i++, p++) { const v = buf[p]; let n = ids.indexOf(v); if (n < 0) { n = ids.length; ids.push(v); } mask[i] = n; any |= v; }
    if (!any) continue;
    const parts = ids.map(v => { if (!v) return "-";
      const k = (v - 1) / 3 | 0, f = (v - 1) % 3, x = k % w, y = k / w | 0, dc = c - 4 * (x + y), top = z.zero - 2 + 2 * (x - y) - 2 * H[k], dr = r - top;
      if (!f) { const e = E[k] & EDGE[S[k]].get(dc + "," + dr); return "T" + S[k] + "," + dc + "," + dr + (e ? "." + e : ""); }
      const a = 8 * dr - Math.min(TOP[S[k]][8 * dc][1], TOP[S[k]][8 * dc + 7][1]), b = 8 * (z.zero + 2 * (x - y) - r) + 16 - Math.abs(dc * 8 - 28) / 2;   // from the wall's top and to its foot
      return "LR"[f - 1] + dc + (r & 1 ^ z.zero & 1) + (a < 16 ? "^" + a : "") + (b < 16 ? "_" + b : "") + (S[k] === 9 && a < 16 ? "s9" : S[k] === 22 && dr === 4 ? "s22" : ""); });   // two shapes start their walls differently
    out.set(r * z.cols + c, { key: parts.join("|"), parts, mask, cells: [...new Set(ids.filter(v => v).map(v => (v - 1) / 3 | 0))] });
  }
  return out;
}
// codes with a marking in the tile maps; the tee, bumpers and everything that moves are sprites
const marks = c => c === 4 || c === 5 || c >= 0x10 && c < 0x1E || c >= 0x20 && c < 0x25 || c >= 0x28 && c < 0x2E || c >= 0x30 && c < 0x3C || c >= 0x58 && c < 0x7C || c >= 0xB0 && c < 0xBA || c >= 0xC0 && c < 0xC4;
const SPIKES = [[0, 1], [1, 1], [6, 1], [7, 1], [2, 2], [3, 2], [4, 2], [5, 2]].map(([a, b]) => [a, b, a < 3 ? 1 : a > 4 ? 2 : 3, ""]);   // spikes also reach below their cell
function markings({ w, d, S, O, H }, z, buf, front) {                        // tile -> { items, cells }: the markings that reach it, back to front
  const W = z.cols * 8, out = new Map();
  for (let k = 0; k < w * d; k++) { const code = O[k]; if (!S[k] || !marks(code) || !front(k)) continue;
    const x = k % w, y = k / w | 0, same = (a, b) => a >= 0 && b >= 0 && a < w && b < d && O[b * w + a] === 5 && S[b * w + a] === 1 && H[b * w + a] === H[k];
    const joined = code !== 5 ? 0 : same(x, y - 1) | same(x + 1, y) << 1 | same(x, y + 1) << 2 | same(x - 1, y) << 3;   // spikes run on over these edges
    for (const [dc, dr, e, own] of code === 5 ? NEAR[S[k]].concat(SPIKES) : NEAR[S[k]]) {
      const c = dc + 4 * (x + y), r = dr + z.zero - 2 + 2 * (x - y) - 2 * H[k]; if (c < 0 || r < 0 || c >= z.cols || r >= z.rows) continue;
      let seen = ""; if (own) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) seen += buf[(r * 8 + j) * W + c * 8 + i] === k * 3 + 1 ? 1 : 0; if (!seen.includes("1")) continue; }
      const t = r * z.cols + c, q = out.get(t) || { items: [], cells: [] }; out.set(t, q);
      if (q.cells.includes(k)) continue;
      q.items.push({ depth: x - y, n: code.toString(16) + "s" + S[k] + "@" + dc + "," + dr + (joined & e ? "+" + (joined & e) : "") + (seen === own ? "" : "!" + seen) }); q.cells.push(k); } }
  for (const e of out.values()) { e.items.sort((a, b) => a.depth - b.depth || (a.n < b.n ? -1 : 1)); e.items = e.items.map(a => a.n); }
  return out;
}

// ---- the cart's holes
function pointer(rom, layer, i) { const p = off(BASE + layer * 0x300 + i * 3); return rom[p] | rom[p + 1] << 8 | rom[p + 2] << 16; }
const layer = (rom, t, i) => unpack(rom, off(pointer(rom, t, i)));
function read(rom, i) {
  const h = off(pointer(rom, 0, i)), [, w, d] = words(rom.subarray(h, h + 6)), [S, O, H, E] = [1, 2, 3, 4].map(t => layer(rom, t, i));
  return { w, d, S, O, H, E, name: String.fromCharCode(...rom.subarray(h + 16, h + 28)).trim() };
}
const LEARN = [[0, 64], [128, 180], [184, 185]].flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i));   // the others share these layers
const SEEN = new WeakMap();                                                // rom -> what each hole shows, so that learning again with others left out is quick
function study(rom, i) {
  const D = read(rom, i), z = size(D), [s, e, p, a, b] = [5, 6, 7, 8, 9].map(t => words(layer(rom, t, i))), out = { ground: [], marks: [] }, some = D.E.some(v => v & 128);
  const word = (m, t) => { const r = t / z.cols | 0, c = t % z.cols; return s[r] === e[r] || c < s[r] || c > e[r] ? 0 : m[p[r] + c - s[r]]; };
  for (const f of some ? [0, 1] : [0]) { const own = k => D.E[k] >> 7 === f, buf = paint(D, own, z), front = !f && some && ground(D, z, paint(D, k => D.E[k] & 128, z));
    // the ground is in one map (cells in front: the second, others: the first), its markings in the other
    for (const [t, q] of ground(D, z, buf)) { const v = word(f ? b : a, t); if (v && (v >> 13 & 1) === f) out.ground.push([q.key, v & 0xDFFF, q]); }
    for (const [t, q] of markings(D, z, buf, own)) if (!front || !front.has(t)) { const v = word(f ? a : b, t); out.marks.push([q.items.join(" "), v & 0x2000 ? v : 0]); } }
  return out;
}
function learn(rom, skip = []) {
  let base = SEEN.get(rom);
  if (!base) {
    const tiles = [], px = new Map(), sheet = new Map(); for (const [a, first] of SHEETS) { const b = unpack(rom, off(a)); for (let t = 0; t * 32 < b.length; t++) tiles[first + t] = b.subarray(t * 32, t * 32 + 32); }
    tiles.forEach((b, t) => { for (const f of [0xC000, 0x8000, 0x4000, 0]) { let s = "";   // a tile's 64 colours as letters, a = see-through
      for (let i = 0; i < 64; i++) { const x = f & 0x4000 ? i & 7 : 7 - (i & 7), y = 2 * (f & 0x8000 ? 7 - (i >> 3) : i >> 3); s += String.fromCharCode(97 + (b[y] >> x & 1 | (b[y + 1] >> x & 1) << 1 | (b[y + 16] >> x & 1) << 2 | (b[y + 17] >> x & 1) << 3)); }
      px.set(t | f, s); for (let p = 0; p < 8; p++) sheet.set(p + s, p << 10 | t | f); } });
    SEEN.set(rom, base = { px, sheet, holes: LEARN.map(i => [i, study(rom, i)]) });
  }
  const G = new Map(), M = new Map(), looks = new Map(), note = (m, k, v) => { let e = m.get(k); if (!e) m.set(k, e = new Map()); e.set(v, (e.get(v) || 0) + 1); };
  for (const [i, o] of base.holes) if (!skip.includes(i)) { for (const [k, v, q] of o.ground) { note(G, k, v); looks.set(k, q); } for (const [k, v] of o.marks) note(M, k, v); }
  const top = e => [...e].sort((x, y) => y[1] - x[1])[0][0], most = m => new Map([...m].map(([k, e]) => [k, top(e)]));
  // ground, marks: what is drawn in a tile -> its word; parts: palette + part -> its pixels; sheet: palette + pixels -> word; px: word -> pixels
  const book = { ground: most(G), marks: most(M), parts: new Map(), sheet: new Map(base.sheet), px: v => base.px.get(v & 0xC3FF) };
  for (const m of [book.marks, book.ground]) for (const v of m.values()) if (v && book.px(v)) book.sheet.set((v >> 10 & 7) + book.px(v), v & 0xDFFF);   // of equal tiles, the one the cart uses
  const vote = (n, i, c) => { let a = book.parts.get(n); if (!a) book.parts.set(n, a = Array.from({ length: 64 }, () => new Map())); a[i].set(c, (a[i].get(c) || 0) + 1); };
  for (const [k, q] of looks) { const v = book.ground.get(k), s = book.px(v); if (s) for (let i = 0; i < 64; i++) vote((v >> 10 & 7) + q.parts[q.mask[i]], i, s[i]); }
  for (const [k, v] of book.marks) { const s = v && book.px(v); if (s) for (const n of k.split(" ")) { const [name, seen = inside(n)] = n.split("!"); for (let i = 0; i < 64; i++) if (seen[i] === "1") vote((v >> 10 & 7) + name, i, s[i]); } }
  for (const [n, a] of book.parts) book.parts.set(n, a.map(e => e.size ? top(e) : ""));
  return book;
}
const OWN = NEAR.map(l => new Map(l.map(([dc, dr, , own]) => [dc + "," + dr, own]))), inside = n => { const [, s, at] = n.match(/s(\d+)@([-\d]+,[-\d]+)/); return OWN[s].get(at) || ""; };   // a marking's own pixels in a tile, by its name
// the sheet's tile for 64 colours ("" = any) in a palette: [word, pixels it is off by]
function nearest(book, p, px) {
  const s = p + px.join(""); if (s.length === 65 && book.sheet.has(s)) return [book.sheet.get(s), 0];
  let v = 0, off = 999; for (const [t, w] of book.sheet) if (t[0] === p) { let n = 0; for (let i = 0; i < 64 && n < off; i++) if (px[i] && t[i + 1] !== px[i]) n += px[i] === "a" || t[i + 1] === "a" ? 2 : 1; if (n < off) { off = n; v = w; } }   // a hole in the ground is worse than a wrong shade
  return [v, Math.max(off, 1)];
}
// a tile the holes do not show is put together pixel by pixel from its parts, in the palette that knows most of them: [word, pixels it is off by, -1 = as in a real hole]
function drawn(book, q) {
  const v = book.ground.get(q.key); if (v !== undefined) return [v, -1];
  let best, known = -1; for (const p of "732") { const px = Array.from(q.mask, (m, i) => { const n = q.parts[m], a = book.parts.get(p + n) || book.parts.get(p + n.split(".")[0]); return n === "-" ? "a" : a ? a[i] : ""; }), n = px.filter(c => c).length; if (n > known) { known = n; best = [p, px]; } }
  return nearest(book, ...best);
}
function marked(book, items) {                                              // the same for markings, one over the other, each without what is hidden of it (word 0: none)
  for (const l of [items, items.filter(n => book.marks.get(n) !== 0)]) { const v = l.length ? book.marks.get(l.join(" ")) : 0; if (v !== undefined) return [v, l === items ? -1 : 0]; }   // as it is, or without those that draw nothing there
  const px = new Array(64).fill("a"); let pal = "", lost = 0;
  for (const n of items) { const [name, seen] = n.split("!"), v = book.marks.has(n) ? book.marks.get(n) : book.marks.get(name); if (v === 0) continue;
    const p = v ? String(v >> 10 & 7) : [..."01234567"].find(p => book.parts.has(p + name)), a = v ? book.px(v) : p && book.parts.get(p + name); if (!a || pal && pal !== p) { lost += 64; continue; } pal = p;
    for (let i = 0; i < 64; i++) if (a[i] && a[i] !== "a" && !(seen && seen[i] === "0")) px[i] = a[i]; }
  if (px.every(c => c === "a")) return [0, lost];
  const [v, off] = nearest(book, pal, px); return [v | 0x2000, off + lost];
}

// ---- the layers
function header(D) {
  const z = size(D), name = [...(D.name || "HOLE").slice(0, 12).padEnd(12)].map(c => c.charCodeAt(0) & 127);
  return Uint8Array.from([...bytes([D.w * D.d, D.w, D.d, z.cols * z.rows & 0xFFFF, z.cols, z.rows, 0, z.zero * 8]), ...name, 0, 0, 0, 0]);
}
function hidden({ w, d, S, E }) {
  const at = [], list = [];
  for (let k = 0; k < w + d; k++) { const l = [], last = [-1, -1]; let gap = false;   // one half-cell wide column of the picture, back to front
    for (let x = Math.max(0, k - d); x < w && x <= k; x++) for (const right of [0, 1]) { const y = k - right - x, c = y * w + x; if (y < 0 || y >= d) continue;
      if (!S[c]) { gap = true; continue; }
      if (gap && (y || right || last[0] + last[1] > -2)) l.push(Math.max(0, k - d, last[right]), x + right, E[c] & 128 ? 2 : 1, c & 255, c >> 8);   // hidden from the last ground on this diagonal
      gap = false; last[right] = x + right; }
    at.push(l.length ? 2 * (w + d) + list.length : 0xFFFF); if (l.length) list.push(l.length / 5, ...l); }
  return Uint8Array.from([...bytes(at), ...list, 0x75, 0x6A, 0x61]);
}
function maps(D, book) {                                                    // layers 5-9, and where the game has no drawing and its nearest tile is used, or a tile is put together: [cells, what, pixels off, layer, tile]
  const z = size(D), n = z.cols * z.rows, a = new Uint16Array(n), b = new Uint16Array(n), on = new Uint8Array(n), missing = [], made = [], note = (q, what, off, layer, t) => { if (off >= 0) (off ? missing : made).push([q.cells, what, off, layer, t]); };
  for (const f of [0, 1]) { const own = k => D.E[k] >> 7 === f; if (f && !D.E.some(v => v & 128)) continue;
    const buf = paint(D, own, z), over = [];
    for (const [t, q] of markings(D, z, buf, own)) { const [v, off] = marked(book, q.items); note(q, "marking", off, 9 - f, t); if (v) over.push([t, v]); }
    if (!f) for (const [t, v] of over) { b[t] = v; on[t] = 1; }
    for (const [t, q] of ground(D, z, buf)) { const [v, off] = drawn(book, q); note(q, "ground", off, 8 + f, t); (f ? b : a)[t] = v | f << 13; on[t] = 1; }
    if (f) for (const [t, v] of over) { a[t] = v; on[t] = 1; } }
  const s = [], e = [], p = [], A = [], B = [];
  for (let r = 0; r < z.rows; r++) { const l = on.subarray(r * z.cols, (r + 1) * z.cols), i = l.indexOf(1), j = l.lastIndexOf(1);
    s.push(i & 0xFFFF); e.push(j & 0xFFFF); p.push(A.length); if (i >= 0) for (let c = r * z.cols + i; c <= r * z.cols + j; c++) { A.push(a[c]); B.push(b[c]); } }
  return { layers: [s, e, p, A, B].map(bytes), missing, made };
}
// codes that change nothing: plain ground to both terrain tables ($818136, $818451), no object ($82BDBC), no code of the loader's looks for them
const IDLE = new Set("01 03 06 07 09 0A 0B 0E 0F 1E 1F 25 26 27 2E 2F 3C 3D 3E 3F 53 54 55 56 5E 5F 7C 7D 7E 7F A3 A4 A5 A6 A7 A8 A9 AA AB AF".split(" ").map(c => parseInt(c, 16)));
// codes that work, but that no hole of the game has: there is no knowing how it would have drawn them, and they would not be seen
const UNSEEN = new Set([0x35, 0x39, 0x3B, 0x59, 0x72, 0x73, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x7B, 0xB9]);
// The cart has 64 places for all that moves or glows, and once the last is taken it looks for a free one for ever ($80DFE4): the hole freezes. A big
// Kracko, AD or AE, takes 9 (the bolt it throws is eight), an AC, enemy, Gordo or bumper 1, and so does each of these that a hole has at all:
const GLOWS = [[0x18, 0x1B, 0xB0, 0xB9], [0x30, 0x3B, 0x60, 0x6F], [0x58, 0x59], [0x5A, 0x5B], [0x5C, 0x5D], [0x70, 0x71], [0x74, 0x75]];   // $82BD29, $82BCD7, $82BC59, $82BBAE
// PLACES is what a hole may take. In play the game itself took up to 19 more, tried with every ability and with two players; the most of a real hole is
// 27, holes of 40 did not freeze (57 taken at the most), and one of 32 was played to the cup. After a hole in one it takes 36 for letters and fireworks,
// but no bolt is thrown then: at most 14 things and 7 of the list above are left, 57 in all
const PLACES = 32, places = O => O.reduce((n, c) => n + (c === 0xAD || c === 0xAE ? 9 : thing(c)), 0) + GLOWS.filter(g => O.some(c => c >= g[0] && c <= g[1] || c >= g[2] && c <= g[3])).length;
const enemy = c => c >= 0x40 && c < 0x53 || c === 0x57, thing = c => +(enemy(c) || c === 2 || c >= 0x80 && c < 0x98 || c >= 0xAC && c < 0xAF);
function validate(D, book, near) {
  const { w, d, S, O, H, E } = D, n = w * d, out = [], cell = k => `cell ${k % w}, ${k / w | 0}`;
  if (!(Number.isInteger(w) && Number.isInteger(d) && w > 0 && d > 0 && w < 128 && d < 128)) return ["the size has to be whole cells, 1 to 127 each way"];
  if (n > 0x800) return [`${n} cells: the cart holds 2,048`];
  for (const [k, l] of [["S", S], ["O", O], ["H", H], ["E", E]]) if (!l || l.length !== n) return [`layer ${k} has to have ${n} bytes`];
  for (const [k, l] of [["S", S], ["O", O], ["H", H], ["E", E]]) for (let i = 0; i < n; i++) if (!Number.isInteger(l[i]) || l[i] < 0 || l[i] > 255) out.push(`${cell(i)}: layer ${k} has ${typeof l[i] === "string" ? `"${l[i]}"` : l[i]} there, it has to be a whole number from 0 to 255`);
  if (out.length) return out;
  if (!S.some(s => s)) return ["there is no ground"];
  let tees = 0, foes = 0, things = 0; const warps = {}, kinds = new Set();
  for (let k = 0; k < n; k++) { const c = O[k];
    if (S[k] > 27) out.push(`${cell(k)}: there is no shape ${S[k]}`);
    if (S[k] === 3) out.push(`${cell(k)}: the ball never comes to rest in a dimple (shape 3), and no hole of the game has one`);
    if (c && !S[k]) out.push(`${cell(k)}: something stands where there is no ground`);
    if (S[k] && H[k] > 15) out.push(`${cell(k)}: too high (the highest ground in the game is 15)`);
    if (c === 0x60 || c === 0x62 || c === 0x63) out.push(`${cell(k)}: this water code freezes the game`);
    if (c >= 0xBA || c === 8 || c === 0xD) out.push(`${cell(k)}: code ${c.toString(16).toUpperCase()} is not for a normal hole`);
    if (IDLE.has(c)) out.push(`${cell(k)}: code ${c.toString(16).toUpperCase()} does nothing`);
    if (UNSEEN.has(c)) out.push(`${cell(k)}: code ${c.toString(16).toUpperCase()} works, but no hole of the game has it, so there is no drawing for it and it would not be seen`);
    tees += c === 0x0C; const foe = enemy(c); foes += foe; if (foe) kinds.add(c > 0x4F && c < 0x53 ? c - 3 : c); things += thing(c);
    if (foe && ![1, 4, 5].includes(S[k])) out.push(`${cell(k)}: an enemy has to stand on flat ground or on a straight slope along y or x (shape 1, 4 or 5): as the last one it turns into the cup, and the cart has none for shape ${S[k]}`);   // $828D4E; from 6 up it freezes ($828BCB)
    if (c >= 0xB0 && c < 0xBA) { const g = c < 0xB4 ? "0 to 3" : c < 0xB8 ? "4 to 7" : c - 0xB0; warps[g] = (warps[g] || 0) + 1; } }
  if (tees !== 1) out.push(`a hole needs one tee, this has ${tees}`);
  if (foes < 2) out.push("a hole needs two enemies: the last one left turns into the cup when the one before it is hit");   // $828AC4: with a single one no cup comes
  if (kinds.size > 8) out.push(`${kinds.size} kinds of enemy: the cart has room for the pictures of 8 and freezes at the ninth`);   // $82B745; 50-52 look like 4D-4F
  if (things > 14) out.push(`${things} enemies, Gordos, Krackos and bumpers: the most any hole of the game has is 14`);   // more loaded on the cart, but was not played
  if (places([...O]) > PLACES) out.push(`too much moves at once: ${places([...O])} of the cart's 64 places for moving things, and it freezes when they run out; a hole can have ${PLACES} (a Kracko that throws lightning, AD or AE, takes 9)`);
  if (O.some(c => c >= 0x30 && c < 0x3C) && O.some(c => c >= 0x60 && c < 0x70)) out.push("conveyors and water in one hole: the cart has the pictures of only one of them in video memory and draws the water as rubbish");   // $82BCD7
  for (const c in warps) if (warps[c] !== 2) out.push(`the warps ${c} have ${warps[c]} ends: it has to be two`);
  if (out.length) return out;
  const z = size(D); if (z.rows > 1024) return [`${z.rows} rows of picture: the cart holds 1,024`];
  if (hidden(D).length > 0x800) out.push("too many gaps in the ground for the cart's list of hiding places");
  if (book) { const { layers, missing } = maps(D, book), said = new Set(); if (layers[3].length > 0x6800) out.push(`the picture is ${layers[3].length / 2} tiles, the cart holds 13,312`);
    if (!near) for (const [c, what] of missing) { const m = c.map(k => `${cell(k)} (shape ${S[k]}${what === "marking" ? ", code " + O[k].toString(16).toUpperCase() : E[k] & 15 ? ", rails " + (E[k] & 15) : ""})`).join(" with "); if (!said.has(m)) { said.add(m); out.push(`the game has no drawing for the ${what} of ${m}`); } } }
  return out;
}
function build(D, book, near) {
  const bad = validate(D, book, near); if (bad.length) throw new Error(bad.join("; "));
  const m = maps(D, book), layers = [D.S, D.O, D.H, D.E].map(l => Uint8Array.from(l)).concat(m.layers, [hidden(D)]);
  return { header: header(D), layers, packed: layers.map(pack), near: m.missing, made: m.made };
}

const api = { pack, unpack, header, hidden, maps, validate, build, learn, read, layer, pointer };
if (typeof module !== "undefined" && module.exports) module.exports = api; else window.HoleWrite = api;
})();
