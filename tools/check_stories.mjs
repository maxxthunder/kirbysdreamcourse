// Check the Stories section (built by tools/stories.py), no ROMs needed:
// - stories/stories.json lists every stories/*.html but the index, and nothing else, with a known cart
//   (file: the page's name in stories/; og: the share picture's path from the repo root);
// - each page has its title, description, og:* and twitter:card tags, with og:url / og:image on the base URL;
// - every local picture, link and share picture exists (share pictures 1200 x 630 PNG under 250 KB);
// - each page links back to the codes page at its own cart, and the index links every story;
// - every <code>…</code> on a page is quoted word for word from the notes (docs/*.md).
//   node tools/check_stories.mjs
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'stories');
const BASE = readFileSync(join(root, 'tools', 'stories.py'), 'utf8').match(/^BASE = "([^"]+)"/m)[1];
const CARTS = ['us', 'eu', 'jp', 'tee'];
const notes = readdirSync(join(root, 'docs')).filter(f => f.endsWith('.md')).map(f => readFileSync(join(root, 'docs', f), 'utf8')).join('\n');
const bad = [];
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
// a code must stand alone in the notes too: $8087D does not pass on $8087DD
const quoted = c => new RegExp(`(?<![0-9A-Za-z])${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![0-9A-Za-z])`).test(notes);
const meta = (page, key) => page.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];

function png(rel, what) {
  const f = join(root, rel);
  if (!existsSync(f)) return bad.push(`${what}: missing ${rel}`);
  const b = readFileSync(f);
  if (b.readUInt32BE(12) !== 0x49484452 || b.readUInt32BE(16) !== 1200 || b.readUInt32BE(20) !== 630) bad.push(`${what}: ${rel} is not a 1200 x 630 PNG`);
  if (b.length >= 250_000) bad.push(`${what}: ${rel} is ${b.length} bytes (limit 250 KB)`);
}

const list = JSON.parse(readFileSync(join(dir, 'stories.json'), 'utf8'));
const pages = readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'index.html');
for (const f of pages) if (!list.some(s => s.file === f)) bad.push(`stories/${f} is not in stories.json`);
const index = readFileSync(join(dir, 'index.html'), 'utf8');

for (const s of list) {
  const name = s.file;
  for (const k of ['file', 'title', 'summary', 'cart', 'og', 'pic']) if (!s[k]) bad.push(`stories.json: ${name} has no ${k}`);
  if (!CARTS.includes(s.cart)) bad.push(`stories.json: ${name} has an unknown cart ${s.cart}`);
  if (!existsSync(join(dir, name))) { bad.push(`stories.json lists stories/${name}, which isn't there`); continue; }
  png(s.og, name);
  if (!existsSync(join(root, 'docs/img', s.pic))) bad.push(`${name}: missing ${s.pic}`);
  if (!index.includes(`href="${name}"`)) bad.push(`stories/index.html does not link ${name}`);
  const page = readFileSync(join(dir, name), 'utf8');
  const title = page.match(/<title>([^<]*)<\/title>/)?.[1];
  if (!title || !unesc(title).startsWith(s.title)) bad.push(`${name}: <title> does not start with "${s.title}"`);
  if (unesc(page.match(/<h1>([^<]*)<\/h1>/)?.[1] ?? '') !== s.title) bad.push(`${name}: <h1> is not "${s.title}"`);
  for (const k of ['description', 'og:type', 'og:title', 'og:description', 'twitter:card']) if (!meta(page, k)) bad.push(`${name}: no ${k}`);
  if (meta(page, 'og:url') !== `${BASE}stories/${name}`) bad.push(`${name}: og:url is not ${BASE}stories/${name}`);
  if (meta(page, 'og:image') !== BASE + s.og) bad.push(`${name}: og:image is not ${BASE + s.og}`);
  if (!page.includes(`href="../index.html#${s.cart}"`)) bad.push(`${name}: no back link to ../index.html#${s.cart}`);
  for (const [, l] of page.matchAll(/href="\.\.\/index\.html#([^"]*)"/g)) if (!CARTS.includes(l) && !/^hole=\d+$/.test(l)) bad.push(`${name}: back link to an unknown cart #${l}`);
  for (const [, c] of page.matchAll(/<code>([^<]*)<\/code>/g)) if (!quoted(unesc(c))) bad.push(`${name}: <code>${c}</code> is not in the notes`);
  const text = page.split('<main>')[1].replace(/<details>[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = unesc(text).split(/\s+/).filter(Boolean).length;
  if (words < 230 || words > 480) console.log(`note: ${name} is ${words} words (aim 250-450)`);
}

// every local src / href on every page (stories and index) exists
for (const f of [...pages, 'index.html']) {
  const page = readFileSync(join(dir, f), 'utf8');
  for (const [, u] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#)/.test(u)) continue;
    const p = normalize(join(dir, u.split('#')[0]));
    if (!existsSync(p) || (statSync(p).isDirectory() && !existsSync(join(p, 'index.html')))) bad.push(`stories/${f}: link to a missing file ${u}`);
  }
}
const ogs = existsSync(join(root, 'docs/img/stories')) ? readdirSync(join(root, 'docs/img/stories')) : [];
for (const f of ogs) if (!list.some(s => s.og === `docs/img/stories/${f}` || s.pic === `stories/${f}`)) bad.push(`docs/img/stories/${f} belongs to no story`);

if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log(`stories ok: ${list.length} stories, their pictures, share pictures, links and quoted codes`);
