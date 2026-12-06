-- GIF frames: the practice "retry the hole" codes (as pr2_retry.lua, US/EU): a one-player game on hole HOLE (default 3),
-- one shot, then Start, Down (COURSE SELECT SCREEN), A, and A again to skip to the tee of the same hole.
-- Frames f<frame>.png every EVERY (default 3) frames from Start until the tee; event frames are printed.
MAXF = 12000
poke(CODES or "80F1F1:BA,80F1F2:84,80F1F4:80,80F1F5:49")
local rec = false
emu.addEventCallback(function() if rec and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end end, emu.eventType.endFrame)
local set = false
emu.addMemoryCallback(function() if not set then set = true local h = (HOLE or 3) - 1
  emu.writeWord(0x6A5E, h, W) emu.writeWord(0x6A60, h * 2, W) end end, emu.callbackType.exec, 0x7256, 0x7256, emu.cpuType.snes, emu.memType.snesPrgRom)
local function ev(t) at(function() print(t, frame, 'hole', rw(0x6A5E) + 1, 'shot', rw(0xD82A)) end) end
to_game1p() wait(300) shoot(3) wait(700)
at(function() rec = true end) wait(30) ev('start') press({start=true}) wait(60) ev('down') press({down=true}) wait(30) ev('A') press({a=true})
wait(WAIT or 900) ev('skip') press({a=true}) wait(300) ev('end')
