-- Run on Kirby Bowl (Japan) + kirbybowl_flightrec.ips, with a runner for any ROM file, REG="jp".
-- kirbybowl_flightrec.ips: USER DEMO on in the save ($701B3C = 1) but nothing recorded since power-on (no mark at
-- $7F:F800, here filled with $A5 like stale RAM): the title must play its own demo ($81D512), not the buffer.
MAXF = 16000
local SR = emu.memType.snesSaveRam
watch(0x81D7C9) watch(0x81D512) watch(0x81D443)
local done
at(function() emu.writeWord(0x1B3C, 1, SR) for a = 0x7FE000, 0x7FF803 do emu.write(a, 0xA5, emu.memType.snesMemory) end end)
for i = 1, 90 do wait(150) at(function() if hits[0x81D7C9] > 0 and not done then done = frame end
  if done and frame > done + 600 then q = {} end end) end
at(function() end)
emu.addEventCallback(function() if done and frame == done + 500 then shot('nomark_demo') print('USER DEMO start', hits[0x81D7C9], 'built-in pick $81D512', hits[0x81D512], 'loader', hits[0x81D443], 'prot', rw(0x3798)) end end, emu.eventType.endFrame)
