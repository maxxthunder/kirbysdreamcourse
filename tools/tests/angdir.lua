-- US/EU leftover debug flag $EDEF (the Japanese ANG-DIR, $ED35 there), held at FLAG from power-on when FLAG is set.
-- Its only test ($80F1B5) runs as a demo starts: when set, the task that draws the controller picture ($849426) is
-- not started and its graphics are not loaded. Plays the Stone demo from DEMO PLAY; shots every 150 frames.
MAXF = 4000
watch(0x80F1B5) watch(0x80F1BA)
if FLAG then emu.addEventCallback(function() emu.writeWord(0xEDEF, FLAG, W) end, emu.eventType.startFrame) end
wait(600) press({start=true}) wait(200) press({down=true}) wait(20) press({down=true}) wait(20) press({a=true}) wait(250)
press({down=true}) wait(25) press({down=true}) wait(25) press({a=true})
for i = 1, 8 do wait(150) S('a' .. i) end
at(function() print('flag', FLAG, 'test', hits[0x80F1B5], 'controller task started', hits[0x80F1BA]) end)
