"""Every hole as a picture, drawn by docs/js/holeview.js itself in headless Edge/Chrome: python tools/hole_pics.py
Needs roms/ (US cart and Kirby Bowl), Pillow and msedge.exe or chrome.exe. Serves the repo on a free local port, opens a
small harness page that mounts the viewer with the codes page's dark colours, calls show(index[, objectIndex]) for each
hole and posts canvas.toDataURL() back; then crops, palette-quantises and writes docs/img/holes/:
  us_<index>.png   courses 1-8 (0-63), 2P courses (128-159), King Dedede (184)
  jp_<index>.png   Kirby Bowl's test courses (180-191 but 184)
  old2p_<map>_a.png / _b.png   the five 2P holes with today's enemies (a) and Kirby Bowl's older layer (b), same size
  course_<n>.png, course_2p_<n>.png   contact sheets of each course's eight holes
  holes.json       [{file, ver, index, map, course, hole, w, h, kind}] (w, h: the picture's size in pixels)
Skipped: the extra game (64-127: same ground as the courses, only the enemies differ) and the DEMO PLAY holes."""
import json, os, subprocess, sys, threading, base64, io, shutil, tempfile
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'img', 'holes')
ROMS = {'us': "roms/Kirby's Dream Course (USA).sfc", 'jp': 'roms/Kirby Bowl (Japan).sfc'}
DARK = {'--bg': '#17121c', '--panel': '#221a29', '--panel-2': '#2c2235', '--line': '#3d3048', '--ink': '#f6f0f4',
        '--muted': '#b0a4b8', '--mono': '"M PLUS 1 Code", ui-monospace, Consolas, monospace'}   # tools/page_template.html, dark
BG = tuple(int(DARK['--panel-2'][i:i + 2], 16) for i in (1, 3, 5))
OLD2P = [('83', 131, 233), ('a2', 146, 238), ('a6', 150, 228), ('b1', 153, 229), ('b3', 155, 230)]   # map, 2P index, old layer index
ZOOM = 0.75   # the viewer's zoom slider; labels keep their size (holeview.js: big)

HARNESS = """<!doctype html><meta charset=utf-8><style>:root{%s;color-scheme:dark}</style><div id=hv></div>
<script src="/docs/js/holeview.js"></script><script>
(async () => {
  const jobs = %s, files = %s, out = {};
  let cur, view;
  for (const [name, ver, i, oi] of jobs) {
    if (cur !== ver) { cur = ver; view = HoleView.mount(document.getElementById("hv"), new Uint8Array(await (await fetch(encodeURI(files[ver]))).arrayBuffer()), ver); }
    document.querySelector('[data-k="zoom"]').value = %s;
    view.show(i, oi);
    out[name] = [document.querySelector("canvas").toDataURL(), document.querySelector('[data-k="info"]').textContent];
  }
  await fetch("/__out", { method: "POST", body: JSON.stringify(out) });
})().catch(e => fetch("/__out", { method: "POST", body: JSON.stringify({ error: String(e.stack || e) }) }));
</script>"""


def browser():
    for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Google\Chrome\Application\chrome.exe', shutil.which('chrome'), shutil.which('chromium'), shutil.which('msedge')]:
        if p and os.path.exists(p): return p
    sys.exit('no Edge or Chrome found')


