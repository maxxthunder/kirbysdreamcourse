-- The ability roulette ($828DD2; enemy type $57 carries ability $0B) in a played game. Every enemy is made to carry
-- $0B (828A50:0B), shots are tried from the first tee until one hits an enemy, then the same shot is replayed
-- twice: hands off (the roulette stops by itself) and with A pressed PRESS frames after it starts.
MAXF = 60000
poke("828A4F:A9,828A50:0B,828A51:00")
local J = REG == "jp" and 2 or 0
local R = 0x828DD2
watch(R)
local on, t0, lastp = false, 0, -1
emu.addEventCallback(function()
  local f, p = rw(0x6A06 + J), rw(0xD9C4 + J)
  if f ~= 0 and not on then on, t0 = true, frame print('roulette starts, frame', frame, 'pending', p) end
  if f == 0 and on then on = false print('roulette ends after', frame - t0, 'frames, pending', p, 'ability', rw(0xD85A + J)) end
end, emu.eventType.endFrame)
shot_search(64, function() return hits[R] > 0 end, function(k, st)
  wait(420) S('auto') at(function() print('later: ability', rw(0xD85A + J), 'pending', rw(0xD9C4 + J)) end)
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3) shoot(k)
  local armed = true
  for i = 1, 700 do at(function() if on and armed and frame - t0 >= (PRESS or 40) then armed = false q = {} press({a=true}) wait(200) S('pressed')
    at(function() print('later: ability', rw(0xD85A + J), 'pending', rw(0xD9C4 + J)) end) end end) end
end)
