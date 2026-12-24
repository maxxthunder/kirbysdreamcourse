// A small 65816 that runs a routine of the cart on the ball simulator's memory (docs/js/ballsim.js, sim.ram): for the abilities,
// whose code is not ported. cpu(rom, ram, stubs).call(addr) starts with 16-bit registers, D = $1E00 (as in play) and data bank $7E, and returns
// at the routine's RTL. LoROM, no decimal mode, no interrupts. stubs: { address: f(r) } run instead of a JSL/JML/JSR there
// (sound, objects, waits). The hardware's multiply ($4202, $211B) and divide are there; other registers read 0.
// STUBS (US, EU): $80B542 sound, $808FB6 and $808F78 wait some frames, $80DFBA and $80E4F2 make an object (Y = its slot, here one nobody uses)
const slot = r => { r.Y = 0x7E; };
export const STUBS = { 0x80B542() {}, 0x808FB6() {}, 0x808F78() {}, 0x80DFBA: slot, 0x80E4F2: slot };

export function cpu(rom, ram, stubs = STUBS) {
  let A = 0, X = 0, Y = 0, S = 0, D = 0, DB = 0x7E, PB = 0, PC = 0, N = 0, V = 0, M = 0, XF = 0, Z = 0, C = 0, long = 0;
  let m7a = 0, m7l = 0, m7 = 0, wa = 0, div = 0, quo = 0, rem = 0, steps = 0;
  const r = { get A() { return A; }, set A(v) { A = v; }, get X() { return X; }, set X(v) { X = v; }, get Y() { return Y; }, set Y(v) { Y = v; } };
  const io = a => a === 0x2134 ? m7 & 255 : a === 0x2135 ? m7 >> 8 & 255 : a === 0x2136 ? m7 >> 16 & 255
    : a === 0x4214 ? quo & 255 : a === 0x4215 ? quo >> 8 : a === 0x4216 ? rem & 255 : a === 0x4217 ? rem >> 8 & 255 : 0;
  const rb = a => { const b = a >> 16 & 255, o = a & 0xFFFF;
    if (b === 0x7E || b === 0x7F) return ram[a & 0x1FFFF];
    if (o & 0x8000) return rom[(b & 0x7F) * 0x8000 + (o & 0x7FFF)];
    return (b & 0x40) ? 0 : o < 0x2000 ? ram[o] : io(o); };
  const wb = (a, v) => { const b = a >> 16 & 255, o = a & 0xFFFF; v &= 255;
    if (b === 0x7E || b === 0x7F) { ram[a & 0x1FFFF] = v; return; }
    if (b & 0x40 || o & 0x8000) return;
    if (o < 0x2000) ram[o] = v;
    else if (o === 0x211B) { m7a = (v << 8 | m7l) << 16 >> 16; m7l = v; }
    else if (o === 0x211C) { m7l = v; m7 = m7a * (v << 24 >> 24) & 0xFFFFFF; }
    else if (o === 0x4202) wa = v; else if (o === 0x4203) rem = wa * v;
    else if (o === 0x4204) div = div & 0xFF00 | v; else if (o === 0x4205) div = div & 255 | v << 8;
    else if (o === 0x4206) { quo = v ? Math.floor(div / v) : 0xFFFF; rem = v ? div % v : div; } };
  const rw = a => rb(a) | rb(a + 1) << 8, ww = (a, v) => { wb(a, v); wb(a + 1, v >> 8); };
  const f8 = () => { const v = rb(PB << 16 | PC); PC = PC + 1 & 0xFFFF; return v; }, f16 = () => f8() | f8() << 8, f24 = () => f16() | f8() << 16;
  const push8 = v => { ram[S] = v & 255; S = S - 1 & 0xFFFF; }, pull8 = () => { S = S + 1 & 0xFFFF; return ram[S]; };
  const push = v => { push8(v >> 8); push8(v); }, pull = () => pull8() | pull8() << 8;
  const nz = (v, w8) => { N = w8 ? v >> 7 & 1 : v >> 15 & 1; Z = (v & (w8 ? 255 : 0xFFFF)) === 0 ? 1 : 0; };
  const setA = v => { A = M ? A & 0xFF00 | v & 255 : v & 0xFFFF; nz(v, M); }, setX = v => { X = v & (XF ? 255 : 0xFFFF); nz(X, XF); }, setY = v => { Y = v & (XF ? 255 : 0xFFFF); nz(Y, XF); };
  const getP = () => N << 7 | V << 6 | M << 5 | XF << 4 | Z << 1 | C, setP = p => { N = p >> 7 & 1; V = p >> 6 & 1; M = p >> 5 & 1; XF = p >> 4 & 1; if (p & 8) throw new Error("cpu65816: decimal mode"); Z = p >> 1 & 1; C = p & 1; if (XF) { X &= 255; Y &= 255; } };
  const dp = i => f8() + D + i & 0xFFFF, ab = i => ((DB << 16) + f16() + i) & 0xFFFFFF;
  // the operand's address for the group of ORA/AND/EOR/ADC/STA/LDA/CMP/SBC, by the low 5 bits
  const ea = m => { switch (m) {
    case 0x01: return DB << 16 | rw(dp(X)); case 0x03: return f8() + S & 0xFFFF; case 0x05: return dp(0);
    case 0x07: { const p = dp(0); return rw(p) | rb(p + 2) << 16; } case 0x0D: return ab(0); case 0x0F: return f24();
    case 0x11: return (DB << 16) + rw(dp(0)) + Y & 0xFFFFFF; case 0x12: return DB << 16 | rw(dp(0)); case 0x13: return (DB << 16) + rw(f8() + S & 0xFFFF) + Y & 0xFFFFFF;
    case 0x15: return dp(X); case 0x17: { const p = dp(0); return (rw(p) | rb(p + 2) << 16) + Y & 0xFFFFFF; }
    case 0x19: return ab(Y); case 0x1D: return ab(X); case 0x1F: return f24() + X & 0xFFFFFF; } };
  const adc = b => { const s = M ? 0x80 : 0x8000, mask = s * 2 - 1, a = A & mask, t = a + b + C; V = (~(a ^ b) & (a ^ t) & s) ? 1 : 0; C = t > mask ? 1 : 0; setA(t & mask); };
  const cmp = (a, b, w8) => { const k = w8 ? 255 : 0xFFFF; a &= k; C = a >= b ? 1 : 0; nz(a - b & k, w8); };
  const rmw = (a, f) => { if (M) { const v = f(rb(a), 0x80, 255); nz(v, 1); wb(a, v); } else { const v = f(rw(a), 0x8000, 0xFFFF); nz(v, 0); ww(a, v); } };
  const rmA = f => setA(M ? f(A & 255, 0x80, 255) : f(A, 0x8000, 0xFFFF));
  const ASL = (v, s, k) => { C = v & s ? 1 : 0; return v << 1 & k; }, LSR = v => { C = v & 1; return v >> 1; };
  const ROL = (v, s, k) => { const c = C; C = v & s ? 1 : 0; return v << 1 & k | c; }, ROR = (v, s) => { const c = C; C = v & 1; return v >> 1 | (c ? s : 0); };
  const INC = (v, s, k) => v + 1 & k, DEC = (v, s, k) => v - 1 & k;
  const br = c => { const d = f8() << 24 >> 24; if (c) PC = PC + d & 0xFFFF; };
  const ldx = a => XF ? rb(a) : rw(a), stx = (a, v) => { XF ? wb(a, v) : ww(a, v); }, sta0 = a => { M ? wb(a, 0) : ww(a, 0); };
  const bit = v => { Z = (A & v & (M ? 255 : 0xFFFF)) === 0 ? 1 : 0; }, bitm = a => { const v = M ? rb(a) : rw(a); bit(v); N = v >> (M ? 7 : 15) & 1; V = v >> (M ? 6 : 14) & 1; };
  const tsb = (a, set) => { const v = M ? rb(a) : rw(a); bit(v); const t = set ? v | A : v & ~A; M ? wb(a, t) : ww(a, t); };
  const rtl = () => { PC = pull() + 1 & 0xFFFF; PB = pull8(); }, rts = () => { PC = pull() + 1 & 0xFFFF; };
  const go = (to, back) => { const s = stubs[to]; if (s) { s(r); if (back) back(); return; } PB = to >> 16; PC = to & 0xFFFF; };
  function op(o) {
    const lo = o & 0x1F;
    if (o & 1 && lo !== 0x0B && lo !== 0x1B || lo === 0x12) {       // the regular group
      if (o === 0x89) { bit(M ? f8() : f16()); return; }
      const k = o >> 5;
      if (k === 4) { const a = ea(lo); M ? wb(a, A) : ww(a, A); return; }
      const v = lo === 9 ? (M ? f8() : f16()) : M ? rb(long = ea(lo)) : rw(long = ea(lo));
      switch (k) { case 0: setA((M ? A & 255 : A) | v); return; case 1: setA(A & v); return; case 2: setA((M ? A & 255 : A) ^ v); return; case 3: adc(v); return;
        case 5: setA(v); return; case 6: cmp(A, v, M); return; case 7: adc(v ^ (M ? 255 : 0xFFFF)); return; }
    }
    switch (o) {
      case 0x18: C = 0; return; case 0x38: C = 1; return; case 0xB8: V = 0; return; case 0x58: case 0x78: case 0xD8: case 0xEA: return;
      case 0xC2: setP(getP() & ~f8()); return; case 0xE2: setP(getP() | f8()); return;
      case 0xAA: setX(A); return; case 0xA8: setY(A); return; case 0x8A: setA(X); return; case 0x98: setA(Y); return; case 0x9B: setY(X); return; case 0xBB: setX(Y); return;
      case 0xBA: setX(S); return; case 0x9A: S = X; return; case 0x1B: S = A; return; case 0x3B: A = S; nz(A, 0); return; case 0x5B: D = A; nz(D, 0); return; case 0x7B: A = D; nz(A, 0); return;
      case 0xEB: A = A >> 8 | (A & 255) << 8; nz(A & 255, 1); return;
      case 0xE8: setX(X + 1); return; case 0xC8: setY(Y + 1); return; case 0xCA: setX(X - 1); return; case 0x88: setY(Y - 1); return;
      case 0x1A: rmA(INC); return; case 0x3A: rmA(DEC); return; case 0x0A: rmA(ASL); return; case 0x4A: rmA(LSR); return; case 0x2A: rmA(ROL); return; case 0x6A: rmA(ROR); return;
      case 0x48: M ? push8(A) : push(A); return; case 0x68: setA(M ? pull8() : pull()); return; case 0xDA: XF ? push8(X) : push(X); return; case 0xFA: setX(XF ? pull8() : pull()); return;
      case 0x5A: XF ? push8(Y) : push(Y); return; case 0x7A: setY(XF ? pull8() : pull()); return; case 0x08: push8(getP()); return; case 0x28: setP(pull8()); return;
      case 0x8B: push8(DB); return; case 0xAB: DB = pull8(); nz(DB, 1); return; case 0x4B: push8(PB); return; case 0x0B: push(D); return; case 0x2B: D = pull(); nz(D, 0); return;
      case 0xF4: push(f16()); return; case 0xD4: push(rw(dp(0))); return; case 0x62: { const d = f16(); push(PC + d & 0xFFFF); return; }
      case 0x10: br(!N); return; case 0x30: br(N); return; case 0x50: br(!V); return; case 0x70: br(V); return; case 0x90: br(!C); return; case 0xB0: br(C); return; case 0xD0: br(!Z); return; case 0xF0: br(Z); return;
      case 0x80: br(1); return; case 0x82: { const d = f16(); PC = PC + d & 0xFFFF; return; }
      case 0x4C: go(PB << 16 | f16(), rts); return; case 0x5C: go(f24(), rtl); return; case 0x6C: PC = rw(f16()); return; case 0x7C: PC = rw(PB << 16 | f16() + X & 0xFFFF); return; case 0xDC: { const p = f16(); go(rw(p) | rb(p + 2) << 16, rtl); return; }
      case 0x20: { const t = f16(); if (!stubs[PB << 16 | t]) push(PC - 1); go(PB << 16 | t); return; }
      case 0xFC: { const p = f16(); push(PC - 1); PC = rw(PB << 16 | p + X & 0xFFFF); return; }
      case 0x22: { const t = f24(); if (!stubs[t]) { push8(PB); push(PC - 1); } go(t); return; }
      case 0x60: rts(); return; case 0x6B: rtl(); return;
      case 0xA2: setX(XF ? f8() : f16()); return; case 0xA6: setX(ldx(dp(0))); return; case 0xB6: setX(ldx(dp(Y))); return; case 0xAE: setX(ldx(ab(0))); return; case 0xBE: setX(ldx(ab(Y))); return;
      case 0xA0: setY(XF ? f8() : f16()); return; case 0xA4: setY(ldx(dp(0))); return; case 0xB4: setY(ldx(dp(X))); return; case 0xAC: setY(ldx(ab(0))); return; case 0xBC: setY(ldx(ab(X))); return;
      case 0x86: stx(dp(0), X); return; case 0x96: stx(dp(Y), X); return; case 0x8E: stx(ab(0), X); return; case 0x84: stx(dp(0), Y); return; case 0x94: stx(dp(X), Y); return; case 0x8C: stx(ab(0), Y); return;
      case 0xE0: cmp(X, XF ? f8() : f16(), XF); return; case 0xE4: cmp(X, ldx(dp(0)), XF); return; case 0xEC: cmp(X, ldx(ab(0)), XF); return;
      case 0xC0: cmp(Y, XF ? f8() : f16(), XF); return; case 0xC4: cmp(Y, ldx(dp(0)), XF); return; case 0xCC: cmp(Y, ldx(ab(0)), XF); return;
      case 0x64: sta0(dp(0)); return; case 0x74: sta0(dp(X)); return; case 0x9C: sta0(ab(0)); return; case 0x9E: sta0(ab(X)); return;
      case 0x24: bitm(dp(0)); return; case 0x2C: bitm(ab(0)); return; case 0x34: bitm(dp(X)); return; case 0x3C: bitm(ab(X)); return;
      case 0x04: tsb(dp(0), 1); return; case 0x0C: tsb(ab(0), 1); return; case 0x14: tsb(dp(0), 0); return; case 0x1C: tsb(ab(0), 0); return;
      case 0x54: case 0x44: { const d = f8(), s = f8(), i = o === 0x54 ? 1 : -1; do { wb(d << 16 | Y, rb(s << 16 | X)); X = X + i & 0xFFFF; Y = Y + i & 0xFFFF; A = A - 1 & 0xFFFF; } while (A !== 0xFFFF); DB = d; return; }
    }
    const f = [ASL, ROL, LSR, ROR, null, null, DEC, INC][o >> 5];
    if ((o & 7) === 6 && f) { const m = o & 0x1F; rmw(m === 0x06 ? dp(0) : m === 0x0E ? ab(0) : m === 0x16 ? dp(X) : ab(X), f); return; }
    throw new Error(`cpu65816: opcode $${o.toString(16)} at $${(PB << 16 | PC - 1).toString(16)}`);
  }
  return {
    r, get steps() { return steps; },
    call(addr, max = 200000) {
      S = 0x1FF; D = 0x1E00; DB = 0x7E; setP(0); push8(0); push(0xFFFF); PB = addr >> 16; PC = addr & 0xFFFF;
      for (let i = 0; i < max; i++) { if (PC === 0 && PB === 0) { steps += i; return; } op(f8()); }
      throw new Error("cpu65816: $" + addr.toString(16) + " did not return, at $" + (PB << 16 | PC).toString(16));
    },
  };
}
// self-check: node tools/cpu65816.mjs = the cart's own ball routines give what the port gives, on random numbers
if (process.argv[1] && import.meta.url.endsWith("/" + process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const fs = await import("fs"), { createRequire } = await import("module");
  const B = createRequire(import.meta.url)("../docs/js/ballsim.js"), rom = new Uint8Array(fs.readFileSync(new URL("../roms/Kirby's Dream Course (USA).sfc", import.meta.url)));
  let n = 0, bad = 0;
  for (let h = 0; h < 64; h += 3) { const s = B.create(rom, "us", h);
    for (let k = 0; k < 6; k++) { s.reset(); s.launch({ aim: (h * 37 + k * 71) % 360, power: 20 + (h * 7 + k * 11) % 44, spin: [6, 6], fly: !!(k & 1) });
      for (let i = 0; i < 400; i++) { const one = s.ram.slice(), c = cpu(rom, one);     // the cart's $81801C against the port, a pass at a time, on ground it has no enemy or cup on
        const e = s.events.length, pass = s.step(); if (s.events.length !== e || pass.end) break;
        one[0xDA2C] = s.ram[0xDA2C]; one[0xDA2D] = s.ram[0xDA2D];
        try { c.call(0x81801C); } catch (x) { if (bad++ < 8) console.log("hole", h, "pass", i, x.message); break; }
        n++; for (let a = 0xD9D4; a < 0xDA0C; a++) if (a < 0xD9E4 && a > 0xD9DB || a >= 0xD9EC || a < 0xD9DA) if (one[a] !== s.ram[a]) { if (bad++ < 8) console.log(`hole ${h} shot ${k} pass ${i} $${a.toString(16)} cart ${one[a]} port ${s.ram[a]}`); break; } } } }
  console.log(`${n} passes, ${bad} differ`); process.exit(bad ? 1 : 0);
}
