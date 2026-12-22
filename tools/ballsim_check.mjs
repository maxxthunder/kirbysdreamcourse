// Check docs/js/ballsim.js against Mesen traces from tools/tests/bs_trace.lua.
// node tools/ballsim_check.mjs [trace ...] [--ver us|eu] [-v]
// Default traces: tools/tests/bs_traces/*_us.txt.gz (and *_eu, with --ver eu). Each trace holds holes (H/M lines),
// shots (S: aim gauge side top fly, L: ball block before the launch) and per-pass blocks at entry (E) and return (X)
// of the ball update $81801C. Checks, per shot:
//   layers  the four hole layers the port unpacks from the ROM against RAM at the tee
//   tee     create()'s ball block (position, cell, ground) against the block before the launch
//   launch  launch() from the S values against the first pass's entry block (velocity, spin, power)
//   pass    every pass on its own: the entry block loaded, one pass run, the result against the return block
//   free    the shot run from launch() alone, pass after pass, against the trace, until the trace shows a write from
//           outside the ball update (an object, an ability) or the ball stops
// Prints pass counts, the shape codes and terrain codes crossed by matched passes, and exits 1 on any mismatch.
import fs from "fs";
import zlib from "zlib";
import path from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const BallSim = require(path.join(root, "docs/js/ballsim.js"));
const args = process.argv.slice(2);
const ver = args.includes("--ver") ? args[args.indexOf("--ver") + 1] : "us";
const verbose = args.includes("-v");
let files = args.filter((a, i) => !a.startsWith("-") && args[i - 1] !== "--ver");
const all = !files.length;
const tdir = path.join(root, "tools/tests/bs_traces");
if (!files.length && fs.existsSync(tdir)) files = fs.readdirSync(tdir).filter(f => f.includes("_" + ver + ".")).map(f => path.join(tdir, f));
if (!files.length) { console.error("no trace files"); process.exit(2); }
const ROMS = { us: "Kirby's Dream Course (USA).sfc", eu: "Kirby's Dream Course (Europe).sfc" };
const rom = fs.readFileSync(path.join(root, "roms", ROMS[ver]));

const LO = 0xD9B0, N1 = 0xD0, HI = 0x6A60, N2 = 0x20;
const hexb = h => Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16)));
const name = i => (i < N1 ? LO + i : HI + i - N1).toString(16).toUpperCase();
// bytes compared after a pass: the ball block up to $DA55 and $6A60-$6A7F, but not $6A7C-$6A7F (the hit-stop ORs
// the pads in there) or $D9DA.. no exceptions beyond that
const CMP = []; for (let i = 0; i < N1 + N2; i++) { const a = i < N1 ? LO + i : HI + i - N1; if (a <= 0xDA55 || (a >= 0x6A60 && a < 0x6A7C)) CMP.push(i); }
const FREE = CMP.filter(i => { const a = LO + i; return i >= N1 ? HI + i - N1 >= 0x6A68 : a >= 0xD9C4; });
const PHYS = CMP.filter(i => i < N1 && LO + i >= 0xD9C4 && !(LO + i >= 0xDA2C && LO + i < 0xDA2E));    // what an outside write is checked on
function load(sim, blk) { sim.setBlock(blk.subarray(0, N1), LO); sim.ram.set(blk.subarray(N1), HI); }
function read(sim) { const o = new Uint8Array(N1 + N2); o.set(sim.ram.subarray(LO, LO + N1)); o.set(sim.ram.subarray(HI, HI + N2), N1); return o; }
function diff(a, b, idx) { const d = []; for (const i of idx) if (a[i] !== b[i]) d.push(i); return d; }
const w = (blk, a) => { const i = a >= LO ? a - LO : a - HI + N1; return blk[i] | blk[i + 1] << 8; };
function words(d, a, b) { const s = new Set(d.map(i => i & ~1)); return [...s].map(i => `${name(i)} ${(a[i] | a[i + 1] << 8).toString(16)}/${(b[i] | b[i + 1] << 8).toString(16)}`).join(", "); }

// the cart hurt Kirby in pass k (state $14 or $0F at the next entry), or lightning about to strike held the ball ($D9C2 only)
const movedHit = (s, k, d) => s.E[k + 1] && [0x14, 0x0F].includes(w(s.E[k + 1], 0xD9C8)) || d.every(i => LO + i >= 0xD9C2 && LO + i < 0xD9C4);
const covTag = new Map();
const tally = { layers: [0, 0], tee: [0, 0], launch: [0, 0], pass: [0, 0], free: [0, 0], shots: 0, holes: new Set() };
const covShape = new Map(), covCode = new Map();   // code -> [ground passes, air passes]
const firstFail = [];
let bad = 0;
const note = (k, ok, msg) => { tally[k][ok ? 0 : 1]++; if (!ok) { bad++; if (firstFail.length < 30) firstFail.push(msg); } };

