// Look for shots that go wrong: node tools/odd_shots.mjs [shots a hole = 0] [holes, e.g. 27,64-71 = 0-159] [seed = 1] [--abilities]
// Plays random shots the tee can dial in docs/js/ballsim.js (US cart in roms/) and reports, a hole at a time, shots still going
// after 5,000 passes; balls that go up most of a level in one pass with nothing hit (the corner slip); balls under the floor
// for 8 passes; and rolling balls that cross the middle of a straight guard rail (28, 29) the way it bars.
// It always starts with the shots the notes name, which must still do what the notes say. Shots are aim:power:side:top:fly.
// --abilities gives each a random ability (tools/ability.mjs), as :ability:pass B goes down in, with moving Gordos and lightning out of the way.
import fs from "fs";
import os from "os";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { withAbilities } from "./ability.mjs";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), B = createRequire(import.meta.url)(at("docs/js/ballsim.js"));
const FOREVER = [[27, "79:59:6:6:0"], [27, "70:42:1:6:0"], [127, "178:50:6:11:1:9:26"], [111, "49:10:7:6:0:2:198"]], LONG = [[134, "205:32:12:6:0", 60826], [15, "357:15:12:5:1:9:72", 61731]];
const UP = [[53, "173:63:10:6:1"], [25, "28:53:3:2:1"], [44, "225:62:6:5:1"]];

function player(rom, hole) {
  const sim = B.create(rom, "us", hole), m = sim.ram, W = sim.width;
  const w = a => m[a] | m[a + 1] << 8, long = a => (w(a + 2) << 16 >> 16) + w(a) / 65536;
  let H = null;
  return (shot, cap) => {
    const [aim, power, side, top, fly, ability, press] = shot.split(":").map(Number);
    if (ability && !H) H = withAbilities(sim, rom);
    sim.reset(); if (H) { m[0xD9C4] = ability || 0; H.press = press || 0; }
    sim.launch({ aim, power, spin: [side, top], fly: !!fly });
    const r = { up: null, under: false, rail: false };
    let s, p = null, low = 0;
    for (let i = 0; i < cap; i++) {
      s = sim.step(); if (s.end) break;
      const z = long(0xD9F8), floor = long(0xDA06), n = sim.events.length;
      low = floor > 0 && z > 0 && z < floor - 0.3 ? low + 1 : 0;
      if (low === 8) r.under = true;
      if (p && p.n === n) {
        if (!r.up && z - p.z > Math.abs(w(0xD9D8) << 16 >> 16) / 32768 + 0.4) r.up = [i, p.z, z];
        const code = m[0x8390 + Math.floor(s.y) * W + Math.floor(s.x)], side = v => v % 1 < 0.5;
        if (!s.air && Math.floor(p.x) === Math.floor(s.x) && Math.floor(p.y) === Math.floor(s.y)
          && (code === 0x28 && side(p.x) !== side(s.x) || code === 0x29 && side(p.y) !== side(s.y))) r.rail = true;
      }
      p = { x: s.x, y: s.y, z, n };
    }
    return Object.assign(r, { end: s.end, pass: s.pass });
  };
}

if (!isMainThread) parentPort.on("message", ([hole, n, seed, ab]) => {
  const play = player(workerData, hole), out = { hole, long: [], up: [], under: [], rail: [], most: 0 };
  let a = seed * 7919 + hole * 104729 + 1;
  const rnd = k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; };
  for (let i = 0; i < n; i++) {
    const fly = rnd(2), shot = [rnd(360), 1 + rnd(63), rnd(2) ? 6 : rnd(13), fly && rnd(2) ? rnd(13) : 6, fly, ...ab ? [1 + rnd(10), 1 + rnd(200)] : []].join(":"), r = play(shot, 5000);
    if (!r.end) out.long.push(shot); else out.most = Math.max(out.most, r.pass);
    for (const k of ["up", "under", "rail"]) if (r[k]) out[k].push(shot);
  }
  parentPort.postMessage(out);
}); else {
  const ab = process.argv.includes("--abilities"); if (ab) process.argv.splice(process.argv.indexOf("--abilities"), 1);
  const rom = new Uint8Array(fs.readFileSync(at("roms/Kirby's Dream Course (USA).sfc"))), bad = [];
  for (const [h, s] of FOREVER) if (player(rom, h)(s, 200000).end) bad.push(h + " " + s + " ends");
  for (const [h, s, n] of LONG) { const r = player(rom, h)(s, n + 9); if (r.pass !== n) bad.push(h + " " + s + " took " + r.pass); }
  for (const [h, s] of UP) if (!player(rom, h)(s, 5000).up) bad.push(h + " " + s + " does not climb");
  console.log(bad.length ? "CHANGED: " + bad.join("; ") : "the shots in the notes: ok");
  process.exitCode = bad.length ? 1 : 0;
  const n = +process.argv[2] || 0, seed = +process.argv[4] || 1;
  const todo = n ? (process.argv[3] || "0-159").split(",").flatMap(s => { const [a, b = a] = s.split("-").map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }) : [];
  await Promise.all(Array.from({ length: Math.min(todo.length, Math.max(1, os.cpus().length - 3)) }, () => new Promise((done, fail) => {
    const k = new Worker(fileURLToPath(import.meta.url), { workerData: rom }), next = () => todo.length ? k.postMessage([todo.shift(), n, seed, ab]) : (k.terminate(), done());
    k.on("message", r => { const say = k => r[k].length ? ` ${k} ${r[k].length}: ${r[k].slice(0, 3).join(" ")}` : "";
      console.log(`hole ${r.hole}, longest that ended ${r.most}${say("long")}${say("up")}${say("under")}${say("rail")}`); next(); });
    k.on("error", fail); next();
  })));
}
