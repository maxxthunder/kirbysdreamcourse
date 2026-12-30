"""Build the book: tools/book/NN-name.html (chapters: body text with a few helpers, see tools/book/README.md) and tools/book/holes.json
(every hole's facts) -> book/index.html (cover and contents) and book/NN-name.html, one page a chapter.

    python tools/book.py            the pages; no ROM, no browser
    python tools/book.py --pdf      also book/kirby-field-guide.pdf, printed by headless Edge/Chrome; needs SCRATCH = a scratch folder
`node tools/check_book.mjs` checks the pages."""
import html
import json
import os
import re
import shutil
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image

import menu
import stories

ROOT = stories.ROOT
SRC, OUT, IMG = ROOT / "tools/book", ROOT / "book", stories.IMG
URL = stories.BASE + "book/"
PDF = "kirby-field-guide.pdf"
TITLE = "The Dream Course Field Guide"
SUB = "Every hole, every find, everything cut: Kirby’s Dream Course, Kirby Bowl and the Special Tee Shot prototype"
FAN = "A fan-made book. Not made or approved by Nintendo or HAL Laboratory."
IMPRINT = (f"<p><strong>{FAN}</strong> Kirby, Kirby’s Dream Course, Kirby Bowl and Special Tee Shot, their characters and their graphics belong to their owners. "
           "The screenshots and films are here to show what the text describes. The pictures of the holes were drawn by this site’s own hole viewer, and nothing of the game’s graphics is in them.</p>\n"
           f'<p>The book is free. The newest version, the notes behind it and the tools that read the carts are at <a href="{stories.BASE}">{stories.BASE.split("//")[1].rstrip("/")}</a>. {menu.REPORT}.</p>')
HOLES = {h["key"]: h for h in json.loads((SRC / "holes.json").read_text(encoding="utf-8"))}
LINES = json.loads((SRC / "hole_lines.json").read_text(encoding="utf-8"))
NOTES = (ROOT / "docs/kdc_play.md").read_text(encoding="utf-8")
GOLD = {(f"Extra course {n[6:]}" if len(n) > 1 else f"Course {n}"): int(g) for n, g in re.findall(r"^\| ((?:Extra )?\d) \| [\d ]+ \| \d+ \| (\d+) \|$", NOTES, re.M)}
e = html.escape
bad = []


def words(l):
    return " and ".join([", ".join(l[:-1]), l[-1]] if len(l) > 1 else l)


@lru_cache(None)
def size(p):
    return Image.open(p).size


# ---------- the pictures: where each output finds them ----------
def web_src(p):   # the lossless WebP copy, where there is one
    return "../" + (p.with_suffix(".webp") if p.suffix in (".png", ".gif") and p.with_suffix(".webp").exists() else p).relative_to(ROOT).as_posix()


def print_src(p):   # a PDF holds a JPEG as it is but unpacks a WebP, so the drawn holes go in as JPEGs
    if p.suffix != ".webp": return p.as_uri()
    q = Path(os.environ["SCRATCH"]).resolve() / "book_print" / (p.parent.name + "_" + p.stem + (".jpg" if p.parent.name != "stills" else ".png"))
    if not q.exists() or q.stat().st_mtime < p.stat().st_mtime:
        q.parent.mkdir(parents=True, exist_ok=True); Image.open(p).convert("RGB").save(q, quality=84)
    return q.as_uri()


