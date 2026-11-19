-- A cleared course and game over, US/EU, from a one-player game on a new member (MODE="clear" or "over").
-- clear: two fixed shots on course 1 hole 1 knock out the enemies (the last one becomes the cup); from a savestate
--   there, shots are tried until the ball really drops in ($DA4A, "in the cup", set at $82AE2E). $6A62, the
--   "last hole" flag that $80C2F5 sets on hole 8, is set to 1 first, so the hole's end takes the course-clear path
--   ($80F509: dance, medal message, save) instead of the next hole.
-- over: lives $D7F4 = 0 and tomatoes $D7F0 = 0 before a shot that hits nothing (SHOT, default 1), so it ends the game; ANSWER ("yes" or
--   "no") is then picked on the CONTINUE screen (Down or Select moves to NO, $6980 = 1).
-- Prints when the routines in WATCH first run. The CDL is written as clear.cdl / over.cdl.
MAXF = 60000
MODE = MODE or "clear"
local WATCH = {0x80F48C, 0x80F509, 0x80F524, 0x83BF57, 0x83F985, 0x81FC45, 0x878000, 0x80F456, 0x80F1E7}
for _, a in ipairs(WATCH) do watch(a) end
local P = emu.memType.snesPrgRom
local function report() at(function()
  for _, a in ipairs(WATCH) do print(string.format('%06X runs %d first %s', a, hits[a], tostring(first[a]))) end
  print('lives', rw(0xD7F4), 'tomatoes', rw(0xD7F0), 'course', rw(0x6A5A), 'hole', rw(0x6A5E))
  local c = emu.getCdlData(P) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN ' .. MODE .. ' ' .. table.concat(t)) end) end
to_game1p() wait(200)
if MODE == "over" then
  at(function() emu.writeWord(0xD7F4, 0, W) emu.writeWord(0xD7F0, 1, W) end) wait(5)
  shoot(3) wait(500) for i = 1, 6 do press({a=true}) wait(100) end
  shoot(6) wait(700) S('over_screen') press({a=true}) for i = 1, 6 do wait(50) S('over_q' .. i) end
  if ANSWER == "no" then press({down=true}) wait(30) S('over_cursor') end
  press({a=true}) wait(600) S('over_' .. (ANSWER or "yes")) wait(600) S('over_' .. (ANSWER or "yes") .. '2')
  report()
  return
end
for h = 1, 2 do shoot(h * 3) wait(700) end
S('clear_ready')
local st, done
at(function() emu.writeWord(0x6A62, 1, W) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for k = 0, (TRIES or 96) - 1 do
  at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) end end) wait(3)
  shoot(k)
  for i = 1, 50 do wait(10) at(function() if not done and rw(0xDA4A) ~= 0 then done = true q = {} print('cup at try', k, 'frame', frame)
    S('clear_cup')
    for j = 1, 40 do press({a=true}) wait(150) if j % 4 == 0 then S('clear_after' .. j) end end
    report() end end) end
end
at(function() print('no cup-in in', TRIES or 96, 'tries') S('clear_none') end)
