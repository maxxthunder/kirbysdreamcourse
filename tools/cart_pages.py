"""Link previews: a page of its own for each cart, g/<cart>/index.html, so a shared link shows that cart (chat apps
read the page's og: tags and never see the #cart part of the main page's address); it sends the reader straight on to
the cart on the main page. Preview pictures (1200x630): docs/og/site.jpg for the main page, docs/og/<cart>.jpg for
each cart. Also writes sitemap.xml (the main pages, the stories and the book) and robots.txt.

    python tools/cart_pages.py   (reads the carts from tools/page_template.html, the card counts from docs/kdc_codes.json)
"""
import html
import json
import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://maxxthunder.github.io/kirbysdreamcourse/"   # GitHub Pages address, as the sibling repos use
W, H, BG, PINK, INK, MUTED = 1200, 630, (23, 18, 28), (255, 143, 196), (246, 240, 244), (176, 164, 184)
BRAND = "Kirby's Dream Course Codes"


def font(name, size): return ImageFont.truetype("C:/Windows/Fonts/" + name, size)


def scaled(im, w, h):
    """Fit in w x h: whole-number steps for pixel art, so pixels stay square."""
    s = min(w // im.width, h // im.height)
    if s >= 1: return im.resize((im.width * s, im.height * s), Image.NEAREST)
    f = min(w / im.width, h / im.height)
    return im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)


def wrap(d, text, f, width):
    lines, line = [], ""
    for word in text.split():
        t = (line + " " + word).strip()
        if d.textlength(t, font=f) <= width: line = t
        else: lines.append(line); line = word
    return lines + [line] if line else lines


def picture(out, logo, shot, title, sub, foot):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((56, 36), BRAND, font=font("segoeuib.ttf", 34), fill=PINK)
    s = scaled(Image.open(ROOT / "docs/img" / shot).convert("RGB"), 560, 490)
    im.paste(s, (W - 56 - s.width, (H - s.height) // 2 + 24))
    left = W - 56 - s.width - 112
    y = 110
    for name in logo:
        lg = scaled(Image.open(ROOT / "docs/img/logos" / (name + ".png")).convert("RGBA"), left // len(logo) - 12, 170)
        im.paste(lg, (56 + logo.index(name) * (left // len(logo)), y), lg)
    y += 190
    for line in wrap(d, title, font("segoeuib.ttf", 46), left)[:2]:
        d.text((56, y), line, font=font("segoeuib.ttf", 46), fill=INK); y += 58
    for line in wrap(d, sub, font("segoeui.ttf", 28), left)[:3]:
        d.text((56, y + 6), line, font=font("segoeui.ttf", 28), fill=MUTED); y += 36
    d.text((56, H - 80), foot, font=font("segoeuib.ttf", 30), fill=PINK)
    im.save(out, quality=88, optimize=True)


def page(cart, c, n):
    e = lambda s: html.escape(str(s), quote=True)
    title = "%s (%s): codes and secrets" % (c["name"], c["small"])
    desc = "%s %d codes and secrets, read from the game's own code and tested in an emulator." % (c["intro"], n)
    to = "../../#" + cart.lower()
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} · {BRAND}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}g/{cart.lower()}/">
<meta property="og:image" content="{SITE}docs/og/{cart.lower()}.jpg">
<meta property="og:image:width" content="{W}">
<meta property="og:image:height" content="{H}">
<meta property="og:image:alt" content="{e(c['name'])}: its logo and title screen">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../docs/img/favicon.png">
<meta http-equiv="refresh" content="0; url={to}">
<script>location.replace("{to}");</script>
</head>
<body><p><a href="{to}">{e(title)}</a></p></body>
</html>
"""


def main():
    tpl = (ROOT / "tools/page_template.html").read_text(encoding="utf-8")
    block = re.search(r"const CARTS = \{.*?\n\};", tpl, re.S).group(0)
    carts = json.loads(subprocess.run(["node", "-e", block + "\nconsole.log(JSON.stringify(CARTS))"], capture_output=True,
                                      text=True, encoding="utf-8", check=True).stdout)
    codes = json.loads((ROOT / "docs/kdc_codes.json").read_text(encoding="utf-8"))
    pages, pics = ROOT / "g", ROOT / "docs/og"
    for d in (pages, pics):   # made fresh each time, so a cart that leaves the page takes its files with it
        shutil.rmtree(d, ignore_errors=True); d.mkdir()
    for cart, c in carts.items():
        n = sum(cart in e["versions"] for e in codes)
        (pages / cart.lower()).mkdir()
        (pages / cart.lower() / "index.html").write_bytes(page(cart, c, n).encode("utf-8"))
        picture(pics / (cart.lower() + ".jpg"), [c["logo"]], c["hero"], c["name"], c["small"], "%d codes and secrets" % n)
    picture(pics / "site.jpg", ["kdc", "kirbybowl", "tee"], "title_us.png", "Codes, debug menus and unused content",
            "Kirby's Dream Course, Kirby Bowl and the Special Tee Shot prototype, read from their own code",
            "%d codes and secrets on %d carts" % (len(codes), len(carts)))
    picture(pics / "holes.jpg", ["kdc"], "holes/course_1.png", "Play the holes in 3D", "Every hole of Kirby's Dream Course, with the game's own physics",
            "Shoot, play a round, watch the best shots")
    picture(pics / "print.jpg", ["kdc"], "prints/bowl.png", "3D print the holes", "Any hole or whole course of Kirby's Dream Course, in one colour or many",
            "Large prints clip together")
    picture(pics / "make.jpg", ["kdc"], "make.webp", "Make your own hole", "Draw it, play it in 3D with the game's own physics, share it as a link",
            "Or play 64 new holes, or shuffle the whole game")
    stories = ROOT / "stories/stories.json"
    urls = [SITE, SITE + "holes.html", SITE + "print.html", SITE + "make.html"]   # the cart pages only redirect (they exist for link previews), so they are not listed
    if stories.exists():
        urls += [SITE + "stories/"] + [SITE + "stories/" + s["file"] for s in json.loads(stories.read_text(encoding="utf-8"))]
    urls += [SITE + "book/"] + [SITE + "book/" + p.name for p in sorted((ROOT / "book").glob("[0-9]*.html"))]
    (ROOT / "sitemap.xml").write_bytes(('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join("  <url><loc>%s</loc></url>\n" % u for u in urls) + "</urlset>\n").encode("utf-8"))
    (ROOT / "robots.txt").write_bytes(("User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE).encode("utf-8"))
    print("cart pages: %d (g/<cart>/, docs/og/<cart>.jpg, docs/og/site.jpg), sitemap.xml (%d addresses), robots.txt" % (len(carts), len(urls)))


if __name__ == "__main__":
    main()
