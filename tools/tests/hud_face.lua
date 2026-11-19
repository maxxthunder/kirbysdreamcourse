-- US cart: the unused HUD Kirby face at $8CB678 (slot 1 of the twelve $200-byte faces at $8CB478; no list loads
-- it). In a one-player game, player 1's HUD picture is replaced in VRAM by it each frame (first $100 bytes to word
-- $7A00, second to $7B00, the way the game loads a face), and the screen is shot before and after.
MAXF = 6000
local P, V = emu.memType.snesPrgRom, emu.memType.snesVideoRam
local src = (0x8C & 0x7F) * 0x8000 + ((SLOT and 0xB478 + SLOT * 0x200 or 0xB678) & 0x7FFF)
local on = false
emu.addEventCallback(function() if on then
  for i = 0, 0xFF do emu.write(0xF400 + i, emu.read(src + i, P), V) emu.write(0xF600 + i, emu.read(src + 0x100 + i, P), V) end
end end, emu.eventType.endFrame)
to_game1p() wait(200) S('before') at(function() on = true end) wait(10) S('after')
