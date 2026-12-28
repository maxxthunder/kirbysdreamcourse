-- Special Tee Shot (proto): wind, the hole select, night, the unlock that was switched off. LUA='PART="wind"' and so on:
--  wind    SELECT WIND for one player on a new class (84BF33:80), then one shot straight up (89 degrees) with no wind and with
--          strength 9 each way ($9F55 and $9F53 written on the hole intro); frames n_, w0_ to w3_ for tools/gif.py
--  holes   the hole select on the hole intro (82BD01:01): R from hole 1 to 8, then holes 6 (evening) and 8 (night) and
--          hole 1 with the codes for evening and for night
--  end     Master's hole 8 by codes, the round's end forced there (JMP $DD20 at $80DC52, as the shot is hit, one stroke a hole written), as
--          the cart is and with the codes that give the unlock and the SUPER ball back; the two texts nothing points to
--  super   the same forced end on Beginner's hole 8, without and with 83E948:AD alone, then Amateur's hole 1: no_shotmenu2 (SELECT SHOT)
--          and yes_shotmenu2 (SELECT BALL)
--  cup     hole 4 (HOLE), shots over the cup that is not in use: SHOTS={{angle, loft, gauge step}, ...}, one after the
--          other; frames c<shot>_
MAXF = 60000
local P = emu.memType.snesPrgRom
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local old = {}
local function codes(s) return function()
  for a, v in pairs(old) do emu.write(a, v, P) end old = {}
  for a, v in s:gmatch("(%x+):(%x+)") do local o = off(tonumber(a, 16)) old[o] = old[o] or emu.read(o, P) emu.write(o, tonumber(v, 16), P) end
