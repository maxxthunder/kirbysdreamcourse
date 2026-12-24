/* BallSim: Kirby's Dream Course ball physics, ported instruction by instruction from the US cart's ball update
   ($81801C, called once a frame per ball by $82C056), its terrain handlers (landing table $818136, rolling table
   $818451) and its launch ($81C2E9 power, $81C1D5 spin, $81BA0B velocity, $81AA17 the rest). Integer math only,
   with the routines' own shifts, carries and truncation. No DOM and no tables of its own: they are read from
   the ROM given at run time (the page gives docs/js/holes.bin, laid out as one, or the player's ROM). Plain script: window.BallSim in a page, module.exports in Node.

   const sim = BallSim.create(rom, version, holeIndex, opts)
       rom: Uint8Array without copier header; version "us" or "eu" (same code and tables; "eu" runs the same passes at
       50 Hz); holeIndex as HoleView (course * 8 + hole). opts (all optional):
         cup: cell index   start with the cup ($08) there, as after earlier strokes; without it the last enemy left
                           turns into the cup during the shot, as $828B5C does it
         friction: [i, w]  $6A72/$DA3A left from before the shot (default [0, $C00]; [2, $7B0] after a slope)
   sim.launch({ aim, power, spin, fly })
       aim 0-359 degrees ($D9B4, 0 = +x, 90 = +y); power = gauge step 1-63 ($6B3A, tables $88A670 / $88A6F0);
       spin = [side, top] 0-12 each, 6 = none ($6B50, $6B52; at the tee top spin moves only on a fly shot); fly = true for a fly shot (elevation $D9B6 = 60).
       The ball starts on the tee cell's middle (the first cell with code $0C).
   sim.reset()               the hole as create() left it, ready for another launch()
   sim.foes: Set of the cells whose enemy is still there; sim.width: cells in a row
   const s = sim.step()      one physics pass = one video frame, then the frame's own checks ($81A2FE, $81A518,
                             $81A5CD)
   const path = sim.run(max) passes until an end (default 3000); the last state carries the end, and launch() throws
                             for a hole with no tee or power outside 1-63 / spin outside 0-12
   s = { pass, x, y, z, vx, vy, vz, air, cell, shape, code, hits, end }
       x/y/z in cells and height units as floats (whole + fraction / 65536); v* raw (1/65536 a pass); air 1 = in the
       air; hits = sim.events.length. end: null while moving, or
         "stopped"  30 passes at rest ($81A5CD), as the cart ends the shot
         "cup"      in the cup ($82AEC1)
         "out"      out of bounds: below height 0 ($81A518); the cart lets the ball fall on and takes it back
         "fell"     below -17 ($8189AA)
         "not simulated: ..."  the next pass needs something this port does not cover; the state returned is the last
                    one the cart would also have (that pass is not applied)
   sim.events: { pass, enemy | opens | cup | warp | spikes | gordo | kracko | water | drained | skip | bounce | switch |
       moving: cell } as they happen (warp also has `to`, the exit's cell; opens = the last enemy's cell became the cup).
       An enemy hit does not change the ball (the enemy's ability only goes to $D9C4). Spikes, Gordos and Kracko hurt
       Kirby ($82DB9A sets the state) and throw the ball; the tomato it costs is not counted.
       "moving": the ball crossed the lane of a rail Gordo, a bobbing one or Kracko's lightning. Those run on their own
       clock from before the shot, so the port plays the shot as if they were elsewhere.
   sim.ram: the 128 KiB work RAM image the port works on, at the game's own addresses (for debugging);
   sim.setBlock(bytes, at), sim.pass(), sim.frameEnd(), sim.state(): used by tools/ballsim_check.mjs.
   BallSim.covered = { shapes, terrain }: codes matched pass for pass against Mesen traces (tools/tests/bs_traces).
   BallSim.notSimulated = { shapes, terrain }: the codes found in the US holes that are not in covered: either their
       handler is not ported (the run ends "not simulated" there) or it is ported but no trace crossed it yet.
   $DA48 (frames in the air) starts at 0 here; the cart may start a shot with the aiming guide's count. Only a landing
   within 16 passes of the launch reads it ($80DCFD), and no trace has one.

   Not simulated: abilities (only ability 0, none), where the moving Gordos and the lightning are, a warp without
   exactly one other end (the cart picks one at random), $58/$59, 2P, tomatoes, and sound/sprites.
   Verified with tools/ballsim_check.mjs (traces from tools/tests/bs_trace.lua). */
