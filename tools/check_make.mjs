// Checks make.html and docs/js/editor.js: node tools/check_make.mjs
//   drawing: every tool and piece in all its turns, rails, four turns give the same hole back; links and files: there and back, broken and made-up ones refused;
//   the ready holes and a random scribble: what the page plays is what was drawn, the search's route ends in the cup; Shuffle: the page's own scripts give Node's patch and the enemies' right abilities;
//   the 64 new holes (docs/js/newcourses.js): each opens, goes into a link and back, and its shots end in the cup;
//   My holes: the page's own script with two tabs open: Undo, Save, Delete and a patch never lose or mix up a saved hole.
//   putting holes on the cart from the tile list alone (docs/js/tiles.json);
//   With the US ROM in roms/ also: the list is up to date and gives the same patch; the ready holes need no made-up tile, a hole edited with the tools gives the patch tools/make_hole.mjs gives, and spots without a tile are named
import fs from "fs";
import os from "os";
import path from "path";
import vm from "vm";
import assert from "node:assert/strict";
import { createRequire } from "module";
import { execFileSync } from "child_process";
import { unpack } from "./hole_data.mjs";
import { EXAMPLES, design } from "./make_hole.mjs";
const need = createRequire(import.meta.url), at = p => new URL("../" + p, import.meta.url), read = p => new Uint8Array(fs.readFileSync(at(p)));
const E = need("../docs/js/editor.js"), HW = need("../docs/js/holewrite.js"), B = need("../docs/js/ballsim.js"), R = need("../docs/js/randomizer.js");
const data = unpack(read("docs/js/holes.bin")), same = (a, b, m) => assert.deepEqual([a.w, a.d, a.S, a.O, a.H, a.E], [b.w, b.d, b.S, b.O, b.H, b.E], m), draw = (D, l) => l.reduce((D, [id, x, y, o]) => { const r = E.put(D, id, { x, y, ...o }); assert.ok(r.D, `${id}: ${r.no}`); return r.D; }, D);
const rnd = (a => n => { a = Math.imul(a ^ a >>> 15, 0x2C1B3C6D) + 0x9E3779B9 | 0; return (a >>> 8) % n; })(7);

// ---- drawing
const lawn = draw(E.blank(12, 12), [["field", 2, 2], ["field", 8, 2], ["field", 2, 8], ["field", 8, 8], ["tee", 1, 1], ["enemy", 10, 1], ["enemy", 10, 10, { code: 0x57 }]]);
assert.deepEqual(E.check(lawn), []); assert.equal(lawn.E.filter(e => e).length, 44, "rails round the lawn only");
for (const t of [...E.TOOLS, ...E.PIECES]) for (let n = 0; n < t.turns; n++) { let D = draw(lawn, t.id === "rail" ? [["down", 6, 5], ["down", 5, 6], ["down", 4, 5], ["down", 5, 4]] : []);
  D = draw(D, [[t.id, 5, 5, { turn: n, side: n, level: 3 }]]); if (t.id.startsWith("warp")) D = draw(D, [[t.id, 8, 8, { turn: n }]]);
  assert.deepEqual(E.check(D), [], `${t.id} turned ${n}`); let q = D; for (let i = 0; i < 4; i++) { assert.deepEqual(E.check(q), [], `${t.id} ${n}, hole turned ${i}`); q = E.turn(q); } same(q, D, t.id + ": four turns"); }
