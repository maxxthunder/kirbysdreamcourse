-- Which sprite layouts of the game's objects (enemies, Dedede, scenery, scenes) are ever drawn, US: logs every slot of the bank $89 frame
-- tables (table $5E1C,X + 2 * frame $5D9C,X) read by the two drawers, $80E596 and $80E5D6, and prints them at the end of each part.
-- SCENE=demo: DEMO PLAY demos ONLY="1,2,..." (1-20). SCENE=codes: course 1 hole 1 with each of CODES (hex) by the tee, shot at with
-- each of KS (aim offsets as in shoot) and ability ABIL in hand. SCENE=intro: the course intros and OPENING are left to the demos.
MAXF = 900000
local P = emu.memType.snesPrgRom
local seen, tag = {}, ''
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function note() local x = emu.getState()["cpu.x"] local s = emu.readWord(0x5E1C + x, W) + 2 * emu.readWord(0x5D9C + x, W) if not seen[s] then seen[s] = tag end end
for _, a in ipairs({0x80E596, 0x80E5D6}) do emu.addMemoryCallback(note, emu.callbackType.exec, off(a), off(a), emu.cpuType.snes, P) end
local function report() at(function() local l = {} for s in pairs(seen) do l[#l + 1] = s end table.sort(l) for i, s in ipairs(l) do l[i] = string.format('%04X', s) end print('SEEN ' .. table.concat(l, ' ')) end) end
if SCENE == 'demo' then
  for k in (ONLY or "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20"):gmatch("%d+") do k = tonumber(k)
    at(function() emu.reset() end)
    wait(600) press({start=true}) wait(200) for j = 1, 2 do press({down=true}) wait(20) end press({a=true}) wait(200)
    for j = 1, (k - 1) // 5 do press({down=true}) wait(20) end for j = 1, (k - 1) % 5 do press({right=true}) wait(20) end
    press({a=true}) wait(DEMOF or 2400)
  end
elseif SCENE == 'codes' then
  local inj, give, st
  emu.addMemoryCallback(function() if inj then emu.write(0x8390 + 44, inj, W) end end, emu.callbackType.exec, off(0x82B234), off(0x82B234), emu.cpuType.snes, P)
  emu.addMemoryCallback(function() if give then give = false emu.writeWord(0xD9C4, ABIL, W) emu.writeWord(0xD9CA, 0, W) end end, emu.callbackType.exec, 0x148A2, 0x148A2, emu.cpuType.snes, P)
  to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for c in (CODES or "40,41,42,43,44,45,46,47,48,49,4A,4B,4C,4D,4E,4F,50,51,52,57,80,84,88,8C,90,94,AC,AD,AE,70,78,98,B0"):gmatch("%x+") do for k in (KS or "3,0"):gmatch("%d+") do
    at(function() inj = tonumber(c, 16) in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    for i = 1, 3 do press({a=true}) wait(200) end wait(300) shoot(tonumber(k)) wait(15)
    if ABIL then at(function() give = true end) press({b=true}, 3) end wait(500)
  end end
end
report()