(function () {
"use strict";
const off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const REV = Uint8Array.from({ length: 256 }, (_, i) => parseInt(i.toString(2).padStart(8, "0").split("").reverse().join(""), 2));
const HOLES = { us: 0x88A770, eu: 0x88A770 };

function decomp(r, a) {          // HAL LZ ($809F18), as tools/holes.py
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


function create(rom, version = "us", hole = 0, opts = {}) {
  if (!HOLES[version]) throw new Error("BallSim: version " + version + " not ported (us, eu)");
  const m = new Uint8Array(0x20000);
  let n = 0, ended = null, hurt = 0, holed = false; const events = [];
  const tags = new Set(), tag = t => tags.add(t);     // the handler branches a pass went through (for the check)
  let C = 0, A = 0;                         // carry flag; A for routines that hand a value back in the accumulator
  let stopReason = null;
  const rb = a => rom[off(a)], rwd = a => rom[off(a)] | rom[off(a) + 1] << 8;
  const b = a => m[a], B = (a, v) => { m[a] = v & 0xFF; };
  const w = a => m[a] | m[a + 1] << 8, W = (a, v) => { m[a] = v & 0xFF; m[a + 1] = v >> 8 & 0xFF; };
  const D = 0x1E00;                          // direct page (D = $1E00 in the ball update)
  const d = a => w(D + a), Dw = (a, v) => W(D + a, v);
  const s16 = v => (v & 0x8000 ? v - 0x10000 : v), s8 = v => (v & 0x80 ? v - 0x100 : v);
  const neg = v => (~v + 1) & 0xFFFF;
  const adc = (x, y) => { const r = x + y + C; C = r > 0xFFFF ? 1 : 0; return r & 0xFFFF; };
  const sbc = (x, y) => { const r = x - y - (1 - C); C = r >= 0 ? 1 : 0; return r & 0xFFFF; };
  const asl = x => { C = x >> 15 & 1; return x << 1 & 0xFFFF; };
  const lsr = x => { C = x & 1; return x >> 1; };
  const rol = x => { const c = C; C = x >> 15 & 1; return (x << 1 | c) & 0xFFFF; };
  const ror = x => { const c = C; C = x & 1; return x >> 1 | c << 15; };
  const xba = x => (x >> 8 | x << 8) & 0xFFFF;
  const m7 = (a, bb) => (s16(a) * s8(bb)) & 0xFFFFFF;   // PPU multiply $211B x $211C -> $2134-$2136

  // $80A378: signed 16 x 16 through the PPU multiplier; product in $389E (low word) and $38A0 (high word)
  function mul378(a, x) {
    const y = a;
    let p = m7(a, x & 0xFF);
    W(0x389E, p & 0xFFFF);
    let h = p >> 16 & 0xFF; W(0x38A0, h & 0x80 ? 0xFF00 | h : h);
    p = m7(a, x >> 8 & 0xFF);
    C = 0; W(0x389E, adc((p & 0xFF) << 8, w(0x389E)));
    W(0x38A0, adc(p >> 8 & 0xFFFF, w(0x38A0)));
    if (x & 0x80) {
      C = 0; W(0x389F, adc(y, w(0x389F)));
      if (C) W(0x38A1, w(0x38A1) + 1);
      if (y & 0x8000) W(0x38A1, w(0x38A1) - 1);
    }
  }
  // $8197A9: the same product into $90/$92, returned << 1, high word
  function mul7A9(a, x) {
    const y = a;
    let p = m7(a, x & 0xFF);
    Dw(0x90, p & 0xFFFF);
    let h = p >> 16 & 0xFF; Dw(0x92, h & 0x80 ? 0xFF00 | h : h);
    p = m7(a, x >> 8 & 0xFF);
    C = 0; Dw(0x90, adc((p & 0xFF) << 8, d(0x90)));
    Dw(0x92, adc(p >> 8 & 0xFFFF, d(0x92)));
    if (x & 0x80) {
      C = 0; Dw(0x91, adc(y, d(0x91)));
      if (C) W(D + 0x93, w(D + 0x93) + 1);         // INC $93 (16-bit: $93/$94)
      if (y & 0x8000) W(D + 0x93, w(D + 0x93) - 1);
    }
    Dw(0x90, asl(d(0x90)));
    return rol(d(0x92));
  }
  const mul793 = (a, x) => (a & 0x8000 ? neg(mul7A9(neg(a), x)) : mul7A9(a, x));   // $819793
  // $80A3F5: unsigned 16 x 16 -> $389E..$38A1 (hardware 8 x 8 partial products)
  function mulU(a, x) { const p = a * x; W(0x389E, p & 0xFFFF); W(0x38A0, Math.floor(p / 65536) & 0xFFFF); }
  // $80A342: 16 x 8 signed, $389E = low word, byte $38A0 = top byte; caller reads $389F
  function mul342(a, x) { const p = m7(a, x & 0xFF); B(0x38A0, p >> 16); W(0x389E, p & 0xFFFF); }
  // $80A4C1: direction of (vx, vy) in degrees, 0-359, table $80A928 (the division by $80A546)
  function atan(vx, vy) {
    let a = vx, x = vy, ang;
    if (a === 0x8000) a++;                       // $8A / A
    if (x === 0x8000) x++;
    const s8a = a, s8c = x;
    if (a === 0) ang = 0x5A;
    else {
      const ax = a & 0x8000 ? neg(a) : a, ay = x & 0x8000 ? neg(x) : x;
      if (ay === ax) ang = 0x2D;
      else if (ay < ax) ang = rb(0x80A928 + div546(ax, ay));
      else ang = (0x5A - rb(0x80A928 + div546(ay, ax))) & 0xFF;
    }
    const n = (s8a ^ s8c) & 0x8000;
    let base = 0;
    if (s8a & 0x8000) base = 0xB4; else if (s8c & 0x8000) base = 0x168;
    let r = n ? (base - ang) & 0xFFFF : (base + ang) & 0xFFFF;
    if (r >= 0x168) r -= 0x168;
    return r;
  }
  function div546(big, small) {                  // $80A546: small * 256 / big (hardware divide), at most $FF
    if ((big >> 8) === 0) return Math.floor(((small & 0xFF) << 8) / (big & 0xFF));
    let s = small, g = big;
    do { s = s << 1 & 0xFFFF; g = g << 1 & 0xFFFF; } while (!(g & 0x8000));
    const q = Math.floor(s / (g >> 8));
    return q >= 0x100 ? 0xFF : q;
  }

  // ---- ball block helpers (names for the main words)
  // $D9D4/$D9D6/$D9D8 velocity x/y/z; $D9F0..$D9FA x/y/z (fraction, whole); $D9EC airborne; $D9FC cell index;
  // $D9FE shape; $DA00 height; $DA02 quarter; $DA04 slope class; $DA06/$DA08 ground height; $DA0A terrain code;
  // $DA0C-$DA2A the same block one pass earlier ($818751)
  function L818751() { for (let a = 0; a < 0x20; a += 2) W(0xDA0C + a, w(0xD9EC + a)); }
  function L8187B2() { W(0xD9F0, w(0xDA10)); W(0xD9F2, w(0xDA12)); W(0xD9F4, w(0xDA14)); W(0xD9F6, w(0xDA16)); L8187CA(); }
  function L8187CA() { for (let a = 0xD9FC; a <= 0xDA0A; a += 2) W(a, w(a + 0x20)); }
  function addPos(v, f, i) { const t = w(v); C = 0; W(f, adc(t, w(f))); W(i, adc(0, w(i))); if (t & 0x8000) W(i, w(i) - 1); }
  function airDrag(v) {
    const y = w(v); let a;
    if (y & 0x8000) { a = neg(y); C = 0; a = adc(a, 0x80); a = xba(a) & 0xFF; C = 0; a = adc(a, w(v)); }
    else { C = 0; a = adc(y, 0x80); a = xba(a) & 0xFF; Dw(0xB0, a); C = 1; a = sbc(y, d(0xB0)); }
    W(v, a);
  }
  function L818805() {
    addPos(0xD9D4, 0xD9F0, 0xD9F2); addPos(0xD9D6, 0xD9F4, 0xD9F6); addPos(0xD9D8, 0xD9F8, 0xD9FA);
    if (w(0xD9C8) === 0x0A) return;
    airDrag(0xD9D4); airDrag(0xD9D6);
  }
  function L8189C2() { addPos(0xD9D4, 0xD9F0, 0xD9F2); addPos(0xD9D6, 0xD9F4, 0xD9F6); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08)); }
  function L818E60() {
    let a = (w(0xD9D4) | w(0xD9D6)) ? atan(w(0xD9D4), w(0xD9D6)) : w(0xD9E2);
    W(0xD9DA, a);
    const t = rb(0x818E98 + a); W(0xD9E0, t); W(0xD9DE, t >> 1);
    if (w(0xD9D4) | w(0xD9D6)) W(0xD9E2, w(0xD9DA));
  }
  // $819479: the cell under the ball, its shape, height, terrain code, slope class and the ground height there
  function L819479() {
    const xf = w(0xD9F0), yf = w(0xD9F4); let y = 0;
    if (yf + xf > 0xFFFF) { y = 1; if (!(xf >= yf)) y = 2; } else if (!(xf >= yf)) y = 3;
    W(0xDA02, y);
    const r16 = (xba(w(0x8B92)) | w(0xD9F6));
    const prod = (r16 & 0xFF) * (r16 >> 8);
    const x = (w(0xD9F2) + prod) & 0xFFFF; W(0xD9FC, x);
    const offg = () => { for (const a of [0xD9FE, 0xDA00, 0xDA0A, 0xDA06, 0xDA08, 0xDA04]) W(a, 0); };
    let a = w(0xD9F2);
    if (a & 0x8000 || a >= w(0x8B92)) return offg();
    a = w(0xD9F6);
    if (a & 0x8000 || a >= w(0x8B94)) return offg();
    W(0xDA00, b(0x7390 + x));
    a = b(0x6B90 + x);
    if (!a) return offg();
    W(0xD9FE, a); W(0xDA0A, b(0x8390 + x));
    Dw(0xBA, a << 1 & 0xFFFF);
    let i = ((a << 2) + w(0xDA02)) << 1 & 0xFFFF;
    W(0xDA04, rwd(0x819D81 + i));
    const yy = w(0xDA00) << 1 & 0xFFFF;
    let v;
    if (!(w(0xD9FE) & 0x10)) {
      const k = rb(0x8195E4 + w(0xDA04)) << 1 & 0xFFFF;
      const t = rwd(0x81952A + k);
      if (t === 0x9534) v = 0x5A82;
      else {
        v = t === 0x9539 ? w(0xD9F0) : t === 0x953E ? w(0xD9F4) : t === 0x9543 ? w(0xD9F0) ^ 0xFFFF : t === 0x954B ? w(0xD9F4) ^ 0xFFFF : -1;
        if (v < 0) { stopReason = "not simulated: slope jump $" + t.toString(16); return; }
        v = xba(v & 0xFF80); v = asl(v); v = adc(v, 0); v = asl(v); v = rwd(0x888190 + v);
      }
    } else {
      v = rwd(0x819569 + i);
      if (v & 0x8000) {
        const t = rwd(0x819583 + (w(0xDA04) << 1 & 0xFFFF));
        const xf2 = w(0xD9F0), yf2 = w(0xD9F4);
        C = 0;
        if (t === 0x9597 || t === 0x959A) v = adc(xf2, yf2);
        else if (t === 0x95A3) v = adc(xf2 ^ 0xFFFF, yf2);
        else if (t === 0x95AF) v = adc(yf2 ^ 0xFFFF, xf2);
        else if (t === 0x95BB) { Dw(0xB0, xf2 ^ 0xFFFF); v = adc(yf2 ^ 0xFFFF, d(0xB0)); }
        else { stopReason = "not simulated: slope jump $" + t.toString(16); return; }
        v = ror(v); for (let k = 0; k < 5; k++) v = lsr(v); v &= 0x07FE;
        v = rwd(0x888190 + v); C = 1; v = sbc(v, rwd(0x819629 + d(0xBA)));
      }
    }
    C = 0; W(0xDA06, adc(v, rwd(0x888000 + yy))); W(0xDA08, adc(0, rwd(0x8880C8 + yy)));
  }
  function L8187FB() {           // $82C85F: water (codes $60-$6F) keeps $D9EE
    let c = 0;
    if (!w(0x69CA)) { const a = w(0xDA0A); c = a >= 0x60 && a < 0x70 ? 1 : 0; }
    if (!c) W(0xD9EE, 0);
    return c;
  }
  // ---- walls and edges ($819001): sets $D9E4 (edge crossed), $D9E6 (wall), $DA4C (height step), $6A78 (direction)
  function L81925E() {
    let a = d(0x4A); a = asl(a); a = asl(a); a = adc(a, d(0x4E));
    let x = a; a = asl(d(0x4C)); a = adc(a, rwd(0x819310 + x)) & 0xFF; Dw(0x5E, a);
    a = asl(d(0x44)); a = asl(a); a = adc(a, d(0x48)); x = a;
    a = asl(d(0x46)); a = adc(a, rwd(0x819310 + x)) & 0xFF;
    C = 1; return sbc(a, d(0x5E));
  }
  function L819286() {
    mulU(d(0x56), d(0x5C)); Dw(0x5E, w(0x389E)); Dw(0x60, w(0x38A0));
    mulU(d(0x5A), d(0x58)); C = 1; sbc(w(0x389E), d(0x5E)); sbc(w(0x38A0), d(0x60));
    return C;
  }
  function L8192AC(x, y) {
    if (rwd(0x808815 + x) & w(0x7B90 + y) & 0x0F) {
      W(0xD9E6, d(0x48));
      let a = asl(w(0xDA1E)); a = asl(a); a = adc(a, d(0x48));
      W(0xD9E8, rb(0x8192D0 + a));
    }
  }
  function L819001() {
    W(0xD9E4, 0xFFFF); W(0xD9E6, 0xFFFF); W(0x6A78, 0xFFFF);
    if (!(w(0xD9FE) | w(0xDA1E))) return 0;
    C = 1; let y = sbc(w(0xDA16), w(0xD9F6));
    C = 1; let a = sbc(w(0xDA12), w(0xD9F2));
    let r;
    if (a === 0 && y === 0) { r = 0; W(0xDA4C, r); return r; }
    if (y === 0 || a === 0) {
      W(0x6A78, 2);
      Dw(0x44, w(0xD9FE)); Dw(0x46, w(0xDA00)); Dw(0x4A, w(0xDA1E)); Dw(0x4C, w(0xDA20));
      let x;
      if (a & 0x8000) { W(0x6A78, 1); x = 3; }
      else if (a) { W(0x6A78, 3); x = 1; }
      else { x = a; if (!(y & 0x8000)) { W(0x6A78, 0); x = 2; } }
      Dw(0x48, x); Dw(0x4E, x ^ 2);
      r = L81925E(); Dw(0x50, r);
      if (r) W(0xD9E4, d(0x48));
      L8192AC(d(0x4E), w(0xDA1C));
      r = d(0x50); W(0xDA4C, r); return r;
    }
    // diagonal: which edge was crossed first (cross product of the move against the corner)
    let q, x, yy;
    const n = v => neg(v);
    if (!(a & 0x8000)) {
      if (!(y & 0x8000)) {
        W(0x6A78, 7); Dw(0x56, w(0xDA10)); Dw(0x58, w(0xDA14)); Dw(0x5A, n(w(0xD9F0))); Dw(0x5C, n(w(0xD9F4)));
        if (!L819286()) { W(0x6A74, 0); q = 2; x = 1; yy = w(0xD9FC) + 1; } else { W(0x6A74, 3); q = 1; x = 2; yy = w(0xDA1C) - 1; }
      } else {
        W(0x6A78, 6); Dw(0x56, w(0xDA10)); Dw(0x58, n(w(0xDA14))); Dw(0x5A, n(w(0xD9F0))); Dw(0x5C, w(0xD9F4));
        if (!L819286()) { W(0x6A74, 2); q = 0; x = 1; yy = w(0xD9FC) + 1; } else { W(0x6A74, 3); q = 1; x = 0; yy = w(0xDA1C) - 1; }
      }
    } else {
      if (!(y & 0x8000)) {
        W(0x6A78, 4); Dw(0x56, n(w(0xDA10))); Dw(0x58, w(0xDA14)); Dw(0x5A, w(0xD9F0)); Dw(0x5C, n(w(0xD9F4)));
        if (!L819286()) { W(0x6A74, 0); q = 2; x = 3; yy = w(0xD9FC) - 1; } else { W(0x6A74, 1); q = 3; x = 2; yy = w(0xDA1C) + 1; }
      } else {
        W(0x6A78, 5); Dw(0x56, n(w(0xDA10))); Dw(0x58, n(w(0xDA14))); Dw(0x5A, w(0xD9F0)); Dw(0x5C, w(0xD9F4));
        if (!L819286()) { W(0x6A74, 2); q = 0; x = 3; yy = w(0xD9FC) - 1; } else { W(0x6A74, 1); q = 3; x = 0; yy = w(0xDA1C) + 1; }
      }
    }
    yy &= 0xFFFF;
    Dw(0x48, q); Dw(0x4E, q ^ 2); Dw(0x52, x); Dw(0x54, yy); W(0x6A76, yy);
    Dw(0x4A, w(0xDA1E)); Dw(0x4C, w(0xDA20));
    const sh = b(0x6B90 + yy);
    if (sh) { Dw(0x44, sh); Dw(0x46, b(0x7390 + yy)); } else { Dw(0x44, 0); Dw(0x46, 0); }
    r = L81925E(); Dw(0x50, r);
    if (r) {
      if (r & 0x8000) { L8192AC(d(0x4E), w(0xDA1C)); r = d(0x50); }
      W(0xD9E4, d(0x48)); W(0xDA4C, r); return r;
    }
    L8192AC(d(0x4E), w(0xDA1C));
    Dw(0x4A, d(0x44)); Dw(0x4C, d(0x46)); Dw(0x48, d(0x52)); Dw(0x4E, d(0x52) ^ 2);
    Dw(0x44, w(0xD9FE)); Dw(0x46, w(0xDA00));
    r = L81925E(); Dw(0x50, r);
    if (r) W(0xD9E4, d(0x48));
    if (w(0xD9E6) & 0x8000) { L8192AC(d(0x48) ^ 2, d(0x54)); r = d(0x50); }
    W(0xDA4C, r); return r;
  }
  // ---- bounces: $819444 turns the velocity by one of the 3x3 matrices ($819EB9 -> $819ED9...), $818DAF
  function L818DAF() {
    Dw(0x46, 0); Dw(0x48, 0); Dw(0x4A, 0);
    Dw(0x42, w(0xD9D6)); Dw(0x44, w(0xD9D8)); Dw(0x40, w(0xD9D4));
    const term = (src, mk, dst, first) => { const x = d(mk); if (!x) return; const p = mul7A9(d(src), x); Dw(dst, first ? p : (C = 0, adc(p, d(dst)))); };
    if (d(0x40)) { term(0x40, 0x4C, 0x46, 1); term(0x40, 0x52, 0x48, 1); term(0x40, 0x58, 0x4A, 1); }
    if (d(0x42)) { term(0x42, 0x4E, 0x46, 0); term(0x42, 0x54, 0x48, 0); term(0x42, 0x5A, 0x4A, 0); }
    if (w(0xD9EC) && d(0x44)) { term(0x44, 0x50, 0x46, 0); term(0x44, 0x56, 0x48, 0); term(0x44, 0x5C, 0x4A, 0); }
    W(0xD9D4, d(0x46)); W(0xD9D6, d(0x48)); W(0xD9D8, d(0x4A));
  }
  function L819444(a) {
    const x = rwd(0x819EB9 + (a << 1 & 0xFFFF));
    Dw(0x4C, rwd(0x819ED9 + x)); Dw(0x54, rwd(0x819EE1 + x)); Dw(0x5C, rwd(0x819EE9 + x));
    Dw(0x4E, rwd(0x819EDB + x)); Dw(0x52, rwd(0x819EDB + x));
    Dw(0x50, rwd(0x819EDD + x)); Dw(0x58, rwd(0x819EDD + x));
    Dw(0x56, rwd(0x819EE3 + x)); Dw(0x5A, rwd(0x819EE3 + x));
    L818DAF();
  }
  function L819390() { L8187B2(); L819444(w(0xD9E6) + 9 & 0xFFFF); }
  function L8193D1() {
    L8187B2();
    const e = w(0xD9E4);
    if (e >= 4) { stopReason = "not simulated: edge $D9E4 " + e; return; }
    const t = rwd(0x8193E2 + e * 2);
    if (t === 0x93EA) W(0xD9F4, 0); else if (t === 0x93F2) W(0xD9F0, 0xFFFF);
    else if (t === 0x93FA) W(0xD9F4, 0xFFFF); else if (t === 0x9402) W(0xD9F0, 0);
    L819444(e + 9);
    if (rwd(0x819EA9 + e * 2)) W(0xD9D4, mul7A9(w(0xDA40), w(0xD9D4)));
    if (rwd(0x819EB1 + e * 2)) W(0xD9D6, mul7A9(w(0xDA40), w(0xD9D6)));
  }
  function L818C48() {             // hit-stop: only $6A6E kept (the frames $808F78 runs do not move the ball)
    if (w(0xD9E4) >= 2) return;
    const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
    if ((ax + ay & 0xFFFF) < 0x300) return;
    W(0x6A6E, w(0xD9E4) + 9); W(0x6A7C, 0); W(0x6A7E, 0);
  }
  function L818C79() {
    if (w(0x6A70)) return;
    const az = w(0xD9D8) & 0x8000 ? neg(w(0xD9D8)) : w(0xD9D8);
    if (az < 0x900) return;
    W(0x6A6E, w(0xDA04)); W(0x6A7C, 0); W(0x6A7E, 0);
  }
  function L818CE2() {             // a fly shot's spin is added at its first landing
    if (!w(0xD9B6) || !w(0xD9D0)) return;
    if (!w(0xD9B6)) return;
    W(0xD9D4, w(0xD9CC) + w(0xD9D4)); W(0xD9D6, w(0xD9CE) + w(0xD9D6));
    W(0xD9D0, 0); W(0xD9CC, 0); W(0xD9CE, 0);
  }
  function L818D17() {             // a ground shot's spin turns the velocity each rolling pass
    if (w(0xD9B6) || !w(0xD9D0) || !w(0xD9CC)) return;
    mul378(w(0xD9CC) ^ 0xFFFF, w(0xD9D6)); W(0xD9D4, w(0x38A0) + w(0xD9D4));
    mul378(w(0xD9CC), w(0xD9D4)); W(0xD9D6, w(0x38A0) + w(0xD9D6));
  }
  function L81899F() { W(0xD9D8, w(0xDA38) + w(0xD9D8)); }
  // landing ($81811B table $818136): plain ground
  function L818905() {
    if (w(0x6A7A)) { W(0x6A7A, w(0x6A7A) + 1); if (w(0x6A7A) >= 3) W(0x6A7A, 0); return L81899F(); }
    if (w(0xD9FA) !== w(0xDA08) ? w(0xD9FA) >= w(0xDA08) : w(0xD9F8) >= w(0xDA06)) return L81899F();
    L81892B();
  }
  function L81892B() {
    W(0xD9FA, w(0xDA08)); W(0xD9F8, w(0xDA06));
    if (w(0xD9C8) !== 0x0A) L819444(w(0xDA04));
    W(0xDA4E, 1);
    if (w(0xD9C8) === 0 || w(0xD9C8) === 7) { L818C79(); L818CE2(); }
    W(0xD9D0, 0);
    if (w(0xDA48) < rwd(0x80DCFD)) { W(0xD9EC, 0); W(0xD9D8, 0); W(0xDA48, 0); return; }
    W(0xD9D4, mul793(w(0xD9D4), w(0xDA3C)));
    W(0xD9D6, mul793(w(0xD9D6), w(0xDA3C)));
    W(0xD9D8, mul793(w(0xD9D8), w(0xDA3E)));
    W(0xDA48, 0);
    L81899F();
  }
  function L8188F9() { W(0x6A68 + w(0x180B), 0); W(0x6A42 + w(0x180B), 0); W(0x69D8, 0); L818905(); }
  function L8188AF() {
    W(0x6A68 + w(0x180B), 0);
    if (!(w(0xD9E6) & 0x8000)) { L819390(); W(0xDA52, w(0xDA52) + 1); return L81899F(); }
    L8193D1(); W(0xDA50, w(0xDA50) + 1);
    W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0); W(0x6A6C, 4);
    W(0xD9D8, mul793(w(0xD9D8), w(0xDA42)));
    if (w(0xD9C8) === 0 || w(0xD9C8) === 7) L818C48();
    L81899F();
  }
  // rolling ($818436 table $818451): plain ground
  function L81980B() {
    W(0x6A7A, 0);
    const a = w(0x6A78);
    if (a & 0x8000) {
      if (w(0xDA04) === w(0xDA24)) { C = 0; return; }
      if (!rb(0x819B45 + w(0xD9FE))) { C = 0; return; }
      W(0x6A7A, w(0x6A7A) + 1); A = w(0xDA24); C = 1; return;
    }
    if (a >= 8) { stopReason = "not simulated: $6A78 " + a; C = 0; return; }
    const t = rwd(0x81983B + a * 2);
    let p;
    const quad = tb => { let v = asl(w(0xDA22)); v = asl(v); C = 0; v = adc(v, w(0xDA02)); v = asl(v); return rwd(tb + v); };
    if (t === 0x984B) p = quad(0x81985D); else if (t === 0x987D) p = quad(0x81988F);
    else if (t === 0x98AF) p = quad(0x8198C1); else if (t === 0x98E1) p = quad(0x8198F3);
    else if (t === 0x9913) p = w(0x6A74) ? 0x9AFF : 0x9AF5;
    else if (t === 0x9920) p = w(0x6A74) === 1 ? 0x9B09 : 0x9B13;
    else if (t === 0x9930) p = w(0x6A74) === 2 ? 0x9B1D : 0x9B27;
    else if (t === 0x9940) p = w(0x6A74) ? 0x9B3B : 0x9B31;
    else { stopReason = "not simulated: $81983B target " + t.toString(16); C = 0; return; }
    C = 1; Dw(0x00, sbc(p, 0x9A0D)); Dw(0x02, w(0xDA1C)); Dw(0x04, w(0xD9FC)); Dw(0x08, w(0x6A76));
    for (;;) {
      let x = d(0x00); let v = rwd(0x819A0F + x);
      if (v & 0x8000) { C = 0; return; }
      Dw(0x0A, v & 0xFF); Dw(0x12, v >> 8);
      let c = d(d(0x12)); let sh = b(0x6B90 + c); Dw(0x0E, sh);
      Dw(0x16, rwd(0x819D81 + (((sh << 2) + d(0x0A)) << 1 & 0xFFFF)));
      v = rwd(0x819A0D + x);
      Dw(0x06, v & 0xFF); Dw(0x10, v >> 8);
      c = d(d(0x10)); sh = b(0x6B90 + c); Dw(0x0C, sh);
      Dw(0x14, rwd(0x819D81 + (((sh << 2) + d(0x06)) << 1 & 0xFFFF)));
      let hit = false;
      if (d(0x10) & d(0x12)) {
        if (d(0x14) !== d(0x16) && rb(0x819B45 + d(0x0C))) hit = true;
      } else {
        Dw(0xB0, rwd(0x819C23 + (d(0x14) << 1 & 0xFFFF)));
        const i = (rwd(0x819C35 + (d(0x06) << 1 & 0xFFFF)) + d(0xB0) + d(0x16)) & 0xFFFF;
        if (rb(0x819C3D + i)) hit = true;
      }
      if (hit) { A = d(0x14); W(0x6A7A, w(0x6A7A) + 1); C = 1; return; }
      Dw(0x00, d(0x00) + 2);
    }
  }
  function fric(tb) {               // friction share along one axis: (sin or cos x friction) rounded
    const x = w(0xD9DA) << 1 & 0xFFFF; const s = rwd(tb + x);
    mul378(s, w(0xDA3A)); W(0x389E, asl(w(0x389E))); let a = rol(w(0x38A0));
    if (s & 0x8000) { C = 0; a = adc(a, 0xFF80); a = xba(a) | 0xFF00; }
    else { C = 0; a = adc(a, 0x0080); a = xba(a) & 0x00FF; }
    return a;
  }
  function slow(v, f) {
    if (!f) return;
    let a = w(v); C = 1;
    if (a & 0x8000) { a = sbc(a, f); if (!C) {} else a = 0; }
    else { a = sbc(a, f); if (!C) a = 0; }
    W(v, a);
  }
  function L818B7B(a) {             // the ball leaves the ground: vz from the slope it was on
    const x = a << 1 & 0xFFFF;
    Dw(0x82, rwd(0x819E61 + x)); Dw(0x84, rwd(0x819E73 + x));
    mul378(w(0xD9D4), d(0x82)); Dw(0x86, w(0x38A0));
    mul378(w(0xD9D6), d(0x84)); C = 0; W(0xD9D8, adc(w(0x38A0), d(0x86)));
    if (w(0xD9C8) === 5 && w(0xD762)) { mul378(w(0xD9D8), 0xB4); W(0xD9D8, w(0x389F)); }
    if (w(0xDA04) && !(w(0xDA1E) & 0x10)) { const v = w(0xD9D8); W(0xD9D8, v >> 1 | v & 0x8000); }
    W(0xD9EC, 1);
  }
  function L818A56() {
    if (w(0xD9C8) === 0x0A) return;
    L81980B();
    if (C) return L818B7B(A);
    const da76 = w(0xDA76);
    if (!(da76 & 0x8000)) {
      if (da76 === 0) { if (w(0xDA7A)) return L818D17(); }
      else { if (!w(0xDA7A)) return L818D17(); W(0xDA3A, w(0xDA3A) + 0x1100); }
    }
    Dw(0x88, fric(0x80A656)); slow(0xD9D4, d(0x88));
    let x = w(0xDA04) << 1 & 0xFFFF; Dw(0x80, x);
    let t = rwd(0x819E85 + x);
    if (t) W(0xD9D4, mul7A9(rwd(0x80DB6D + w(0x6A72)), t) + w(0xD9D4));
    Dw(0x8A, fric(0x80A5A2)); slow(0xD9D6, d(0x8A));
    t = rwd(0x819E97 + d(0x80));
    if (t) W(0xD9D6, mul7A9(rwd(0x80DB6D + w(0x6A72)), t) + w(0xD9D6));
    L818D17();
  }
  function L818A47() { const x = w(0x180B); W(0x6A68 + x, 0); W(0x6A36 + x, 0); W(0x6A42 + x, 0); W(0x69D8, 0); L818A56(); }
  function L818A03() {
    const x = w(0x180B); W(0x6A68 + x, 0); W(0x6A36 + x, 0);
    if (!(w(0xD9E6) & 0x8000)) { L819390(); W(0xDA52, w(0xDA52) + 1); return; }
    if (w(0xDA4C) & 0x8000) return L818B7B(w(0xDA24));
    L8193D1(); W(0xDA50, w(0xDA50) + 1);
    W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0); W(0x6A6C, 4);
    if (w(0xD9C8) === 0 || w(0xD9C8) === 7) L818C48(); else L818B7B(w(0xDA24));     // any other ability on: it leaves the ground
  }
  function L819BE5() {              // sound choice only ($6A6C)
    if (!(w(0x6A6C) & 0x8000)) { W(0x6A6C, 0xFFFF); return; }
    if (!w(0xD9EC) || !w(0xDA4E)) return;
    if (!w(0x68F0) && (w(0xD9D8) & 0x8000)) return;
    W(0x6A6C, 0xFFFF);
  }
  // enemy cells ($40-$57, handler $828967 in both tables): a hit test ($828990) then the plain code. A hit only gives
  // the enemy's ability and may turn the last enemy into the cup ($828A2E): neither moves the ball this pass.
  function L828990() {
    const xf = w(0xD9F0), yf = w(0xD9F4), x = w(0x180B);
    const miss = () => { W(0x6A68 + x, 0); W(0x6A0C + x, 0); return 0; };
    if (xf < 0x4000 || xf >= 0xC000 || yf < 0x4000 || yf >= 0xC000) return miss();
    if (!w(0xD9EC)) return 1;
    // the enemy's own height step ($5B1C of its object): as $82B56F sets it when the hole's objects are made, from
    // $82B703 for codes $4D and up, else 0
    const c = w(0xDA0A), st = (c >= 0x4D ? rb(0x82B703 + c - 0x4D) & 7 : 0) << 1;
    C = 0; let lo = adc(w(0xDA06), rwd(0x888000 + st)), hi = adc(w(0xDA08), rwd(0x8880C8 + st));
    C = 0; const tlo = adc(lo, 0x5A82), thi = adc(hi, 0);
    C = 1; lo = sbc(lo, 0x2D41); hi = sbc(hi, 0);
    const z = w(0xD9FA), zf = w(0xD9F8);
    if (z !== thi ? z >= thi : zf >= tlo) return miss();
    if (z !== hi ? z < hi : zf < lo) return miss();
    return 1;
  }
  // the hit itself ($828A2E): the enemy is taken off the hole's list; the hit that leaves one enemy turns that one's
  // cell into the cup at once ($828B5C), and the ball goes on from there. A second touch does nothing to the ball
  function L828A2E(cell) {
    const c = w(0xDA0A), ab = ability && foes.has(cell) ? rb(0x82B6EB + (c >= 0x50 && c < 0x53 ? c - 3 : c) - 0x40) : 0;   // $50-$52 are $4D-$4F on the move ($82B648)
    if (ab) { W(0xD9C4, ab); W(0xD9CA, 0); }     // a new ability, unused; an enemy with none leaves the old one
    if (!foes.delete(cell) || foes.size !== 1 || cupAt >= 0) return;
    cupAt = [...foes][0]; W(0x6A68 + w(0x180B), 0); m[0x8390 + cupAt] = 0x08;
    events.push({ pass: n + 1, opens: cupAt }); tag("cup-opens");
  }
  function L828967() {
    if (L828990()) { const x = w(0x180B); if (!w(0x6A68 + x)) { W(0x6A68 + x, w(0x6A68 + x) + 1); if (foes.has(w(0xD9FC)) || opts.cup != null) events.push({ pass: n + 1, enemy: w(0xD9FC) }); tag("enemy"); L828A2E(w(0xD9FC)); W(0x6A0C + x, 1); } }
    return w(0xD9EC) ? L818905() : L818A56();
  }
  // sand ($04): its own friction and bounce words per ability ($828F4E)
  function L828F4E(i) {
    let a = rwd(0x80DD71 + i);
    if (a === 5) a = lsr(a);                       // the cart compares A, not Y ($D9C8), with 5
    W(0xDA3A, a); W(0xDA3C, rwd(0x80DD75 + i)); W(0xDA3E, rwd(0x80DD79 + i));
    W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
  }
  function L828EFB() {
    if (w(0xDA08) !== w(0xD9FA) ? w(0xDA08) >= w(0xD9FA) : w(0xDA06) >= w(0xD9F8)) {
      L828F4E(rwd(0x80DDF5 + (w(0xD9C8) << 1))); tag("sand-land");
      let a = 0; const x = w(0xD9D8);
      if (x) { if (x >= 0xFC00) return L818905(); a = 1; }
      W(0x6A6C, a + 0x5F);
    }
    L818905();
  }
  function L828F30() { tag("sand"); L828F4E(rwd(0x80DE21 + (w(0xD9C8) << 1))); if (w(0xDA2A) !== 4) W(0x6A6C, 0x60); L818A56(); }
  // trampolines ($20-$24)
  function L828FA4() {
    if (w(0xD9C8) === 0x0A) return;
    tag("trampoline"); W(0xDA3A, rwd(0x80DD7D));
    if (w(0xDA0A) === 0x24) { W(0xDA3C, rwd(0x80DD7F)); W(0xDA3E, rwd(0x80DD81)); }
    else { W(0xDA3C, rwd(0x80DD83)); W(0xDA3E, w(0xD9C8) === 6 ? rwd(0x80DD87) : rwd(0x80DD85)); }
  }
  function L828F77() { if (w(0xDA08) !== w(0xD9FA) ? w(0xDA08) >= w(0xD9FA) : w(0xDA06) >= w(0xD9F8)) L828FA4(); L818905(); }
  function L828F9D() { L828FA4(); L818A56(); }
  // guard rails ($28-$2D: six rail lines, $8292C2 says which side of its line a point is on)
  function railSide(t, xf, yf) {
    const v = [xf - 0x8000, yf - 0x8000, xf + yf - 0x8000, yf - xf - 0x8000, xf + yf - 0x18000, yf - xf + 0x8000][t];
    if (v === undefined) { stopReason = "not simulated: rail type " + t; return 0; }
    return v >= 0 ? 1 : 0;
  }
  function L829019() {
    const clr16 = () => W(0x6A18, 0), clr8 = () => B(0x6A18, 0);
    const cur = w(0xDA0A) - 0x28 & 0xFFFF; Dw(0x00, cur);
    let x, e, s12;
    if (w(0xD9FC) === w(0xDA1C)) {
      const now = railSide(cur, w(0xD9F0), w(0xD9F4)), was = railSide(cur, w(0xDA10), w(0xDA14));
      if (was === now) return clr16();
      s12 = was; e = 1; x = cur;
    } else {
      const a = w(0xDA2A);
      if (a < 0x28 || a >= 0x2E) return clr8();
      const prev = a - 0x28; Dw(0x02, prev);
      const b6 = ((w(0xD9F6) - w(0xDA16) + 1) & 0xFFFF) * 3 & 0xFFFF;
      const t = (w(0xD9F2) - w(0xDA12) + 1 + b6) & 0xFFFF;
      if (!(t & 1)) return clr8();
      const c = t >> 1;
      if (!rb(0x829202 + ((cur << 2) + c & 0xFFFF))) return clr8();
      const k = c << 2, p8 = prev & 0xFF;
      if (p8 !== rb(0x82921A + k) && p8 !== rb(0x82921B + k) && p8 !== rb(0x82921C + k)) return clr8();
      const was = railSide(prev, w(0xDA10), w(0xDA14));
      const now = railSide(cur, w(0xD9F0), w(0xD9F4));
      const tb = 0x820000 | rwd(0x8292BA + ((now | was << 1) << 1));
      let r = rb(tb + prev * 6 + cur);
      if (r && r === w(0x6A18)) r ^= 3; else W(0x6A18, r);
      if (r >= 3) { stopReason = "not simulated: rail case " + r; return; }
      if (r === 0) return clr16();
      if (r === 1) { x = cur; e = 0; s12 = null; }
      else { s12 = now; x = prev; e = 1; }
    }
    Dw(0x0E, e); Dw(0x10, x); if (s12 !== null) Dw(0x12, s12);
    const vx = w(0xD9D4), vy = w(0xD9D6);
    if (x === 0) W(0xD9D4, neg(vx));
    else if (x === 1) W(0xD9D6, neg(vy));
    else if (x === 2 || x === 4) { W(0xD9D4, neg(vy)); W(0xD9D6, neg(vx)); }
    else if (x === 3 || x === 5) { W(0xD9D4, vy); W(0xD9D6, vx); }
    else { stopReason = "not simulated: rail type " + x; return; }
    W(0xDA52, w(0xDA52) + 1); tag("rail");
    if (!w(0x6AC0)) { L8187B2(); L818E60(); return; }
    // (the cart also puts a spark object at the rail here: $81A4C6, $80E4B6)
    for (const [a, f] of [[0xD9F2, 0xDA12], [0xD9F0, 0xDA10], [0xD9F6, 0xDA16], [0xD9F4, 0xDA14], [0xD9F8, 0xDA18], [0xD9FA, 0xDA1A]]) W(a, w(f));
    L8187CA();
  }
  function L828FE3() { L829019(); if (stopReason) return; if (!w(0xDA52)) L818A56(); }
  function L828FF1() {
    C = 1; const lo = sbc(w(0xD9F8), w(0xDA06)), hi = sbc(w(0xD9FA), w(0xDA08));
    if (!C || (!hi && lo < 0x2D41)) { L829019(); if (stopReason) return; }
    if (w(0xDA52)) L81899F(); else L818905();
  }
  // $80A453: 16 x 8 unsigned (the hardware multiplier), bits 0-23 in $389E/$389F
  function mul453(a, x) { const p = a * (x & 0xFF); W(0x389E, p & 0xFFFF); W(0x38A0, 0); W(0x389F, p >> 8 & 0xFFFF); }
  // $82ED4C: the velocity turned by an angle in degrees (signed)
  function L82ED3B(ang) {
    const vx = w(0xD9D4), vy = w(0xD9D6), ng = ang & 0x8000, a = ng ? neg(ang) : ang;
    const cs = rwd(0x80A656 + (a << 1 & 0xFFFF)), sn = rwd(0x80A5A2 + (a << 1 & 0xFFFF));
    const p42 = mul7A9(cs, vx), p44 = mul7A9(sn, vy), p46 = mul7A9(sn, vx), p48 = mul7A9(cs, vy);
    if (!ng) { W(0xD9D4, neg(p44) + p42); W(0xD9D6, p46 + p48); }
    else { W(0xD9D4, p42 + p44); W(0xD9D6, neg(p46) + p48); }
  }
  // bumper post ($02): a hit in the middle half of the cell, from the side or on its top ($8294D3 / $82957C)
  const mid = () => { const xf = w(0xD9F0), yf = w(0xD9F4); return xf >= 0x4000 && xf < 0xBFFF && yf >= 0x4000 && yf < 0xBFFF; };
  function L8295A6() {
    tag("bumper-side");
    L82ED3B(atan(w(0xD9F0) ^ 0x8000, w(0xD9F4) ^ 0x8000) - w(0xD9DA) & 0xFFFF);
    W(0xD9D4, mul793(w(0xD9D4), rwd(0x80DD6D))); W(0xD9D6, mul793(w(0xD9D6), rwd(0x80DD6D)));
    L818E60(); L8187B2();
    W(0xDA54, w(0xDA54) + 1); W(0x6A68 + w(0x180B), w(0x6A68 + w(0x180B)) + 1);
  }
  function L8294D3() {
    const x = w(0x180B);
    C = 0; const tlo = adc(rwd(0x888006), w(0xDA06)), thi = adc(rwd(0x8880CE), w(0xDA08));
    const below = thi !== w(0xD9FA) ? thi < w(0xD9FA) : tlo < w(0xD9F8);
    if (below || !mid()) { W(0x6A68 + x, 0); return L818905(); }
    if (w(0x6A68 + x)) return L818905();
    W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
    if (thi !== w(0xDA1A) ? thi >= w(0xDA1A) : tlo >= w(0xDA18)) { L8295A6(); return L818905(); }
    L819444(w(0xDA02) + 1); tag("bumper-top");
    W(0xD9D4, mul793(w(0xD9D4), 0x4A3C)); W(0xD9D6, mul793(w(0xD9D6), 0x4A3C)); W(0xD9D8, mul793(w(0xD9D8), 0x4F5B));
    W(0xDA54, w(0xDA54) + 1); W(0x6A68 + x, w(0x6A68 + x) + 1);
    L818905();
  }
  function L82957C() {
    const x = w(0x180B);
    if (!mid()) { W(0x6A68 + x, 0); return L818A56(); }
    if (!w(0x6A68 + x)) { L8295A6(); W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0); }
    L818A56();
  }
  // jump strips ($1C along y, $1D along x): a kick up by the height left to the strip's top and the speed ($8293DA)
  function L8293DA() {
    tag("strip");
    W(0x6A1E + w(0x180B), 1);
    C = 1; Dw(0x04, sbc(w(0xD9F8), w(0xDA06))); Dw(0x02, sbc(w(0xD9FA), w(0xDA08)));
    C = 1; Dw(0x08, sbc(rwd(0x888006), d(0x04))); let a = sbc(rwd(0x8880CE), d(0x02));
    if (a & 0x8000) return;
    Dw(0x06, a);
    for (let i = 0; i < 4; i++) { Dw(0x08, asl(d(0x08))); Dw(0x06, rol(d(0x06))); }
    const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
    Dw(0x0A, ax); C = 0; Dw(0x0C, adc(ay, ax));
    let x = d(0x0C) >> 8; if (x >= 8) x = 7;
    mul453(rwd(0x80DD89), x); C = 0; Dw(0x0A, adc(w(0x389F), d(0x06)));
    mul453(d(0x00), d(0x0A)); C = 0; W(0xD9D8, adc(w(0x389E), w(0xD9D8)));
    W(0xD9EC, 1);
    const bx = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), by = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
    if ((bx + by & 0xFFFF) >= 0x140) return;
    tag("strip-slow");
    W(0xD9D4, mul7A9(rwd(0x80A656 + (w(0xD9DA) << 1 & 0xFFFF)), 0x1C0));
    W(0xD9D6, mul7A9(rwd(0x80A5A2 + (w(0xD9DA) << 1 & 0xFFFF)), 0x1C0));
  }
  function strip(tb, alongX) {
    const k = rwd(tb + (w(0xD9C8) << 1)); if (!k) return;
    Dw(0x00, k);
    const xf = w(0xD9F0), yf = w(0xD9F4);
    const hit = alongX ? xf >= 0x5800 && xf < 0x9FFF && yf >= 0x0800 && yf < 0xFFFF : xf >= 0x0800 && xf < 0xFFFF && yf >= 0x5800 && yf < 0xA000;
    if (hit) L8293DA(); else W(0x6A1E + w(0x180B), 0);
  }
  const landed = () => (w(0xDA08) !== w(0xD9FA) ? w(0xDA08) >= w(0xD9FA) : w(0xDA06) >= w(0xD9F8));   // ground >= z
  const inBox = (x0, x1, y0, y1) => { const xf = w(0xD9F0), yf = w(0xD9F4); return xf >= x0 && xf < x1 && yf >= y0 && yf < y1; };
  // dash tiles ($18-$1B): +-$300 a pass along the tile, up to $2000, in the middle of the cell ($82A5F7)
  function L82A692() { if (inBox(0x2800, 0xDFFF, 0x2800, 0xDFFF) && w(0xD9C8) !== 1 && w(0xD9C8) !== 4) return 0; W(0x6A68 + w(0x180B), 0); return 0xFFFF; }
  function L82A5F7() {
    tag("dash");
    W(0x699A, 0);
    const x = w(0x180B); if (!w(0x6A68 + x)) { W(0x6A68 + x, w(0x6A68 + x) + 1); W(0x6A6C, 0x11); }
    const c = w(0xDA0A) - 0x18 & 0xFFFF;
    if (c >= 4) { stopReason = "not simulated: dash code"; return; }
    const t = rwd(0x82A629 + c * 2);
    if (t === 0xA631 || t === 0xA644) {
      let a = w(0xD9D6);
      if (t === 0xA631) { a = a + 0xFD00 & 0xFFFF; if (a & 0x8000 && a < 0xE000) a = 0xE000; }
      else { a = a + 0x0300 & 0xFFFF; if (!(a & 0x8000) && a >= 0x2000) a = 0x2000; }
      W(0xD9D6, a);
    } else {
      let a = w(0xD9D4);
      if (t === 0xA65A) { a = a + 0x0300 & 0xFFFF; if (!(a & 0x8000) && a >= 0x2000) a = -1; }   // $82A66B: the clamp skips the store
      else { a = a + 0xFD00 & 0xFFFF; if (a & 0x8000 && a < 0xE000) a = 0xE000; }
      if (a >= 0) W(0xD9D4, a);
    }
    L818E60(); W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
    L818A56();
  }
  function L82A5B1() {
    if (w(0xD9C8) === 0x0A || !landed() || L82A692() & 0x8000) return L818905();
    W(0xD9EC, 0); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08)); W(0xD9D8, 0);
    L82A5F7();
  }
  function L82A5E6() { if (w(0xD9C8) === 0x0A || L82A692()) return L818A56(); L82A5F7(); }
  // arrows ($14-$17): the velocity turned to the arrow, the cross part dropped ($82A7B7, $82ECFC)
  function turnTo(ang, alongY) { L82ED3B(ang - w(0xD9DA) & 0xFFFF); W(alongY ? 0xD9D4 : 0xD9D6, 0); L818E60(); }   // $82ECFC
  function L82A7B7() {
    const x = w(0x180B); if (w(0x6A68 + x)) return;
    W(0x6A68 + x, w(0x6A68 + x) + 1); tag("arrow");
    const c = w(0xDA0A) - 0x14 & 0xFFFF;
    if (c >= 4) { stopReason = "not simulated: arrow code"; return; }
    const t = rwd(0x82ED06 + c * 2);
    const ang = { 0xED0E: 0x10E, 0xED13: 0x5A, 0xED23: 0, 0xED28: 0xB4 }[t];
    if (ang === undefined) { stopReason = "not simulated: arrow $" + t.toString(16); return; }
    turnTo(ang, t === 0xED0E || t === 0xED13);
    W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0); W(0x6A6C, 0x0C);
  }
  function arrowLand(x0, x1, y0, y1) {
    if (landed() && inBox(x0, x1, y0, y1)) { if (rwd(0x80DE4D + (w(0xD9C8) << 1))) L82A7B7(); }
    else W(0x6A68 + w(0x180B), 0);
    if (!stopReason) L818905();
  }
  function arrowRoll(x0, x1, y0, y1) {
    if (inBox(x0, x1, y0, y1)) { if (rwd(0x80DE79 + (w(0xD9C8) << 1))) L82A7B7(); }
    else W(0x6A68 + w(0x180B), 0);
    if (!stopReason) L818A56();
  }
  // gentle push ($10-$13)
  function L82A90F(dir) {
    let a = w(0xD9DA) - dir & 0xFFFF; if (a & 0x8000) a = neg(a);
    if (a >= 0xB4) a = 0x168 - a & 0xFFFF;
    const y = a;
    const ab = w(0xD9C8);
    if (ab === 2 || ab === 6) { stopReason = "not simulated: push with ability " + ab; return 0; }
    mul378(a, 0x58); let x = 0x1000; a = w(0x389F);
    if (y >= 0x17 && y < 0x9D) { x = 0x1800; if (a >= 0x70) a = 0x70; }
    W(0xDA3A, x); return a;
  }
  function L82A88C() {
    if (!rwd(0x80DED1 + (w(0xD9C8) << 1)) || !(w(0xD9D4) | w(0xD9D6))) return L818A56();
    const c = w(0xDA0A) - 0x10 & 0xFFFF;
    const t = rwd(0x82A8B3 + c * 2);
    const dir = { 0xA8BB: 0, 0xA8C9: 0xB4, 0xA8E2: 0x5A, 0xA8F0: 0x10E }[t];
    if (dir === undefined) { stopReason = "not simulated: push $" + t.toString(16); return; }
    tag("push"); let a = L82A90F(dir); if (stopReason) return;
    const v = dir === 0 || dir === 0xB4 ? 0xD9D4 : 0xD9D6, sv = w(v) & 0x8000;
    if (dir === 0 || dir === 0x5A) { if (sv) a = a >> 1; }
    else { if (!sv) a = a >> 1; a = neg(a); }
    W(v, a + w(v));
    L818E60(); L818A56();
  }
  function L82A7DD() {
    if (!landed() || !rwd(0x80DEA5 + (w(0xD9C8) << 1))) return L818905();
    tag("push-land"); let x = 0; if (w(0xD9C8) === 6) { x = 2; W(0xDA3A, 0x100); }
    Dw(0x02, rwd(0x80DDE3 + x)); Dw(0x04, rwd(0x80DDE5 + x));
    mul342(w(0xD9D8), d(0x02)); let a = w(0x389F); if (a >= d(0x04)) a = d(0x02); Dw(0x00, a);
    const c = w(0xDA0A) - 0x10 & 0xFFFF, t = rwd(0x82A843 + c * 2);
    C = 0;
    if (t === 0xA84B) W(0xD9D4, adc(w(0xD9D4), d(0x00)));
    else if (t === 0xA855) W(0xD9D4, sbc(w(0xD9D4), d(0x00)));
    else if (t === 0xA85F) W(0xD9D6, adc(w(0xD9D6), d(0x00)));
    else if (t === 0xA869) W(0xD9D6, sbc(w(0xD9D6), d(0x00)));
    else { stopReason = "not simulated: push landing $" + t.toString(16); return; }
    L818E60();
    if (w(0xD9C8) !== 6) W(0xDA3C, rwd(0x80DDEB));
    L81892B();
  }
  // conveyors ($30-$3B)
  const convOff = () => { const ab = w(0xD9C8); return ab === 6 || ab === 5 || ab === 0x0A; };
  function convPart() {
    const c = w(0xDA0A) - 0x30 & 0xFFFF;
    if (c >= 0x0C) { stopReason = "not simulated: conveyor code"; return 0x8000; }
    const t = rwd(0x829EAB + c * 2);
    return (t === 0x9EC3 || t === 0x9ED3 ? w(0xD9F0) : w(0xD9F4)) - 0x4000 & 0xFFFF;
  }
  function L829EE3() { W(0xDA3A, rwd(0x829CAB)); W(0xDA3C, rwd(0x829CAD)); W(0xDA3E, rwd(0x829CAF)); }
  function convSlow(v, pos) {          // $829E43 (+) / $829E48 (-): a slow ball is set to just under $400 along the belt
    let a = w(v); if (a & 0x8000) a = neg(a);
    if (a >= rwd(0x829CB9)) { W(0x6A28, 0); return false; }
    W(0xD9D0, 0); tag("conveyor-slow"); a = pos ? rwd(0x829CB9) - 1 & 0xFFFF : rwd(0x829CBB) + 1 & 0xFFFF;
    W(0x6A28, a); W(v, a); return true;
  }
  function convRoll(cross, along, pos) {
    if (!convOff() && !(convPart() & 0x8000)) {
      let a = w(cross); if (a & 0x8000) a = neg(a);
      if (a < rwd(0x829CBD)) { W(cross, 0); if (convSlow(along, pos)) return; }
      W(along, w(along) + rwd(pos ? 0x829CB1 : 0x829CB3)); L829EE3(); tag("conveyor");
    }
    if (stopReason) return;
    W(0x6A28, 0); L818A56();
  }
  function convLand(along, k) {
    if (landed() && !convOff() && !(convPart() & 0x8000)) { W(along, w(along) + rwd(k)); L829EE3(); tag("conveyor-land"); }
    if (stopReason) return;
    W(0x6A28, 0); L818905();
  }
  // spikes ($05): a hurt (Kirby's state, a sound, a life counter outside the ball) and the spin cut ($82A55E / $82A576)
  function L82A576() {
    if (w(0xD9C8) !== 0x0A) { W(0xD9D0, 0); W(0xD9CC, 0); W(0xD9CE, 0); W(0x6A6C, 0x6F); events.push({ pass: n + 1, spikes: w(0xD9FC) }); hurt = 0x13; tag("spikes"); }
    L818905();
  }
  const L82A55E = () => (w(0xD9C8) === 0x0A || !landed() ? L818905() : L82A576());
  // the cup ($08, put in the layer at run time by $828BC0 on the last enemy's cell; create(..., { cup })) ------------
  const zlt = (hi, lo) => (w(0xD9FA) !== hi ? w(0xD9FA) < hi : w(0xD9F8) < lo);             // z < (hi:lo)
  const zge = (hi, lo) => (hi !== w(0xD9FA) ? hi >= w(0xD9FA) : lo >= w(0xD9F8));       // (hi:lo) >= z
  function L82B048() {                       // the cup object's touch flag
    const x = w(0x180B);
    if (!inBox(0x4000, 0xC000, 0x4000, 0xC000)) { W(0x6A68 + x, 0); W(0x6A0C + x, 0); return; }
    if (w(0xD9EC)) { C = 0; const lo = adc(0x2D41, w(0xDA06)), hi = adc(w(0xDA08), 0); if (!zge(hi, lo)) { W(0x6A68 + x, 0); W(0x6A0C + x, 0); return; } }
    if (!w(0x6A68 + x)) W(0x6A68 + x, 1);
  }
  function L82AFE9() {                       // the bowl: the ground lowered by a 32 x 32 table of one quarter of the cell
    let yf = w(0xD9F4); if (yf & 0x8000) yf ^= 0xFFFF;
    let xf = w(0xD9F0); if (xf & 0x8000) xf ^= 0xFFFF;
    const a = rwd(0x888990 + ((yf >> 4 & 0x07C0) + ((xf >> 8 & 0xFC) >> 1)));
    C = 1; W(0xDA06, sbc(w(0xDA06), a)); W(0xDA08, sbc(w(0xDA08), 0));
    return a;
  }
  function L82AF51() {                       // a pull to the middle of the cell
    W(0xD9D4, mul7A9(neg(w(0xD9F0) ^ 0x8000), rwd(0x82AF8E)) + w(0xD9D4));
    W(0xD9D6, mul7A9(neg(w(0xD9F4) ^ 0x8000), rwd(0x82AF8E)) + w(0xD9D6));
    L818E60();
  }
  const mul367 = (a, x) => { mul378(a, x); if (a & 0x8000) W(0x38A0, w(0x38A0) + x); return w(0x38A0); };
  function L82AF09() {                       // dropping onto the bowl: the speed into a hop, damped
    const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
    W(0xD9D8, mul367(rwd(0x82AF8A), ax + ay & 0xFFFF));
    W(0xD9D4, mul367(rwd(0x82AF8C), w(0xD9D4)));
    W(0xD9D6, mul367(rwd(0x82AF8C), w(0xD9D6)));
    L82AF51();
  }
  function L82AD36() {
    L82B048();
    if (w(0xD9C8) === 0x0A) { stopReason = "not simulated: the cup with ability 10"; return; }
    const a = L82AFE9();
    if (!a) { W(0x6B7E, 0); W(0xDA4A, 0); return L818A56(); }
    W(0x6B7E, a);
    if (a !== 0x5000) {
      const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
      if ((ax + ay & 0xFFFF) < 0x300) { L82AF51(); tag("cup-roll"); return L818A56(); }
    }
    W(0xD9D8, 0); W(0xD9EC, 1); tag("cup-hop"); L81899F();
  }
  function L82AE61() {                       // dropping into the cup
    tag("cup-sink");
    W(0xD9D8, w(0xDA38) + w(0xD9D8));
    if (w(0xD9D8) & 0x8000) { C = 0; adc(w(0xD9F8), w(0xD9D8)); adc(w(0xD9FA), 0xFFFF); if (!C) W(0xD9D8, neg(w(0xD9F8))); }
    if (!(w(0x6B82) | w(0x6B80))) { L82AFE9(); W(0x6B80, w(0xDA06)); W(0x6B82, w(0xDA08)); }
    let a; if (w(0x6B82) !== w(0xD9FA)) { a = w(0x6B82); if (a < w(0xD9FA)) return; } else { a = w(0x6B80); if (a < w(0xD9F8)) return; }
    W(0xD9F8, a); W(0xD9FA, w(0x6B82));     // the high word stands in for the low one when they differ, as in the cart
    W(0xD9D8, 0); W(0xD9D4, 0); W(0xD9D6, 0);
    W(0xDA4A, w(0xDA4A) + 1); W(0xDA6A, 0xFFFF);
    events.push({ pass: n + 1, cup: w(0xD9FC) }); holed = true; tag("cup-in");
  }
  function L82AD8E() {
    L82B048();
    if (w(0xDA4A)) return L82AE61();
    if (w(0xD9C8) === 0x0A) { stopReason = "not simulated: the cup with ability 10"; return; }
    const a = L82AFE9(); W(0x6B7E, a);
    const out = () => { W(0xDA4A, 0); L818905(); };
    if (!a) return out();
    if (a !== 0x5000) {
      if (!zge(w(0xDA08), w(0xDA06))) return out();
      L82AF09(); tag("cup-drop"); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08)); return L81899F();
    }
    C = 0; const lo = adc(w(0xDA06), rwd(0x82AEF3)), hi = adc(w(0xDA08), 0);
    if (!zge(hi, lo)) return out();
    W(0xDA4A, 1); W(0xD9EC, 1); tag("cup-fall"); W(0xD9D8, w(0xDA38) + w(0xD9D8));
    W(0x6B80, w(0xDA06)); W(0x6B82, w(0xDA08));
    W(0xDA6C, 7); W(0xDA70, 7);              // $82AD13 (the rest of it is the cup's sprite)
    W(0xD9D4, 0); W(0xD9D6, 0); W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
    W(0xDA38, rwd(0x80DB6D)); if (w(0xD9C6) === 2 || w(0xD9C6) === 0x10) W(0xD9C6, 0);    // $82B027
  }
  // water ($60-$6F; $69CA set = the hole's water switch thrown, the water gone) ---------------------------------------
  function L8283DD() {                       // $69CC: 0 on the bank, 1 at the edge, 2 in the water
    const c = w(0xDA0A) - 0x60 & 0xFFFF;
    const t = c < 0x10 ? rwd(0x8283EE + c * 2) : 0;
    const xf = w(0xD9F0), yf = w(0xD9F4);
    let r;
    if (t === 0x848C) r = 2;
    else if (t >= 0x8410 && t <= 0x8427) {
      const v = t === 0x8410 ? yf : t === 0x8415 ? neg(xf) : t === 0x841E ? neg(yf) : xf;
      r = v < 0xE000 ? 2 : 0;
    } else if (t >= 0x8436 && t <= 0x8462 || t >= 0x8493 && t <= 0x84BF) {
      const k = (t - (t >= 0x8493 ? 0x8493 : 0x8436)) & 0xFFFF;
      const nx = k === 0 || k === 0x0D, ny = k === 0x0D || k === 0x1F;            // which of x and y are mirrored
      const X = nx ? neg(xf) : xf, Y = ny ? neg(yf) : yf;
      if (t < 0x8493) r = X >= 0xF000 || Y >= 0xF000 ? 0 : X >= 0xE000 || Y >= 0xE000 ? 1 : 2;
      else r = X >= 0xF000 && Y >= 0xF000 ? 0 : X < 0xE000 ? 2 : Y >= 0xE000 ? 1 : 2;
    } else { stopReason = "not simulated: water code $" + w(0xDA0A).toString(16) + " (the cart hangs on it)"; r = 0; }
    W(0x69CC, r); return r;
  }
  function L8283B9() {                       // the water's surface: $57AD above the cell's height step
    const x = (w(0xDA00) + (w(0xDA0A) === 0x61 ? 1 : 0)) << 1 & 0xFFFF;
    C = 0; W(0x69CE, adc(0x57AD, rwd(0x888000 + x))); W(0x69D0, adc(0, rwd(0x8880C8 + x)));
  }
  const asr = v => (v >> 1 | v & 0x8000) & 0xFFFF;
  function L82858D(a) {                      // entering: halved at the edge, an eighth in open water
    if (a === 1) { for (const v of [0xD9D4, 0xD9D6, 0xD9D8]) W(v, asr(w(v))); return; }
    for (const v of [0xD9D4, 0xD9D6, 0xD9D8]) { const x = w(v), q = (x & 0x8000 ? neg(x) : x) >> 3; W(v, x & 0x8000 ? neg(q) : q); }
  }
  function damp(k, vs) { for (const v of vs) { mul342(w(v), k); W(v, w(v) - w(0x389F)); } }
  const L828344 = () => damp(rwd(0x80DD6B), [0xD9D4, 0xD9D6]), L82836E = () => damp(rwd(0x80DD69), [0xD9D4, 0xD9D6, 0xD9D8]);
  function L828228() {                       // skips left: top spin 4 or more from neutral, with spin still on the ball
    let y = 0xFFFF;
    if (w(0xD9CE) | w(0xD9CC)) {
      let a = w(0x6B58 + w(0x180B)) - 6 & 0xFFFF; if (a & 0x8000) a = neg(a);
      if (a && a >= 4) { y = 1; if (a >= 6) y = 2; }
    }
    W(0x69DC, y);
  }
  const atSurface = () => { W(0xD9F8, w(0x69CE)); W(0xD9FA, w(0x69D0)); };
  function L828256() {                       // a skip (C set) or a bounce off a wall-side water cell
    const a = w(0x69DC);
    if (a & 0x8000) return false;
    if (a) {
      const x = a << 1, hi = w(0x6B58 + w(0x180B)) >= 7;
      Dw(0x00, rwd((hi ? 0x828330 : 0x828324) + x)); W(0xD9D8, rwd((hi ? 0x828336 : 0x82832A) + x));
      W(0xD9D4, mul7A9(rwd(0x80A656 + (w(0xD9DA) << 1 & 0xFFFF)), d(0x00)));
      W(0xD9D6, mul7A9(rwd(0x80A5A2 + (w(0xD9DA) << 1 & 0xFFFF)), d(0x00)));
      W(0x6A6C, 0x48); W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
      W(0x69DC, w(0x69DC) - 1); atSurface(); tag("skip"); events.push({ pass: n + 1, skip: w(0xD9FC) }); return true;
    }
    const x = w(0xDA76); if (x & 0x8000) return false;
    Dw(0x00, rwd(0x82833C + x)); Dw(0x02, rwd(0x828340 + x));
    W(0xD9D4, mul367(d(0x02), w(0xD9D4)));
    mul367(d(0x00), w(0xD9D6));              // worked out and dropped: $D9D6 is left as it was
    W(0xD9D8, neg(mul367(d(0x02), w(0xD9D8))));
    W(0x6A6C, 0x48); atSurface(); tag("water-wall"); return true;
  }
  function L8284DB() {                       // fast and flat: off the water
    let z = w(0xD9D8); if (z & 0x8000) z = neg(z);
    if (z >= 0x980) return false;
    const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
    if ((ax + ay & 0xFFFF) < 0x7C0) return false;
    W(0x6A6C, 0x48); W(0xDA04, 0); tag("water-bounce");
    const k = w(0xDA76) & 0x8000 ? 0xE180 : rwd(0x828589 + w(0xDA76));
    W(0xD9D4, mul367(k, w(0xD9D4))); W(0xD9D6, mul367(k, w(0xD9D6)));
    W(0xD9D8, neg(mul367(0xE800, w(0xD9D8))));
    W(0xD9FA, w(0x69D0)); W(0xD9F8, w(0x69CE));
    W(0xD9CC, asr(w(0xD9CC))); W(0xD9CE, asr(w(0xD9CE)));
    events.push({ pass: n + 1, bounce: w(0xD9FC) }); return true;
  }
  function splash() {                        // $8280A5 / $8281C2: in (the cart then waits for the next frame)
    tag("water-in"); L82858D(w(0x69CC)); W(0xD9EE, 1); W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
    events.push({ pass: n + 1, water: w(0xD9FC) });
  }
  const wasWater = () => { const a = w(0xDA2A); return a >= 0x60 && a < 0x70; };
  function L828000() {
    if (w(0x69CA)) return L818A56();
    W(0x69D2, w(0xDA06)); W(0x69D4, w(0xDA08)); W(0x69D6, w(0xDA04));
    if (w(0x69DA) || w(0xD9C8) === 6) { if (L8283DD()) { L8283B9(); W(0xDA06, w(0x69CE)); W(0xDA08, w(0x69D0)); W(0xDA04, 0); W(0x69D8, 1); W(0xDA3A, w(0xDA3A) >> 2); } else W(0x69D8, 0); return L818A56(); }
    if (w(0xD9C8)) { stopReason = "not simulated: water with ability " + w(0xD9C8); return; }
    if (!wasWater()) { W(0xD9D8, 0); W(0xD9EC, 1); tag("water-fall"); return; }     // rolled in from the bank: falls
    W(0x69DC, 0xFFFF);
    if (!w(0xD9EE)) { if (!L8283DD()) return L818A56(); splash(); W(0xD9D8, 0); W(0x6A6C, 0x49); return; }
    if (L8283DD()) { L828344(); tag("water-roll"); return L818A56(); }
    W(0xD9EE, 0); L818A56();
  }
  function L8280F6() {
    if (w(0x69CA)) return L818905();
    W(0x69D2, w(0xDA06)); W(0x69D4, w(0xDA08)); W(0x69D6, w(0xDA04));
    if (!wasWater()) L828228();
    const floor = () => { if (!L8283DD()) { W(0x69D8, 0); return L818905(); } L8283B9(); W(0xDA06, w(0x69CE)); W(0xDA08, w(0x69D0)); W(0xDA04, 0); W(0x69D8, 1); L818905(); };
    if (w(0x69DA)) return w(0xD9EE) ? L818905() : floor();
    if (w(0xD9C8) === 6) return floor();
    if (w(0xD9EE)) {                         // $8281F9: under water
      L8283B9();
      if (zlt(w(0x69D0), w(0x69CE))) { L82836E(); tag("water-under"); return L818905(); }
      tag("water-out"); W(0xD9EE, 0); L828228(); W(0x6A6C, 0x49); return L818905();
    }
    if (!L8283DD()) return L818905();
    L8283B9();
    if (!zlt(w(0x69D0), w(0x69CE))) return L818905();
    if (w(0xD9C8) === 0) { if (L828256()) return; if (L8284DB()) return; }
    else if (w(0xD9C8) === 9) { stopReason = "not simulated: water with ability 9"; return; }
    splash(); W(0x6A6C, w(0xD9D8) >= 0xFEA0 ? 0x49 : 0x4C);
  }
  // turning tiles ($70-$7B): a sideways push round the cell's middle where the tile's bitmap ($889190) is set; $74-$7B
  // turn with the switch ($6A2A: $74-$77 when it is on, $78-$7B when it is off)
  let b6 = 0;
  function L82A086() {
    let a = w(0xD9F4) - 0x8000 & 0xFFFF; if (a & 0x8000) a = neg(a);
    const ba = (a >> 8 & 0xFF) >> 1 << 3;
    let b = w(0xD9F0) - 0x8000 & 0xFFFF; if (b & 0x8000) b = neg(b);
    const b0 = (b >> 8 & 0xFF) >> 1;
    b6 = rb(0x889190 + (b0 >> 3) + ba);          // $82A0C7 STA $B6: overwrites the factor the caller left in $B6
    return rb(0x808815 + (b0 & 7)) & b6;
  }
  function L82A111(k) {
    const x0 = w(0xD9F0) ^ 0x8000, y0 = w(0xD9F4) ^ 0x8000;
    const ang = atan(x0, y0);
    let p06 = neg(rwd(0x80A5A2 + (ang << 1 & 0xFFFF))); const p08 = rwd(0x80A656 + (ang << 1 & 0xFFFF));
    const r = (x0 & 0x8000 ? neg(x0) : x0) + (y0 & 0x8000 ? neg(y0) : y0) & 0xFFFF;
    const p04 = mul367(r, k);
    mul378(p04, p06); p06 = w(0x38A0);
    mul378(p04, p08);
    return [p06, w(0x38A0)];
  }
  function turn(k, plus) {
    const [x, y] = L82A111(k); tag("turn");
    if (plus) { W(0xD9D4, x + w(0xD9D4)); W(0xD9D6, y + w(0xD9D6)); } else { W(0xD9D4, neg(x) + w(0xD9D4)); W(0xD9D6, neg(y) + w(0xD9D6)); }
    L818E60();
  }
  function whirlRoll(on, k, plus) {
    if (on !== null && !w(0x6A2A) === on) return L818A56();     // on: run when the switch is on (true) / off (false)
    if (!L82A086()) return L818A56();
    const ab = w(0xD9C8); if (ab) { stopReason = "not simulated: turning tile with ability " + ab; return; }
    turn(b6, plus); L818A56();      // the cart reloads $B6, not the $80DDED/$80DDF1 factor (see L82A086)
  }
  function whirlLand(on, k, plus) {
    if (on !== null && !w(0x6A2A) === on) return L818905();
    if (!zlt(w(0xDA08), w(0xDA06)) || !L82A086()) return L818905();
    const ab = w(0xD9C8); if (ab) { stopReason = "not simulated: turning tile with ability " + ab; return; }
    turn(rwd(k), plus); L81892B();                 // landing keeps its factor in $00, which $82A086 leaves alone
  }
  // the turning tiles' switch ($5A/$5B): flips $6A2A once per visit to the middle of the cell ($82A175 / $82A1B1)
  function flip() { tag("switch"); W(0x6A2A, w(0x6A2A) ^ 1); W(0x6A2C, w(0x6A2C) + 1); events.push({ pass: n + 1, switch: w(0x6A2A) }); }
  const midHalf = () => !((w(0xD9F0) - 0x4000 & 0x8000) || (w(0xD9F4) - 0x4000 & 0x8000));
  function L82A175() {
    if (!midHalf()) { W(0x6A2C, 0); return L818A56(); }
    if (!(w(0xD9FC) === w(0xDA1C) && w(0x6A2C))) flip();
    L818A56();
  }
  function L82A1B1() {
    if (!midHalf()) { W(0x6A2C, 0); return L818905(); }
    if (zlt(w(0xDA08), w(0xDA06)) && !(w(0xD9FC) === w(0xDA1C) && w(0x6A2C))) flip();
    L818905();
  }
  // warps ($B0-$B9): the middle of the cell sends the ball to the other cell of its pair ($B0-$B3 one pair, $B4-$B7
  // another, $B8, $B9), turned the way the exit's arrow points ($82AA02); three or four exits are drawn at random
  function L82AA02() {
    const c = w(0xDA0A), of = c < 0xB4 ? [0xB0, 0xB4] : c < 0xB8 ? [0xB4, 0xB8] : [c, c + 1], ex = [];
    for (let i = 0; i < width * depth; i++) if (m[0x8390 + i] >= of[0] && m[0x8390 + i] < of[1]) ex.push(i);
    if (ex.length !== 2) { stopReason = "not simulated: a warp with " + ex.length + " ends (the cart draws the exit at random)"; return; }
    const from = w(0xD9FC), to = ex[0] === from ? ex[1] : ex[0];
    W(0xD9F2, to % width); W(0xD9F6, Math.floor(to / width)); W(0xD9F0, 0x8000); W(0xD9F4, 0x8000);
    L819479(); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08));
    events.push({ pass: n + 1, warp: from, to }); tag("warp");
    if (c >= 0xB8) return;
    const k = w(0xDA0A) - of[0], ang = rwd(0x82AC6C + k * 2);
    turnTo(ang, !(k & 1));
    if (w(0x6AD8)) return;                       // a fly shot's stored spin turns with it ($82AC4C)
    const vx = w(0xD9D4), vy = w(0xD9D6);
    W(0xD9D4, w(0xD9CC)); W(0xD9D6, w(0xD9CE)); L82ED3B(ang - w(0xDA2C) & 0xFFFF);
    W(0xD9CC, w(0xD9D4)); W(0xD9CE, w(0xD9D6)); W(0xD9D4, vx); W(0xD9D6, vy);
  }
  const L82AC74 = () => inBox(0x2800, 0xE000, 0x2800, 0xE000);
  function L82A980() {
    const x = 0x6A42 + w(0x180B);
    if (!L82AC74()) W(x, 0);
    else if (w(0xD9C8) !== 0x0A && landed() && !w(x)) {   // the UFO flies over warps
      W(x, 1);
      const vz = w(0xD9D8) & 0x8000 ? neg(w(0xD9D8)) : w(0xD9D8);
      if (!w(0xD9C8) && vz >= 0x900) W(0x6A6E, w(0xDA04));
      L82AA02(); if (stopReason) return;
    }
    L818905();
  }
  function L82A9DB() {
    const x = 0x6A42 + w(0x180B);
    if (!L82AC74()) W(x, 0); else if (w(0xD9C8) !== 0x0A && !w(x)) { W(x, 1); L82AA02(); if (stopReason) return; }
    L818A56();
  }
  // the water switch ($5C/$5D): flips $69CA (water off) once per visit ($82A3EB / $82A43E)
  const L82A540 = () => inBox(0x4800, 0xB800, 0x4800, 0xB800);
  function L82A45D() { W(0x69CA, w(0x69CA) ^ 1); tag("water-switch"); events.push({ pass: n + 1, drained: w(0x69CA) }); }
  function L82A3EB() {
    const x = 0x6A68 + w(0x180B), vz = w(0xD9D8);
    if (!landed() || !L82A540()) W(x, 0);
    else if (!w(x) && vz < 0xFDC0) {
      if (vz < 0xF700 && (w(0xD9C8) === 0 || w(0xD9C8) === 7)) { W(0x6A6E, w(0xDA04)); W(0x6A70, w(0x6A70) + 1); }
      W(x, 1); L82A45D();
    }
    L818905();
  }
  function L82A43E() { const x = 0x6A68 + w(0x180B); if (!L82A540()) W(x, 0); else if (!w(x)) { W(x, 1); L82A45D(); } L818A56(); }
  // ---- Gordos and Krackos. Rail Gordos ($80-$8F), bobbing ones ($90-$97, a 198-frame cycle) and Kracko's lightning run
  // on their own clock, from before the shot: the ball goes on as if they were elsewhere, and `moving` events say
  // where one could be in the way. The Gordo on a lone post ($A2) and Kracko's body stand still and are simulated.
  function moving() { const c = w(0xD9FC); tag("moving"); if (lastMoving !== c) { lastMoving = c; events.push({ pass: n + 1, moving: c }); } }
  function hitBox(lift) {                    // $82E701: the ball against a Gordo in the middle of this cell
    Dw(0x40, 0x8000 - w(0xD9F0)); Dw(0x44, 0x8000 - w(0xD9F4));
    Dw(0x1C, 0);
    if (Math.abs(0x8000 - w(0xD9F0)) >= 0x58E0) return false;
    Dw(0x1C, 1);
    if (Math.abs(0x8000 - w(0xD9F4)) >= 0x58E0) return false;
    Dw(0x1C, 2);
    const dz = (w(0xDA08) * 65536 + w(0xDA06) + lift) - (w(0xD9FA) * 65536 + w(0xD9F8));
    Dw(0x48, dz & 0xFFFF);
    if (Math.abs(dz) >= 0x58E0) return false;
    Dw(0x1C, 3); return true;
  }
  const sin = a => rwd(0x80A5A2 + (a << 1 & 0xFFFF)), cos = a => rwd(0x80A656 + (a << 1 & 0xFFFF));
  const abs = v => (v & 0x8000 ? neg(v) : v);
  function minSpeed(x, y, min) {             // $82EF23 / $829728: at least min, by whole multiples
    const ax = abs(x), ay = abs(y); let bx = ax, by = ay;
    if ((ax + ay & 0xFFFF) >= min) return [x, y];
    if (!(ax + ay)) { mul378(cos(w(0xD9E2)), min); const r = w(0x38A0); mul378(sin(w(0xD9E2)), min); return [r, w(0x38A0)]; }
    do { bx += ax; by += ay; } while (bx + by < min);
    return [x & 0x8000 ? neg(bx) : bx, y & 0x8000 ? neg(by) : by];
  }
  function minRise(v, min) {                 // $82EF9B: the same for one part (a negative one comes back 1 lower)
    const a = abs(v); let b2 = a; if (!v) return 0;
    while (b2 < min) b2 += a;
    return v & 0x8000 ? b2 ^ 0xFFFF : b2;
  }
  const sm = (a, x) => { mul378(abs(a), x); W(0x389E, asl(w(0x389E))); const r = rol(w(0x38A0)); return a & 0x8000 ? neg(r) : r; };
  // $82E7B0: two equal balls hit: the parts along the line between them ($40/$44/$48) are swapped. v = this ball's
  // speed, u = the other's; returns [v after, u after]
  function collide(v, u) {
    const F = 0xFFFF, a1 = atan(d(0x48), d(0x44)), s1 = sin(a1), c1 = cos(a1);
    const a2 = atan(sm(d(0x44), s1) + sm(d(0x48), c1) & F, d(0x40)), s2 = sin(a2), c2 = cos(a2);
    const r66 = sm(c1, c2), r68 = sm(c1, s2), r6A = sm(s1, c2), r6C = sm(s1, s2);
    const into = ([x, y, z]) => [sm(x, c2) - sm(y, r6C) - sm(z, r68) & F, sm(y, c1) - sm(z, s1) & F, sm(x, s2) + sm(y, r6A) + sm(z, r66) & F];
    const back = (p, q, r) => [sm(p, c2) + sm(r, s2) & F, sm(q, c1) + sm(r, r6A) - sm(p, r6C) & F, sm(r, r66) - sm(p, r68) - sm(q, s1) & F];
    const V = into(v), U = into(u);
    return [back(V[0], V[1], U[2]), back(U[0], U[1], V[2])];
  }
  function gordoHurt() { hurt = 0x14; W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0); events.push({ pass: n + 1, gordo: w(0xD9FC) }); tag("gordo"); }   // $829C8D
  function L829858() {
    if (!hitBox(rwd(0x82967B))) W(0x6A22, 0);
    else if (!w(0x6A22)) {
      const [x, y] = minSpeed(w(0xD9D4), w(0xD9D6), 0x800);
      const u = collide([x, y, w(0xD9D8)], [0, 0, 0])[1].map(v => v ^ 0xFFFF);
      const [vx, vy] = minSpeed(u[0], u[1], 0x800);
      W(0xD9D4, vx); W(0xD9D6, vy); W(0xD9D8, minRise(u[2], 0x300));
      W(0x6A22, 1); gordoHurt();
    }
    L818905();
  }
  function L82987B() {
    if (!hitBox(rwd(0x82967B))) W(0x6A22, 0);
    else if (!w(0x6A22)) {
      const [x, y] = minSpeed(w(0xD9D4), w(0xD9D6), 0x800);
      W(0xD9D4, x); W(0xD9D6, y); W(0x6A22, 1);
      const t = 0x889390 + atan(w(0xD9F0) ^ 0x8000, w(0xD9F4) ^ 0x8000) * 12, k = i => rwd(t + i);     // $82E6B4
      Dw(0x4C, k(0)); Dw(0x4E, k(2)); Dw(0x52, k(2)); Dw(0x50, k(4)); Dw(0x58, k(4)); Dw(0x54, k(6)); Dw(0x56, k(8)); Dw(0x5A, k(8)); Dw(0x5C, k(10));
      L818DAF(); L818E60(); gordoHurt(); return;
    }
    L818A56();
  }
  function bobbing(next) {                    // $829653 / $829693: over or beside one of the 12 heights it bobs through
    let near = false;
    for (let i = 0; i < 12; i++) near = hitBox(rwd(0x82967B + i * 2)) || near;
    if (near) moving();
    if (d(0x1C) < 2) lastMoving = -1;
    W(0xD9C2, d(0x1C) >= 2 ? 1 : 0); W(0x6A22, 0); W(0x6A24, Math.min(d(0x1C), 2)); next();
  }
  // $82997E: on the line of a rail piece: straight ones, and the quarter turns' bitmap at $88A470
  function railLane() {
    const x = w(0xD9F0), y = w(0xD9F4), k = rb(0x829A9D + w(0xDA0A) - 0x80), within = v => v >= 0x2800 && v < 0xD800;
    const curve = (bx, by) => {
      const i = v => Math.abs((v || 1) - 0x8000) >> 9, a = i(bx);
      return !!(rb(0x88A470 + (a >> 3) + i(by) * 8) & rb(0x808815 + (a & 7)));
    };
    const corner = (bx, by) => bx < 0xD800 && by < 0xD800 && (bx >= 0x2800 || by >= 0x2800) && (!(bx & by & 0x8000) || curve(bx, by));
    const X = x ^ 0xFFFF, Y = y ^ 0xFFFF;
    return [() => within(x), () => within(y), () => corner(X, y), () => corner(X, Y), () => corner(x, Y), () => corner(x, y),
      () => (y < 0x8000 ? curve(x, y) : within(x)), () => (x >= 0x8000 ? curve(x, y) : within(y)),
      () => (y >= 0x8000 ? curve(x, y) : within(x)), () => (x < 0x8000 ? curve(x, y) : within(y))][k]();
  }
  const upTo = lift => (w(0xD9FA) - w(0xDA08)) * 65536 + w(0xD9F8) - w(0xDA06) <= lift;       // ball at most lift above the ground
  function L8298F8() { W(0x6A22, 0); if (railLane()) { if (upTo(0xC000)) moving(); } else lastMoving = -1; L818905(); }
  function L829940() { W(0x6A22, 0); if (railLane()) { W(0xD9C2, 1); moving(); } else { W(0xD9C2, 0); lastMoving = -1; } L818A56(); }
  // Kracko ($AC-$AE): the body is a diamond $4800-$F000 above the ground ($82884A, $8287C9), the lightning under it
  function diamond(x, y) { return y >= x - 0x6000 && x + y < 0x1A000 && y < x + 0x6000 && x + y >= 0x6000; }
  function mirror(a) {                       // $82EDE9: the speed mirrored in a line at a degrees
    const h = (c, v) => { mul378(c, v); return w(0x38A0) << 1 & 0xFFFF; }, r = 0x168 - a, x = w(0xD9D4), y = w(0xD9D6);
    const p = h(cos(r), x) - h(sin(r), y) & 0xFFFF, q = h(sin(r), x) + h(cos(r), y) & 0xFFFF;
    W(0xD9D4, h(cos(a), p) + h(sin(a), q)); W(0xD9D6, h(sin(a), p) - h(cos(a), q));
  }
  function L828656() { W(0xD9C2, 0); W(0x69C6 + w(0x180B), 0); if (midHalf2()) moving(); else lastMoving = -1; L818A56(); }
  function L8286B9() {
    const x = w(0xD9F0), y = w(0xD9F4);
    if (!upTo(0x4800) && upTo(0xF000) && diamond(x, y)) {
      const side = diamond(w(0xDA10), w(0xDA14)) ? 0 : x < 0x6000 && y < 0x6000 ? 4 : x >= 0xA000 && y >= 0xA000 ? 2 : w(0xDA02) < 2 ? 1 : 3;
      W(0xDA54, w(0xDA54) + 1); W(0xD9D0, 0); W(0xD9CE, 0); W(0xD9CC, 0); W(0x6A6C, 0x7C);
      if (side === 0) { W(0xD9D8, minRise(neg(w(0xD9D8)), 0x300)); const [vx, vy] = minSpeed(w(0xD9D4), w(0xD9D6), 0x800); W(0xD9D4, vx); W(0xD9D6, vy); }
      else mirror(side & 1 ? 0x2D : 0x87);
      L8187B2(); W(0xD9C2, 0); hurt = 0x14; events.push({ pass: n + 1, kracko: w(0xD9FC) }); tag("kracko");
      return L81899F();
    }
    W(0xD9C2, 0); W(0x69C6 + w(0x180B), 0);
    if (midHalf2() && upTo(0x4800)) moving(); else lastMoving = -1;
    L818905();
  }
  const midHalf2 = () => inBox(0x4000, 0xC000, 0x4000, 0xC000);
  const handler = (t, code) => { const q = off(t + code * 3); return rom[q] | rom[q + 1] << 8 | rom[q + 2] << 16; };
  const LANDS = { 0x8188F9: L8188F9, 0x818905: L818905, 0x828967: L828967, 0x828EFB: L828EFB, 0x828F77: L828F77, 0x828FF1: L828FF1, 0x8294D3: L8294D3,
    0x829342: () => { strip(0x80DDB7, true); L818905(); }, 0x82938E: () => { strip(0x80DDB7, false); L818905(); },
    0x82A5B1: L82A5B1, 0x82A55E: L82A55E, 0x82A1B1: L82A1B1, 0x82AD8E: L82AD8E, 0x8280F6: L8280F6, 0x82A980: L82A980, 0x82A3EB: L82A3EB, 0x829858: L829858,
    0x829653: () => bobbing(L818905), 0x8298F8: L8298F8, 0x8286B9: L8286B9,
    0x829FE3: () => whirlLand(null, 0x80DDEF, false),
    0x82A01A: () => whirlLand(null, 0x80DDEF, true),
    0x829FFF: () => whirlLand(null, 0x80DDF3, false),
    0x82A035: () => whirlLand(null, 0x80DDF3, true),
    0x829FD1: () => whirlLand(true, 0x80DDEF, false),
    0x82A008: () => whirlLand(true, 0x80DDEF, true),
    0x829FED: () => whirlLand(true, 0x80DDF3, false),
    0x82A023: () => whirlLand(true, 0x80DDF3, true),
    0x829FDA: () => whirlLand(false, 0x80DDEF, false),
    0x82A011: () => whirlLand(false, 0x80DDEF, true),
    0x829FF6: () => whirlLand(false, 0x80DDF3, false),
    0x82A02C: () => whirlLand(false, 0x80DDF3, true), 0x82A6C7: () => arrowLand(0x4800, 0xB7FF, 0x2800, 0xDFFF), 0x82A70B: () => arrowLand(0x2800, 0xDFFF, 0x4800, 0xB7FF),
    0x82A7DD: L82A7DD, 0x829DB3: () => convLand(0xD9D6, 0x829CB7), 0x829DD7: () => convLand(0xD9D4, 0x829CB5),
    0x829DFB: () => convLand(0xD9D6, 0x829CB5), 0x829E1F: () => convLand(0xD9D4, 0x829CB7) };
  const ROLLS = { 0x818A47: L818A47, 0x818A56: L818A56, 0x828967: L828967, 0x828963: L818A56, 0x828F30: L828F30, 0x828F9D: L828F9D, 0x828FE3: L828FE3, 0x82957C: L82957C,
    0x829356: () => { strip(0x80DD8B, true); L818A56(); }, 0x8293A2: () => { strip(0x80DD8B, false); L818A56(); },
    0x82A5E6: L82A5E6, 0x82A576: L82A576, 0x82A175: L82A175, 0x82AD36: L82AD36, 0x828000: L828000, 0x82A9DB: L82A9DB, 0x82A43E: L82A43E, 0x82987B: L82987B,
    0x829693: () => bobbing(L818A56), 0x829940: L829940, 0x828656: L828656,
    0x829F0B: () => whirlRoll(null, 0x80DDED, false),
    0x829F3D: () => whirlRoll(null, 0x80DDED, true),
    0x829F24: () => whirlRoll(null, 0x80DDF1, false),
    0x829F56: () => whirlRoll(null, 0x80DDF1, true),
    0x829EF9: () => whirlRoll(true, 0x80DDED, false),
    0x829F2B: () => whirlRoll(true, 0x80DDED, true),
    0x829F12: () => whirlRoll(true, 0x80DDF1, false),
    0x829F44: () => whirlRoll(true, 0x80DDF1, true),
    0x829F02: () => whirlRoll(false, 0x80DDED, false),
    0x829F34: () => whirlRoll(false, 0x80DDED, true),
    0x829F1B: () => whirlRoll(false, 0x80DDF1, false),
    0x829F4D: () => whirlRoll(false, 0x80DDF1, true), 0x82A74F: () => arrowRoll(0x6000, 0x9FFF, 0x2800, 0xDFFF), 0x82A783: () => arrowRoll(0x2800, 0xDFFF, 0x6000, 0x9FFF),
    0x82A88C: L82A88C, 0x829CBF: () => convRoll(0xD9D4, 0xD9D6, false), 0x829CFC: () => convRoll(0xD9D6, 0xD9D4, true),
    0x829D39: () => convRoll(0xD9D4, 0xD9D6, true), 0x829D76: () => convRoll(0xD9D6, 0xD9D4, false) };
  function land(code) {
    const h = handler(0x818136, code);
    if (LANDS[h]) return LANDS[h]();
    stopReason = "not simulated: landing on terrain $" + code.toString(16).padStart(2, "0") + " (handler $" + h.toString(16) + ")";
  }
  function roll(code) {
    const h = handler(0x818451, code);
    if (ROLLS[h]) return ROLLS[h]();
    stopReason = "not simulated: rolling on terrain $" + code.toString(16).padStart(2, "0") + " (handler $" + h.toString(16) + ")";
  }
  // ---- one pass of $81801C
  function pass() {
    if (w(0xD9C8) && w(0xD9C8) < 0x0C && !ability) { stopReason = "not simulated: ability " + w(0xD9C8); return; }
    for (const a of [0xDA4E, 0xDA50, 0xDA52, 0xDA54, 0x6A70]) W(a, 0);
    L818751();
    W(0xD9DA, 0xFFFF);
    if (w(0xD9EC)) {
      L818805(); L818E60(); W(0xDA48, w(0xDA48) + 1); L819479(); L8187FB();
      W(0xDA3C, w(0xDA30)); W(0xDA3E, w(0xDA32));
      if (w(0xD9FA) & 0x8000) {
        if (w(0xD9FA) < 0xFFEF) { W(0xD9D2, 1); W(0xD9D4, 0); W(0xD9D6, 0); W(0xD9D8, 0); stopReason = "fell"; return; }
        return L81899F();
      }
      L819001();
      let toLand = null;                 // null: go on to $818085
      if (!(w(0xD9E6) & 0x8000)) {       // a wall: bounce off it unless well above the old ground
        C = 1; const lo = sbc(w(0xD9F8), w(0xDA26)); const hi = sbc(w(0xD9FA), w(0xDA28));
        if (!C) toLand = false; else if (!hi && lo < 0x2D41) toLand = false;
      }
      if (toLand === null) {
        W(0xD9E6, 0xFFFF);
        const a = w(0xDA4C);
        toLand = true;
        if (a && !(a & 0x8000)) toLand = w(0xD9FA) !== w(0xDA08) ? w(0xD9FA) >= w(0xDA08) : w(0xD9F8) >= w(0xDA06);
      }
      if (toLand) land(w(0xDA0A)); else L8188AF();
      L819BE5();
      return;
    }
    L8189C2(); L818E60(); L819479(); L8187FB();
    let a = w(0xDA04); const x = w(0xD9FE);
    if (x >= 8 && x < 0x0C) a = 9;
    a = w(0xD9C8) * 8 + rwd(0x818C12 + (a << 1 & 0xFFFF)) & 0xFFFF;
    W(0x6A72, a); W(0xDA3A, rwd(0x80DC49 + a));
    const r = L819001();
    if (w(0xD9E6) & 0x8000 && r === 0) roll(w(0xDA0A)); else L818A03();
    L819BE5();
  }

  // what the rest of the frame does to the ball block after the update ($82C05A on)
  let rest = 0, waits = false, ability = null;
  function frameEnd() {
    if (m[0xD9FA] & 0x80) W(0xD9D2, w(0xD9D2) | 1);                         // $81A518: below z 0 (or 128 up), out of bounds
    if (!(w(0xD9E6) & 0x8000)) { W(0xD9E6, 0xFFFF); W(0xD9E8, 0); }        // $81A2FE: the spark at a wall
    if (!w(0xD9EC)) {                                                     // $81A5CD: 30 passes at rest end the shot
      const ax = w(0xD9D4) & 0x8000 ? neg(w(0xD9D4)) : w(0xD9D4), ay = w(0xD9D6) & 0x8000 ? neg(w(0xD9D6)) : w(0xD9D6);
      const still = (ax + ay & 0xFFFF) < w(0xDA46);
      if (w(0xD9C2) && still && ++rest >= 300) waits = true;               // held by $D9C2: the shot goes on until something comes
      if (w(0xD9C2) || !still) { W(0xD9C0, 0); if (!still) rest = 0; }
      else { W(0xD9C0, w(0xD9C0) + 1); if (w(0xD9C0) >= 0x1E) W(0xD9BE, 1); }
    }
  }
  // Kirby hurt: states $13 (spikes) and $14 (a Gordo, Kracko) sit in the ability word for a moment and end by themselves
  function hurtTick() {                      // $82DE32, before the frame's own checks
    if (w(0xD9C6) < 0x0C) return;
    if (w(0xD9C6) === 0x13 && w(0xD9EC) && !(w(0xD9EE) && !w(0xDA0E))) {
      if (w(0xD784)) { W(0xD784, w(0xD784) - 1); return; }
      if (!w(0xDA4E)) return;
    }
    W(0xD9C6, 0); W(0xD9C8, 0);
  }
  function hurtStart(k) {                    // $82DB9A, after them ($D780): spikes throw the ball on, $474 a pass and up
    W(0xD9C6, k); W(0xD9C8, k); W(0xDA76, 0xFFFF); W(0xDA78, 0); W(0xDA38, rwd(0x80DC1D)); W(0xD9C2, 0);
    if (k !== 0x13) return;
    W(0xD9D4, mul7A9(cos(w(0xD9DA)), 0x474)); W(0xD9D6, mul7A9(sin(w(0xD9DA)), 0x474)); W(0xD9D8, 0x880); W(0xD9EC, 1); W(0xD784, 1);
  }
  // ---- hole and ball set-up
  const base = HOLES[version];
  const ptr = t => { const q = off(base + t * 0x300 + hole * 3); return rom[q] | rom[q + 1] << 8 | rom[q + 2] << 16; };
  const h = off(ptr(0));
  for (let i = 0; i < 32; i++) m[0x8B90 + i] = rom[h + i];
  [[1, 0x6B90], [2, 0x8390], [3, 0x7390], [4, 0x7B90]].forEach(([t, a]) => m.set(decomp(rom, ptr(t)).subarray(0, 0x800), a));
  const width = w(0x8B92), depth = w(0x8B94);
  // $82BA87: rail pieces ($80-$A2) are rebuilt from their neighbours' joins, in place, cell by cell; a piece with no
  // joined neighbour becomes $A2
  const join = i => { const c = m[0x8390 + i]; return c >= 0x80 && c < 0xA3 ? rb(0x82BB8B + c - 0x80) : 0; };
  for (let i = 0, col = 0; i < width * depth; i++, col = col + 1 === width ? 0 : col + 1) {
    const j = join(i); if (!j) continue;
    let k = 0;
    if (j & 1 && i - width >= 0 && join(i - width) & 4) k |= 1;
    if (j & 2 && col + 1 < width && join(i + 1) & 8) k |= 2;
    if (j & 4 && i + width < w(0x8B90) && join(i + width) & 1) k |= 4;
    if (j & 8 && col - 1 >= 0 && join(i - 1) & 2) k |= 8;
    if (!k) m[0x8390 + i] = 0xA2; else if (k !== j) m[0x8390 + i] = rb(0x82BB82 + (k & j));
  }
  // constants as $80C688 copies them, before every stroke; only an ability changes them
  const plainBall = () => { for (const [src, dsts] of [[0x80DD0D, [0xDA2E, 0xDA3A]], [0x80DD0F, [0xDA30, 0xDA3C]], [0x80DD11, [0xDA32, 0xDA3E]],
    [0x80DD13, [0xDA34, 0xDA40]], [0x80DD15, [0xDA36, 0xDA42]], [0x80DCFF, [0xDA44]], [0x80DD01, [0xDA46]], [0x80DB6D, [0xDA38]]])
    for (const a of dsts) W(a, rwd(src)); };
  plainBall();
  W(0xD9E4, 0xFFFF); W(0xD9E6, 0xFFFF); W(0xDA76, 0xFFFF); W(0x6A78, 0xFFFF); W(0x6A6C, 0xFFFF);
  W(0xD9B8, 6); W(0xD9BA, 6);
  W(0x6AC0, 2);                    // set by $82C024 when a shot is played (rail hits then keep the old direction)
  if (opts.cup != null) { if (!(opts.cup >= 0 && opts.cup < width * depth)) throw new Error("BallSim: cup cell " + opts.cup + " is not on this hole"); m[0x8390 + opts.cup] = 0x08; }
  // the ground friction index and word ($6A72/$DA3A) are carried over from before the shot: the cart's other ball mover
  // ($81AF82 -> $81B1F2) sets them at $81B245 from the slope it last rolled on, and the update only rewrites them on
  // rolling ground; a landing that goes straight into rolling ($818A56) reads the old one. Default: power-on ($80C688)
  if (opts.friction) { W(0x6A72, opts.friction[0]); W(0xDA3A, opts.friction[1]); }
  // the switches' starting states, from how many of each code the hole has ($82B345 counts them into $B3B8, $82BC59
  // reads them): the turning tiles' switch is on if the hole has $5B but no $5A; $69CA (water off) likewise for $5D/$5C
  const count = c => { let k = 0; for (let i = 0; i < width * depth; i++) if (m[0x8390 + i] === c) k++; return k; };
  if (!count(0x5A) && count(0x5B)) W(0x6A2A, 1);
  if (!count(0x5C) && count(0x5D)) W(0x69CA, 1);
  // the enemies ($40-$57, the $69DE list) and the cup the last one turns into
  const foes = new Set(); let cupAt = opts.cup != null ? opts.cup : -1, lastMoving = -1;
  if (cupAt < 0) for (let i = 0; i < width * depth; i++) if (m[0x8390 + i] >= 0x40 && m[0x8390 + i] < 0x58) foes.add(i);
  const foes0 = [...foes], cup0 = cupAt;
  let tee = -1;
  for (let i = 0; i < width * depth; i++) if (m[0x8390 + i] === 0x0C) { tee = i; break; }
  function place(cx, cy) {
    W(0xD9F2, cx); W(0xD9F0, 0x8000); W(0xD9F6, cy); W(0xD9F4, 0x8000);
    L819479(); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08)); W(0xD9EC, 0); L818751();
  }
  if (tee >= 0) place(tee % width, Math.floor(tee / width));

  const fresh = m.slice();
  const fx = (i, f) => s16(w(i)) + w(f) / 65536;
  function state() {
    return { pass: n, x: fx(0xD9F2, 0xD9F0), y: fx(0xD9F6, 0xD9F4), z: fx(0xD9FA, 0xD9F8),
      vx: s16(w(0xD9D4)), vy: s16(w(0xD9D6)), vz: s16(w(0xD9D8)), air: w(0xD9EC), cell: w(0xD9FC), shape: w(0xD9FE),
      code: w(0xDA0A), hits: events.length, end: ended };
  }
  const api = {
    ram: m, width, depth, tee, events, tags, foes,
    reset() { m.set(fresh); foes.clear(); for (const c of foes0) foes.add(c); cupAt = cup0; },     // the hole as create() left it
    keep() { return [m.slice(), [...foes], cupAt]; },     // between strokes: launch() plays on from where the ball lies, back() returns to a kept one
    back([ram, left, cup]) { m.set(ram); foes.clear(); for (const c of left) foes.add(c); cupAt = cup; },
    launch({ aim = 0, power = 32, spin = [6, 6], fly = false } = {}) {
      if (tee < 0) throw new Error("BallSim: this hole has no tee (code $0C)");
      if (!(power >= 1 && power <= 63) || !spin.every(v => v >= 0 && v <= 12)) throw new Error("BallSim: power is 1-63 and spin 0-12");
      aim = ((Math.round(aim) % 360) + 360) % 360;
      W(0xD9B4, aim); W(0xD9B6, fly ? 0x3C : 0); W(0x6B3A, power); W(0x6B50, spin[0]); W(0x6B52, spin[1]);
      W(0x6B54, spin[0]); W(0x6B58, spin[1]);          // $81C0CD: player 1's copies (the top one picks water skips)
      W(0x6AD8, fly ? 0 : 1);
      // $81C2E9: power = gauge table x $80DD03
      let x = rwd((fly ? 0x88A6F0 : 0x88A670) + (power << 1 & 0xFFFF));
      mul378(rwd(0x80DD03), x);
      let a = w(0x38A0); W(0x389E, rol(w(0x389E))); a = rol(a); W(0x389E, rol(w(0x389E))); a = rol(a);
      W(0x6ADC, a);
      // $81C1D5: spin
      Dw(0x04, w(0x6B50)); Dw(0x06, w(0x6B52));
      W(0xD9CC, 0); W(0xD9CE, 0); W(0xD9D0, 0);
      if (!w(0xD9B6)) {
        mul342(rwd(0x80DD31), rb(0x80DD24 + d(0x04))); W(0xD9CC, w(0x389F));
        mul342(w(0x6ADC), rb(0x80DD17 + d(0x06))); W(0xD9CE, w(0x389F));
        W(0xD9D0, w(0xD9CE) | w(0xD9CC));
      } else {
        let p = w(0x6ADC); p = lsr(p); Dw(0x02, p); p = lsr(p); C = 0; p = adc(p, d(0x02)); p = adc(p, rwd(0x80DD05)); p = asl(p); Dw(0x02, p);
        let t = rwd(0x80DD33 + (d(0x06) << 1 & 0xFFFF));
        if (t) {
          mul378(t, d(0x02));
          let s = rwd(0x80A656 + (w(0xD9B4) << 1 & 0xFFFF));
          Dw(0x00, w(0x389F)); mul342(d(0x00), xba(s)); W(0xD9CC, w(0x389F));
          s = rwd(0x80A5A2 + (w(0xD9B4) << 1 & 0xFFFF));
          mul342(d(0x00), xba(s)); W(0xD9CE, w(0x389F)); W(0xD9D0, w(0xD9D0) + 1);
        }
        t = rb(0x80DD4D + d(0x04));
        if (t) {
          mul342(d(0x02), t);
          let s = rwd(0x80A5A2 + (w(0xD9B4) << 1 & 0xFFFF));
          Dw(0x00, w(0x389F)); mul342(d(0x00), xba(s)); C = 0; W(0xD9CC, adc(w(0x389F), w(0xD9CC)));
          s = neg(rwd(0x80A656 + (w(0xD9B4) << 1 & 0xFFFF)));
          mul342(d(0x00), xba(s)); C = 0; W(0xD9CE, adc(w(0x389F), w(0xD9CE))); W(0xD9D0, w(0xD9D0) + 1);
        }
      }
      // $81BA0B: velocity
      Dw(0x04, w(0x6ADC)); Dw(0x00, w(0x6AD8) ? 0 : w(0xD9B6));
      mul378(d(0x04), rwd(0x80A5A2 + (d(0x00) << 1))); W(0x389E, asl(w(0x389E))); W(0xD9D8, rol(w(0x38A0)));
      mul378(d(0x04), rwd(0x80A656 + (d(0x00) << 1))); W(0x389E, asl(w(0x389E))); Dw(0x02, rol(w(0x38A0)));
      const comp = tb => {
        mul378(rwd(tb + (w(0xD9B4) << 1)), d(0x02));
        let a2 = w(0x38A0); const ng = a2 & 0x8000;
        if (ng) { W(0x389E, w(0x389E) ^ 0xFFFF); a2 = w(0x38A0) ^ 0xFFFF; }
        W(0x389E, asl(w(0x389E))); a2 = rol(a2);
        return ng ? neg(a2) : a2;
      };
      W(0xD9D4, comp(0x80A656)); W(0xD9D6, comp(0x80A5A2));
      W(0xD9EC, w(0x6AD8) ^ 1);
      L819479(); W(0xD9F8, w(0xDA06)); W(0xD9FA, w(0xDA08)); L818751();   // $81AA17: ground height, ball on it ($81BB3D), copy
      W(0xD9BE, 0); W(0xD9C0, 0); W(0xD9C2, 0); W(0xD9D2, 0);
      if (ability) { plainBall(); for (const a of [0xD9C6, 0xD9C8, 0xD9CA, 0xD768, 0xD76A, 0x69D8]) W(a, 0); }   // $80C53B: one use a stroke
      n = 0; ended = null; rest = 0; waits = false; stopReason = null; hurt = 0; holed = false; lastMoving = -1; events.length = 0;
      return state();
    },
    step() {
      if (ended) return state();
      if (n) W(0xDA2C, w(0xD9DA));     // the direction after the last pass, as the ball's record hands it over ($82F03E)
      const save = m.slice(0xD9B0, 0xDA80);
      stopReason = null;
      pass();
      if (stopReason && stopReason.startsWith("not simulated")) { m.set(save, 0xD9B0); ended = stopReason; return state(); }
      n++;
      if (ability) ability.frame();
      hurtTick(); frameEnd(); if (ability) ability.button(n); if (hurt) { hurtStart(hurt); hurt = 0; }
      if (stopReason) ended = stopReason;
      else if (holed) ended = "cup";
      else if (waits) ended = "not simulated: at rest where a Gordo comes by (the shot lasts until it does)";
      else if (w(0xD9BE)) ended = "stopped";
      else if (w(0xD9D2) & 1) ended = "out";
      return state();
    },
    run(max = 3000) { const out = []; for (let i = 0; i < max; i++) { const s = api.step(); out.push(s); if (s.end) break; } return out; },   // the last state carries the end, "not simulated: ..." included (its position is the pass before)
    set ability(h) { ability = h; },     // tools only (tools/ability.mjs): { frame(), button(pass) } run the cart's own ability code each pass
    setBlock(bytes, at = 0xD9B0) { m.set(bytes, at); ended = null; stopReason = null; },
    pass() { stopReason = null; pass(); return stopReason; },
    frameEnd,
    state,
  };
  return api;
}

