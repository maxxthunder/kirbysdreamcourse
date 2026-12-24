"""Build index.html from tools/page_template.html and docs/kdc_codes.json (python tools/build_codes.py writes that), and
holes.html (the hole viewer) and print.html (the same, for 3D prints) from tools/holes_template.html plus the styles and the script parts marked "shared" in the first.

    python tools/build_page.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
codes = json.loads((ROOT / "docs" / "kdc_codes.json").read_text(encoding="utf-8"))
for c in codes:
    assert set(c["versions"]) <= {"US", "EU", "JP", "TEE"} and c["verified"] in ("mesen", "code"), c
    assert "img" not in c or (ROOT / "docs" / "img" / c["img"]).exists(), c
    assert all((ROOT / "docs" / "audio" / f).exists() for f in c.get("audio", [])), c
js = json.dumps(codes, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
peaks = (ROOT / "docs" / "audio" / "peaks.json").read_text(encoding="utf-8")  # python tools/peaks.py
assert all(f in json.loads(peaks) for c in codes for f in c.get("audio", [])), "run python tools/peaks.py"
stories = (ROOT / "stories" / "stories.json").read_text(encoding="utf-8")  # python tools/stories.py
page = (ROOT / "tools" / "page_template.html").read_text(encoding="utf-8")
html = page.replace("/*DATA*/null", js).replace("/*PEAKS*/null", peaks.replace("</", "<\\/")).replace("/*STORIES*/null", stories.replace("</", "<\\/"))
with open(ROOT / "index.html", "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
head = page[page.index('<link rel="preconnect"'):page.index("</head>")]   # fonts, icons, styles, the theme before the first paint
head = re.sub(r"<script>const toHole = .*?</script>\n", "", head)
shared = "".join(re.findall(r"// shared>.*?\n(.*?)// <shared\n", page, re.S))
holes = (ROOT / "tools" / "holes_template.html").read_text(encoding="utf-8").replace("<!--HEAD-->\n", head).replace("/*SHARED*/\n", shared)
link = '<a href="%s"><i class="fa-solid %s" aria-hidden="true"></i>%s</a>'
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
    ("<!--GALLERY-->", """  <section aria-labelledby="prints_h" style="display:grid;gap:12px"><h2 id="prints_h">Ready-made prints</h2>
    <p class="hint">Press a picture to change it first, or Download to take it as it is. Both use the printer you picked above.</p>
    <div id="prints"></div></section>""")]
for name, swaps, other in ("holes.html", [("<!--GALLERY-->\n", "")], ("print.html", "fa-cube", "3D print the holes")), ("print.html", PRINT, ("holes.html", "fa-flag", "Play the holes")):
    out = holes.replace("<!--OTHER-->", link % other)
    for a, b in swaps:
        assert a in out, a
        out = out.replace(a, b)
    with open(ROOT / name, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
print("index.html: %d codes; holes.html, print.html" % len(codes))