class Page:
    """One chapter, for the web or (paper) for the PDF."""
    def __init__(self, path, paper):
        self.path, self.paper, self.file = path, paper, path.name
        m = re.match(r"(\d\d)([a-z]?)-", path.name)
        self.n, self.part = int(m[1]), " abcdefghijklmnopqrstuvwxyz".index(m[2] or " ")
        self.number, self.id = f"{self.n}.{self.part}" if self.part else str(self.n), "ch-" + m[1] + m[2]
        text = path.read_text(encoding="utf-8")
        self.title = self.about = None
        while re.search(r"\{\{", text):   # the innermost first, so that a box can hold a link
            new = re.sub(r"\{\{((?:(?!\{\{|\}\}).)*)\}\}", self.helper, text, flags=re.S)
            if new == text: self.fail("{{ without its }}"); break
            text = new
        if not self.title or not self.about: self.fail("needs {{title Title | what the chapter is about}}")
        self.toc = []
        self.body = re.sub(r"<h2>(.*?)</h2>", self.h2, text, flags=re.S).strip()

    def fail(self, why):
        bad.append(f"tools/book/{self.file}: {why}")
        return ""

    def h2(self, m):
        plain = re.sub(r"<[^>]+>", "", m[1]); i = self.id + "-" + re.sub(r"[^a-z0-9]+", "-", html.unescape(plain).lower()).strip("-")
        self.toc.append((i, plain))
        return f'<h2 id="{i}">{m[1]}</h2>'

    def helper(self, m):
        name, _, rest = m[1].strip().partition(" ")
        a = [s.strip() for s in re.split(r"\s\|\s", rest)] if rest.strip() else []
        f = getattr(self, "do_" + name, None)
        if not f: return self.fail("no helper called " + name)
        try: return f(*a)
        except TypeError as x: return self.fail(f"{{{{{name} ...}}}}: {x}")
        except (KeyError, FileNotFoundError) as x: return self.fail(f"{{{{{name} {rest[:50]}}}}}: there is no {x}")

    def do_title(self, title, about):
        self.title, self.about = title, about
        return ""

    def picture(self, p, alt, more=""):
        if len(alt) < 8: self.fail(f"{p.name} needs a description")
        w, h = size(p)
        x2 = ' class="x2"' if w <= 300 and "holes" not in p.parts else ""
        return f'<img src="{print_src(p) if self.paper else web_src(p)}"{x2} width="{w}" height="{h}" alt="{e(alt)}"{"" if self.paper else " loading=lazy"}{more}>'

    def do_fig(self, src, alt, cap):
        return f"<figure>{self.picture(IMG / src, alt)}<figcaption>{cap}</figcaption></figure>"

    def do_film(self, src, alt, cap, frame=None):
        gif, i = IMG / src, "film-" + Path(src).stem.replace("_", "-")
        with Image.open(gif) as im: n = int(frame) if frame else im.n_frames // 2
        still = OUT / "img/stills" / f"{gif.stem}-{n}.webp"; STILLS.add(still)
        if not still.exists():
            still.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(gif) as im: im.seek(n); im.convert("RGB").save(still, lossless=True, quality=100, method=6)
        at = f"{URL}{self.file}#{i}"
        if self.paper: return f'<figure>{self.picture(still, alt)}<figcaption>{cap} <span class="watch">A film: watch it at <a href="{at}">{at.split("//")[1]}</a></span></figcaption></figure>'
        return f'<figure id="{i}"><a class=film href="{web_src(gif)}">{self.picture(still, alt)}<span>Play the film</span></a><figcaption>{cap}</figcaption></figure>'

    def do_facts(self, *pairs):
        for p in pairs:
            if ": " not in p: self.fail(f"facts: {p!r} needs 'big: small'")
        return stories.facts(*(p.partition(": ")[::2] for p in pairs))

    def do_box(self, title, *text):
        return f'<aside class="box"><h3>{title}</h3>{" | ".join(text) if text and text[0].lstrip().startswith("<") else "<p>" + " | ".join(text) + "</p>"}</aside>'

    def do_curious(self, text):
        return f'<p class="curious"><b>For the curious:</b> {text}</p>'

    def do_imprint(self):
        return IMPRINT

    def do_go(self, key, text=None):
        return f'<a href="{GROUPS[HOLES[key]["group"]]}#h-{key}">{text or full(HOLES[key])}</a>'

    def do_hole(self, key):   # one hole's entry outside the atlas
        return f'<div class="holes one">{self.entry(HOLES[key], False)}</div>'

    def do_groups(self):
        return '<ul class="parts">' + "".join(f'<li><a href="{p.name}">{t}</a> <span>{a}</span></li>' for p, t, a in ((p, *re.search(r"\{\{title (.*?) \| (.*?)\}\}", p.read_text(encoding="utf-8"), re.S).groups()) for p in FILES if p.name in GROUPS.values())) + "</ul>"

    def do_atlas(self, group):
        out, sets = [], {}
        for h in HOLES.values():
            if h["group"] == group: sets.setdefault(h["set"], []).append(h)
        if not sets: raise KeyError(group)
        for name, l in sets.items():
            out.append(f"<section class=set><h2>{name}</h2>" + self.medals(name, l) + '<div class="holes">' + "\n".join(self.entry(h) for h in l) + "</div></section>")
        thumb = lambda h: f'<a href="#h-{h["key"]}"><img src="{print_src(OUT / "img/holes" / (h["key"] + ".webp"))}" alt=""></a>'
        if self.paper: out.insert(0, '<div class="all">' + "".join(f'<p><b>{name}</b>{"".join(map(thumb, l))}</p>' for name, l in sets.items()) + "</div>")   # the group at a glance, on its first page
        return "\n".join(out)

    def medals(self, name, l):
        g = GOLD.get(name)
        if not g: return ""
        n, best = sum(h["fewest"] for h in l), sum(h["best"] for h in l); used = sorted({a for h in l for a in h.get("used", [])})
        return (f'<p class="medals">Gold at {g} shots, silver at {g + 5}, bronze at {g + 12}. Fewest shots found without abilities: {n}. '
                f'Best round found: {best}, a {"gold" if best <= g else "silver" if best <= g + 5 else "bronze"} medal, {"with " + words(used) if used else "no ability needed"}.</p>')

    def entry(self, h, atlas=True):
        w, d = h["size"]; rows = [("Size", f"{w} × {d} squares" + (f", {h['squares']} of them ground" if h["squares"] < w * d else ""))]
        if h.get("enemies"):
            say = lambda g, n: (f"{n} without an ability" if g == "none" else (f"{n} with the roulette") if g == "roulette" else g + (f" ×{n}" if n > 1 else ""))
            rows.append(("Enemies", ", ".join(say(*q) for q in h["enemies"])))
        if "par" in h: rows.append(("Par", str(h["par"])))
        if "figures" in h: rows.append(("Figures", f'{h["figures"] or "no"} {"silver" if "bonus" in h["key"] else "golden"}' + (", two cups" if h.get("cups") else "")))
        if h["has"]: rows.append(("On it", ", ".join(h["has"])))
        if "fewest" in h: rows.append(("Fewest shots", str(h["fewest"]) + (f' (today’s hole: {h["now"]})' if "now" in h else "")))
        if "best" in h: rows.append(("Best round", str(h["best"]) + (" with " + words(h["used"]) if h.get("used") else "")))
        more = f"<p class=line>{e(LINES[h['key']])}</p>" if h["key"] in LINES else ""
        if h.get("note"): more += f"<p class=note>{h['note']}</p>"
        if "today" in h: more += f'<p class=note>{self.do_go(h["today"], "The hole as it is today")}</p>'
        name, at = (h["name"], " id=h-" + h["key"]) if atlas else (self.do_go(h["key"]), "")
        play = "" if self.paper or h["group"] in ("bowl", "tee") else f'<p class=play><a href="../holes.html#hole={h["index"]}" aria-label="Play {e(full(h))}">Play it</a></p>'
        return (f'<article class="hole"{at}><h3>{name}</h3>{self.picture(OUT / "img/holes" / (h["key"] + ".webp"), full(h) + ", drawn in 3D")}'
                f'<dl>{"".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in rows)}</dl>{more}{play}</article>')


