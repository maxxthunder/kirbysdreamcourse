-- Unlock codes on a blank save. CODES (see codes.lua) are applied first. Shots: the title menu, then the course map of
-- a new member; prints the six unlock flags ($EAA9-$EAB3, us/eu addresses) and the highest course ($D7BC).
local P = emu.memType.snesPrgRom
for a, v in (CODES or ""):gmatch("(%x+):(%x+)") do a = tonumber(a, 16) emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), tonumber(v, 16), P) end
local J = REG == "jp" and 2 or 0
wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) S('title')
at(function() local t = {} for a = 0xEAA9, 0xEAB3, 2 do t[#t+1] = rw(a + J) end print('flags', table.concat(t, ' ')) end)
for i = 1, 3 do press({a=true}) wait(250) end
press({a=true,right=true}, 20) wait(20) press({down=true}, 50) wait(10) press({a=true}) wait(300) S('map')
at(function() print('highest course', rw(0xD7BC + J), 'selected', rw(0xD7BE + J)) end)
press({right=true}, 4) wait(60) S('map2')
