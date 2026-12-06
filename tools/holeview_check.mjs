// Checks docs/js/holeview.js's decoder against tools/holes.py: node tools/holeview_check.mjs
// Unpacks shape, object and height layers of all 256 table indexes of each cart in roms/ with both and compares.
import { readFileSync, existsSync } from "fs";
import { execFileSync } from "child_process";
const window = {};
new Function("window", "matchMedia", readFileSync(new URL("../docs/js/holeview.js", import.meta.url), "utf8"))(window, null);
const CARTS = [["Kirby's Dream Course (USA).sfc", 0x88A770], ["Kirby's Dream Course (Europe).sfc", 0x88A770], ["Kirby Bowl (Japan).sfc", 0x8AA670]];
const py = `import sys; sys.path.insert(0, 'tools'); from holes import decomp, tables
r = open(sys.argv[1], 'rb').read()
for ps in tables(r, int(sys.argv[2])):
    try: print(''.join(decomp(r, ps[l])[0].hex() for l in (1, 2, 3)))
    except Exception: print('x')`;
let bad = 0;
for (const [name, base] of CARTS) {
  const path = "roms/" + name; if (!existsSync(path)) { console.log("skip", name); continue; }
  const rom = new Uint8Array(readFileSync(path)), want = execFileSync("python", ["-c", py, path, String(base)]).toString().trim().split(/\r?\n/);
  want.forEach((w, i) => { let got; try { const h = window.HoleView.loadHole(rom, base, i); got = [h.S, h.O, h.H].map(b => Buffer.from(b).toString("hex")).join(""); } catch { got = "x"; }
    if (got !== w && w !== "x") { bad++; console.log(name, "index", i, "differs"); } });
  console.log(name, "checked", want.length);
}
process.exit(bad ? 1 : 0);
