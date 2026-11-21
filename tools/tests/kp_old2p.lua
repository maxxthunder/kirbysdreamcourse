-- Run on a patched ROM (kirbybowl_old2p.ips applied) with a runner for any ROM file, REG="jp".
-- kirbybowl_old2p.ips check: a two-player game whose first hole is turned into 2P course c hole h by setting the course
-- and hole words ($6A5C = 16 + c-1, $6A60 = h-1) when the hole index is made ($81CCCE), so the game's own tables pick
-- the hole (a console reset before each). Shots of the intro pan (<label>_0.._5) and in play; prints the object-layer pointer the loader used and $3798.
MAXF = 200000
local P = emu.memType.snesPrgRom
local function prg(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local want
emu.addMemoryCallback(function() if want then emu.writeWord(0x6A5C, want[1], W) emu.writeWord(0x6A60, want[2], W) end end,
  emu.callbackType.exec, prg(0x81CCCE), prg(0x81CCCE), emu.cpuType.snes, P)
local function objptr(i) local a = prg(0x8AAC70 + i * 3) return emu.read(a, P) | emu.read(a + 1, P) << 8 | emu.read(a + 2, P) << 16 end
MIRROR = true
for e in (HOLES or "a6/3/7;b3/4/4;a2/3/3;b1/4/2;83/1/4"):gmatch("[^;]+") do
  local label, c, h = e:match("([^/]+)/(%d+)/(%d+)") c, h = tonumber(c), tonumber(h)
  at(function() want = {15 + c, h - 1} emu.reset() end) wait(600) press({start=true}) wait(120) press({down=true}) wait(30)
  for i = 1, 6 do press({a=true}) wait(170) end
  press({start=true}) wait(300) press({a=true})
  for k = 0, 5 do wait(90) S(label .. '_' .. k) end
  wait(200) S(label .. '_p')
  at(function() local i = rw(0xABB4) print(label, 'course', rw(0x6A5C), 'hole', rw(0x6A60), 'index', i,
    string.format('objptr %06X', objptr(i)), 'prot $3798', rw(0x3798)) end)
end