def render(jobs):
    """jobs: [name, ver, index, objectIndex] -> {name: (PIL image, info text)}"""
    got, done = {}, threading.Event()

    class H(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path != '/__harness': return super().do_GET()
            body = (HARNESS % (';'.join(f'{k}:{v}' for k, v in DARK.items()), json.dumps(jobs), json.dumps(ROMS), ZOOM)).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(body)
        def do_POST(self):
            got.update(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
            self.send_response(204); self.end_headers(); done.set()

    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(H, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    tmp = 'D:/tmp/claude/kirbysdreamcourse' if os.path.isdir('D:/') else None   # scratch stays off C: here
    if tmp: os.makedirs(tmp, exist_ok=True)
    prof = tempfile.mkdtemp(prefix='hole_pics_', dir=tmp)   # a fresh profile, so an open browser isn't reused
    proc = subprocess.Popen([browser(), '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', f'--user-data-dir={prof}',
                             f'http://127.0.0.1:{srv.server_address[1]}/__harness'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        if not done.wait(300): sys.exit('browser timed out')
    finally:
        proc.kill(); proc.wait(); srv.shutdown(); shutil.rmtree(prof, ignore_errors=True)
    if 'error' in got: sys.exit('harness: ' + got['error'])
    return {k: (Image.open(io.BytesIO(base64.b64decode(v[0].split(',', 1)[1]))).convert('RGB'), v[1]) for k, v in got.items()}


def bbox(im, pad=8):
    bg = Image.new('RGB', im.size, BG)
    x0, y0, x1, y1 = ImageChops.difference(im, bg).getbbox()
    return max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)


def save(im, name, colours=256):   # sheets: fewer colours, their downscaled checks are mostly noise to a PNG
    im.quantize(colours, method=Image.Quantize.MEDIANCUT if colours == 256 else Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name), optimize=True)
    return im.size


def sheet(ims, cell=(300, 220), cols=4):
    font = ImageFont.load_default(size=22)
    rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (cols * cell[0], rows * cell[1]), BG)
    d = ImageDraw.Draw(s)
    for k, im in enumerate(ims):
        im = im.copy(); im.thumbnail((cell[0] - 8, cell[1] - 8), Image.LANCZOS)
        x, y = k % cols * cell[0], k // cols * cell[1]
        s.paste(im, (x + (cell[0] - im.width) // 2, y + (cell[1] - im.height) // 2))
        d.text((x + 8, y + 4), str(k + 1), font=font, fill=DARK['--ink'], stroke_width=3, stroke_fill=DARK['--bg'])
    for k in range(1, cols): d.line([(k * cell[0], 0), (k * cell[0], s.height)], fill=DARK['--line'])
    for k in range(1, rows): d.line([(0, k * cell[1]), (s.width, k * cell[1])], fill=DARK['--line'])
    return s


def main():
    os.chdir(ROOT); os.makedirs(OUT, exist_ok=True)
    jobs = [[f'us_{i}', 'us', i, i] for i in [*range(64), *range(128, 160), 184]]
    jobs += [[f'jp_{i}', 'jp', i, i] for i in [180, 181, 182, 183, *range(185, 192)]]
    for m, i, oi in OLD2P: jobs += [[f'old2p_{m}_a', 'jp', i, i], [f'old2p_{m}_b', 'jp', i, oi]]
    pics = render(jobs)
    man = []

    def entry(name, ver, i, kind, course=None, hole=None, box=None):
        im, info = pics[name]
        im = im.crop(box or bbox(im)); w, h = save(im, name + '.png')
        man.append(dict(file=name + '.png', ver=ver, index=i, map=info.split(' ')[0], course=course, hole=hole, w=w, h=h, kind=kind))
        return im

    cropped = {}
    for name, ver, i, _ in jobs:
        if name.startswith('old2p'): continue
        kind, course, hole = ('course', i // 8 + 1, i % 8 + 1) if i < 64 else ('2p', (i - 128) // 8 + 1, i % 8 + 1) if i < 160 else \
            ('dedede', None, None) if ver == 'us' else ('test', None, None)
        cropped[name] = entry(name, ver, i, kind, course, hole)
    for m, i, oi in OLD2P:   # one box for both, so the slider halves line up
        a, b = bbox(pics[f'old2p_{m}_a'][0]), bbox(pics[f'old2p_{m}_b'][0])
        box = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
        for s in 'ab': entry(f'old2p_{m}_{s}', 'jp', i, 'old2p_' + s, (i - 128) // 8 + 1, i % 8 + 1, box)
        man[-1]['objects'] = oi   # the old layer's table index
    for n in range(8):
        save(sheet([cropped[f'us_{n * 8 + k}'] for k in range(8)]), f'course_{n + 1}.png', 48)
    for n in range(4):
        save(sheet([cropped[f'us_{128 + n * 8 + k}'] for k in range(8)]), f'course_2p_{n + 1}.png', 48)
    for f, k in [(f'course_{n + 1}.png', 'sheet') for n in range(8)] + [(f'course_2p_{n + 1}.png', 'sheet_2p') for n in range(4)]:
        w, h = Image.open(os.path.join(OUT, f)).size
        n = int(f.split('_')[-1][:-4])
        man.append(dict(file=f, ver='us', index=None, map=None, course=n, hole=None, w=w, h=h, kind=k))
    with open(os.path.join(OUT, 'holes.json'), 'w', newline='\n') as fp:
        fp.write('[\n' + ',\n'.join(json.dumps(e) for e in man) + '\n]\n')
    tot = sum(os.path.getsize(os.path.join(OUT, e['file'])) for e in man)
    print(f'{len(man)} pictures, {tot // 1024} KB, largest {max(os.path.getsize(os.path.join(OUT, e["file"])) for e in man) // 1024} KB')


if __name__ == '__main__':
    main()
