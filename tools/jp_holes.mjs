// Puts Kirby Bowl's own holes in unused slots of a copy of the US cart, for the simulator's tools: node tools/jp_holes.mjs out.sfc
// Slots 200-210 = the test courses 180-183 and 185-191, 211-215 = the five 2P holes with their older enemies (kdc_play.md), 216-220 = the same as they are now.
// Then e.g. ROM=out.sfc node tools/fewest_shots.mjs 200-220. (Both carts have the same ball constants and terrain; the copy only runs in the simulator.)
import fs from "fs";
import { fileURLToPath } from "url";
const at = p => fileURLToPath(new URL("../" + p, import.meta.url)), us = fs.readFileSync(at("roms/Kirby's Dream Course (USA).sfc")), jp = fs.readFileSync(at("roms/Kirby Bowl (Japan).sfc"));
const out = Buffer.concat([us, jp]), o = a => (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF);
const list = [180, 181, 182, 183, 185, 186, 187, 188, 189, 190, 191].map(i => [i, i]).concat([[131, 233], [146, 238], [150, 228], [153, 229], [155, 230]], [131, 146, 150, 153, 155].map(i => [i, i]));   // hole, its object layer
list.forEach(([hole, objects], k) => { for (let l = 0; l < 11; l++) {
  const p = o(0x8AA670 + l * 0x300 + (l === 2 ? objects : hole) * 3), f = us.length + o(jp.readUIntLE(p, 3));
  out.writeUIntLE((f >> 15) << 16 | f & 0x7FFF | 0x8000, o(0x88A770 + l * 0x300 + (200 + k) * 3), 3); } });
fs.writeFileSync(process.argv[2], out);
