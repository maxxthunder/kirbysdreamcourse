-- Film frames, two players, US/EU. The set-up is written into RAM (hole, both balls' places, aim, power, Freeze in hand); the hit and all after it are the game's own.
-- turn: 2P course 4 hole 5 (index 156), a player frozen by Freeze and thrown onto spikes loses the ice there but his next turn too (bug_ball_thaw.lua); then
--   with 82E1D7:00, one byte: any hurt that takes the ice off also clears the lost turn. Frames ta<n>.png (as shipped), tb<n>.png (code).
-- ice: 2P course 3 hole 6 (index 149), one stroke over the frozen pool by each player (bug_twop_ice.lua), the other ball put down on the ice when it is there;
--   then with 82D843:00, one byte: the one-player rule for both. Frames i1<n>.png player 1 shoots, i2<n>.png player 2, j1/j2 with the code. n = frames since the shot.
MAXF = 90000
local P, H = emu.memType.snesPrgRom, 0.7071
local function on(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local hole, hset, v, pass, ice, last, log, rec, t0, st = 156, false, nil, 0, nil, '', false, nil, 0, nil
local function pos(lo, hi, p) emu.writeWord(lo, math.floor(p % 1 * 65536), W) emu.writeWord(hi, p // 1, W) end
local function line() local s = '' for x = 0, 2, 2 do s = s .. string.format(' | P%d state %02X skip %d water %d tomatoes %d at %.2f,%.2f', x // 2 + 1, rw(0xD85A + x), rw(0xD79A + x), rw(0xD872 + x), rw(0xD7F0 + x),
  rw(0xD8AE + x) + rw(0xD8AA + x) / 65536, rw(0xD8B6 + x) + rw(0xD8B2 + x) / 65536) end return s end
local function say(t) print(string.format('  %4d %-14s%s', frame - t0, t, line())) end
on(0x82B0A4, function() if not hset then hset = true emu.writeWord(0x6A5A, hole // 8, W) emu.writeWord(0x6A5E, hole % 8, W) end end)
on(0x81C04C, function() if not v then return end emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) pass = 0
  if v[3] then local s = rw(0x1803) local o = 2 - s emu.writeWord(0xD876, 0, W) emu.writeWord(0xD878, 0, W)
    for i = 0, 2 do if v[3][i + 1] then pos(0xD9F0 + 4 * i, 0xD9F2 + 4 * i, v[3][i + 1]) pos(0xD8AA + 8 * i + s, 0xD8AE + 8 * i + s, v[3][i + 1]) end if v[4] and v[4][i + 1] then pos(0xD8AA + 8 * i + o, 0xD8AE + 8 * i + o, v[4][i + 1]) end end
    log = true t0 = frame rec = v.name ice = v.ice and 0 say('shot') else v = nil end end)
on(0x81801C, function() pass = pass + 1 end)
on(0x82C875, function() if v and v[3] and not v.ice and pass == 3 then emu.write(0x6C, emu.read(0x6C, W) | 0x80, W) end end)
on(0x80C771, function() if log then say('turn of P' .. rw(0x1803) // 2 + 1) end end)
on(0x80C7CF, function() if log then print('       ... skipped') end end)
emu.addEventCallback(function() if not log then return end
  local k = string.format('%X %X %X %X %d %d', rw(0xD85A), rw(0xD85C), rw(0xD79A), rw(0xD79C), rw(0x69DA), rw(0xD872) * 2 + rw(0xD874)) if k ~= last then last = k say('ice ' .. rw(0x69DA)) end
  if ice == 0 and rw(0x69DA) == 1 then ice = 1 local s = rw(0x1803) local o = 2 - s   -- the pool is ice: the other ball 2 cells before the shooter
    pos(0xD8AA + o, 0xD8AE + o, rw(0xD8AE + s) + rw(0xD8AA + s) / 65536 + 2) pos(0xD8B2 + o, 0xD8B6 + o, 2.5) emu.writeWord(0xD8BA + o, rw(0xD8BA + s), W) emu.writeWord(0xD8BE + o, rw(0xD8BE + s), W)
    emu.writeWord(0xD876 + o, 0, W) emu.writeWord(0xD872 + o, 0, W) end
  if rec and (frame - t0) % 4 == 0 then shot(string.format('%s%05d', rec, frame - t0)) end end, emu.eventType.endFrame)
local function stroke() press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) press({a=true}) end
local function save() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3) end
local function shoot(name, code, c, n) at(function() log = false print(name .. ' ' .. code) poke(code) in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() local t = rw(0x1803) emu.writeWord(0xD856 + t, 9, W) emu.writeWord(0xD852 + t, 9, W) emu.writeWord(0xD9C4, 9, W) emu.writeWord(0xD7F0, 6, W) emu.writeWord(0xD7F2, 6, W) c.name = name v = c end) stroke()
  local k = 0 local function g() k = k + 1 if k > n then return {} end table.insert(q, 1, g) return c.ice and ice == 0 and k % 8 < 4 and {b=true} or {} end q[#q + 1] = g
  at(function() say('end') log = false rec = nil v = nil end) end
local top, boot
at(function() in_cpu(function() boot = emu.createSavestate() end) end) wait(3)
to_game2p() at(function() MIRROR = true end) wait(200)
for i = 1, 2 do at(function() v = {180 * i, 14} end) stroke() wait(700) end save()
local T = {90, 30, {3.5, 13.9, H}, {3.5, 14.6, H}}
shoot('ta', '82E1D7:15', T, 900) shoot('tb', '82E1D7:00', T, 900)
at(function() poke('82E1D7:15') MIRROR = false hole = 149 hset = false v = nil in_cpu(function() emu.loadSavestate(boot) end) end) wait(3)
to_game2p() at(function() MIRROR = true end) wait(200)
local I = function() return {0, 30, {0.875, 2.5}, ice = true} end
save() shoot('i2', '82D843:05', I(), 700) shoot('j2', '82D843:00', I(), 700)
at(function() poke('82D843:05') in_cpu(function() emu.loadSavestate(st) end) end) wait(3) at(function() v = {0, 4} end) stroke() wait(700) save()
shoot('i1', '82D843:05', I(), 700) shoot('j1', '82D843:00', I(), 700)
