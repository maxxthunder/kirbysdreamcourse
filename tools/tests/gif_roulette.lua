-- GIF frames: the ability roulette (as roulette.lua): every enemy carries $0B (828A50:0B); shots from the first tee
-- are tried until one hits an enemy, then that shot is replayed with A pressed PRESS (default 40) frames after the
-- roulette starts. Frames f<frame>.png every EVERY (default 3) frames through the replay only.
MAXF = 60000
poke("828A4F:A9,828A50:0B,828A51:00")
local R = 0x828DD2
watch(R)
local rec, on, t0 = false, false, 0
emu.addEventCallback(function()
  if rec and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end
  local f = rw(0x6A06)
  if f ~= 0 and not on then on, t0 = true, frame if rec then print('roulette starts', frame) end end
  if f == 0 and on then on = false if rec then print('roulette ends', frame, 'ability', rw(0xD85A)) end end
end, emu.eventType.endFrame)
shot_search(64, function() return hits[R] > 0 end, function(k, st)
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3) at(function() rec = true print('replay', frame) end) shoot(k)
  local armed = true
  for i = 1, 700 do at(function() if on and armed and frame - t0 >= (PRESS or 40) then armed = false q = {} print('A at', frame) press({a=true}) wait(300)
    at(function() print('end', frame, 'ability', rw(0xD85A)) end) end end) end
end)
