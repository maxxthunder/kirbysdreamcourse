-- Title screens for the codes page's cart cards: a shot every 50 frames from 500 to 900 (BOOT frames). The light bubbles
-- (US, Europe) and the glints (Special Tee Shot) drift over the logo; they are the sprites with palette 0 and are left out.
MAXF = 1600
local O = emu.memType.snesSpriteRam
local function clean() if REG == "jp" then return end
  for i = 0, 127 do if emu.read(i * 4 + 3, O) & 0x0E == 0 then emu.write(i * 4 + 1, 0xF0, O) end end end
emu.addEventCallback(clean, emu.eventType.startFrame) emu.addEventCallback(clean, emu.eventType.inputPolled)
wait(450) for i = 0, 8 do wait(50) S('t' .. 500 + i * 50) end
