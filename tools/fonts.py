"""Fetch the site's text fonts from Google Fonts into docs/fonts/ (fonts.css and the .woff2 slices), so that the pages load nothing from
other sites. The Japanese fonts come in hundreds of slices; only those with a character the pages use are kept.

    python tools/fonts.py          fetch again (after new Japanese text; needs the network)
    python tools/fonts.py --check  every Japanese character on the pages is in a slice we have
"""
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/fonts"
CSS = "https://fonts.googleapis.com/css2?family=Mochiy+Pop+One&family=Zen+Maru+Gothic:wght@500;700;900&family=M+PLUS+1+Code:wght@600&display=swap"


def used():
    files = [f for p in ("*.html", "stories/*.html", "book/*.html", "docs/js/*.js", "docs/js/*.json") for f in ROOT.glob(p)]
    return {ord(c) for f in files for c in f.read_text(encoding="utf-8")}


def covers(face):   # the characters of an @font-face
    r = re.search(r"unicode-range: ([^;]+);", face)[1]
    ends = [(p.strip()[2:].split("-") * 2)[:2] for p in r.split(",")]
    return {c for a, b in ends for c in range(int(a, 16), int(b, 16) + 1)}


def faces(css):
    return re.findall(r"@font-face \{.*?\}", css, re.S)


def missing():
    """{family: Japanese characters the pages use and no slice has}"""
    have = {}
    for f in faces((OUT / "fonts.css").read_text(encoding="utf-8")):
        assert (OUT / re.search(r"url\((.*?)\)", f)[1]).exists(), f[:200]
        have.setdefault(re.search(r"font-family: '(.*?)'", f)[1] + re.search(r"font-weight: (\d+)", f)[1], set()).update(covers(f))
    ja = {c for c in used() if 0x3040 <= c <= 0x30ff or 0x4e00 <= c <= 0x9fff}
    return {k: "".join(map(chr, sorted(ja - v))) for k, v in have.items() if ja - v}


def get(url):   # Google picks the format by the browser: a current one gets woff2
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"})).read()


def main():
    text, out = used(), []
    OUT.mkdir(exist_ok=True)
    keep = [f for f in faces(get(CSS).decode()) if covers(f) & text]
    for old in OUT.glob("text-*.woff2"):
        old.unlink()
    for n, f in enumerate(keep):
        name = "text-%s%s-%s.woff2" % (re.search(r"font-family: '(\w)", f)[1].lower(), re.search(r"font-weight: (\d+)", f)[1], "latin" if "U+0000-00FF" in f else n)   # sw.js keeps the latin ones
        url = re.search(r"url\((.*?)\)", f)[1]
        (OUT / name).write_bytes(get(url))
        out.append(f.replace(url, name))
    with open(OUT / "fonts.css", "w", encoding="utf-8", newline="\n") as f:
        f.write("/* written by tools/fonts.py; licences in LICENSES.txt */\n" + "\n".join(out) + "\n")
    print("%d slices of %d characters, %d KB" % (len(keep), len(text), sum(p.stat().st_size for p in OUT.glob("text-*.woff2")) // 1024))


if __name__ == "__main__":
    if sys.argv[1:] != ["--check"]:
        main()
    assert not missing(), missing()
