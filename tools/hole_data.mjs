// The hole viewer's data, so the page works without a ROM: node tools/hole_data.mjs [--check]
// Writes docs/js/holes.bin from the US cart in roms/: only what docs/js/holeview.js and docs/js/ballsim.js read, that is
// the holes' headers and packed layers 1-4 with their pointers, and the ball physics' number tables. No graphics, sound,
// text or game code. Records of [ROM offset u32, length u16, bytes], little-endian; unpack() lays them out in an empty
// 1 MiB array at their own offsets, and the viewer and the simulator take that array as the ROM.
// Then (or alone, with --check) it plays the listed holes in one on the data, and with a ROM random shots on both, comparing
// every pass.
import fs from "fs";
import { createRequire } from "module";
const at = p => new URL("../" + p, import.meta.url), B = createRequire(import.meta.url)("../docs/js/ballsim.js"), win = { BallSim: B };
new Function("window", "matchMedia", fs.readFileSync(at("docs/js/holeview.js"), "utf8"))(win, null);
const HV = win.HoleView, FILE = at("docs/js/holes.bin");
const HOLES = [[0, 180], [184, 185], [192, 224]];            // the viewer's lists: courses, extra game, 2P, demos, King Dedede
const TABLES = `80DB6D-80DB74 80DC1D-80DC50 80DCE9-80DED2 80A5A2-80AA27 808815-80881C 818136-818363 818451-81867E 818C12-818C25
 818E98-818FFF 8192D0-819380 8193E2-8193E9 81952A-819533 819569-819594 8195E4-819660 81983B-819910 819A0D-819B5C 819C23-819FC2
 828324-828343 828589-828590 8283F0-82840D 829202-8292C1 82967B-829692 829A9D-829ABE 829CAB-829CBE 829EAB-829EC0 82A629-82A630 82A843-82A84A
 82A8B3-82A8BA 82AC6C-82AC73 82AEF3-82AEF4 82AF8A-82AF8F 82B703-82B70D 82BB82-82BBAC 82ED06-82ED0D 888000-88B54F`;
export function unpack(b) {
  const rom = new Uint8Array(0x100000), v = new DataView(b.buffer, b.byteOffset, b.length);
  for (let i = 0; i < b.length;) { const o = v.getUint32(i, true), n = v.getUint16(i + 4, true); rom.set(b.subarray(i + 6, i + 6 + n), o); i += 6 + n; }
  return rom;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const cart = at("roms/Kirby's Dream Course (USA).sfc"), rom = fs.existsSync(cart) && new Uint8Array(fs.readFileSync(cart)), holes = HOLES.flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i));
  if (!process.argv.includes("--check")) {
    const use = new Uint8Array(rom.length), off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
    const seen = new Proxy(rom, { get: (t, k) => typeof k === "string" && k >= "0" && k < ":" ? (use[k] = 1, t[k]) : k === "subarray" ? (a, b) => { use.fill(1, a, b); return t.subarray(a, b); } : t[k] });
    for (const i of holes) { HV.loadHole(seen, HV.BASE.us, i); B.create(seen, "us", i); }   // create() also reads layer 4, the edges
    for (const r of TABLES.split(/\s+/)) { const [a, b] = r.split("-").map(x => off(parseInt(x, 16))); use.fill(1, a, b + 1); }
    const out = [];
    for (let i = 0; i < use.length;) { if (!use[i]) { i++; continue; } let e = i; while (use[e] && e - i < 0xFFFF) e++; out.push(i & 255, i >> 8 & 255, i >> 16, 0, e - i & 255, e - i >> 8, ...rom.subarray(i, e)); i = e; }
    fs.writeFileSync(FILE, Uint8Array.from(out)); console.log(`docs/js/holes.bin: ${out.length} bytes`);
  }
  const data = unpack(new Uint8Array(fs.readFileSync(FILE))), t0 = Date.now(); let bad = 0, shots = 0, passes = 0, x = process.argv.includes("--seed") ? +process.argv[process.argv.indexOf("--seed") + 1] : 5;
  new Function("window", fs.readFileSync(at("docs/js/aces.js"), "utf8"))(win); let aces = 0;
  for (const [h, l] of Object.entries(win.HoleAces)) for (const [aim, power, side, top, fly] of l) { const m = B.create(data, "us", +h); m.launch({ aim, power, spin: [side, top], fly: !!fly }); aces++; if (m.run().pop().end !== "cup") { bad++; console.log("hole", h, "ace misses"); } }
  console.log(`${aces} holes in one played on the file alone${bad ? ", " + bad + " miss" : ""}`); if (!rom) process.exit(bad ? 1 : 0);
  const rnd = n => (x = x * 48271 % 2147483647) % n;
  for (const i of holes) for (const k of ["w", "d", "name", "S", "O", "H"]) if (String(HV.loadHole(rom, HV.BASE.us, i)[k]) !== String(HV.loadHole(data, HV.BASE.us, i)[k])) { bad++; console.log("hole", i, k, "differs"); }
  // the addresses a shot reads that the file does not hold (0 there, not 0 on the cart)
  const missing = (i, s) => { const l = new Set(), m = B.create(new Proxy(rom, { get: (t, k) => { if (typeof k === "string" && k >= "0" && k < ":" && t[k] !== data[k]) l.add((0x800000 | k >> 15 << 16 | 0x8000 | k & 0x7FFF).toString(16).toUpperCase()); return k === "subarray" ? t.subarray.bind(t) : t[k]; } }), "us", i); m.launch(s); m.run(1500); return [...l].join(" "); };
  const pair = holes.map(i => [i, ...[rom, data].map(r => { try { return B.create(r, "us", i); } catch (e) { return e.message; } })]);
  while (Date.now() - t0 < 25000) for (const [i, a, b] of pair) {
    if (typeof a === "string" || typeof b === "string") { if (a !== b) { bad++; console.log("hole", i, a, b); } continue; }
    const s = { aim: rnd(360), power: 1 + rnd(63), spin: [rnd(13), rnd(13)], fly: !!rnd(2) }, go = m => { m.reset(); try { m.launch(s); return m.run(1500).map(p => [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.end].join()); } catch (e) { return [e.message]; } };
    const p = go(a), q = go(b); shots++; passes += p.length;
    if (p.length !== q.length || p.some((v, k) => v !== q[k])) { bad++; if (bad < 9) console.log("hole", i, JSON.stringify(s), "differs from the cart; not in the file:", missing(i, s)); }
  }
  console.log(`${holes.length} holes, ${shots} random shots, ${passes} passes: ${bad ? bad + " differ" : "the same as on the cart"}`); process.exit(bad ? 1 : 0);
}
