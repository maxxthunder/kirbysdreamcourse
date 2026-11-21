-- One hole on either cart: a one-player game that loads course COURSE, hole HOLE (0-based) instead of 1-1, written
-- the first time the hole index is worked out (US $82B0A4 with $6A5A/$6A5E; Japan $81CCCE with $6A5C/$6A60).
-- A shot every 60 frames from the first A on the course card, then SHOT=1 plays one straight shot; TRACE=1 also
-- prints the ball ($D9F0/$D9F4/$D9F8 high words, Japan 2 higher) and camera ($38AC/$38AE) every frame of it, and the
-- frame the shot counter goes up ($80C50B, Japan $80C0A1), to line the two carts up.
MAXF = 8000
local jp = REG == "jp"
local hook = jp and 0xCCCE or 0x130A4
local done = false
emu.addMemoryCallback(function() if not done then done = true
  emu.writeWord(jp and 0x6A5C or 0x6A5A, COURSE or 0, W) emu.writeWord(jp and 0x6A60 or 0x6A5E, HOLE or 0, W) end end,
  emu.callbackType.exec, hook, hook, emu.cpuType.snes, emu.memType.snesPrgRom)
to_map1p() press({a=true}) wait(200) press({a=true}) wait(200) press({a=true})
for i = 1, 14 do wait(60) S(string.format('h%02d', i)) end
watch(jp and 0x80C0A1 or 0x80C50B)
if TRACE then local b = jp and 0xD9F2 or 0xD9F0
  emu.addEventCallback(function() if tracing then print(string.format('T %d %d %d %d %d %d %d', frame, hits[jp and 0x80C0A1 or 0x80C50B],
    rw(b + 2), rw(b + 6), rw(b + 10), rw(0x38AC), rw(0x38AE))) end end, emu.eventType.startFrame) end
if SHOT then at(function() tracing = true end) press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(30) press({a=true})
  for i = 1, 6 do wait(60) S(string.format('s%02d', i)) end end
at(function() print('course', rw(jp and 0x6A5C or 0x6A5A), 'hole', rw(jp and 0x6A60 or 0x6A5E)) end)
