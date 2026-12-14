"""PNG frames -> looping GIF with one palette (Pillow only).
Usage: python tools/gif.py out.gif DIR[:prefix] [DIR2[:prefix2]] [--crop x,y,w,h] [--scale n] [--frames A-B,C-D] [--step n]
  [--realtime FPS1,FPS2 [--ms 40]] [--label TEXT ...]
Frames are <prefix><frame number>.png (prefix default "f"): the numbers are emulator frames, so each GIF frame lasts
(next - this) / 60.0988 s; a gap over 4 steps is a cut (held 0.5 s). Repeated frames are merged, pixels unchanged from
the last frame are left transparent. A second source goes to the right of the first, paired by order. --frames keeps
the frame numbers in those ranges, in every source. The written GIF is read back and checked against its frames.
--realtime: the sources were captured at these rates (e.g. 60.0988,50.007 for a US and a European cart) and are put
on one real-time clock instead: a GIF frame every --ms, each source showing its frame nearest that time from its
first kept frame, then holding its last. --label puts a caption over each source, with a running timer in realtime mode
that stops at the source's last frame."""
import argparse, bisect, glob, os, re
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageSequence

FPS = 60.0988  # SNES NTSC


def frames(src, ranges):
    d, _, p = src.rpartition(":")
    if not d or "/" in p or "\\" in p:  # no prefix given (the colon was a drive letter's)
        d, p = src, ""
    p = p or "f"
    out = []
    for f in glob.glob(os.path.join(d, p + "*.png")):
        m = re.fullmatch(re.escape(p) + r"(\d+)\.png", os.path.basename(f))
        if m and any(lo <= int(m[1]) <= hi for lo, hi in ranges):
            out.append((int(m[1]), f))
    return sorted(out)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("out"); a.add_argument("src", nargs="+")
    a.add_argument("--crop"); a.add_argument("--scale", type=int, default=1)
    a.add_argument("--frames", default="0-999999", help="frame number ranges to keep, e.g. 100-400,900-1000")
    a.add_argument("--gap", type=int, default=4, help="pixels between side-by-side sources")
    a.add_argument("--step", type=int, default=1, help="keep every n-th frame")
    a.add_argument("--hold", type=int, default=1000, help="ms the last frame is held before the loop")
    a.add_argument("--realtime", help="capture rate of each source, comma-separated: resample them onto one clock")
    a.add_argument("--ms", type=int, default=40, help="GIF frame length in realtime mode")
    a.add_argument("--label", action="append", default=[], help="caption over a source (once per source)")
    o = a.parse_args()
    ranges = [tuple(map(int, r.split("-"))) for r in o.frames.split(",")]
    lists = [frames(s, ranges)[::o.step] for s in o.src]
    box = tuple(map(int, o.crop.split(","))) if o.crop else None
    if o.realtime:  # rows of (frame number, file, seconds since the source's first frame) per GIF frame
        rates = list(map(float, o.realtime.split(",")))
        span = max((l[-1][0] - l[0][0]) / r for l, r in zip(lists, rates))
        n = -int(-span * 1000 // o.ms) + 1  # the last GIF frame reaches every source's last frame
        rows = []
        for i in range(n):
            row = []
            for l, r in zip(lists, rates):
                nums_l = [f for f, _ in l]
                t = l[0][0] + i * o.ms / 1000 * r
                j = min(bisect.bisect_left(nums_l, t), len(l) - 1)
                if j and t - nums_l[j - 1] <= nums_l[j] - t: j -= 1   # the kept frame nearest the time
                row.append((l[j][0], l[j][1], (l[j][0] - l[0][0]) / r))
            rows.append(row)
    else:
        n = min(len(l) for l in lists)
        rows = [[(l[i][0], l[i][1], None) for l in lists] for i in range(n)]
    font = ImageFont.load_default(11) if o.label else None
    bar = 30 if o.label else 0
    imgs, nums = [], [r[0][0] for r in rows]
    for row in rows:
        parts = [Image.open(f).convert("RGB") for _, f, _ in row]
        if box:
            x, y, w, h = box
            parts = [p.crop((x, y, x + w, y + h)) for p in parts]
        w, h = parts[0].size
        im = Image.new("RGB", (w * len(parts) + o.gap * (len(parts) - 1), h + bar))
        d = ImageDraw.Draw(im)
        d.fontmode = "1"  # no anti-aliasing: keeps the palette exact
        for k, p in enumerate(parts):
            im.paste(p, (k * (w + o.gap), bar))
            if k < len(o.label):
                d.text((k * (w + o.gap) + 4, 2), o.label[k], fill="white", font=font)
                if row[k][2] is not None:
                    done = row[k][0] == lists[k][-1][0]
                    d.text((k * (w + o.gap) + 4, 15), f"{row[k][2]:5.2f} s" + ("  stopped" if done else ""),
                           fill=(255, 220, 90) if done else "white", font=font)
        if o.scale > 1:
            im = im.resize((im.width * o.scale, im.height * o.scale), Image.NEAREST)
        imgs.append(im)
    step = max(1, min(b - a for a, b in zip(nums, nums[1:]))) if n > 1 else 2
    gaps = [b - a if b - a <= 4 * step else 30 for a, b in zip(nums, nums[1:])] + [0]
    secs = [o.ms / 1000] * (n - 1) + [0] if o.realtime else [g / FPS for g in gaps]
    # one palette for all frames: exact when they use 255 colours or fewer (index 255 is kept for "unchanged")
    cols = set()
    for im in imgs:
        cols |= {c for _, c in im.getcolors(1 << 24)}
    if len(cols) <= 255:
        pal = Image.new("P", (1, 1))
        pal.putpalette([v for c in sorted(cols) for v in c])
    else:  # median cut over a strip of up to 16 samples
        sample = imgs[:: max(1, n // 16)]
        strip = Image.new("RGB", (imgs[0].width, imgs[0].height * len(sample)))
        for k, im in enumerate(sample):
            strip.paste(im, (0, k * im.height))
        pal = strip.quantize(255, method=Image.Quantize.MEDIANCUT)
    out, dur, ref, t, prev = [], [], [], 0.0, None
    for i, im in enumerate(imgs):
        q = im.quantize(palette=pal, dither=Image.Dither.NONE)
        t1 = t + secs[i] * 1000
        ms = int(round(t1 / 10) * 10 - round(t / 10) * 10)  # GIF counts in 1/100 s: carry the rounding
        t = t1
        cur = q.tobytes()
        if cur == prev:
            dur[-1] += ms
            continue
        ref.append(q.convert("RGB"))
        if prev is not None:
            q = Image.frombytes("P", q.size, bytes(255 if a == b else a for a, b in zip(cur, prev)))
            q.putpalette(pal.getpalette())
        out.append(q); dur.append(ms); prev = cur
    dur[-1] += o.hold
    # optimize=True lets Pillow renumber the palette, which breaks the transparent "unchanged" pixels
    out[0].save(o.out, save_all=True, append_images=out[1:], duration=dur, loop=0, transparency=255, disposal=1, optimize=False)
    back = [f.convert("RGB") for f in ImageSequence.Iterator(Image.open(o.out))]
    assert len(back) == len(ref) and all(ImageChops.difference(a, b).getbbox() is None for a, b in zip(back, ref)), "GIF does not decode to its frames"
    print(f"{o.out}: {os.path.getsize(o.out) // 1024} KB, {out[0].width}x{out[0].height}, {len(out)} frames, {sum(dur) / 1000:.2f} s"
          f" (source frames {nums[0]}-{nums[-1]}, every {step})")


if __name__ == "__main__":
    main()
