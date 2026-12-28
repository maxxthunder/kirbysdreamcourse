// Puts new holes on the US cart: node tools/make_hole.mjs out.ips [--near] slot:design ...
//   slot    where it goes: 0-63 = course * 8 + hole of the normal game, 64-127 the extra courses, 128-159 two players (each slot is its own: give
//           a hole twice, 0:a.json 64:a.json, to have it in both; it is stored once)
//   design  a JSON file, or the name of one of the three below (flat, slopes, warp). With --near a spot the game has no drawing for gets its nearest tile,
//           which can look broken; it says how many and how far off
//   out     .ips = the patch; .sfc = the patched ROM
// ROM = the US cart (or the one in roms/). It is read only for how the game draws ground and markings (which of its tiles goes where).
//   node tools/make_hole.mjs book tiles.json     saves that as a table of tile numbers, no graphics (about 36 KB zipped; make.html has it as docs/js/tiles.json); with BOOK=tiles.json patches are made
//                                                without a ROM, --near excepted: the nearest tile is found by its pixels
//   node tools/make_hole.mjs log log.txt out.sfc  compares a run of tools/tests/new_hole.lua with the ROM's layers and the simulator (strokes without an ability; it names the strokes it skips)
//   node tools/make_hole.mjs check               checks it all with the ROM; played on the cart by tools/tests/new_hole.lua
// A design: { "name": up to 12 letters, "shape": rows, "height": rows, "objects": rows, "rails": rows }. A row is one y, from y = 0, its cells from x = 0 with
// spaces between, in hex, "." = 0 (no ground, nothing there); the codes are in docs/kdc_play.md. No height = 1 everywhere, no rails = a rail on every side
// where the ground ends (bits 1 2 4 8 = the -y +x +y -x side, 80 = a cell in front of other ground). HoleWrite's own { w, d, S, O, H, E } does as well.
// The ROM grows to 2 MB: the new holes go to banks $A0 up, the eleven pointers of each slot ($88A770), the header's size and
// checksum and, for slots 0, 42, 44 and 77, a title demo's pointer change, nothing else.
// design(), words(), patch() and apply() use nothing of Node, for a page.
const off = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), MB = 0x100000, TABLE = off(0x88A770), HEAD = 0x7FD7;

export const EXAMPLES = {
  flat: { name: "LAWN", shape: Array(9).fill("1 1 1 1 1 1"),
    objects: [". . . . . .", ". . c . . .", ". . . . . .", ". . . . . .", ". . . 4c . .", ". . . . . .", ". 4b . . . .", ". . . . 4c .", ". . . . . ."] },
  slopes: { name: "TWO RAMPS",
    shape:   ["1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1", "4 4 4 4 4 4", "1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1", "6 6 6 6 6 6", "1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1"],
    height:  ["1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1", "2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2", "2 2 2 2 2 2", "1 1 1 1 1 1", "1 1 1 1 1 1", "1 1 1 1 1 1"],
    objects: [". . . . . .", ". . . c . .", ". . . . . .", ". . . . . .", ". . . . 4c .", ". 29 29 29 . .", ". . . . . .", ". . . . . .", ". 4b . . . .", ". . . . 4d .", ". . . . . ."] },
  warp: { name: "WARP POND",
    shape:   ["1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 9 6 6 a 1 1", "1 1 5 1 1 7 1 1", "1 1 5 1 1 7 1 1", "1 1 8 4 4 b 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1"],
    height:  ["2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 1 1 2 2 2", "2 2 2 1 1 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2", "2 2 2 2 2 2 2 2"],
    objects: [". . . . . . . .", ". c . . . . 47 .", ". . . . . . . .", ". b8 . . . . . .", ". . 69 66 66 6a . .", ". . 65 61 61 67 . .", ". 41 65 61 61 67 . .", ". . 68 64 64 6b . .", ". . . . . . b8 .", ". . 4 4 . . . .", ". . 4 4 . . 43 .", ". . . . 4c . . ."] },
};

