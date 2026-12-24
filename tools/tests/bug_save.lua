-- Damaged saves, US/EU. A member is made in file 1 of a blank save; then for each case the save is put back, damaged,
-- the console reset, and the members list and the course map opened. FIX cases redo file 1's checksum (the game's own sum,
-- $81C4B7), so only the values themselves are wrong. Prints whether file 1 survived the boot check ($81C310), the
-- words after it, and the course the map opens at; pictures <case>_a (members), _b (map).
-- rank_FF, rank_member: file 1's first ranking record with wild values, and with a number no member has (sum put right).
MAXF = 400000
local SR, P = emu.memType.snesSaveRam, emu.memType.snesPrgRom
local function w(a) return emu.readWord(a, SR) end
local function ww(a, v) emu.writeWord(a, v, SR) end
local function sum(f) local s = 0
  for i = 0, 31 do s = s + w(0x218 + f * 0x40 + i * 2) end
  s = s + w(0x1A + f * 2) + w(0x10 + f * 2)
  for r = 0, 399 do local a = 0x358 + r * 14 if emu.read(a, SR) == f then for k = 0, 12, 2 do s = s + w(a + k) end end end
  return (s + 0x1357) & 0xFFFF end
local good
local cases = {
  {'control', function() end},
  {'sum_off', function() ww(0x20E, w(0x20E) + 1) end},
  {'progress16', function() ww(0x10, 16) end, true},
  {'progress15', function() ww(0x10, 15) end, true},
  {'swap', function() ww(0x10, w(0x10) + 7) ww(0x1A, w(0x1A) - 7 & 0xFFFF) end},            -- plain sum: moved between words
  {'medal_FF', function() for c = 0, 15 do ww(0x21A + c * 4, 0x00FF) end end, true},
  {'plays_FFFF', function() for c = 0, 15 do ww(0x218 + c * 4, 0xFFFF) end end, true},
  {'name_FF', function() for i = 0, 0x5F do emu.write(0x2E + i, 0xFF, SR) end end},
  {'order_FF', function() for i = 0, 0x1DF do emu.write(0x1958 + i, 0xFF, SR) end end},
  {'counts_FF', function() ww(0x1B38, 0xFFFF) ww(0x1B3A, 0xFFFF) ww(0x1B3C, 0xFFFF) ww(0x24, 0xFFFF) end},
  {'rank_ghost', function() for k = 0, 12 do emu.write(0x358 + k, k == 0 and 7 or 1, SR) end end},   -- a record of a file 8
  {'rank_FF', function() for k = 1, 13 do emu.write(0x358 + k, 0xFF, SR) end emu.write(0x358, 0, SR) end, true},
  {'rank_zero', function() for k = 0, 13 do emu.write(0x358 + k, 0, SR) end end, true},
  {'demo_FF', function() for i = 0x1B3E, 0x1B57 do emu.write(i, 0xFF, SR) end end},
  {'all_FF', function() for i = 0, 0x1FFF do emu.write(i, 0xFF, SR) end end},
  {'all_44', function() for i = 0, 0x1FFF do emu.write(i, 0x44, SR) end end},
}
to_map1p() wait(60) at(function() good = {} for i = 0, 0x1FFF do good[i] = emu.read(i, SR) end end)
for _, c in ipairs(cases) do if not ONLY or ONLY:find(c[1], 1, true) then
  at(function() for i = 0, 0x1FFF do emu.write(i, good[i], SR) end c[2]() if c[3] then ww(0x20E, sum(0)) end emu.reset() end)
  wait(600) press({start=true}) wait(200)
  at(function() print(string.format('%-11s after boot: progress %04X flags %04X sum %s place %04X members %d next %d order %02X %02X rec %02X', c[1], w(0x10), w(0x1A),
    w(0x20E) == sum(0) and 'ok' or 'bad', w(0x24), w(0x1B38), w(0x1B3C), emu.read(0x1958, SR), emu.read(0x1959, SR), emu.read(0x358, SR))) end)
  if RANK then   -- RANK=1: the RANKING screen from the members list instead, and two pages on
    press({a=true}) wait(250) press({a=true}) wait(250) press({down=true}) wait(20) press({down=true}) wait(20) press({down=true}) wait(20) S(c[1] .. '_r0') press({a=true}) wait(250) S(c[1] .. '_r1')
    press({a=true}) wait(200) S(c[1] .. '_r2') press({right=true}) wait(200) S(c[1] .. '_r3')
  else
  press({a=true}) wait(250) S(c[1] .. '_0') press({a=true}) wait(250) S(c[1] .. '_a') press({a=true}) wait(250) press({a=true}) wait(350) S(c[1] .. '_b')
  at(function() print(string.format('%-11s map at course %d of %d', c[1], rw(0xD7BE) + 1, rw(0xD7BC) + 1)) end)
  end
end end