end end
local function exec(a, f) emu.addMemoryCallback(f, emu.callbackType.exec, off(a), off(a), emu.cpuType.snes, P) end
local aim_at, intro_at, wind = -9, -9, nil
exec(0x82B20F, function() aim_at = frame end)              -- aim_loop runs
exec(0x82BC70, function() intro_at = frame end)            -- the hole intro waits
exec(0x8289CA, function() if wind then emu.writeWord(0x9F55, wind[1], W) emu.writeWord(0x9F53, wind[2], W) end end)  -- wind_new ends
-- a section's rest is dropped when something in it does not come up
local function MARK() end
local function fail(name) print('GAVE UP', name, frame) shot('gaveup' .. frame) while q[1] and q[1] ~= MARK do table.remove(q, 1) end end
local function sect(name) q[#q+1] = MARK at(function() print('--- ' .. name, frame) end) end
local loops = {res=0x84C930, top=0x83F943, menu=0x84CE5E, class=0x84BE27, shotmenu=0x83E964, wind=0x84BFED}
local seen = {}
for k, a in pairs(loops) do seen[k] = -9 exec(a, function() seen[k] = frame end) end
local states = {}
local function save(k) at(function() in_cpu(function() states[k] = emu.createSavestate() end) end) wait(3) end
local function load(k) at(function() in_cpu(function() emu.loadSavestate(states[k]) end) aim_at = -9 intro_at = -9 end) wait(3) end
local function until_(name, f, max, soft) local n = 0 local function g() n = n + 1
  if f() then return {} elseif n < max then table.insert(q, 1, g) elseif soft then print('soft', name, frame) else fail(name) end return {} end q[#q+1] = g end
local function until_intro() until_('intro', function() return intro_at >= frame - 2 end, 700) wait(4) end
local function go() local n = 0 local function g() n = n + 1
  if aim_at >= frame - 2 then return {} elseif n > 40 then fail('aim') return {} end
  table.insert(q, 1, {a=true}) table.insert(q, 2, {a=true}) table.insert(q, 3, {a=true}) for i = 1, 25 do table.insert(q, 4, {}) end table.insert(q, 29, g) return {} end
  q[#q+1] = g wait(25) end
local function shoot2(turn, loft, spin, pow, film, name, by_step)
  for i = 1, math.abs(turn) do q[#q+1] = {[turn > 0 and 'right' or 'left']=true} q[#q+1] = {} end
  if loft > 0 then local function d() if rw(0xC87D) == 0 and rw(0xC887) >= loft - 1 then return {} end table.insert(q, 1, d) return {down=true} end q[#q+1] = d end wait(20)
  at(function() aimed = rw(0xC885) .. '/' .. rw(0xC887) end)
  press({a=true}, 3) until_('gauge', function() return rw(0xC875) == 1 end, 200) wait(10)
  until_('spin', function() return rw(0xC919) == spin end, 100) press({a=true}, 3) if by_step then until_('step', function() return rw(0xC8FF) >= pow - 2 end, 100) else wait(pow) end if film then film(name, 3) end press({a=true}, 3)
  until_('moving', function() return rw(0xC875) == 2 end, 200)
end
local function s16(v) return v >= 0x8000 and v - 0x10000 or v end
local function pos() return string.format('%.3f %.3f %.3f', s16(rw(0x9F2F)) + rw(0x9F2D) / 65536, s16(rw(0x9F33)) + rw(0x9F31) / 65536, s16(rw(0x9F37)) + rw(0x9F35) / 65536) end
local function until_rest(max) until_('rest', function() return rw(0xC875) ~= 2 or rw(0x9E35) ~= 0 or rw(0x9E31) ~= 0 end, max or 900, true) end
local function st(s) at(function() print(s, 'aimed', aimed, 'f', frame, 'class', rw(0x9E07), 'hole', rw(0x9E0D) + 1, 'wind', rw(0xFC84), rw(0x9F55), rw(0x9F53), 'tee', rw(0xE9E3), rw(0xE9E5), 'cup', rw(0xC937), rw(0xC93B), string.format('%02X', rw(0xC9D7)), 'aim', rw(0xC885), rw(0xC887), 'pos', pos(), 'night', rw(0xE6), rw(0xEA), 'incup', rw(0x9E35), 'out', rw(0x9E31)) end) end
-- A on the class menu, the wind menu if it opens, to the hole intro
local function class_a() press({a=true}, 3) wait(130) press({a=true}, 3) until_intro() end

local function is(k) return seen[k] >= frame - 2 end
local function mash_to(k) local n = 0 local function g() n = n + 1
  if is(k) then return {} elseif n > 140 then fail(k) return {} end
  for i = 1, 3 do table.insert(q, 1, {a=true}) end for i = 1, 25 do table.insert(q, 4, {}) end table.insert(q, 29, g) return {} end
  q[#q+1] = g wait(25) end
local every
emu.addEventCallback(function() if every and frame % every[2] == 0 then shot(string.format('%s%05d', every[1], frame)) end end, emu.eventType.endFrame)
local function film(n, k) at(function() every = n and {n, k} end) end
-- a shot by real input at angle s[1], loft s[2] (0: a putt), stopped on gauge step s[3]: taps of Left or Right, whichever brings the aim nearer
local function shoot_at(s, film, name) local d, last = 'left', nil
  local function turn() local x = math.abs((rw(0xC885) - s[1] + 180) % 360 - 180) if x == 0 then return {} end
    if last and x > last then d = d == 'left' and 'right' or 'left' end last = x
    table.insert(q, 1, {[d]=true}) for i = 2, 6 do table.insert(q, 2, {}) end table.insert(q, 7, turn) return {} end
  q[#q+1] = turn shoot2(0, s[2], 2, s[3], film, name, true) end
local BASE = "84BF33:80,82BD01:01"
if PART == 'end' then BASE = BASE .. ",84BDB3:A9,84BDB4:03,84BDB5:00" end
codes(BASE)() to_tee_member() S('class') press({a=true}, 3) until_('wind', function() return is('wind') end, 300) wait(60)
if PART == 'wind' then S('menu0') for i = 1, 4 do press({right=true}, 4) wait(40) S('menu' .. i) end press({right=true}, 4) wait(20) end
press({a=true}, 3) until_intro() save('h1')
local function hole(n, here) if not here then load('h1') end for i = 2, n do press({r=true}, 4) wait(30) until_intro() wait(20) S('sel' .. i) end end
if PART == 'wind' then
  for _, w in ipairs{{0, 0, 'n'}, {9, 0, 'w0'}, {9, 1, 'w1'}, {9, 2, 'w2'}, {9, 3, 'w3'}} do sect(w[3]) load('h1')
    at(function() emu.writeWord(0x9F55, w[1], W) emu.writeWord(0x9F53, w[2], W) end) press({a=true}, 3) go()
    press({b=true}, 40) S('panel' .. w[3]) wait(20) at(function() print('wind', rw(0x9F55)) end)
    shoot2(0, LOFT or 90, 2, POW or 40, film, w[3] .. '_') until_rest() wait(150) film() st(w[3]) S('end' .. w[3]) end
elseif PART == 'holes' then
  film('h_', 4) hole(8) wait(60) film() hole(2)
  for _, h in ipairs{6, 8} do sect('hole ' .. h) hole(h) press({a=true}, 3) go() st('hole ' .. h) S('hole' .. h) end
  for k, c in pairs{night="808B98:00", evening="8094B5:00,8094D7:00,839ACE:00"} do sect(k) at(codes(BASE .. ',' .. c)) load('h1') press({a=true}, 3) go() st(k) S(k) end
elseif PART == 'end' or PART == 'super' then
  hole(8) press({a=true}, 3) go() st('hole 8') S('m8') save('m8')
  local E = BASE .. ",80DC52:4C,80DC53:20,80DC54:DD"
  local function finish(c, first, here) at(codes(E .. c)) if not here then load('m8') end at(function() for i = first or 0, 7 do emu.write(0x9E3B + i, 1, W) end end) press({a=true}, 3) end
  local function marks(s) at(function() local M = emu.memType.snesMemory print(s, 'open', rw(0xEAF6), 'opened', rw(0xFC9E), 'last', rw(0xEAF8), 'all done', rw(0xFCA0), 'ball row', rw(0xEAFC), 'result', s16(rw(0xEAB6)), string.format('marks %04X %04X', emu.readWord(0x701B42, M), emu.readWord(0x701B44, M))) end) end
  for _, v in ipairs(PART == 'super' and {{'no', ""}, {'yes', ",83E948:AD"}} or {{'asis', ""}, {'unl', ",84CAA2:80,84CAA3:06,83E948:AD"}, {'one', ",84CA9E:08"}}) do local k, c = v[1], v[2] sect('end ' .. k)
    finish(c) mash_to('res') wait(60) S(k .. '_res') marks(k) film(k .. '_', 10) press({a=true}, 3) wait(400) film() mash_to('menu') wait(20) S(k .. '_menu')
    at(codes("84BF33:80,82BD01:01" .. c)) press({down=true}, 4) wait(20) press({down=true}, 4) wait(20) press({a=true}, 3)
    until_('class', function() return is('class') end, 600) wait(60) S(k .. '_class') press({a=true}, 3)
    until_('wind', function() return is('wind') end, 300) wait(60) press({a=true}, 3) until_intro() wait(20) S(k .. '_intro')
    if k == 'one' then hole(8, true) press({a=true}, 3) go() finish(c, 0, true) mash_to('res') wait(60) S('extra2') marks('extra 1 done')
    else press({a=true}, 3) mash_to('shotmenu') wait(60) S(k .. '_shotmenu') press({down=true}, 4) wait(20) S(k .. '_shotmenu2') press({a=true}, 3) go() at(function() print('ball set', rw(0xC855)) end) end
  end
  if PART == 'end' then
  for _, c in ipairs{"", ",84CA82:00"} do sect('hole 8 alone' .. c) finish(c, 7) mash_to('res') wait(60) marks('hole 8 alone') end
  sect('top 5') finish(",84CAA2:80,84CAA3:06") mash_to('menu') wait(20) press({down=true}, 4) wait(20) press({a=true}, 3) wait(250) S('top0') for i = 1, 8 do press({right=true}, 4) wait(60) S('top' .. i) end
  sect('texts') finish(",84DB0F:9B,84DB10:DF,84DB86:AF,84DB87:DF,84DFB1:07") film('t_', 20) mash_to('res') film() end
elseif PART == 'cup' then
  exec(0x849AD6, function() print('over the other cup', frame, pos()) end)
  exec(0x83BF13, function() print('day and night swapped', frame, 'from', rw(0xE6), 'to', emu.getState()['cpu.a'] & 0xFFFF) end)
  exec(0x83D0C6, function() print('angle', rw(0xC885), 'loft', rw(0xC887), 'gauge', rw(0xC8FF)) end)
  hole(HOLE or 4) press({a=true}, 3) go() st('aim')
  for n, s in ipairs(SHOTS or {{348, 45, 62}, {168, 0, 21}, {346, 0, 21}}) do shoot_at(s, film, 'c' .. n .. '_') until_rest() wait(250) film() st('rest') S('rest' .. n) go() S('next' .. n) end
end
sect('done')
