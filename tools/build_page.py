"""Build index.html from tools/page_template.html and docs/kdc_codes.json (python tools/build_codes.py writes that), and
holes.html (the hole viewer) and print.html (the same, for 3D prints) from tools/holes_template.html plus the styles and the script parts marked "shared" in the first,
and make.html (draw a hole, shuffle the game) from tools/make_template.html, the same shared parts and the ones marked "hv" and "data" in the second.

    python tools/build_page.py
"""
import json
import re
from pathlib import Path

import menu

ROOT = Path(__file__).resolve().parent.parent
codes = json.loads((ROOT / "docs" / "kdc_codes.json").read_text(encoding="utf-8"))
for c in codes:
    assert set(c["versions"]) <= {"US", "EU", "JP", "TEE"} and c["verified"] in ("mesen", "code"), c
    assert "img" not in c or (ROOT / "docs" / "img" / c["img"]).exists(), c
    assert all((ROOT / "docs" / "audio" / f).exists() for f in c.get("audio", [])), c


def size(f):   # a PNG's or GIF's width and height, so the page holds the picture's place before it loads
    b = (ROOT / "docs" / "img" / f).read_bytes()[:24]
    return [int.from_bytes(b[i:i + 4], "big") for i in (16, 20)] if f.endswith(".png") else [int.from_bytes(b[i:i + 2], "little") for i in (6, 8)]


for c in codes:
    pic = c["cmp"][1] if c.get("cmp") else c.get("gif") or c.get("thumb") or c.get("img")   # as thumb() on the page picks it
    if pic:
        c["wh"] = size(pic)
js = json.dumps(codes, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
peaks = (ROOT / "docs" / "audio" / "peaks.json").read_text(encoding="utf-8")  # python tools/peaks.py
assert all(f in json.loads(peaks) for c in codes for f in c.get("audio", [])), "run python tools/peaks.py"
stories = (ROOT / "stories" / "stories.json").read_text(encoding="utf-8")  # python tools/stories.py
page = (ROOT / "tools" / "page_template.html").read_text(encoding="utf-8").replace("/*MENU_CSS*/\n", menu.CSS)
html = page.replace("  <!--MENU-->\n", "  " + menu.menu("Codes")).replace("/*DATA*/null", js).replace("/*PEAKS*/null", peaks.replace("</", "<\\/")).replace("/*STORIES*/null", stories.replace("</", "<\\/"))
with open(ROOT / "index.html", "w", encoding="utf-8", newline="\n") as f:
    f.write(menu.notes(html))
head = page[page.index('<link rel="stylesheet"'):page.index("</head>")]   # fonts, icons, styles, the theme before the first paint
head = re.sub(r'<script src="docs/js/films.js"></script>\n|<script>const toHole = .*?</script>\n', "", head)   # only the codes page has films
shared = "".join(re.findall(r"// shared>.*?\n(.*?)// <shared\n", page, re.S))
hv = (ROOT / "tools" / "holes_template.html").read_text(encoding="utf-8")
holes = hv.replace("<!--HEAD-->\n", head).replace("/*SHARED*/\n", shared)
make = (ROOT / "tools" / "make_template.html").read_text(encoding="utf-8")
for mark, text in [("<!--HEAD-->\n", head), ("/*SHARED*/\n", shared), ("  <!--MENU-->\n", "  " + menu.menu("Make")),
                   ("/*HV_CSS*/\n", re.search(r"/\* hv>.*?\*/\n(.*?)/\* <hv \*/\n", hv, re.S)[1]), ("/*HV_DATA*/\n", re.search(r"// data>.*?\n(.*?)// <data\n", hv, re.S)[1])]:
    assert make.count(mark) == 1, mark
    make = make.replace(mark, text)
with open(ROOT / "make.html", "w", encoding="utf-8", newline="\n") as f:
    f.write(menu.notes(make))
PRINT = [("Play the holes in 3D · Kirby's Dream Course Codes", "3D print the holes · Kirby's Dream Course Codes"),
    ("Every hole of Kirby's Dream Course in 3D, in the browser, with the game's own ball physics: take shots, play a round, watch the best shots found, save a video or 3D print a hole.",
     "3D print any hole or whole course of Kirby's Dream Course: pick a size and your printer, in one colour or many. Large prints come in pieces that clip together."),
    ("Play the holes of Kirby's Dream Course in 3D", "3D print the holes of Kirby's Dream Course"),
    ("Every hole in the browser with the game's own ball physics: take shots, play a round, watch the best shots found.",
     "Any hole or whole course as a file for your printer, in one colour or many. Large prints come in pieces that clip together."),
    ("kirbysdreamcourse/holes.html", "kirbysdreamcourse/print.html"), ("docs/og/holes.jpg", "docs/og/print.jpg"), ("The eight holes of course 1", "A 3D print of a hole with a bowl and water"),
    ("<h1>Play the holes</h1>", "<h1>3D print the holes</h1>"), ("/*PRINT*/false", "true"),
    (re.search(r"Every hole and whole course of .*? or many\.", holes, re.S)[0], """Any hole or whole course of Kirby's Dream Course as a file for your 3D printer, or a course of your own from the holes you like. A hole can also be a
    marble game, a keychain, a fridge magnet, a coaster or a desk tray. Pick what, how big and which printer; anything
    too big for it is cut into pieces that clip together, without glue. Everything is made in your browser."""),
    ("<!--GALLERY-->", """  <section id="ready" aria-labelledby="prints_h" style="display:grid;gap:12px"><h2 id="prints_h">Ready-made prints</h2>
    <p class="hint">Download one as it is, or press its picture to change it first. They fit nearly any printer; pick yours under <a href="#make">Make your own</a> for bigger pieces.</p>
    <div id="prints" class="short"></div><button type="button" id="moreprints" hidden></button></section>
  <h2 id="make">Make your own</h2>""")]
for name, here, swaps in ("holes.html", "Play", [("<!--GALLERY-->\n", "")]), ("print.html", "3D print", PRINT):
    out = holes.replace("  <!--MENU-->\n", "  " + menu.menu(here))
    for a, b in swaps:
        assert a in out, a
        out = out.replace(a, b)
    with open(ROOT / name, "w", encoding="utf-8", newline="\n") as f:
        f.write(menu.notes(out))
print("index.html: %d codes; holes.html, print.html, make.html" % len(codes))
