// Check the book (built by tools/book.py), no ROMs needed: node tools/check_book.mjs
// - the contents list every page and nothing else, in order, and every page leads to its neighbours; the cover and the last chapter say that the book is fan-made;
// - every picture is there, with a description and its real size; every link leads to a file and a place in it that exist;
// - the atlas has every hole once: the US game's from docs/js/holes.bin's list, all 80 slots of the prototype, Kirby Bowl's own by name;
// - every <code> is quoted word for word from the notes (docs/*.md), no helper is left over, and the PDF is there, under 30 MB.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dir = join(root, 'book'), read = (...p) => readFileSync(join(root, ...p), 'utf8'), bad = [];
const notes = readdirSync(join(root, 'docs')).filter(f => f.endsWith('.md')).map(f => read('docs', f)).join('\n');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const quoted = c => new RegExp(`(?<![0-9A-Za-z])${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![0-9A-Za-z])`).test(notes);   // as in check_stories.mjs
const FAN = 'Not made or approved by Nintendo or HAL Laboratory';

// ---------- the pages ----------
const files = readdirSync(dir).filter(f => f.endsWith('.html')), pages = files.filter(f => f !== 'index.html').sort(), text = Object.fromEntries(files.map(f => [f, read('book', f)]));
const listed = [...text['index.html'].split('class="contents"')[1].matchAll(/<li[^>]*><a href="([^"]+)"/g)].map(m => m[1]);
if (listed.join() !== pages.join()) bad.push(`index.html: the contents (${listed.length}) are not the pages in book/ (${pages.length})`);
const chapters = new Set(pages.map(f => +f.slice(0, 2))), missing = Array.from({ length: 11 }, (_, i) => i + 1).filter(n => !chapters.has(n));
if (missing.length) console.log(`note: chapters not written yet: ${missing.join(', ')}`);
if (!text['index.html'].includes(FAN)) bad.push('index.html does not say that the book is fan-made');
if (!pages.some(f => text[f].includes(FAN))) bad.push('no chapter has the {{imprint}}');
const ids = Object.fromEntries(files.map(f => [f, [...text[f].matchAll(/ id="?([^"\s>]+)/g)].map(m => m[1])]));
const webp = b => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 0x3FFF), 1 + (b.readUInt32LE(21) >> 14 & 0x3FFF)] : [b.readUInt16LE(26) & 0x3FFF, b.readUInt16LE(28) & 0x3FFF]; };
let pics = 0, links = 0;
pages.forEach((f, k) => { for (const [rel, to] of [['prev', pages[k - 1] || './'], ['next', pages[k + 1] || './']]) if (!text[f].includes(`rel="${rel}" href="${to}"`)) bad.push(`${f}: no ${rel} link to ${to}`); });
for (const f of files) {
  const t = text[f], say = s => bad.push(`${f}: ${s}`);
  for (const i of new Set(ids[f].filter((v, k) => ids[f].indexOf(v) !== k))) say(`two things are called #${i}`);
  for (const [tag] of t.matchAll(/<img [^>]*>/g)) { pics++;
    const at = k => tag.match(new RegExp(` ${k}="([^"]*)"`))?.[1], src = at('src'), p = join(dir, src);
    if (!existsSync(p)) { say(`missing picture ${src}`); continue; }
    if (unesc(at('alt') ?? '').trim().length < 8) say(`${src} has no description`);
    if (src.endsWith('.webp')) { const [w, h] = webp(readFileSync(p)); if (w !== +at('width') || h !== +at('height')) say(`${src} is ${w} x ${h}, the page says otherwise`); }
  }
  for (const [, svg] of t.matchAll(/<svg([^>]*)>/g)) if (!/aria-(label|hidden)=/.test(svg)) say('a drawing without aria-label or aria-hidden');
  for (const [, u] of t.matchAll(/ href="?([^"\s>]+)/g)) {
    if (/^(https?:|mailto:)/.test(u)) continue; links++;
    const [file, at] = u.split('#'), p = normalize(join(dir, file || f)), page = file === '' ? f : file.replace(/^\.\/$/, 'index.html');
    if (!existsSync(p) || (statSync(p).isDirectory() && !existsSync(join(p, 'index.html')))) say(`link to a missing file ${u}`);
    else if (at && ids[page] && !ids[page].includes(at)) say(`link to a missing place ${u}`);
  }
  for (const [, c] of t.matchAll(/<code>([^<]*)<\/code>/g)) if (!quoted(unesc(c))) say(`<code>${c}</code> is not in the notes`);
  if (/\{\{|\}\}/.test(t.replace(/<(style|script)>[\s\S]*?<\/\1>/g, ''))) say('a helper is left over');
  const levels = [...t.matchAll(/<h([1-6])[ >]/g)].map(m => +m[1]); if (levels.filter(l => l === 1).length !== 1 || levels.some((l, k) => l > (levels[k - 1] ?? 0) + 1)) say('headings skip a level, or there is not one <h1>');
}

// ---------- every hole once ----------
const holes = JSON.parse(read('tools/book/holes.json')), entries = pages.flatMap(f => ids[f].filter(i => i.startsWith('h-')).map(i => i.slice(2)));
for (const h of holes) { const n = entries.filter(k => k === h.key).length; if (n !== 1) bad.push(`hole ${h.key} is in the atlas ${n} times`); }
const covers = (what, want, got) => { for (const w of want) { const n = got.filter(g => g === w).length; if (n !== 1) bad.push(`${what} ${w} has ${n} entries`); } }, range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const spans = JSON.parse(read('tools/hole_data.mjs').match(/const HOLES = (\[\[.*?\]\]);/)[1]);
covers('US hole', spans.flatMap(([a, b]) => range(a, b)), holes.filter(h => h.index != null && h.group !== 'bowl').map(h => h.index));
covers('prototype slot', range(0, 80), holes.flatMap(h => h.slots || []));
covers('Kirby Bowl hole', ['e4', 'e5', 'e6', 'e7', ...range(0, 8).map(n => 'f' + n)].map(n => 'test-' + n).concat(['1-4', '3-3', '3-7', '4-2', '4-4'].map(n => 'old-' + n)), entries);

const pdf = join(dir, 'kirby-field-guide.pdf');
if (!existsSync(pdf)) bad.push('book/kirby-field-guide.pdf is missing: python tools/book.py --pdf'); else if (statSync(pdf).size > 30e6) bad.push(`the PDF is ${(statSync(pdf).size / 1e6).toFixed(1)} MB (limit 30)`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log(`book ok: ${pages.length} pages, ${pics} pictures, ${links} links, ${holes.length} holes`);
