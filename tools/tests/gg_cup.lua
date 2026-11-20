-- Cup codes, US/EU: course 1 hole 1 as in clear.lua (two fixed shots knock out the enemies, the last one becomes the
-- cup), then from a savestate there TRIES shots (shoot(k), k = 0 .. TRIES-1) are each played and it is noted whether
-- the ball dropped in ($DA4A set, $82AE2E). CODES (hex "addr:val,...") is poked after the savestate, so the plain
-- cart and a code are compared on the same shots in one run (VARS = list of CODES strings, "" = plain).
MAXF = 90000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function patch(s) local old = {} for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16)
  old[#old+1] = string.format("%06X:%02X", a, emu.read(off(a), P)) emu.write(off(a), tonumber(v, 16), P) end return table.concat(old, ",") end
to_game1p() wait(200)
for h = 1, 2 do shoot(h * 3) wait(700) end
S('cup_ready')
local st, undo, res, got
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for i, v in ipairs(VARS or {""}) do
  at(function() res = {} end)
  for k = 0, (TRIES or 16) - 1 do
    at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
    at(function() undo = patch(v) got = nil end)
    shoot(k)
    for j = 1, 50 do wait(10) at(function() if not got and rw(0xDA4A) ~= 0 then got = frame end end) end
    at(function() res[#res+1] = got and 'X' or '.' if got and not res.shot then res.shot = true S(string.format('cup_v%d_k%d', i, k)) end
      patch(undo) end)
  end
  at(function() print(string.format('[%s] drops in: %s (%d of %d), CRIPPLE %d', v, table.concat(res), #table.concat(res):gsub('%.', ''), #res, rw(0x3798))) end)
end
