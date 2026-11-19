-- Kirby Bowl (Japan): page 3 of the debug menu in a one-player game, where STOCK UPDOWN, SHOT UPDOWN and VITAL SUPER
-- show values (a two-player game shows dashes). Opens the menu (same three ROM bytes as jp_debug.lua), goes to page 3,
-- moves the cursor down DOWN times (default 3) and presses Right RIGHT times (default 6), then leaves.
local P = emu.memType.snesPrgRom
for a, v in pairs({[0x81B038]=0xC2, [0x81B039]=0xF3, [0x81B03A]=0x88}) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end
MAXF = 9000
to_game1p() wait(200) at(function() emu.writeWord(0xED3D, 0x17, W) end) at(function() print('before: tomatoes', rw(0xD7F2), 'lives', rw(0xD7F6), 'shots', rw(0xD82C)) end)
press({start=true}) wait(90) press({r=true}) wait(40) press({r=true}) wait(40) S('page3')
for i = 1, DOWN or 3 do press({down=true}) wait(15) end S('cursor')
for i = 1, RIGHT or 6 do press({right=true}) wait(15) end S('changed')
at(function() print('in menu: tomatoes', rw(0xD7F2), 'lives', rw(0xD7F6), 'shots', rw(0xD82C)) end)
press({start=true}, 2) wait(200) S('back')
at(function() print('after: tomatoes', rw(0xD7F2), 'lives', rw(0xD7F6), 'shots', rw(0xD82C)) end)
