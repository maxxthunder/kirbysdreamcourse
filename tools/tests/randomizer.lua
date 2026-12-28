-- The title demos on a cart from docs/js/randomizer.js: left alone at the title, the game plays the four holes they were recorded on, not the shuffled ones, and each demo ends.
--   node tools/randomizer_check.mjs build Dream out.sfc
--   { echo 'REG="us"'; cat tools/emu/lib.lua tools/tests/new_hole.lua tools/tests/randomizer.lua; } > body.lua; python tools/emu/mesen_snes.py body.lua out.sfc outdir
-- Prints DEMO n index, the cart's hole number, and at its end END n index ball x y, $3798 (0 = the copy protection is quiet), the frames it took: the same lines as on the cart itself.
--   node tools/make_hole.mjs log outdir/log.txt "roms/Kirby's Dream Course (USA).sfc"     the layers the demos unpacked are the cart's
-- The shuffled holes: the same with route.lua in place of this file and ROUTES="..." ROUND=1 as `build` prints them, a course each, then
--   node tools/make_hole.mjs log outdir/log.txt out_flat.sfc     what was unpacked, and every stroke against the simulator
MAXF = DEMOF or 30000
local n, from, last, x, y = 0
emu.addEventCallback(function() local on = rw(0xC2) ~= 0
  if on and not from then n = n + 1 from = frame end
  if on and rw(0xABB2) ~= last then last = rw(0xABB2) print('DEMO ' .. n .. ' index ' .. rw(0x6A5A) * 8 + rw(0x6A5E) .. ', the cart\'s hole ' .. last) end
  if from and not on then print(string.format('END %d index %d ball %.2f %.2f protection %d after %d frames', n, last or -1, x, y, rw(0x3798), frame - from)) from = nil if n == 4 then emu.stop(0) end end
  x, y = rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536 end, emu.eventType.endFrame)
wait(MAXF)
