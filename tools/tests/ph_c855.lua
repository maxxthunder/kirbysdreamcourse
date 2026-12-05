-- Special Tee Shot (proto): the hole-start menu (`$83E93D`) that sets $C855 (the physics set). It only opens when $EA5F
-- (items picked up on the course) is not 0 (`$83E832`); here $EA5F is forced to 1 when that check runs. The menu has two
-- rows: row 1 (Up/Down/Select toggle $04 -> $9F21) and row 0 (toggles $02, $C855 = $02 xor 1). The cursor starts on
-- row $EAFC xor 1, and $83E948 clears $EAFC first, so row 0 is never reached; POKE="83E94F:00" starts it on row 0.
-- Screenshots m<frame> every 20 frames from the class pick; then DOWN presses of Down, A, A. Logs $C855 etc. after.
MAXF = 4000
if POKE then poke(POKE) end
local P = emu.memType.snesPrgRom
local forced = false
emu.addMemoryCallback(function() if not forced then forced = true emu.writeWord(0xEA5F, 1, W) print('EA5F forced at', frame) end end,
  emu.callbackType.exec, 0x1E832, 0x1E832, emu.cpuType.snes, P)
local inmenu = false
emu.addMemoryCallback(function() if not inmenu then inmenu = true print('menu loop at', frame) end end,
  emu.callbackType.exec, 0x1E964, 0x1E964, emu.cpuType.snes, P)
local n, rec = 0, false
emu.addEventCallback(function() n = n + 1 if rec and n % 20 == 0 then shot(string.format('m%05d', n)) end end, emu.eventType.endFrame)
to_tee_member() at(function() rec = true end) press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(420)
wait(40) S('menu')
for i = 1, (DOWN or 0) do press({down=true}) wait(20) end
S('menu_set') press({a=true}) wait(30) S('menu_row2') press({a=true}) wait(200)
at(function() rec = false print('C855', rw(0xC855), 'C857', rw(0xC857), '9F21', rw(0x9F21), 'EA5F', rw(0xEA5F),
  'set', string.format('%04X %04X %04X %04X %04X', rw(0x9F97), rw(0x9F99), rw(0x9F9B), rw(0x9F9D), rw(0x9F9F))) end)
S('after')
