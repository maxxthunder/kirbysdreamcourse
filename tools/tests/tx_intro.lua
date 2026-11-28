-- Kirby Bowl's text: the attract intro left alone (shots every 40 frames) and VRAM/CGRAM dumps of an intro page,
-- for reading the font (tools/tx_text.py). MODE="demo": the title menu's DEMO PLAY, each demo's caption.
MAXF = 12000
function vdump(n)
  at(function()
    local t = {} for a = 0, 0xFFFF do t[#t+1] = string.format('%02x', emu.read(a, emu.memType.snesVideoRam)) end
    print('DUMP ' .. n .. '.vram ' .. table.concat(t))
    t = {} for a = 0, 0x1FF do t[#t+1] = string.format('%02x', emu.read(a, emu.memType.snesCgRam)) end
    print('DUMP ' .. n .. '.cgram ' .. table.concat(t))
  end)
end
wait(1500)
for i = 1, 260 do
  wait(40) S(string.format('f%05d', 1500 + i * 40))
  if i == 20 then vdump('p1') end
end
