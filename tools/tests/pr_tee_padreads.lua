-- Special Tee Shot (proto): every instruction that reads a pad byte ($51-$62: held, repeat, new, current player's
-- copies), listed once per screen with its first frame. Screens: title (idle, then the attract demo), the 1/2 PLAYER
-- menu, members list, sign-in, SELECT CLASS, hole intro, play (one shot), pause (Start in play). Buttons are mashed in
-- each screen so tests behind other tests are reached too.
MAXF = 9000
local phase, seen, order = 'title', {}, {}
local P = emu.memType.snesPrgRom
emu.addMemoryCallback(function(addr)
  local s = emu.getState() local pc = (s['cpu.k'] << 16) | s['cpu.pc'] local key = phase .. ' ' .. string.format('%06X', pc)
  if not seen[key] then seen[key] = string.format('%04X', addr) order[#order+1] = key print(string.format('READ %s %s f %d', key, seen[key], frame)) end
end, emu.callbackType.read, 0x51, 0x62, emu.cpuType.snes, emu.memType.snesWorkRam)
local function ph(n) at(function() phase = n end) end
local function mash(n) for i = 1, n do for _, b in ipairs({'b','y','x','l','r','select'}) do press({[b]=true}, 2) end end end
wait(1300) ph('menu') press({start=true}) wait(150) mash(1) ph('members') press({a=true}) wait(200) mash(1)
press({down=true}, 8) wait(60) ph('signin') press({a=true}) wait(200)
steer(0xB0, 0x60) steer(0xC8, 0x60, {a=true}) wait(5) steer(0xD8, 0x84) wait(5) press({a=true}) wait(250)
ph('class') mash(1) press({a=true}) wait(220) ph('intro') mash(1) press({a=true}) wait(220) press({a=true}) wait(420)
ph('play') for i = 1, 6 do press({a=true}) wait(30) end wait(300)
ph('pause') press({start=true}) wait(60) mash(1) press({up=true}) press({down=true}) press({start=true}) wait(100)
at(function() print('done', #order) end)