def full(h):
    n = h["name"]
    return f"{h['set']}, {n[0].lower() + n[1:]}" if n.startswith("Hole ") else n if h["group"] == "demo" else f"{n} ({h['set'].lower()})" if h["group"] == "bowl" else n


# ---------- the web pages ----------
SCRIPT = """<script>
for (const a of document.querySelectorAll("a.film")) {   // a film plays, and stops, in its place; without this script the link opens it
  const im = a.querySelector("img"), say = a.querySelector("span"), still = im.src; a.setAttribute("role", "button"); a.setAttribute("aria-pressed", "false");
  a.onclick = ev => { ev.preventDefault(); const on = im.src === still; im.src = on ? a.href : still; say.textContent = on ? "Stop the film" : "Play the film"; a.setAttribute("aria-pressed", on); };
  a.onkeydown = ev => { if (ev.key === " ") { ev.preventDefault(); a.click(); } };
}
</script>
"""


def head(title, about, file):
    h = stories.HEAD.format(title=e(title), site=TITLE if file else stories.SITE, desc=e(about), ogtype="book" if not file else "article", ogtitle=e(title), url=URL + file, image=URL + "img/og.jpg")
    for a, b in [('href="story.css"', 'href="../stories/story.css"'), ("<style>", '<link rel="stylesheet" href="book.css">\n<style>'), (menu.menu("Stories", "../"), menu.menu("Book", "../")), ("<body>\n", '<body>\n<a class="skip" href="#main">To the text</a>\n')]:
        assert a in h, a
        h = h.replace(a, b)
    return h


