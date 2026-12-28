-- Freeze over a pool with two players, US/EU: the ice should last until both balls are still ($82D83F), but the test for the other ball always reads
-- player 2's speed ($D87C, $D880, $D884). When player 2 is the one with Freeze that is his own, and the ice goes with player 1's ball still flying over it.
-- 2P course 3 hole 6, one stroke by each player: the shooter is put at the edge of the big pool with Freeze in hand and shot across it (B by the pad);
-- once the pool is ice the other ball is put 2 cells before him (places, power and Freeze are written into RAM; bump and melting are the game's).
-- Prints both balls when the ice comes and goes and at the end. FIX = bytes to poke, e.g. "82D842:EA,82D843:EA" (the one-player rule: melts when the shooter's ball stops).
MAXF = 40000
local P = emu.memType.snesPrgRom
local function on(o, f) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local hset, put, f0, st, soft = false, false, 0, nil, false
on(0x130A4, function() if not hset then hset = true emu.writeWord(0x6A5A, 18, W) emu.writeWord(0x6A5E, 5, W) end end)
local function set(t) for a, x in pairs(t) do emu.writeWord(a, x, W) end end
on(0x0C04C, function() if soft then soft = false emu.writeWord(0x6B3A, 4, W) end if not put then return end put = false local s = rw(0x1803)
  set({[0xD9B4]=0, [0x6B3A]=30, [0x6B50]=6, [0x6B52]=6, [0xD9C4]=9, [0xD852+s]=9,
    [0xD9F0]=0xE000, [0xD9F2]=0, [0xD9F4]=0x8000, [0xD9F6]=2, [0xD8AA+s]=0xE000, [0xD8AE+s]=0, [0xD8B2+s]=0x8000, [0xD8B6+s]=2}) end)
local function ball(x) return string.format('P%d at %.2f %.2f speed %d,%d,%d state %X in water %d tomatoes %d', x // 2 + 1, rw(0xD8AE+x) + rw(0xD8AA+x) / 65536, rw(0xD8B6+x) + rw(0xD8B2+x) / 65536,
  (rw(0xD87A+x) + 32768) % 65536 - 32768, (rw(0xD87E+x) + 32768) % 65536 - 32768, (rw(0xD882+x) + 32768) % 65536 - 32768, rw(0xD85A+x), rw(0xD872+x), rw(0xD7F0+x)) end
local function gauge() press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) end
local function run(name)
  gauge()
  local s, o, ice, t
  at(function() put = true s = rw(0x1803) o = 2 - s ice = 0 t = 0 f0 = frame print(name .. ': player ' .. s // 2 + 1 .. ' shoots with Freeze') end) press({a=true})
  local function say(m) print(string.format('  %4d %-10s %s | %s', frame - f0, m, ball(s), ball(o))) end
  local function look() t = t + 1
    local n = rw(0x69DA)
    if n ~= ice then ice = n say(n == 1 and 'ice' or 'ice gone') shot(name .. (n == 1 and '_ice' or '_gone'))
      if n == 1 then set({[0xD8AA+o]=rw(0xD8AA+s), [0xD8AE+o]=rw(0xD8AE+s)+2, [0xD8B2+o]=0x8000, [0xD8B6+o]=2, [0xD8BA+o]=rw(0xD8BA+s), [0xD8BE+o]=rw(0xD8BE+s), [0xD876+o]=0, [0xD872+o]=0}) end end
    if TRACE and t % 4 == 0 and t < 220 then say('') end
    if t % 60 == 0 and t < 200 then shot(name .. t) end
    if t < 900 then table.insert(q, 1, look) else say('end') end
    return rw(0xD85A+s) ~= 9 and t < 200 and t % 8 < 4 and {b=true} or {} end
  at(look) wait(300)
end
to_game2p() at(function() MIRROR = true if FIX then poke(FIX) end end) wait(200)
at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3) run('a')
at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3) gauge() at(function() soft = true end) press({a=true}) wait(700) run('b')
