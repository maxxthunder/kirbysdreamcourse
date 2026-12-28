-- Small slips outside play, US/EU, from buttons only (the SOUND ROOM is opened with a patched medal check). FIX=1 patches the ones that need a few bytes.
-- 1. A sound asked for twice in one frame is not heard: play_sound ($80B542) tells the sound chip "new" by turning bit 7 round, so twice is no change.
--    Both players press Left or Right in the same frame in the handicap menu; prints what the sound chip reads.
-- 2. The gauge's music fades are the wrong way round ($81BF34, $81C0B4): down has a step of +6, up one of -6, so both jump. Prints the volume by frames.
-- 3. A, B and Start do nothing on the course map while Up is held at the last open course, or Down at the first ($839963 comes first).
-- 4. SOUND ROOM: an effect that gets one channel but not the next is not played, yet keeps the first ($80B568), so the next one is silent as well.
MAXF = 60000
local P = emu.memType.snesPrgRom
local function on(a, f) a = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, a, a, emu.cpuType.snes, P) end
local num, out, chip, seq, vol = 0, {}, nil, {}, nil
on(0x80B554, function() num = emu.getState()['cpu.x'] & 0xFF end)
on(0x80B587, function() local x = emu.getState()['cpu.x'] & 0xFF if x > 0 then out[#out + 1] = string.format('%02X sent', x) end end)
on(0x80B5A0, function() out[#out + 1] = string.format('%02X refused', num) end)
emu.addMemoryCallback(function(_, v) if v ~= chip then chip = v seq[#seq + 1] = string.format('%02X', v) end end, emu.callbackType.read, 0xF5, 0xF5, emu.cpuType.spc, emu.memType.spcMemory)
emu.addEventCallback(function() if vol and rd(0x1003) ~= vol[#vol] then vol[#vol + 1] = rd(0x1003) end end, emu.eventType.startFrame)
local function start() at(function() out, seq = {}, {} end) end
local function say(s) at(function() print(s .. ': asked ' .. table.concat(out, ', ') .. ' | the sound chip saw ' .. table.concat(seq, ' ')) end) end
if FIX then poke('81BF36:FA,81C0B6:06,87E7AC:06,839960:5F') end
at(function() MIRROR = true end) to_2p() for i = 1, 6 do press({a=true}) wait(170) end at(function() MIRROR = false end)
local r, l = {right=true}, {left=true}
for _, s in ipairs({{'player 1 Right', r}, {'player 2 Right', {p2=r}}, {'both Right', {right=true, p2=r}}, {'both Left', {left=true, p2=l}}, {'player 1 Left', l}}) do start() press(s[2], 3) wait(40) say(s[1]) end S('handicap')
at(function() emu.reset() end) to_map1p() wait(200)
for k = 1, 10 do for i = 1, 8 do q[#q + 1] = {up=true, a=i < 5} end end at(function() print('map: 10 presses of A with Up held, picked:', rw(0xD7C2) > 1) end)
wait(20) press({a=true}) wait(10) at(function() print('map: one without, picked:', rw(0xD7C2) > 1) end) wait(290) press({a=true}) wait(800)
at(function() vol = {} end) press({a=true}) wait(150) at(function() print('music volume after A: ' .. table.concat(vol, ' ')) vol = {} end) press({b=true}) wait(150) at(function() print('music volume after B: ' .. table.concat(vol, ' ')) vol = nil end)
at(function() emu.reset() poke('81C80E:80,81C837:80') end) wait(600) press({start=true}) wait(200) for j = 1, 4 do press({down=true}) wait(20) end press({a=true}) wait(200)
local function pick(n) local t = false local function g() t = not t if rw(0x1EB0) == n then return {} end table.insert(q, 1, g) return t and {} or rw(0x1EB0) < n and r or l end q[#q + 1] = g end
local function a() q[#q + 1] = {a=true} q[#q + 1] = {} end
pick(0x3E) wait(200) start() a() pick(0x40) a() pick(0x42) a() wait(30) say('sound room 3E, 40, 42') wait(200)
pick(0x3E) wait(200) start() a() pick(0x40) wait(2) pick(0x42) a() wait(30) say('sound room 3E, 42') S('room')
