-- Special Tee Shot (proto) Game Genie checks. CODES (hex "addr:val,...") is poked at power-on.
-- Prints each write to the member's highest class $EAF6 (with the PC), then on SELECT CLASS presses Down DOWN times
-- (default 0), screenshots the menu, picks the class with A and plays the first shot as tee_shot.lua does (AIM frames
-- of Left, POW frames of gauge). Prints the class $9E07, the gauge $C8FF and the shot power (A when $83D196 stores $C87B).
-- FIND=1: words that were 5 at the hole intro and are under 10 but not 5 LEN frames after the shot (the BALL count?).
MAXF = 12000
if CODES then poke(CODES) end
emu.addMemoryCallback(function(a, v) local s = emu.getState() print(frame, 'EAF6 <-', v, string.format('pc %02X%04X', s['cpu.k'], s['cpu.pc'])) end,
  emu.callbackType.write, 0xEAF6, 0xEAF6, emu.cpuType.snes, W)
emu.addMemoryCallback(function() print(frame, 'power', string.format('%04X', emu.getState()['cpu.a'] & 0xFFFF), 'gauge', rw(0xC8FF), 'class', rw(0x9E07), 'CRIPPLE?', rw(0x3798)) end,
  emu.callbackType.exec, 0x1D196, 0x1D196, emu.cpuType.snes, emu.memType.snesPrgRom)   -- $83D196 STA $C87B
local function mash() if rw(0xC875) == 1 then return {} end
  for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
to_tee_member() S('classes')
for i = 1, (DOWN or 0) do press({down=true}, 4) wait(20) S('classes_d' .. i) end
press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(420)
local five = {}
at(function() print('class', rw(0x9E07), 'EAF6', rw(0xEAF6)) if FIND then for a = 0, 0x1FFFE, 2 do if emu.readWord(a, W) == 5 then five[a] = true end end end end) S('intro')
at(mash) wait(30)
press({left=true}, AIM or 0) wait(10) press({a=true}) wait(POW or 40) S('gauge') press({a=true}) wait(LEN or 300) S('shot')
if FIND then at(function() for a in pairs(five) do local v = emu.readWord(a, W) if v ~= 5 and v < 10 then print(string.format('was 5: %04X now %d', a, v)) end end end) end
