-- The six medal messages (and Japan's draft at $84F3A7) on screen after a real course clear, one player, new member.
-- Course 1 hole 1 is cleared the way tools/tests/clear.lua does it (two fixed shots, then a shot search from a savestate
-- with the "last hole" flag $6A62 [jp $6A64] set, so the hole's end takes the course-clear path). From a savestate at
-- the cup-in, each message is forced: the medal check ($83F985 [jp $84EF09]) has its first test made a BRA and its
-- flag sums replaced by LDA #idx / BRA to its JSL of the message routine ($83F9EA [jp $84EF6E]), A is pressed every
-- 150 frames until that routine's wait-for-button loop ($83FAA3 [jp $84F027]) runs, and the screen is taken 90 frames later.
-- [eu $83FB80, loop $83FC9E]. ONLY="0,1,2,3,4,5" (default), "d" (jp) = the draft: index 0 with the pointer $84F05E made $F3A7.
MAXF = 90000
local jp = REG == "jp"
local J = jp and 2 or 0
local CHK, LOOP = jp and 0x84EF09 or 0x83F985, jp and 0x84F027 or 0x83FAA3
if REG == "eu" then CHK, LOOP = 0x83FB80, 0x83FC9E end  -- bank $83 is 507 bytes on in Europe
watch(LOOP)
local function force(i)
  poke(string.format("%06X:80,%06X:A9,%06X:%02X,%06X:00,%06X:80,%06X:50", CHK + 6, CHK + 11, CHK + 12, i, CHK + 13, CHK + 14, CHK + 15))
end
local list = {}
for v in (ONLY or "0,1,2,3,4,5"):gmatch('%w+') do list[#list+1] = v end
to_game1p() wait(200)
for h = 1, 2 do shoot(h * 3) wait(700) end
local st, cup, done
at(function() emu.writeWord(0x6A62 + J, 1, W) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local function run_message(n)  -- message list[n]; when it has been taken, the queue is cleared and the next one queued
  local v = list[n]
  if not v then return end
  at(function() in_cpu(function() emu.loadSavestate(cup) end) hits[LOOP] = 0
    if v == "d" then poke("84F05E:A7,84F05F:F3") force(0) else if jp then poke("84F05E:86,84F05F:F0") end force(tonumber(v)) end end) wait(3)
  local seen, cnt = nil, 0
  for f = 1, 9000 do at(function()
    if hits[LOOP] > 0 then cnt = cnt + 1 if cnt == 90 then seen = true print('message', v, 'frame', frame) shot('medal_' .. REG .. '_' .. v) q = {} run_message(n + 1) end return {} end
    return (f % 150 < 4) and {a=true} or {} end) end
  at(function() print('message', v, 'never shown') run_message(n + 1) end)
end
for k = 0, (TRIES or 96) - 1 do
  at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) end end) wait(3)
  shoot(k)
  for i = 1, 50 do wait(10) at(function() if not done and rw(0xDA4A + J) ~= 0 then done = true q = {} print('cup at try', k, 'frame', frame)
    in_cpu(function() cup = emu.createSavestate() end) wait(3) run_message(1) end end) end
end
at(function() print('no cup-in') end)
