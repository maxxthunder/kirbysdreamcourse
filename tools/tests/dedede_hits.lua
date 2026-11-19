-- King Dedede played for real, US/EU: reached as in dedede.lua, then a chained shot search. From a savestate, shots
-- k = 0, 1, ... are tried; a try ends when the fight's after-shot code ($87E7D7) runs. The first try that lowers
-- Dedede's health $ED2D is kept, a new savestate is made there, and the search goes on, up to ROUNDS times or a win
-- ($87E86D). Controller 2's X is pressed once a try; the field it flips is printed. CDL: dedede_hits.cdl.
MAXF = 200000
local WATCH = {0x87E7D7, 0x87E86D, 0x87E8B7, 0x84FB26}
for _, a in ipairs(WATCH) do watch(a) end
local P = emu.memType.snesPrgRom
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900) S('fight')
local round, kept = 0, 0
local function search()
  round = round + 1
  if round > (ROUNDS or 12) or hits[0x87E86D] > 0 then return end
  local st, hp, done
  at(function() hp = rw(0xED2D) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for k = 0, (TRIES or 40) - 1 do
    local base, over
    at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) base = hits[0x87E7D7] end end) wait(3)
    shoot(k) wait(20) press({p2={x=true}})
    for i = 1, 90 do wait(10) at(function()
      if done or over or base == nil or hits[0x87E7D7] == base then return end
      over = true
      if rw(0xED2D) < hp or hits[0x87E86D] > 0 then done = true kept = kept + 1 q = {}
        print('round', round, 'try', k, 'health', hp, '->', rw(0xED2D), 'lives', rw(0xD7F4), 'frame', frame) S('hit' .. kept)
        wait(120) search() end end) end
  end
  at(function() if not done then print('round', round, 'no hit in', TRIES or 40, 'tries; health', hp) S('stuck' .. round) end end)
end
search()
for i = 1, 40 do wait(300) if i % 5 == 0 then S('end' .. i) end end
at(function()
  for _, a in ipairs(WATCH) do print(string.format('%06X runs %d first %s', a, hits[a], tostring(first[a]))) end
  local c = emu.getCdlData(P) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN dedede_hits ' .. table.concat(t)) end)
