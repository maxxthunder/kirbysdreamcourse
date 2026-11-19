-- Kirby Bowl (Japan): which code reads the debug menu's flags. From power-on, every flag the menu edits
-- ($ED2B-$ED47) and SLOWMOTION ($000A) is held at 1 while the game boots, a one-player game starts and a shot is
-- played; each instruction that reads one of them is printed once (PC, address). The tomato count ($D7F2) is
-- watched too as a control: if it is not listed, the hook failed.
MAXF = 9000
local seen = {}
local function log(a) local s = emu.getState() local pc = (s["cpu.k"] << 16) | s["cpu.pc"]
  local k = string.format('%06X %06X', pc, a) if not seen[k] then seen[k] = true print('read', k, 'frame', frame) end end
local function set() for a = 0xED2B, 0xED47, 2 do if a ~= 0xED3B and a ~= 0xED3D then emu.writeWord(a, 1, W) end end emu.writeWord(0x000A, 1, W) end
for _, r in ipairs({{0xED2B, 0xED48}, {0x000A, 0x000B}, {0xD7F2, 0xD7F2}}) do
  emu.addMemoryCallback(function(a) log(a) end, emu.callbackType.read, r[1], r[2], emu.cpuType.snes, emu.memType.snesWorkRam) end
-- the boot clears RAM, so the flags are set again every 50 frames until the shot
local holding = true
emu.addEventCallback(function() if holding and frame % 50 == 0 then set() end end, emu.eventType.endFrame)
to_game1p() wait(200) at(function() set() end) S('set') shoot(0) wait(150) S('mid') wait(500) S('after')
at(function() print('slowmotion', rw(0x000A)) end)
