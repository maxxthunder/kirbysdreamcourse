-- A won King Dedede fight, US/EU. A member is made, the cart reset, the member loaded, and on its course map
-- $D7BC/$D7BE = 8, $D7C0 = 16 start the fight (as tools/emu/cov.lua MODE="dedede"). The fight sets Dedede's health
-- $ED2D to $18 ($87E6B4); after each shot $87E7ED goes to the win ($87E86D) when it is 0. HP (default 0) is written
-- there once the fight has started, then shots are played. Controller 2's X is pressed now and then (WIN loop).
-- Prints when the routines in WATCH first run, $ED2D after each shot; the CDL is written as dedede_win.cdl.
MAXF = 40000
local WATCH = {0x87E7D7, 0x87E86D, 0x87E8B7, 0x84FB26, 0x878A2C, 0x878796}
for _, a in ipairs(WATCH) do watch(a) end
local P = emu.memType.snesPrgRom
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
press({a=true}) wait(900) S('fight')
at(function() print('health at start', rw(0xED2D)) emu.writeWord(0xED2D, HP or 0, W) end)
for k = 1, SHOTS or 3 do
  shoot(k * 5) for i = 1, 6 do wait(100) press({p2={x=true}}) end
  at(function() print('shot', k, 'health', rw(0xED2D), 'won', hits[0x87E86D]) end) S('shot' .. k)
end
for i = 1, 40 do wait(300) if i % 4 == 0 then S('after' .. i) end end
at(function()
  for _, a in ipairs(WATCH) do print(string.format('%06X runs %d first %s', a, hits[a], tostring(first[a]))) end
  local c = emu.getCdlData(P) local t = {}
  for i = 0, #c do t[#t+1] = string.format('%02x', c[i] or 0) end print('CDLBIN dedede_win ' .. table.concat(t)) end)
