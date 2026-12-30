"""The notes' pictures: every ![...](img/...) in docs/*.md has a description and its file is there; every picture
in docs/img but the stories' share pictures has a WebP copy (python tools/webp.py); the page footer's version is the CHANGELOG's latest.

    python tools/check_notes.py
"""
import re
from pathlib import Path

import fonts

ROOT = Path(__file__).resolve().parent.parent
bad = []
for md in sorted((ROOT / "docs").glob("*.md")):
    for alt, src in re.findall(r"!\[([^\]]*)\]\(([^)\s]+)\)", md.read_text(encoding="utf-8")):
        if not alt.strip(): bad.append("%s: %s has no description" % (md.name, src))
        if not src.startswith("http") and not (md.parent / src).exists(): bad.append("%s: %s isn't there" % (md.name, src))
for png in [p for t in ("*.png", "*.gif") for p in (ROOT / "docs/img").rglob(t)]:
    if png.parent.name == "stories": continue   # the stories' share pictures, only for link previews
    if not png.with_suffix(".webp").exists(): bad.append("%s has no WebP copy (python tools/webp.py)" % png.relative_to(ROOT))
lost = fonts.missing()
if lost: bad.append("characters without a font (python tools/fonts.py): %s" % lost)
v = re.search(r"^## (\d+\.\d+\.\d+)", (ROOT / "CHANGELOG.md").read_text(encoding="utf-8"), re.M).group(1)
if ">v%s</a>" % v not in (ROOT / "tools/page_template.html").read_text(encoding="utf-8"): bad.append("page footer isn't v" + v)
if "[![v%s](https://img.shields.io/badge/version-%s-" % (v, v) not in (ROOT / "README.md").read_text(encoding="utf-8"): bad.append("README badge isn't v" + v)
print("\n".join(bad) or "notes ok: pictures described and present, WebP copies made, footer v" + v)
raise SystemExit(1 if bad else 0)
