-- GIF frames: Special Tee Shot (proto)'s hidden SUPER ball. As ph_c855.lua: $EA5F forced to 1 so the hole-start shot
-- menu opens, and POKE (default "83E94F:00") starts it on SELECT BALL; DOWN (default 1) presses of Down pick SUPER,
-- A, A close the menu, then the ph_trace.lua tee shot (A mashed until $C875 = 1, A, POW frames of gauge, A).
-- Frames f<frame>.png every EVERY (default 3) frames from the menu on; event frames and $C855 are printed.
MAXF = 8000
poke(POKE or "83E94F:00")
local P = emu.memType.snesPrgRom
local forced = false
emu.addMemoryCallback(function() if not forced then forced = true emu.writeWord(0xEA5F, 1, W) end end,
  emu.callbackType.exec, 0x1E832, 0x1E832, emu.cpuType.snes, P)
local rec = false
emu.addEventCallback(function() if rec and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end end, emu.eventType.endFrame)
local function ev(t) at(function() print(t, frame, 'C855', rw(0xC855)) end) end
local function mash() if rw(0xC875) == 1 then return {} end
  for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(400)
at(function() rec = true end) wait(60) ev('menu')
for i = 1, (DOWN or 1) do press({down=true}) wait(30) end ev('picked') press({a=true}) wait(40) press({a=true}) wait(200)
ev('aim') q[#q+1] = mash wait(30) press({a=true}) wait(POW or 40) ev('shot') press({a=true}) wait(LEN or 600) ev('end')
