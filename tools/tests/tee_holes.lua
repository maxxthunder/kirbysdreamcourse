-- Special Tee Shot (proto): the hole intro for hole HOLE (1-10, default 9) of the Beginner class, by setting the
-- hole counter $9E0D when the game looks it up ($80FDB2). Shows the hole's internal name (MAP0A for hole 9).
-- CLASS (0-7, $9E07, written at the same moment) picks another class list: 2 Pro, 3 Master, 4-7 the extra classes.
-- POKE patches ROM bytes first, e.g. POKE="8484D7:DB" gives class 6 (Extra.3) the overview tiles of classes 0, 1, 4, 5.
MAXF = 8000
if POKE then poke(POKE) end
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x9E0D, (HOLE or 9) - 1, W)
  if CLASS then emu.writeWord(0x9E07, CLASS, W) end end end,
  emu.callbackType.exec, 0x7DB2, 0x7DB2, emu.cpuType.snes, emu.memType.snesPrgRom)
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) S('intro')
wait(300) S('hole') press({a=true}) wait(200) S('hole2') wait(700) S('hole3') press({a=true}) wait(400) S('hole4')
at(function() print('class', rw(0x9E07), 'hole', rw(0x9E1F)) end)
