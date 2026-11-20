-- Special Tee Shot (proto): the attract demo. Idles on the title; the demo setup ($84B2ED) calls the recorder's
-- playback routine ($808351) with $84:B39E. Prints the playback pointer ($7F/$81), countdown $7D, read offset $83 and the
-- pad value fed to the game ($7B) every 30 frames, and screenshots every 120 frames.
MAXF = 4000
watch(0x808351) watch(0x808362)
emu.addEventCallback(function()
  if frame % 30 == 0 then print(string.format('f %d play %d ptr %02X:%04X $7D %d $83 %d pad %04X held $51 %04X', frame, hits[0x808351],
    rw(0x81), rw(0x7F), rw(0x7D), rw(0x83), rw(0x7B), rw(0x51))) end
  if frame % 120 == 0 and frame >= 600 then shot(string.format('d%04d', frame)) end
end, emu.eventType.endFrame)
wait(MAXF - 10)
