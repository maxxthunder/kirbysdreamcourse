# The book: how to write a chapter

A chapter is `tools/book/NN-name.html`: plain HTML body text (`<p>`, `<h2>`, `<h3>`, `<ul>`, `<table>`) with the helpers below. `05a-`, `05b-` are parts of
chapter 5. `<h1>`, menu, contents and previous/next are made for you. Give each `<h2>` a heading of its own. Do not edit `book/*.html`; `book/book.css` is by hand.

    python tools/book.py                       the web pages (no ROM, no browser)
    SCRATCH=D:/scratch python tools/book.py --pdf      also book/kirby-field-guide.pdf, by headless Edge or Chrome
    node tools/check_book.mjs                  pictures, links, every hole once, quoted codes

| Helper | Makes |
|---|---|
| `{{title Title \| What it is about, one sentence.}}` | needed, first line |
| `{{fig tee_title.png \| description \| caption}}` | a picture from `docs/img` |
| `{{film gif/wobble.gif \| description \| caption \| 12}}` | a film with a play button; on paper a still (frame 12; without it the middle one) and where to watch it |
| `{{facts 80: holes in the prototype \| 0: of them kept}}` | a row of big numbers |
| `{{box Title \| text}}` | a side box; text may be HTML |
| `{{curious Where it is: <code>$80DFEE</code>.}}` | the small line for addresses |
| `{{go 5-7 \| the stairs}}` | a link to a hole's entry; without a text its name |
| `{{hole 5-7}}` | a hole's entry inside a chapter |
| `{{atlas courses}}`, `{{groups}}`, `{{imprint}}` | a group's entries, the list of atlas pages, the imprint (chapter 11) |

`|` between parts has a space on both sides. A helper may stand inside a box. Link another chapter as `<a href="06-secrets.html">`; on paper it becomes a jump.
A plain drawing: `<figure><svg role="img" aria-label="...">...</svg><figcaption>...</figcaption></figure>`, colours `currentColor` or `var(--pink)`.

The distances and curves of chapter 2 come from `node tools/book/ball.cjs D:/scratch` (needs `roms/`).

**Hole lines:** `hole_lines.json`, `"key": "One sentence."`, at most about 140 letters, no HTML; it shows in the hole's entry. The keys and facts are in
`holes.json`: `5-7`, `x5-7` (extra), `2p3-7`, `2px3-7`, `demo-7`, `dedede`, `test-e4`, `old-3-7`, `draft-239`, `tee-pro-3`, `tee-pro-bonus-1`, `tee-extra-old`, `tee-extra-demo`.

**Rules**
- Every fact is in `docs/*.md` or read from the cart by a tool in `tools/`. Say in words whether it was played, forced or only read from the code; call a guess a guess.
- For a curious player, not a programmer: plain, lively, exact, short sentences. Addresses only in `{{curious}}`; every `<code>` is quoted from the notes.
- Do not repeat the stories word for word. Every picture gets a description that says what is to be seen.
- Pictures: what is in `docs/img`, the holes, plain diagrams. Nothing new that looks like Kirby or his characters.

**Holes again** (only if the data or the viewer changes; needs `roms/`): `node tools/book/holes.mjs D:/scratch/layers.json` writes `holes.json`, then
`SCRATCH=D:/scratch python tools/book/pics.py D:/scratch/layers.json [key ...]` draws `book/img/holes/`. `layers.json` holds game data: keep it out of the repo.
