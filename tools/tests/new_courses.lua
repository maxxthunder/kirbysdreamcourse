-- One of the new courses (patches/kdc_new_courses.ips) as a round on the real game, from a blank save: every stored route from the first tee on, up to the medal,
-- the score card and the map. Goes after new_hole.lua, which compares the memory, and route.lua, which plays the strokes:
--   node tools/courses.mjs build new.sfc
--   { echo "REG='us' PICS=1 ROUTES='$(node tools/courses.mjs routes 3)'"; cat tools/emu/lib.lua tools/tests/new_hole.lua tools/tests/route.lua tools/tests/new_courses.lua; } > body.lua
--   python tools/emu/mesen_snes.py body.lua new.sfc outdir; node tools/make_hole.mjs log outdir/log.txt new.sfc
-- Pictures: menu (the title menu), t<slot> (the tee), r<slot>_<n> (where stroke n left the ball), c<slot> (the ball in the cup), end_<n> (what comes after the last hole).
-- Prints CARD with $3798 (0 = the copy protection is quiet), the course the save has open now and its medal. The title demos on this cart: randomizer.lua in place of the last two.
local todo, was = nil, false
on = function(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, emu.memType.snesPrgRom) end
local n, at_hole = 0, -1
on(0x0C04C, function() local s = rw(0x6A5A) * 8 + rw(0x6A5E) if s ~= at_hole then at_hole = s n = 0 end todo = n == 0 and 't' .. s or 'r' .. s .. '_' .. n n = n + 1 end)
emu.addEventCallback(function()
  if frame == (BOOT or 600) + 150 then todo = 'menu' end
  local cup = rw(0xDA4A) ~= 0 if cup and not was then todo = 'c' .. at_hole end was = cup
  if todo then shot(todo) todo = nil end end, emu.eventType.endFrame)
for i = 0, 27 do wait(110) S('end_' .. i) if i % 3 == 2 then press({a=true}) end end
at(function() local b = emu.memType.snesSaveRam print(string.format('CARD protection %d, course open %d, medal %d', rw(0x3798), emu.readWord(0x10, b) + 1, emu.readWord(0x21A + 4 * (at_hole // 8), b) & 3)) end)
