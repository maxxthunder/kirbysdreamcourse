-- Kirby's pose frames: logs every pose asked of the pose-group lookup $87DACA (A = group 0-9, Y = variant<<8 | pose),
-- every graphics list queued through $808696 (A, caller), and every (frame table, frame) drawn by the player-sprite
-- drawer $809EBD (table [$0B9E,X], frame $0B7E,X). SCENE=dance: the 13 DANCE SELECT entries (MEDAL=n adds the medal
-- catch, as dn_dances.lua); SCENE=demo: DEMO PLAY demos ONLY="1,2,..." (1-20, default all), each DEMOF frames.
MAXF = 400000
local P, W = emu.memType.snesPrgRom, emu.memType.snesWorkRam
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function ret(s, k) local sp = s["cpu.sp"] + (k or 0) return emu.read(sp + 1, W) | emu.read(sp + 2, W) << 8 | emu.read(sp + 3, W) << 16 end
local seen, order, tag = {}, {}, ''
local function note(k) if not seen[k] then seen[k] = 0 order[#order + 1] = k print(tag .. ' new ' .. k) end seen[k] = seen[k] + 1 end
emu.addMemoryCallback(function() local s = emu.getState()
  note(string.format('POSE g%d y%04X', s["cpu.a"] & 0xFF, s["cpu.y"])) end, emu.callbackType.exec, off(0x87DACA), off(0x87DACA), emu.cpuType.snes, P)
emu.addMemoryCallback(function() local s = emu.getState()
  note(string.format('GFX %04X from %06X', s["cpu.a"], ret(s) - 2)) end, emu.callbackType.exec, off(0x808696), off(0x808696), emu.cpuType.snes, P)
emu.addMemoryCallback(function() local s = emu.getState() local x = s["cpu.x"]
  local f = emu.readWord(0x0B7E + x, W) if f >= 0x8000 then return end
  note(string.format('SPR x%02X tbl %02X%04X f%02X', x, emu.read(0x0BBE + x, W), emu.readWord(0x0B9E + x, W), f)) end,
  emu.callbackType.exec, off(0x809EBD), off(0x809EBD), emu.cpuType.snes, P)
local function want(def) local t = {} for n in (ONLY or def):gmatch("%d+") do t[#t + 1] = tonumber(n) end return t end
if SCENE == 'dance' then
  poke("81C80E:80,81C837:80")
  if MEDAL then local m = off(0x85C028)
    emu.addMemoryCallback(function() emu.writeWord(0xEC4B, 1, W) emu.writeWord(0xEC3B, MEDAL, W) end, emu.callbackType.exec, m, m, emu.cpuType.snes, P) end
  for _, k in ipairs(want("1,2,3,4,5,6,7,8,9,10,11,12,13")) do
    at(function() emu.reset() end)
    wait(600) press({start=true}) wait(200) for j = 1, 5 do press({down=true}) wait(20) end press({a=true}) wait(200)
    if k > 8 then press({down=true}) wait(20) end
    press({a=true}) wait(200)
    for j = 1, (k > 8 and k - 9 or k - 1) do press({down=true}) wait(20) end
    at(function() tag = 'E' .. k end) press({a=true}) wait(DANCEF or 2400) S(string.format('dance%02d', k))
  end
elseif SCENE == 'demo' then
  for _, k in ipairs(want("1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20")) do
    at(function() emu.reset() end)
    wait(600) press({start=true}) wait(200) for j = 1, 2 do press({down=true}) wait(20) end press({a=true}) wait(200)
    for j = 1, (k - 1) // 5 do press({down=true}) wait(20) end
    for j = 1, (k - 1) % 5 do press({right=true}) wait(20) end
    at(function() tag = 'D' .. k end) press({a=true})
    for j = 1, 4 do wait((DEMOF or 2400) // 4) S(string.format('demo%02d_%d', k, j)) end
  end
else
  at(function() tag = 'PLAY' end) to_game1p() wait(200) shoot(0) wait(900) S('play')
end
at(function() for _, k in ipairs(order) do print('SUM', k, seen[k]) end end)
