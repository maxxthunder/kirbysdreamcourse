-- Special Tee Shot (proto): all eight bonus stages of the four classes, the result texts and the unused "+30 sec" sign.
-- With 80DC59:00 every shot leads to a bonus stage. From one savestate on the first tee: the class and the hole are set
-- by hand as the stage is picked ($80DDD4), pictures s<class><hole>_card (the stage before the clock starts) and _aim.
-- Then in the first stage the clock is set to 0, and the count of figures ($9F1F) and the bowl ($9ECB) are set as the
-- result is worked out ($83B375): r<n>_a and _b (the list and its blink),
-- r<n>_card (the list again, later). Count 5 can't come up in play.
-- With SIGN="8091F2:C3,8091F3:8F" (codes A7BE-1D6D + 6EBE-1DAD: the "Special!" lettering replaced by the 16 tiles at
-- $948FC3) only this instead: Beginner hole 2, a roll that takes the special ball lying on the course, frames o<frame>.png.
MAXF = 60000
local P, n, film = emu.memType.snesPrgRom, 0, false
local function exec(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local aim, class, hole, count, bowl, at_card = -99, nil, nil, nil, 0, false
exec(0x82B237, function() aim = n end)
exec(0x80DDD4, function() if class then emu.writeWord(0x9E07, class, W) emu.writeWord(0x9E0D, hole, W) end end)
if SIGN then local first = true
  exec(0x80FDB2, function() if first then first = false emu.writeWord(0x9E0D, 1, W) end end) end
exec(0x80DE2F, function() print('class', rw(0x9E07), 'hole', hole, 'stage number', rw(0x9E0D), 'slot', rw(0x9E1F)) end)
exec(0x83B28E, function() at_card = true end)
exec(0x83B375, function() if count then emu.writeWord(0x9F1F, count, W) emu.writeWord(0x9ECB, bowl, W) end end)
exec(0x83B389, function() print('result', emu.getState()['cpu.x'] // 2) end)
emu.addEventCallback(function() n = n + 1 if film and n % 3 == 0 then shot(string.format('o%05d', n)) end end, emu.eventType.endFrame)
local Y = coroutine.yield
local function idle(k) for i = 1, k do Y({}) end end
local function tap(b) Y(b) Y(b) idle(3) end
local function to_aim() for i = 1, 200 do for j = 1, 24 do if n - aim <= 2 and rw(0xC875) == 0 then idle(4) return end Y({}) end tap({a=true}) end print('no aim') end
local function turn(deg) for i = 1, 400 do local d = (deg - rw(0xC885) + 180) % 360 - 180
  if d == 0 then return end local b = {[d > 0 and 'left' or 'right']=true} if math.abs(d) > 6 then Y(b) else tap(b) end end end
local function save() local st in_cpu(function() st = emu.createSavestate() end) idle(3) return st end
local function load(st) in_cpu(function() emu.loadSavestate(st) end) idle(3) aim = -99 end
local function swing(g) tap({a=true}) for i = 1, 300 do if rw(0x3F72) == 1 and rw(0xC919) == 2 then break end Y({}) end
  tap({a=true}) for i = 1, 70 do if rw(0xC8FF) >= g - 2 then break end Y({}) end tap({a=true}) end
to_tee_member()
at(function()
  local co = coroutine.create(function()
    to_aim() local tee, stage = save(), nil
    poke('80DC59:00')
    for k = 0, SIGN and -1 or 7 do
      load(tee) class, hole, at_card = k // 2, k % 2, false
      swing(5) for i = 1, 4000 do if at_card then break end Y({}) end
      idle(100) shot('s' .. class .. hole .. '_card') to_aim() idle(20) shot('s' .. class .. hole .. '_aim')
      if k == 0 then stage = save() end
    end
    for k = 0, SIGN and -1 or 6 do
      load(stage) idle(5) count, bowl = k, 0 if k > 4 then count, bowl = k - 2, 1 end
      emu.writeWord(0xE0, 0, W)
      idle(205) shot('r' .. k .. '_a') idle(14) shot('r' .. k .. '_b') idle(400) shot('r' .. k .. '_card')
    end
    class, count = nil, nil
    if SIGN then poke('80DC59:10') poke(SIGN) end
    for k = 0, SIGN and 71 or -1 do  -- roll at each of the special's places in turn
      load(tee) idle(k // 24 * 20)
      local w = rw(0x73AD + k % rw(0x73A1) * 2)
      turn(math.floor(math.deg(math.atan((w >> 8) - rw(0x9F33), (w & 255) - rw(0x9F2F))) + 360.5) % 360)
      local st, g = save(), ({12, 18, 25, 33, 42, 52})[k // 4 % 6 + 1]
      swing(g) for i = 1, 420 do if rw(0x73A7) ~= 0 then break end Y({}) end
      if rw(0x73A7) ~= 0 then print('special taken, try', k, 'place', w & 255, w >> 8, 'gauge', g)
        load(st) film = true swing(g) idle(700) film = false break end
    end
  end)
  local function step() local ok, b = coroutine.resume(co)
    if not ok then print('error', b) return {} end
    if coroutine.status(co) ~= 'dead' then table.insert(q, 1, step) end return b or {} end
  table.insert(q, 1, step) return {}
end)
