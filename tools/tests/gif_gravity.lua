-- GIF frames: the same fly shot (as gg_phys.lua, FLY=1, PW frames of gauge) on the plain US cart and with low gravity
-- (80DB6D:E0, or GRAV). From a savestate on the course map each run is poked before the hole starts. Frames
-- a<n>.png (plain) and b<n>.png (patched), n = frames since the power gauge was stopped, every EVERY (default 3), for LEN.
MAXF = 20000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function patch(s) local old = {} for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16)
  old[#old+1] = string.format("%06X:%02X", a, emu.read(off(a), P)) emu.write(off(a), tonumber(v, 16), P) end return table.concat(old, ",") end
local st, undo, t0, pre
emu.addEventCallback(function() if t0 and frame - t0 <= (LEN or 420) and (frame - t0) % (EVERY or 3) == 0 then
  shot(string.format('%s%04d', pre, frame - t0)) end end, emu.eventType.endFrame)
to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for i, v in ipairs({"", GRAV or "80DB6D:E0"}) do
  at(function() t0 = nil in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() undo = patch(v) end)
  for k = 1, 3 do press({a=true}) wait(200) end wait(300)
  press({up=true}, 4) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(PW or 30)
  at(function() pre = i == 1 and 'a' or 'b' t0 = frame print(pre, 'gauge stopped', frame) end) press({a=true}) wait((LEN or 420) + 10)
  at(function() t0 = nil patch(undo) end)
end
