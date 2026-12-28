-- Special Tee Shot (proto): the course gadgets, each in a shot of its own. JOBS = "name class hole pokes cells aim pow
-- len;..." (- for none): class 0-7 and hole 1-10 are chosen as in tee_holes.lua; pokes are ROM bytes, 8686BA:70+..., as a
-- Game Genie code would change them; cells put terrain codes in the unpacked code layer ($E1E3) as x.y.code+... once
-- $8288F8 has filled it (03 is the tee: x.y.00+x.y.03 moves it); aim in degrees goes to $C885 once the gauge can start
-- (aim/n: n frames later), pow frames of gauge, then len frames of film. The spin meter is held at 2 (no spin), as a player would stop it.
-- One picture every EVERY (3) frames, <name>_f<frame>.png, from 60 frames before the shot; the hole's intro and tee are
-- <name>_intro and <name>_tee. Each pass of the ball at $80DF07 is logged when its cell or code changes: pass, cell x, y,
-- height, speeds, code (on a lift every 8 passes); TRACE=1 logs every pass. INTRO=1 films the camera's flight over the hole too.
MAXF = 400000
local P = emu.memType.snesPrgRom
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function exec(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, prg(a), prg(a), emu.cpuType.snes, P) end
local function s16(v) return v >= 0x8000 and v - 0x10000 or v end
local job, picked, film, pass, last, st, saved = nil, true, nil, 0, "", nil, {}
exec(0x80FDB2, function() if not picked then picked = true emu.writeWord(0x9E0D, job.hole - 1, W) emu.writeWord(0x9E07, job.class, W) end end)
exec(0x82897E, function() if not job then return end
  local w = emu.readWord(prg(0x85DB69) + 2 * rw(0x9E1F), P)
  for x, y, c in job.cells:gmatch("(%d+)%.(%d+)%.(%x+)") do emu.write(0xE1E3 + y * w + x, tonumber(c, 16), W) end end)
exec(0x80F5A1, function() emu.writeWord(0xC919, 2, W) end)
exec(0x80DF07, function() if not film then return end pass = pass + 1
  local k = string.format('%d,%d c%02X', rw(0x9F2F), rw(0x9F33), rw(0x9F79) & 0xFF)
  if (rw(0x9F79) & 0xF0) == 0x70 and pass % 8 == 0 then last = "" end
  if k ~= last or TRACE then last = k
    print(job.name, frame, 'pass', pass, k, string.format('z %d.%02d ground %d.%02d v %d %d %d air %d', rw(0x9F37), rw(0x9F35) * 100 // 65536,
      rw(0x9F77), rw(0x9F75) * 100 // 65536, s16(rw(0x9F39)), s16(rw(0x9F3B)), s16(rw(0x9F3D)), rw(0x9F2B))) end end)
emu.addEventCallback(function() if film and frame % (EVERY or 3) == 0 then shot(string.format('%s_f%05d', job.name, frame - film)) end end, emu.eventType.endFrame)
local function mash() if rw(0xC875) == 1 then return {} end
  for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
to_tee_member() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for e in JOBS:gmatch("[^;]+") do
  local n, c, h, p, cells, aim, pow, len = e:match("(%S+) (%d) (%d+) (%S+) (%S+) (%S+) (%d+) (%d+)")
  local late = tonumber(aim:match("/(%d+)") or 0) aim = aim:match("^[^/]+")
  local j = {name=n, class=tonumber(c), hole=tonumber(h), cells=cells}
  at(function()
    for a, v in pairs(saved) do emu.write(a, v, P) end saved = {}
    for a, v in p:gmatch("(%x+):(%x+)") do a = prg(tonumber(a, 16)) saved[a] = emu.read(a, P) emu.write(a, tonumber(v, 16), P) end
    job, picked, film, pass, last = j, false, nil, 0, ""
    in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  press({a=true}) wait(220) press({a=true}) wait(220) S(n .. '_intro')
  if INTRO then at(function() film = frame end) end
  press({a=true}) wait(420) at(function() film = nil end)
  at(mash) wait(30) S(n .. '_tee')
  at(function() print(n, 'slot', rw(0x9E1F), 'aim was', rw(0xC885), 'phase', rw(0xC875))
    if tonumber(aim) then emu.writeWord(0xC885, tonumber(aim), W) emu.writeWord(0xC879, 1, W) end end) wait(20 + late)
  at(function() film = frame end) wait(40) press({a=true}) wait(tonumber(pow) - 6) press({a=true}) wait(tonumber(len))
  S(n .. '_end') at(function() print(n, 'end phase', rw(0xC875), 'cell', rw(0x9F2F), rw(0x9F33)) film = nil end)
end
