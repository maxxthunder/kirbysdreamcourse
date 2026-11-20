-- King Dedede's damage, US/EU. Fight reached as in dedede.lua. $87EEEE (every frame, from $82C05A) checks the ball
-- ($D9F0/F2 X, $D9F4/F6 Y, $D9F8/FA height, 16.16) against Dedede ($ED2F/31 X, $ED33/35 Y, $ED37/39 height): X within
-- -$E000..+$E000, Y within -$A000..+$D000, height under his + $1D000. A hit sets $ED49 from the ball's height above
-- the floor under it ($D9F8/FA - $DA06/08: under $4000 -> 0, $10000 -> 2, $16000 -> 4, $1D000 -> 6, else 8) and
-- bumps $ED47; Dedede's script ($87878B) then takes $ED49 (halved when $EAB9 is set) off his health $ED2D.
-- Here each H is tried from a savestate at the fight's start: a plain ground shot, and 2 frames after it, an exec hook at $87EEF8 (just before the box test) puts the
-- ball on Dedede once, at height floor + H, for H in HS. Prints the hit and the health.
MAXF = 12000
local HS = {0x0000, 0x8000, 0x13000, 0x1A000}
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local arm
emu.addMemoryCallback(function()
  if not arm then return end
  local h = arm arm = nil
  local fl = rw(0xDA06) + rw(0xDA08) * 65536 + h
  print(frame, 'poke: dedede x', string.format('%04X.%04X', rw(0xED31), rw(0xED2F)), 'y', string.format('%04X.%04X', rw(0xED35), rw(0xED33)),
    'z', string.format('%04X.%04X', rw(0xED39), rw(0xED37)), 'floor', string.format('%04X.%04X', rw(0xDA08), rw(0xDA06)), 'H', string.format('%X', h))
  emu.writeWord(0xD9F0, rw(0xED2F), W) emu.writeWord(0xD9F2, rw(0xED31), W)
  emu.writeWord(0xD9F4, rw(0xED33), W) emu.writeWord(0xD9F6, rw(0xED35), W)
  emu.writeWord(0xD9F8, fl & 0xFFFF, W) emu.writeWord(0xD9FA, fl >> 16 & 0xFFFF, W)
end, emu.callbackType.exec, off(0x87EEF8), off(0x87EEF8), emu.cpuType.snes, P)
local o = off(0x87EF60)
emu.addMemoryCallback(function() print(frame, 'box hit, index X', emu.getState()['cpu.x']) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
o = off(0x878796)
emu.addMemoryCallback(function() print(frame, 'damage: ED49', rw(0xED49), 'EAB9', rw(0xEAB9), 'health before', rw(0xED2D)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
o = off(0x8787A4)
emu.addMemoryCallback(function() print(frame, 'health after', rw(0xED2D)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900) S('fight')
at(function() print('health at start', rw(0xED2D), 'EAB9', rw(0xEAB9), 'lives', rw(0xD7F4)) end)
local st
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for k, h in ipairs(HS) do
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() print('try', k, 'frame', frame, 'health', rw(0xED2D)) end)
  shoot(SHOT or 5) wait(2) at(function() arm = h end) wait(10) S('hit' .. k)
  for i = 1, 4 do wait(100) end
  at(function() print('after try', k, 'health', rw(0xED2D), 'lives', rw(0xD7F4)) end) S('after' .. k)
end
