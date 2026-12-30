// Check the built index.html: run its script against a small fake page and assert that every cart renders its cards in
// known sections, that every screenshot, clip and patch it names exists, and that the tools (save editor, patcher,
// Game Genie) give the same answers as the Python tools. With roms/ present, the patcher's dump list is checked too.
//   node tools/check_page.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const at = p => new URL(p, root);
const html = readFileSync(at('index.html'), 'utf8');
const src = html.split('<script>\n"use strict";')[1]?.split('</script>')[0];
assert.ok(src, 'no page script in index.html');

// every element a page's script asks for by id is in that page (the fake page below would hand out any), and holes.html got its parts
const holes = readFileSync(at('holes.html'), 'utf8'), print = readFileSync(at('print.html'), 'utf8'), make = readFileSync(at('make.html'), 'utf8');
for (const [name, h] of [['index.html', html], ['holes.html', holes.replace(/\$\("(prints|moreprints|ready|make)"\)/g, "")], ['print.html', print], ['make.html', make]]) for (const [, id] of h.matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), `${name}: no element with id ${id}`);
assert.ok(!/<!--HEAD-->|\/\*SHARED\*\//.test(holes) && /const DUMPS/.test(holes) && /--pink:/.test(holes), 'holes.html is missing its shared parts');
assert.ok(!/<!--\w+-->|\/\*PRINT\*\//.test(print) && /const PRINT = true/.test(print), 'print.html is missing its own parts');
assert.ok(!/<!--\w+-->|\/\*\w+\*\//.test(make) && /const DUMPS/.test(make) && /async function holesBin/.test(make) && /#hv button/.test(make), 'make.html is missing its shared parts');
for (const page of [holes, print, make]) new Function(page.split('<script>\n"use strict";')[1].split('</script>')[0]);   // parses
for (const [name, h] of Object.entries({ html, holes, print, make })) for (const [, f] of h.matchAll(/src="(docs\/[^"$]+)"/g)) assert.ok(existsSync(at(f)), `${name}: ${f} isn't there`);

for (const f of readdirSync(at('docs/js')).filter(f => f.endsWith('.js'))) readFileSync(at('docs/js/' + f), 'utf8').split('\n').forEach((l, i) => assert.ok(!/\s\/\/ .*\$\("\w+"\)\./.test(l), `docs/js/${f}:${i + 1}: code after a comment on the same line never runs`));

// the offline copy (sw.js) starts with every script and data file of the pages, and with nothing that isn't there (one missing file and none of it is kept)
{ const core = new Function(readFileSync(at('sw.js'), 'utf8').match(/const CORE = [\s\S]*?\];/)[0] + ' return CORE;')();
  for (const f of core) assert.ok(existsSync(at(f)), `sw.js: ${f} isn't there`);
  for (const f of readdirSync(at('docs/js'))) assert.ok(core.includes('docs/js/' + f), `sw.js does not keep docs/js/${f} for offline use`); }

// a fake page: every element is a plain object; innerHTML is kept as text so the rendered cards can be read back
const els = {};
const el = id => els[id] ??= { id, innerHTML: '', textContent: '', value: '', hidden: false, className: '', style: {}, dataset: {},
  attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
  classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, contains(c) { return this.set.has(c); },
    toggle(c, on) { on ?? !this.set.has(c) ? this.set.add(c) : this.set.delete(c); } },
  querySelectorAll: () => [], querySelector: () => null, scrollIntoView() {}, showModal() { this.open = true; }, close() { this.open = false; } };
const env = {
  document: { documentElement: { style: { setProperty() {} } }, addEventListener() {}, getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => el('_a' + Math.random()) },
  location: { hash: '', protocol: 'file:' }, history: { replaceState() {} }, navigator: {},
  matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => '{"cart":"us"}', setItem() {} }, LIGHT_RULES: [],
  Audio: class { pause() {} play() { return Promise.resolve(); } }, URL: { createObjectURL: () => '', revokeObjectURL() {} },
  addEventListener() {}, scrollY: 0, innerHeight: 800, setTimeout: () => 0, fetch: () => Promise.reject(new Error('no fetch in the check')), FileReader: class {}, Blob: class {},
};
const names = ['DATA', 'CARTS', 'ORDER', 'pick', 'render', 'SAVE', 'saveCart', 'CRC', 'applyIPS', 'ggEncode', 'ggDecode', 'DUMPS', 'PATCH_INFO', 'romOff', 'START', 'startCard', 'STORIES', 'ggRun'];
const P = new Function(...Object.keys(env), src + `\nreturn { ${names.join(', ')} };`)(...Object.values(env));

