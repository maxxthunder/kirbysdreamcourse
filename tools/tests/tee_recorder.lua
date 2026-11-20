-- Special Tee Shot (proto): the input recorder, used the way the power-on code ($80815F) sets it up.
-- Run 1: the record call's pointer (LDA #$0000 / LDX #$0040 at $808168) is patched to $7F:F000, free WRAM, so the
-- pad routine ($8082EB) logs controller 1 there instead of into $40:0000. From power-on: sign in, start Beginner
-- hole 1 and play one shot. Run 2: ROM byte $808000 is set to 1 and the console reset, so the power-on code takes
-- the playback branch ($808351) with the same pointer; WRAM and the save RAM are put back as they were at the first
-- power-on check and no input is sent. Both runs print the ball (as tee_shot.lua) and screenshot r<run>_<frame>,
-- frames counted from the power-on check.
MAXF = 12000
local P = emu.memType.snesPrgRom
local function rom(a, v) emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end
rom(0x808169, 0x00) rom(0x80816A, 0xF0) rom(0x80816C, 0x7F)   -- record:   LDA #$F000, LDX #$007F
rom(0x808175, 0x00) rom(0x808176, 0xF0) rom(0x808178, 0x7F)   -- playback: the same
local run, boot, wram, sram, buf, b2 = 1, 0, nil, nil, nil, false
local S_ = emu.memType.snesSaveRam
emu.addMemoryCallback(function()
  boot = frame
  if run == 1 then
    wram, sram = {}, {}
    for a = 0, 0x1FFFF do wram[a] = rd(a) end
    for a = 0, emu.getMemorySize(S_) - 1 do sram[a] = emu.read(a, S_) end
    for a = 0x1F000, 0x1FFFF do emu.write(a, 0, W) end
  else
    b2 = true
    for a = 0, 0x1FFFF do emu.write(a, wram[a], W) end
    for a = 0, #sram do emu.write(a, sram[a], S_) end
    for a = 0, 0xFFF do emu.write(0x1F000 + a, buf[a], W) end
  end
  print('run', run, 'power-on check at frame', frame, 'ROM byte 0', emu.read(0, P))
end, emu.callbackType.exec, 0x015F, 0x015F, emu.cpuType.snes, P)
emu.addMemoryCallback(function() local x = emu.getState()['cpu.x']
  print(string.format('POS run %d f %d slot %d x %d y %d scr %d %d', run, frame - boot, x, rw(0xA1D1 + x), rw(0xA5D1 + x),
    rw(0xC7D3), rw(0xC7D7))) end, emu.callbackType.exec, 0x1BD7A, 0x1BD7A, emu.cpuType.snes, P)
emu.addEventCallback(function() local f = frame - boot
  if f % 100 == 0 and f >= 2400 then shot(string.format('r%d_%04d', run, f)) end
  if f % 500 == 0 then print('run', run, 'f', f, 'rec $6F', rw(0x6F), 'ptr $79', rw(0x79), 'play $7D', rw(0x7D), '$83', rw(0x83)) end
end, emu.eventType.endFrame)
local function mash() if rw(0xC875) == 1 then return {} end
  for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(420)
q[#q+1] = mash
wait(30) press({a=true}) wait(40) press({a=true}) wait(LEN or 500)
local len, run1
at(function() len = rw(0x79) buf = {} for a = 0, 0xFFF do buf[a] = rd(0x1F000 + a) end
  print('recorded', len, 'bytes at frame', frame - boot)
  local t = {} for i = 0, math.min(len, 64) - 2, 2 do t[#t+1] = string.format('%04X', buf[i] | buf[i + 1] << 8) end print('first words', table.concat(t, ' '))
  run1 = frame - boot run = 2 rom(0x808000, 0x01) emu.reset() end)
-- run 2: no input until as many frames after power-on as run 1 took
local function idle() if not b2 or frame - boot < run1 then table.insert(q, 1, idle) end return {} end
q[#q+1] = idle
