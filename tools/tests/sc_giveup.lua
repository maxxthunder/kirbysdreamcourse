-- Two-player pause menu, second item ($6AC4 = 1, handled at $81BE19): the player whose turn it is gives up, and
-- $81BE24 credits the result tally $D7FE + 2 * ((turn * 2) XOR 2) and sets the course result $D7FA = turn XOR 1.
-- From a savestate at the first tee (player 1's turn): player 1 gives up; then player 1 shoots and player 2 gives up.
-- Prints the tallies ($D7FE player 1 wins, $D800 draws, $D802 player 2 wins) and $D7FA; screenshots the menu and after.
MAXF = 20000
local P = emu.memType.snesPrgRom
local o = (0x81BE2B >> 16 & 0x7F) * 0x8000 + (0x81BE2B & 0x7FFF)
emu.addMemoryCallback(function() print('give up: turn $1803', rw(0x1803)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
local function show(t) at(function() print(t, 'tally P1/draw/P2', rw(0xD7FE), rw(0xD800), rw(0xD802), '$D7FA', rw(0xD7FA), 'turn', rw(0x1803)) end) end
local st
to_game2p() wait(200)
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
press({start=true}) wait(60) press({down=true}) wait(30) S('p1_menu') press({a=true})
for i = 1, 4 do wait(150) S('p1_after' .. i) show('p1 gave up') end
at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
shoot(3) wait(900) show('after p1 shot') S('p2_turn')
press2({start=true}) wait(60) press2({down=true}) wait(30) S('p2_menu') press2({a=true})
for i = 1, 4 do wait(150) S('p2_after' .. i) show('p2 gave up') end
