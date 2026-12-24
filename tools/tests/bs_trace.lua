-- Ball-sim traces (US/EU) for tools/ballsim_check.mjs: one run, many holes, many shots.
-- HOLES = "0,1,2" (table indexes = course*8 + hole, 0-based); SHOTS = "aim:gauge:side:top:fly;..." played on each hole, or one
-- such list per hole, split by |
-- (aim 0-359 -> $D9B4, gauge 1-63 -> $6B3A, side/top spin 0-12 -> $6B50/$6B52, fly 1 = Up pressed at the tee).
-- The launch values are poked when the gauge stops ($81C04C), before the power, spin and velocity are worked out.
-- EVERY = k logs only every k-th pass (a long shot; such a trace is not for ballsim_check).
-- Lines:  H index width depth / M hex (shape, code, height, edge layers at the tee) / S n aim gauge side top fly /
--         C cell (the CUP option) / L hex (ball block just before the launch) / E pass frame hex (entry of $81801C) / X pass frame hex (return,
--         $82C05A) / T n passes (end of the shot). hex = $D9B0-$DA7F then $6A60-$6A7F.
MAXF = MAXF or 400000
local P = emu.memType.snesPrgRom
local function blk() local t = {}
  for a = 0xD9B0, 0xDA7F do t[#t+1] = string.format('%02x', rd(a)) end
  for a = 0x6A60, 0x6A7F do t[#t+1] = string.format('%02x', rd(a)) end
  return table.concat(t) end
local holes, sets = {}, {}
for h in (HOLES or "0"):gmatch("[^,]+") do holes[#holes+1] = tonumber(h) end
for g in (SHOTS or "0:36:6:6:0"):gmatch("[^|]+") do local shots = {} sets[#sets+1] = shots
  for s in g:gmatch("[^;]+") do local v = {} for x in s:gmatch("[^:]+") do v[#v+1] = tonumber(x) end shots[#shots+1] = v end end
local xd = false
local cur, n, on, idle, aiming, pend, lenmax = nil, 0, false, 0, false, nil, LEN or 1500
emu.addMemoryCallback(function() if not on or n >= lenmax then return end
  n = n + 1 idle = 0 if n % (EVERY or 1) ~= 0 then return end xd = true print(string.format('E %d %d %s', n, frame, blk())) end,
  emu.callbackType.exec, 0x0801C, 0x0801C, emu.cpuType.snes, P)
emu.addMemoryCallback(function() if not on or not xd then return end xd = false   -- one X per logged E
  print(string.format('X %d %d %s', n, frame, blk())) end,
  emu.callbackType.exec, 0x1405A, 0x1405A, emu.cpuType.snes, P)
emu.addMemoryCallback(function() aiming = true end, emu.callbackType.exec, 0x0B5AC, 0x0B5AC, emu.cpuType.snes, P)
emu.addMemoryCallback(function() if pend then local v = pend pend = nil
  emu.writeWord(0xD9B4, v[1], W) emu.writeWord(0x6B3A, v[2], W) emu.writeWord(0x6B50, v[3], W) emu.writeWord(0x6B52, v[4], W)
  print('L ' .. blk()) on = true n = 0 idle = 0 end end,
  emu.callbackType.exec, 0x0C04C, 0x0C04C, emu.cpuType.snes, P)
-- WATCH = "D9C4,6A68": print 'W pass addr value pc' for each write to those WRAM words while a shot is logged
for a in (WATCH or ""):gmatch("[^,]+") do local ad = tonumber(a, 16)
  emu.addMemoryCallback(function(addr, val) if not on and not WATCHALL then return end local s = emu.getState()
    print(string.format('W %d %04X %02X pc %02X%04X', n, addr, val, s['cpu.k'], s['cpu.pc'])) end,
    emu.callbackType.write, ad, ad, emu.cpuType.snes, W) end
local hset = false
emu.addMemoryCallback(function() if cur and not hset then hset = true
  emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5E, cur % 8, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, P)
local function until_(f, max) local k = 0
  local function g() k = k + 1 if f() or k > max then return {} end table.insert(q, 1, g) return {} end
  q[#q+1] = g end
local mapst, teest
to_map1p() at(function() in_cpu(function() mapst = emu.createSavestate() end) end) wait(3)
for hi, h in ipairs(holes) do local shots = sets[hi] or sets[#sets]
  at(function() cur = h hset = false aiming = false in_cpu(function() emu.loadSavestate(mapst) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end
  until_(function() return aiming end, 3000) wait(30)
  at(function() local w, d = rw(0x8B92), rw(0x8B94) print('H', h, w, d)
    -- CUP = cell (hex): the cup put on that cell as $828BC0 does when the last enemy is left (sim: create(..., { cup }))
    if CUP then emu.write(0x8390 + tonumber(CUP, 16), 8, W) print('C ' .. CUP) end
    local t = {} for _, base in ipairs({0x6B90, 0x8390, 0x7390, 0x7B90}) do for a = 0, w * d - 1 do t[#t+1] = string.format('%02x', rd(base + a)) end end
    print('M ' .. table.concat(t))
    in_cpu(function() teest = emu.createSavestate() end) end) wait(3)
  for k, v in ipairs(shots) do
    at(function() in_cpu(function() emu.loadSavestate(teest) end) end) wait(3 + (DELAY or 0))   -- DELAY: frames more at the tee, so the game's clock is elsewhere
    at(function() print('S', k, v[1], v[2], v[3], v[4], v[5]) pend = v on = false end)
    if v[5] == 1 then press({up=true}, 4) end
    press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) press({a=true})
    wait(60)
    until_(function() idle = idle + 1 return idle > (IDLE or 400) or n >= lenmax end, 6000)
    at(function() print('T', k, n, n >= lenmax and 'cut' or '') on = false end)   -- cut: LEN reached, the ball still going
  end
end
