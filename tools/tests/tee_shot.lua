-- Special Tee Shot (proto): one fixed shot on hole HOLE (1-10) of class CLASS (0-7), chosen like tee_holes.lua
-- (hole counter $9E0D and class $9E07 set when $80FDB2 looks them up). From the intro: A, then A every 30 frames
-- until the power gauge is up ($C875 = 1), AIM frames of Left (negative: Right), A, POW frames, A (stop the gauge).
-- While the ball moves ($C875 = 2) its handler ($83BD7A, X = the slot) logs world X/Y in whole units ($A1D1/$A5D1,X),
-- screen position ($C7D3/$C7D7) and scroll ($3F90/$3F92) every frame as POS lines; screenshots g<frames since the gauge> every 30 frames.
MAXF = 9000
if POKE then poke(POKE) end
local done = false
emu.addMemoryCallback(function() if not done then done = true emu.writeWord(0x9E0D, (HOLE or 1) - 1, W)
  if CLASS then emu.writeWord(0x9E07, CLASS, W) end end end,
  emu.callbackType.exec, 0x7DB2, 0x7DB2, emu.cpuType.snes, emu.memType.snesPrgRom)
local t0, n = nil, 0
emu.addMemoryCallback(function() if not t0 then return end local x = emu.getState()['cpu.x']
  print(string.format('POS %d slot %d x %d y %d scr %d %d scroll %d %d', n - t0, x, rw(0xA1D1 + x), rw(0xA5D1 + x),
    rw(0xC7D3), rw(0xC7D7), rw(0x3F90), rw(0x3F92))) end, emu.callbackType.exec, 0x1BD7A, 0x1BD7A, emu.cpuType.snes, emu.memType.snesPrgRom)
emu.addEventCallback(function() n = n + 1
  if t0 and (n - t0) % 30 == 0 and n - t0 <= (LEN or 600) then shot(string.format('g%04d', n - t0)) end end, emu.eventType.endFrame)
local function mash() if rw(0xC875) == 1 then return {} end
  for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(420)
q[#q+1] = mash
at(function() t0 = n print('gauge at', n) end) wait(30)
if AIM and AIM ~= 0 then press({[AIM > 0 and 'left' or 'right']=true}, math.abs(AIM)) wait(10) end
press({a=true}) wait(POW or 40) press({a=true})
wait(LEN or 600)
at(function() print('end state', rw(0xC875), 'screen', rw(0xC7D3), rw(0xC7D7)) end)
