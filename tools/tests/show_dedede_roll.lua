-- King Dedede's unused graphics on the US/EU cart, by Game Genie codes. The member is made and the fight picked on the map as in dedede.lua.
-- pose: 878D88:17 (one code): frame $17, leaning back, mouth open, for the 48 frames he stands still in his entrance (normally frame $0C).
-- roll: 87E712:02 loads the third tile block $8FE6A4 too; 879078:1A 8790A7:04 8790AF:EE 8790BC:EE turn the head shaking of the beaten scene
--   ($8790AC, frames $18/$19 in turn, 8 times) into INC $ED1D eight times from $1A: frames $1B-$22, one full turn. All five are needed together.
--   The fight is then won with buttons only: a shot search from savestates as in dedede_hits.lua (KS: the tries kept; another try is searched if one misses).
-- POSE='878D88:0C' ROLL='8787F1:CB,87E7D4:AD' is the unchanged scene, won with the fixes of show_dedede_bugs.lua on.
-- Frames <case><n>.png, n from the start of the entrance ($878CA8) or of the beaten scene ($87E86D). KS={0} HP=6 is a quick look.
MAXF = 200000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function on(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, off(a), off(a), emu.cpuType.snes, P) end
local function sum() local s = 0 for a = 0x11FC0, 0x12FFF do s = (s * 31 + emu.read(a, W)) & 0xFFFFFF end return string.format('%06X', s) end
local name, t0, aims, over, won, ended = '', nil, 0, 0, false, false
emu.addEventCallback(function() local n = t0 and frame - t0 if n and n < (won and 1100 or 330) and n % 2 == 0 then shot(string.format('%s%05d', name, n)) end end, emu.eventType.endFrame)
on(0x878CA8, function() t0 = name == 'pose' and frame or nil end)
on(0x87E78E, function() aims = aims + 1 if aims == 1 then print(name, 'first aim', frame, 'block 3', sum()) end end)
on(0x87E7D7, function() over = over + 1 end)
on(0x878F45, function() print('beaten at', frame, 'health', rw(0xED2D), 'block 3', sum()) end)
on(0x87E86D, function() print('win at', frame) won = true t0 = frame end)
on(0x87EB86, function() if won and t0 then print('frame set', string.format('%02X', rw(0xED1D)), frame - t0) end end)
on(0x87E8B7, function() print('ending starts', frame) ended = true end)
to_map1p() wait(100) at(function() emu.reset() end) wait(600) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC, 8, W) emu.writeWord(0xD7BE, 8, W) emu.writeWord(0xD7C0, 16, W) end) wait(10)
local map
at(function() in_cpu(function() map = emu.createSavestate() end) end) wait(3)
at(function() name = 'pose' poke(POSE or '878D88:17') end) press({a=true}) wait(900)
at(function() poke('878D88:0C') name = 'roll' poke(ROLL or '87E712:02,879078:1A,8790A7:04,8790AF:EE,8790BC:EE') aims = 0 t0 = nil in_cpu(function() emu.loadSavestate(map) end) end) wait(3)
press({a=true}) wait(900)
local function fly(k) wait(k % 6 * 50) press({right=true}, k // 6 % 6 * 7 + 2) press({up=true}, 4)
  press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(k // 36 % 2 == 0 and 22 or 12) press({a=true}) end
if HP then at(function() emu.writeWord(0xED2D, HP, W) end) end
local round, tries = 0, KS or {0, 2, 0, 2}
local function search()
  round = round + 1
  local st, hp, done
  at(function() hp = rw(0xED2D) in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for i = -1, 71 do local k, base, seen = i < 0 and tries[round] or i
    if k and round < 9 then
      at(function() if not done then in_cpu(function() emu.loadSavestate(st) end) base = over end end) wait(3) fly(k)
      for j = 1, 90 do wait(10) at(function()
        if done or seen or not base or over == base then return end seen = true
        if rw(0xED2D) < hp and rw(0xED2D) <= math.max(0, hp - 6) then done = true q = {}
          print('round', round, 'try', k, 'health', hp, '->', rw(0xED2D), 'lives', rw(0xD7F4), 'frame', frame)
          if rw(0xED2D) == 0 then for w = 1, 60 do wait(50) at(function() if ended then q = {} wait(60) end end) end else wait(120) search() end end end) end
    end end
  at(function() if not done then print('round', round, 'no hit') end end)
end
search()
