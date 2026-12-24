-- Needle in the air with the slip at $82CACF (stores the ground's whole height in $D9F8, the ball's fraction, not $D9FA),
-- US/EU. It is reached when B comes while the ball is in the air and no higher than the ground, as on a bounce. SHOTS =
-- "hole aim:gauge;..." are fly shots: each is played once to find those frames, then again with Needle in hand and B pressed
-- 2 frames before to 5 after the first of them, as shipped and with 82CAD3:FA. Prints the shots where the slip ran and the ball after it.
MAXF = 60000
local P = emu.memType.snesPrgRom
local cur, hset, v, t0, look, ran, give = nil, false, nil, 0, nil, 0, false
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function fx(i, f) local x = rw(i) return (x > 32767 and x - 65536 or x) + rw(f) / 65536 end
local function ball() return string.format('%.3f %.3f z %.4f floor %.4f air %d', fx(0xD9F2, 0xD9F0), fx(0xD9F6, 0xD9F4), fx(0xD9FA, 0xD9F8), fx(0xDA08, 0xDA06), rw(0xD9EC)) end
on(0x130A4, function() if cur and not hset then hset = true emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5E, cur % 8, W) end end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) emu.writeWord(0x6B50, 6, W) emu.writeWord(0x6B52, 6, W) v = nil t0 = frame end end)
on(0x148A2, function() if give then print('  B taken at frame', frame - t0, ball()) emu.writeWord(0xD9C4, 4, W) emu.writeWord(0xD9CA, 0, W) end end)
on(0x14ACF, function() ran = ran + 1 print('  slip at frame', frame - t0, ball()) end)
local mapst, tee
to_map1p() at(function() in_cpu(function() mapst = emu.createSavestate() end) end) wait(3)
for h, aim, gauge in (SHOTS or "0 253:59"):gmatch("(%d+) (%d+):(%d+)") do local L = {}
  at(function() cur = tonumber(h) hset = false in_cpu(function() emu.loadSavestate(mapst) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end wait(900)
  press({up=true}) wait(6) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30)
  at(function() in_cpu(function() tee = emu.createSavestate() end) end) wait(3)
  local function go() at(function() in_cpu(function() emu.loadSavestate(tee) end) end) wait(3)
    at(function() t0 = 1e9 v = {tonumber(aim), tonumber(gauge)} end) press({a=true}) end
  go() for i = 1, 260 do at(function() if frame > t0 + 40 and rw(0xD9EC) ~= 0 and fx(0xDA08, 0xDA06) >= fx(0xD9FA, 0xD9F8) then L[#L + 1] = frame - t0 end end) end
  at(function() print('hole ' .. h .. ' ' .. aim .. ':' .. gauge .. ', at the ground in the air on frames ' .. table.concat(L, ' ')) end)
  for d = -2, 5 do for _, b in ipairs({0xF8, 0xFA}) do
    at(function() emu.write(0x14AD3, b, P) ran = 0 end) go()
    q[#q + 1] = function() local function w() if frame - t0 >= (L[1] or 100) + d then give = true return {b=true} end table.insert(q, 1, w) return {} end return w() end
    press({b=true}, 3) at(function() give = false end)
    for i = 1, 6 do wait(i < 5 and 3 or 90) at(function() if ran > 0 then print(string.format('  %02X +%d %s', b, frame - t0, ball())) end end) end
  end end
end
