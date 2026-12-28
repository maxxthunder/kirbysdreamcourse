-- Three bugs of the King Dedede fight, US/EU, each from the same savestate at the first aim. Fight reached as in bug_wait.lua; after that only
-- buttons are pressed (inputs are "frame:button", held until the next entry). Those lists are timed for the US cart: on the European one only last_life shows its bug.
-- late helper: a helper that touches Kirby after a shot is over, before he is back at the tee ($87984F with $ED09 set), costs the life later,
--   as soon as the next aim begins. PATCH 87E7D4:EA,EA,EA (shot_phase stays 2 until the aim) stops that touch; that helper then hits him at the tee.
-- no knock: hit in Dedede's last step before he arrives, he is not pushed back: $8787F0 calls dedede_arrives, which leaves without
--   moving him once he is that near ($878BC2). PATCH 8787F1:CB calls it past that test.
-- last life: his warning music ($9B, $878AF6) is skipped with no lives left ($878AF1).
MAXF = 60000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function on(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, off(a), off(a), emu.cpuType.snes, P) end
local t0, aim, y, name, over = 0, false, 0, '', nil
local function dy() return rw(0xED35) + rw(0xED33) / 65536 - rw(0x6B66) end
local function say(s) print(string.format('  %4d %-26s lives %d health %d Dedede %.3f from the tee, music %02X', frame - t0, s, rw(0xD7F4), rw(0xED2D), dy(), rd(0x1004))) end
on(0x87E78E, function() aim = true say('aim starts') end)
on(0x87E797, function() aim = false end)
on(0x87E818, function() aim = false say('attack taken') end)
on(0x87E7D4, function() say('shot over, out ' .. (rw(0xD876) & 1)) end)
on(0x87984F, function() say('helper touches, after shot ' .. rw(0xED09)) shot(name .. '_helper') end)
on(0x8787CE, function() y = dy() say('Dedede hit, damage ' .. rw(0xED49)) shot(name .. '_hit') end)
on(0x8788BC, function() say(string.format('pushed back %.3f', dy() - y)) end)
on(0x8788C2, function() say('Dedede arrives') shot(name .. '_arrives') end)
on(0x878AEE, function() say('he comes near') if rw(0xD7F4) == 0 then over = frame + 60 end end)
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(500) local st
local function ready() if not aim then table.insert(q, 1, ready) end return {} end q[#q+1] = ready
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local HELPER = '382:right 425:up 429:- 432:a 436:- 485:a 488:-'
local FLY = '252:right 273:- 276:a 280:- 473:a 476:- 619:left 628:- 631:a 635:- 691:a 694:- 827:right 833:up 837:- 840:a 844:- 887:a 891:- 1445:up 1449:- 1453:a 1457:- '
-- both lives lost with him kept back: ground shots push him half a cell, and from 5.2 cells on Kirby waits for a helper
local function hold_off() if rw(0xD7F4) == 0 or aim and dy() > 5.2 then return {} end return frame % 8 < 4 and {a=true} or {} end
for _, c in ipairs(CASES or {{'late_helper', HELPER, 1150}, {'late_helper_patched', HELPER, 1150, '87E7D4:EA,87E7D5:EA,87E7D6:EA'},
  {'step_before', FLY .. '1550:a 1553:-', 1720}, {'no_knock', FLY .. '1557:a 1560:-', 1720}, {'no_knock_patched', FLY .. '1557:a 1560:-', 1720, '8787F1:CB'},
  {'last_life', hold_off, 5000}}) do
  local keep = {}
  at(function() name = c[1] print(name) in_cpu(function() emu.loadSavestate(st) t0 = frame aim = true end) end) wait(1)
  at(function() if c[4] then for a in c[4]:gmatch('(%x+):') do a = off(tonumber(a, 16)) keep[a] = emu.read(a, P) end poke(c[4]) end over = nil end)
  local t = {} if type(c[2]) == 'string' then for f, b in c[2]:gmatch('(%d+):(%S+)') do t[#t+1] = {tonumber(f), b} end end
  local function step() local f, b = frame - t0, '-'
    if f < c[3] and frame < (over or 1e9) then table.insert(q, 1, step) else say('end') shot(name .. '_end') for a, v in pairs(keep) do emu.write(a, v, P) end return {} end
    if type(c[2]) == 'function' then return c[2]() end
    for _, e in ipairs(t) do if e[1] <= f then b = e[2] end end return b ~= '-' and {[b] = true} or {} end
  q[#q+1] = step
end
