-- The bubbles of a ball under water, US/EU: course 4 hole 4 (the hole is poked), aim 49, gauge about 56 with the pad; the ball comes to rest in the
-- water. Then LEN frames of waiting: how often each place X of the table of waits $85E87D (six bytes, 0-5) is read at $85E828, and the wait found there.
-- Places 6, 8 and 10 are past its end: they are code of the next routine.
MAXF = 40000
if FIX then poke("85E815:01") end   -- the places are then 0-5
local P = emu.memType.snesPrgRom
local hset, n, sum = false, {}, 0
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, 3, W) emu.writeWord(0x6A5C, 6, W) emu.writeWord(0x6A5E, 3, W) end end)
on(0x0C04C, function() print('shot: aim ' .. rw(0xD9B4) .. ', gauge ' .. rw(0x6B3A)) end)
on(0x2E828, function() local x = emu.getState()["cpu.x"] n[x] = (n[x] or 0) + 1 sum = sum + 1 end)
local function till(f) local function r() local b = f() if b then table.insert(q, 1, r) return b end return {} end q[#q + 1] = r end   -- f gives the buttons until it gives nothing
to_map1p() for i = 1, 3 do press({a=true}) wait(200) end wait(900)
local k = 0 till(function() k = k + 1 local a = (rw(0xD9B4) - 49) % 360 return a ~= 0 and (k % 4 > 0 and {} or a < 180 and {right=true} or {left=true}) or nil end)
press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) till(function() return rw(0x6B3A) ~= 55 and {} or nil end) press({a=true})
wait(900 + (LEN or 9000)) S('water')
at(function() for x = 0, 10 do if n[x] then print(string.format('place %d: %d frames, read %d of %d times%s', x, emu.read(0x2E87D + x, P), n[x], sum, x > 5 and ' PAST THE END' or '')) end end end)
