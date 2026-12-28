// Two more routes a hole for the hole viewer: node tools/route_kinds.mjs easy|fast [holes = 0-127] [width = 14] [shots a place = 500] [seed = 0] [--write]
// Plain Kirby in docs/js/ballsim.js (US cart), played on stroke by stroke like tools/fewest_shots.mjs; shots that touch no moving Gordo or lightning.
//   easy  the most forgiving route. Each stroke is tried with the aim and the power 0, 2 and 4 degrees and steps off either way, 25 ways in all, and
//         counts as good when it still hits what the listed one hits and stops within a square of it, or still drops in the cup.
//   fast  the least time: the frames the ball moves plus BETWEEN for each further stroke (the soonest the next one can start).
// Prints a line a hole: index, strokes, "good ways a stroke" or frames, the route as aim:power:side:top:fly/...
// --write puts them in docs/js/routekinds.js (window.EasyRoutes, window.FastRoutes: hole index: [[aim, power, side, top, fly, good ways], ...]),
// keeping a route already there when it is as good or better. "check" instead of a kind plays every listed route again, and says where another list
// (holes in one, fewest shots, easy, best rounds without an ability) has a quicker one than FastRoutes; "listed" puts those in, "table" prints the notes' table.
import fs from "fs";
import os from "os";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { random } from "./ability.mjs";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), B = createRequire(import.meta.url)(at("docs/js/ballsim.js"));
export const BETWEEN = 131;  // measured with A mashed on the US cart: 131 to 254 frames from the last ball update to the next stroke's first
const FEW = 0.12;        // easy: what a further stroke costs, in -ln(share of good ways)

