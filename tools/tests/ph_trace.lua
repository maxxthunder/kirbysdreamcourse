-- Ball physics trace, US cart (course 1 hole 1, the gg_phys.lua shot) or the proto (REG tee: the tee_shot.lua shot on
-- class CLASS hole HOLE, AIM frames of Left, POW frames of gauge). One line per physics pass (exec of the ball update:
-- US $81801C, proto $80DF07): frame, pass, x, y, z (whole.frac hex), velocity x/y/z, speed |vxy|, shape, terrain/ability,
-- friction word in force, airborne flag. SPEED=n: on the first pass with the ball moving the horizontal speed is rescaled
-- to n (same direction) and z speed and spin are zeroed, so both carts can roll the same shot. LEN = passes logged.
MAXF = 12000
if POKE then poke(POKE) end
local P = emu.memType.snesPrgRom
local tee = REG == "tee"
local function s16(v) return v >= 0x8000 and v - 0x10000 or v end
local A = tee and {x=0x9F2F, xf=0x9F2D, y=0x9F33, yf=0x9F31, z=0x9F37, zf=0x9F35, vx=0x9F39, vy=0x9F3B, vz=0x9F3D,
  shape=0x9F73, terr=0x9F79, fr=0x9FA3, air=0x9F2B, dir=0x9F45}
  or {x=0xD9F2, xf=0xD9F0, y=0xD9F6, yf=0xD9F4, z=0xD9FA, zf=0xD9F8, vx=0xD9D4, vy=0xD9D6, vz=0xD9D8,
  shape=0xDA04, terr=0xD9C8, fr=0xDA3A, air=0xD9EC, dir=0xD9DA}
local n, on, done, last = 0, false, false, -1
local hook = tee and 0x05F07 or 0x0801C
emu.addMemoryCallback(function() if not on or n >= (LEN or 400) then return end
  local vx, vy = s16(rw(A.vx)), s16(rw(A.vy))
  if not done and (vx ~= 0 or vy ~= 0) then done = true
    print(string.format('launch v %d %d %d dir %d', vx, vy, s16(rw(A.vz)), rw(A.dir)),
      tee and string.format('set C855 %d power C87B %04X spin 9F47 %04X %04X %04X C887 %d C919 %d', rw(0xC855), rw(0xC87B), rw(0x9F47), rw(0x9F49), rw(0x9F4B), rw(0xC887), rw(0xC919))
          or string.format('power 6ADC %04X spin D9CC %04X D9CE %04X D9D0 %04X', rw(0x6ADC), rw(0xD9CC), rw(0xD9CE), rw(0xD9D0)))
    if SPEED then local m = math.sqrt(vx * vx + vy * vy) vx, vy = math.floor(vx * SPEED / m + 0.5), math.floor(vy * SPEED / m + 0.5)
      emu.writeWord(A.vx, vx & 0xFFFF, W) emu.writeWord(A.vy, vy & 0xFFFF, W) emu.writeWord(A.vz, 0, W)
      for _, a in ipairs(tee and {0x9F47, 0x9F49, 0x9F4B} or {0xD9CC, 0xD9CE, 0xD9D0}) do emu.writeWord(a, 0, W) end
      print('rescaled to', vx, vy) end end
  if not done then return end
  n = n + 1
  print(string.format('P %d f %d x %04X.%04X y %04X.%04X z %04X.%04X v %d %d %d sp %.0f shape %d terr %d fr %04X air %d',
    n, frame, rw(A.x), rw(A.xf), rw(A.y), rw(A.yf), rw(A.z), rw(A.zf), vx, vy, s16(rw(A.vz)), math.sqrt(vx * vx + vy * vy),
    rw(A.shape), rw(A.terr), rw(A.fr), rw(A.air)),
    tee and string.format('buf %d shown %d stop %d', rw(0x9FC7), rw(0x9FC9), s16(rw(0xC7F3))) or '') end,
  emu.callbackType.exec, hook, hook, emu.cpuType.snes, P)
if tee then
  -- SPIN=0..4: the spin meter's stop ($C919: +20 +10 0 -10 -20 sideways, table $82861C) forced when $80F594 sets the spin
  if SPIN then emu.addMemoryCallback(function() emu.writeWord(0xC919, SPIN, W) end,
    emu.callbackType.exec, 0x075A1, 0x075A1, emu.cpuType.snes, P) end
  -- SET=0..2: the physics set ($C855, $C857 = 2 * it) forced whenever $808DF4 loads it
  if SET then emu.addMemoryCallback(function() emu.writeWord(0xC855, SET, W) emu.writeWord(0xC857, SET * 2, W) end,
    emu.callbackType.exec, 0x00E06, 0x00E06, emu.cpuType.snes, P) end
  emu.addMemoryCallback(function(a, v) print(string.format('C855 write %d at f %d pc %06X', v, frame, emu.getState()['cpu.k'] * 0x10000 + emu.getState()['cpu.pc'])) end,
    emu.callbackType.write, 0x7EC855, 0x7EC855, emu.cpuType.snes)
  local hd = false
  emu.addMemoryCallback(function() if not hd then hd = true emu.writeWord(0x9E0D, (HOLE or 1) - 1, W)
    if CLASS then emu.writeWord(0x9E07, CLASS, W) end end end,
    emu.callbackType.exec, 0x7DB2, 0x7DB2, emu.cpuType.snes, P)
  local function mash() if rw(0xC875) == 1 then return {} end
    for i = 1, 30 do table.insert(q, 1, {}) end table.insert(q, 31, mash) return {a=true} end
  to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(420)
  q[#q+1] = mash wait(30)
  if AIM and AIM ~= 0 then press({[AIM > 0 and 'left' or 'right']=true}, math.abs(AIM)) wait(10) end
  press({a=true}) wait(POW or 40) at(function() on = true end) press({a=true})
else
  to_game1p() wait(300)
  if FLY then press({up=true}, 4) end
  press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(POW or 30) at(function() on = true end) press({a=true})
end
wait(LEN and LEN * 2 or 800) S('end')
