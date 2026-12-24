-- Two players, both balls in the cup on one shot, US/EU: 2P course 1 hole 1 from the first tee; the first enemy is made the cup
-- as $828BC0 does, and FRAMES after the shot starts the shooter's ball ('one'), the other ('other') or both are set just over it
-- (records $D8AA.. per player), standing still. Prints stars, tomatoes and whose turn it is, before and after; pictures.
MAXF = 30000
local st
local function say(t) at(function() print(string.format('%-14s turn %d stars %d/%d tomatoes %d/%d in cup %04X/%04X tallies %d/%d/%d', t, rw(0x1803), rw(0xD7E0), rw(0xD7E2), rw(0xD7F0), rw(0xD7F2),
  rw(0xD956), rw(0xD958), rw(0xD7FE), rw(0xD800), rw(0xD802))) end) end
to_game2p() wait(200) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs({'one', 'other', 'both'}) do
  at(function() in_cpu(function() emu.loadSavestate(st) end) MIRROR = true end) wait(3) say(c .. ' before')
  shoot(0) wait(FRAMES or 20)
  at(function() local w, d, cup = rw(0x8B92), rw(0x8B94) local t = rw(0x1803)
    for i = 0, w * d - 1 do local code = rd(0x8390 + i) if code >= 0x40 and code < 0x58 then emu.write(0x8390 + i, 0, W) cup = cup or i end end
    emu.write(0x8390 + cup, 8, W) print(c, 'cup at', cup % w, cup // w)
    for x = 0, 2, 2 do if c == 'both' or (c == 'one') == (x == t) then
      emu.writeWord(0xD8AA + x, 0x8000, W) emu.writeWord(0xD8AE + x, cup % w, W) emu.writeWord(0xD8B2 + x, 0x8000, W) emu.writeWord(0xD8B6 + x, cup // w, W)
      emu.writeWord(0xD8BE + x, rw(0xD8BE + x) + 1, W) emu.writeWord(0xD8A6 + x, 1, W) emu.writeWord(0xD842 + x, 0, W)
      for _, a in ipairs({0xD87A, 0xD87E, 0xD882, 0xD866, 0xD86A, 0xD86E}) do emu.writeWord(a + x, 0, W) end end end end)
  for i = 1, 8 do wait(i < 3 and 40 or 150) S(c .. i) say(c .. ' ' .. i) end
end
