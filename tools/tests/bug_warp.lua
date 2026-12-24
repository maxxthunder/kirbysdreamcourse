-- Warps with a number of ends no hole has, US/EU. $82AA02 lists the cells of the ball's warp group ($B0-$B3 here); with
-- exactly two it takes the other one, otherwise $82ABC6 draws a random exit until one is no higher than the count less one.
-- Course 1 hole 1's object layer gets the ends in WARPS ("codes@cells;...", cells = row*12+column, the first in the
-- ball's way) at $82B234, before the hole's objects are read. For each: the same shot, the ball's cell before and after,
-- how often the draw $82ABF6 ran, and whether the game still runs (the physics' count goes on).
MAXF = 400000
local P = emu.memType.snesPrgRom
local set, draws, runs, big = nil, 0, 0, 0
local function on(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, a, a, emu.cpuType.snes, P) end
on(0x13234, function() if set then for i, c in ipairs(set.cells) do emu.write(0x8390 + c, set.codes[i], W) end end end)
on(0x12BF6, function() draws = draws + 1 end)
on(0x12BD3, function() big = big + 1 end)      -- the "more than four ends" stop, a branch to itself
on(0x0801C, function() runs = runs + 1 end)
local map
to_map1p() at(function() in_cpu(function() map = emu.createSavestate() end) end) wait(3)
for w in (WARPS or "B0,B1@43,80;B0,B1,B2@43,80,100;B0,B1,B2,B3@43,80,100,62;B0@43;B0,B1,B2,B3,B0@43,80,100,62,90"):gmatch("[^;]+") do
  local a, b = w:match("(.-)@(.+)")
  local s = {codes = {}, cells = {}}
  for x in a:gmatch("[^,]+") do s.codes[#s.codes + 1] = tonumber(x, 16) end
  for x in b:gmatch("[^,]+") do s.cells[#s.cells + 1] = tonumber(x) end
  for seed = 1, SEEDS or 4 do
    at(function() set = s in_cpu(function() emu.loadSavestate(map) end) end) wait(3)
    for i = 1, 3 do press({a=true}) wait(200) end wait(300)
    local seen, r0 = {}, 0
    at(function() emu.writeWord(0x79, 0x0701 + seed * 977, W) draws = 0 big = 0 S1 = nil end)
    shoot(K or 0)
    for i = 1, 60 do wait(4) at(function() local c = rw(0xD9FC) if seen[#seen] ~= c then seen[#seen + 1] = c end end) end
    at(function() r0 = runs end) wait(30)
    at(function() print(string.format('%-18s@%-22s seed %d cells %s  draws %d stop %d physics passes in the last 30 frames %d', a, b, seed, table.concat(seen, '>'), draws, big, runs - r0))
      if seed == 1 then S('w' .. #s.codes .. a:gsub(',', '')) end end)
    if #s.codes == 1 or #s.codes > 4 then break end
  end
end
