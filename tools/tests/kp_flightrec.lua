-- Run on Kirby Bowl (Japan) + kirbybowl_flightrec.ips, with a runner for any ROM file, REG="jp", and SAVE="<hex of a
-- completed 8 KB save, e.g. from tools/sv_save.py jp>" (optional: without it the battery RAM holds no member file).
-- kirbybowl_flightrec.ips with the debug menu bytes of kirbybowl_debug.ips (81B038-81B03A, poked here; the patch's other
-- change turns the course select into the map select, which these 2P menu inputs do not drive), played as a player would: from a blank save:
-- a 2P game, Start opens the debug menu, page 2: USER DEMO and FLIGHT REC. set to 1, Start closes it;
-- console reset; a new 2P game records from its hole start, player 1 plays one shot; soft reset; the
-- title is left alone until the attract demo plays the recording. The battery RAM is compared at each step, the ball
-- ($D9F2/$D9F6/$D9FA) printed every 20 frames from each hole start (record and replay), $3798 printed.
MAXF = 40000
local demoAt
local P, SR = emu.memType.snesPrgRom, emu.memType.snesSaveRam
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
poke("81B038:C2,81B039:F3,81B03A:88")
local function on(a, fn) emu.addMemoryCallback(fn, emu.callbackType.exec, prg(a), prg(a), emu.cpuType.snes, P) end
local function sram() local t = {} for i = 0, 0x1FFF do t[i] = emu.read(i, SR) end return t end
local function diff(a, b) local r, n = {}, 0 for i = 0, 0x1FFF do if a[i] ~= b[i] then n = n + 1 if #r < 40 then r[#r+1] = string.format('%04X:%02X>%02X', i, a[i], b[i]) end end end return n, table.concat(r, ' ') end
local function sdump(n) local t = {} for i = 0, 0x1FFF do t[#t+1] = string.format('%02x', emu.read(i, SR)) end print('DUMP ' .. n .. ' ' .. table.concat(t)) end
local snaps, holeStart, demo = {}, nil, 0
local function snap(n, prev) at(function() snaps[n] = sram() sdump('sram_' .. n .. '.srm')
  if prev then local c, l = diff(snaps[prev], snaps[n]) print('SRAM', prev, '->', n, 'bytes changed', c, l) end end) end
local hn = 0
on(0x81CF03, function() holeStart = frame hn = hn + 1 print('hole ready, frame', frame, 'C2', rw(0xC2), 'flag 701B48', emu.readWord(0x1B48, SR), 'USER 701B3C', emu.readWord(0x1B3C, SR)) end)
on(0x89E051, function() print('snapshot taken, frame', frame) end)
on(0x81D7C9, function() demo = demo + 1 demoAt = demoAt or frame print('attract demo start', demo, 'frame', frame, 'USER 701B3C', emu.readWord(0x1B3C, SR),
  string.format('buffer 7F:E000 %04X %04X %04X %04X', emu.readWord(0x7FE000, emu.memType.snesMemory), emu.readWord(0x7FE002, emu.memType.snesMemory), emu.readWord(0x7FE004, emu.memType.snesMemory), emu.readWord(0x7FE006, emu.memType.snesMemory))) end)
emu.addEventCallback(function() if holeStart then local f = frame - holeStart
  if f == 300 or f == 420 or f == 600 or f == 800 then shot('hole' .. hn .. '_' .. f) end
  if f >= 0 and f <= 900 and f % 20 == 0 then print(string.format('f+%d C2 %d ball %04X %04X %04X pad %04X C8 %04X BE %04X', f, rw(0xC2), rw(0xD9F2), rw(0xD9F6), rw(0xD9FA), rw(0x67), rw(0xC8), rw(0xBE))) end end end, emu.eventType.endFrame)
local function buf(n) at(function() local t = {} for i = 0, 63, 2 do t[#t+1] = string.format('%04X', emu.readWord(0x7FE000 + i, emu.memType.snesMemory)) end print('BUF', n, table.concat(t, ' ')) end) end
local function reset() press({l=true,r=true,select=true,start=true,p2={l=true,r=true,select=true,start=true}}, 10) end
local function game2p() MIRROR = true wait(600) press({start=true}) wait(120) press({down=true}) wait(30)
  for i = 1, 6 do press({a=true}) wait(170) end press({start=true}) wait(300) press({a=true}) wait(200) at(function() MIRROR = false end) end
-- 1. a 2P game from a blank save; the debug menu: page 2, USER DEMO (row 5) and FLIGHT REC. (row 6) to 1
to_game2p() wait(300) snap('blank')
local both = function(b) local t = {} for k, v in pairs(b) do t[k] = v end t.p2 = b return t end
press(both({start=true})) wait(90) press(both({r=true})) wait(40)
for i = 1, 4 do press(both({down=true})) wait(10) end press(both({right=true})) wait(10)
press(both({down=true})) wait(10) press(both({right=true})) wait(20) S('menu_set')
at(function() print('menu: USER DEMO $ED47', rw(0xED47), 'FLIGHT REC $ED3F', rw(0xED3F)) end)
press(both({start=true}), 2) wait(120) snap('menu_closed', 'blank')
-- 3. soft reset; a new 2P game, recorded; player 1 plays one shot
at(function() emu.reset() end) wait(5) to_game2p() wait(300)
-- a completed file 1 (SAVE = hex of an 8 KB save) is put in battery RAM, the debug settings $1B2E-$1B49 kept
at(function() if SAVE then for i = 0, 0x1FFF do if i < 0x1B2E or i > 0x1B49 then emu.write(i, tonumber(SAVE:sub(i * 2 + 1, i * 2 + 2), 16), SR) end end end end)
at(function() MIRROR = true end) snap('inj', 'menu_closed') S('rec_ready') shoot(0) wait(650) S('rec_after') buf('after shot') snap('recorded', 'inj')
-- 4. soft reset; the title until the attract demo has played
at(function() MIRROR = false end) reset() buf('after reset') for i = 1, 70 do wait(150) at(function() if demoAt and frame > demoAt + 1300 then for k = #q, 1, -1 do if type(q[k]) ~= 'function' then table.remove(q, k) end end end end) end S('end') snap('end', 'recorded')
at(function() local c, l = diff(snaps.blank, snaps['end']) print('SRAM blank -> end bytes changed', c, l) c, l = diff(snaps.inj, snaps['end']) print('SRAM inj -> end bytes changed', c, l) print('prot $3798', rw(0x3798), 'demos', demo) end)
