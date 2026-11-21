-- Kirby Bowl against Kirby's Dream Course: the same screens on each cart. MODE="idle": a shot every 100 frames
-- for 4000 frames with no input (intro, title, attract demos). Otherwise: title menu -> members list -> name entry ->
-- course map -> tee -> pause, then (MODE="2p") the two-player menus.
MAXF = 9000
if MODE == "idle" then for i = 1, 40 do wait(100) S(string.format('i%04d', i * 100)) end
else
  local boot = REG == "jp" and 1300 or 600
  wait(boot) S('title') press({start=true}) wait(200) S('menu')
  for i = 1, 3 do press({a=true}) wait(250) S('a' .. i) end
  press({a=true,right=true}, 20) wait(20) press({down=true}, 50) wait(10) S('name') press({a=true}) wait(250) S('map0')
  wait(150) S('map1')
  for i = 1, 3 do press({a=true}) wait(200) S('g' .. i) end
  wait(300) S('tee') press({start=true}) wait(60) S('pause') press({down=true}) wait(20) S('pause2')
  press({start=true}) wait(60)
  for i = 1, 4 do press({a=true}) wait(40) end S('aim') wait(200) S('shot1') wait(200) S('shot2')
end
