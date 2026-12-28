-- Film frames: a reset on a DEMO PLAY caption makes later resets dangerous (bug_menu_reset.lua, which also has the file wiped in a save), US/EU, with
-- buttons only and nothing written. One savestate on the caption, then twice (as shipped, then with 808334:9C 808335:08 = the reset clears $0008):
-- L + R + Start + Select on the caption, a 1P game, every life lost, and the reset again D frames after the GAME OVER song begins to load (0-6).
-- Judged 400 frames on: resets seen, title reached, where the CPU is ($80B6B4-$80B728 = waiting for the sound chip for good).
-- Frames a<n>/b<n> from just before the caption reset, al/bl from the last tomato to the song (length printed), ag/bg from the song on, for D = 2.
MAXF = 200000
local P = emu.memType.snesPrgRom
local function on(a, f) a = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, a, a, emu.cpuType.snes, P) end
local cap, song, resets, booted, rec, t0, n, out = nil, nil, 0, 0, nil, 0, nil, false
on(0x808331, function() resets = resets + 1 booted = 0 end) on(0x81C365, function() booted = booted + 1 end)
on(0x83D90F, function() if song == 'wait' then song = emu.createSavestate() rec = nil print('  last tomato to song: ' .. frame - t0) end end)
emu.addEventCallback(function()
  if song == 'wait' then local z = rw(0xD7F0) == 0 if z ~= out then out = z rec = z and n .. 'l' or nil t0 = frame end end
  if rec and (frame - t0) % 4 == 0 then shot(string.format('%s%05d', rec, frame - t0)) end end, emu.eventType.endFrame)
local function film(r) at(function() rec = r t0 = frame end) end
local function loop(f) local k = 0 local function g() k = k + 1 local b = f(k) if b then table.insert(q, 1, g) return b end return {} end q[#q + 1] = g end
local function reset(early) for i = 1, early or 0 do q[#q + 1] = {l=true, r=true} end for i = 1, 4 do q[#q + 1] = {l=true, r=true, start=true, select=true} end end
to_map1p() wait(100) reset() wait(400)
press({start=true}) wait(100) for i = 1, 2 do press({down=true}) wait(20) end press({a=true}) wait(250) press({a=true})
loop(function() return rd(8) == 0 and {} or nil end) wait(60) at(function() in_cpu(function() cap = emu.createSavestate() end) end) wait(3)
for _, v in ipairs({{'a', '808334:8D 808335:0A'}, {'b', '808334:9C 808335:08'}}) do
  at(function() n = v[1] print(n) poke(v[2]) resets = 0 song = nil in_cpu(function() emu.loadSavestate(cap) end) end) wait(5)
  film(v[1]) wait(60) reset(3) wait(400) at(function() rec = nil print('  after the reset on the caption: $0008 = ' .. rd(8) .. ', resets ' .. resets) end)
  press({start=true}) wait(200) for i = 1, 3 do press({a=true}) wait(250) end wait(100) for i = 1, 3 do press({a=true}) wait(250) end at(function() song = 'wait' end)
  loop(function(k) if song ~= 'wait' or k > 40000 then return nil end return k % 100 < 4 and {a=true} or {} end)
  for d = 0, 6 do at(function() resets = 0 booted = 0 in_cpu(function() emu.loadSavestate(song) end) end) if d == 2 then film(v[1] .. 'g') end wait(d) reset() wait(400)
    at(function() rec = nil local s = emu.getState() print(string.format('  reset %d frames into the song: resets %d, title %s, CPU at %02X%04X', d, resets, tostring(booted > 0), s['cpu.k'], s['cpu.pc'])) end) end
end