const once = E.turn(draw(lawn, [["slope", 5, 5, { turn: 0 }], ["arrow", 7, 5, { turn: 1 }]])), again = draw(E.turn(lawn), [["slope", 6, 5, { turn: 1 }], ["arrow", 6, 7, { turn: 2 }]]); same(once, again, "a turned hole = a hole drawn with turned tools");
let D = draw(lawn, [["erase", 5, 5]]); assert.deepEqual([D.E[4 * 12 + 5], D.E[5 * 12 + 6], D.E[6 * 12 + 5], D.E[5 * 12 + 4]], [4, 8, 1, 2], "rails round a gap"); D = draw(D, [["ground", 5, 5]]); same(D, lawn, "a gap closed again");
assert.ok(E.put(lawn, "rail", { x: 5, y: 5, side: 0 }).no && E.put(lawn, "field", { x: 5, y: 5, level: 99 }).no && E.put(E.put(lawn, "slope", { x: 5, y: 5 }).D, "tee", { x: 5, y: 5 }).no, "what can't be drawn is said");
assert.equal(draw(lawn, [["tee", 4, 4]]).O.filter(c => c === 12).length, 1, "one tee");
{ const [m] = E.check(draw(E.seat(lawn, 16), [["ground", 14, 14], ["slope", 14, 13, { level: 1 }], ["rail", 2, 2, { side: 0, on: true }]])), bad = { ...lawn, O: lawn.O.map((c, k) => k === 65 ? 0x60 : c) }, l = E.check(E.seat(bad, 16)), warp = E.check(draw(lawn, [["warp", 4, 7]]));
  assert.equal(warp.length, 1); assert.deepEqual(warp[0].cells, [[4, 7]], "a lone warp is marked"); assert.match(warp[0].text, /partner/); assert.match(E.check(draw(lawn, [["belt", 4, 7], ["water", 7, 7]]))[0].text, /not both/);
  assert.ok(!m, "raised ground"); assert.deepEqual(l[0].cells[0], [65 % 12 + 2, (65 / 12 | 0) + 2], "a reason points at its cell on the board: " + JSON.stringify(l)); assert.ok(!/cell \d/.test(l[0].text), l[0].text); }
const none = draw(E.blank(6, 6), [["field", 3, 3]]); assert.equal(E.check(none).length, 2, "no tee, no enemies: " + JSON.stringify(E.check(none)));

// ---- links and files
const ready = [...E.STARTS.map(f => f()), ...Object.values(EXAMPLES).map(j => ({ ...design(j) })), lawn];
for (const D of ready) { const c = E.crop(D).D, s = E.toLink(D), b = E.fromLink(s); assert.match(s, /^[\w-]+$/); same(b, c, "link"); assert.equal(b.name, D.name); same(E.crop(E.seat(b, 24)).D, c, "seat and crop"); same(await E.fromFile(E.toFile({ ...D, name: D.name || "X" })), c, "file"); assert.deepEqual(E.check(D), [], D.name); }
{ const s = E.toLink(ready[0]), no = (t, m) => assert.throws(() => E.fromLink(t), /^Error: (This link|There is|This hole)/, m); no(""); no("%%%"); no("a".repeat(30000)); no("é");
  for (let i = 0; i < s.length; i++) { no(s.slice(0, i), "cut at " + i); const c = s[i] === "A" ? "B" : "A"; try { same(E.fromLink(s.slice(0, i) + c + s.slice(i + 1)), E.crop(ready[0]).D, "a changed letter gave another hole"); } catch (e) { if (e instanceof assert.AssertionError) throw e; } }
  for (let i = 0; i < 3000; i++) { try { E.fromLink(Buffer.from(Array.from({ length: rnd(60) }, () => rnd(256))).toString("base64url")); assert.fail("noise was taken"); } catch (e) { if (e instanceof assert.AssertionError) throw e; assert.match(e.message, /^(This link|There is|This hole)/, e.message); } }
  for (const [l, v] of [["S", 28], ["S", 3], ["O", 0x0D], ["O", 0xFF], ["H", 16], ["E", 0x40]]) { const D = { ...lawn, [l]: lawn[l].map((q, k) => k === 40 ? v : q) }; no(E.toLink(D), l + v); await assert.rejects(E.fromFile(E.toFile(D)), /^Error: There is/); }
  for (const t of ["", "{}", "[]", "null", "{\"shape\":[\"1 1\",\"1\"]}", "{\"shape\":5}", "x".repeat(2e5)]) await assert.rejects(E.fromFile(t), /^Error: This file is not a hole/, t.slice(0, 20));
  const D = await E.fromFile(JSON.stringify({ name: "<img src=x onerror=1>", shape: ["1 1"] })); assert.equal(D.name, "IMG SRCX ONE"); }

