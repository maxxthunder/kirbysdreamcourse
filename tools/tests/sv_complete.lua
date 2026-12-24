-- The battery save, completed by hand. A new member is made in file 1 (a blank save first), the save is dumped
-- (sram_made.srm), then that file is given what a finished game would leave: progress word 15, flag bits $0F
-- (map intro seen, normal and extra; eight courses done; extra done), a gold medal (3) on all 16 courses. Its checksum
-- is recomputed the way the game does ($81C4B7 / Japan $88A878), the save dumped again (sram_complete.srm) and the
-- console reset. Then: the six unlock flags on the title, the title menu, the members list and file 1's course map.
-- EXTRA=1 picks PLAY EXTRA COURSE. CTRL=1 leaves the checksum one off (the file should be wiped on the reset).
MAXF = 9000
local SR = emu.memType.snesSaveRam
local O, J = REG == "jp" and 0 or 0x10, REG == "jp" and 2 or 0
local function w(a) return emu.readWord(a, SR) end
local function sum(f)   -- the game's file checksum
  local s = 0
  for i = 0, 31 do s = s + w(O + 0x208 + f * 0x40 + i * 2) end
  s = s + w(O + 0x0A + f * 2)
  if REG ~= "jp" then s = s + w(O + f * 2) end
  for r = 0, 399 do local a = O + 0x348 + r * 14
    if emu.read(a, SR) == f then for k = 0, 12, 2 do s = s + w(a + k) end end end
  return (s + 0x1357) & 0xFFFF
end
local function sdump(n) local t = {} for i = 0, 0x1FFF do t[#t+1] = string.format('%02x', emu.read(i, SR)) end print('DUMP ' .. n .. ' ' .. table.concat(t)) end
local function st(t) print(t, string.format('progress %04X flags %04X stored sum %04X computed %04X', w(O), w(O + 0x0A), w(O + 0x1FE), sum(0))) end
to_map1p() wait(60)
at(function() st('made') sdump('sram_made.srm')
  emu.writeWord(O, 15, SR) emu.writeWord(O + 0x0A, w(O + 0x0A) | 0x0F, SR)
  for c = 0, 15 do local a = O + 0x20A + c * 4 emu.writeWord(a, (w(a) & 0xFFFC) | 3, SR) end
  emu.writeWord(O + 0x1FE, (sum(0) + (CTRL or 0)) & 0xFFFF, SR) st('completed') sdump('sram_complete.srm') emu.reset() end)
wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) S('title')
at(function() local t = {} for a = 0xEAA9, 0xEAB3, 2 do t[#t+1] = rw(a + J) end print('flags', table.concat(t, ' ')) st('after reset') end)
press({a=true}) wait(250) S('menu2') if EXTRA then press({down=true}) wait(30) end
press({a=true}) wait(250) S('members') press({a=true}) wait(250) S('members2') press({a=true}) wait(400) S('map')
at(function() print('highest course', rw(0xD7BC + J), 'selected', rw(0xD7BE + J)) end)
-- FIGHT=1: A on the map, where the cursor already is on DEDEDE; then one fly shot at him and what it took off his health
if FIGHT then press({a=true}) wait(1000) S('fight')
  at(function() print('fight: course', rw(0xD7BE + J), 'EAB9', rw(0xEAB9 + J), 'health', rw(0xED2D)) end)
  press({right=true}, 14) press({up=true}, 4) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(22) press({a=true}) wait(520)
  at(function() print('after one fly shot: health', rw(0xED2D)) end) S('fight_after') end
