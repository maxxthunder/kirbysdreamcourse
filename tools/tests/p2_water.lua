-- Player 2 charging a shot with the ball under water. Player 1 shoots, then the under-water words $D872/$D874 are set by hand and player 2's
-- power gauge is run and shot frame by frame: the ball turns player 1's purple. SET=1 puts in the unused green set (one byte).
MAXF = 9000
if SET then poke("84CB7A:C6") end
watch(0x84CB53) watch(0x84CB79) watch(0x84CB6C)
to_game2p() wait(60)
at(function() print('turn', rw(0x1801), rw(0x1803), 'state', rw(0xD872), rw(0xD874)) end) S('p1')
press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(10) press({a=true}) wait(900)
at(function() print('turn', rw(0x1801), rw(0x1803), 'state', rw(0xD872), rw(0xD874)) emu.writeWord(0xD872,1,W) emu.writeWord(0xD874,1,W) emu.writeWord(0xD9EE,1,W) end) S('p2turn')
press2({a=true}) wait(40) S('aim') press2({a=true}) wait(40) S('spin') press2({a=true})
for i = 1, 14 do wait(4) at(function() print(i, 'turn', rw(0x1803), 'gauge', rw(0x6B3A), rw(0x6B3C), 'hits', hits[0x84CB53], hits[0x84CB79], hits[0x84CB6C]) end) S(string.format('g%02d', i)) end
press2({a=true}) wait(60) S('shot') at(function() print('state', rw(0xD872), rw(0xD874)) end)