function search(rom, kind, hole, width, shots, seed, known) {
  const easy = kind === "easy", sim = B.create(rom, "us", hole), m = sim.ram, W = sim.width, w = a => m[a] | m[a + 1] << 8;
  const rnd = random(hole * 7919 + 1 + seed * 104729);
  const target = () => { for (let i = 0; i < W * sim.depth; i++) if (m[0x8390 + i] === 0x08) return i; return -1; };
  const off = (c, x, y) => Math.hypot(c % W + 0.5 - x, Math.floor(c / W) + 0.5 - y);
  const play = (v, slope) => {
    sim.launch({ aim: (v[0] + 360) % 360, power: Math.min(63, Math.max(1, v[1])), spin: [v[2], v[3]], fly: !!v[4] });
    if (slope) { m[0x6A72] = 2; m[0xDA3A] = 0xB0; m[0xDA3B] = 7; }     // what the aiming guide can leave behind
    let s, near = 99, left = -1, goal = -1, i = 0;
    for (; i < 3000; i++) { s = sim.step(); if (s.end) break;
      if (!(i & 3)) { if (left !== sim.foes.size) { left = sim.foes.size; near = 99; goal = target(); }
        if (goal >= 0) near = Math.min(near, off(goal, s.x, s.y)); else for (const c of sim.foes) near = Math.min(near, off(c, s.x, s.y)); } }
    return { end: s.end, x: s.x, y: s.y, n: i + 1, near, left: sim.foes.size, bad: sim.events.some(e => e.moving != null) };
  };
  // how many of the 25 ways do the stroke's job; gives up once it can't reach `need`
  const ways = (kept, v, r, need) => { sim.back(kept); play(v); const foes = [...sim.foes]; let good = 1, left = 24;
    for (const [da, dp] of AROUND) { sim.back(kept); const q = play([v[0] + 2 * da, v[1] + 2 * dp, v[2], v[3], v[4]]);
      if (!q.bad && q.end === r.end && (r.end === "cup" || [...sim.foes].every(c => foes.includes(c)) && Math.hypot(q.x - r.x, q.y - r.y) < 1)) good++;
      if (good + --left < need) return 0; }
    return good; };
  const cost = (good, v) => FEW + ((v[2] !== 6) + (v[3] !== 6)) * 0.04 - Math.log(good / 25);     // spin is one more thing to set
  sim.reset(); const tee = sim.keep(); let best = null, places = [{ kept: tee, route: [], cost: 0 }];
  if (known) { sim.back(tee); let c = 0, e, k = tee; for (const v of known) { e = play(v); c += easy ? cost(v[5], v) : e.n + BETWEEN; } if (e.end === "cup") best = { cost: c, route: known }; }
  for (let stroke = 1; stroke <= 7 && places.length; stroke++) { const next = new Map();
    for (const p of places) { const good = []; sim.back(p.kept);
      const x0 = w(0xD9F2) + w(0xD9F0) / 65536, y0 = w(0xD9F6) + w(0xD9F4) / 65536, goal = target(), foes0 = sim.foes.size;
      const dirs = (goal < 0 ? [...sim.foes] : [goal]).map(c => Math.round(Math.atan2(Math.floor(c / W) + 0.5 - y0, c % W + 0.5 - x0) * 180 / Math.PI) + 360);
      const cands = [];
      for (let i = 0; i < shots * (stroke === 1 ? 6 : 1); i++) {
        if (i % 500 === 0) good.length = 0;
        const fly = rnd(2); let v = [rnd(360), 1 + rnd(63), rnd(3) ? 6 : rnd(13), fly && !rnd(3) ? rnd(13) : 6, fly];
        if (dirs.length && rnd(2)) v[0] = (dirs[rnd(dirs.length)] + rnd(31) - 15) % 360;
        if (good.length && rnd(3)) { const g = good[rnd(good.length)][1], by = [1, 3, 10][rnd(3)], near = (x, b) => Math.min(63, Math.max(1, x + rnd(2 * b + 1) - b));
          v = [(g[0] + rnd(2 * by + 1) - by + 360) % 360, near(g[1], Math.min(by, 5)), rnd(3) ? g[2] : rnd(13), g[4] && !rnd(3) ? rnd(13) : g[3], g[4]]; }
        sim.back(p.kept); const r = play(v); if (r.bad) continue;
        const score = r.end === "cup" ? -1e4 + r.n : r.left + r.near / 100;
        if (good.length < 8 || score < good[7][0]) { good.push([score, v]); good.sort((x, y) => x[0] - y[0]); good.length = Math.min(8, good.length); }
        if (r.end !== "cup" && r.end !== "stopped") continue;
        if (r.end === "stopped" && r.left === foes0 && goal < 0 && rnd(4)) continue;      // moves without a hit: a few
        cands.push([v, r]);
      }
      if (easy) {   // trying all 25 ways is the slow part: the hits first, one of each kind of result, then small changes to the best
        const kinds = new Map(); for (const [v, r] of cands) { const k = r.end + "," + r.left + "," + (r.end === "cup" ? (v[0] >> 3) + "," + (v[1] >> 2) + v[4] : (r.x | 0) + "," + (r.y | 0)); const l = kinds.get(k); if (!l) kinds.set(k, [[v, r]]); else l.push([v, r]); }
        // the more shots ended the same way, the easier it is likely to be
        const list = [...kinds.values()].sort((x, y) => (y.length + 1) * 3 ** (foes0 - y[0][1].left + (y[0][1].end === "cup" ? 1 : 0)) - (x.length + 1) * 3 ** (foes0 - x[0][1].left + (x[0][1].end === "cup" ? 1 : 0))).slice(0, 24);
        for (const l of list) { let top = 0, tv, tr;
          for (let k = 0; k < 7; k++) { let [v, r] = l[rnd(l.length)];
            if (top && k > 2) { v = [(tv[0] + rnd(5) + 358) % 360, Math.min(61, Math.max(3, tv[1] + rnd(5) - 2)), tv[2], tv[3], tv[4]]; sim.back(p.kept); r = play(v); if (r.bad || r.end !== tr.end || r.left > tr.left) continue; }
            const g = ways(p.kept, v, r, Math.max(8, top + 1)); if (g > top) { top = g; tv = v; tr = r; } }
          if (top) take(p, tv, tr, cost(top, tv), top); }
      } else for (const [v, r] of cands) take(p, v, r, r.n + BETWEEN);
    }
    const all = [...next.values()].filter(x => !best || x.cost < best.cost).sort((x, y) => x.score - y.score), pick = all.slice(0, Math.ceil(width * 0.7)), rest = all.slice(pick.length);
    while (pick.length < width && rest.length) pick.push(rest.splice(rnd(Math.min(rest.length, width * 4)), 1)[0]);
    places = pick.map(b => { sim.back(b.from.kept); play(b.v); return { kept: sim.keep(), route: b.route, cost: b.cost }; });
    function take(p, v, r, c, g) { const total = p.cost + c, route = [...p.route, g ? [...v, g] : v]; if (best && total >= best.cost) return;
      if (r.end === "cup") { sim.back(tee); let e; for (const s of route) e = play(s, true); if (e.end === "cup") { sim.back(tee); for (const s of route) e = play(s); if (e.end === "cup") best = { cost: total, route }; } return; }
      const goal = r.left ? 0 : 1, k = r.left + "," + (r.x * 2 | 0) + "," + (r.y * 2 | 0), o = next.get(k), score = total + (r.left + 0.1 * goal) * (easy ? 0.35 : BETWEEN * 0.7) + Math.min(r.near, 9) * (easy ? 0.03 : 10);
      if (!o || score < o.score) next.set(k, { score, route, cost: total, from: p, v }); }
  }
  return { hole, cost: best && best.cost, route: best ? best.route : [] };
}
// the quickest route without an ability any list of the viewer has for a hole: [its cost, the route]
export function quickest(rom, w, h) {
  const sim = B.create(rom, "us", h), gold = w.GoldRoutes[h] && !w.GoldRoutes[h].s.some(s => s[6]) && w.GoldRoutes[h].s; let best = null;
  for (const l of [w.FastRoutes[h], ...(w.HoleAces[h] || []).map(a => [a]), w.HoleRoutes[h], w.EasyRoutes[h], gold]) { if (!l) continue; let ok = true, cost = 0;
    for (const slope of [false, true]) { sim.reset(); let e, n = -BETWEEN;    // it has to drop whatever the aiming guide left behind
      for (const [aim, power, side, top, fly] of l) { sim.launch({ aim, power, spin: [side, top], fly: !!fly }); if (slope) { sim.ram[0x6A72] = 2; sim.ram[0xDA3A] = 0xB0; sim.ram[0xDA3B] = 7; }
        const p = sim.run(3000); n += p.length + BETWEEN; e = p.pop().end; if (sim.events.some(q => q.moving != null) && l !== w.FastRoutes[h]) ok = false; }
      if (e !== "cup") ok = false; if (!slope) cost = n; }
    if ((ok || !best) && (!best || cost < best[0])) best = [cost, l.map(s => s.slice(0, 5))]; }
  return best;
}
const save = win => fs.writeFileSync(at("docs/js/routekinds.js"), "// Made by tools/route_kinds.mjs: hole index: a stroke each [aim, power, side spin, top spin, fly], in EasyRoutes then how many of the 25 ways\n// up to 4 degrees and 4 power steps off (in twos) still do the stroke's job\n"
    + Object.values({ EasyRoutes: 1, FastRoutes: 1 }).map((_, i) => { const n = ["EasyRoutes", "FastRoutes"][i]; return `window.${n} = {\n` + Object.keys(win[n]).map(h => `"${h}": ${JSON.stringify(win[n][h])}`).join(",\n") + "\n};\n"; }).join(""));
