-- Two players shooting at each other, US/EU: 2P hole HOLE (0-31), TURNS strokes, seed SEED. Each stroke is aimed at the other ball (within SPREAD
-- degrees) or, one time in three, anywhere; power, fly, ability in hand and the pass B goes down in are random (AB = one ability only, 0 = none).
-- Aim, gauge and ability are poked, the rest is the game's own. A line a stroke: who, the ability, the shot, then before > after of both balls,
-- stars, tomatoes and abilities, and the frames it took. "STUCK" = the ball still moving after LIMIT frames,
-- "HIT": the balls touched, with what each was at that moment ($D85A: 0 plain, 1-10 an ability in use, $0C-$15 a hurt look), who was hit and the
-- abilities in hand; "HANG": one of the two endless loops of $82C481 and $82C5DF (a pair of states their tables do not have) was reached.
-- FORCE = {hitter, hit}: puts these two states in just as the balls touch.
-- "NO LAUNCH" = the presses started no stroke. A stroke is over when the ball update has not run for 400 frames.
MAXF = 200000
local P = emu.memType.snesPrgRom
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local hset, v, want, pb, n, last = false, nil, 0, 0, 0, 0
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, (HOLE or 0) // 8, W) emu.writeWord(0x6A5E, (HOLE or 0) % 8, W) end end)
on(0x0C04C, function() if v then emu.writeWord(0xD9B4, v.aim, W) emu.writeWord(0x6B3A, v.pow, W) v = nil end end)
on(0x0801C, function() if not v then pb = pb + 1 last = frame end end)
on(0x14875, function() if want > 0 and pb >= want then want = 0 emu.write(0x6C, emu.read(0x6C, W) | 0x80, W) end end)
on(0x143B2, function() local a, b = rw(0x1803), rw(0x1807) if FORCE then emu.writeWord(0xD85A + a, FORCE[1], W) emu.writeWord(0xD85A + b, FORCE[2], W) end print(string.format('  HIT P%d is %X, hits P%d who is %X, in hand %d and %d, tomatoes %d/%d', a // 2 + 1, rw(0xD85A + a), b // 2 + 1, rw(0xD85A + b), rw(0xD852 + a), rw(0xD852 + b), rw(0xD7F0), rw(0xD7F2))) end)
local cost = nil on(0x1ABC5, function() if cost then local p = (emu.getState()["cpu.a"] & 0xFF) // 2 + 1 cost[p] = cost[p] + 1 end end)   -- what $82C3B2 takes
on(0x143C5, function() cost = {0, 0} end) on(0x143FB, function() if cost then print('  costs P1 ' .. cost[1] .. ', P2 ' .. cost[2]) cost = nil end end)
local hung for _, o in ipairs({0x144A5, 0x14600}) do on(o, function() if emu.getState()["cpu.ps"] & 1 == 1 and not hung then hung = true print('HANG') emu.stop(1) end end) end
math.randomseed(SEED or 1)
local function pos(x) return rw(0xD8AE + x) + rw(0xD8AA + x) / 65536, rw(0xD8B6 + x) + rw(0xD8B2 + x) / 65536, (rw(0xD8BE + x) + rw(0xD8BA + x) / 65536) end
local function all() local t = {} for x = 0, 2, 2 do local a, b, c = pos(x) t[#t + 1] = string.format('%.2f,%.2f,%.2f', a, b, c) end
  return table.concat(t, ' ') .. string.format(' stars %d/%d tom %d/%d ab %d/%d', rw(0xD7E0), rw(0xD7E2), rw(0xD7F0), rw(0xD7F2), rw(0xD856), rw(0xD858)) end
to_game2p() at(function() MIRROR = true end) wait(200)
local function turn()
  local t, o = rw(0x1803), 2 - rw(0x1803) if t > 2 then t = t % 2 * 2 end
  local tx = t local x0, y0 = pos(tx) local x1, y1 = pos(o)
  local aim = math.random(0, 359)
  if math.random(3) > 1 then aim = (math.floor(math.deg(math.atan(y1 - y0, x1 - x0)) + 0.5) + math.random(-(SPREAD or 6), SPREAD or 6)) % 360 end
  local ab = AB or math.random(0, 10) local s = {aim = aim, pow = math.random(12, 63)} local fly = math.random(4) == 1
  if rw(0xD7F0 + tx) < 2 and KEEP ~= 0 then emu.writeWord(0xD7F0 + tx, 6, W) end
  emu.writeWord(0xD856 + tx, ab, W) emu.writeWord(0xD9C4, ab, W)
  local press1 = ab > 0 and math.random(3, 60) or 0
  local before, f0 = all(), nil
  local add = {} local function p(b, c) for i = 1, c do add[#add + 1] = b end end
  if fly then p({up=true}, 4) p({}, 4) end
  p({a=true}, 4) p({}, 40) p({a=true}, 4) p({}, 40) p({a=true}, 4) p({}, 30)
  p(function() v = s want = press1 pb = 0 f0 = frame last = frame end, 1) p({a=true}, 4)
  n = n + 1 local me = n
  local function finish() local stuck = frame - f0 >= (LIMIT or 6000)
    if frame - last < 400 and not stuck then table.insert(q, 1, finish) return {} end
    print(string.format('%d P%d (%d) aim %d pow %d%s ab %d B %d | %s > %s | %d frames hole %d%s', me, t // 2 + 1, rw(0x1803), s.aim, s.pow, fly and ' fly' or '', ab, press1, before, all(), frame - f0, rw(0x6A5E), stuck and ' STUCK' or v and ' NO LAUNCH' or ''))
    if stuck or SHOTS then shot((stuck and 'stuck' or 't') .. me) end
    return {} end
  p(finish, 1) p({}, 30)
  if me < (TURNS or 30) then p(function() turn() return {} end, 1) end
  for i = #add, 1, -1 do table.insert(q, 1, add[i]) end
  return {}
end
q[#q + 1] = turn
