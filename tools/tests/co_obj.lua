-- Object codes spawned on course 1 hole 1 (US/EU addresses; JP not supported). The hole's object layer
-- (layer 2, unpacked to $7E8390 by $82B22D) gets code C written into cell CELL (default 3*12+8, the Waddle Dee
-- right of the tee) from an exec callback at $82B234, after the unpack and before the object scan $82B328.
-- CODES = "53,54" (hex) is the list; a code followed by '!' also gets its $82BDBC type word set to $0049 (the
-- enemy object) so codes the table skips can spawn. For each: from a savestate on the course map, enter the
-- hole, shoot S1 (default 3), and screenshot the start (<c>_a), mid-shot (<c>_b) and end (<c>_c). Prints the
-- ability Kirby holds ($D85A) and pending ($D9C4), and whether the deliberate hang $80C843 ran.
MAXF = 200000
local P = emu.memType.snesPrgRom
local CELL = CELL or 3 * 12 + 8
local inj
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
emu.addMemoryCallback(function() if inj then emu.write(0x8390 + CELL, inj, W) end end, emu.callbackType.exec, prg(0x82B234), prg(0x82B234), emu.cpuType.snes, P)
watch(0x80C843)
local list = {}
for c in (CODES or "53"):gmatch("[^,]+") do list[#list + 1] = c end
local st
to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs(list) do
  local code, force = tonumber(c:sub(1, 2), 16), c:find('!') ~= nil
  local n = string.format('%02X%s', code, force and 'f' or '')
  at(function()
    inj = code
    local t = prg(0x82BDBC + code * 2)
    if force then emu.write(t, 0x49, P) emu.write(t + 1, 0, P) end
    in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end wait(300) S(n .. '_a')
  shoot(S1 or 3) wait(60) S(n .. '_b') wait(400) S(n .. '_c')
  at(function() print(string.format('%-3s ball at rest %.3f %.3f %.3f  tomatoes %d  cell %02X', n, rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536, rw(0xD9FA) + rw(0xD9F8) / 65536, rw(0xD7F0), rd(0x8390 + CELL))) end)
  at(function() print(n, 'ability', rw(0xD85A), 'pending', rw(0xD9C4), 'hang', hits[0x80C843], 'objs', rd(0x6A08))
    local t = prg(0x82BDBC + code * 2) if force then emu.write(t, 0xFF, P) emu.write(t + 1, 0xFF, P) end end)
end
-- SEARCH=n: instead, with the first code, try shoot(k) for k = 0..n-1 and print the ability after each (aim finder)
if SEARCH then
  q = {} local code = tonumber(list[1]:sub(1, 2), 16)
  to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for k = 0, SEARCH - 1 do
    at(function() inj = code in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    for i = 1, 3 do press({a=true}) wait(200) end wait(300)
    shoot(k) wait(400) at(function() print('k', k, 'ability', rw(0xD85A), 'pending', rw(0xD9C4)) end)
  end
end
