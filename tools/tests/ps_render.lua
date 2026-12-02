-- Shows pose frames no run reached: DANCE01's first pose (group 1 entry 7, variant 0: the word pair at $87DBCC =
-- metasprite in bank $89, graphics list in bank $87) is pointed at each target in turn, from a fresh reset, and the
-- screen is shot while the three dancers hold it. TARGETS="ms:list,..." (hex, bank-less); FIRST/LAST pick a slice.
MAXF = 400000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local T = {}
for m, l in (TARGETS or ""):gmatch("(%x+):(%x+)") do T[#T + 1] = {tonumber(m, 16), tonumber(l, 16)} end
local function put(a, v) emu.write(off(a), v & 0xFF, P) emu.write(off(a) + 1, v >> 8, P) end
poke("81C80E:80,81C837:80")
local hit = false
emu.addMemoryCallback(function() hit = true end, emu.callbackType.exec, off(0x83E005), off(0x83E005), emu.cpuType.snes, P)
for i = FIRST or 1, math.min(LAST or #T, #T) do local t = T[i]
  at(function() emu.reset() put(0x87DBCC, t[1]) put(0x87DBCE, t[2]) hit = false end)
  wait(600) press({start=true}) wait(200) for j = 1, 5 do press({down=true}) wait(20) end press({a=true}) wait(200)
  press({a=true}) wait(200) press({a=true})
  local function poll() if not hit then table.insert(q, 1, poll) end end
  at(poll) wait(4) S(string.format('pose_%04X_%04X', t[1], t[2]))
end