export const words = s => { const [g, m] = JSON.parse(s); return { ground: new Map(g), marks: new Map(m), parts: new Map(), sheet: new Map(), px: () => "" }; };   // a saved table as a book: enough for every tile a real hole shows
export function design(j) {
  if (j.S) return j;
  const grid = (rows, name) => { const g = rows.map(r => r.trim().split(/\s+/).map(c => c === "." ? 0 : /^[0-9a-f]{1,2}$/i.test(c) ? parseInt(c, 16) : NaN));
    if (g.length !== j.shape.length || g.some(r => r.length !== g[0].length || r.some(isNaN))) throw new Error(`${j.name}: the rows of "${name}" do not fit`); return g; };
  const s = grid(j.shape, "shape"), w = s[0].length, d = s.length, like = (rows, name, fill) => { const g = rows ? grid(rows, name) : s.map((r, y) => r.map((c, x) => fill(x, y))); if (g[0].length !== w) throw new Error(`${j.name}: the rows of "${name}" do not fit`); return g.flat(); };
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < d && s[y][x] > 0, S = s.flat();
  return { w, d, name: j.name, S, O: like(j.objects, "objects", () => 0), H: like(j.height, "height", (x, y) => +at(x, y)),
    E: like(j.rails, "rails", (x, y) => at(x, y) ? !at(x, y - 1) | !at(x + 1, y) << 1 | !at(x, y + 1) << 2 | !at(x - 1, y) << 3 : 0) };
}

// what the 33 pointer bytes of slots 0-255 add up to on the cart, base 36 in threes, and all its bytes: for the new checksum
const OLD = "42t4cp4g644j3zu4gz4dc4374a641044c3zt3xr4194dl4aa40f42s3ry4mk3vx4cv3ui4fu4bt49t4ew3y13zh47k48s45f40w4bg4j94kx49s3w546r4fn42h3t747"
  + "73zd4ge47l4g44313wi46c43r4254bs3y948e3xt4hl4cb4e747u4914e73ol4j74224974do40q40o4gp4cx42p45m44x47z3th3zy3z94em49u3wb4293ue4n33xq4"
  + "dv3wq4h34du4a64gq3vt3ty45c44545f45q4ck4fi4nc4cd40l46n49r43c3ss4613zy4gv4aw4ej3y13t240744443q47440p4ak3x54le4ch4a74974cd4g23mn4h5"
  + "4eu4o54834a13xs4533pf3w63rb4554ax4cr3v94mf40w43347n46k4444094833xt45j43t45x4a54a840y45642n45f48d41i46m46g3ud41b44l4563up4474c84i"
  + "x49d48u3zp48j3yj45q4em41y43q3w93w93w93w93w93w93w93w93w93w93w93w94ef4pk49o4db3t346w3qh3wn3vg40i49q4dg3wm4lt42n45147d49i47241q48r4"
  + "2w43c47z45h4c544s41b46h3yn48e44542740v42j3tm44y4c24ch40947m4hy4i14er47j44t47u3yi45a4i043m43r3w93w93w93w93w93w93w93w93w93w93w93w9", SUM = 0xEEAE;
// the title screen's four demos ($88C870): the slot each plays on and its recording. A demo ends when the ball drops in the cup, so on another hole it would
// go on until somebody presses a button: it gives way to one whose hole is still the cart's own
const DEMOS = [[0, 0xC8D0], [42, 0xC930], [44, 0xCA80], [77, 0xCB38]], DEMO = off(0x88C870);

