-- Kirby Bowl's spare 12 x 12 object layers played on a hole: SETS = "label/hole/layer;..." puts hole index `hole`'s
-- eleven pointers on course 1 hole 1 (tables at $8AA670, as co_hole.lua) and, if given, the object layer at address
-- `layer`. Pictures: <label>_c1.._c5 with the camera ($38AC/$38AE) held at the offsets CAMS from the tee, then the shots
-- SHOTS (k of shoot(k)), each from the tee, <label>k<k>_f<frame>.png every EVERY (4) frames for LEN frames. IDLE = frames of film from the tee before the shots.
MAXF = 200000
local P = emu.memType.snesPrgRom
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function copy(from, to) for b = 0, 2 do emu.write(prg(to) + b, emu.read(prg(from) + b, P), P) end end
local st, cam, film, name
emu.addEventCallback(function() if cam then emu.writeWord(0x38AC, cam[1] & 0xFFFF, W) emu.writeWord(0x38AE, cam[2] & 0xFFFF, W) end end, emu.eventType.startFrame)
emu.addEventCallback(function() if not film then return end
  if (frame - film) % (EVERY or 4) == 0 then shot(string.format('%s_f%05d', name, frame - film)) end
end, emu.eventType.endFrame)
to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for e in SETS:gmatch("[^;]+") do
  local label, hole, layer = e:match("([^/]+)/(%d+)/?(%x*)") hole, layer = tonumber(hole), tonumber(layer, 16)
  local tee
  at(function()
    for t = 0, 10 do copy(0x8AA670 + t * 0x300 + hole * 3, 0x8AA670 + t * 0x300) end
    if layer then for b = 0, 2 do emu.write(prg(0x8AAC70) + b, layer >> 8 * b & 0xFF, P) end end
    in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end wait(200)
  local n = 0
  for x, y in (CAMS or "0,0"):gmatch("(-?%d+),(-?%d+)") do n = n + 1
    at(function() cam = {rw(0x38AC) + tonumber(x), rw(0x38AE) + tonumber(y)} end) wait(70) S(label .. '_c' .. n) at(function() cam = nil end) wait(70) end
  if IDLE then at(function() name, film = label .. 'idle', frame end) wait(IDLE) at(function() film = nil end) end
  at(function() in_cpu(function() tee = emu.createSavestate() end) end) wait(3)
  for k in (SHOTS or "0"):gmatch("%d+") do
    at(function() in_cpu(function() emu.loadSavestate(tee) end) end) wait(3)
    at(function() name, film = label .. 'k' .. k, frame end) shoot(tonumber(k)) wait(LEN or 300) at(function() film = nil end)
  end
end
