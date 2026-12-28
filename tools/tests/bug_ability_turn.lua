-- An ability that keeps its first direction through a warp, US/EU: Wheel landing right after one goes back the way it was started ($82D807
-- loads $D764/$D766, worked out before the turn), and Fireball brakes along its first direction ($D772/$D774, set once at $82C9F5).
-- ROUTES as in route.lua: "index aim:gauge:side:top:fly[:B]/...;...", all strokes from the tee; B is pressed on the pad in that pass. The last stroke
-- is played as shipped and, for Wheel, with FIX. Prints each pass that turns the ball or brakes Fireball, and where the ball comes to rest.
MAXF = 200000
local P = emu.memType.snesPrgRom
local OLD = '82D807:AD,82D808:64,82D809:D7,82D80A:8D,82D80B:D4,82D80C:D9,82D80D:AD,82D80E:66'
local FIX = '82D807:AD,82D808:76,82D809:D7,82D80A:20,82D80B:97,82D80C:D1,82D80D:80,82D80E:04'   -- LDA $D776, JSR wheel_set_speed, skip the rest
local cur, hset, v, aiming, pass, want, old, log, map, st = nil, false, nil, false, 0, 0, nil, false
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function sg(a) local x = rw(a) return x > 32767 and x - 65536 or x end
local function xy() return rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536 end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5C, cur // 8 * 2, W) emu.writeWord(0x6A5E, cur % 8, W) end end)
on(0x0B5AC, function() aiming = true end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) emu.writeWord(0x6B50, v[3], W) emu.writeWord(0x6B52, v[4], W) v = nil pass = 0 old = nil end end)
on(0x1405A, function() pass = pass + 1 end)
on(0x14072, function() if not log then return end local a, vx, vy = rw(0xD9C8), sg(0xD9D4), sg(0xD9D6)
  local d, s, x, y = math.deg(math.atan(vy, vx)) % 360, math.sqrt(vx * vx + vy * vy), xy()
  if a > 0 and (not old or old.a ~= a) then print(string.format('  pass %d ability %d on, direction %.0f speed %.0f at %.2f %.2f', pass, a, d, s, x, y)) end
  if old and a > 0 and s > 0 then local t = math.abs(d - old.d) % 360 if t > 180 then t = 360 - t end
    if t > 20 or a == 3 and rw(0xD762) == 0 then print(string.format('  pass %d direction %.0f > %.0f speed %.0f > %.0f at %.2f %.2f code %02X%s', pass, old.d, d, old.s, s, x, y, rw(0xDA0A), t > 20 and '' or ' brakes')) end end
  if old and old.a > 0 and a == 0 then print(string.format('  pass %d ability over, direction %.0f speed %.0f at %.2f %.2f', pass, d, s, x, y)) end
  old = {a = a, d = d, s = s, t = rw(0xD762)} end)
local function untilf(f, n) local k = 0 local function g() k = k + 1 if f() or k > n then return {} end table.insert(q, 1, g) return {} end q[#q + 1] = g end
local function shoot1(t) if t[5] == 1 then press({up=true}, 4) wait(4) end press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30)
  at(function() v = t aiming = false want = t[6] or 0 end) press({a=true}) end
local function useb() q[#q + 1] = function() local function g() if v == nil and pass >= want - 1 then return {b=true} end table.insert(q, 1, g) return {} end return g() end press({b=true}, 2) end
to_map1p() at(function() in_cpu(function() map = emu.createSavestate() end) end) wait(3)
for hole, route in (ROUTES or "77 166:11:6:6:1/126:43:6:6:0/92:11:6:6:1:128;67 163:60:6:6:0/276:18:6:6:0:60"):gmatch("(%d+) ([^;]+)") do
  at(function() cur = tonumber(hole) hset = false aiming = false in_cpu(function() emu.loadSavestate(map) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end untilf(function() return aiming end, 1500) wait(60)
  local t = {} for one in route:gmatch("[^/]+") do t[#t + 1] = {} for x in one:gmatch("%d+") do table.insert(t[#t], tonumber(x)) end end
  for i = 1, #t - 1 do shoot1(t[i]) wait(60) untilf(function() return aiming end, 4000) wait(60) at(function() local x, y = xy() print(string.format('hole %s stroke %d done, ball %.2f %.2f, in hand %d', hole, i, x, y, rw(0xD9C4))) end) end
  at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for _, fix in ipairs({OLD, FIX}) do if fix == OLD or hole ~= '67' then
    at(function() print(fix == OLD and 'as shipped' or 'put right') log = true pass = 0 in_cpu(function() emu.loadSavestate(st) end)
      poke(fix) end) wait(3)
    shoot1(t[#t]) useb()
    for i = 1, 20 do wait(SHOTGAP or 8) S(hole .. (fix == OLD and 'a' or 'b') .. string.format('%02d', i)) end
    wait(300) at(function() local x, y = xy() print(string.format('  after: ball %.2f %.2f out %d', x, y, rw(0xD9D2))) log = false poke(OLD) end)
  end end
end
