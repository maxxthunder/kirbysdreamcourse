-- US/EU: the DEMO PLAY controller picture ($849426 draws A/B/Y/X from the frame pieces $899245-$899258, attribute
-- bytes $899247/$89924C/$899251/$899256). Plays the Stone demo (as angdir.lua) and takes a shot every 10 frames,
-- printing the demo's pad word $0067 each time, plus CGRAM at the first shot.
MAXF = 4000
wait(600) press({start=true}) wait(200) press({down=true}) wait(20) press({down=true}) wait(20) press({a=true}) wait(250)
press({down=true}) wait(25) press({down=true}) wait(25) press({a=true})
wait(100)
for i = 1, 90 do wait(10) at(function() print('d' .. i, frame, string.format('pad %04X', rw(0x67))) end) S('d' .. i)
  if i == 1 then at(function() local t = {} for a = 0, 0x1FF do t[#t+1] = string.format('%02x', emu.read(a, emu.memType.snesCgRam)) end print('DUMP d1.cgram ' .. table.concat(t)) end) end end
