-- Coverage run: FRAMES frames (default 40000) of random pad on controller 1, weighted to A and Start so menus pass,
-- then the code/data log as cov.cdl (python tools/cdl2entries.py wants it as hex: see tools/emu/cov.sh). SEED picks
-- the pad sequence.
FRAMES = FRAMES or 40000
MAXF = FRAMES + 2000
math.randomseed(SEED or 1)
local dirs = {'up', 'down', 'left', 'right'}
wait(300)
for k = 1, FRAMES // 6 do
  local b, r = {}, math.random(24)
  if r <= 8 then b.a = true elseif r <= 10 then b.b = true elseif r <= 12 then b.start = true elseif r == 13 then b.select = true
  elseif r == 14 then b.x = true elseif r == 15 then b.y = true elseif r == 16 then b.l = true elseif r == 17 then b.r = true
  elseif r <= 22 then b[dirs[math.random(4)]] = true end
  for j = 1, 6 do q[#q+1] = b end
  if k % 1000 == 0 then S('cov' .. k // 1000) end
end
at(function() local c = emu.getCdlData(emu.memType.snesPrgRom) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN cov ' .. table.concat(t)) end)
