-- Is the game a pure function of input and the random state? One-player game, course 1 hole 1: from one savestate at
-- the tee the same SHOTS shots (shoot(0..SHOTS-1), 600 frames apart) are played RUNS times; run 2 is a repeat, run 3 first writes SEED (default $1234)
-- into $79 and run 4 freezes the random routine (CODES, default the two state stores made loads). Per run: the first
-- random values with their callers, the number of calls, a checksum of the object tables ($5000-$65FF) every 100 frames,
-- where the ball stopped and the shot count. LEN = frames per run.
MAXF = 60000
local J = REG == "jp" and 2 or 0
local RNG = REG == "jp" and 0x8087DF or 0x8087DD
local P = emu.memType.snesPrgRom
local o = (RNG >> 16 & 0x7F) * 0x8000 + (RNG & 0x7FFF)
local log, n = {}, 0
emu.addMemoryCallback(function() local sp = emu.getState()['cpu.sp'] n = n + 1
  if #log < (NLOG or 12) then log[#log+1] = string.format('%06X', ((rd(sp + 1) | rd(sp + 2) << 8 | rd(sp + 3) << 16) - 3) & 0xFFFFFF) end end,
  emu.callbackType.exec, o, o, emu.cpuType.snes, P)
local vals = {}
emu.addMemoryCallback(function() if #vals < (NLOG or 12) then vals[#vals+1] = string.format('%02X', emu.getState()['cpu.a'] & 0xFF) end end,
  emu.callbackType.exec, o + 0x37, o + 0x37, emu.cpuType.snes, P)
local function sum() local s = 0 for a = 0x5000, 0x65FE, 2 do s = (s * 31 + emu.readWord(a, W)) % 1000000007 end return s end
local st, saved = nil, {}
local FREEZE = CODES or (REG == "jp" and "8087F5:AD,80880C:AD" or "8087F3:AD,80880A:AD")
local function rom(s, keep) for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16) local off = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
  if keep then saved[off] = saved[off] or emu.read(off, P) end emu.write(off, tonumber(v, 16), P) end end
to_game1p() wait(300) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for r = 1, (RUNS or 4) do
  local sums = {}
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() for off, v in pairs(saved) do emu.write(off, v, P) end
    if r == 3 then emu.writeWord(0x79, SEED or 0x1234, W) end
    if r == 4 then rom(FREEZE, true) end
    log, vals, n = {}, {}, 0 end)
  for k = 0, (SHOTS or 4) - 1 do shoot(k) wait(600) end
  for i = 1, (LEN or 900) do at(function() if i % 100 == 0 then sums[#sums+1] = sum() end end) end
  at(function()
    print(string.format('run %d: %d calls; first values %s from %s', r, n, table.concat(vals, ' '), table.concat(log, ' ')))
    print(string.format('  ball at %04X,%04X shot %d state %04X %02X CRIPPLE %d sums %s', rw(0xD9F2 + J), rw(0xD9F6 + J), rw(0xD82A + J), rw(0x79), rd(0x7B), rw(0x3798), table.concat(sums, ' ')))
    shot(string.format('run%d', r)) end)
end