// ---- playing: what BallSim gets is what was drawn, and the route found ends in the cup
const img = E.image(data); assert.ok(data.length === 0x100000 && img.rom.subarray(0x100000).every(v => !v));
const looks = D => { let r, n = 0; const it = E.search(B, img.rom, E.SLOT, 1); while (!(r = it.next()).done && ++n < 60000); return r.done && r.value; };
{ const D = E.blank(24, 24); D.S = D.S.map(() => 1); for (let k = 0; k < 576; k++) { D.H[k] = rnd(16); D.E[k] = rnd(16); D.O[k] = rnd(3) ? 0 : 4; } img.set(D); const b = HW.read(img.rom, E.SLOT); same({ ...b, S: [...b.S], O: [...b.O], H: [...b.H], E: [...b.E] }, D, "image"); }
for (const D of ready) { img.set(E.crop(D).D); const route = looks(D); assert.ok(route, D.name + ": no way found"); const sim = B.create(img.rom, "us", E.SLOT); let s; for (const v of route) { sim.launch({ aim: v[0], power: v[1], spin: [v[2], v[3]], fly: !!v[4] }); s = sim.run(4000).pop(); } assert.equal(s.end, "cup", D.name); console.log(`${D.name || "lawn"}: finished in ${route.length}`); }
img.set(E.crop(none).D); assert.equal(looks(none), null, "no tee: nothing to find");

// ---- the 64 new holes: each can be opened, shared and played, and the shots the page shows end in the cup on the last stroke
{ const w = {}; new Function("window", fs.readFileSync(at("docs/js/newcourses.js"), "utf8"))(w); assert.equal(w.NewCourses.length, 64);
  for (const n of w.NewCourses) { const id = `${n.course}/${n.hole} ${n.title}`, c = E.crop(n).D; assert.deepEqual(E.check(n), [], id); same(E.fromLink(E.toLink(n)), c, id + ": link"); img.set(c); const sim = B.create(img.rom, "us", E.SLOT);
    const ends = n.route.map(v => { sim.launch({ aim: v[0], power: v[1], spin: [v[2], v[3]], fly: !!v[4] }); return sim.run(4000).pop().end; }); assert.equal(ends.indexOf("cup"), ends.length - 1, id + ": " + ends); }
  for (let c = 0; c < 8; c++) assert.equal(w.NewCourses.medals[c][2], w.NewCourses.slice(c * 8, c * 8 + 8).reduce((s, n) => s + n.route.length, 0), "gold of course " + (c + 1)); }

// ---- the shuffle, with the page's own scripts and its own reader of holes.bin
{ const html = fs.readFileSync(at("make.html"), "utf8"), src = html.match(/async function holesBin\(\)[\s\S]*?\n}\n/)[0], page = vm.createContext({ fetch: async f => ({ ok: true, arrayBuffer: async () => read(f).buffer }), Uint8Array, DataView, console }); page.window = page;
  for (const f of ["ballsim", "holewrite", "editor", "aces", "routes", "routekinds", "randomizer"]) vm.runInContext(fs.readFileSync(at(`docs/js/${f}.js`), "utf8"), page); page.base = await vm.runInContext(`${src}; holesBin()`, page); assert.deepEqual(page.base, data, "holes.bin");
  const lib = { BallSim: B, HoleWrite: HW }; for (const f of ["aces", "routes", "routekinds"]) new Function("window", fs.readFileSync(at(`docs/js/${f}.js`), "utf8"))(lib);
  for (const [seed, o] of [["pebble 12", { holes: true, enemies: true, extra: false }], ["Zoë 🎲", { holes: true, enemies: false, extra: true }]]) { const a = vm.runInContext(`Randomizer.make(base, ${JSON.stringify(seed)}, ${JSON.stringify(o)})`, page), b = R.make(data, seed, o, lib); assert.ok(Buffer.compare(Buffer.from(a.ips), Buffer.from(b.ips)) === 0 && a.seed === b.seed, "shuffle " + seed); assert.ok(a.courses.length === (o.extra ? 16 : 8));
    const foes = a.courses.flatMap(c => c.holes.flatMap(h => h.enemies)), named = new Map(E.ENEMIES.filter(([c]) => c > 0x40 && c < 0x4A)); assert.ok(foes.some(e => e.code === 0x47) && foes.some(e => e.code === 0x49)); for (const e of foes) if (named.has(e.code)) assert.equal(e.ability, named.get(e.code), "ability of code " + e.code.toString(16)); } }