def contents(pages, numbers=None):   # numbers: the PDF's page of each chapter
    def li(p):
        return (f'<li class="{"sub" if p.part else "ch"}"><a href="{"#" + p.id if numbers is not None else p.file}"><b>{p.number}</b> <span>{p.title}</span>'
                + (f"<i>{numbers.get(p.id, '')}</i>" if numbers is not None else "") + f"</a><small>{p.about}</small></li>")
    return '<ol class="contents">\n' + "\n".join(map(li, pages)) + "\n</ol>"


def web(pages):
    pdf = OUT / PDF
    get = f'<p class="get"><a href="{PDF}">The whole book as a PDF</a> ({pdf.stat().st_size / 1e6:.0f} MB, A4, also fine on Letter paper)</p>\n' if pdf.exists() else ""
    w, h = size(OUT / "img/cover.webp")
    stories.write(OUT / "index.html", head(TITLE, SUB + ". " + FAN, "") +
                  f'<main id="main" class="cover">\n<p class="kicker">A fan-made book</p>\n<h1>{TITLE}</h1>\n<p class="lede">{SUB}.</p>\n'
                  f'<img src="img/cover.webp" width="{w}" height="{h}" alt="Course 5, hole 7 in 3D: a flight of wide checkered steps under a purple sky">\n<p class="fan">{FAN}</p>\n{get}'
                  f'<h2>Contents</h2>\n{contents(pages)}\n</main>\n</body>\n</html>\n')
    for k, p in enumerate(pages):
        near = lambda q, rel, word: f'<a rel="{rel}" href="{q.file}"><small>{word}</small>{q.number} {q.title}</a>' if q else f'<a rel="{rel}" href="./"><small>{word}</small>Contents</a>'
        toc = f'<nav class="toc" aria-label="On this page"><ul>{"".join(f"<li><a href=#{i}>{t}</a></li>" for i, t in p.toc)}</ul></nav>\n' if len(p.toc) > 2 else ""
        stories.write(OUT / p.file, head(html.unescape(p.title), html.unescape(re.sub(r"<[^>]+>", "", p.about)), p.file) +
                      f'<nav aria-label="Book"><a href="./">← {TITLE}</a></nav>\n<main id="main"{" class=atlas" * ("class=set" in p.body)}>\n<p class="kicker">Chapter {p.number}</p>\n<h1>{p.title}</h1>\n<p class="lede">{p.about}</p>\n{toc}'
                      f'{p.body}\n<nav class="turn" aria-label="Chapters">{near(pages[k - 1] if k else None, "prev", "Before")}{near(pages[k + 1] if k + 1 < len(pages) else None, "next", "Next")}</nav>\n</main>\n{SCRIPT * ("class=film" in p.body)}</body>\n</html>\n')
    for f in [*OUT.glob("*.html"), *(OUT / "img/stills").glob("*")]:   # what a removed chapter or film left behind
        if f.name != "index.html" and f.name not in {p.file for p in pages} and f not in STILLS: f.unlink(); print("removed", f.relative_to(ROOT))


