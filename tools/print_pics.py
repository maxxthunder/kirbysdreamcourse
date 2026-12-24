"""The pictures of the ready-made prints (PRINTS in docs/js/holeview.js), drawn by the hole viewer's own print view in headless Edge/Chrome:
    python tools/print_pics.py      needs SCRATCH = a scratch folder, roms/ (the US cart) and Pillow; then run tools/webp.py
Writes docs/img/prints/<pic>.png, and prints each one's size, pieces and colours."""
import os
import hole_pics

hole_pics.HARNESS = """<!doctype html><meta charset=utf-8><style>:root{%s;color-scheme:dark}</style><div id=hv style="width:960px"></div>
<script src="/docs/js/hole3d.js"></script><script src="/docs/js/ballsim.js"></script><script src="/docs/js/holeview.js"></script><script>
(async () => {
  const jobs = %s, files = %s, out = {}, zoom = %s, box = document.getElementById("hv");
  const view = HoleView.mount(box, new Uint8Array(await (await fetch(encodeURI(files.us))).arrayBuffer()), "us", { print: true }), $ = k => box.querySelector(`[data-k="${k}"]`);
  $("gl").style.cssText += ";width:960px;height:660px"; $("wrap").style.cssText += ";max-height:none;width:max-content;max-width:none"; $("pbed").value = "Bambu Lab A1";
  for (const p of HoleView.PRINTS) { view.print(p); box.querySelector('[name="hv-pview"][value="done"]').click(); $("zoom").value = p.kind ? 0.98 : p.all ? 1.1 : 1.12; view.draw();
    out[p.pic] = $("gl").toDataURL(); out["say " + p.pic] = $("stlres").textContent + " | " + $("pnote").textContent + " | " + $("pwarn").textContent; }
  const say = Object.keys(out).filter(k => k.startsWith("say ")).map(k => k.slice(4) + ": " + out[k]).join("\\n"); for (const k in out) if (k.startsWith("say ")) delete out[k];
  await fetch("/__out", { method: "POST", body: JSON.stringify({ ...out, say }) });
})().catch(e => fetch("/__out", { method: "POST", body: JSON.stringify({ error: String(e.stack || e) }) }));
</script>"""

if __name__ == "__main__":
    os.chdir(hole_pics.ROOT); os.makedirs("docs/img/prints", exist_ok=True)
    pics = hole_pics.render([])
    for name, im in pics.items():
        im.resize((640, 440), hole_pics.Image.LANCZOS).save("docs/img/prints/%s.png" % name, optimize=True)
    print("docs/img/prints: %d pictures" % len(pics))