const AROUND = []; for (let r = 4; r > 0; r--) for (let a = -2; a <= 2; a++) for (let p = -2; p <= 2; p++) if (Math.abs(a) + Math.abs(p) === r) AROUND.push([a, p]);

if (!isMainThread) parentPort.on("message", a => parentPort.postMessage(search(workerData, ...a)));
else {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const a = process.argv.slice(2), wi = a.indexOf("--write"), write = wi >= 0 && !!a.splice(wi, 1), kind = a[0], name = { easy: "EasyRoutes", fast: "FastRoutes" }[kind];
  if (["check", "listed", "table"].includes(kind)) {          // every listed stroke again: does each route still drop, on the page's own simulator?
    const rom = new Uint8Array(fs.readFileSync(at("roms/Kirby's Dream Course (USA).sfc"))), w = {}; let bad = 0, n = 0; for (const f of ["aces", "routes", "routekinds", "goldroutes"]) new Function("window", fs.readFileSync(at(`docs/js/${f}.js`), "utf8"))(w);
    for (const l of ["EasyRoutes", "FastRoutes"]) { if (Object.keys(w[l]).length < 128) console.log(l, "has no route for", Array.from({ length: 128 }, (_, i) => i).filter(i => !w[l][i]).join(" "));
      for (const h in w[l]) { const s = B.create(rom, "us", +h); let e; for (const [aim, power, side, top, fly] of w[l][h]) { s.launch({ aim, power, spin: [side, top], fly: !!fly }); e = s.run(3000).pop().end; } n++; if (e !== "cup") { bad++; console.log(l, h, e); } } }
    const cost = Array.from({ length: 128 }, (_, h) => quickest(rom, w, h)), few = h => quickest(rom, { HoleAces: {}, GoldRoutes: {}, FastRoutes: {}, EasyRoutes: {}, HoleRoutes: { [h]: w.HoleRoutes[h] || [w.HoleAces[h][0]] } }, h)[0];
    for (let h = 0; h < 128; h++) if (JSON.stringify(cost[h][1]) !== JSON.stringify(w.FastRoutes[h])) { console.log("hole", h, "has a quicker route in another list:", JSON.stringify(cost[h][1])); if (kind === "listed") w.FastRoutes[h] = cost[h][1]; else bad++; }
    if (kind === "listed") save(w);
    if (kind === "table") { const s = f => f / 60.0988, sum = l => l.reduce((a, b) => a + b, 0), all = [];
      for (let c = 0; c < 16; c++) { const q = [0, 1, 2, 3, 4, 5, 6, 7].map(i => c * 8 + i), a = q.map(h => cost[h][0]), b = q.map(few); all.push([sum(a), sum(b)]);
        console.log(`| ${c > 7 ? "Extra " + (c - 7) : c + 1} | ${a.map(v => s(v).toFixed(1)).join(" ")} | ${Math.round(s(sum(a)))} s | ${Math.round(s(sum(b)))} s | ${q.map(h => w.EasyRoutes[h] ? w.EasyRoutes[h].length : "–").join(" ")} |`); }
      console.log((s(sum(all.map(a => a[0]))) / 60).toFixed(1), "minutes against", (s(sum(all.map(a => a[1]))) / 60).toFixed(1), "; more strokes than the fewest on", cost.filter((c, h) => c[1].length > (w.HoleAces[h] ? 1 : w.HoleRoutes[h].length)).length, "holes"); }
    console.log(n, "routes,", bad, "miss or are not the quickest"); process.exit(bad ? 1 : 0); }
  if (!name) { console.log("easy or fast?"); process.exit(1); }
  const rom = new Uint8Array(fs.readFileSync(at("roms/Kirby's Dream Course (USA).sfc"))), file = at("docs/js/routekinds.js"), win = { EasyRoutes: {}, FastRoutes: {} };
  const load = (f, w = {}) => { if (fs.existsSync(f)) new Function("window", fs.readFileSync(f, "utf8"))(w); return w; };
  load(file, win); const few = { ...load(at("docs/js/routes.js")).HoleRoutes }, aces = load(at("docs/js/aces.js")).HoleAces; for (const h in aces) few[h] = [aces[h][0].slice(0, 5)];   // fast starts from the fewest shots
  const todo = (a[1] || "0-127").split(",").flatMap(s => { const [x, y = x] = s.split("-").map(Number); return Array.from({ length: y - x + 1 }, (_, i) => x + i); }), res = [];
  await Promise.all(Array.from({ length: Math.min(todo.length, +process.env.JOBS || os.cpus().length - 3) }, () => new Promise((done, fail) => {
    const k = new Worker(fileURLToPath(import.meta.url), { workerData: rom }), next = () => { if (!todo.length) { k.terminate(); return done(); } const h = todo.shift(); k.postMessage([kind, h, +a[2] || 14, +a[3] || 500, +a[4] || 0, win[name][h] || (kind === "fast" ? few[h] : undefined)]); };
    k.on("message", r => { res.push(r); next(); }); k.on("error", fail); next();
  })));
  res.sort((x, y) => x.hole - y.hole);
  for (const r of res) { console.log(r.hole, r.route.length || "none found", r.route.length ? (kind === "easy" ? r.route.map(v => v[5]).join(" ") : r.cost - BETWEEN) : "", r.route.map(v => v.join(":")).join("/")); if (r.route.length) win[name][r.hole] = r.route; }
  if (write) load(file, win), res.forEach(r => { if (r.route.length) win[name][r.hole] = r.route; }), save(win);
}
