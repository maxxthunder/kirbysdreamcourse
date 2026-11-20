-- Abilities across turns, one-player game. CODES (hex "addr:val,...") is poked first, e.g. the every-enemy-gives code
-- (828A4F:A9,828A50:AB,828A51:00) plus a candidate. Shots are tried from the first tee until the ball picks up an ability
-- (pending $D9C4 or current $D85A not 0), then that shot is played on, followed by SHOTS more shots, each with
-- USE (default "b") pressed every 18 frames while the ball moves. Prints each change of the ability words' low bytes with the PC,
-- and the ability words at each tee. LOSE=1 leaves one tomato before the first of those shots (a life is lost after it). UNDO (same form as CODES) is poked right after the pickup, to switch the give code off.
MAXF = 60000
local J = REG == "jp" and 2 or 0
if CODES then poke(CODES) end
local names = {[0xD85A] = 'D85A', [0xD9C4] = 'D9C4', [0xD9C6] = 'D9C6', [0xD9C8] = 'D9C8'}
local was = {}
for a, n in pairs(names) do
  emu.addMemoryCallback(function(addr, val) if was[a] == val then return end was[a] = val local s = emu.getState()
    print(frame, n .. ' <- ' .. val, string.format('pc %02X%04X', s['cpu.k'], s['cpu.pc'])) end,
    emu.callbackType.write, a + J, a + J, emu.cpuType.snes, W)
end
local function st(t) at(function() print(t, 'frame', frame, 'D85A', rw(0xD85A + J), 'D9C4', rw(0xD9C4 + J), 'D9C8', rw(0xD9C8 + J),
  'held D852', rw(0xD852 + J), 'shot', rw(0xD82A + J), 'tomatoes', rw(0xD7F0 + J), 'lives', rw(0xD7F4 + J), 'CRIPPLE', rw(0x3798)) end) end
shot_search(64, function() return rw(0xD9C4 + J) ~= 0 or rw(0xD85A + J) ~= 0 end, function(k)
  st('picked up') S('picked') if UNDO then at(function() poke(UNDO) end) end wait(500) st('next tee') S('tee1')
  for n = 1, (SHOTS or 2) do
    if LOSE and n == 1 then at(function() emu.writeWord(0xD7F0 + J, 1, W) end) end
    shoot(n * 5)
    for i = 1, 30 do press({[USE or "b"]=true}, 2) wait(16) end
    wait(300) st('after shot ' .. n) S('tee' .. (n + 1))
  end
end)