// ---- data and files ----
const files = (dir, f) => existsSync(at(dir + f));
let shots = 0, clips = 0;
for (const e of P.DATA) {
  assert.ok(e.code && e.effect && e.section && e.versions.length, 'incomplete card: ' + JSON.stringify(e).slice(0, 80));
  assert.ok(e.versions.every(v => P.CARTS[v]), 'unknown cart on ' + e.code);
  if (e.img) { assert.ok(files('docs/img/', e.img), 'missing image ' + e.img); shots++; }
  if (e.gif) assert.ok(files('docs/img/', e.gif), 'missing animation ' + e.gif);
  if (e.thumb) assert.ok(files('docs/img/', e.thumb), 'missing thumbnail ' + e.thumb);
  for (const f of (e.cmp || []).slice(0, 2)) assert.ok(files('docs/img/', f), 'missing slider picture ' + f);
  for (const f of e.audio || []) { assert.ok(files('docs/audio/', f), 'missing clip ' + f); clips++; }
  if (e.patch) assert.ok(files('patches/', e.patch), 'missing patch ' + e.patch);
}
for (const s of P.START) if (s[4]) assert.ok(existsSync(at(s[4])), 'Start here: no page ' + s[4]);
assert.ok(!els.game, 'the plain address opens on the front page, whatever cart was saved');
assert.ok(readFileSync(at('book/06-secrets.html'), 'utf8').includes('id="' + html.match(/book\/06-secrets\.html#([\w-]+)/)[1] + '"'), 'no such place in the book');
for (const s of P.START) { const e = P.startCard(s); assert.ok(e && (e.gif || e.thumb || e.img), 'Start here: no card with a picture for ' + s[1]); }
for (const e of P.DATA) assert.ok(!(e.gif || e.thumb || e.img || e.cmp) || e.wh?.every(n => n > 7 && n < 5000), 'no picture size on ' + e.code);
for (const s of P.STORIES) assert.ok(files('docs/img/', s.pic), 'missing story picture ' + s.pic);
for (const c of Object.values(P.CARTS)) {
  assert.ok(files('docs/img/', c.hero), 'missing title shot ' + c.hero);
  assert.ok(files('docs/img/logos/', c.logo + '.png'), 'missing logo ' + c.logo);
}
for (const [, ps] of Object.values(P.DUMPS)) for (const p of ps) {
  assert.ok(files('patches/', p + '.ips'), 'patcher offers a missing patch ' + p);
  assert.ok(P.PATCH_INFO[p], 'no description for patch ' + p);
}
assert.ok(html.includes('class="find wide" href="make.html"'), 'Start here has no way to make.html');
for (const p of ['holes.html', 'print.html', 'make.html']) { const t = readFileSync(at(p), 'utf8'), m = t.match(/<nav id="site"[\s\S]*?<\/nav>/)[0], og = t.match(/property="og:image" content="[^"]*?(docs\/og\/[^"]+)"/)[1];   // the menu, the share picture and the map of the site know each page
  assert.equal(m.replace(' aria-current=page', ''), html.match(/<nav id="site"[\s\S]*?<\/nav>/)[0].replace(' aria-current=page', ''), p + ': another menu'); assert.ok(m.includes(`href="${p}" aria-current=page`), p + ': not marked in the menu');
  assert.ok(existsSync(at(og)), p + ': no share picture ' + og); assert.ok(readFileSync(at('sitemap.xml'), 'utf8').includes('/' + p + '<') && readFileSync(at('sw.js'), 'utf8').includes(`"${p}"`), p + ' is not in sitemap.xml or sw.js'); for (const [, f] of t.matchAll(/<script src="([^"]+)"/g)) assert.ok(existsSync(at(f)), p + ': missing ' + f); }
for (const p of ['index.html', 'holes.html', 'print.html', 'make.html', 'stories/index.html', 'book/index.html', 'book/09-bugs.html', 'docs/fonts/fonts.css', 'docs/fonts/icons.css', 'stories/story.css', 'book/book.css'])
  assert.ok(!/(?:<(?:link rel="(?:stylesheet|preconnect|icon)"|script|img)[^>]*(?:href|src)="?|url\()https?:/.test(readFileSync(at(p), 'utf8')), p + ' loads something from another site');
for (const [, f] of readFileSync(at('docs/fonts/icons.css'), 'utf8').matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(at('docs/fonts/' + f)), 'missing docs/fonts/' + f);
for (const f of ['docs/img/kirby.png', 'manifest.webmanifest', 'sw.js', 'CHANGELOG.md']) assert.ok(existsSync(at(f)), 'missing ' + f);

// ---- every cart renders, with cards in sections that have headings and a contents link each ----
for (const v of Object.keys(P.CARTS)) {
  P.pick(v, false);
  const cards = (els.codes.innerHTML.match(/class="code-card"/g) || []).length;
  assert.equal(cards, P.DATA.filter(e => e.versions.includes(v)).length, v + ': card count');
  const sects = [...els.codes.innerHTML.matchAll(/<details class="sect" id="([^"]+)"/g)].map(m => m[1]);
  const toc = [...els.toc.innerHTML.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(toc, sects, v + ': contents links match the sections');
  assert.ok(!/<details class="sect"[^>]* open>/.test(els.codes.innerHTML), v + ': the sections start closed');
  assert.ok(sects.length >= 4 && !/<div class="code-list"><\/div>/.test(els.codes.innerHTML), v + ': empty section');
  assert.ok(!/undefined|NaN|\[object /.test(els.codes.innerHTML), v + ': undefined in a card');
}
// the search narrows and can come up empty
P.pick('US', false); els.filter.value = 'wobble'; P.render();
assert.ok((els.codes.innerHTML.match(/class="code-card"/g) || []).length >= 1 && els.nohit.hidden && !/<details class="sect"(?![^>]* open>)/.test(els.codes.innerHTML), 'search finds the wobble, and opens every section with a match');
for (const w of ['cheat', 'infinite lives', 'level select', 'invincible']) { els.filter.value = w; P.render(); assert.ok(els.nohit.hidden, 'the search finds nothing for ' + w); assert.match(els.found.textContent, /^\d+ cards? match/); }
els.filter.value = 'zzqx'; P.render(); assert.equal(els.nohit.hidden, false, 'empty search shows the note');
els.filter.value = '';

// ---- Game Genie: every code on the page round-trips, and the page agrees with tools/gg.py's test pair ----
assert.equal(P.ggEncode(0x8085F1, 2), 'D46E-1D0F');
assert.deepEqual(P.ggDecode('D46E1D0F'), [0x8085F1, 2]);
for (const t of ['700010:FF', 'D92E-227B']) { els.g_in.value = t; P.ggRun(); assert.match(els.g_out.innerHTML, /not in the ROM/, t); }
for (const t of ['6DAD-4761 6DA7-4FA1', '6DAD-4761 + 6DA7-4FA1', '80F1E4:26 80F1E6:84']) { els.g_in.value = t; P.ggRun(); assert.equal((els.g_out.innerHTML.match(/ = <code>/g) || []).length, 2, 'two codes in one line: ' + t); }
for (const t of ['7EEDEF01', '7ED7F4:05']) { els.g_in.value = t; P.ggRun(); assert.match(els.g_out.innerHTML, /Action Replay/, t); }
let gg = 0;
for (const e of P.DATA) for (const c of e.code.match(/\b[0-9A-F]{4}-[0-9A-F]{4}\b/g) || []) {
  const [a, v] = P.ggDecode(c.replace('-', '')); assert.equal(P.ggEncode(a, v), c, 'round trip ' + c); gg++;
}

// ---- save editor: a made-up save with one member, completed, keeps a valid checksum ----
for (const reg of ['us', 'jp']) {
  const b = new Uint8Array(8192), o = P.SAVE.base(reg);
  for (let f = 0; f < 5; f++) P.SAVE.put(b, o + f * 2, 0x9999);
  P.SAVE.put(b, o, 2); P.SAVE.put(b, o + 0x0A, 1); P.SAVE.put(b, o + 0x20A, 1);
  P.SAVE.put(b, o + 0x1FE, P.SAVE.sum(b, reg, 0));
  const before = P.SAVE.files(b, reg);
  assert.equal(P.saveCart(b), reg, 'the save editor knows whose save it is');
  assert.ok(before[0].ok && before[0].progress === 2 && before[1].empty, reg + ': save read');
  const done = P.SAVE.files(P.SAVE.complete(b, reg, 0), reg)[0];
  assert.ok(done.ok && done.progress === 15 && (done.flags & 15) === 15 && done.medals === 'G'.repeat(16), reg + ': completed file');
}

// ---- patcher: CRC32 (the standard check value), IPS records, and every known dump in roms/ recognised and patched ----
const bytes = s => new Uint8Array(Buffer.from(s, 'latin1'));
assert.equal(P.CRC(bytes('123456789')), 0xCBF43926);
const tiny = P.applyIPS(new Uint8Array(40), bytes('PATCH\x00\x00\x00\x00\x02\x01\x02\x00\x00\x10\x00\x00\x00\x14\xffEOF'));
assert.deepEqual([...tiny.slice(0, 3)], [1, 2, 0]); assert.equal(tiny[16], 0xff); assert.equal(tiny[35], 0xff); assert.equal(tiny[36], 0);
let dumps = 0;
if (existsSync(at('roms/'))) for (const f of readdirSync(at('roms/')).filter(f => f.endsWith('.sfc'))) {
  const rom = new Uint8Array(readFileSync(at('roms/' + f))), crc = P.CRC(rom);
  const known = P.DUMPS[crc.toString(16).toUpperCase().padStart(8, '0')];
  if (!known) continue;
  for (const p of known[1]) {
    const out = P.applyIPS(rom.slice(), new Uint8Array(readFileSync(at('patches/' + p + '.ips'))));
    assert.ok(out.length >= rom.length, p + ' on ' + f);
  }
  dumps++;
}
if (existsSync(at('roms/'))) assert.equal(dumps, Object.keys(P.DUMPS).length, 'every dump the patcher knows is in roms/ and recognised');

console.log(`page ok: ${P.DATA.length} cards on ${Object.keys(P.CARTS).length} carts, ${shots} screenshots, ${clips} clips, ${gg} Game Genie codes,` +
  ` save editor, patcher (${dumps} dumps checked)`);
