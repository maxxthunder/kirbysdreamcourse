-- US cart: wire up the uncalled three-digit read-outs $83B190 (top left) and $83B1A1 (top right). The frame routine's
-- JSL $808866 in the in-play frame routine (finishes the sprite list, $808F8F) becomes a JSL to a stub in free ROM at $80F950 that draws the word
-- at RAM L (default $D82A, shot counter) on the left and R (default $D7F4, lives) on the right, then goes on to $808866. The hook is put in once
-- the first tee is reached (from the title on, the game stalls on the title screen with it).
local L, R = L or 0xD82A, R or 0xD7F4
local stub = {0x0B, 0xF4,0x00,0x00, 0x2B,                     -- PHD; PEA $0000; PLD
  0xD4,0x42, 0xD4,0x44, 0xD4,0xB2, 0xD4,0xB4, 0xD4,0xC0, 0xD4,0xC2, -- PEI the direct-page words the routine uses
  0xAF, L & 0xFF, L >> 8, 0x7E, 0x22,0x90,0xB1,0x83,           -- LDA $7E:L; JSL $83B190
  0xAF, R & 0xFF, R >> 8, 0x7E, 0x22,0xA1,0xB1,0x83,           -- LDA $7E:R; JSL $83B1A1
  0x68,0x85,0xC2, 0x68,0x85,0xC0, 0x68,0x85,0xB4, 0x68,0x85,0xB2, 0x68,0x85,0x44, 0x68,0x85,0x42, -- and restore them
  0x2B, 0x5C,0x66,0x88,0x80}                                   -- PLD; JML $808866
local P = emu.memType.snesPrgRom
local function put(a, t) for i, v in ipairs(t) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) + i - 1, v, P) end end
put(0x80F950, stub)
watch(0x83B1B2)
MAXF = 9000
to_game1p() wait(200) at(function() put(0x808F90, {0x50, 0xF9, 0x80}) end) wait(5) S('tee') shoot(0) wait(400) S('after_shot') wait(300) S('later')
at(function() print('read-out calls', hits[0x83B1B2], 'shots', rw(L), 'lives', rw(R)) end)
