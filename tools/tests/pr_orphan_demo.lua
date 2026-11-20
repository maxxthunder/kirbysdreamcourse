-- Kirby's Dream Course (US): plays a leftover demo tail. The demo records ($88C870, 4 title + 20 DEMO PLAY) leave two
-- stretches of input pairs with no header: $88D47E-$88D53B (after demo 16) and $88D716-$88D733 (after demo 20).
-- POKE (made by the caller) writes a record at $87F200 (free ROM): the 42-byte header of demo 16 or 20 plus the tail,
-- and points all four title-demo entries at it. Idles on the title until the demo runs; shots every 60 frames.
MAXF = 3600
if POKE then poke(POKE) end
watch(0x83DA41)
emu.addEventCallback(function()
  if frame % 60 == 0 and hits[0x83DA41] > 0 then
    print(string.format('f %d demo %d course %d hole %d pad %04X ptr %02X%04X+%04X', frame, hits[0x83DA41], rw(0x6A5A), rw(0x6A5E), rw(0x67), rw(0xD0), rw(0xCE), rw(0xC8)))
    shot(string.format('f%04d', frame)) end
end, emu.eventType.endFrame)
wait(MAXF - 10)
