-- GIF frames of two bugs of the King Dedede fight, each beside the same buttons with a fix (US; see bug_dedede_late.lua for the causes).
-- knock: hit in his last step he is not pushed back and ends the fight with a life left; knockfix: 8787F1:CB.
-- late: a helper crosses the spot where the shot ended, Kirby has gone, the life goes at the next aim. latefix: 87E9C8:55 87E9C9:ED 87E9CB:57 87E9CC:ED
--   ($87E94C, which puts the ball back on the tee, clears the two hit words instead of the camera's look-ahead); lateone: 87E7D4:AD, one code
--   (shot_phase stays 2, so the ball knocks the helper away).
-- Frames <case><n>.png, n from the first aim.
MAXF = 60000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function on(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, off(a), off(a), emu.cpuType.snes, P) end
local t0, aim, film = 0, false, nil
local function say(s) if film then print(string.format('  %4d %-22s lives %d health %d Dedede %.3f from the tee, look-ahead %04X %04X', frame - t0, s, rw(0xD7F4), rw(0xED2D),
  rw(0xED35) + rw(0xED33) / 65536 - rw(0x6B66), rw(0x38C6), rw(0x38C8))) end end
emu.addEventCallback(function() local n = frame - t0 if film and n >= film[4] and n % 3 == 0 then shot(string.format('%s%05d', film[1], n)) end end, emu.eventType.endFrame)
on(0x87E78E, function() aim = true say('aim starts') end)
for a, s in pairs({[0x87E818] = 'attack taken', [0x87E7D4] = 'shot over', [0x87984F] = 'helper touches', [0x879828] = 'helper knocked away', [0x87E94C] = 'moved to the tee',
  [0x8787CE] = 'Dedede hit', [0x8788BC] = 'push over', [0x8788C2] = 'Dedede arrives', [0x87E83F] = 'fight lost'}) do on(a, function() say(s) end) end
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(500) local st
local function ready() if not aim then table.insert(q, 1, ready) end return {} end q[#q+1] = ready
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local HELPER = '382:right 425:up 429:- 432:a 436:- 485:a 488:-'
local FLY = '252:right 273:- 276:a 280:- 473:a 476:- 619:left 628:- 631:a 635:- 691:a 694:- 827:right 833:up 837:- 840:a 844:- 887:a 891:- 1445:up 1449:- 1453:a 1457:- 1557:a 1560:-'
for _, c in ipairs({{'late', HELPER, 1200, 780}, {'latefix', HELPER, 1200, 780, '87E9C8:55,87E9C9:ED,87E9CB:57,87E9CC:ED'}, {'lateone', HELPER, 1200, 780, '87E7D4:AD'},
  {'knock', FLY, 2100, 1500}, {'knockfix', FLY, 2100, 1500, '8787F1:CB'}}) do
  local keep, t = {}, {}
  at(function() print(c[1]) in_cpu(function() emu.loadSavestate(st) t0 = frame film = c end) end) wait(1)
  at(function() for a in (c[5] or ''):gmatch('(%x+):') do a = off(tonumber(a, 16)) keep[a] = emu.read(a, P) end poke(c[5] or '') end)
  for f, b in c[2]:gmatch('(%d+):(%S+)') do t[#t+1] = {tonumber(f), b} end
  local function step() local f, b = frame - t0, '-'
    if f < c[3] then table.insert(q, 1, step) else film = nil for a, v in pairs(keep) do emu.write(a, v, P) end return {} end
    for _, e in ipairs(t) do if e[1] <= f then b = e[2] end end return b ~= '-' and {[b] = true} or {} end
  q[#q+1] = step
end
