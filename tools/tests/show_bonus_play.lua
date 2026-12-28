-- Special Tee Shot (proto): plays the Beginner class with real button presses and gets into the bonus stage.
-- SHOTS="deg,launch,spin,gauge;..." are the shots, in order: launch 0 = a ground shot, spin 0-4 (2 = none), gauge 1-62.
-- When SHOTS runs out, FIND=n searches n more by savestate, each for the nearest thing worth having (an open bowl,
-- then a figure, then the cup), and prints them for SHOTS. Without FIND the run ends there.
-- The full round, bonus stage cleared with 14 seconds left (six strokes off):
-- SHOTS="153,0,2,42;97,40,2,62;353,0,2,33;148,0,2,18;117,0,2,18;9,0,2,12;270,0,2,33;186,0,2,25;68,0,2,33;125,0,2,62;274,0,2,12"
-- CODES pokes ROM bytes at power-on. FILM="stage" (from the drop into the bowl on) or "all": frames f<frame>.png
-- every EVERY (default 3) frames. HOLE (1-10) starts on another hole of the class. IDLE=1 lets the clock run out
-- after the last shot.
MAXF = 900000
if CODES then poke(CODES) end
local P, n = emu.memType.snesPrgRom, 0
local function exec(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local function word(a) return emu.readWord((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), P) end
local aim, got, film, trying, stage, first = -99, 0, FILM == 'all', false, false, true
local function log(...) if not trying then print('F' .. n, ...) end end
exec(0x82B237, function() aim = n end)                       -- the aim loop is running
exec(0x829DF5, function() got = got + 1 log('figure taken, held before', rw(0x9E73), 'in the stage', rw(0x9F1F), 'cell', rw(0x9F2F), rw(0x9F33)) end)
exec(0x80C2DA, function() log('in the bowl') end)
exec(0x80DDD4, function() stage = true log('bonus stage, from hole', rw(0x9E0D) + 1) if FILM then film = true end end)
exec(0x83B2FF, function() log('clock starts') end)
exec(0x83B329, function() log('stage over: figures', rw(0x9F1F), 'bowl', rw(0x9ECB), 'seconds left', rw(0xE0)) end)
exec(0x84AF03, function() log('card: strokes won', rw(0x9EC7)) end)
exec(0x80DCE1, function() log('holed out, hole', rw(0x9E0D) + 1) end)
if HOLE then exec(0x80FDB2, function() if first then first = false emu.writeWord(0x9E0D, HOLE - 1, W) end end) end
emu.addEventCallback(function() n = n + 1 if film and not trying and n % (EVERY or 3) == 0 then shot(string.format('f%06d', n)) end end, emu.eventType.endFrame)
local Y = coroutine.yield
local function idle(k) for i = 1, k do Y({}) end end
local function tap(b) Y(b) Y(b) idle(3) end
local function ready() return n - aim <= 2 and rw(0xC875) == 0 end
local function to_aim() for i = 1, 200 do for j = 1, 24 do if ready() then idle(4) return true end Y({}) end
  if film and not trying then idle(60) end if not ready() then tap({a=true}) end end end
local function turn(deg) for i = 1, 400 do local d = (deg - rw(0xC885) + 180) % 360 - 180
  if d == 0 then return end local b = {[d > 0 and 'left' or 'right']=true} if math.abs(d) > 6 then Y(b) else tap(b) end end end
local function shoot(s)
  turn(s[1])
  for i = 1, 90 do local d = s[2] - rw(0xC887) if s[2] > 0 and rw(0xC87D) == 1 then d = 9 end
    if d == 0 then break end tap({[d > 0 and 'down' or 'up']=true}) end
  tap({a=true})
  for i = 1, 300 do if rw(0x3F72) == 1 and rw(0xC919) == s[3] then break end Y({}) end
  tap({a=true})
  for i = 1, 70 do if rw(0xC8FF) >= s[4] - 2 then break end Y({}) end
  tap({a=true})
end
local function target()                                       -- what to go for from here: x, y, kind
  local w, bx, by, best = word(0x85DB69 + rw(0x9E21)), rw(0x9F2F), rw(0x9F33), nil
  for i = 0, 0x3FF do local c = rd(0xE1E3 + i) if c == 0xBB or c == 0xBA then local x, y = i % w, i // w
    local d = (x - bx) ^ 2 + (y - by) ^ 2 if c == 0xBA then d = -1 end if not best or d < best[1] then best = {d, x, y, c} end end end
  if best then return best[2], best[3], best[4] end
  return rw(0xC937), rw(0xC93B), 0x4C
end
local function spot() return rw(0x9F2F) + rw(0x9F2D) / 65536, rw(0x9F33) + rw(0x9F31) / 65536 end
local function done() return rw(0xC7F3) < 0x8000 or rw(0x9E31) ~= 0 or rw(0x9E33) ~= 0 end
local function find()
  local tx, ty, k = target() local st local x, y = spot()
  local base = math.deg(math.atan(ty + .5 - y, tx + .5 - x))
  log(string.format('try for %02X at %d,%d from %.2f,%.2f', k, tx, ty, x, y))
  in_cpu(function() st = emu.createSavestate() end) idle(3)
  local best, bd, g0 = nil, 1e9, got
  trying = true
  for _, la in ipairs({0, 40}) do for _, o in ipairs({0, 4, -4, 8, -8, 14, -14, 22, -22}) do for _, pw in ipairs({3, 7, 12, 18, 25, 33, 42, 52, 62}) do
    local s = {math.floor(base + o + .5) % 360, la, 2, pw}
    in_cpu(function() emu.loadSavestate(st) end) idle(3) got = g0
    shoot(s) for i = 1, 600 do if rw(0xC875) == 2 and i > 20 and done() then break end Y({}) end
    local x, y = spot() local d = math.sqrt((x - tx - .5) ^ 2 + (y - ty - .5) ^ 2)
    if rw(0x9E31) ~= 0 or rw(0x9E33) ~= 0 then d = 1e8
    elseif k == 0xBB and got > g0 or k == 0xBA and rw(0x9ECB) ~= 0 or k == 0x4C and rw(0x9E35) ~= 0 then d = -1 end
    if d < bd then best, bd = s, d end
    if d < 0 then goto found end
  end end end
  ::found::
  in_cpu(function() emu.loadSavestate(st) end) idle(3) got = g0 trying = false
  log('SHOT', table.concat(best, ','), bd < 0 and 'hits' or string.format('ends %.2f away', bd))
  return best
end
to_tee_member()
at(function()
  local co = coroutine.create(function()
    local list = {}
    for a, b, c, d in (SHOTS or ''):gmatch('(%d+),(%d+),(%d+),(%d+)') do list[#list + 1] = {tonumber(a), tonumber(b), tonumber(c), tonumber(d)} end
    for i = 1, #list + (FIND or 0) do
      to_aim() log('balls', rw(0xEA5D), 'held', rw(0x9E73), 'hole', rw(0x9E0D) + 1, 'seconds', rw(0xE0))
      local s = list[i] or find()
      shoot(s) idle(30)
      while rw(0xC875) == 2 do Y({}) end
    end
    if IDLE then to_aim() while rw(0xDE) == 1 do Y({}) end end
    idle(LEN or 900)
    if stage then to_aim() idle(60) end                      -- past the list and the card to the next hole
  end)
  local function step() local ok, b = coroutine.resume(co)
    if not ok then print('error', b) return {} end
    if coroutine.status(co) ~= 'dead' then table.insert(q, 1, step) end return b or {} end
  table.insert(q, 1, step) return {}
end)
