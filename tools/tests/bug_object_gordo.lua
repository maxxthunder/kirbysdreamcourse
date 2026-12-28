-- A Gordo on rails that does nothing: the ball goes through it unhurt. US/EU: course 2 hole 7 (index HOLE 14), aim 16, gauge 15, no spin, a
-- ground shot from the tee, started 9 frames later each try, from WAIT on (the Gordo moves on meanwhile). The hole is poked, the shot is dialled with the pad.
-- The flag $6A22 ("this Gordo has hit already") is only cleared by a pass on the rail without a touch; a ball knocked straight off the
-- rail leaves it set, and the next touch counts for nothing. A line per touch: ball, tomatoes, the flag, the passes it lasted.
-- The first try with a free touch is played again with pictures, then with the flag cleared off the rail too (FIX).
MAXF = 90000
local P = emu.memType.snesPrgRom
local hset, st, t, found
local FIX = "829977:4C 829978:73 829979:FD 82FD73:9C 82FD74:C2 82FD75:D9 82FD76:9C 82FD77:22 82FD78:6A 82FD79:4C 82FD7A:7A 82FD7B:99"
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, (HOLE or 14) // 8, W) emu.writeWord(0x6A5C, (HOLE or 14) // 8 * 2, W) emu.writeWord(0x6A5E, (HOLE or 14) % 8, W) end end)
on(0x0C04C, function() print('  shot: aim ' .. rw(0xD9B4) .. ', gauge ' .. rw(0x6B3A)) end)
local function till(f) local function r() local b = f() if b then table.insert(q, 1, r) return b end return {} end q[#q + 1] = r end   -- f gives the buttons until it gives nothing
on(0x11B28, function() if t then   -- the ball overlaps a Gordo on this pass
  local f, x, y = rw(0x6A22), rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536
  if #t == 0 or frame - t[#t].last > 8 then t[#t + 1] = {x = x, y = y, f = f, n = 0, first = frame, tom = rw(0xD7F0)} end
  local c = t[#t] c.n = c.n + 1 c.last = frame c.x1 = x c.y1 = y end end)
local function play(d, pics)
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3 + d) at(function() t = {} t.f = frame end)
  local n = 0 till(function() n = n + 1 local a = (rw(0xD9B4) - (AIM or 16)) % 360 return a ~= 0 and (n % 4 > 0 and {} or a < 180 and {right=true} or {left=true}) or nil end)
  press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) till(function() return rw(0x6B3A) ~= (GAUGE or 15) - 1 and {} or nil end) press({a=true})
  for i = 1, 170 do wait(4) at(function() if pics and frame - t.f > found.a and frame - t.f < found.b then shot(string.format('%s%03d', pics, i)) end end) end
  at(function() for _, c in ipairs(t) do print(string.format('wait %d%s: touch at frame %d, ball %.2f %.2f to %.2f %.2f, %d passes, flag %d%s, tomatoes %d, %d now', d, pics and ' ' .. pics or '',
      c.first - t.f, c.x, c.y, c.x1, c.y1, c.n, c.f, c.f ~= 0 and ' FREE' or '', c.tom, rw(0xD7F0)))
    if c.f ~= 0 and not found then found = {d = d, a = c.first - t.f - 20, b = c.last - t.f + 50} end end end)
end
to_map1p() for i = 1, 3 do press({a=true}) wait(200) end wait(900)
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for d = WAIT or 0, 360, 9 do at(function() if not found then local rest = q q = {} play(d) for _, e in ipairs(rest) do q[#q + 1] = e end end return {} end) end
at(function() if found then play(found.d, 'free') at(function() poke(FIX) end) play(found.d, 'fixed') else print('no free touch') end end)
