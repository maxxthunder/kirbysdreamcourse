-- King Dedede played for a damaging hit, US/EU: fight reached as in dedede.lua, then fly shots (Up before aiming) from a
-- savestate at the fight's start, turned right TURNS frames and with the gauge stopped after PW frames. A ground shot
-- turned right 18 frames runs into him for 0 damage (sd_dd.lua); here the ball should come down on him from the air.
-- CHAIN=1 plays the tries one after another instead (no savestate), to see the fight won.
-- Prints each box hit ($87EF60, the band index) and each damage ($878796/$8787A4).
MAXF = 30000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local o = off(0x87EF60)
emu.addMemoryCallback(function() print(frame, 'box hit, X', emu.getState()['cpu.x'], 'ball z', string.format('%04X.%04X', rw(0xD9FA), rw(0xD9F8)),
  'floor', string.format('%04X.%04X', rw(0xDA08), rw(0xDA06))) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
o = off(0x878796)
emu.addMemoryCallback(function() print(frame, 'damage: ED49', rw(0xED49), 'health before', rw(0xED2D)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
o = off(0x8787A4)
emu.addMemoryCallback(function() print(frame, 'health after', rw(0xED2D)) S('dmg' .. frame) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
watch(0x87E86D) watch(0x87E8B7)
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900)
local st
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, t in ipairs(TURNS or {12, 18, 24}) do for _, pw in ipairs(PWS or {6, 14, 22, 30, 40}) do
  if not CHAIN then at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3) end
  at(function() print('try turn', t, 'power wait', pw, 'frame', frame) end)
  press({right=true}, t) press({up=true}, 4) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(pw) press({a=true})
  wait(CHAIN and 700 or 450) at(function() print('  health', rw(0xED2D), 'won', hits[0x87E86D]) end)
end end
if CHAIN then for i = 1, 6 do wait(300) S('end' .. i) end end
