-- King Dedede beaten and the ball out of bounds on the same shot, US/EU. $87E7DA looks at the ball first ($D876 bit 0, out of
-- bounds: $87E7FB, no lives left = lost) and only then at his health. Fight reached as in sd_dd.lua; from one savestate
-- at its start the same shot is played with his health set to 0 in flight, and for OUT cases the out bit set at the check.
-- Prints where the fight went: win $87E86D, lost $87E83F, next shot $87E77F, and lives. Then HALF: $EAB9 = 1 with a real hit poked in.
MAXF = 60000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local out, arm = false, nil
emu.addMemoryCallback(function() if out then emu.writeWord(0xD876, rw(0xD876) | 1, W) end end, emu.callbackType.exec, off(0x87E7DA), off(0x87E7DA), emu.cpuType.snes, P)
emu.addMemoryCallback(function() if arm then local fl = rw(0xDA06) + rw(0xDA08) * 65536 + arm arm = nil
  for i = 0, 6, 2 do emu.writeWord(0xD9F0 + i, rw(0xED2F + i), W) end
  emu.writeWord(0xD9F8, fl & 0xFFFF, W) emu.writeWord(0xD9FA, fl >> 16, W) end end, emu.callbackType.exec, off(0x87EEF8), off(0x87EEF8), emu.cpuType.snes, P)
for _, a in ipairs({0x87E7DA, 0x87E86D, 0x87E83F, 0x87E77F}) do watch(a) end
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900)
local st at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs({{'health 0, in bounds, 0 lives', 0, false, 0}, {'health 0, out, 0 lives', 0, true, 0}, {'health 0, out, 2 lives', 0, true, 2},
  {'hit from high, normal', nil, false, 2, 0}, {'hit from high, EAB9 = 1', nil, false, 2, 1}}) do
  local b
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() b = {} for a, n in pairs(hits) do b[a] = n end out = c[3] emu.writeWord(0xD7F4, c[4], W) if c[5] then emu.writeWord(0xEAB9, c[5], W) end end)
  shoot(5) wait(2) at(function() if c[2] then emu.writeWord(0xED2D, c[2], W) else arm = 0x1A000 end end)
  wait(700)
  at(function() out = false print(string.format('%-30s checks %d win %d lost %d next shot %d  health %d lives %d', c[1], hits[0x87E7DA] - b[0x87E7DA],
    hits[0x87E86D] - b[0x87E86D], hits[0x87E83F] - b[0x87E83F], hits[0x87E77F] - b[0x87E77F], rw(0xED2D), rw(0xD7F4))) S('d' .. _) end)
  if c[3] and c[4] == 2 then for i = 1, 2 do shoot(5) wait(700) at(function() print('   shot', i, 'after that: win', hits[0x87E86D] - b[0x87E86D], 'lives', rw(0xD7F4)) end) end end
end
