-- Coverage run for tools/orphans.py: FRAMES frames (default 60000; the test runner stops a script after about 590 s) of random pad, weighted to A and Start so menus
-- pass, then the code/data log as <outdir>/cov.cdl. MODE picks where the random pad starts:
--   title (default) the title screen;  unlock  the title with every medal unlock and course open;
--   1p  the first tee of a one-player game;  2p  a two-player game (both pads random);  demo  no input (attract demos)
-- SEED picks the pad sequence. Run: LUA='MODE="1p" SEED=2' tools/emu/run.sh tools/emu/cov.lua us
FRAMES = FRAMES or 60000
MAXF = FRAMES + 6000
math.randomseed(SEED or 1)
local dirs = {'up', 'down', 'left', 'right'}
local function rnd() local b, r = {}, math.random(24)
  if r <= 8 then b.a = true elseif r <= 10 then b.b = true elseif r <= 12 then b.start = true elseif r == 13 then b.select = true
  elseif r == 14 then b.x = true elseif r == 15 then b.y = true elseif r == 16 then b.l = true elseif r == 17 then b.r = true
  elseif r <= 22 then b[dirs[math.random(4)]] = true end return b end
if MODE == "unlock" then poke(REG == "jp" and "88ABC6:80,88ABEF:80,88DF5B:80" or "81C80E:80,81C837:80,81FBA3:80") end
if MODE == "1p" then to_game1p() elseif MODE == "2p" then to_game2p() else wait(300) end
for k = 1, FRAMES // 6 do
  local b = MODE == "demo" and {} or rnd()
  if MODE == "2p" then b.p2 = rnd() end
  for j = 1, 6 do q[#q+1] = b end
  if k % 4000 == 0 then S('cov' .. k // 4000) end
end
at(function() local c = emu.getCdlData(emu.memType.snesPrgRom) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN cov ' .. table.concat(t)) end)
