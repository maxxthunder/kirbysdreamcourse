-- Course intro scripts in bank $86 (object $C5, per course from $8693B0; its helper object $C6 per course from
-- $86BBEA): a one-player game on course COURSE (0-based) hole 1, set as in pr_hole.lua. Prints the first frame each
-- watched address ran; from the first run of ARM (default $86A334, the from-behind frames' first graphics list load)
-- the screen is shot every 3 frames, 16 times.
MAXF = 4000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x6A5A, COURSE or 0, W) emu.writeWord(0x6A5E, 0, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, P)
-- the intro picks its script before the hole index is first worked out: set the course again where it reads it
emu.addMemoryCallback(function() emu.writeWord(0x6A5A, COURSE or 0, W) end, emu.callbackType.exec, off(0x8693A3), off(0x8693A3), emu.cpuType.snes, P)
local W8 = {0x869340, 0x8693AD, 0x86A2EA, 0x86A334, 0x86A3B8, 0x869DEF, 0x86A0C2, 0x86BBD9, 0x86A1B4, 0x86BE13, 0x86DF13, 0x86E40D}
for _, a in ipairs(W8) do watch(a) end
local ARMA = ARM or 0x86A334
local armed, n = nil, 0
emu.addMemoryCallback(function() armed = armed or frame end, emu.callbackType.exec, off(ARMA), off(ARMA), emu.cpuType.snes, P)
emu.addEventCallback(function()
  if armed and n < 16 and (frame - armed) % 3 == 0 then n = n + 1 shot(string.format('c%d_%02d', COURSE or 0, n)) end
end, emu.eventType.startFrame)
to_game1p() wait(900)
at(function()
  print('course', rw(0x6A5A), 'hole', rw(0x6A5E))
  for _, a in ipairs(W8) do print(string.format('%06X hits %d first %s', a, hits[a], tostring(first[a]))) end
end)
