-- DANCE SELECT, every entry, and one DEMO PLAY demo (US/EU). The unlock codes open DANCE SELECT; each entry is
-- started from a fresh reset: 1PLAY DANCE 01-08, 2PLAY DANCE 01-04 and DRAW DANCE. Logs which dance scripts run (in
-- order), the music requested, reads of the DEMO PLAY caption block ($88D8EC-$88EAA2) and of save bytes
-- $1B3E-$1B56, and takes a screenshot every STEP frames. Then DEMO PLAY demo 1 with the same watches.
-- ONLY="2,4" runs only those entries (1-13); DEMO=false skips the demo; MEDAL=1..3 see below. Writes dn.cdl at the end.
MAXF = 200000
local STEP = STEP or 120
local P, SR = emu.memType.snesPrgRom, emu.memType.snesSaveRam
poke("81C80E:80,81C837:80")
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function pc() local s = emu.getState() return (s["cpu.k"] << 16) | s["cpu.pc"] end
local tag, log, seen = "", {}, {}
local function note(s) log[#log + 1] = s end
-- dance scripts and the phase entry points (US = EU)
local SCRIPTS = {0x83DFFE, 0x83E132, 0x83E1D9, 0x83E2AD, 0x83E381, 0x83E48A, 0x83E58E, 0x83E698, 0x83E6E4, 0x83E6F8,
  0x83E744, 0x83E790, 0x83E7C0, 0x83E7F0, 0x83E820, 0x83E91D, 0x83EA43, 0x83EBA7, 0x83EC43, 0x83ED96, 0x83EE2E,
  0x83EE97, 0x83EEE4, 0x83EF31, 0x83EF4D, 0x83EFAF, 0x83EFE7, 0x83F1DE, 0x83F373, 0x83F55A, 0x85C2A7, 0x85C687,
  0x85C727, 0x85C72D, 0x85BEBF, 0x85BF2A, 0x85BEFE, 0x85BFC3, 0x85C01E, 0x85BFF2}
for _, a in ipairs(SCRIPTS) do local o = off(a)
  emu.addMemoryCallback(function() local s = emu.getState()
    note(string.format('%s %06X y=%04X f=%d', tag, a, s["cpu.y"], frame)) end, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local o = off(0x80B4AC)
emu.addMemoryCallback(function() note(string.format('%s music %02X f=%d', tag, emu.getState()["cpu.a"] & 0xFF, frame)) end,
  emu.callbackType.exec, o, o, emu.cpuType.snes, P)
local capr, srr, srw = {}, {}, {}
emu.addMemoryCallback(function() local p = pc() capr[tag] = capr[tag] or string.format('first from %06X f=%d', p, frame)
  seen[tag] = (seen[tag] or 0) + 1 end, emu.callbackType.read, off(0x88D8EC), off(0x88EAA2), emu.cpuType.snes, P)
emu.addMemoryCallback(function(a) srr[tag] = srr[tag] or string.format('%04X from %06X', a, pc()) end, emu.callbackType.read, 0x1B3E, 0x1B56, emu.cpuType.snes, SR)
emu.addMemoryCallback(function(a) srw[tag] = srw[tag] or string.format('%04X from %06X', a, pc()) end, emu.callbackType.write, 0x1B3E, 0x1B56, emu.cpuType.snes, SR)
-- MEDAL=n: the dance as after a real course clear that won a better medal (n = 1 bronze .. 3 gold): $EC4B bit 0
-- and $EC3B are set when the dancer reaches $85C028, which DANCE SELECT always leaves at 0 (no medal segment)
if MEDAL then local m = off(0x85C028)
  emu.addMemoryCallback(function() emu.writeWord(0xEC4B, 1, W) emu.writeWord(0xEC3B, MEDAL, W) end, emu.callbackType.exec, m, m, emu.cpuType.snes, P) end
local done = false
local ob = off(0x80F14E)
emu.addMemoryCallback(function() done = true end, emu.callbackType.exec, ob, ob, emu.cpuType.snes, P)

-- entry k: 1-8 1PLAY DANCE01-08, 9-12 2PLAY DANCE01-04, 13 DRAW DANCE
local function entry(k)
  at(function() emu.reset() end)
  wait(600) press({start=true}) wait(200) for j = 1, 5 do press({down=true}) wait(20) end press({a=true}) wait(200)
  if k > 8 then press({down=true}) wait(20) end
  press({a=true}) wait(200)
  local n = k > 8 and k - 9 or k - 1
  for j = 1, n do press({down=true}) wait(20) end
  at(function() tag = 'E' .. k done = false note(tag .. ' start f=' .. frame) end)
  press({a=true})
  local t = 0
  local function poll()
    t = t + 1
    if t % STEP == 0 then shot(string.format('e%02d_%04d', k, t)) end
    if not done and t < 4000 then table.insert(q, 1, poll) else note(tag .. ' end after ' .. t .. (done and ' (back to title)' or ' (timeout)')) shot(string.format('e%02d_end', k)) end
  end
  at(poll)
end
local want = {}
for n in (ONLY or "1,2,3,4,5,6,7,8,9,10,11,12,13"):gmatch("%d+") do want[#want + 1] = tonumber(n) end
for _, k in ipairs(want) do entry(k) end
if DEMO ~= false then
  -- DEMO PLAY: title item 3, first cell (demo 1, Basic Rule)
  at(function() emu.reset() end)
  wait(600) press({start=true}) wait(200) for j = 1, 2 do press({down=true}) wait(20) end
  at(function() tag = 'DEMO' end) press({a=true}) wait(200) S("demo_menu") press({a=true})
  for j = 1, 12 do wait(100) S(string.format("demo_%04d", j * 100)) end
end
at(function()
  for _, s in ipairs(log) do print(s) end
  for k, v in pairs(capr) do print(k, 'caption reads', seen[k], v) end
  for k, v in pairs(srr) do print(k, 'save 1B3E-1B56 read', v) end
  for k, v in pairs(srw) do print(k, 'save 1B3E-1B56 write', v) end
  local c = emu.getCdlData(P) local t = {}
  for i = 0, #c do t[#t + 1] = string.format('%02x', c[i] or 0) end print('CDLBIN dn ' .. table.concat(t))
end)
