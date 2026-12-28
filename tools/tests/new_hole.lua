-- New holes on the real game: the three of tools/make_hole.mjs (or others) as course 1 holes 1-3, then the cart's own hole 4, played from a blank save the way
-- a player gets to them. Goes in front of route.lua, which plays the strokes:
--   node tools/make_hole.mjs new3.sfc 0:flat 1:slopes 2:warp
--   { echo 'REG="us"'; cat tools/emu/lib.lua tools/tests/new_hole.lua tools/tests/route.lua; } > body.lua; python tools/emu/mesen_snes.py body.lua new3.sfc outdir
--   node tools/make_hole.mjs log outdir/log.txt new3.sfc     compares: what the cart unpacked with the ROM's layers, every stroke with the simulator
-- SLOTS = "a b ...": only load these slots, one after the other, no strokes (their index is poked as in route.lua); HANG = ROM offset of a loop to report.
-- ROUTES = other strokes, with ROUND = false when they do not make a round (each route then loads its own hole).
-- Prints MEM slot layer hex (0 = header, $8B90), PROT ($3798), REST slot strokes x y enemies, READ (what read the new banks), PLACES slot n (of the 64 for moving
-- things, each new peak past 20: at 64 the game hangs in $80DFE4) and pictures s<slot>_<k> every 90 frames from the load (PICS = how many, 12).
ROUTES = ROUTES or "0 236:36:6:6:0/347:57:4:6:0;1 135:57:6:6:0/14:60:3:6:0/43:32:11:6:0;2 351:51:6:6:1/136:61:6:6:0/50:55:6:6:0/152:30:6:6:1;3 191:62:9:6:0/90:21:6:6:0"
if ROUND == nil then ROUND = 1 end
local P = emu.memType.snesPrgRom
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function slot() return rw(0x6A5A) * 8 + rw(0x6A5E) end
local function mem(t, a, n) local b = {} for i = a, a + n - 1 do b[#b + 1] = string.format('%02x', rd(i)) end print('MEM ' .. slot() .. ' ' .. t .. ' ' .. table.concat(b)) end
local reads, by, top = 0, {}, 0
emu.addMemoryCallback(function(a) local s = emu.getState() reads = reads + 1 if a > top then top = a end by[s['cpu.k'] << 16 | s['cpu.pc']] = true end, emu.callbackType.read, 0x100000, 0x1FFFFF, emu.cpuType.snes, P)
-- the ball where the game keeps it for the next stroke ($D9F0, which route.lua prints, holds the aiming guide's end by then) and the enemies not yet hit
local strokes = 0
on(0x0C04C, function() local n, i = 0, 0   -- a launch: strokes so far on this hole and where they left the ball
  while i < 32 and rw(0x69DE + i) < 0x8000 do if rw(0x539C + rw(0xB4F8 + rw(0x69DE + i))) == 2 then n = n + 1 end i = i + 2 end
  print(string.format('REST %d %d %.2f %.2f %d', slot(), strokes, rw(0xD8AE) + rw(0xD8AA) / 65536, rw(0xD8B6) + rw(0xD8B2) / 65536, n)) strokes = strokes + 1 end)
local full = {}
on(0x05FE2, function() local s, n = slot(), rw(0x6820) + rw(0x681C) if n > (full[s] or 20) then full[s] = n print('PLACES ' .. s .. ' ' .. n) end end)
local since, n = nil, 0
on(0x13270, function() for t, a in pairs({[0] = 0x8B90, 0x6B90, 0x8390, 0x7390, 0x7B90, [10] = 0xA3B2}) do mem(t, a, t == 0 and 32 or 0x800) end end)
on(0x131C9, function() for t, a in pairs({[5] = 0x93B0, [6] = 0x9BB0, [7] = 0x8BB0, [8] = 0x13000, [9] = 0x19800}) do mem(t, a, t > 7 and 0x6800 or 0x800) end
  local l = {} for pc in pairs(by) do l[#l + 1] = string.format('%06X', pc) end table.sort(l)
  print('PROT ' .. slot() .. ' ' .. rw(0x3798)) print(string.format('READ %d bytes up to %X by %s', reads, top, table.concat(l, ' '))) reads, by, top = 0, {}, 0 since = 0 n = 0 strokes = 0 end)
emu.addEventCallback(function() if since then since = since + 1 if since % 90 == 0 and n < (PICS or 12) then shot('s' .. slot() .. '_' .. n) n = n + 1 end end end, emu.eventType.endFrame)
if HANG then local k = 0 on(HANG, function() k = k + 1 if k == 1000 then print(string.format('HANG at %X in slot %d', HANG, slot())) emu.stop(2) end end) end
if SLOTS then
  MAXF = 100000 ROUTES = "" local cur, st
  on(0x130A4, function() if cur then emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5C, cur // 8 * 2, W) emu.writeWord(0x6A5E, cur % 8, W) end end)
  to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for s in SLOTS:gmatch("%d+") do at(function() cur = tonumber(s) in_cpu(function() emu.loadSavestate(st) end) end) wait(3) for i = 1, 3 do press({a=true}) wait(200) end wait(700) end
end
