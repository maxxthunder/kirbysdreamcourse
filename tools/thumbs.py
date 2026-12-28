"""Card pictures made from the screenshots: python tools/thumbs.py
- strips too wide or tall to read at card size, re-flowed into a grid in docs/img/thumbs/ (the dialog still opens the
  full image);
- side-by-side pairs of the same scene cut into their two halves in docs/img/cmp/<name>_a.png / _b.png, which the page
  shows as a before/after slider (PAIRS, read by build_codes.py)."""
import os
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "img")
# name: (tile width, tile height, gap, tiles, columns); tiles run left to right, or top to bottom when tile height < image height / 2
SPECS = {
    "demo_tail.png": (256, 224, 2, 4, 2),
    "hud_faces.png": (128, 128, 8, 12, 4),
    "jp_us_demo_titles.png": (488, 64, 4, 20, 2),
    "pose_unused.png": (90, 102, 12, 8, 4),
    "us_mapsel_port.png": (256, 224, 0, 5, 3),
    "jp_viewer.png": (256, 224, 4, 5, 3),
}
# name: (left label, right label, tile width, gap); the first row of tiles is used
PAIRS = {
    "p2_water.png": ("As is", "With the code", 288, 4),
    "gg_keep_ability.png": ("As is", "Keep-ability code", 256, 4),
    "jp_us_pause.png": ("Kirby Bowl", "US", 256, 2),
    "tee_welcome_old.png": ("WELCOME", "Older copy", 256, 4),
    "gg_tee_power.png": ("As is", "Max power codes", 256, 4),
    "rng_dedede.png": ("Random state as is", "Changed", 256, 4),
    "angdir.png": ("As is", "ANG-DIR set", 256, 0),
    "jp_us_title.png": ("Kirby Bowl", "US", 256, 2),
    "show_dedede_pose.png": ("As is", "With the code", 256, 4),
    "show_wind_super_reward.png": ("As is", "With the code", 256, 4),
    "eu_card.png": ("US", "Europe", 256, 4),
}

def main():
  for name, (la, lb, tw, gap) in PAIRS.items():
    im = Image.open(os.path.join(IMG, name)).convert("RGB")
    os.makedirs(os.path.join(IMG, "cmp"), exist_ok=True)
    for k, x in (("a", 0), ("b", tw + gap)):
        im.crop((x, 0, x + tw, 224)).save(os.path.join(IMG, "cmp", name[:-4] + "_" + k + ".png"))
    print("cmp/" + name[:-4] + "_a/_b")
  for name, (tw, th, gap, n, cols) in SPECS.items():
      im = Image.open(os.path.join(IMG, name)).convert("RGB")
      down = im.height > im.width
      tiles = [im.crop((0, i * (th + gap), tw, i * (th + gap) + th) if down else (i * (tw + gap), 0, i * (tw + gap) + tw, th))
               for i in range(n)]
      rows = (n + cols - 1) // cols
      out = Image.new("RGB", (cols * tw + (cols - 1) * 4, rows * th + (rows - 1) * 4))
      for i, t in enumerate(tiles):
          out.paste(t, ((i % cols) * (tw + 4), (i // cols) * (th + 4)))
      os.makedirs(os.path.join(IMG, "thumbs"), exist_ok=True)
      out.save(os.path.join(IMG, "thumbs", name))
      print("thumbs/" + name, out.size)


if __name__ == "__main__":
    main()
