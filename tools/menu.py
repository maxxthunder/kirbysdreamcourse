"""The menu at the top of every page: tools/build_page.py and tools/stories.py both put it in."""
CSS = """/* the site's menu, the same on every page (tools/menu.py) */
#site { display: flex; gap: 8px; }
#site a { flex: 1; text-align: center; padding: 9px 4px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel); color: var(--ink);
  font: 800 16px/1.4 var(--body); text-decoration: none; white-space: nowrap; }
#site a:hover { border-color: var(--pink); }
#site a[aria-current] { border-color: var(--pink); background: var(--pink-soft); }
@media (max-width: 600px) { #site { gap: 5px; } #site a { font-size: 14px; padding: 12px 2px; } }
"""
LINKS = [("Codes", "./"), ("Play", "holes.html"), ("Make", "make.html"), ("3D print", "print.html"), ("Stories", "stories/"), ("Tools", "./#tools")]


def menu(here, up=""):
    """here: the page's own name in the menu; up: the way to the site's root from the page."""
    return '<nav id="site" aria-label="Site">' + "".join(
        f'<a href="{(up + to).replace(".././", "../")}"{" aria-current=page" if name == here else ""}>{name}</a>' for name, to in LINKS) + "</nav>\n"
