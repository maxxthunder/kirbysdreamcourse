-- Terrain codes under the ball on course 1 hole 1 (US/EU addresses). From a savestate at the first tee, shot K
-- (shoot(K), default 0) is played once untouched to learn the cells the ball crosses (player 1's cell $D8C2);
-- then for each code in CODES (hex list) the state is reloaded, LAYER (default $8390, the code layer; $6B90 shape,
-- $7390 height) gets the code in every crossed cell that held 00 (or, with CELLS="38,39", cell indexes row*12+column, in those cells), and
-- the same shot is played. Logs every 4 frames from the shot on: cell x, y and height (int.frac), the code under the
-- ball ($D8DE), speed x/y/z ($D87A/$D87E/$D882), ability ($D85A) and $6A6C; counts the code's touch-down and rolling
-- handlers ($818136 / $818451 tables) and the hangs $81811E/$818439/$819595/$80C843/$82840E/$8283E7/$82A83C/$829EA4. Screenshots <code>_1.._4 at
-- 130/200/300/450 frames after the shot input starts (SHOTS=0 turns them off).
MAXF = 400000
local P = emu.memType.snesPrgRom
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function l3(a) local p = prg(a) return emu.read(p, P) | emu.read(p + 1, P) << 8 | emu.read(p + 2, P) << 16 end
local LAYER, K, LEN = LAYER or 0x8390, K or 0, LEN or 560
local list = {}
for c in (CODES or "00"):gmatch("[^,]+") do list[#list + 1] = tonumber(c, 16) end
for _, a in ipairs({0x81811E, 0x818439, 0x819595, 0x80C843, 0x82840E, 0x8283E7, 0x82A83C, 0x829EA4}) do watch(a) end
local hs = {}
for c = 0, 255 do for _, t in ipairs({0x818136, 0x818451}) do local a = l3(t + 3 * c) if not hs[a] then hs[a] = true watch(a) end end end
local function pos(i, f) return string.format('%d.%02d', rw(i), rw(f) * 100 // 65536) end
local logging, t0, path, tee, rec = false, 0, {}, nil, false
emu.addEventCallback(function()
  if not logging then return end
  local t = frame - t0
  if t % 4 == 0 then
    print(string.format('f%3d x%s y%s z%s c%02X v%04X,%04X,%04X ab%d 6C%02X', t, pos(0xD8AE, 0xD8AA), pos(0xD8B6, 0xD8B2),
      pos(0xD8BE, 0xD8BA), rw(0xD8DE) & 0xFF, rw(0xD87A), rw(0xD87E), rw(0xD882), rw(0xD85A), rw(0x6A6C) & 0xFF))
  end
  if rec then path[rw(0xD8C2)] = true end
end, emu.eventType.startFrame)
local st
to_game1p() wait(300) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
local function run(code, k)
  local name = code and string.format('%02X', code) or 'ctl' .. k
  local before = {}
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(2)
  at(function()
    tee = tee or rw(0xD8C2)
    if code then
      local n = {}
      if CELLS then for c in CELLS:gmatch("[^,]+") do n[#n + 1] = tonumber(c) end
      else for c in pairs(path) do if c ~= tee and emu.read(0x8390 + c, W) == 0 then n[#n + 1] = c end end end
      table.sort(n)
      for _, c in ipairs(n) do emu.write(LAYER + c, code, W) end
      print(name, 'cells', table.concat(n, ' '))
    else path, rec = {}, true end
    for a, v in pairs(hits) do before[a] = v end
    logging, t0 = true, frame
  end)
  shoot(k)
  for _, w in ipairs({130, 70, 100, 150}) do wait(w) if SHOTS ~= 0 then S(name .. '_' .. _) end end
  wait(LEN - 450)
  at(function()
    logging = false
    local h = {}
    for a, v in pairs(hits) do if v ~= before[a] then h[#h + 1] = string.format('%06X:%d', a, v - before[a]) end end
    table.sort(h)
    print(name, 'end', 'handlers', table.concat(h, ' '))
    if not code then local p = {} for c in pairs(path) do p[#p + 1] = c end table.sort(p) print('path', k, table.concat(p, ' '), 'ability', rw(0xD85A)) rec = false end
  end)
end
-- SEARCH=n: only the untouched shot, for K = 0..n-1 (prints each path), to pick K
if SEARCH then for k = 0, SEARCH - 1 do run(nil, k) end
else run(nil, K) for _, c in ipairs(list) do run(c, K) end end
