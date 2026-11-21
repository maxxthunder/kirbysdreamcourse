-- Kirby Bowl against Kirby's Dream Course: every title-menu entry with the unlock codes on, from a savestate at the
-- title menu: down N times, A, then shots. Also the attract mode after the title (MODE="idle2": frames 4000-12000).
MAXF = 20000
if MODE == "idle2" then wait(4000) for i = 1, 40 do wait(200) S(string.format('j%05d', 4000 + i * 200)) end
else
  poke(REG == "jp" and "88ABC6:80,88ABEF:80" or "81C80E:80,81C837:80")
  local st
  wait(REG == "jp" and 1300 or 600) press({start=true}) wait(200) S('menu')
  at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for n = 0, 5 do
    at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    for k = 1, n do press({down=true}) wait(10) end
    S('m' .. n .. '_cur') press({a=true}) wait(150) S('m' .. n .. '_a') press({a=true}) wait(200) S('m' .. n .. '_b')
    press({down=true}) wait(20) press({a=true}) wait(200) S('m' .. n .. '_c')
  end
end
