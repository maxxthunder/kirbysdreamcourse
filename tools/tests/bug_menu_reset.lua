-- A reset on a DEMO PLAY caption leaves a switch on, US/EU. The caption box ($82F7EE) sets $0008 so that the pads are read while the game is busy,
-- and L + R + Start + Select there skips the line that clears it ($82F899). From then on the same reset also works in frames
-- where the game is still at work: half way through sending a song (the sound chip then never answers: a black screen for good) or
-- writing the save (the sum no longer fits and the file is wiped). Only buttons are used up to the savestates: the GAME OVER song
-- and the end of a hole. Each is then tried with the reset pressed D frames later, with the switch as the caption left it and, where that goes wrong,
-- with it off. At the end of the hole $6A62 is set to 1, so that it counts as the course's last. FIX=1: the reset clears the switch.
MAXF = 200000
local P, SR = emu.memType.snesPrgRom, emu.memType.snesSaveRam
local function on(a, f) a = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, a, a, emu.cpuType.snes, P) end
local function pc() local s = emu.getState() return (s['cpu.k'] << 16) + s['cpu.pc'] end
local function reset(n) for i = 1, n or 3 do q[#q + 1] = {l=true, r=true, start=true, select=true} end end
local function until_(f) local function g() if not f() then table.insert(q, 1, g) end return {} end q[#q + 1] = g end
local resets, booted, st, t = 0, 0, {}, {}
on(0x808331, function() resets = resets + 1 booted = 0 end) on(0x81C365, function() booted = booted + 1 end)
-- when the pieces that must not be cut run: frame and line of the picture
for n, a in pairs({song = 0x83D90F, song_end = 0x83D913, hole = 0x81C65B, medal = 0x81C6AE, hole_end = 0x81C734}) do
  on(a, function() if not t[n] then t[n] = frame .. '/' .. emu.getState()['ppu.scanline'] st[n] = emu.createSavestate() end end) end
local function try(name, d, sw, judge, f)
  local t0
  at(function() in_cpu(function() emu.loadSavestate(st[name]) if sw == 0 then emu.writeWord(8, 0, W) end if name == 'hole' then emu.writeWord(0x6A62, 1, W) end resets, booted, t0 = 0, 0, frame end) end) wait(d)
  reset() until_(function() return t0 and (booted > 0 or frame - t0 > 400) end) wait(5)
  at(function() f(resets > 0 and judge()) end) end
local function sweep(name, lo, hi, judge) local bad, ok = {}, {}
  for d = lo, hi do at(function() if not st[name] then return end local rest = q q = {}
    try(name, d, 1, judge, function(b) if not b then return end bad[#bad + 1] = d if #bad == 1 then shot(name .. '_bad') end
      local r2 = q q = {} try(name, d, 0, judge, function(c) if not c then ok[#ok + 1] = d end end) for _, x in ipairs(r2) do q[#q + 1] = x end end)
    for _, x in ipairs(rest) do q[#q + 1] = x end end) end
  at(function() print(name .. ': tried ' .. lo .. '-' .. hi .. ', wrong at ' .. table.concat(bad, ' ') .. '; same frames fine with $0008 = 0: ' .. table.concat(ok, ' ')) end) end
if FIX then poke('808334:9C,808335:08') end
to_map1p() wait(100) reset() wait(400)
press({start=true}) wait(100) for i = 1, 2 do press({down=true}) wait(20) end press({a=true}) wait(250) press({a=true})
until_(function() return rd(8) > 0 end) wait(20) S('caption')
for i = 1, 5 do q[#q + 1] = {l=true, r=true, start=true} end reset() wait(400)
at(function() print('after the reset on the caption: $0008 =', rd(8), 'resets', resets) end) S('title')
press({start=true}) wait(100) for i = 1, 3 do press({a=true}) wait(250) end wait(100) press({a=true}) wait(200) press({a=true}) wait(300) press({a=true}) wait(300)
for i = 1, 40 do for _, w in ipairs({70, 70, 2, 420}) do at(function() if not t.song then for k = 1, 4 do table.insert(q, 1, {a=true}) end for k = 1, w do table.insert(q, 5, {}) end end end) end end
wait(60) S('over')
local function hung() local p = pc() return booted == 0 and p >= 0x80B6B4 and p < 0x80B729 end
local function wiped() return emu.readWord(0x10, SR) == 0x9999 end
sweep('song', 0, 6, hung) sweep('hole', 0, 9, wiped)
-- the wiped file once more: the members list has nobody and goes straight to NAME ENTRY
try('hole', 0, 1, wiped, function() end) wait(400) press({start=true}) wait(100) for i = 1, 3 do press({a=true}) wait(250) end S('after_wipe')
at(function() for n, v in pairs(t) do print(n, 'at frame/line', v) end end)
