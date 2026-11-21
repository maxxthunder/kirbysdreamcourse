-- Tomato changes in real shots, US/EU: clear.lua's first two shots on course 1 hole 1 (they knock out the enemies).
-- Logs each call of the queue routines $83ABAD (one more) and $83ABC5 (one less) with the JSL's return address,
-- and the tomato count $D7F0 at each.
MAXF = 6000
local P = emu.memType.snesPrgRom
local function on(addr, name) local o = (addr >> 16 & 0x7F) * 0x8000 + (addr & 0x7FFF)
  emu.addMemoryCallback(function() local s = emu.getState() local sp = s['cpu.sp'] local m = emu.memType.snesMemory
    local ret = emu.read(sp + 1, m) | emu.read(sp + 2, m) << 8 | emu.read(sp + 3, m) << 16
    print(frame, name, string.format('from %06X', ret - 2), 'tomatoes', rw(0xD7F0)) end,
    emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x83ABAD, 'tomato +1') on(0x83ABC5, 'tomato -1')
to_game1p() wait(200)
for h = 1, 2 do at(function() print(frame, 'shot', h, 'tomatoes', rw(0xD7F0)) end) shoot(h * 3) wait(700) end
at(function() print(frame, 'end tomatoes', rw(0xD7F0)) end)
