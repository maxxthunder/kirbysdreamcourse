-- Ability physics, one-player game, course 1 hole 1. Every enemy is made to give ability AB (828A4F LDA #AB); a shot
-- that picks one up is searched for from the first tee, then from that savestate the same shot is replayed once per
-- ability in ABS (default 1..10): DELAY frames after the pickup B is pressed (B uses the ability) and the ball is traced.
-- FLY=1 searches with fly shots (to use the ability in the air). Prints, per ability, the state every STEP frames
-- (speed x/y/z $D9D4/$D9D6/$D9D8, height $D9FA.$D9F8, airborne $D9EC, gravity $DA38, friction $DA3A, timers $D762/$D776)
-- and a summary: frames the ability stayed on ($D9C8), top height, frames airborne, frames until the ball stopped.
MAXF = 90000
local J = REG == "jp" and 2 or 0
poke("828A4F:A9,828A50:01,828A51:00")
local P = emu.memType.snesPrgRom
local function s16(v) return v >= 0x8000 and v - 0x10000 or v end
local function z() return s16(rw(0xD9FA + J)) + rw(0xD9F8 + J) / 65536 end
local ABS = ABS or {1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
watch(0x82C8AD) for _, a in ipairs(WATCH or {}) do watch(a) end
shot_search(64, function() return rw(0xD9C4 + J) ~= 0 end, function(k, st)
  for _, ab in ipairs(ABS) do
    local m
    at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    at(function() emu.write(0x10000 + 0x0A50, ab, P) for a in pairs(hits) do hits[a] = 0 first[a] = nil end end)  -- 828A50 = LoROM $010A50
    shoot(k)
    -- wait for the pickup, then DELAY frames, then B
    local function waitpick() if rw(0xD9C4 + J) == 0 and frame < (m0 or 0) + 1400 then table.insert(q, 1, waitpick) end return {} end
    at(function() m0 = frame end) q[#q+1] = waitpick
    wait(DELAY or 6)
    -- B (2 frames) every 8 frames until the activation $82C8AD (DEC $D9CA) runs
    local function tryb() if hits[0x82C8AD] == 0 and frame < m0 + 1400 then for j = 1, 6 do table.insert(q, 1, {}) end table.insert(q, 1, {b=true}) table.insert(q, 1, {b=true}) table.insert(q, 9, tryb) end return {} end
    q[#q+1] = tryb
    at(function() m = {t0 = first[0x82C8AD] or frame, zmax = z(), air = 0, on = 0, stop = nil, airb = rw(0xD9EC + J), pend = rw(0xD9C4 + J)}
      print(string.format('-- ability %d: pending %d, used at frame %d, airborne %d, speed %04X %04X %04X z %.3f', ab, m.pend, frame, m.airb,
        rw(0xD9D4 + J), rw(0xD9D6 + J), rw(0xD9D8 + J), z())) end)
    for i = 1, (LEN or 400) do at(function()
      local t = frame - m.t0
      local ab_on = rw(0xD9C8 + J)
      if ab_on ~= 0 then m.on = m.on + 1 m.last = t elseif not m.off then m.off = t end
      if rw(0xD9EC + J) ~= 0 then m.air = m.air + 1 end
      if z() > m.zmax then m.zmax = z() end
      local mv = rw(0xD9D4 + J) ~= 0 or rw(0xD9D6 + J) ~= 0 or rw(0xD9D8 + J) ~= 0
      if not mv and not m.stop and t > 4 then m.stop = t end
      if t <= (UPTO or 120) and t % (STEP or 4) == 0 or (TRACEALL and true) then
        print(string.format('%3d ab %2d v %6d %6d %6d z %7.3f air %d g %5d fr %04X t %5d %5d', t, ab_on, s16(rw(0xD9D4 + J)), s16(rw(0xD9D6 + J)),
          s16(rw(0xD9D8 + J)), z(), rw(0xD9EC + J), s16(rw(0xDA38 + J)), rw(0xDA3A + J), s16(rw(0xD762 + J)), s16(rw(0xD776 + J)))) end
    end) end
    at(function()
      local w = {} for a, n in pairs(hits) do w[#w+1] = string.format('%06X=%d', a, n) end
      print(string.format('== ability %d: off at %s (on %d frames, last %s), zmax %.3f, airborne %d, stopped at %s; shot %d lives %d CRIPPLE %d %s', ab, tostring(m.off), m.on,
        tostring(m.last), m.zmax, m.air, tostring(m.stop), rw(0xD82A + J), rw(0xD7F4 + J), rw(0x3798), table.concat(w, ' ')))
      shot(string.format('ab%02d', ab)) end)
  end
end)
