-- Which of the 31 US/EU calls of the random routine ($8087DD) run in a scene, and for what. Each JSL site is watched;
-- per site: calls, first frame, and the object type ($4E1C + current slot $D2) of the object running it. A screenshot
-- is taken the frame after each site first runs (<site>.png). SCENE = "title" (attract demos, a screenshot t<k> every 1000 frames), "1p" (one-player game,
-- SHOTS shots), "2p" (two-player game), "dedede" (the King Dedede fight, reached as in dedede.lua) or "demoplay" (the
-- 20 DEMO PLAY demos in turn, DEMOF frames each, as tools/tests/ps_poses.lua). LEN = frames after. CODES = ROM bytes
-- poked first ("80880E:AD,..."); the most random calls in one frame is printed, and over 200 is reported as a hang (normal play makes at most a few).
MAXF = 120000
local tag = ''
local SITES = {0x808F05, 0x808F21, 0x8193B0, 0x8193C0, 0x81A875, 0x82ABF6, 0x839338, 0x83DBC9, 0x83DBD1, 0x83DBF5,
  0x83DF6E, 0x84953E, 0x849552, 0x84AF56, 0x84B119, 0x84B2E6, 0x84B86D, 0x84F871, 0x8580D9, 0x8582C9, 0x858633,
  0x858867, 0x858B6E, 0x858DFA, 0x859B67, 0x85E800, 0x85E890, 0x85E902, 0x86832C, 0x878A66, 0x879194}
local P = emu.memType.snesPrgRom
local n, types, pend = {}, {}, {}
for _, a in ipairs(REG == "jp" and {} or SITES) do
  local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
  n[a] = 0 types[a] = {}
  emu.addMemoryCallback(function()
    if n[a] == 0 then pend[#pend+1] = a print(string.format('first %06X frame %d %s', a, frame, tag)) end
    n[a] = n[a] + 1 local t = rw(0x4E1C + rw(0xD2)) types[a][t] = (types[a][t] or 0) + 1
  end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
end
emu.addEventCallback(function() for _, a in ipairs(pend) do shot(string.format('%06X', a)) end pend = {} end, emu.eventType.startFrame)
if CODES then poke(CODES) end
local RO = REG == "jp" and 0x07DF or 0x07DD   -- the routine's ROM offset (Japan: the sites are not watched)
local nf, maxf, maxat = 0, 0, 0
emu.addMemoryCallback(function() nf = nf + 1 end, emu.callbackType.exec, RO, RO, emu.cpuType.snes, P)
emu.addEventCallback(function() if nf > maxf then maxf, maxat = nf, frame end
  if nf > 200 and not hung then hung = true print('HUNG frame', frame, tag) shot('hung') end nf = 0 end, emu.eventType.endFrame)
local S = SCENE or "title"
if S == "title" then for i = 1, (LEN or 8000) // 1000 do wait(1000) local k = i at(function() shot('t' .. k) end) end
elseif S == "demoplay" then
  for k = 1, 20 do
    at(function() emu.reset() end)
    wait(600) press({start=true}) wait(200) for j = 1, 2 do press({down=true}) wait(20) end press({a=true}) wait(200)
    for j = 1, (k - 1) // 5 do press({down=true}) wait(20) end
    for j = 1, (k - 1) % 5 do press({right=true}) wait(20) end
    at(function() tag = 'demo' .. k end) press({a=true}) wait(DEMOF or 2400)
  end
elseif S == "2p" then if REG == "jp" then wait(700) end to_game2p() for k = 0, (SHOTS or 6) - 1 do MIRROR = true shoot(k) wait(500) end
elseif S == "dedede" then
  to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
  for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
  at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
  press({a=true}) wait(900)
  FLY = true for k = 1, SHOTS or 4 do shoot(k * 5) wait(600) end
else to_game1p() for k = 0, (SHOTS or 6) - 1 do shoot(k) wait(600) end end
wait(LEN or 0)
at(function() print('most calls in a frame', maxf, 'at', maxat, hung and 'HUNG' or 'no hang') shot('end') end)
at(function() for _, a in ipairs(SITES) do if n[a] > 0 then
  local t = {} for k, v in pairs(types[a]) do t[#t+1] = string.format('%02X:%d', k, v) end
  print(string.format('site %06X calls %d types %s', a, n[a], table.concat(t, ' '))) end end end)
