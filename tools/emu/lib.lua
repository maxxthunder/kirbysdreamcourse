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
-- Special Tee Shot (proto) sign-in: steer the pencil to (tx, ty) by its position ($FB94, $FB96), holding extra
-- buttons on the way (e.g. {a=true} to draw)
function steer(tx, ty, extra)
  local function f()
    local x, y, b = rw(0xFB94), rw(0xFB96), {}
    for k, v in pairs(extra or {}) do b[k] = v end
    if x < tx - 1 then b.right = true elseif x > tx + 1 then b.left = true end
    if y < ty - 1 then b.down = true elseif y > ty + 1 then b.up = true end
    if b.right or b.left or b.up or b.down then table.insert(q, 1, f) end
    return b
  end
  q[#q+1] = f
end
-- title -> 1 PLAYER STROKE -> NEW MEMBER -> sign a short line -> OK
function to_tee_member()
  wait(500) press({start=true}) wait(150) press({a=true}) wait(200) press({down=true}, 8) wait(60) press({a=true}) wait(200)
  steer(0xB0, 0x60) steer(0xC8, 0x60, {a=true}) wait(5) steer(0xD8, 0x84) wait(5) press({a=true}) wait(250)
end
-- run fn inside the CPU (savestates can only be made or loaded there): it runs at the next frame interrupt
local cpu_todo
do local P = emu.memType.snesPrgRom local o = emu.readWord(0x7FEA, P) & 0x7FFF
  emu.addMemoryCallback(function() if cpu_todo then local f = cpu_todo cpu_todo = nil f() end end, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
function in_cpu(fn) cpu_todo = fn end
-- patch ROM bytes: poke("80F876:AD,81C80E:80")
function poke(s) for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16) emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), tonumber(v, 16), emu.memType.snesPrgRom) end end
-- shot search from the first tee of a one-player game: tries turn/power variations from a savestate until
-- found() is true, then calls after(k, state) (which may queue more input). shoot(k) queues try k's input:
-- turn, Up for a fly shot if FLY is set, A (aim), A (spin panel), A (power gauge), A again to stop the gauge.
function shoot(k) local d = k % 2 == 0 and 'left' or 'right'
  if k > 0 then press({[d]=true}, (k // 2 % 8 + 1) * 6) end
  if FLY then press({up=true}, 4) end
  press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(12 + (k // 16) * 12) press({a=true}) end
function shot_search(n, found, after)
  local st, done
  to_game1p() wait(300) at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for k = 0, n - 1 do
    at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) end end) wait(3)
    shoot(k)
    for i = 1, 70 do wait(10) at(function() if not done and found() then done = true q = {} print('found at try', k, 'frame', frame) after(k, st) end end) end
  end
  at(function() print('nothing found in', n, 'tries') end)
end
