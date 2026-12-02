-- The random number routine (US $8087DD, Japan $8087DF; state $79-$7B). Logs every call with its caller (the JSL's
-- return address read off the stack) and every write to $79-$7C with the PC, per phase, and how many calls each frame
-- had. SCENE = "title" (title left alone: the attract demos), "game" (one-player game, shots from the first tee),
-- "game2p" (two-player game, MIRROR pads) or "demo" (DEMO PLAY, the Stone demo). LEN = frames watched after the setup.
MAXF = 60000
local J = REG == "jp" and 2 or 0
local RNG = REG == "jp" and 0x8087DF or 0x8087DD
local P = emu.memType.snesPrgRom
local o = (RNG >> 16 & 0x7F) * 0x8000 + (RNG & 0x7FFF)
local calls, perframe, nthis, phase, writes = {}, {}, 0, 'boot', {}
emu.addMemoryCallback(function()
  local s = emu.getState() local sp = s['cpu.sp']
  local ret = rd(sp + 1) | rd(sp + 2) << 8 | rd(sp + 3) << 16
  local key = phase .. string.format(' %06X', (ret - 3) & 0xFFFFFF)   -- the JSL itself
  calls[key] = (calls[key] or 0) + 1 nthis = nthis + 1
end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
-- the first NLOG calls: the state before and the value returned (A at the RTL)
local nlog, before = 0, nil
emu.addMemoryCallback(function() before = string.format('%04X %02X', rw(0x79), rd(0x7B)) end, emu.callbackType.exec, o + 1, o + 1, emu.cpuType.snes, P)
emu.addMemoryCallback(function() nlog = nlog + 1 if nlog <= (NLOG or 0) then
  print(string.format('rng %d frame %d state %s -> %04X, after %04X %02X', nlog, frame, before, emu.getState()['cpu.a'], rw(0x79), rd(0x7B))) end end,
  emu.callbackType.exec, o + 0x37, o + 0x37, emu.cpuType.snes, P)
emu.addMemoryCallback(function(a, v)
  local s = emu.getState() local key = phase .. string.format(' %04X pc %02X%04X', a & 0xFFFF, s['cpu.k'], s['cpu.pc'])
  if not writes[key] then print(frame, 'write', key, string.format('%02X', v)) end
  writes[key] = (writes[key] or 0) + 1
end, emu.callbackType.write, 0x79, 0x7C, emu.cpuType.snes, W)
emu.addEventCallback(function() perframe[nthis] = (perframe[nthis] or 0) + 1 nthis = 0 end, emu.eventType.endFrame)
local function dumpall()
  local k = {} for key in pairs(calls) do k[#k+1] = key end table.sort(k)
  for _, key in ipairs(k) do print('call', key, calls[key]) end
  local n = {} for c in pairs(perframe) do n[#n+1] = c end table.sort(n)
  local t = {} for _, c in ipairs(n) do t[#t+1] = c .. ':' .. perframe[c] end print('calls per frame (calls:frames)', table.concat(t, ' '))
  print(string.format('state $79 %04X $7B %02X', rw(0x79), rd(0x7B)))
end
local function ph(n) at(function() phase = n print('phase', n, 'frame', frame, string.format('state $79 %04X $7B %02X', rw(0x79), rd(0x7B))) end) end
local S = SCENE or "title"
if S == "title" then ph('title') wait(LEN or 8000)
elseif S == "demo" then wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) press({down=true}) wait(20) press({down=true}) wait(20) press({a=true}) wait(250)
  press({down=true}) wait(25) press({down=true}) wait(25) ph('demo') press({a=true}) wait(LEN or 2600)
elseif S == "game2p" then ph('menu') to_game2p() ph('game2p') for k = 0, (SHOTS or 6) - 1 do MIRROR = true shoot(k) wait(500) end
else ph('menu') to_game1p() ph('game') for k = 0, (SHOTS or 6) - 1 do shoot(k) wait(600) end end
at(dumpall)
