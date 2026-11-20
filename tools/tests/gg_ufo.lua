-- UFO time, one-player game: every enemy gives UFO (828A4F:A9,828A50:0A,828A51:00); shots are tried from the first tee
-- until one picks it up, then the ball is played on and B pressed every 18 frames until the UFO is on. Once the UFO is on ($D9C8 = $0A):
-- STEER = a direction held after that (e.g. "left": the UFO turns in circles). FIND=1 snapshots work RAM 8 and 16 frames later and prints the words that went down by the same step both times
-- (the timer candidates). Always prints how long $D9C8 stayed $0A. CODES (hex "addr:val,...") is poked first.
MAXF = 60000
local J = REG == "jp" and 2 or 0
poke("828A4F:A9,828A50:0A,828A51:00")
if CODES then poke(CODES) end
local t0, snaps, ended = nil, {}, false
-- WADDR = list of RAM words: their writes are printed with the PC (the first 4, and any write of 0)
for _, a in ipairs(WADDR or {}) do local n = 0
  emu.addMemoryCallback(function(x, v) if not t0 and frame < 3000 then return end n = n + 1
    if n <= 4 or v == 0 then local s = emu.getState() print(frame, string.format('%04X <- %d pc %02X%04X', a, v, s['cpu.k'], s['cpu.pc'])) end end,
    emu.callbackType.write, a, a, emu.cpuType.snes, W) end
local function snap() local t = {} for a = 0, 0x1FFFE, 2 do t[a] = emu.readWord(a, W) end return t end
emu.addEventCallback(function()
  local u = rw(0xD9C8 + J) == 10
  if u and not t0 then t0 = frame print('UFO on at frame', frame, 'shot', rw(0xD82A + J)) shot('ufo_on') end
  if t0 and FIND and (frame - t0 == 1 or frame - t0 == 9 or frame - t0 == 17) then snaps[#snaps+1] = snap()
    if #snaps == 3 then for a = 0, 0x1FFFE, 2 do local d1, d2 = snaps[1][a] - snaps[2][a], snaps[2][a] - snaps[3][a]
      if d1 == d2 and d1 > 0 and d1 <= 64 then print(string.format('timer? %04X: %d %d %d', a, snaps[1][a], snaps[2][a], snaps[3][a])) end end end end
  if t0 and not u and not ended then ended = true print('UFO off at frame', frame, 'after', frame - t0, 'frames') shot('ufo_off') end
  if t0 and not ended and (frame - t0) % 120 == 0 then shot(string.format('ufo_%04d', frame - t0)) end
end, emu.eventType.endFrame)
shot_search(64, function() return rw(0xD9C4 + J) ~= 0 end, function(k)
  for i = 1, 25 do for j = 1, 18 do at(function() return not t0 and j < 5 and {b=true} or (t0 and STEER and {[STEER]=true}) or {} end) end end   -- B starts the ability (B again lands it)
  for i = 1, (HOLD or 60) do press(STEER and {[STEER]=true} or {}, 15) at(function() if ended then q = {} end end) end
  at(function() print('end: UFO', rw(0xD9C8 + J), 'from', tostring(t0), 'frame', frame, 'CRIPPLE', rw(0x3798)) end)
end)
