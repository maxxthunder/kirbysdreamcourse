-- Special Tee Shot (proto): the uncalled graphics viewer at $858000. Nothing calls it, so once the title is up the
-- interrupt handler's return address on the stack is rewritten to $85:8000 (16-bit A and X/Y), and the return from
-- that interrupt lands in the viewer with the title's display still set up.
-- Controller 1: Up/Down page through the graphics, Left/Right change the palette.
MAXF = 3000
watch(0x858048)
local n, WR = 0, emu.memType.snesWorkRam
emu.addMemoryCallback(function()
  n = n + 1 if n ~= 650 then return end
  local sp = emu.getState()["cpu.sp"]
  emu.write(sp + 1, emu.read(sp + 1, WR) & 0xCF, WR)
  emu.write(sp + 2, 0x00, WR) emu.write(sp + 3, 0x80, WR) emu.write(sp + 4, 0x85, WR)
end, emu.callbackType.exec, 0x0185, 0x0185, emu.cpuType.snes, emu.memType.snesPrgRom)
wait(640) S('title') wait(80) S('v0') at(function() print('viewer loop', hits[0x858048]) end)
for k, b in ipairs({'up', 'up', 'up', 'right', 'right', 'down', 'down', 'down', 'down'}) do press({[b]=true}) wait(40) S('v' .. k) end
