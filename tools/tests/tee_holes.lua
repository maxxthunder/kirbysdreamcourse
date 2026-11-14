-- Special Tee Shot (proto): the hole intro for hole HOLE (1-10, default 9) of the Beginner class, by setting the
-- hole counter $9E0D when the game looks it up ($80FDB2). Shows the hole's internal name (MAP0A for hole 9).
MAXF = 6000
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x9E0D, (HOLE or 9) - 1, W) end end,
  emu.callbackType.exec, 0x7DB2, 0x7DB2, emu.cpuType.snes, emu.memType.snesPrgRom)
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) S('intro')
wait(300) S('hole') press({a=true}) wait(200) S('hole2')
at(function() print('hole', rw(0x9E1F)) end)
