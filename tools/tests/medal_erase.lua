-- Why the medal editor's Up/Down erase a US/European file: they add to the file's first word ($700010,X; $700000,X
-- in Japan) without redoing the file checksum, and only the US/European checksum ($81C4B7) covers that word.
-- ADD=0 is the control. Makes file 1, adds 1 to its word in battery RAM (what Up does to file 5), resets, opens the members list.
MAXF = 7000
local SR, O = emu.memType.snesSaveRam, REG == "jp" and 0 or 0x10
local function st(t) print(t, string.format('word %04X  checksum %04X', emu.readWord(O, SR), emu.readWord(O + 0x1FE, SR))) end
to_map1p() wait(60)
at(function() st('made') emu.writeWord(O, emu.readWord(O, SR) + (ADD or 1), SR) st('edited') emu.reset() end)
wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) press({a=true}) wait(250) press({a=true}) wait(250)
at(function() st('after reset') end) S('members')
