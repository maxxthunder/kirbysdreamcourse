-- Scoring checks, US/EU (clear.lua's cup-in on course 1 hole 1 with the last-hole flag $6A62 set).
-- Medals and ranking: from a savestate at the cup-in, the eight hole scores $D80A are rewritten when the course-end
--   routine starts ($81C666) so they add up to each total in TOTALS, optionally with this course's play count
--   (battery RAM $218) set to PLAYS; at its RTL ($81C734) it prints the medal won ($EC3B), the flags ($EC4B) and the
--   new record's place among the 30 ranking entries ($EC4D).
-- Hole in one and the hole score: the cup-in shot (shot 3, $D82A = 4: the counter is the shot number + 1) replayed with
--   $D82A set to 2 (a hole in one), as is, and to 98 and 99 (shots 97 and 98: the stored score at $81C666), tomatoes 2;
--   prints lives/tomatoes at the hole-in-one test ($80F615) and after the hole's tomato ($80F6B6).
MAXF = 60000
local P, SR = emu.memType.snesPrgRom, emu.memType.snesSaveRam
local function on(addr, fn) local o = (addr >> 16 & 0x7F) * 0x8000 + (addr & 0x7FFF)
  emu.addMemoryCallback(fn, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
TOTALS = TOTALS or {{14}, {15}, {19}, {20}, {26}, {27}, {19, 5}, {19, 6}}
TRIAL = nil
on(0x81C666, function() if type(TRIAL) == 'string' then print(TRIAL, 'hole 1 score $D80A', rw(0xD80A)) end
  if type(TRIAL) == 'table' then
  local t = TRIAL[1]
  for h = 0, 7 do emu.writeWord(0xD80A + 2 * h, t // 8 + (h < t % 8 and 1 or 0), W) end
  if TRIAL[2] then emu.write(0x218, TRIAL[2], SR) emu.write(0x219, 0, SR) end end end)
on(0x81C734, function() if type(TRIAL) == 'table' then
  local ord = {} for i = 0, 6 do ord[#ord+1] = emu.read(0x1958 + i, SR) end
  print(string.format('total %d plays %s: $D7E0 %d medal $EC3B %d flags $EC4B %X place $EC4D %d saved medal %d order %s',
    TRIAL[1], tostring(TRIAL[2] or 'as is'), rw(0xD7E0), rw(0xEC3B), rw(0xEC4B), rw(0xEC4D), emu.read(0x21A, SR) & 3, table.concat(ord, ','))) end end)
on(0x80F615, function() print(tostring(TRIAL), 'hole-in-one test: $D82A', rw(0xD82A), 'lives', rw(0xD7F4), 'tomatoes', rw(0xD7F0)) end)
on(0x80F630, function() print(tostring(TRIAL), 'after it: lives', rw(0xD7F4)) end)
on(0x80F6B6, function() print(tostring(TRIAL), 'after the hole tomato: lives', rw(0xD7F4), 'tomatoes', rw(0xD7F0)) end)

to_game1p() wait(200)
for h = 1, 2 do shoot(h * 3) wait(700) end
local st, cup, K
at(function() emu.writeWord(0x6A62, 1, W) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local function trials()
  for _, t in ipairs(TOTALS) do
    at(function() TRIAL = t in_cpu(function() emu.loadSavestate(cup) end) end) wait(3)
    for j = 1, 8 do press({a=true}) wait(100) end
  end
  for _, mode in ipairs({'hio', 'hio99', 'normal', 'c98', 'c99'}) do
    at(function() TRIAL = mode in_cpu(function() emu.loadSavestate(st)
      emu.writeWord(0xD7F0, 2, W) local c = ({hio=2, hio99=2, c98=98, c99=99})[mode] if c then emu.writeWord(0xD82A, c, W) end if mode == 'hio99' then emu.writeWord(0xD7F4, 99, W) end end) end) wait(3)
    shoot(K) wait(300) S(mode .. '_cup')
    for j = 1, 10 do press({a=true}) wait(60) if j <= 4 and mode == 'hio' then S(mode .. '_' .. j) end end
  end
end
for k = 0, (TRIES or 96) - 1 do
  at(function() if not cup then in_cpu(function() emu.loadSavestate(st) end) end end) wait(3)
  shoot(k)
  for i = 1, 50 do wait(10) at(function() if not cup and rw(0xDA4A) ~= 0 then K = k print('cup at try', k, 'frame', frame)
    in_cpu(function() cup = emu.createSavestate() end) q = {} wait(3) trials() end end) end
end
