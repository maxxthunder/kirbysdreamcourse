// Abilities for docs/js/ballsim.js, by running the cart's own code on the simulator's memory (tools/cpu65816.mjs): $82CDBB each
// frame and $82C875 on the frame B is pressed. withAbilities(sim, rom) returns { press, used }: set press to the pass B goes down in (0 = never)
// before each launch(); used turns true when that B did something. Enemies hit then give their ability ($82B6EB), and B uses it once a stroke or pickup.
// Not covered: UFO and Tornado's steering, what the ability's own objects do (freezing, the spark field) and terrain the port refuses.
import { cpu } from "./cpu65816.mjs";
export function withAbilities(sim, rom) {
  const m = sim.ram, c = cpu(rom, m), w = a => m[a] | m[a + 1] << 8, h = { press: 0, used: false };
  let left = 0;       // Hi-Jump lasts until Kirby's animation at the top ($87A8ED on, six pictures of six frames) clears $D762
  sim.ability = {
    frame() { if (!w(0xD9C6)) return;
      if (w(0xD9C8) !== 8) left = 0; else if (left) { if (!--left) m[0xD762] = m[0xD763] = 0; } else if (w(0xD9D8) < 0x200 && w(0xD762)) left = 37;
      c.call(0x82CDBB); },
    button(pass) { if (pass !== h.press) return;
      left = 0; m[0x6C] |= 0x80; const was = w(0xD9CA); c.call(0x82C875); m[0x6C] &= 0x7F; if (w(0xD9CA) !== was) h.used = true; },
  };
  return h;
}
// numbers from 0 to k - 1 that come out the same for the same seed (mulberry32), for the shot searches
export function random(a) { return k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; }; }
