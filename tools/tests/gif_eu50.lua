-- GIF frames: the same shot on the US and European carts (run once with us, once with eu), for tools/gif.py --realtime.
-- One-player game, course 1 hole 1, the ph_trace.lua straight shot (A, A, A, POW frames of gauge, A). On the first
-- ball update with the ball moving its speed is forced to V = "vx,vy,vz" (unset: the shot is left as played) and the spin
-- zeroed, so both carts fly the identical shot whatever their menus and gauge did. A frame f<frame>.png every frame
-- from the gauge on until AFTER frames past the ball stopping (speed x/y/z all 0); prints the launch and stop frames.
-- Both carts roll the same frames (POW=12: launch speed 1913 0 0, no spin, launch frame 3039, stopped 160 frames later),
-- so V is not needed. docs/img/gif/eu_50hz.gif: run with LUA='POW=12' on us and eu, then
--   python tools/gif.py eu_50hz.gif <scratch>/gif_eu50_us <scratch>/gif_eu50_eu --frames 3039-3199 --realtime 60.0988,50.007
--     --crop 0,24,256,150 --hold 2000 --label "US - 60 Hz" --label "Europe - 50 Hz" (the GIF uses a middle dot)
MAXF = 12000
local P = emu.memType.snesPrgRom
local function s16(v) return v >= 0x8000 and v - 0x10000 or v end
local rec, launch, stop = false, nil, nil
emu.addMemoryCallback(function()
  local vx, vy, vz = s16(rw(0xD9D4)), s16(rw(0xD9D6)), s16(rw(0xD9D8))
  if launch or (vx == 0 and vy == 0) then return end
  launch = frame
  print(string.format('launch frame %d v %d %d %d spin %04X %04X %04X', frame, vx, vy, vz, rw(0xD9CC), rw(0xD9CE), rw(0xD9D0)))
  if not V then return end
  local x, y, z = V:match("(-?%d+),(-?%d+),(-?%d+)")
  emu.writeWord(0xD9D4, tonumber(x) & 0xFFFF, W) emu.writeWord(0xD9D6, tonumber(y) & 0xFFFF, W) emu.writeWord(0xD9D8, tonumber(z) & 0xFFFF, W)
  for _, a in ipairs({0xD9CC, 0xD9CE, 0xD9D0}) do emu.writeWord(a, 0, W) end
end, emu.callbackType.exec, 0x0801C, 0x0801C, emu.cpuType.snes, P)
emu.addEventCallback(function()
  if not rec then return end
  shot(string.format('f%05d', frame))
  if launch and not stop and frame > launch + 4 and rw(0xD9D4) == 0 and rw(0xD9D6) == 0 and rw(0xD9D8) == 0 then
    stop = frame print(string.format('stop frame %d (%d frames after launch) x %04X y %04X', frame, frame - launch, rw(0xD9F2), rw(0xD9F6))) end
  if stop and frame >= stop + (AFTER or 90) then emu.stop(0) end
end, emu.eventType.endFrame)
to_game1p() wait(300)
press({a=true}) wait(40) press({a=true}) wait(40) at(function() rec = true end) press({a=true}) wait(POW or 30) press({a=true})
wait(3000) at(function() print('no stop') end)
