local P = emu.memType.snesPrgRom
for a, v in pairs({[0x80EDF6]=0x41, [0x80EDF7]=0xE1}) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end
watch(0x88E141) watch(0x80EDF5)
MIRROR = true to_2p()
for i = 1, 6 do press({a=true}) wait(170) S('s'..i) at(function() print(i, 'call', hits[0x80EDF5], 'mapsel', hits[0x88E141]) end) end
