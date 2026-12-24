-- Two-player pause menu, second item ($6AC4 = 1, handled at $81BE19): the player whose turn it is gives up, and
-- $81BE24 credits the result tally $D7FE + 2 * ((turn * 2) XOR 2) and sets the course result $D7FA = turn XOR 1.
-- From a savestate at the first tee: the player to shoot gives up; then that player shoots and the other one gives up.
-- Both pads press everything (MIRROR), as player 2 may be the first to shoot; the give up line says whose turn it was.
-- Prints the tallies ($D7FE player 1 wins, $D800 draws, $D802 player 2 wins) and $D7FA; screenshots the menu and after.
MAXF = 20000
local P = emu.memType.snesPrgRom
local o = (0x81BE2B >> 16 & 0x7F) * 0x8000 + (0x81BE2B & 0x7FFF)
emu.addMemoryCallback(function() print('give up: turn $1803', rw(0x1803)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
local function show(t) at(function() print(t, 'tally P1/P2/draw', rw(0xD7FE), rw(0xD800), rw(0xD802), '$D7FA', rw(0xD7FA), 'turn', rw(0x1803)) end) end
local st
to_game2p() wait(200)
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs({'first', 'second'}) do
  at(function() in_cpu(function() emu.loadSavestate(st) end) MIRROR = true end) wait(3)
  if c == 'second' then shoot(3) wait(900) show('after the shot') end
  press({start=true}) wait(60) press({down=true}) wait(30) S(c .. '_menu') press({a=true})
  for i = 1, 4 do wait(150) S(c .. '_after' .. i) show(c .. ' gave up') end
  if AGAIN then press({a=true}) wait(500) S(c .. '_next') end
end
