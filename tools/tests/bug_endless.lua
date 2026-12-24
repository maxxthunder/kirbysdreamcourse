-- The shot that never ends, all three carts: course 4 hole 4 (index 27), aim 79, gauge 59, no spin, a ground shot (found with
-- the shot simulator). The ball ends up bouncing off one Gordo for good. Aim and gauge are poked as in bs_trace.lua; the
-- rest is the game's own. Prints ball, tomatoes, lives and the physics' run count every EVERY frames for LEN frames, then
-- presses Start (does the pause menu still open?), then L + R + Select + Start, and takes pictures. AIM/GAUGE/SIDE pick another shot;
-- on the Japanese cart HOLE picks another table index (185, 190, 191: test courses with a hole in one). 'in cup' = it dropped.
MAXF = 400000
local P = emu.memType.snesPrgRom
local J = REG == 'jp' and 2 or 0
if REG == 'jp' then   -- course 4 hole 4 in place of course 1 hole 1, as in co_hole.lua
  for t = 0, 10 do local a = 0xA * 0x8000 + 0x2670 + t * 0x300 for i = 0, 2 do emu.write(a + i, emu.read(a + 3 * (HOLE or 27) + i, P), P) end end end
local hset, aiming, armed, runs = false, false, false, 0
emu.addMemoryCallback(function() if not hset and J == 0 then hset = true emu.writeWord(0x6A5A, 3, W) emu.writeWord(0x6A5E, 3, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, P)
emu.addMemoryCallback(function() if armed then armed = false emu.writeWord(0xD9B4 + J, AIM or 79, W) emu.writeWord(0x6B3A + J, GAUGE or 59, W)
  emu.writeWord(0x6B50 + J, SIDE or 6, W) emu.writeWord(0x6B52 + J, 6, W) end end, emu.callbackType.exec, J == 0 and 0x0C04C or 0x0C90A, J == 0 and 0x0C04C or 0x0C90A, emu.cpuType.snes, P)
emu.addMemoryCallback(function() runs = runs + 1 end, emu.callbackType.exec, 0x0801C, 0x0801C, emu.cpuType.snes, P)
local function say(t) print(string.format('%6d runs %6d ball %.2f %.2f %.2f tomatoes %d lives %d shot %d in cup %d', t, runs, rw(0xD9F2 + J) + rw(0xD9F0 + J) / 65536,
  rw(0xD9F6 + J) + rw(0xD9F4 + J) / 65536, rw(0xD9FA + J) + rw(0xD9F8 + J) / 65536, rw(0xD7F0 + J), rw(0xD7F4 + J), rw(0xD82A + J), rw(0xDA4A + J))) end
to_map1p() for i = 1, 3 do press({a=true}) wait(200) end wait(900)
at(function() armed = true runs = 0 end)
press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) press({a=true}) wait(60)
local n, e = LEN or 30000, EVERY or 2000
for t = 1, n // e do wait(e) at(function() say(t * e) end) end
for i = 1, GIF or 0 do wait(4) S(string.format('g%03d', i * 4)) end
S('late') press({start=true}) wait(60) S('pause1') press({a=true}) wait(300) S('pause2') at(function() say(-1) end)
press({l=true, r=true, select=true, start=true}, 30) wait(400) S('reset') at(function() say(-2) end)   -- the soft reset gets out
