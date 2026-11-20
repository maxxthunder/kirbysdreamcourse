-- US/EU: the course-total score card's YOUR SCORE column ($83CE12, from $83C9FF on the course-clear path $80F509):
-- each hole's score is a $8C object whose wait (high byte of the word from $83CEE7: 18 apart on the US cart, 13 in
-- Europe) runs out before it appears with a sound ($83D106). Reached as in clear.lua (last-hole flag $6A62 = 1, shots
-- tried until the ball drops in); the eight hole scores $D80A.. are set to 1..8 once the ball is in so every hole
-- shows. Prints the frame each score appears and takes a shot every 3 frames from the card's start.
MAXF = 60000
watch(0x83CE12)
local P = emu.memType.snesPrgRom
local o = (0x83D106 >> 16 & 0x7F) * 0x8000 + (0x83D106 & 0x7FFF)
local t0
emu.addMemoryCallback(function() print('score shown at frame', frame, 'card +', t0 and frame - t0) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P)
local function poll() if hits[0x83CE12] > 0 then t0 = frame print('card at frame', frame)
    q = {} for j = 1, 90 do wait(3) S('c' .. j) end return {} end
  table.insert(q, 1, poll) return {a = frame % 20 < 4} end
to_game1p() wait(200)
for h = 1, 2 do shoot(h * 3) wait(700) end
local st, done
at(function() emu.writeWord(0x6A62, 1, W) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for k = 0, (TRIES or 96) - 1 do
  at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) end end) wait(3)
  shoot(k)
  for i = 1, 50 do wait(10) at(function() if not done and rw(0xDA4A) ~= 0 then done = true q = {} print('cup at try', k, 'frame', frame)
    for j = 0, 7 do emu.writeWord(0xD80A + 2 * j, j + 1, W) end
    q[1] = poll end end) end
end
at(function() print('no cup-in') end)
