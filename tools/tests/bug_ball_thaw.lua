-- Two players, US/EU: the "loses a turn" word ($D79A) of a frozen player whose ice comes off on spikes or a Gordo. Both take a soft stroke, then the
-- player whose turn it is (Freeze in hand, 6 tomatoes each, both balls' places, aim and power poked in; B on the third pass) hits the other.
-- Everything after the touch is the game's own. Default: 2P course 4 hole 5, a spike cell behind him, then the same with the spikes taken off.
-- LUA='HOLE=153 CASES={{270,30,{6.5,7.9,.7071},{6.5,7.2,.7071}},{90,30,{6.5,5.2,.7071},{6.5,5.9,.7071}}}' = hole 2 of that course, a Gordo behind him.
-- CASES = {{aim, power, {x, y, z} of the shooter, of the other, plain = true: no spikes}, ...}; CODES='82E1D6:EA,82E1D7:EA' = with the fix.
-- Prints every change of state ($D85A: 9 Freeze, 10 frozen, 13 spikes, 14 Gordo, 0 plain) and of $D79A, each touch and each turn begun or skipped; pictures.
MAXF = 90000
if CODES then poke(CODES) end
local P, F = emu.memType.snesPrgRom, 0.7071
local function on(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local hset, v, pass, st, last, log = false, nil, 0, nil, '', false
local function pos(a, p) emu.writeWord(a[1], math.floor(p % 1 * 65536), W) emu.writeWord(a[2], p // 1, W) end
local function line() local s = '' for x = 0, 2, 2 do s = s .. string.format(' | P%d state %02X skip %d tomatoes %d at %.2f,%.2f', x // 2 + 1, rw(0xD85A + x), rw(0xD79A + x), rw(0xD7F0 + x),
  rw(0xD8AE + x) + rw(0xD8AA + x) / 65536, rw(0xD8B6 + x) + rw(0xD8B2 + x) / 65536) end return s end
local function say(t) print(string.format('  %-12s frame %d%s', t, frame, line())) end
on(0x82B0A4, function() if not hset then hset = true emu.writeWord(0x6A5A, (HOLE or 156) // 8, W) emu.writeWord(0x6A5E, (HOLE or 156) % 8, W) end end)
on(0x81C04C, function() if not v then return end
  emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) pass = 0
  if v[3] then emu.writeWord(0xD876, 0, W) emu.writeWord(0xD878, 0, W) local o = 2 - rw(0x1803) for i = 0, 2 do pos({0xD9F0 + 4 * i, 0xD9F2 + 4 * i}, v[3][i + 1]) pos({0xD8AA + 8 * i + o, 0xD8AE + 8 * i + o}, v[4][i + 1]) end log = true else v = nil end end)
on(0x81801C, function() pass = pass + 1 end)
on(0x82C875, function() if v and pass == 3 then emu.write(0x6C, emu.read(0x6C, W) | 0x80, W) end end)
on(0x82C3B2, function() if log then say('touch') end end)
on(0x80C771, function() if log then v = nil say('turn of P' .. rw(0x1803) // 2 + 1) end end)
on(0x80C7CF, function() if log then print('  ... skipped') end end)
emu.addEventCallback(function() local k = string.format('%X %X %X %X', rw(0xD85A), rw(0xD85C), rw(0xD79A), rw(0xD79C)) if log and k ~= last then last = k say('') end end, emu.eventType.startFrame)
local function stroke() press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) press({a=true}) end
to_game2p() at(function() MIRROR = true end) wait(200)
for i = 1, 2 do at(function() v = {180 * i, 14} end) stroke() wait(700) end
at(function() print('ready', line(), 'out', rw(0xD876), rw(0xD878)) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for i, c in ipairs(CASES or {{90, 30, {3.5, 13.9, F}, {3.5, 14.6, F}}, {90, 30, {3.5, 13.9, F}, {3.5, 14.6, F}, plain = true}}) do
  at(function() log = false in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() print('CASE', i, c[1], c[2], c.plain and 'spikes taken off' or 'as it is') local t = rw(0x1803) emu.writeWord(0xD856 + t, 9, W) emu.writeWord(0xD9C4, 9, W) emu.writeWord(0xD7F0, 6, W) emu.writeWord(0xD7F2, 6, W)
    if c.plain then for k = 0x8390, 0x8390 + rw(0x8B92) * rw(0x8B94) do if rd(k) == 5 then emu.write(k, 0, W) end end end v = c end)
  stroke() for k = 1, 12 do wait(k < 9 and 40 or 100) if i < 3 then S(i .. '_' .. k) end end
end
