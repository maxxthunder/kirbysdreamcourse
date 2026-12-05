-- The random routine in the King Dedede fight (US/EU), reached as in dedede.lua. From one savestate once the fight is
-- on, RUN k replays LEN frames of the same input (FLY shots every 600 frames): 1 as is, 2 a repeat, 3 with $79 = SEED
-- (default $1234) written first, then one run per entry of the CODES list (ROM bytes, e.g. "878A6B:00"). Every 100
-- frames it logs Dedede's box ($ED2F/$ED33), the two minion slots $ED51/$ED53 with their object types ($4E1C + slot),
-- the random calls so far and a screenshot at frame SHOTAT (default 800); a run where one frame makes over 200 calls is reported as hung.
MAXF = 100000
local RNG = 0x8087DD
local P = emu.memType.snesPrgRom
local o = (RNG >> 16 & 0x7F) * 0x8000 + (RNG & 0x7FFF)
local n, nf, maxf, picks = 0, 0, 0, {}
emu.addMemoryCallback(function() n = n + 1 nf = nf + 1 end,
  emu.callbackType.exec, o, o, emu.cpuType.snes, P)
emu.addEventCallback(function() if nf > maxf then maxf = nf end nf = 0 end, emu.eventType.endFrame)
-- each minion spawn ($878A82: X = 0 or 2 picks type $DC or $DD)
local sp = (0x878A82 >> 16 & 0x7F) * 0x8000 + (0x878A82 & 0x7FFF)
emu.addMemoryCallback(function() picks[#picks+1] = string.format('%d', emu.getState()['cpu.x'] // 2) end,
  emu.callbackType.exec, sp, sp, emu.cpuType.snes, P)
local saved = {}
local function rom(s) for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16) local off = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
  saved[off] = saved[off] or emu.read(off, P) emu.write(off, tonumber(v, 16), P) end end
local function slot(s) if s >= 0x8000 then return '--' end return string.format('%02X', rw(0x4E1C + s)) end
local runs = {'', '', 'SEED'} for _, c in ipairs(CODES or {}) do runs[#runs+1] = c end
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900)
local st
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for r, what in ipairs(runs) do
  local trace
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() for off, v in pairs(saved) do emu.write(off, v, P) end saved = {}
    if what == 'SEED' then emu.writeWord(0x79, SEED or 0x1234, W) elseif what ~= '' then rom(what) end
    n, maxf, picks, trace = 0, 0, {}, {} end)
  local f = 0
  for k = 1, (LEN or 3000) // 600 do
    FLY = true shoot(k * 5)
    for i = 1, 6 do wait(94) at(function() f = f + 100
      trace[#trace+1] = string.format('%d:%04X,%04X %s%s', f, rw(0xED2F), rw(0xED33), slot(rw(0xED51)), slot(rw(0xED53)))
      if f == (SHOTAT or 800) then shot(string.format('run%d_%d', r, f)) end end) end
  end
  at(function()
    print(string.format('run %d [%s]: %d calls, most in a frame %d%s, health %d, minion picks %s', r, what, n, maxf,
      maxf > 200 and ' HUNG' or '', rw(0xED2D), table.concat(picks, '')))
    print('  ' .. table.concat(trace, ' ')) shot('run' .. r) end)
end
