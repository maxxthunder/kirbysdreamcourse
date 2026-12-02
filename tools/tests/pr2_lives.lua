-- Practice code "infinite lives", the King Dedede part: the fight's own life loss $87E8C4 [jp $89C8E5] (LDA lives /
-- DEC / BMI / STA) is the third DEC of the lives word besides $80F876 (tomatoes out) and $80F8D0 (out of bounds).
-- Reached as in dedede.lua (member made, reset, loaded; course map words set to 8, 8, 16). Shots are played until the
-- routine has run (Dedede hits Kirby or Kirby falls off); lives are printed at the start and after each shot.
-- Every write of the lives word is printed with the PC.
-- CODES="87E8C7:EA" [jp "89C8E8:EA"] makes the DEC a NOP.
MAXF = 60000
local jp = REG == "jp"
local J = jp and 2 or 0
local AT = jp and 0x89C8E5 or 0x87E8C4
watch(AT)
poke(CODES or "")
emu.addMemoryCallback(function(a, v) local s = emu.getState() print(frame, 'lives <-', v, string.format('pc %02X%04X', s['cpu.k'], s['cpu.pc'])) end,
  emu.callbackType.write, 0xD7F4 + J, 0xD7F4 + J, emu.cpuType.snes, W)
to_map1p() wait(100) at(function() emu.reset() end) wait(BOOT or (jp and 1300 or 600)) press({start=true}) wait(200)
for j = 1, 3 do press({a=true}) wait(250) end press({a=true}) wait(400)
at(function() emu.writeWord(0xD7BC + J, 8, W) emu.writeWord(0xD7BE + J, 8, W) emu.writeWord(0xD7C0 + J, 16, W) end) wait(10)
press({a=true}) wait(900) S('fight')
at(function() print('fight start: lives', rw(0xD7F4 + J)) end)
for k = 1, SHOTS or 6 do
  at(function() if hits[AT] > 1 then q = {} print('done') end end)
  shoot(k * 5) for i = 1, 6 do wait(100) end
  at(function() print('shot', k, 'lives', rw(0xD7F4 + J), 'life-loss routine runs', hits[AT]) end) S('shot' .. k)
end
