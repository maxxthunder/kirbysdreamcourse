-- Special Tee Shot (proto): the second L + R + Select + Start check ($808322: if $0000 is not 0 and controller 1 holds
-- the four, JML $808004, a full restart). $0000 is set by INC $0000 at $8089D2 (boot) and $80DBD7 (after SELECT CLASS,
-- $84BD87) and cleared at $80DBB6 / $80DBC2 (main loop top, soft reset). Measured: 1 from boot through the title and
-- sign-in, 0 in SELECT CLASS, 1 in a game. Prints when those four PCs run and $0000 / $1A30 every 100 frames, then:
--   FLOW = nil: holds the four buttons at frame AT (default 400, the title) and reports whether the restart ran;
--   FLOW = 1: signs in and starts a Beginner game, holding the four buttons at frame AT if given
--   (in a one-player game the soft-reset check at $80830A, reading $5D, fires first).
MAXF = 4000
watch(0x808332) watch(0x80831A) watch(0x8089D2) watch(0x80DBB6) watch(0x80DBD7) watch(0x80DBC2)
for _, a in ipairs({0x8089D2, 0x80DBB6, 0x80DBD7, 0x80DBC2}) do
  emu.addMemoryCallback(function() print(string.format('PC %06X at frame %d', a, frame)) end,
    emu.callbackType.exec, (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), emu.cpuType.snes, emu.memType.snesPrgRom)
end
emu.addEventCallback(function() if frame % 100 == 0 then print('frame', frame, '$0000', rd(0), '$1A30', rw(0x1A30)) end
  if FLOW and AT and frame >= AT and frame < AT + 6 then emu.setInput({l=true, r=true, select=true, start=true}, 0, 0) end
end, emu.eventType.inputPolled)
local function report() print('restart jump $808332', hits[0x808332], 'first at frame', first[0x808332], 'soft reset $80831A', hits[0x80831A]) end
if FLOW then
  to_tee_member() S('members') press({a=true}) wait(220) S('class') press({a=true}) wait(220) S('intro') press({a=true}) wait(300) S('game')
  wait(300) at(report)
else
  wait(AT or 400) S('before') at(function() print('at', frame, '$0000', rd(0), '$1A30', rw(0x1A30)) end)
  press({l=true, r=true, select=true, start=true}, 6) wait(10) S('after10') wait(200) S('after210') at(report)
end
