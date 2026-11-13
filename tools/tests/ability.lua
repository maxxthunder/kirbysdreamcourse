-- Every enemy gives ability AB: $828A4F LDA $531C,X (the enemy's ability) becomes LDA #AB. Plays the Stone demo
-- (DEMO PLAY, row 3, first icon), whose recorded shot hits an enemy, and prints each ability value Kirby gets.
-- AB=11 tries the roulette ($0B). Without AB the cart is unpatched.
MAXF = 5000
local P = emu.memType.snesPrgRom
local A = 0x828A4F  -- the same in all three carts
if AB then for i, v in ipairs({0xA9, AB, 0x00}) do local a = A + i - 1 emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end end
local J, last = REG == "jp" and 2 or 0, 0
local lastp = 0
emu.addEventCallback(function() local v, p = rw(0xD85A + J), rw(0xD9C4 + J) if v ~= last or p ~= lastp then last, lastp = v, p print('frame', frame, 'ability', v, 'pending', p) shot(string.format('ab_%04d', frame)) end end, emu.eventType.endFrame)
wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) press({down=true}) wait(20) press({down=true}) wait(20) press({a=true}) wait(250)
press({down=true}) wait(25) press({down=true}) wait(25) S('menu') press({a=true}) wait(2600) S('end')
