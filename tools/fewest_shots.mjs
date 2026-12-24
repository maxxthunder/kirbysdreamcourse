// Fewest strokes a hole: node tools/fewest_shots.mjs [holes, e.g. 0,5,64-71 = 0-127] [width = 40] [shots a place = 1000] [seed = 0] [--write] [--abilities [held]]
// Plays on in docs/js/ballsim.js (US cart) from where each stroke left the ball: from the best `width` places so far (fewest
// enemies left, then how near the ball lies to the next one) `shots` more each, a stroke deeper until the ball drops in the cup.
// Only plain Kirby and shots that touch no moving Gordo or lightning, so a player with the right ability may do better, and
// "none found" is no proof. Routes using the corner slip (a ball lifted a level with nothing hit) are marked.
// --write puts the routes of more than one stroke in docs/js/routes.js for the hole viewer (window.HoleRoutes, all holes only).
// --abilities also uses them, by running the cart's code (tools/ability.mjs): a stroke's sixth number is then the pass B goes down
// in, 0 = never, and only routes shorter than the one in docs/js/routes.js are looked for (as short, if something is held); held = the ability (1-10) Kirby brings from the hole before,
// held:want = and only routes that leave him with ability `want` for the next one. The line ends with the ability in hand at the cup.
// A hole can bring its own limit: 13:2 = hole 13 in at most two strokes.
// Prints one line a hole: index, strokes, the route as aim:power:side:top:fly/...  Holes in one come from docs/js/aces.js.
import fs from "fs";
import os from "os";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { withAbilities } from "./ability.mjs";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), B = createRequire(import.meta.url)(at("docs/js/ballsim.js"));

// replayed on the real game (tools/tests/route.lua) the route found for 116, 273:16:6:2:1/279:21:6:1:1, stopped at the cup's rim; this one drops
const PLAYED = { 116: "271:29:6:6:0/267:53:6:6:0" };

function search(rom, hole, width, shots, held, most = 8, seed = 0, want = 0) {
  const sim = B.create(rom, "us", hole), H = held >= 0 && withAbilities(sim, rom), m = sim.ram, W = sim.width, w = a => m[a] | m[a + 1] << 8;
  let a = hole * 7919 + 1 + seed * 104729; const rnd = k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; };
  const far = s => { let d = 99; for (const c of sim.foes) d = Math.min(d, Math.hypot(c % W + 0.5 - s.x, Math.floor(c / W) + 0.5 - s.y)); return d; };
  const target = () => { for (let i = 0; i < W * sim.depth; i++) if (m[0x8390 + i] === 0x08) return i; return -1; };
  const play = (v, slope) => {
    if (H) { H.press = v[5]; H.used = false; }
    sim.launch({ aim: v[0], power: v[1], spin: [v[2], v[3]], fly: !!v[4] });
    if (slope) { m[0x6A72] = 2; m[0xDA3A] = 0xB0; m[0xDA3B] = 7; }   // the friction the aiming guide leaves after rolling on a slope
    let s, pz = null, pe = 0, up = false, near = 99, left = -1, goal = -1;
    for (let i = 0; i < 3000; i++) {
      s = sim.step(); if (s.end) break;
      if (pz !== null && pe === sim.events.length && s.z - pz > Math.abs(s.vz) / 32768 + 0.4) up = true;
      pz = s.z; pe = sim.events.length;
      if (H && !(i & 1)) { if (left !== sim.foes.size + pe * 99) { left = sim.foes.size + pe * 99; near = 99; goal = target(); }   // how near it came to the next one since the last hit
        near = Math.min(near, goal < 0 ? far(s) : Math.hypot(goal % W + 0.5 - s.x, Math.floor(goal / W) + 0.5 - s.y)); }
    }
    if (H && !H.used) v[5] = 0;       // B with nothing to use
    return { s, up, near, bad: sim.events.some(e => e.moving != null) };
  };
  sim.reset(); if (H) m[0xD9C4] = held;
  const tee = sim.keep(); let places = [{ kept: tee, route: [], up: false }], played = 0;
  for (let stroke = 1; stroke <= most; stroke++) {
    const next = new Map(), n = stroke === 1 ? width * shots / (H && most === 1 ? 0.25 : 2) : shots;
    for (const p of places) { const good = [];
      sim.back(p.kept); const x0 = w(0xD9F2) + w(0xD9F0) / 65536, y0 = w(0xD9F6) + w(0xD9F4) / 65536, goal = target();
      const ways = (goal < 0 ? [...sim.foes] : [goal]).map(c => Math.round(Math.atan2(Math.floor(c / W) + 0.5 - y0, c % W + 0.5 - x0) * 180 / Math.PI) + 360);   // towards the enemies left, or the cup
      for (let i = 0; i < n; i++) {
      if (i % 1500 === 0) good.length = 0;      // start climbing again somewhere else
      const fly = rnd(2), v = [rnd(360), 1 + rnd(63), rnd(2) ? 6 : rnd(13), fly && rnd(2) ? rnd(13) : 6, fly];
      if (H) v.push(rnd(4) ? 1 + rnd(rnd(2) ? 60 : 240) : 0);
      if (H && ways.length && rnd(2)) v[0] = (ways[rnd(ways.length)] + rnd(31) - 15) % 360;
      if (H && good.length && rnd(4)) {   // or one of this place's best so far, changed a little
        const g = good[rnd(good.length)][1], near = (x, by, lo, hi) => Math.min(hi, Math.max(lo, x + rnd(2 * by + 1) - by)), by = [1, 3, 10][rnd(3)];
        v.splice(0, 6, (g[0] + rnd(2 * by + 1) - by + 360) % 360, near(g[1], Math.min(by, 5), 1, 63), rnd(3) ? g[2] : rnd(13), g[4] && !rnd(3) ? rnd(13) : g[3], g[4], rnd(3) ? g[5] && near(g[5], 2 * by, 1, 240) : v[5]);
      }
      sim.back(p.kept); played++;
      const { s, up, near: by, bad } = play(v); if (bad) continue;
      const route = [...p.route, v.join(":")];
      if (s.end === "cup" && want && w(0xD9C4) !== want) continue;
      if (s.end === "cup") { sim.back(tee); if (route.map(r => play(r.split(":").map(Number), true).s.end).pop() !== "cup") continue; }   // must drop whatever the guide left before each stroke
      if (s.end === "cup") return { hole, strokes: stroke, route, up: p.up || up, played, held: H && w(0xD9C4) };
      const pass = sim.foes.size + by / 100;
      if (H && (good.length < 8 || pass < good[7][0])) { good.push([pass, v]); good.sort((x, y) => x[0] - y[0]); good.length = Math.min(8, good.length); }
      if (s.end !== "stopped") continue;
      const c = target(), d = c < 0 ? far(s) : Math.hypot(c % W + 0.5 - s.x, Math.floor(c / W) + 0.5 - s.y);
      const score = sim.foes.size + d / 100, k = (H ? w(0xD9C4) : 0) + "," + sim.foes.size + "," + (s.x * 2 | 0) + "," + (s.y * 2 | 0), old = next.get(k);   // one place each half square
      if (!old || score < old.score) next.set(k, { score, route, up: p.up || up, kept: null, from: p, v });
    } }
    // half the places by enemies left and distance, half at random among those with the fewest enemies
    const all = [...next.values()].sort((x, y) => x.score - y.score), best = all.slice(0, width / 2), few = all.filter(x => Math.floor(x.score) <= Math.floor(all[0].score) && !best.includes(x));
    while (best.length < width && few.length) best.push(few.splice(rnd(few.length), 1)[0]);
    if (!best.length) break;
    places = best.map(b => { sim.back(b.from.kept); play(b.v); return { kept: sim.keep(), route: b.route, up: b.up }; });
  }
  return { hole, strokes: 0, route: [], played };
}

