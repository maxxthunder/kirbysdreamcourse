-- The UFO's height check with the wrong operand, US/EU: $82D257 subtracts $DA06 (the floor's fraction) where $DA08 (its
-- whole part) belongs. On each hole in HOLES (indexes) the same shot is played twice from one savestate, as shipped and
-- with 82D258:08; UFO is put in hand ($D9C4 = 10, $D9CA = 0) WAITB frames into the shot and B pressed. Prints every
-- STEP frames both runs' ball, floor, airborne $D9EC, state $D77A, fuel $D762; and how often the check sent it to the ground ($82D235).
MAXF = 400000
local P = emu.memType.snesPrgRom
-- ABIL, PATCH = {file offset, as shipped, put right}: the same A/B for another ability's slip. Needle in the air ($82CACF writes
-- $D9F8, not $D9FA): ABIL=4 FLY=true PATCH={0x14AD3,0xF8,0xFA}
local cur, hset, landed
emu.addMemoryCallback(function() if cur and not hset then hset = true emu.writeWord(0x6A5A, cur // 8, W) emu.writeWord(0x6A5E, cur % 8, W) end end,
  emu.callbackType.exec, 0x130A4, 0x130A4, emu.cpuType.snes, P)
emu.addMemoryCallback(function() landed = (landed or 0) + 1 end, emu.callbackType.exec, 0x15235, 0x15235, emu.cpuType.snes, P)
-- the hand: just before $82C8A2 looks at the held ability
local give
emu.addMemoryCallback(function() if give then give = false emu.writeWord(0xD9C4, ABIL or 10, W) emu.writeWord(0xD9CA, 0, W) end end, emu.callbackType.exec, 0x148A2, 0x148A2, emu.cpuType.snes, P)
-- POS = "x,y,dx,dy": 30 frames after B the rolling UFO is set on that cell's middle, heading dx,dy at its own speed ($0708)
local place
emu.addMemoryCallback(function() if not place then return end local p = {} for n in POS:gmatch("[-%d]+") do p[#p + 1] = tonumber(n) end place = false
  local c = p[2] * rw(0x8B92) + p[1] local h = rd(0x7390 + c) * 2 + (HI or 0)
  emu.writeWord(0xD9F0, 0x8000, W) emu.writeWord(0xD9F2, p[1], W) emu.writeWord(0xD9F4, 0x8000, W) emu.writeWord(0xD9F6, p[2], W)
  emu.writeWord(0xD9F8, emu.readWord(0x40000 + h, P), W) emu.writeWord(0xD9FA, emu.readWord(0x400C8 + h, P), W)
  emu.writeWord(0xD9D4, p[3] * 1800 & 0xFFFF, W) emu.writeWord(0xD9D6, p[4] * 1800 & 0xFFFF, W) emu.writeWord(0xD9D8, 0, W) emu.writeWord(0xD9EC, 0, W)
end, emu.callbackType.exec, 0x0801C, 0x0801C, emu.cpuType.snes, P)
local function fx(i, f) local v = rw(i) return (v > 32767 and v - 65536 or v) + rw(f) / 65536 end
local mapst, tee
to_map1p() at(function() in_cpu(function() mapst = emu.createSavestate() end) end) wait(3)
for h in (HOLES or "10,0"):gmatch("[^,]+") do
  at(function() cur = tonumber(h) hset = false in_cpu(function() emu.loadSavestate(mapst) end) end) wait(3)
  for i = 1, 3 do press({a=true}) wait(200) end wait(900)
  at(function() in_cpu(function() tee = emu.createSavestate() end) end) wait(3)
  local log = {}
  for v, b in ipairs(PATCH and {PATCH[2], PATCH[3]} or {0x06, 0x08}) do
    at(function() emu.write(PATCH and PATCH[1] or 0x15258, b, P) in_cpu(function() emu.loadSavestate(tee) end) landed = 0 log[v] = {} end) wait(3)
    shoot(K or 0) wait(WAITB or 30)
    at(function() give = true end) press({b=true}, 3) if POS then wait(45) at(function() place = true end) end
    for i = 1, (LEN or 700) // (STEP or 20) do wait(STEP or 20) at(function()
      log[v][i] = string.format('%.2f %.2f z%.3f fl%.3f air%d st%d fuel%d ab%d dn%d', fx(0xD9F2, 0xD9F0), fx(0xD9F6, 0xD9F4), fx(0xD9FA, 0xD9F8), fx(0xDA08, 0xDA06), rw(0xD9EC), rw(0xD77A), rw(0xD762), rw(0xD9C8), landed)
      if i % 10 == 3 then S(h .. '_' .. v .. '_' .. i) end end) end
  end
  at(function() emu.write(PATCH and PATCH[1] or 0x15258, PATCH and PATCH[2] or 6, P) print('hole ' .. h) for i = 1, #log[1] do print(string.format('%4d  %-62s | %s', i * (STEP or 20), log[1][i], log[2][i])) end end)
end
