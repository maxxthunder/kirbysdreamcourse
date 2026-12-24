-- Loads hole data nothing selects, by repointing the first hole of a game (Japan only: tables at $8AA670,
-- eleven tables of 3-byte pointers $300 apart, index course*8+hole). HOLES = "label/src/overrides;..." copies
-- index src's eleven pointers into index DST and then applies overrides "t=ADDR,t=ADDR" (t = table 0-10: 0 the
-- header, 2 the object layer). MODE="2p" starts a two-player game (DST 128, course 1 hole 1), else one-player
-- (DST 0). For each entry, from a savestate before the course starts: start it, screenshot <label>_0.._5 every
-- 90 frames from the hole's start (the intro pans over the hole), then <label>_p in play.
-- SHOOT = k: then shot k from the tee (shoot(k)), pictures <label>_s1.._s3, and how many cells the ball went.
MAXF = 200000
local P = emu.memType.snesPrgRom
local BASE = 0x8AA670
local DST = MODE == "2p" and 128 or 0
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function ptr(t, i) local a = prg(BASE + t * 0x300 + i * 3) return emu.read(a, P) | emu.read(a + 1, P) << 8 | emu.read(a + 2, P) << 16 end
local function setp(t, i, v) local a = prg(BASE + t * 0x300 + i * 3) emu.write(a, v & 0xFF, P) emu.write(a + 1, v >> 8 & 0xFF, P) emu.write(a + 2, v >> 16, P) end
emu.addEventCallback(function() if cam then emu.writeWord(0x38AC, cam[1] & 0xFFFF, W) emu.writeWord(0x38AE, cam[2] & 0xFFFF, W) end end, emu.eventType.startFrame)
local orig = {} for t = 0, 10 do orig[t] = ptr(t, DST) end
local list = {}
for e in HOLES:gmatch("[^;]+") do
  local label, src, ov = e:match("([^/]+)/(%d+)/?(.*)")
  local o = {} for t, a in ov:gmatch("(%d+)=(%x+)") do o[tonumber(t)] = tonumber(a, 16) end
  list[#list + 1] = {label, tonumber(src), o}
end
local st
if MODE == "2p" then
  MIRROR = true wait(1300) press({start=true}) wait(120) press({down=true}) wait(30)
  for i = 1, 6 do press({a=true}) wait(170) end
else to_map1p() end
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for _, h in ipairs(list) do
  local label, src, o = h[1], h[2], h[3]
  at(function()
    local p = {} for t = 0, 10 do p[t] = (src == DST) and orig[t] or ptr(t, src) end
    for t, a in pairs(o) do p[t] = a end
    for t = 0, 10 do setp(t, DST, p[t]) end
    in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  if MODE == "2p" then press({start=true}) wait(300) press({a=true}) else for i = 1, 3 do press({a=true}) wait(200) end end
  for k = 0, 5 do wait(90) S(label .. '_' .. k) end
  wait(200) S(label .. '_p')
  if PAN then -- hold the camera ($38AC/$38AE) at offsets from where it is, so the rest of the hole is drawn
    for k, d in ipairs({{0, -110}, {-110, 0}, {110, 0}, {0, 110}}) do
      at(function() local x, y = rw(0x38AC), rw(0x38AE) cam = {x + d[1], y + d[2]} end) wait(60) S(label .. '_v' .. k)
      at(function() cam = nil end) wait(60)
    end
  end
  if SHOOT then
    local a, far = nil, 0
    at(function() a = {rw(0xD9F4), rw(0xD9F8)} end) shoot(SHOOT)
    for k = 1, 3 do for i = 1, 25 do wait(6) at(function() local x, y = rw(0xD9F4), rw(0xD9F8) far = math.max(far, math.abs(x - a[1]) + math.abs(y - a[2])) end) end S(label .. '_s' .. k) end
    wait(200) at(function() print(label, 'cells moved', far, 'shot counter', rw(0xD82C), 'tomatoes', rw(0xD7F2)) end)
  end
  at(function() print(label, 'course', rw(0x6A5C), 'hole', rw(0x6A60)) end)
end
at(function() for t = 0, 10 do setp(t, DST, orig[t]) end end)