const BallSim = {
  create, decomp,   // decomp: the same HAL unpacker, exposed so tools/holeview_check.mjs can compare it
  covered: {
    shapes: [0x00, 0x01, 0x02, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x1B],
    terrain: [0x00, 0x02, 0x04, 0x05, 0x08, 0x0C, 0x10, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x20, 0x21, 0x22, 0x23, 0x24, 0x28, 0x29, 0x2A, 0x2B, 0x2C, 0x2D, 0x30, 0x31, 0x32, 0x33, 0x34, 0x36, 0x37, 0x38, 0x3A, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x4B, 0x4C, 0x4D, 0x4E, 0x4F, 0x50, 0x51, 0x52, 0x5A, 0x5B, 0x5C, 0x5D, 0x61, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x6B, 0x6C, 0x6D, 0x6E, 0x6F, 0x74, 0x75, 0x80, 0x81, 0x94, 0x99, 0x9A, 0x9D, 0x9E, 0x9F, 0xA0, 0xA1, 0xA2, 0xAC, 0xAD, 0xAE, 0xB0, 0xB1, 0xB2, 0xB3, 0xB4, 0xB5, 0xB6, 0xB7, 0xB8],
  },
  notSimulated: {
    shapes: [],
    terrain: [0x90, 0x91, 0x95, 0x98],
  },
};
if (typeof module === "object" && module.exports) module.exports = BallSim;
else (typeof window !== "undefined" ? window : globalThis).BallSim = BallSim;
})();
