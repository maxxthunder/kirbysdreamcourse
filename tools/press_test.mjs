// The test pieces for press-in colours and the marble hole's cup: node tools/press_test.mjs   writes docs/print/press_test.stl and cup_test.stl
// Four small bases, each with its light sheet and one enemy: one dot for a gap of 0.1 mm up to four dots for 0.4. The shapes are the site's own (docs/js/hole3d.js).
import { readFileSync, writeFileSync, mkdirSync } from "fs";
const window = {}; for (const f of ["ballsim.js", "hole3d.js", "holeview.js"]) new Function("window", "matchMedia", readFileSync(new URL("../docs/js/" + f, import.meta.url), "utf8"))(window, null);
const D = window.Hole3D, k = 14; let out = []; const put = (t, x, y, z = 0) => { for (let i = 0; i < t.length; i += 3) out.push(t[i] + x, t[i + 1] + y, t[i + 2] + z); };
const dot = (x, y, z) => { const p = Array.from({ length: 8 }, (_, i) => [x + 0.7 * Math.cos(i * Math.PI / 4), y + 0.7 * Math.sin(i * Math.PI / 4)]), t = []; p.forEach((a, i) => { const b = p[(i + 1) % 8]; t.push(x, y, z + 0.6, ...a, z + 0.6, ...b, z + 0.6, x, y, z - 0.3, ...b, z - 0.3, ...a, z - 0.3, ...a, z - 0.3, ...b, z - 0.3, ...b, z + 0.6, ...a, z - 0.3, ...b, z + 0.6, ...a, z + 0.6); }); return t; };
[0.1, 0.2, 0.3, 0.4].forEach((gap, n) => {
  const p = D.print({ w: 3, d: 1, S: [1, 1, 1], O: [0, 0, 0x41], H: [2, 2, 2] }, { cell: k, press: gap }), [base, sheet, foe] = p.pieces, y = n * (k + 5);
  put(D.joined(base), 0, y); put(D.joined(sheet), 3 * k + 5, y); put(D.joined(foe), 5 * k + 11, y + (k - foe.size[1]) / 2);
  for (let i = 0; i <= n; i++) { put(dot(2 * k + 2 + i * 2.2, y + 1.3, base.size[2]), 0, 0); put(dot(3 * k + 5 + 1.6 + i * 1.7, y + 3.5, D.SHEET), 0, 0); }
});
const save = (f, name) => { mkdirSync("docs/print", { recursive: true }); writeFileSync(f, D.stl(new Float32Array(out), name)); console.log(f + ":", out.length / 9, "triangles"); out = []; };
save("docs/print/press_test.stl", "press-in colours: test piece");
let y = 0; for (const cell of [14, 22, 34]) { put(D.joined(D.print({ w: 2, d: 1, S: [1, 1], O: [0, 8], H: [0, 0] }, { cell, cup: true, marks: false, details: false }).pieces[0]), 0, y); y += cell + 5; }   // for a ball of 10, 16 and 25 mm
save("docs/print/cup_test.stl", "marble hole cups: test piece");
