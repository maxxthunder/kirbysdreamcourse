-- Plays whole routes on the real game, US/EU: ROUTES = "index aim:gauge:side:top:fly/aim:...;index ..." (tools/fewest_shots.mjs).
-- Each hole is started with its index poked as in bs_trace.lua; the aim, gauge and spin are poked when the gauge stops, the
-- rest is the game's own. After each stroke prints where the ball lies and the enemies left; "CUP" when it drops in.
-- STILL = frames the ball must lie still before the next stroke (500): with 220 the game sometimes was not ready and a stroke got lost.
-- HELD = an ability (1-10) brought to the first tee; LEFT = frames after which a stroke that is still going is given up ("TIME").
-- ROUND = 1: whole courses in one go, all eight holes in the list: only the first is poked, the game takes the rest from there, the ability
-- in hand included, up to the score card.
-- FILM = k: a picture (f<frame>.png) every 4th frame of each hole's kth stroke, for tools/gif.py.
MAXF = 900000
local P = emu.memType.snesPrgRom
local cur, hset, v, aiming, cup
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x130A4, function() if cur and not hset then hset = true emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5C, cur // 8 * 2, W) emu.writeWord(0x6A5E, cur % 8, W) end end)
on(0x0B5AC, function() aiming = true end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) emu.writeWord(0x6B50, v[3], W) emu.writeWord(0x6B52, v[4], W) v = nil end end)
-- TRACE = n: prints the ball block of the hole's nth stroke, 'L hex' at the launch and 'E pass hex' at the start of each pass (bs_trace.lua's hex)
local stroke, pass, pb = 0, 0, 0
if ROUND then   -- the course's holes and total when the game has added them up ($81C691), and the medal $81C775 gives for it ($81C695: 0 none to 3 gold)
  on(0x0C691, function() local t = {} for i = 0, 7 do t[#t + 1] = rw(0xD80A + 2 * i) end print('course ' .. rw(0x6A5A) + 1 .. ': ' .. table.concat(t, ' ') .. ', total ' .. rw(0xD7E0)) end)
  on(0x0C695, function() print('medal ' .. (emu.getState()["cpu.a"] & 0xFFFF)) end) end
-- a sixth number of a stroke is the pass B goes down in (tools/ability.mjs), poked as the pad's new-button word $006B for $82C875
on(0x0801C, function() if not v then pb = pb + 1 end end)
on(0x14875, function() if want and want > 0 and pb == want then want = 0 emu.write(0x6C, emu.read(0x6C, W) | 0x80, W) end end)
local function blk() local t = {} for a = 0xD9B0, 0xDA7F do t[#t + 1] = string.format('%02x', rd(a)) end for a = 0x6A60, 0x6A7F do t[#t + 1] = string.format('%02x', rd(a)) end return table.concat(t) end
if TRACE then on(0x0801C, function() if stroke == TRACE and not v and pass < 1500 then pass = pass + 1 print('E ' .. pass .. ' ' .. blk()) end end) end
local st
-- the sprite layouts drawn on the way (bank $89 slots, as in en_frames.lua), printed as they first come up
local seen, fresh = {}, {}
local function note() local x = emu.getState()["cpu.x"] local s = emu.readWord(0x5E1C + x, W) + 2 * emu.readWord(0x5D9C + x, W) if not seen[s] then seen[s] = true fresh[#fresh + 1] = string.format('%04X', s) end end
on(0x06596, note) on(0x065D6, note)
to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local prev = -2
local function enemies() local n = 0 for i = 0, rw(0x8B92) * rw(0x8B94) - 1 do local c = rd(0x8390 + i) if c >= 0x40 and c < 0x58 then n = n + 1 elseif c == 8 then return 'cup open' end end return n .. ' enemies' end
for hole, route in ROUTES:gmatch("(%d+) ([^;]+)") do
  local over = false
  if ROUND and tonumber(hole) == prev + 1 and tonumber(hole) % 8 > 0 then   -- the game goes on to this hole by itself: A until its index is in, then time for the tee
    local n, here = 0, tonumber(hole) % 8 local function on1() n = n + 1 local there = rw(0x6A5E) == here if not there and n < 6000 then table.insert(q, 1, on1) end return n % 100 < 4 and not there and {a=true} or {} end q[#q + 1] = on1 wait(TEE or 500)
    at(function() over = false local i = rw(0x6A5A) * 8 + rw(0x6A5E) print('tee of hole ' .. i .. ', in hand ' .. rw(0xD9C4) .. ', counter ' .. rw(0xD82A) .. (i ~= tonumber(hole) and ' WRONG HOLE' or '')) end)
    if PIC then S('t' .. hole) end
  else
    at(function() cur = tonumber(hole) hset = false over = false in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    for i = 1, 3 do press({a=true}) wait(200) end at(function() aiming = false end)
    local n = 0 local function ready() n = n + 1 if not aiming and n < 1200 then table.insert(q, 1, ready) end return {} end q[#q + 1] = ready wait(30)
    if HELD then at(function() emu.writeWord(0xD9C4, HELD, W) end) end
  end
  local k = 0
  for one in route:gmatch("[^/]+") do
    k = k + 1 local mine, t = k, {} for x in one:gmatch("%d+") do t[#t + 1] = tonumber(x) end
    q[#q + 1] = function() -- queue this stroke's presses now, before what follows
      local add = {} local function p(b, c) for i = 1, c do add[#add + 1] = b end end
      if over then return {} end
      if t[5] == 1 then p({up=true}, 4) p({}, 4) end
      p({a=true}, 4) p({}, 40) p({a=true}, 4) p({}, 40) p({a=true}, 4) p({}, 30) p(function() v = t stroke = mine pass = 0 want = t[6] pb = 0 aiming = false cup = false end, 1) p({a=true}, 4) p({}, 60)
      for i = #add, 1, -1 do table.insert(q, 1, add[i]) end return {} end
    local left, still, was = LEFT or 4000, 0, nil   -- over when the ball has lain still for STILL frames
    local function settle() if over then return {} end
      if rw(0xDA4A) ~= 0 then cup = true end
      left = left - 1
      if FILM == mine and left % 4 == 0 then shot(string.format('f%05d', (LEFT or 4000) - left)) end
      local now = rw(0xD9F0) .. ',' .. rw(0xD9F4) .. ',' .. rw(0xD9F8) still = now == was and still + 1 or 0 was = now
      if cup or left == 0 or still > (STILL or 500) then
        print(string.format('hole %s stroke %d %s ball %.2f %.2f counter %d %s%s', hole, mine, one, rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536, rw(0xD82A), enemies(), cup and ' CUP' or left == 0 and ' TIME' or ''))
        if cup then over = true end return {} end
      table.insert(q, 1, settle) return {} end
    q[#q + 1] = settle
    wait(20)
  end
  at(function() if #fresh > 0 then print('SEEN ' .. table.concat(fresh, ' ')) fresh = {} end end)
  if PIC then S('h' .. hole) end
  prev = tonumber(hole)
  if ROUND and tonumber(hole) % 8 == 7 then wait(300) end   -- the game adds up and gives the medal
end
