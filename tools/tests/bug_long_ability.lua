-- Does a shot with an ability ever go on for good? US/EU: on each hole of HOLES (first-last index) a ground shot is played for
-- every aim in AIMS with ability ABIL put in hand and B pressed WAITB frames in (the hook of bug_ufo.lua). A try ends when the
-- ball has lain still for 90 frames or is out or in the cup; one still going after LIM frames is printed with where the ball is.
MAXF = 2000000
local P = emu.memType.snesPrgRom
local cur, hset, v, over, give
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x130A4, function() if cur and not hset then hset = true emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5E, cur % 8, W) end end)
on(0x0B5AC, function() over = true end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v, W) emu.writeWord(0x6B3A, GAUGE or 40, W) emu.writeWord(0x6B50, 6, W) emu.writeWord(0x6B52, 6, W) v = nil end end)
on(0x148A2, function() if give then give = false emu.writeWord(0xD9C4, ABIL or 6, W) emu.writeWord(0xD9CA, 0, W) end end)
local function w8(n, f) local k = 0 local function g() k = k + 1 if f() or k > n then return {} end table.insert(q, 1, g) return {} end q[#q + 1] = g end
local a, b = (HOLES or "0-63"):match("(%d+)-(%d+)")
local mapst, tee
local used, long, worst = 0, 0, 0
to_map1p() at(function() in_cpu(function() mapst = emu.createSavestate() end) end) wait(3)
for h = tonumber(a), tonumber(b) do
  at(function() cur = h hset = false over = false in_cpu(function() emu.loadSavestate(mapst) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end at(function() over = false end) w8(1500, function() return over end) wait(30)
  at(function() in_cpu(function() tee = emu.createSavestate() end) end) wait(3)
  for aim in (AIMS or "0,45,90,135,180,225,270,315"):gmatch("%d+") do local t0
    at(function() in_cpu(function() emu.loadSavestate(tee) end) end) wait(3)
    press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) at(function() v = tonumber(aim) over = false end) press({a=true})
    wait(WAITB or 25) at(function() give = true t0 = frame end) press({b=true}, 3)
    at(function() if rw(0xD9C8) == (ABIL or 6) then used = used + 1 end end)
    local still, was = 0, nil
    w8(LIM or 1500, function() local now = rw(0xD9F0) .. ',' .. rw(0xD9F4) .. ',' .. rw(0xD9F8) still = now == was and still + 1 or 0 was = now over = still > 90 return over or rw(0xDA4A) ~= 0 or rw(0xD9D2) & 1 == 1 end)
    at(function() local n = frame - t0 if not over and n > (LIM or 1500) then long = long + 1 print(string.format('hole %d aim %s: still going after %d, ability %d, ball %.2f %.2f speed %d %d air %d', h, aim, n, rw(0xD9C8),
        rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536, rw(0xD9D4), rw(0xD9D6), rw(0xD9EC))) S('h' .. h .. '_' .. aim)
      elseif n > worst then worst = n print(string.format('longest so far: hole %d aim %s %d frames', h, aim, n)) end end)
  end
end
at(function() print(string.format('ability %d used in %d tries, %d still going', ABIL or 6, used, long)) end)
