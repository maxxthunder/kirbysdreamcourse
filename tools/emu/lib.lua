-- Kirby's Dream Course helpers, prepended to test scripts by run.sh
W=emu.memType.snesWorkRam
function rd(a) return emu.read(a,W) end
function rw(a) return emu.readWord(a,W) end
function S(n) at(function() shot(n) end) end
function D(n) at(function() dump(n) end) end
local frames = 0
emu.addEventCallback(function() frames = frames + 1 if frames > (MAXF or 30000) then print('MAXF reached') emu.stop(1) end end, emu.eventType.startFrame)
-- two pads: a queue entry's p2 field is controller 2's buttons ({a=true, p2={x=true}}); MIRROR=true sends
-- controller 1's buttons to both. Mesen's setInput is (input, subport, port).
function tick()
  local s = table.remove(q, 1)
  if s == nil then if hold then emu.setInput(pad or {}, 0, 0) return end emu.stop(0) return end
  if type(s) == "function" then s = s() or {} end
  emu.setInput(s, 0, 0) emu.setInput(s.p2 or (MIRROR and s) or {}, 0, 1)
end
function press2(b, n) press({p2=b}, n) end
-- title -> a two-player game on the first course (no save file needed), first shot ready
function to_2p() wait(600) press({start=true}) wait(120) press({down=true}) wait(30) end
function to_game2p() MIRROR = true to_2p() for i = 1, 6 do press({a=true}) wait(170) end press({start=true}) wait(300) press({a=true}) wait(200) at(function() MIRROR = false end) end
-- count executions of a ROM address in any mirror: hits[addr], first[addr] = frame of the first one
hits, first, frame = {}, {}, 0
emu.addEventCallback(function() frame = frame + 1 end, emu.eventType.startFrame)
function watch(addr) hits[addr] = 0 local o = (addr >> 16 & 0x7F) * 0x8000 + (addr & 0x7FFF)
  emu.addMemoryCallback(function() hits[addr] = hits[addr] + 1 first[addr] = first[addr] or frame end, emu.callbackType.exec, o, o, emu.cpuType.snes, emu.memType.snesPrgRom) end
-- title -> a one-player game on a blank save, course 1 hole 1, first shot ready. NAME ENTRY refuses an empty
-- name: draw a line (A + Right), hold Down until the pencil is on OK, press A.
function to_map1p() wait(BOOT or (REG == "jp" and 1300 or 600)) press({start=true}) wait(200) for i = 1, 3 do press({a=true}) wait(250) end
  press({a=true,right=true}, 20) wait(20) press({down=true}, 50) wait(10) press({a=true}) wait(250) end
function to_game1p() to_map1p() for i = 1, 3 do press({a=true}) wait(200) end end
