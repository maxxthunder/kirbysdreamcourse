-- The two-player ORDER dice (US/EU): $83DB41 shuffles eight start delays into $4DDA (retry loop $83DBD1), each die
-- ($849503, type $0B) draws one ($84953E; the second redraws until it differs, $849552), then rolls until its player
-- presses A or B or 300 frames pass. Equal dice re-roll ($83DD02); otherwise $83DCFD stores who goes first ($6A58).
-- CODES = ROM bytes poked first. MODE "press" (default): both pads the same into ORDER, then until decided rounds of
-- controller 1's A, 41 frames, controller 2's A; then Start, A and SHOTS two-player shots. MODE "idle": into ORDER,
-- then no input for LEN frames (the dice stop on their own timers). Prints each tie and the decision.
MAXF = 30000
local P = emu.memType.snesPrgRom
if CODES then poke(CODES) end
local function on(a, f) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) emu.addMemoryCallback(f, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
local ties, decided, nf, maxf = 0, false, 0, 0
on(0x83DD02, function() ties = ties + 1 print('tie', ties, 'frame', frame, string.format('dice %d %d', rw(0xECF5), rw(0xECF7))) end)
on(0x83DCFD, function() decided = true print('decided frame', frame, string.format('dice %d %d first %d', rw(0xECF5), rw(0xECF7), emu.getState()['cpu.a'])) end)
on(0x8087DD, function() nf = nf + 1 end)
emu.addEventCallback(function() if nf > maxf then maxf = nf end nf = 0 end, emu.eventType.endFrame)
MIRROR = true to_2p() for i = 1, 3 do press({a=true}) wait(170) end
if MODE == "idle" then wait(LEN or 3000)
else
  at(function() MIRROR = false end)
  local function ifnot(b) return function() if decided then return {} end return b end end
  for k = 1, TRIES or 8 do for i = 1, 4 do q[#q+1] = ifnot({a=true}) end wait(41) for i = 1, 4 do q[#q+1] = ifnot({p2={a=true}}) end wait(300) end
  at(function() MIRROR = true end) press({start=true}) wait(300) press({a=true}) wait(200) S('game')
  for k = 0, (SHOTS or 3) - 1 do shoot(k) wait(500) end
end
at(function() print('ties', ties, 'decided', decided, 'most random calls in a frame', maxf) shot('end') end)
