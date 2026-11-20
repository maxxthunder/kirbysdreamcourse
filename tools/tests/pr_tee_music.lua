-- Special Tee Shot (proto): logs every song load ($8480B4, A = song 0-14, jump table $8480C9) and every write to an APU
-- port through $8085E9 (A = port << 8 | value) with the frame, over the title, the attract demo (idle), then after a
-- reset: sign-in, SELECT CLASS, the Beginner hole 1 intro, play and one shot. CLASS / HOLE as in tee_holes.lua.
MAXF = 7000
local P = emu.memType.snesPrgRom
local function hook(addr, tag) local o = (addr >> 16 & 0x7F) * 0x8000 + (addr & 0x7FFF)
  emu.addMemoryCallback(function() local s = emu.getState()
    print(string.format('%s f %d A %04X from %02X', tag, frame, s['cpu.a'], s['cpu.k'])) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
hook(0x8480B4, 'SONG') hook(0x8085E9, 'PORT')
local done = false
emu.addMemoryCallback(function() if not done then done = true if HOLE then emu.writeWord(0x9E0D, HOLE - 1, W) end
  if CLASS then emu.writeWord(0x9E07, CLASS, W) end end end, emu.callbackType.exec, 0x7DB2, 0x7DB2, emu.cpuType.snes, P)
wait(1500) S('demo')
at(function() print('RESET f', frame) emu.reset() end)
to_tee_member() S('class') press({a=true}) wait(220) S('intro') press({a=true}) wait(220) press({a=true}) wait(420) S('tee')
for i = 1, 6 do press({a=true}) wait(30) end wait(600) S('after')