// ---- My holes: make.html's own script on a stand-in for the page, a tab each time tab() is called; every tab has the same storage, and none hears of the others unless told
{ const html = fs.readFileSync(at("make.html"), "utf8"), box = {}, code = f => new vm.Script(fs.readFileSync(at(`docs/js/${f}.js`), "utf8")), libs = ["ballsim", "holewrite", "holeview", "editor"].map(code), main = new vm.Script(html.split('<script>\n"use strict";')[1].split("</script>")[0]);
  let full = false; const text = () => JSON.parse(box["kdc-make"]).holes.map(h => { const D = E.fromLink(h.link); return D.name + ":" + D.S.filter(s => s).length; }).join(" ");
  const tab = async (hash = "") => { const els = {}, on = {}, paint = new Proxy(() => paint, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : paint, set: () => true });
    const make = () => { let html = "", kids = []; const c = new Set(); return { style: {}, dataset: {}, value: "", hidden: false, disabled: false, files: [], get children() { return kids; }, get firstChild() { return kids[0]; }, get innerHTML() { return html; }, set innerHTML(v) { html = v; kids = Array.from({ length: 5 }, make); }, get textContent() { return html; }, set textContent(v) { html = String(v); kids = []; },
      classList: { add: k => c.add(k), remove: k => c.delete(k), toggle() {}, contains: k => c.has(k) }, attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; }, append(...l) { kids.push(...l); }, appendChild(l) { kids.push(l); }, addEventListener() {}, querySelectorAll: () => Array.from({ length: 30 }, make), querySelector: () => make(), focus() {}, scrollIntoView() {}, click() { this.onclick?.(); }, getContext: () => paint, clientWidth: 0 }; };
    const $ = id => els[id] ??= make(), w = vm.createContext({ console, Uint8Array, DataView, URLSearchParams, atob, btoa, setTimeout: f => setImmediate(f), clearTimeout: clearImmediate, performance, navigator: {}, devicePixelRatio: 1, LIGHT_RULES: [], matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: (k, f) => { on[k] = f; },
      location: { hash, protocol: "file:", pathname: "/", href: "make.html" }, history: { replaceState() {} }, fetch: async f => ({ ok: true, arrayBuffer: async () => read(f).buffer }), getComputedStyle: () => ({ getPropertyValue: () => "#000" }), document: { getElementById: $, createElement: make, body: make(), head: make(), documentElement: make(), addEventListener() {}, querySelectorAll: () => [], querySelector: () => null },
      localStorage: { getItem: k => box[k] ?? null, setItem(k, v) { if (full) throw new Error("full"); box[k] = String(v); } } }); w.window = w;
    for (const s of libs) s.runInContext(w); const run = s => vm.runInContext(s, w); run("HoleView.mount = () => ({ show() {}, draw() {}, play() {} })"); main.runInContext(w); for (let i = 0; i < 100 && !$("start").onchange; i++) await new Promise(ok => setTimeout(ok, 20)); assert.ok($("start").onchange, "the page did not start");
    const press = id => $(id).onclick(), row = n => $("mine").children.find(r => r.children[1].textContent === n);
    return { $, run, press, on, name: n => { $("name").value = n; $("name").oninput(); }, put: (id, x, y) => run(`if (Math.max(${x}, ${y}) >= D.w) throw Error("off the board"); change(E.put(D, "${id}", { x: ${x}, y: ${y} }).D)`), open: n => row(n).children[3].onclick(), del: n => { const b = row(n).children[4]; b.onclick(); b.onclick(); }, place: (n, v) => { const s = row(n).children[2]; s.value = String(v); s.onchange(); }, rows: () => $("mine").children.map(r => r.children[1].textContent).join(" ") }; };
  const two = t => { t.press("clear"); t.put("field", 3, 3); t.name("ALPHA"); t.press("save"); t.press("clear"); t.put("ground", 3, 3); t.name("BETA"); t.press("save"); }, a = await tab(), n = E.put(E.blank(12, 12), "field", { x: 3, y: 3 }).D.S.filter(s => s).length, A = `ALPHA:${n}`;
  two(a); assert.equal(text(), A + " BETA:1");
  a.open("ALPHA"); a.open("BETA"); a.press("undo"); assert.equal(a.$("name").value, "ALPHA"); a.press("save"); assert.equal(text(), A + " BETA:1", "Undo after Open, then Save");
  a.press("redo"); a.put("ground", 6, 6); a.press("save"); assert.equal(text(), A + " BETA:2", "Redo keeps the hole's own place"); a.press("clear"); a.press("undo"); a.press("save"); assert.equal(text(), A + " BETA:2", "Undo after Clear");
  a.press("undo"); a.press("save"); assert.equal(text(), A + " BETA:1", "Undo inside one hole, then Save: the same hole"); a.press("clear"); a.put("ground", 1, 1); a.put("ground", 2, 1); a.name("NEW"); a.press("save"); a.press("undo"); a.name("NEW"); a.press("save"); assert.equal(text(), A + " BETA:1 NEW:1", "a first Save counts for the steps before it");
  a.del("NEW"); a.press("save"); assert.equal(text(), A + " BETA:1 NEW:1", "deleted, then saved again"); a.del("NEW"); assert.equal(text(), A + " BETA:1");
  // two tabs
  const b = await tab(); b.press("clear"); b.put("ground", 5, 5); b.name("OTHER"); b.press("save"); a.press("whole"); assert.equal(text(), A + " BETA:1 OTHER:1", "an edit in one tab, a hole saved in the other"); assert.equal(a.rows(), "ALPHA BETA OTHER", "and it is listed");
  b.del("OTHER"); a.press("whole"); assert.equal(text(), A + " BETA:1", "deleted in the other tab stays deleted"); a.place("BETA", 3); b.place("ALPHA", 4); assert.deepEqual(JSON.parse(box["kdc-make"]).holes.map(h => h.slot), [4, 3], "places picked in both"); assert.equal(a.$("mine").children.length, 2);
  a.open("BETA"); b.open("BETA"); a.put("ground", 7, 7); a.press("save"); b.put("bowl", 7, 3); b.press("save"); assert.match(text(), /^ALPHA:\d+ BETA:2 BETA 2:\d+$/, "one hole changed in both tabs: both are kept"); a.on.storage({ key: "kdc-make" }); assert.equal(a.rows(), "ALPHA BETA BETA 2"); b.del("BETA 2");
  const c = await tab("#hole=" + E.toLink({ ...lawn, name: "FRIEND" })); a.press("whole"); a.press("save"); assert.match(text(), /^ALPHA:\d+ BETA:2/, "a friend's link in a new tab"); assert.equal(c.$("name").value, "FRIEND");
  // a patch made before a change is gone, also when it was still being made
  a.run("HoleEditor.check = () => []; HoleEditor.cart = async (rom, l) => ({ lacks: [], near: 0, ips: l.map(([s, D]) => s + E.toLink(D)).join() }); setRom(new Uint8Array(1))"); const patch = () => a.run("patch(false)"), there = () => !a.$("get_ips").hidden; a.open("BETA");
  await patch(); assert.ok(there()); a.put("ground", 1, 1); assert.ok(there(), "drawing alone changes no saved hole"); const old = a.run("got.ips"); a.press("save"); assert.ok(!there() && a.$("c_msg").textContent === "" && a.run("got") === null, "saved: the old patch is gone"); await patch(); assert.notEqual(a.run("got.ips"), old);
  b.open("ALPHA"); b.put("ground", 0, 7); a.on.storage({ key: "kdc-make" }); assert.ok(there(), "drawing in the other tab leaves the patch"); b.press("save"); a.on.storage({ key: "kdc-make" }); assert.ok(!there(), "a placed hole saved in the other tab"); const p = patch(); a.put("ground", 0, 6); a.press("save"); await p; assert.ok(!there(), "saved while the patch was being made");
  // a full browser: the hole stays in this tab and what the other tab saves is still taken over
  a.press("clear"); a.put("ground", 1, 1); a.name("LOOSE"); full = true; a.press("save"); full = false; assert.match(a.$("s_msg").textContent, /won't keep it/); b.press("clear"); b.put("ground", 2, 2); b.name("MORE"); b.press("save"); a.press("whole"); assert.match(text(), /MORE:1 LOOSE:1$/);
  console.log("My holes: undo, two tabs, stale patches ok"); }

