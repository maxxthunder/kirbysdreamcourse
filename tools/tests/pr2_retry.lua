-- Practice code "retry the hole": the one-player pause menu's second line (COURSE SELECT SCREEN) restarts the hole.
-- Its longjmp to the course-select context $16E3 comes back at $80F1F0 [jp $80EE02]. The code makes that path call
-- $8084BA [jp $8084BC] (forced blank, clears the in-frame flag $4B so NMI runs its DMA queue again) instead of the
-- lives/tomato reset $80C0A1 [jp $80BC37], then BRA to the course start after the map, $80F23F [jp $80EE4D], skipping
-- the hole reset $80C0C5 and the map. CODES="80F1F1:BA,80F1F2:84,80F1F4:80,80F1F5:49" [jp "80EE03:BC,80EE04:84,80EE06:80,80EE07:45"].
-- (Branching to the hole start $80F256 instead leaves the screen black: that path needs the course-start fade-in.)
-- A one-player game is started on hole HOLE (default 3, 1-based: the hole word is set when the hole start first runs),
-- one shot is taken, lives are set to LIVES (default 5) and tomatoes to 1, then Start, Down, A. Prints the state before
-- and after; screens: shot1, pause, after, after1-6 (every 150 frames), skip (A pressed), shot2 (a shot taken after it).
MAXF = 12000
local jp = REG == "jp"
local J = jp and 2 or 0
poke(CODES or "")
local HS = jp and 0x80EE60 or 0x80F256
local set = false
do local o = (HS >> 16 & 0x7F) * 0x8000 + (HS & 0x7FFF)
  emu.addMemoryCallback(function() if not set then set = true local h = (HOLE or 3) - 1
    emu.writeWord(0x6A5E + J, h, W) emu.writeWord(0x6A60 + J, h * 2, W) end end,
    emu.callbackType.exec, o, o, emu.cpuType.snes, emu.memType.snesPrgRom) end
local function st(t) print(t, 'course', rw(0x6A5A + J), 'hole', rw(0x6A5E + J) + 1, 'lives', rw(0xD7F4 + J), 'tomatoes', rw(0xD7F0 + J),
  'shot', rw(0xD82A + J), 'ability', rw(0xD852 + J), 'CRIPPLE', rw(0x3798)) end
to_game1p() wait(300) at(function() st('tee') end) S('tee')
shoot(3) wait(700) at(function() st('after shot 1') emu.writeWord(0xD7F4 + J, LIVES or 5, W) emu.writeWord(0xD7F0 + J, 1, W) emu.writeWord(0xD852 + J, ABIL or 3, W) st('set') end) S('shot1')
press({start=true}) wait(60) press({down=true}) wait(20) S('pause') press({a=true}) wait(600)
at(function() st('after pick') end) S('after')
for i = 1, 6 do wait(150) S('after' .. i) at(function() local c = emu.getState() print('pc', string.format('%02X%04X', c['cpu.k'], c['cpu.pc']), 'nmitimen $7D', string.format('%04X', rw(0x7D)), '$7E', string.format('%04X', rw(0x7E))) end) end
press({a=true}) wait(200) S('skip') shoot(6) wait(700) at(function() st('after shot 2') end) S('shot2')
