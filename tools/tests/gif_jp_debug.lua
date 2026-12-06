-- GIF frames: Kirby Bowl (Japan)'s debug menu on Start during play (as jp_debug.lua: 81B038:C2 81B039:F3 81B03A:88,
-- $ED3D = $17 so page 3 does not blank the screen). Start, a few cursor moves, R twice (pages 2 and 3), Start to leave.
-- Frames f<frame>.png every EVERY (default 3) frames; button frames are printed.
local P = emu.memType.snesPrgRom
for a, v in pairs({[0x81B038]=0xC2, [0x81B039]=0xF3, [0x81B03A]=0x88}) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end
local rec = false
emu.addEventCallback(function() if rec and frame % (EVERY or 3) == 0 then shot(string.format('f%05d', frame)) end end, emu.eventType.endFrame)
local function both(b) local t = {p2 = {}} for k, v in pairs(b) do t[k] = v t.p2[k] = v end return t end
local function ev(t) at(function() print(t, frame) end) end
to_game2p() wait(300) at(function() emu.writeWord(0xED3D, 0x17, W) rec = true end) wait(30)
ev('start') press(both({start=true})) wait(60)
for i = 1, 2 do press(both({down=true})) wait(20) end
for i = 1, 3 do press(both({right=true})) wait(20) end wait(30)
ev('page2') press(both({r=true})) wait(60) ev('page3') press(both({r=true})) wait(60)
ev('leave') press(both({start=true}), 2) wait(120) ev('end')
