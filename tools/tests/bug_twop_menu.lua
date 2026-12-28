-- Two-player menus, US/EU, buttons only. 1) The handicap menu: on its last row, EXIT, Left and Right still change a "setting": $83DE1D takes the row as
-- an index into a table of three addresses, so row 3 reads the next instruction as one, $7EA99B. Prints each write and the word.
-- 2) Giving up from the pause menu ($81BE24) sets who won ($D7FA) but not $D7FC, by which the course select picks the colour that the frame of
-- the winner's box blinks in ($848DAF: 0 pink, 2 yellow, 4 green for a draw). FIX = bytes to poke first, "81BE2A:8D,...".
MAXF = 20000
local P = emu.memType.snesPrgRom
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local n, seen = 0, {}
on(0x1DE31, function() n = n + 1 local s = emu.getState() print('  row', rw(0x1E40), 'writes', string.format('%04X at $%02X%04X+%d', s["cpu.a"], rd(0x1EBE), rw(0x1EBC), s["cpu.y"])) end)
on(0x20DB2, function() if not seen[1] then seen[1] = true print('blink: $D7FA', rw(0xD7FA), '$D7FC', rw(0xD7FC)) end end)
on(0x20DB9, function() local s = emu.getState() local k = string.format('colour %04X at entry %02X', s["cpu.a"], s["cpu.x"]) if not seen[k] then seen[k] = true print('  ' .. k) end end)
if FIX then poke(FIX) end MIRROR = true to_2p()
for i = 1, 6 do press({a=true}) wait(170) S('m' .. i) at(function() print('m', i, 'row', rw(0x1E40), 'dice', rw(0x6A58)) end) end
for i = 1, 3 do press({down=true}) wait(20) end S('exit')
at(function() print('EXIT row, word', rw(0xA99B)) end)
for i = 1, 3 do press({right=true}) wait(20) end for i = 1, 3 do press({left=true}) wait(20) end S('exit2')
at(function() print('word', rw(0xA99B), 'changes', n) end)
press({start=true}) wait(300) press({a=true}) wait(400) S('tee') at(function() print('turn', rw(0x1803)) end)
press({start=true}) wait(60) press({down=true}) wait(30) press({a=true})
for i = 1, 30 do wait(20) at(function() if seen[1] then print(frame, 'shown', rw(0xD804), rw(0xD806), rw(0xD808), 'entry', string.format('%04X', rw(0x426))) end end) if i > 14 then S('blink' .. i) end end
