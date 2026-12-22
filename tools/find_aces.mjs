// Look for holes in one: node tools/find_aces.mjs [shots a hole = 30000] [holes, e.g. 0,5,64-71 = 0-127] [--jobs n] [--out file] [--seed n] [--add]
// --add keeps the holes the list already has and searches only the others (with another --seed, for a second look).
// Plays shots in docs/js/ballsim.js (US cart) and keeps those that hit all enemies but one and drop into the cup the
// last one leaves. First every third aim at neutral spin over a coarse power grid, ground and fly; then random shots and
// small changes to the best so far (fewest enemies left, then how near the ball came to one of those). Seeded: the same code, budget and seed give the same shots.
// Only shots the tee can dial: any aim, power 1-63, any side spin, top spin on fly shots alone. The shipped list is a run at
// 60,000 shots a hole and two more over the holes left (--add).
// A shot crossing a rail Gordo, a bobbing one or Kracko's lightning is marked `clear: 0`: it needs that to be elsewhere.
// Of a hole's aces it keeps the most forgiving ones: `near` = how many of the 6 neighbours (aim +-1, power +-1, one
// step of side spin) also go in. Writes docs/js/aces.js for the hole viewer: window.HoleAces = { hole index: [[aim, power, side, top, fly, passes, near, clear], ...] }
import fs from "fs";
import os from "os";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const B = createRequire(import.meta.url)(path.join(root, "docs/js/ballsim.js"));
const KEEP = 4;

export function finder(rom, hole) {
  const sim = B.create(rom, "us", hole), foes = sim.foes.size;
  const play = ([aim, power, side, top, fly]) => {
    sim.reset(); sim.launch({ aim, power, spin: [side, top], fly: !!fly });
    let left = sim.foes.size, near = 99, s;
    for (let i = 0; i < 2400; i++) {
      s = sim.step();
      if (sim.foes.size !== left) { left = sim.foes.size; near = 99; }
      if (!(i & 3)) for (const c of sim.foes) near = Math.min(near, Math.abs(c % sim.width + 0.5 - s.x) + Math.abs(Math.floor(c / sim.width) + 0.5 - s.y));
      if (s.end) break;
    }
    return { in: s.end === "cup", n: s.pass, score: left + near / 100, clear: sim.events.some(e => e.moving != null) ? 0 : 1 };
  };
  return { play, foes };
}
function search(rom, hole, shots, from) {
  const { play } = finder(rom, hole), aces = new Map(), good = [];
  let seed = hole * 7919 + from; const rnd = n => { seed = Math.imul(seed ^ seed >>> 15, 0x2C1B3C6D) + 0x9E3779B9 | 0; let t = seed; t = Math.imul(t ^ t >>> 12, 0x297A2D39); return ((t ^ t >>> 15) >>> 0) % n; };
  const wrap = a => (a + 360) % 360, lim = (v, a, b) => Math.max(a, Math.min(b, v)), seen = new Set();
  let played = 0;
  const go = v => {
    if (!v[4]) v[3] = 6;           // the tee only moves the top spin on a fly shot ($81C170)
    const k = v.join(); if (seen.has(k)) return; seen.add(k); played++;
    const r = play(v); if (r.in) aces.set(k, [...v, r.n, 0, r.clear]);
    good.push([v, r.in ? 0 : r.score]);
    if (good.length >= 600) { good.sort((a, b) => a[1] - b[1]); good.length = 300; }
  };
  for (let aim = 0; aim < 360; aim += 3) for (let p = 6; p < 64; p += 6) for (const fly of [0, 1]) if (played < shots / 3) go([aim, p, 6, 6, fly]);
  while (played < shots) {
    if (rnd(2) || !good.length) go([rnd(360), 1 + rnd(63), rnd(3) ? 6 : rnd(13), rnd(3) ? 6 : rnd(13), rnd(2)]);
    else { const [v] = good[Math.floor((rnd(1000) / 1000) ** 2 * good.length)]; go([wrap(v[0] + rnd(9) - 4), lim(v[1] + rnd(9) - 4, 1, 63), lim(v[2] + (rnd(3) ? 0 : rnd(5) - 2), 0, 12), lim(v[3] + (rnd(3) ? 0 : rnd(5) - 2), 0, 12), v[4]]); }
  }
  const list = [...aces.values()];
  for (const v of list) for (const [i, d] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const u = v.slice(0, 5); u[i] = i ? u[i] + d : wrap(u[i] + d);
    if (u[1] < 1 || u[1] > 63 || u[2] < 0 || u[2] > 12) continue;
    const k = u.join(); if (aces.has(k) || !seen.has(k) && play(u).in) v[6]++;
  }
  const spun = v => (v[2] !== 6) + (v[3] !== 6);
  list.sort((a, b) => b[7] - a[7] || b[6] - a[6] || spun(a) - spun(b) || a[5] - b[5]);
  // the four kept are apart from each other: not one shot four times
  const keep = []; for (const v of list) if (keep.length < KEEP && keep.every(k => k[4] !== v[4] || Math.abs((k[0] - v[0] + 540) % 360 - 180) > 6 || Math.abs(k[1] - v[1]) > 6)) keep.push(v);
  return { hole, played, found: list.length, keep };
}

if (!isMainThread && workerData?.aces) {
  parentPort.on("message", ({ hole, shots, seed }) => parentPort.postMessage(search(workerData.rom, hole, shots, seed)));
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; };
  const jobs = +opt("--jobs", Math.max(1, os.cpus().length - 2)), out = opt("--out", path.join(root, "docs/js/aces.js"));
  const seed = +opt("--seed", 1), add = a.includes("--add"); if (add) a.splice(a.indexOf("--add"), 1);
  const shots = +(a[0] || 30000), todo = (a[1] || "0-127").split(",").flatMap(s => { const [x, y = x] = s.split("-").map(Number); return Array.from({ length: y - x + 1 }, (_, i) => x + i); }), o = {};
  if (add) { const win = {}; new Function("window", fs.readFileSync(out, "utf8"))(win); Object.assign(o, win.HoleAces); for (const h in o) if (todo.includes(+h)) todo.splice(todo.indexOf(+h), 1); }
  const rom = new Uint8Array(fs.readFileSync(path.join(root, "roms", "Kirby's Dream Course (USA).sfc"))), res = [], n = todo.length, t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(jobs, n) }, () => new Promise((ok, no) => {
    const wk = new Worker(fileURLToPath(import.meta.url), { workerData: { aces: true, rom } });
    const next = () => { const hole = todo.shift(); if (hole === undefined) { wk.terminate(); ok(); } else wk.postMessage({ hole, shots, seed }); };
    wk.on("message", r => { res.push(r); next(); }); wk.on("error", no); next();
  })));
  res.sort((x, y) => x.hole - y.hole);
  for (const r of res) if (r.keep.length) o[r.hole] = r.keep;
  fs.writeFileSync(out, "// Holes in one for the hole viewer, made by tools/find_aces.mjs: hole index: [[aim, power, side spin, top spin, fly, passes, neighbours that also go in, 1 = no moving Gordo near], ...]\nwindow.HoleAces = {\n" + Object.entries(o).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(",\n") + "\n};\n");
  for (const r of res) console.log(`hole ${r.hole}: ${r.found} aces in ${r.played} shots  ${r.keep.map(k => k.join(":")).join("  ")}`);
  console.log(`${Object.keys(o).length} holes have one, ${n} searched; ${Math.round((Date.now() - t0) / 1000)} s`);
}
