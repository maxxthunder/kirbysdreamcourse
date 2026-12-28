"""The pictures of the book's atlas, drawn by the hole viewer's 3D view in headless Edge/Chrome:
    node tools/book/holes.mjs D:/scratch/layers.json && SCRATCH=D:/scratch python tools/book/pics.py D:/scratch/layers.json [key ...]
Writes book/img/holes/<key>.webp (560 x 380) and the cover's book/img/cover.webp and og.jpg. The prototype's holes go through the same viewer: their
shapes, heights and rails are stored as the later games store them, and TEE below says what its cell codes are drawn as."""
import json
import os
import sys
import tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import hole_pics

HARNESS = """<!doctype html><meta charset=utf-8><style>:root{%s;color-scheme:dark}</style><div id=hv></div>
<script src="/docs/js/ballsim.js"></script><script>
(async () => {
  const jobs = %s, files = %s, out = {}, zoom = %s;   // jobs: [key, [width, height], colours as this index]
  const put = (s, a, b) => { if (!s.includes(a)) throw new Error("holeview.js has changed: " + a); return s.replace(a, a + b); }, get = async (u, how) => (await fetch(encodeURI(u)))[how]();
  let big3 = await get("/docs/js/hole3d.js", "text"); big3 = put(big3, "m.big ? 15 : ", "18 + 0 * "); big3 = put(big3, "hole.parts ? 17 : ", "19 + 0 * "); new Function(big3)();   // names that can still be read on paper
  let src = await get("/docs/js/holeview.js", "text");
  src = put(src, "function loadHole(r, base, i, oi = i) {", " if (window.OWN) return { ...window.OWN };"); src = put(src, "function object(c) {", " if (window.OWN.tee && TEE[c] && TEE[c][3]) return TEE[c];"); src = put(src, "function terrain(c) {", " if (window.OWN.tee && TEE[c] && !TEE[c][3]) return TEE[c];");
  src = put(src, "function aimLine() {", " return null;");   // no aiming arrow
  // what stands in for the prototype's own things: markers (last value 1), then colours of the ground
  window.TEE = { 0x41: ["", "Figure", "#ffd23f", 1], 0xB0: ["", "Launcher", "#ffd23f", 1], 0xB1: ["", "Switch", "#7fe0e0", 1], 0xB2: ["", "Bowl", "#c08aff", 1],
    0x01: ["", "#c08040"], 0x03: ["", "#e0b040"], 0x06: ["", "#c8a090"], 0x07: ["", "#ff9ab0"], 0x09: ["", "#b0a0ff"], 0x0A: ["", "#9ab8c8"], 0x0B: ["", "#ff9a4a"], 0x0E: ["", "#8fd0c8"] };
  window.OWN = {};
  new Function(src)();
  const layers = await get(files.layers, "json"), rom = new Uint8Array(await get(files.us, "arrayBuffer"));
  // prototype code -> the viewer's: tee, cup, sand, posts, belts, turning tiles, pushes, lanes, rails, strips, water, then the stand-ins above
  const code = (c, bonus) => c === 3 ? 0x0C : c === 0x4C || c === 0x4D ? 8 : c === 2 ? 4 : c === 1 || c === 5 || c === 6 ? 2 : c >= 0x80 && c < 0x97 ? [0x32, 0x30, 0, 0, 0x33, 0x31][c - 0x80 >> 2] : c >= 0x10 && c < 0x14 ? 0x0E
    : c >= 0xB0 && c < 0xB4 ? [0x11, 0x13, 0x12, 0x10][c & 3] : c >= 0xC8 && c < 0xCC ? [0x15, 0x17, 0x16, 0x14][c & 3] : c >= 0xA0 && c < 0xA6 ? c - 0x78 : c === 0x7C ? 0x1C : c === 0x7D ? 0x1D
    : c >= 0x5D && c < 0x6F || c >= 0xC0 && c < 0xC8 || c === 0xB8 ? 0x61 : c >= 0x14 && c < 0x20 ? 1 : c >= 0x45 && c < 0x4B ? 3 : c === 0x9A || c === 0x9B ? 6 : c >= 0x20 && c < 0x25 ? 7 : c >= 0xD0 && c < 0xED ? 9 : c === 0x50 ? 0x0A
    : c >= 0xA8 && c < 0xAD ? 0x0B : c === 0xBB ? 0x41 : c >= 0xF0 && c < 0xFC ? 0xB0 : c === 0x98 || c === 0x99 ? 0xB1 : c === 0xBA && bonus ? 0xB2 : 0;
  const CORNER = [16, 17, 18, 19, 22, 23, 20, 21, 26, 27, 24, 25];   // codes $38-$43 slope across the cell, one step above its floor ($80A4A7)
  const box = document.getElementById("hv"); let view = null, was = "";
  for (const [key, [w, h], colours, big] of jobs) {
    const l = layers[key], hole = { ...l, name: "" };
    if (l.tee) { const bonus = !l.O.some(c => c >= 0x4C && c < 0x50); hole.O = l.O.map(c => code(c, bonus)); l.O.forEach((c, i) => { if (c >= 0x38 && c < 0x44) { hole.S = hole.S === l.S ? [...l.S] : hole.S; hole.H = hole.H === l.H ? [...l.H] : hole.H; hole.S[i] = CORNER[c - 0x38]; hole.H[i]++; } }); }
    window.OWN = hole; box.style.width = w + "px";
    if (!view) view = HoleView.mount(box, rom, "us"); const $ = k => box.querySelector(`[data-k="${k}"]`);
    $("wrap").style.cssText += ";max-height:none;width:max-content;max-width:none"; $("gl").style.cssText += `;width:${w}px;height:${h}px`; $("names").checked = false; $("zoom").value = 1; $("simple").checked = true; $("simple").onchange(); view.show(colours);
    const c = document.createElement("canvas"); c.width = $("gl").width; c.height = $("gl").height; const x = c.getContext("2d", { willReadFrequently: true }); let far = 1;
    for (let k = 0; k < 3 && !big; k++) {   // without sky and sun the ground alone is drawn: how much of the picture does it take?
      x.clearRect(0, 0, c.width, c.height); view.draw(); x.drawImage($("gl"), 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data; let r = 0;
      for (let i = 3, n = 0; i < px.length; i += 4, n++) if (px[i]) r = Math.max(r, Math.abs(n %% c.width / c.width - 0.5) * 2, Math.abs(Math.floor(n / c.width) / c.height - 0.5) * 2);
      far = Math.min(3, far * zoom / r); $("zoom").value = far; }
    x.clearRect(0, 0, c.width, c.height); $("zoom").value = big || far; $("names").checked = !big; $("simple").checked = false; $("simple").onchange(); view.draw(); x.drawImage($("gl"), 0, 0); x.drawImage($("over"), 0, 0); out[key] = c.toDataURL();
  }
  await fetch("/__out", { method: "POST", body: JSON.stringify(out) });
})().catch(e => fetch("/__out", { method: "POST", body: JSON.stringify({ error: String(e.stack || e) }) }));
</script>"""
W, H = 560, 380


