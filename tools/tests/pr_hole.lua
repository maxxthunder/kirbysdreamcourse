-- Kirby's Dream Course: a one-player game that loads course COURSE (0-based, default 0), hole HOLE (0-based) instead of
-- 1-1, by setting $6A5A / $6A5E the first time the hole index is worked out ($82B0A4). Shots every 100 frames from the
-- first tee on, for side-by-side pictures.
MAXF = 6000
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x6A5A, COURSE or 0, W) emu.writeWord(0x6A5E, HOLE or 0, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, emu.memType.snesPrgRom)
to_game1p()
for i = 1, 12 do wait(100) S(string.format('h%02d', i)) end
at(function() print('course', rw(0x6A5A), 'hole', rw(0x6A5E)) end)
