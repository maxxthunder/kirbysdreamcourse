-- GIF frames: the ending ($84FB26) started from a two-player game's course select with 80F1E4:26 80F1E6:84 (US/EU).
-- Frames f<frame>.png every EVERY (default 3) frames from FROM frames after the ending starts, for LEN frames.
MAXF = 20000
poke("80F1E4:26,80F1E6:84")
watch(0x84FB26)
local t0
emu.addEventCallback(function() if hits[0x84FB26] > 0 and not t0 then t0 = frame print('ending at', frame) end
  if t0 and frame - t0 >= (FROM or 0) and frame - t0 < (FROM or 0) + (LEN or 600) and (frame - t0) % (EVERY or 3) == 0 then
    shot(string.format('f%05d', frame - t0)) end end, emu.eventType.endFrame)
MIRROR = true to_2p() for i = 1, 6 do press({a=true}) wait(170) end
at(function() print('presses done', frame, 'ending runs', hits[0x84FB26]) end) wait((FROM or 0) + (LEN or 600) + 600)
