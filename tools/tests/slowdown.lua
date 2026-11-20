-- US cart: $818D53 (while $D9B8 is 0, takes ($D9D0 / 64) + 1 off $D9D0 each call and clears $D9CE/$D9D0/$D9D2 once it is
-- under $40) has two callers, $818107 and $818113, that both JSL $818D52, the RTL one byte before it. FIX=1 points
-- them at it (818108:53, 818114:53). The same shot (SHOT, default 0) is played; $D9CE-$D9D2 and the call count are
-- printed every 20 frames.
MAXF = 9000
if FIX == 1 then poke("818108:53,818114:53") end
watch(0x818D53) watch(0x818107) watch(0x818113)
to_game1p() wait(200) shoot(SHOT or 0)
for i = 1, 20 do wait(20) at(function() print(frame, 'D9CE', rw(0xD9CE), 'D9D0', rw(0xD9D0), 'D9D2', rw(0xD9D2), 'D9D4', rw(0xD9D4),
  'calls', hits[0x818107], hits[0x818113], 'runs', hits[0x818D53]) end) if i % 5 == 0 then S('s' .. i) end end