export function patch(list) {                   // [[slot, what HoleWrite.build gives], ...] -> the IPS
  const banks = [], had = new Map(), rec = []; let sum = SUM + 1;             // 1: the size byte goes from $0A to $0B
  const put = b => { const k = b.join(); if (had.has(k)) return had.get(k);   // each block whole in the first bank with room
    let i = banks.findIndex(q => q.length + b.length <= 0x8000); if (i < 0) i = banks.push([]) - 1; if (i > 31) throw new Error("the holes do not fit in 1 MB");
    const a = (0xA0 + i) << 16 | 0x8000 + banks[i].length; banks[i].push(...b); for (const v of b) sum += v - 255; had.set(k, a); return a; };
  const seen = new Set();
  for (const [slot, h] of list) {
    if (!(Number.isInteger(slot) && slot >= 0 && slot < 256) || seen.has(slot)) throw new Error("slot " + slot + ": 0 to 255, each once"); seen.add(slot);
    [h.header, ...h.packed].forEach((b, t) => { const a = put(b), p = [a & 255, a >> 8 & 255, a >> 16]; sum += p[0] + p[1] + p[2]; rec.push([TABLE + t * 0x300 + slot * 3, p]); });
    sum -= parseInt(OLD.substr(slot * 3, 3), 36); }
  const good = DEMOS.find(d => !seen.has(d[0])); if (good) DEMOS.forEach(([slot, a], i) => { if (seen.has(slot)) { const n = good[1]; rec.push([DEMO + 4 * i, [n & 255, n >> 8]]); sum += (n & 255) + (n >> 8) - (a & 255) - (a >> 8); } });
  sum &= 0xFFFF; rec.push([HEAD, [0x0B]], [HEAD + 5, [~sum & 255, ~sum >> 8 & 255, sum & 255, sum >> 8]]);
  rec.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 32; i++) { const b = banks[i] || [], o = MB + i * 0x8000; if (b.length) rec.push([o, b]); if (b.length < 0x8000) rec.push([o + b.length, 0x8000 - b.length]); }   // a number = that many $FF
  return Uint8Array.from([..."PATCH"].map(c => c.charCodeAt(0)).concat(rec.flatMap(([o, b]) => { const n = b.length || b, l = [n >> 8, n & 255]; return [o >> 16, o >> 8 & 255, o & 255, ...(b.length ? [...l, ...b] : [0, 0, ...l, 255])]; }), [..."EOF"].map(c => c.charCodeAt(0))));
}
export function apply(rom, ips) {
  const out = new Uint8Array(2 * MB); out.set(rom);
  for (let i = 5; String.fromCharCode(...ips.subarray(i, i + 3)) !== "EOF";) { const o = ips[i] << 16 | ips[i + 1] << 8 | ips[i + 2], n = ips[i + 3] << 8 | ips[i + 4]; i += 5;
    if (n) { out.set(ips.subarray(i, i + n), o); i += n; } else { out.fill(ips[i + 2], o, o + (ips[i] << 8 | ips[i + 1])); i += 3; } }
  return out;
}