if (!isMainThread) parentPort.on("message", a => parentPort.postMessage(search(workerData, ...a)));
else {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);      // out of the way of everything else
  const a = process.argv.slice(2), wi = a.indexOf("--write"), write = wi >= 0 && !!a.splice(wi, 1), ai = a.indexOf("--abilities"), [held, want] = ai < 0 ? [-1] : (a.splice(ai, 2)[1] || "0").split(":").map(Number);
  const rom = new Uint8Array(fs.readFileSync(process.env.ROM || at("roms/Kirby's Dream Course (USA).sfc"))), win = {}, limit = {};
  new Function("window", fs.readFileSync(at("docs/js/aces.js"), "utf8"))(win);
  if (held >= 0) new Function("window", fs.readFileSync(at("docs/js/routes.js"), "utf8"))(win);
  const holes = (a[0] || "0-127").split(",").flatMap(s => { const [r, l] = s.split(":"), [x, y = x] = r.split("-").map(Number); if (l) limit[x] = +l; return Array.from({ length: y - x + 1 }, (_, i) => x + i); });
  const res = held > 0 || want ? [] : holes.filter(h => win.HoleAces[h]).map(h => ({ hole: h, strokes: 1, route: [win.HoleAces[h][0].slice(0, 5).join(":")] })), todo = holes.filter(h => held > 0 || want || !win.HoleAces[h]);
  const send = (k, h) => k.postMessage([h, +a[1] || 40, +a[2] || 1000, held, limit[h] || (held < 0) ? limit[h] || 8 : (win.HoleRoutes[h] || [0]).length - (held ? 0 : 1), +a[3] || 0, want]);
  const show = r => console.log(r.hole, r.strokes || "none found", r.route.join("/"), r.up ? "corner slip" : "", held >= 0 ? "holds " + (r.held || 0) : "");
  if (held >= 0) res.forEach(show);       // these runs are long: a line as each hole is done, in no order
  await Promise.all(Array.from({ length: Math.min(todo.length, Math.max(1, +process.env.JOBS || os.cpus().length - 3)) }, () => new Promise((done, fail) => {
    const k = new Worker(fileURLToPath(import.meta.url), { workerData: rom }), next = () => todo.length ? send(k, todo.shift()) : (k.terminate(), done());
    k.on("message", r => { res.push(r); if (held >= 0) show(r); next(); }); k.on("error", fail); next();
  })));
  for (const r of res) if (held < 0 && PLAYED[r.hole]) Object.assign(r, { route: PLAYED[r.hole].split("/"), strokes: 2, up: false });
  res.sort((x, y) => x.hole - y.hole);
  if (held < 0) res.forEach(show);
  if (write && held < 0 && res.length === 128) fs.writeFileSync(at("docs/js/routes.js"), "// Fewest strokes found for the hole viewer, made by tools/fewest_shots.mjs: hole index: [[aim, power, side spin, top spin, fly], ...], a stroke each\nwindow.HoleRoutes = {\n"
    + res.filter(r => r.strokes > 1).map(r => `"${r.hole}": [${r.route.map(s => `[${s.split(":")}]`)}]`).join(",\n") + "\n};\n");
}
