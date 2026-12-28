-- Landing on a gentle push tile ($10-$13), US/EU: $82A7DD should add a part of the fall speed (word pairs at $80DDE3: factor, limit; the plain ball's
-- 25 and 200, Wheel's 6 and 50). Wheel's index is 2 where a pair takes 4, the sign of the fall is not taken off, so the product is always over the
-- limit, and then $82A82E takes the factor for the limit. Extra course 2 hole 7 (index 78, right after hole 6 with its Wheel enemy) from the tee:
-- SHOTS = "ability aim:gauge:B;...", fly shots, the ability put in hand; each as shipped, then with FIX. Prints what is added and the way before and after.
MAXF = 60000
local P = emu.memType.snesPrgRom
local OLD, FIX = '82A80A:02,82A82F:02', '82A80A:04,82A82F:04'
local hset, v, pass, st, log, was, add = false, nil, 0, nil, false, nil, nil
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function sg(a) local x = rw(a) return x > 32767 and x - 65536 or x end
local function way() return string.format('%d,%d (%.1f degrees)', sg(0xD9D4), sg(0xD9D6), math.deg(math.atan(sg(0xD9D6), sg(0xD9D4)))) end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, 9, W) emu.writeWord(0x6A5E, 6, W) end end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v[2], W) emu.writeWord(0x6B3A, v[3], W) emu.writeWord(0xD852, v[1], W) emu.writeWord(0xD9C4, v[1], W) v = nil pass = 0 log = true end end)
on(0x14056, function() pass = pass + 1 end)
on(0x127FE, function() was = way() .. ', falling ' .. sg(0xD9D8) end)
on(0x12830, function() local c = emu.getState() local d = c['cpu.d'] add = {rw(d + 2), rw(d + 4), c['cpu.a'] & 0xFFFF} end)
on(0x14062, function() if add and log then print(string.format('  pass %d code %02X ability %d, %s: factor %d, limit %d, adds %d > %s', pass, rw(0xDA0A), rw(0xD9C8), was, add[1], add[2], add[3], way())) log = false end add = nil end)
to_game1p() wait(500) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for ab, a, g, b in (SHOTS or "0 52:57:0;6 101:30:28;6 85:55:35"):gmatch("(%d+) (%d+):(%d+):(%d+)") do for _, p in ipairs({OLD, FIX}) do
  at(function() print(string.format('ability %s aim %s gauge %s, %s', ab, a, g, p == OLD and 'as shipped' or 'put right')) poke(p) log = false in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  press({up=true}, 4) wait(4) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) at(function() pass = 0 v = {tonumber(ab), tonumber(a), tonumber(g)} end) press({a=true})
  local k = 0 local function go() k = k + 1 if k > 330 then return {} end table.insert(q, 1, go) return not v and b ~= '0' and pass == b - 1 and {b=true} or {} end q[#q + 1] = go
  at(function() print(string.format('  later: ball %.2f %.2f', rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536)) end) if PICS then S(ab .. '_' .. a .. (p == OLD and 'a' or 'b')) end end end
