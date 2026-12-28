// The best round found for each course, gold where the total is low enough: node tools/gold_routes.mjs [plan file] (US cart)
// The plan has a line a hole, "hole strokes...", a stroke as aim:power:side:top:fly:B (B = the pass B goes down in, 0 = never), as
// tools/fewest_shots.mjs --abilities prints them. With a plan docs/js/goldroutes.js is written from it; without one that file is
// played again and compared. Kirby starts a course with no ability and takes the one in hand along to the next hole ($DA90).
// The viewer has no code from the cart, so a hole played with abilities comes with the ball's path: every second pass, as steps
// of 1/64 in x and y and 1/32 in height (the lowest bit of the height is "in the air"), a byte each or -128 and two bytes.
import fs from "fs";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { withAbilities } from "./ability.mjs";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), B = createRequire(import.meta.url)(at("docs/js/ballsim.js"));
const rom = new Uint8Array(fs.readFileSync(at("roms/Kirby's Dream Course (USA).sfc"))), GOLD = [14, 14, 17, 17, 18, 16, 14, 18, 13, 15, 17, 17, 15, 16, 16, 15];
const file = at("docs/js/goldroutes.js"), old = {}; if (fs.existsSync(file)) new Function("window", fs.readFileSync(file, "utf8"))(old);

function pack(path) {
  const out = [], last = [0, 0, 0];
  for (let i = 0; i < path.length; i += 2) { const p = path[i], v = [Math.round(p.x * 64), Math.round(p.y * 64), Math.round(p.z * 16) * 2 + (p.air ? 1 : 0)];
    v.forEach((a, k) => { const d = a - last[k]; if (d > -128 && d < 128) out.push(d & 255); else out.push(128, d & 255, d >> 8 & 255); last[k] = a; }); }
  return Buffer.from(out).toString("base64");
}
function hole(h, strokes, held) {
  const sim = B.create(rom, "us", h), H = withAbilities(sim, rom), w = a => sim.ram[a] | sim.ram[a + 1] << 8, path = [], hits = [], used = [], at = []; let opens = null, end = "";
  sim.reset(); sim.ram[0xD9C4] = held;
  for (const [aim, power, side, top, fly, press] of strokes) {
    H.press = press; H.used = false; sim.launch({ aim, power, spin: [side, top], fly: !!fly });
    let s, ab = 0; const t = path.length; at.push(t);
    for (let i = 0; i < 5000; i++) { const was = H.used; s = sim.step(); path.push(s); if (H.used && !was) ab = w(0xD9C4); if (s.end) break; }
    end = s.end; used.push(ab);
    for (const e of sim.events) { if ("moving" in e && h !== 52) throw new Error(`hole ${h} crosses something moving`);   // course 7 hole 5: every hole in one found passes a moving Kracko; the listed one went in on the real game
      if ("enemy" in e) hits.push([e.enemy, t + e.pass]); if ("opens" in e) opens = [e.opens, t + e.pass]; }
  }
  const r = { held, s: strokes.map((s, i) => [...s.slice(0, 5), used[i] ? s[5] : 0, used[i]]) };
  if (used.some(Boolean)) Object.assign(r, { n: path.length, p: pack(path), at, hits, opens });
  return { r, end, held: w(0xD9C4) };
}

const plan = {}, arg = process.argv[2];
if (arg) for (const l of fs.readFileSync(arg, "utf8").split(/\r?\n/)) { const [h, ...s] = l.trim().split(/[\s/]+/); if (h) plan[h] = s.map(x => x.split(":").map(Number)); }
else for (const h in old.GoldRoutes || {}) plan[h] = old.GoldRoutes[h].s;
const out = {}; let bad = 0;
for (let c = 0; c < 16; c++) { let held = 0, n = 0;
  if (!plan[c * 8]) continue;
  for (let h = c * 8; h < c * 8 + 8; h++) { const x = hole(h, plan[h], held); held = x.held; n += plan[h].length; out[h] = x.r; if (x.end !== "cup") { bad++; console.log(`hole ${h}: ${x.end}`); } }
  console.log(`course ${c + 1}: ${n} shots, gold at ${GOLD[c]}${n > GOLD[c] ? " NOT GOLD" : ""}`); }
const js = "// The best round found for each course, made by tools/gold_routes.mjs: hole index: held = the ability brought along, s = a stroke each [aim, power,\n// side spin, top spin, fly, pass B goes down in, ability used], and for holes with abilities n passes, p = the ball's path, at = the pass each stroke starts, hits and opens = [cell, pass]\nwindow.GoldRoutes = {\n"
  + Object.keys(out).map(h => `"${h}": ${JSON.stringify(out[h])}`).join(",\n") + "\n};\n";
if (arg) { if (!bad) fs.writeFileSync(file, js); } else if (js !== fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n")) { bad++; console.log("docs/js/goldroutes.js differs from what the game's code gives"); }
console.log(bad ? `${bad} wrong` : `${Object.keys(out).length} holes ok, ${js.length} bytes`); process.exit(bad ? 1 : 0);
