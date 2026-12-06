-- GIF frames: the ball wobble patch (as wobble.lua, WOBBLE=1): shot 0 from the first tee, Kirby drifting at random.
-- Frames f<frame>.png every EVERY (default 3) frames while rec is on; tools/gif.py makes the GIF.
MAXF = 9000
local rec = false
emu.addEventCallback(function() if rec and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end end, emu.eventType.endFrame)
local P = emu.memType.snesPrgRom
local function put(a, t) for i, v in ipairs(t) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) + i - 1, v, P) end end
put(0x80F950, {0x22,0xA0,0x93,0x81, 0x22,0x0B,0x98,0x81, 0x6B})
put(0x8193A1, {0xA5})
put(0x818A60, {0x50,0xF9,0x80})
to_game1p() wait(200) at(function() rec = true end) shoot(SHOT or 0) wait(LEN or 360)
