-- US/EU leftover debug flag $EDEF (the Japanese ANG-DIR), held at FLAG (default 1) from power-on. Its only test is at
-- the start of a title-screen demo ($80F1B5). Shots of the first demo every 40 frames; prints whether the skipped
-- calls ran.
MAXF = 2600
watch(0x80F1BA) watch(0x80F1B5)
emu.addEventCallback(function() emu.writeWord(0xEDEF, FLAG or 1, W) end, emu.eventType.startFrame)
wait(1540) for i = 1, 16 do wait(40) S(string.format('d%02d', i)) end
at(function() print('flag', FLAG or 1, 'test', hits[0x80F1B5], 'music call', hits[0x80F1BA]) end)
