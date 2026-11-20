-- US cart: the uncalled ball wobble $8193A5 (every frame from the 16th of a shot, by $D9EA, adds a random -$7F..+$80
-- to $D9D4 and $D9D6). Its stub $8193A0 calls $8193A4, the RTS one byte before it; WOBBLE=1 points that call at $8193A5
-- (8193A1:A5) and hooks the stub into the rolling ball's per-frame code ($818A5F JSL $81980B becomes a JSL to free ROM
-- at $80F950: JSL $8193A0, JSL $81980B, RTL). The same shot (SHOT, default 0) is played with or without, and the
-- ball's speed words are printed every 20 frames.
MAXF = 9000
local P = emu.memType.snesPrgRom
local function put(a, t) for i, v in ipairs(t) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) + i - 1, v, P) end end
if WOBBLE == 1 then
  put(0x80F950, {0x22,0xA0,0x93,0x81, 0x22,0x0B,0x98,0x81, 0x6B})
  put(0x8193A1, {0xA5})
  put(0x818A60, {0x50,0xF9,0x80})
end
watch(0x8193A5) watch(0x818A5F)
to_game1p() wait(200) S('tee') shoot(SHOT or 0)
for i = 1, 20 do wait(20) at(function() print(frame, 'D9D4', rw(0xD9D4), 'D9D6', rw(0xD9D6), 'D9EA', rw(0xD9EA), 'handler', hits[0x818A5F], 'wobble', hits[0x8193A5]) end)
  if i % 5 == 0 then S('w' .. i) end end
wait(300) S('end')
