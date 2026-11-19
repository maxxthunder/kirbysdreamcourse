-- More than four tomatoes in play (what VITAL SUPER allows in the Japanese debug menu): in a one-player game the
-- tomato count is set to N (default 9), then shots are played and the count and lives printed after each one.
-- US/EU RAM (Japan is two higher): tomatoes $D7F0, lives $D7F4.
MAXF = 16000
local T = REG == "jp" and 2 or 0
to_game1p() wait(200) at(function() emu.writeWord(0xD7F0 + T, N or 9, W) print('set', rw(0xD7F0 + T), 'lives', rw(0xD7F4 + T)) end)
wait(5) S('set')
for k = 1, 11 do shoot(k * 3) wait(520) at(function() print('shot', k, 'tomatoes', rw(0xD7F0 + T), 'lives', rw(0xD7F4 + T)) end) if k == 5 then S('shot5') end end
S('end')
