"""Build index.html from tools/page_template.html and docs/kdc_codes.json (python tools/build_codes.py writes that).

    python tools/build_page.py
"""
import json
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
html = (ROOT / "tools" / "page_template.html").read_text(encoding="utf-8").replace("/*DATA*/null", js).replace("/*PEAKS*/null", peaks.replace("</", "<\\/")).replace("/*STORIES*/null", stories.replace("</", "<\\/"))
with open(ROOT / "index.html", "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
print("index.html: %d codes" % len(codes))