if (typeof process !== "undefined" && /make_hole\.mjs$/.test(process.argv[1] || "")) {
  const fs = (await import("fs")).default, { createRequire } = await import("module"), HW = createRequire(import.meta.url)("../docs/js/holewrite.js");
  const read = f => new Uint8Array(fs.readFileSync(f)), rom = () => read(process.env.ROM || new URL("../roms/Kirby's Dream Course (USA).sfc", import.meta.url));
  const table = b => JSON.stringify([[...b.ground], [...b.marks]]);
  const arg = process.argv.slice(2), near = arg.includes("--near"), [out, ...what] = arg.filter(a => a !== "--near");
  if (out === "book") fs.writeFileSync(what[0], table(HW.learn(rom())));
  else if (out === "check") {
    const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), ok = (c, m) => { if (!c) throw new Error("BAD: " + m); }, us = rom(), add = r => r.reduce((a, v) => a + v, 0) & 0xFFFF;
    ok(add(us) === SUM && us.length === MB, "not the US cart"); for (let s = 0; s < 256; s++) { let n = 0; for (let t = 0; t < 11; t++) for (let k = 0; k < 3; k++) n += us[TABLE + t * 0x300 + s * 3 + k]; ok(n === parseInt(OLD.substr(s * 3, 3), 36), "pointer sum of slot " + s); }
    DEMOS.forEach(([slot, a], i) => { const at = off(0x880000 | a), w = o => us[o] | us[o + 1] << 8; ok(w(DEMO + 4 * i) === a && us[DEMO + 4 * i + 2] === 0x88 && w(at + 2) * 8 + w(at + 4) === slot, "title demo " + i); });
    const book = words(table(HW.learn(us)));                                 // through the saved form: nothing of the ROM is left but tile numbers
    const test = (list, name) => {                                           // every byte the patch changes is one it may, and the holes read back
      const ips = patch(list), new_ = apply(us, ips), slots = new Set(list.map(l => l[0])); let end = MB * 2; while (new_[end - 1] === 255) end--;
      ok(add(new_) === (new_[HEAD + 7] | new_[HEAD + 8] << 8) && (add(new_) ^ 0xFFFF) === (new_[HEAD + 5] | new_[HEAD + 6] << 8), name + ": checksum");
      for (let i = 0; i < MB; i++) if (new_[i] !== us[i]) { const p = i - TABLE; ok(i === HEAD || i > HEAD + 4 && i < HEAD + 9 || p >= 0 && p < 11 * 0x300 && slots.has((p % 0x300) / 3 | 0) || i >= DEMO && i < DEMO + 16 && slots.has(DEMOS[i - DEMO >> 2][0]), name + ": changed byte " + i.toString(16)); }
      for (const [slot, h] of list) { const at = t => HW.pointer(new_, t, slot);
        ok(eq(new_.subarray(off(at(0)), off(at(0)) + 32), h.header) && h.layers.every((l, t) => eq(HW.layer(new_, t + 1, slot), l) && (at(t + 1) & 0x7FFF) + h.packed[t].length <= 0x8000), `${name}: slot ${slot} does not read back`); }
      console.log(`${name}: ${list.length} slots, patch ${ips.length} bytes, holes ${end - MB} bytes in banks A0-${(0xA0 + (end - 1 - MB >> 15)).toString(16).toUpperCase()}`); };
    const three = Object.values(EXAMPLES).map((j, i) => { const h = HW.build(design(j), book); ok(!h.near.length && !h.made.length, j.name + ": a tile no real hole shows"); console.log(`${j.name}: ${h.packed.reduce((a, b) => a + b.length, 32)} bytes`); return [i, h]; });
    test(three, "the three"); const [h] = three.map(l => l[1]); test([...three, [64, h], [255, h]], "one hole in three slots");
    const all = HW.learn(us); test(Array.from({ length: 64 }, (_, i) => [i, HW.build(HW.read(us, i), all, true)]), "all 64 of the cart's own, written again");
    const D = design({ name: "x", shape: ["1 1 .", "1 1 1"] }); ok(D.E.join() === [9, 3, 0, 12, 4, 7].join() && D.H.join() === "1,1,0,1,1,1", "rails " + D.E);
    for (const bad of [{ name: "x", shape: ["1 1", "1"] }, { name: "x", shape: ["1 1"], objects: ["1 g"] }, { name: "x", shape: ["1 1"], height: ["1"] }]) { let e = ""; try { design(bad); } catch (x) { e = x.message; } ok(/do not fit/.test(e), "a bad design was taken"); }
    console.log("make_hole ok");
  } else if (out === "log") {                                               // what the cart did (tools/tests/new_hole.lua) against the ROM and the simulator
    const LIMIT = 70000 /* passes; the longest shot known to end takes 61,731 */, B = createRequire(import.meta.url)("../docs/js/ballsim.js"), text = fs.readFileSync(what[0], "latin1"), r = read(what[1]); let bad = 0, sim; const say = (ok, m) => { console.log(ok ? "ok " : "BAD", m); if (!ok) bad++; };
    for (const [, s, t, hex] of text.matchAll(/^MEM (\d+) (\d+) (\w+)/gm)) { const h = off(HW.pointer(r, 0, +s)), want = +t ? HW.layer(r, +t, +s) : r.slice(h, h + 32);
      if (!+t) for (const i of [8, 10]) { const v = (want[i] | want[i + 1] << 8) * 8; want[i] = v & 255; want[i + 1] = v >> 8; }   // the loader makes pixels of the picture's size
      say(Buffer.from(want).toString("hex") === hex.slice(0, want.length * 2), `slot ${s} layer ${t}, ${want.length} bytes`); }
    const full = new Map(); for (const [, s, n] of text.matchAll(/^PLACES (\d+) (\d+)/gm)) full.set(s, +n);
    for (const [s, n] of full) say(n < 64, `slot ${s}: up to ${n} of the 64 places for moving things taken`);
    // A stroke's end shows at the next launch (REST), or in the cup. What cannot be compared is named: the last stroke of a route that misses the cup, one with
    // an ability (the simulator has none), and all that comes after that or after one that never ends
    let e, lie, was, name = "", late, lost, skipped = 0; const skip = why => { console.log("skipped", name + why); skipped++; name = ""; };
    for (const [, k, x, y, foes, h, stroke, v, cup, time] of [...text.matchAll(/^(?:REST \d+ (\d+) (\S+) (\S+) (\d+)|hole (\d+) stroke (\d+) ([\d:]+) ball .*?( CUP)?( TIME)?)\r?$/gm), [, "0"]]) {
      if (h) { if (stroke === "1") { sim = B.create(r, "us", +h); lost = ""; } const [aim, power, a, b, fly, press] = v.split(":").map(Number); name = `slot ${h} stroke ${stroke} ${v}: `; late = time;
        if (lost || press) { skip(lost || "with an ability"); lost = "comes after a stroke the simulator cannot follow"; continue; }
        lie = sim.ram.slice(0xD9B0, 0xDA80); sim.launch({ aim, power, spin: [a, b], fly: !!fly }); let n = 0; do e = sim.step(); while (!e.end && ++n < LIMIT);
        if (!e.end) lost = "comes after a stroke the simulator cannot follow";
        name += e.end ? `the simulator ${e.end} ${e.x.toFixed(2)} ${e.y.toFixed(2)}, ${sim.foes.size} enemies; the cart ` : `the simulator still going after ${LIMIT} passes; the cart `;
        if (cup || e.end === "cup" && !time) { say(cup && e.end === "cup", name + (cup ? "cup" : "no cup")); name = ""; } }
      else { if (name && +k) { const out = /^(out|fell)$/.test(e.end), [X, Y] = out ? was : [e.x, e.y]; if (out) sim.setBlock(lie);   // off the ground: back where it lay, the enemies it hit stay hit
          say((out || e.end === "stopped") && Math.abs(X - x) < 0.011 && Math.abs(Y - y) < 0.011 && sim.foes.size === +foes, `${name}${x} ${y}, ${foes} enemies${out ? " (off the ground: only the lie it goes back to is compared)" : ""}`); name = ""; }
        else if (name) skip(late ? "was given up while the ball still moved" : "does not say where the ball stopped, as no stroke follows"); was = [+x, +y]; } }
    console.log(`${bad} BAD, ${skipped} strokes skipped`);
    process.exit(bad ? 1 : 0);
  } else if (!out || !what.length) { console.error("node tools/make_hole.mjs out.ips [--near] slot:design ... | book tiles.json | log log.txt out.sfc | check   (see the top of the file)"); process.exit(1); }
  else {
    if (near && process.env.BOOK) throw new Error("--near needs the ROM, not a table of tile numbers");
    const book = process.env.BOOK ? words(fs.readFileSync(process.env.BOOK, "utf8")) : HW.learn(rom()), made = new Map();
    const ips = patch(what.map(a => { const [, slot, f] = a.match(/^(\d+):(.+)$/) || []; if (!f) throw new Error(a + ": slot:design");
      if (!made.has(f)) { const h = HW.build(design(EXAMPLES[f] || JSON.parse(fs.readFileSync(f, "utf8"))), book, near); made.set(f, h); console.log(`${f}: ${h.packed.reduce((x, b) => x + b.length, 32)} bytes${h.near.length ? `; ${h.near.length} spots of ${h.layers[7].length / 2} have no drawing in the game and get the nearest tile, the worst off by ${Math.max(...h.near.map(n => n[2]))} (1 for a pixel of a wrong shade, 2 for a hole or something over it): look at the hole before you use it` : ""}`); }
      return [+slot, made.get(f)]; }));
    fs.writeFileSync(out, out.endsWith(".sfc") ? apply(rom(), ips) : ips);
  }
}
