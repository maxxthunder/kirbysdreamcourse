-- Film frames: Kirby rolls through a rail Gordo that has just hit him (bug_object_gordo.lua), US/EU, then the same shot with a one-byte code. Course 2 hole 7
-- (index 14, the only thing written), aim 16, gauge 15, no spin, dialled with the pad and always from the same savestate, WAIT frames later. Codes tried:
--   asl: $829B2B shifts $6A22 ("this Gordo has hit already") in place of only reading it, so that it wears off after 15 passes; long: the 12-byte fix;
--   push, knock, bare: other short ones (cleared by the hit itself, cleared by the state after it, never looked at).
-- Prints every touch: its length in passes, tomatoes before and after. Frames a<n>.png (as shipped), b<n>.png (asl), n = frames since the savestate.
MAXF = 60000
local P = emu.memType.snesPrgRom
local OLD = '829B2B:AD 829954:D0 829955:D9 82DF99:C6 82DF9A:D9 82E17F:C6 82E180:D9 829B2F:F6 829977:9C 829978:C2 829979:D9'
local FIX = {a = '', b = '829B2B:0E', push = '829954:22 829955:6A', knock = '82DF99:22 82DF9A:6A 82E17F:22 82E180:6A', bare = '829B2F:00',
  long = '829977:4C 829978:73 829979:FD 82FD73:9C 82FD74:C2 82FD75:D9 82FD76:9C 82FD77:22 82FD78:6A 82FD79:4C 82FD7A:7A 82FD7B:99'}
local hset, st, t0, rec, t = false, nil, 0, nil, {}
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, 1, W) emu.writeWord(0x6A5C, 2, W) emu.writeWord(0x6A5E, 6, W) end end)
on(0x0C04C, function() print(string.format('  shot at %d: aim %d, gauge %d', frame - t0, rw(0xD9B4), rw(0x6B3A))) end)
local function xy() return string.format('%.2f %.2f', rw(0xD9F2) + rw(0xD9F0) / 65536, rw(0xD9F6) + rw(0xD9F4) / 65536) end
on(0x11B28, function() local c = t[#t]   -- the ball overlaps a rail Gordo on this pass
  if not c or frame - c.last > 8 then c = {at = xy(), f = rw(0x6A22), n = 0, first = frame, tom = rw(0xD7F0)} t[#t + 1] = c end c.n = c.n + 1 c.last = frame c.to = xy() end)
emu.addEventCallback(function() local c = t[#t] if c and frame - c.last == 60 then c.after = rw(0xD7F0) end   -- the tomato goes a little after the touch
  if rec and (frame - t0) % 4 == 0 then shot(string.format('%s%05d', rec, frame - t0)) end end, emu.eventType.endFrame)
local function till(f, n) local k = 0 local function r() k = k + 1 local b = k < (n or 3000) and f() if b then table.insert(q, 1, r) return b end return {} end q[#q + 1] = r end
local function dial(gauge) local n = 0
  till(function() n = n + 1 local a = (rw(0xD9B4) - 16) % 360 return a ~= 0 and (n % 4 > 0 and {} or a < 180 and {right=true} or {left=true}) or nil end)
  press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) till(function() return rw(0x6B3A) ~= gauge - 1 and {} or nil end) press({a=true}) end
local function play(name, d, pics)
  at(function() poke(OLD) poke(FIX[name]) in_cpu(function() emu.loadSavestate(st) t0 = frame end) end) wait(3 + d) at(function() t = {} print(name .. ', wait ' .. d) end)
  dial(15) at(function() if pics then rec = name end end) wait(800)
  at(function() rec = nil for _, c in ipairs(t) do print(string.format('  touch at %d, ball %s to %s, %d passes, flag %d%s, tomatoes %d > %s', c.first - t0, c.at, c.to, c.n, c.f, c.f ~= 0 and ' LATE' or '', c.tom, c.after)) end end)
end
to_map1p() for i = 1, 3 do press({a=true}) wait(200) end wait(900)
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
play('a', 0, true) play('b', 0, true) for _, n in ipairs({'push', 'knock', 'bare', 'long'}) do play(n, 0) end
for _, d in ipairs({90, 117, 144, 162, 180}) do play('a', d) play('b', d) end
