-- Film frames: Wheel out of a turning warp drives back the way it was going (bug_ability_turn.lua), US/EU, then with a three-byte code: $82D80A calls
-- $82D19A, which works $D764/$D766 out again from the way the ball goes now. Extra course 2 hole 6 (index 77, the only thing written); three strokes from
-- the tee, all with the pad: aim 166 gauge 11 fly, aim 126 gauge 43 (picks up Wheel), aim 92 gauge 11 fly with B in pass 128.
-- Frames a<n>.png (as shipped), b<n>.png (code), n = frames since the savestate before the third stroke. Every turn of over 20 degrees is printed.
MAXF = 60000
local P = emu.memType.snesPrgRom
local hset, aiming, launched, pass, old, st, t0, rec = false, false, false, 0, nil, nil, 0, nil
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function sg(a) local x = rw(a) return x > 32767 and x - 65536 or x end
local function xy() return string.format('%.2f %.2f', rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536) end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, 9, W) emu.writeWord(0x6A5C, 18, W) emu.writeWord(0x6A5E, 5, W) end end)
on(0x0B5AC, function() aiming = true end) on(0x1405A, function() pass = pass + 1 end)
on(0x0C04C, function() if launched then return end launched = true pass = 0 old = nil print(string.format('  shot: aim %d gauge %d spin %d %d', rw(0xD9B4), rw(0x6B3A), rw(0x6B50), rw(0x6B52))) end)
on(0x14072, function() if not rec then return end local vx, vy, a = sg(0xD9D4), sg(0xD9D6), rw(0xD9C8) local d, s = math.deg(math.atan(vy, vx)) % 360, math.sqrt(vx * vx + vy * vy)
  if old and (a ~= old.a or s > 0 and old.s > 0 and math.abs((d - old.d + 180) % 360 - 180) > 20 or s == 0 and old.s > 0) then
    print(string.format('  pass %d (frame %d) ability %d direction %.0f > %.0f speed %.0f > %.0f at %s', pass, frame - t0, a, old.d, d, old.s, s, xy())) end
  old = {d = d, s = s, a = a} end)
emu.addEventCallback(function() if rec and (frame - t0) % 4 == 0 then shot(string.format('%s%05d', rec, frame - t0)) end end, emu.eventType.endFrame)
local function loop(f, m) local n = 0 local function g() n = n + 1 local b = n < (m or 3000) and f(n) if b then table.insert(q, 1, g) return b end return {} end q[#q + 1] = g end
local function stroke(aim, gauge, fly, b)
  loop(function(n) return rw(0xD9B4) ~= aim and (n % 6 == 1 and {right=true} or {}) or nil end) wait(10)
  if fly then press({up=true}, 4) wait(4) end press({a=true}) wait(40) press({a=true}) wait(50)
  if fly then local seen loop(function() local v = rw(0x6B52) seen = seen or v ~= 6 return not (seen and v == 6) and {} or nil end, 300) end
  press({a=true}) at(function() launched = false aiming = false end)
  loop(function() return not (rw(0x6B3A) == gauge - 1 and rw(0x6B3E) == 1) and {} or nil end, 600) press({a=true})
  if b then loop(function() return not (launched and pass >= b - 1) and {} or nil end) press({b=true}, 2) wait(600)
  else wait(60) loop(function() return not aiming and {} or nil end, 4000) wait(60) at(function() print('  at rest ' .. xy() .. ', in hand ' .. rw(0xD9C4)) end) end
end
to_map1p() for i = 1, 3 do press({a=true}) wait(200) end loop(function() return not aiming and {} or nil end) wait(60)
stroke(166, 11, true) stroke(126, 43) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs({{'a', '82D80A:8D 82D80B:D4 82D80C:D9'}, {'b', '82D80A:20 82D80B:9A 82D80C:D1'}}) do
  at(function() print(c[1]) poke(c[2]) in_cpu(function() emu.loadSavestate(st) t0 = frame end) end) wait(3) at(function() rec = c[1] end)
  stroke(92, 11, true, 128) at(function() rec = nil print('  last seen at ' .. xy() .. ', out ' .. rw(0xD9D2)) end)
end
