-- US cart: the switched-off spin decay $818D53 (callers $818107/$818113 JSL $818D52, the RTL before it). It reads
-- $D9B6 (0 = ground shot), $D9D0 (spin set), and moves $D9CE toward 0 by (|$D9CE|/64)+1, clearing $D9CC/$D9CE/$D9D0
-- once |$D9CE| < $40. On a ground shot the spin panel's side spin ($6B50, Left/Right) gives $D9CC, the curve that
-- $818D17 turns the ball's speed by every frame; $6B52 (the other axis) only moves on fly shots, so $D9CE is 0.
-- RIGHT = number of Right presses on the spin panel (default 4); SPINY = a value poked into $6B52 before the shot
-- (default none); FIX=1 points the two calls at $818D53. Speed, position and spin words are printed every 5 frames.
MAXF = 9000
if FIX == 1 then poke("818108:53,818114:53") end
watch(0x818D53) watch(0x818D17)
to_game1p() wait(200)
press({a=true}) wait(40)                                   -- aim -> spin panel
for i = 1, (RIGHT or 4) do press({right=true}, 2) wait(12) end
if SPINY then at(function() emu.writeWord(0x6B52, SPINY, W) end) end
at(function() print('panel 6B50', rw(0x6B50), '6B52', rw(0x6B52), 'D9B6', rw(0xD9B6)) end)
press({a=true}) wait(40) press({a=true}) wait(30) press({a=true})
for i = 1, 70 do wait(5) at(function()
  print(frame, 'CC', rw(0xD9CC), 'CE', rw(0xD9CE), 'D0', rw(0xD9D0), 'v', rw(0xD9D4), rw(0xD9D6),
    'x', string.format('%04X.%04X', rw(0xD9F2), rw(0xD9F0)), 'y', string.format('%04X.%04X', rw(0xD9F6), rw(0xD9F4)),
    'curve', hits[0x818D17], 'decay', hits[0x818D53]) end)
  if i % 14 == 0 then S('s' .. i) end end
