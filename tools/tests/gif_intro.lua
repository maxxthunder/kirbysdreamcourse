-- GIF frames: a course intro (course COURSE, 0-based, default 2 = course 3: Kirby seen from behind), set as in
-- ps_p86.lua. From the course map, A once, then hands off; frames f<frame>.png every EVERY (default 3) frames from
-- the first run of $86A334 (the from-behind frames' first graphics list) for LEN frames.
MAXF = 6000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x6A5A, COURSE or 2, W) emu.writeWord(0x6A5E, 0, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, P)
emu.addMemoryCallback(function() emu.writeWord(0x6A5A, COURSE or 2, W) end, emu.callbackType.exec, off(0x8693A3), off(0x8693A3), emu.cpuType.snes, P)
local armed
emu.addMemoryCallback(function() if not armed then armed = frame print('armed at', frame) end end, emu.callbackType.exec, off(ARM or 0x86A334), off(ARM or 0x86A334), emu.cpuType.snes, P)
emu.addEventCallback(function() if armed and frame - armed < (LEN or 900) and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end end, emu.eventType.endFrame)
to_map1p() for i = 1, (PRESSES or 1) do press({a=true}) wait(200) end wait(1400)