for (const f of files) {
  let text = fs.readFileSync(f); if (f.endsWith(".gz")) text = zlib.gunzipSync(text);
  const lines = text.toString().split(/\r?\n/);
  let hole = null, M = null, shot = null;
  const shots = [];
  for (const ln of lines) {
    const t = ln.split(/\s+/);
    if (t[0] === "H") { hole = { idx: +t[1], w: +t[2], d: +t[3] }; }
    else if (t[0] === "C") hole.cup = parseInt(t[1], 16);
    else if (t[0] === "M") M = hexb(t[1]);
    else if (t[0] === "S") { shot = { hole, M, n: +t[1], aim: +t[2], gauge: +t[3], side: +t[4], top: +t[5], fly: +t[6], E: [], X: [] }; shots.push(shot); }
    else if (t[0] === "L" && shot) shot.L = hexb(t[1]);
    else if (t[0] === "T" && shot) shot.cut = t[3] === "cut";
    else if (t[0] === "E" && shot) shot.E[+t[1]] = hexb(t[3]);
    else if (t[0] === "X" && shot) shot.X[+t[1]] ??= hexb(t[3]);   // first X per pass (older traces repeat the last one after a cut)
  }
  for (const s of shots) {
    const tag = `${path.basename(f)} hole ${s.hole.idx} shot ${s.n} (aim ${s.aim} gauge ${s.gauge} spin ${s.side},${s.top}${s.fly ? " fly" : ""})`;
    tally.shots++; tally.holes.add(s.hole.idx);
    const sim = BallSim.create(rom, ver, s.hole.idx, { cup: s.hole.cup });
    // layers
    const wd = s.hole.w * s.hole.d; let lok = true;
    [0x6B90, 0x8390, 0x7390, 0x7B90].forEach((a, k) => { for (let i = 0; i < wd; i++) if (sim.ram[a + i] !== s.M[k * wd + i]) lok = false; });
    note("layers", lok, `${tag}: layers differ`);
    // tee + launch as shipped: create() then launch(), against the first pass's entry block
    if (s.E[1]) {
      sim.launch({ aim: s.aim, power: s.gauge, spin: [s.side, s.top], fly: !!s.fly });
      const tb = read(sim), want = [];
      for (let a = 0xD9B4; a <= 0xDA2A; a++) if (!(a >= 0xD9EE && a < 0xD9F0) && !(a >= 0xD9DA && a < 0xD9E4) && !(a >= 0xD9E8 && a < 0xD9EA)) want.push(a - LO);
      const d = diff(tb, s.E[1], want);
      note("tee", !d.length, `${tag}: create()+launch() ${words(d, tb, s.E[1])}`);
    }
    // launch alone, from the traced block before the launch
    if (s.L && s.E[1]) {
      load(sim, s.L);
      sim.launch({ aim: s.aim, power: s.gauge, spin: [s.side, s.top], fly: !!s.fly });
      const lb = read(sim), d2 = diff(lb, s.E[1], [0xD9B4, 0xD9B6, 0xD9CC, 0xD9CE, 0xD9D0, 0xD9D4, 0xD9D6, 0xD9D8, 0xD9EC].flatMap(a => [a - LO, a - LO + 1]));
      note("launch", !d2.length, `${tag}: launch ${words(d2, lb, s.E[1])}`);
    }
    // pass by pass
    let np = s.E.length - 1; while (np > 0 && !s.X[np]) np--; const cut = np < s.E.length - 1 || s.cut;   // a last pass with no return: the update left another way
    for (let k = 1; k <= np; k++) {
      if (!s.E[k] || !s.X[k]) continue;
      load(sim, s.E[k]);
      sim.tags.clear(); const ev = sim.events.length, why = sim.pass();
      const out = read(sim);
      if (why && why.startsWith("not simulated")) { tally.skipped = (tally.skipped || 0) + 1; if (verbose) console.log(tag, "pass", k, why); continue; }
      const d = diff(out, s.X[k], sim.events.length > ev ? CMP.filter(i => (LO + i < 0xD9C4 || LO + i >= 0xD9C6) && !(i >= N1 && HI + i - N1 >= 0x6A68 && HI + i - N1 < 0x6A6A)) : CMP);   // the enemy's ability, the cup's $6A68
      const ok = !d.length;
      // a Gordo on a rail, a bobbing one or Kracko's lightning can be in the way here: the sim says so and goes on
      // without it (`moving`), the cart may show the hit
      if (!ok && sim.tags.has("moving") && movedHit(s, k, d)) { tally.moved = (tally.moved || 0) + 1; continue; }
      note("pass", ok, `${tag}: pass ${k} on ${w(s.X[k], 0xDA0A).toString(16)} from ${w(s.E[k], 0xDA0A).toString(16)} [${[...sim.tags]}] state ${w(s.E[k], 0xD9C8)}: ${words(d, out, s.X[k])}`);
      if (ok) {
        const air = w(s.E[k], 0xD9EC) ? 1 : 0;
        for (const [mp, a] of [[covShape, 0xD9FE], [covCode, 0xDA0A]]) { const c = w(s.X[k], a); const e = mp.get(c) || [0, 0]; e[air]++; mp.set(c, e); }
        for (const t of sim.tags) covTag.set(t, (covTag.get(t) || 0) + 1);
      }
    }
    // free run from the launch
    if (s.E[1]) {
      // $6A72/$DA3A carry over from before the shot (opts.friction): taken from the cart's tee entry, not compared there
      const fr = [w(s.E[1], 0x6A72), w(s.E[1], 0xDA3A)];
      if (fr[0] !== 0 || fr[1] !== 0xC00) tally.carried = (tally.carried || 0) + 1;
      const fs2 = BallSim.create(rom, ver, s.hole.idx, { cup: s.hole.cup, friction: fr });
      fs2.launch({ aim: s.aim, power: s.gauge, spin: [s.side, s.top], fly: !!s.fly });
      // words the cart left from before the shot and writes before it reads them: the diagonal cell crossing's scratch
      // $6A74/$6A76 ($8190C8...$8191DA, read by $81980B), and the spark's number at a wall, $D9E8 (left by the aiming
      // guide's ball); not compared until either side writes them
      const stale = new Set([0x6A74, 0x6A76, 0xD9E8, 0xDA48]);   // $DA48, frames in the air, is stale until the first landing clears it
      const wi = a => a >= LO ? a - LO : N1 + a - HI;
      const fresh = i => { for (const a of stale) if (i === wi(a) || i === wi(a) + 1) return false; return true; };
      let k = 1, ok = true, why = "", end = null, hitAt = 0;
      for (; k <= np; k++) {
        // an enemy hit hands its ability to $D9C4 ($828A67, from the enemy object): held, not used, not compared after
        // it; the hit that leaves one enemy makes the cup ($828B5C), which clears the touch flag $6A68 in that pass
        const held = i => fresh(i) && !(fs2.enemies && LO + i >= 0xD9C4 && LO + i < 0xD9C6) &&
          !((k === hitAt || k === hitAt + 1) && i >= N1 && HI + i - N1 >= 0x6A68 && HI + i - N1 < 0x6A6A);
        if (k > 1 && s.E[k]) { const d = diff(read(fs2), s.E[k], PHYS.filter(held)); if (d.length) { ok = false; why = `outside write before pass ${k}: ${words(d, read(fs2), s.E[k])}`; break; } }
        const before = read(fs2);
        fs2.tags.clear();
        const ne = fs2.events.length, st = fs2.step(), hurt = fs2.events.slice(ne).some(e => e.spikes ?? e.gordo ?? e.kracko);
        if (fs2.events.slice(ne).some(e => e.enemy != null)) { fs2.enemies = true; hitAt = k; }
        for (const a of [...stale]) if (a === 0xDA48 ? !w(s.X[k], a) : w(s.X[k], a) !== w(s.E[k], a) || w(read(fs2), a) !== w(before, a)) stale.delete(a);
        if (st.end && st.end.startsWith("not simulated")) { why = `pass ${k} ${st.end}`; break; }
        const d = diff(read(fs2), s.X[k], FREE.filter(i => held(i) && !(k === 1 && LO + i >= 0xDA2C && LO + i < 0xDA2E) && !(LO + i >= 0xD9E6 && LO + i < 0xD9EA) && !(LO + i >= 0xD9BE && LO + i < 0xD9C4) && !(LO + i >= 0xD9D2 && LO + i < 0xD9D4) && !(LO + i >= 0xD9C6 && LO + i < 0xD9CA)));   // epilogue words
        if (d.length && fs2.tags.has("moving") && movedHit(s, k, d)) { why = `pass ${k}: a moving Gordo or lightning hit the ball in the cart`; break; }
        // Kirby hurt: the state and throw are set after the update, so they are compared at the next pass's entry
        if (d.length && !hurt) { ok = false; why = `pass ${k}: ${words(d, read(fs2), s.X[k])}`; break; }
        if (st.end) { end = st.end; k++; break; }
      }
      if (end === "cup" && !why) { tally.freePasses = (tally.freePasses || 0) + k - 1 - np; k = np + 1; }   // in: $DA4A = 2 matched
      else if (end === "out" && !why) {          // out of bounds: the cart goes on with the ball falling, the sim stops here
        if (!(s.E[k] && w(s.E[k], 0xD9D2) & 1)) { ok = false; why = `sim out of bounds at pass ${k - 1}, cart not`; } else { tally.freePasses = (tally.freePasses || 0) + k - 1 - np; k = np + 1; }
      } else if (k > np && !why && cut) why = s.cut ? `trace cut at ${np} passes` : `the cart left the update during pass ${np + 1} (not followed)`;
      else if (k > np && !why) {           // the whole shot: the sim must end where the cart stopped calling the update
        if (end !== "stopped" && end !== "fell") { ok = false; why = `cart stopped after ${np} passes, sim ${end || "still moving"}`; }
      } else if (end === "stopped" && k - 1 < np) { ok = false; why = `sim stopped after ${k - 1} passes, cart ran ${np}`; }
      tally.freePasses = (tally.freePasses || 0) + k - 1;
      if (k > np && ok && !cut) tally.whole = (tally.whole || 0) + 1;
      note("free", ok, `${tag}: free run ${why}`);
      if (verbose || !ok) console.log(`${ok ? "ok  " : "FAIL"} ${tag}: free run ${k - 1}/${np} passes${why ? " — " + why : ""}`);
    }
  }
}
const fmt = mp => [...mp.keys()].sort((a, b) => a - b).map(c => c.toString(16).padStart(2, "0") + (mp.get(c)[1] ? "" : "g") + (mp.get(c)[0] ? "" : "a")).join(" ");
for (const k of ["layers", "tee", "launch", "pass", "free"]) console.log(`${k.padEnd(7)} ${tally[k][0]} ok, ${tally[k][1]} bad`);
console.log(`free-run passes matched: ${tally.freePasses}; shots matched from launch to rest: ${tally.whole || 0}`);
if (tally.carried) console.log(`shots started with friction carried over from before the shot ($6A72/$DA3A, opts.friction): ${tally.carried}`);
if (tally.moved) console.log(`passes where a moving Gordo or lightning hit the ball (flagged by the sim, not simulated): ${tally.moved}`);
if (tally.skipped) console.log(`passes not simulated (skipped): ${tally.skipped}`);
console.log(`${tally.shots} shots on ${tally.holes.size} holes (${[...tally.holes].join(",")})`);
console.log("shape codes crossed (g = only rolling, a = only in the air):", fmt(covShape));
console.log("terrain codes crossed:", fmt(covCode));
console.log("handler branches taken in matched passes (count):", [...covTag].sort().map(([t, n]) => `${t} ${n}`).join(", "));
if (firstFail.length) console.log("first mismatches:\n  " + firstFail.join("\n  "));
// on the shipped trace set, BallSim.covered must be exactly what the matched passes crossed
if (all && ver === "us") for (const [name, mp] of [["shapes", covShape], ["terrain", covCode]]) {
  const want = [...mp.keys()].sort((a, b) => a - b), have = BallSim.covered[name];
  if (want.join() !== have.join()) { bad++; console.log(`BallSim.covered.${name} differs from the traces: ${JSON.stringify(want.map(c => "0x" + c.toString(16).padStart(2, "0")))}`); }
}
// the holes in one the viewer lists (tools/find_aces.mjs) must go in, on this cart too
if (all) { const win = {}; new Function("window", fs.readFileSync(path.join(root, "docs/js/aces.js"), "utf8"))(win); let n = 0;
  for (const [h, list] of Object.entries(win.HoleAces)) for (const [aim, power, side, top, fly, passes] of list) { const sim = BallSim.create(rom, ver, +h); sim.launch({ aim, power, spin: [side, top], fly: !!fly }); const e = sim.run().pop(); n++;
    if (e.end !== "cup" || e.pass !== passes) { bad++; console.log(`docs/js/aces.js: hole ${h} ${[aim, power, side, top, fly].join(":")} ends ${e.end} after ${e.pass}, not in the cup after ${passes}`); } }
  console.log(`${n} listed holes in one on ${Object.keys(win.HoleAces).length} holes replayed`); }
process.exit(bad ? 1 : 0);