# ---------- the PDF ----------
def print_page(pages, numbers):
    css = "".join(p.read_text(encoding="utf-8") for p in (ROOT / "stories/story.css", OUT / "book.css"))

    def link(m):   # links between the book's pages become jumps, the site's become full addresses
        to = m[1]
        if re.match(r"https?:|#|mailto:", to): return m[0]
        file, _, at = to.partition("#")
        if file in IDS: return f'href="#{at or IDS[file]}"'
        return f'href="{stories.BASE}{to[3:]}"' if to.startswith("../") else f'href="{URL}{to}"'
    IDS = {p.file: p.id for p in pages}
    body = "\n".join(f'<section class="chapter" id="{p.id}"><p class="kicker">Chapter {p.number}</p><h1>{p.title}</h1><p class="lede">{p.about}</p>{p.body}</section>' for p in pages)
    return (f'<!doctype html>\n<html lang="en" data-theme="light"><head><meta charset="utf-8"><title>{TITLE}</title><style>{css}</style></head><body class="paper">'
            f'<section class="front"><p class="kicker">A fan-made book</p><h1>{TITLE}</h1><p class="lede">{SUB}.</p><img src="{print_src(OUT / "img/cover.webp")}" alt="Course 5, hole 7 in 3D"><p class="fan">{FAN}</p></section>'
            f'<section class="inside"><h1>Contents</h1>{contents(pages, numbers)}</section>' + re.sub(r'(?<=[\s])href="([^"]*)"', link, menu.notes(body)) + "</body></html>")


def pdf(files):
    import hole_pics
    tmp = Path(os.environ.get("SCRATCH") or sys.exit("set SCRATCH to a scratch folder")).resolve(); work = tmp / "book_print"; work.mkdir(parents=True, exist_ok=True)
    pages = [Page(f, True) for f in files]
    if bad: return
    numbers = {}
    for turn in range(3):   # the contents want the page numbers of the print before; they settle on the second
        stories.write(work / "book.html", print_page(pages, numbers)); (work / PDF).unlink(missing_ok=True)
        subprocess.run([hole_pics.browser(), "--headless=new", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer", "--generate-pdf-document-outline", f"--user-data-dir={work / 'profile'}",
                        f"--print-to-pdf={work / PDF}", (work / "book.html").as_uri()], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
        now, count = page_numbers((work / PDF).read_bytes())
        missing = [p.id for p in pages if p.id not in now]
        if missing: sys.exit("the PDF has no place for " + ", ".join(missing))
        if now == numbers: break
        numbers = now
    else: sys.exit("the page numbers do not settle")
    shutil.copyfile(work / PDF, OUT / PDF); shutil.rmtree(work / "profile", ignore_errors=True)
    print(f"book/{PDF}: {count} pages, {(OUT / PDF).stat().st_size / 1e6:.1f} MB")


def page_numbers(b):
    """The page each chapter starts on, from the PDF's named places and its tree of pages (Chrome leaves both unpacked)."""
    obj = {int(n): t for n, t in re.findall(rb"(?<!\d)(\d+) 0 obj\s*(<<.*?)(?:endobj|stream)", b, re.S)}

    def walk(n):
        kids = re.search(rb"/Kids\s*\[(.*?)\]", obj[n], re.S)
        return [p for k in re.findall(rb"(\d+) 0 R", kids[1]) for p in walk(int(k))] if kids else [n]
    order = walk(int(re.search(rb"/Type\s*/Catalog.*?/Pages (\d+) 0 R", b, re.S)[1]))
    return {n.decode(): order.index(int(p)) + 1 for n, p in re.findall(rb"[/(](ch-\d\d[a-z]?)\)?\s*\[\s*(\d+) 0 R", b)}, len(order)


STILLS = set()
FILES = sorted(SRC.glob("[0-9][0-9]*-*.html"))
GROUPS = {m[1]: p.name for p in FILES for m in [re.search(r"\{\{atlas (\S+)\}\}", p.read_text(encoding="utf-8"))] if m}   # group -> its page


def main():
    for g in {h["group"] for h in HOLES.values()} - set(GROUPS): bad.append(f"no chapter has {{{{atlas {g}}}}}")
    for k in set(LINES) - set(HOLES): bad.append(f"hole_lines.json: there is no hole {k}")
    pages = [Page(f, False) for f in FILES]
    if not bad and "--pdf" in sys.argv: pdf(FILES)
    if bad: sys.exit("\n".join(dict.fromkeys(bad)))
    web(pages)
    print(f"book: {len(pages)} pages, {len(HOLES)} holes, {len(LINES)} hand-written hole lines")


if __name__ == "__main__":
    main()