// ---- on the cart without a ROM: the tile list alone gives the patch, says which spots it can't draw, and won't guess at them
const tiles = fs.readFileSync(at("docs/js/tiles.json"), "utf8"), alone = await E.cart(null, ready.map((D, i) => [i, D]), false, tiles), gap = draw(lawn, [["water", 5, 5]]);
assert.ok(!alone.lacks.length && alone.ips.length > 1000 && !alone.sfc, "the ready holes without a ROM"); { const l = await E.cart(null, [[0, gap]], false, tiles); assert.ok(l.lacks.length && !l.ips); await assert.rejects(E.cart(null, [[0, gap]], true, tiles), /US cart/); }

// ---- on the cart
const cart = at("roms/Kirby's Dream Course (USA).sfc");
if (fs.existsSync(cart)) { const rom = new Uint8Array(fs.readFileSync(cart)), dir = fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), "make_"));
  assert.ok(E.isUS(rom) && !E.isUS(rom.map((v, i) => i === 9 ? v ^ 1 : v)) && !E.isUS(data)); await assert.rejects(E.cart(data, [[0, lawn]]), /not the US cart/);
  const r = await E.cart(rom, ready.map((D, i) => [i, D])); assert.deepEqual(r.lacks, [], "the ready holes need no made-up tile"); assert.deepEqual(r.ips, alone.ips, "the same patch with the ROM and without");
  { const b = HW.learn(rom); assert.equal(tiles, JSON.stringify([[...b.ground], [...b.marks]]), "docs/js/tiles.json is out of date: node tools/make_hole.mjs book docs/js/tiles.json"); }
  const mine = draw(E.STARTS[0](), [["up", 1, 6], ["sand", 6, 1], ["erase", 11, 5], ["fence", 4, 7], ["enemy", 9, 9, { code: 0x44 }]]); mine.name = "EDITED";
  const cli = (...a) => { execFileSync(process.execPath, ["tools/make_hole.mjs", path.join(dir, "out.ips"), "--near", ...a], { cwd: at(".") }); return new Uint8Array(fs.readFileSync(path.join(dir, "out.ips"))); };
  const lacks = await E.cart(rom, [[3, mine], [70, lawn]]), p = await E.cart(rom, [[3, mine], [70, mine]], true); fs.writeFileSync(path.join(dir, "a.json"), E.toFile(p.holes[0])); assert.deepEqual(p.ips, cli("3:" + path.join(dir, "a.json"), "70:" + path.join(dir, "a.json")), "the page's patch = make_hole.mjs's");
  const c = draw(lawn, [["erase", 5, 5]]), f = E.fronts(c, HW.learn(rom)); same({ ...f, E: f.E.map(e => e & 127) }, c, "front squares change nothing else"); assert.ok(f.E.some(e => e & 128) && HW.build(f, HW.learn(rom), true).near.length < HW.build(c, HW.learn(rom), true).near.length, "a gap needs front squares");
  const rough = gap, l = await E.cart(rom, [[0, lawn], [1, E.seat(rough, 16)]]); assert.ok(l.lacks.length && !l.ips && l.lacks.every(q => q.n === 1 && q.cells.length && q.cells.every(([x, y]) => Math.abs(x - 7) < 3 && Math.abs(y - 7) < 3)), "spots without a tile"); assert.ok((await E.cart(rom, [[1, rough]], true)).near);
  assert.equal(E.isUS(p.sfc), false); assert.equal(p.sfc.length, 0x200000); console.log(`on the cart: an edited hole's patch (${p.ips.length} bytes) is make_hole.mjs's; ${lacks.lacks ? lacks.lacks.length : 0} of its spots have no tile`); fs.rmSync(dir, { recursive: true }); }
else console.log("no US ROM in roms/: the cart part was left out");
console.log("make ok");
