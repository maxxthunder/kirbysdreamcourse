-- Film frames: the lives won are gone after COURSE SELECT SCREEN (bug_score_lives.lua), US/EU, then the same with one byte changed: $80C0A1 reads the
-- lives in hand ($D7F4) in place of the starting number ($D7F8). Pad only: a new member holes out in one on course 1 holes 1-3, a life each, then Start,
-- Down, A at the fourth tee, and course 1 again. A third time with the byte and the lives set to 0 (written), to see that a game can still begin.
-- Frames a<n>.png (as shipped), b<n>.png (code).
MAXF = 40000
local st, t0, rec = nil, 0, nil
emu.addEventCallback(function() if rec and (frame - t0) % 4 == 0 then shot(string.format('%s%05d', rec, frame - t0)) end end, emu.eventType.endFrame)
local function say(t) at(function() print(string.format('%5d %s: lives %d, tomatoes %d, hole %d', frame - t0, t, rw(0xD7F4), rw(0xD7F0), rw(0x6A5E) + 1)) end) end
local function loop(f) local n = 0 local function g() n = n + 1 local b = f(n) if b then table.insert(q, 1, g) return b end return {} end q[#q + 1] = g end
local function tap(a, m) loop(function(n) local d = (m - rw(a)) % 360 if d == 0 or n > 2500 then return nil end return n % 6 > 1 and {} or d < 180 and {left=true} or {right=true} end) end
to_game1p() wait(300) say('first tee')
for h, t in ipairs({{90, 47}, {218, 38}, {142, 58, 0}}) do   -- aim, power, top spin of a fly shot
  if t[3] then press({up=true}, 4) end
  tap(0xD9B4, t[1]) wait(6) press({a=true}) wait(70)
  if t[3] then local was loop(function(n) local s, p = rw(0x6B52), was was = s if s == t[3] and p ~= s and p or n > 900 then return nil end return {} end) end
  press({a=true}) loop(function(n) if rw(0x6B3A) == t[2] - 1 and n > 4 or n > 400 then return nil end return {} end) press({a=true})
  wait(300) loop(function(n) if rw(0x6A5E) == h or n > 4000 then return nil end return n % 100 < 4 and {a=true} or {} end) wait(500) say('tee of hole ' .. h + 1)
end
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, c in ipairs({{'a', '80C0A2:F8'}, {'b', '80C0A2:F4'}, {'zero', '80C0A2:F4'}}) do
  at(function() print(c[1]) poke(c[2]) in_cpu(function() emu.loadSavestate(st) t0 = frame if c[1] == 'zero' then emu.writeWord(0xD7F4, 0, W) end end) end) wait(3)
  at(function() if c[1] ~= 'zero' then rec = c[1] end end) wait(60) say('before') press({start=true}) wait(50) press({down=true}) wait(40) press({a=true}) wait(420) say('map')
  press({a=true}) wait(200) press({a=true}) wait(500) say('first tee again') at(function() rec = nil end)
end
