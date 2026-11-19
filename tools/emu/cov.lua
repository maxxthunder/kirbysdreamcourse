-- Coverage run for tools/orphans.py: FRAMES frames (default 60000; the test runner stops a script after about 590 s) of random pad, weighted to A and Start so menus
-- pass, then the code/data log as <outdir>/cov.cdl. MODE picks where the random pad starts:
--   title (default) the title screen;  unlock  the title with every medal unlock and course open;
--   1p  the first tee of a one-player game;  2p  a two-player game (both pads random);  demo  no input (attract demos)
--   map  the course map of a new member with everything unlocked;  tee  SELECT CLASS in the prototype
--   menus  everything unlocked; DEMO PLAY, MAP SELECT, SOUND ROOM and DANCE SELECT in turn (FRAMES/4 each, a reset
--          between), random pad without B, Start or Select so it stays inside
--   dedede  a member is made; after a reset it is loaded and, on its course map, $D7BC/$D7BE = 8 and $D7C0 = 16
--          make A start the King Dedede fight (US/EU)
--   ending  the course select call ($80F1E3) jumps to the ending ($84FB26, normally called at $87E8B7) (US/EU)
--   sound  everything unlocked; SOUND ROOM plays every effect ($01-$7D) and every track in turn (US/EU)
--   dance  a member is made, then after a reset DANCE SELECT gets the random pad (no B, Start or Select) (US/EU)
--   courses  everything unlocked; MAP SELECT starts each normal and extra course 1-8 (hole k on course k) and the
--          random pad plays it for FRAMES/16 frames, with a reset between (US/EU menu layout)
-- SEED picks the pad sequence. Run: LUA='MODE="1p" SEED=2' tools/emu/run.sh tools/emu/cov.lua us
FRAMES = FRAMES or 60000
MAXF = FRAMES + (MODE == "menus" and 14000 or MODE == "courses" and 34000 or 6000)
math.randomseed(SEED or 1)
local dirs = {'up', 'down', 'left', 'right'}
local function rnd() local b, r = {}, math.random(24)
  if r <= 8 then b.a = true elseif r <= 10 then b.b = true elseif r <= 12 then b.start = true elseif r == 13 then b.select = true
  elseif r == 14 then b.x = true elseif r == 15 then b.y = true elseif r == 16 then b.l = true elseif r == 17 then b.r = true
  elseif r <= 22 then b[dirs[math.random(4)]] = true end return b end
if MODE == "unlock" or MODE == "map" or MODE == "menus" or MODE == "courses" or MODE == "sound" or MODE == "dance" then poke(REG == "jp" and "88ABC6:80,88ABEF:80,88DF5B:80" or "81C80E:80,81C837:80,81FBA3:80") end
if MODE == "ending" then poke("80F1E4:26,80F1E5:FB,80F1E6:84") MIRROR = true to_2p() press({a=true}) wait(170) press({a=true}) wait(170) MIRROR = false
elseif MODE == "sound" then
  wait(600) press({start=true}) wait(200) for j = 1, 4 do press({down=true}) wait(20) end press({a=true}) wait(200)
  for k = 1, 0x7D do press({right=true}) wait(8) press({a=true}) wait(40) end S('fgm')
  press({down=true}) wait(20) for k = 1, 33 do press({a=true}) wait(240) press({right=true}) wait(8) end S('bgm') FRAMES = 0
elseif MODE == "dance" then
  to_map1p() at(function() emu.reset() end) wait(600) press({start=true}) wait(200) for j = 1, 5 do press({down=true}) wait(20) end
  press({a=true}) wait(200) S('dance0') press({a=true}) wait(200) S('dance1')
  for k = 1, FRAMES // 6 do local b = rnd() b.b, b.start, b.select = nil, nil, nil for j = 1, 6 do q[#q+1] = b end end FRAMES = 0
elseif MODE == "dedede" then
  to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
  for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
  at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
  press({a=true}) wait(800) S('dedede')
elseif MODE == "1p" then to_game1p() elseif MODE == "tee" then to_tee_member() elseif MODE == "map" then to_map1p() elseif MODE == "2p" then to_game2p() else wait(300) end
if MODE == "courses" then
  for c = 1, 16 do local k = (c - 1) % 8
    wait(BOOT or 600) press({start=true}) wait(200) for j = 1, 3 do press({down=true}) wait(20) end press({a=true}) wait(200)
    press({a=true}) wait(120) if c > 8 then press({right=true}) wait(20) end
    press({down=true}) wait(20) for j = 1, k do press({right=true}) wait(12) end
    press({down=true}) wait(20) for j = 1, k do press({right=true}) wait(12) end
    press({down=true}) wait(20) press({a=true}) wait(400) S('course' .. c)
    for j = 1, FRAMES // 96 do local b = rnd() b.start, b.select = nil, nil for i = 1, 6 do q[#q+1] = b end end
    at(function() emu.reset() end)
  end
  FRAMES = 0
end
if MODE == "menus" then
  for i = 2, 5 do
    wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200)
    for j = 1, i do press({down=true}) wait(20) end press({a=true}) wait(200) S('menu' .. i)
    for k = 1, FRAMES // 24 do local b = rnd() b.b, b.start, b.select = nil, nil, nil for j = 1, 6 do q[#q+1] = b end end
    S('menu' .. i .. 'end') at(function() emu.reset() end)
  end
  FRAMES = 0
end
for k = 1, FRAMES // 6 do
  local b = MODE == "demo" and {} or rnd()
  if MODE == "2p" then b.p2 = rnd() end
  for j = 1, 6 do q[#q+1] = b end
  if k % 4000 == 0 then S('cov' .. k // 4000) end
end
at(function() local c = emu.getCdlData(emu.memType.snesPrgRom) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN cov ' .. table.concat(t)) end)
