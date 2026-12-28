-- COURSE SELECT in the pause menu takes the lives won away, US/EU. Pad input only (aim, spin and gauge are read from RAM to know when to press):
-- a new member holes out in one on course 1 holes 1-3, a life each, then picks COURSE SELECT at the fourth tee. $80C0A1 puts back the lives
-- "kept" in $D7F8, but only a new game ($80C05B) ever writes that word: 2. WRITES: every store to $D7F8 the run made.
-- NOP = 1: the fix, the store at $80C0A4 left out.
MAXF = 40000
if NOP then poke("80C0A4:EA,80C0A5:EA,80C0A6:EA") end
local writes = {}
emu.addMemoryCallback(function() writes[#writes + 1] = string.format('%02X%04X', emu.getState()["cpu.k"], emu.getState()["cpu.pc"]) end, emu.callbackType.write, 0xD7F8, 0xD7F8, emu.cpuType.snes, W)
local function say(t) at(function() print(string.format('%s: lives %d, kept $D7F8 %d, shots %d', t, rw(0xD7F4), rw(0xD7F8), rw(0xD82A) - 1)) end) end
-- f(n) gives the buttons of the n-th frame, nil = done
local function loop(f) local n = 0 local function g() n = n + 1 local b = f(n) if b then table.insert(q, 1, g) return b end return {} end q[#q + 1] = g end
local function tap(a, m) loop(function(n) local d = (m - rw(a)) % 360 if d == 0 or n > 2500 then return nil end return n % 6 > 1 and {} or d < 180 and {left=true} or {right=true} end) end
to_game1p() wait(300) say('first tee')
for h, t in ipairs({{90, 47}, {218, 38}, {142, 58, 0}}) do   -- aim, power, top spin of a fly shot
  if t[3] then press({up=true}, 4) end
  tap(0xD9B4, t[1]) wait(6) press({a=true}) wait(70)
  if t[3] then local was loop(function(n) local s, p = rw(0x6B52), was was = s if s == t[3] and p ~= s and p or n > 900 then return nil end return {} end) end
  press({a=true}) loop(function(n) if rw(0x6B3A) == t[2] - 1 and n > 4 or n > 400 then return nil end return {} end) press({a=true})
  wait(300) loop(function(n) if rw(0x6A5E) == h or n > 4000 then return nil end return n % 100 < 4 and {a=true} or {} end) wait(500) say('tee of hole ' .. h + 1)
end
S('before') press({start=true}) wait(40) press({down=true}) wait(20) S('pause') press({a=true}) wait(500) say('COURSE SELECT') S('map')
for i = 1, 2 do press({a=true}) wait(200) end wait(500) say('course begun again') S('again')
at(function() print('writes to $D7F8: ' .. table.concat(writes, ' ')) end)