def main():
    layers, only = os.path.abspath(sys.argv[1]), sys.argv[2:]
    os.chdir(hole_pics.ROOT)
    holes = json.load(open("tools/book/holes.json", encoding="utf-8"))
    os.makedirs("book/img/holes", exist_ok=True)
    hole_pics.HARNESS = HARNESS
    hole_pics.ZOOM = 0.94   # the share of the picture a hole takes
    link = tempfile.mkstemp(suffix=".json", dir="book")   # the harness reads the layers from the repo's folder; gone again afterwards
    os.close(link[0])
    try:
        with open(layers, "rb") as f, open(link[1], "wb") as g: g.write(f.read())
        hole_pics.ROMS = {"us": "/docs/js/holes.bin", "layers": "/book/" + os.path.basename(link[1])}
        # the colours: a hole's own course; the test courses and the prototype's classes get one of the game's palettes each
        tint = {"Beginner": 0, "Amateur": 8, "Pro": 16, "Master": 24, "Bonus stages": 32, "The extra classes": 40}
        jobs = [[h["key"], [W, H], h["index"] if "index" in h else tint[h["set"]]] for h in holes if not only or h["key"] in only]
        if not only or "cover" in only: jobs.append(["5-7", [1200, 800], 38, 1.35])
        for k in range(0, len(jobs), 60):
            part = jobs[k:k + 60]
            for key, im in hole_pics.render(part).items():
                cover = im.width > W
                im.save("book/img/cover.webp" if cover else "book/img/holes/%s.webp" % key, "WEBP", quality=88 if cover else 70, method=6)
                if cover: im.convert("RGB").crop((0, 100, 1200, 730)).save("book/img/og.jpg", quality=82)   # the link preview
            print("%d of %d" % (min(k + 60, len(jobs)), len(jobs)), flush=True)
    finally:
        os.unlink(link[1])


if __name__ == "__main__":
    main()
