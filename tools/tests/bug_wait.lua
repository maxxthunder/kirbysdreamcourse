-- How long Kirby may stand in the King Dedede fight, US/EU: the fight is reached as in dedede.lua, then nothing is pressed
-- (AIM=1: Right is held). Prints each start of a wait
-- ($87E797) and each time an attack ends it ($87E7AA in the pick, $81A948 while aiming), with who hit ($ED55/$ED57), lives and Kirby's place.
MAXF = 60000
local P = emu.memType.snesPrgRom
local function on(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local t0 = 0
local function where() return string.format('ball %.2f %.2f lives %d health %d', rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536, rw(0xD7F4), rw(0xED2D)) end
on(0x87E797, function() t0 = frame print('wait starts', frame, where()) end)
for _, a in ipairs({0x87E7AA, 0x81A948}) do on(a, function() print(string.format('  hit after %d frames (%06X) by %d/%d/%d ', frame - t0, a, rw(0xED55), rw(0xED57), rw(0xED0B)), where()) shot('hit' .. frame) end) end
local lost on(0x87E83F, function() if not lost then lost = true print('  fight lost', frame) end end)
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(700) at(function() emu.writeWord(0xD7F4, 9, W) end) wait(200) S('fight') at(function() print('fight on screen', frame) end)
-- MOVE = {turn frames, gauge frames}: a soft ground shot first, so Kirby waits somewhere else
if MOVE then press({right=true}, MOVE[1]) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(MOVE[2]) press({a=true}) wait(300) S('moved') at(function() print('moved', frame, where()) end) end
if EVERY then for i = 1, 40 do wait(100) at(function() print(frame, where(), string.format('dedede y %.2f z %.3f floor %.3f', rw(0xED35) + rw(0xED33) / 65536, rw(0xED39) + rw(0xED37) / 65536, rw(0xDA08) + rw(0xDA06) / 65536)) end) if i % 4 == 0 then S('w' .. i) end end end
if AIM then press({right=true}, LEN or 6000) else wait(LEN or 6000) end S('end')
