-- Kirby Bowl (Japan): the FLIGHT REC. recorder, wired up. The flag's battery copy $701B48 is read only by an uncalled
-- older twin of the demo player ($81D65C snapshot, $81D724 per-frame recorder, $81D695 end, $81D7C9 USER DEMO start,
-- which plays from $70:2000). Nothing calls them and nothing sets the recorder's "on" word $00BE, so this test adds:
--   $89E000 (free) per-frame stub, called from the frame wait in place of LDA $00C2 / BEQ / JSL $81D4AC ($80848E):
--            demo playing ($00C2) -> live player $81D4AC, else -> recorder $81D724 (X and Y saved: the frame wait's caller keeps them)
--   $89E020 (free) hole-ready stub, JML'd from $81CF06: demo -> the live code's own lines (STZ $67/$6B, INC $C0),
--            else, if $00BE is 0 -> JSL $81D65C (snapshot to $70:2000) and $00BE = 1 (the arm, which the playback side does with INC $C0)
--   $80EDA9  the attract demo start JSL $81D512 -> JSL $81D7C9 (the twin's start, which tests USER DEMO $ED47)
-- FIX=1 also corrects the twin's three stale RAM words ($6A58/$6A5A/$6A5E -> $6A5A/$6A5C/$6A60) and sends its start
-- to the live loader $81D443. Pass 1: a two-player game from a blank save, SaveRam $1B48 = 1, player 1 plays one shot.
-- Then a soft reset, two-player game picked on the title with $00C2 set at $80ED65; when the demo starts, $ED47 is set (USER=0 is the control: the built-in demo plays).
-- The recording sits on the save files ($70:2000 mirrors $70:0000): the reset's file check rewrites it, so the test
-- copies it at the end of the shot and puts it back when the demo starts (and prints how many bytes had changed).
-- The ball ($D9F2/$D9F6/$D9FA) is printed every 20 frames from the arm point in both passes.
MAXF = MAXF or 14000
local P, SR = emu.memType.snesPrgRom, emu.memType.snesSaveRam
if not NOPATCH then poke("89E000:AD,89E001:C2,89E002:00,89E003:D0,89E004:0A,89E005:DA,89E006:5A,89E007:22,89E008:24,89E009:D7,89E00A:81,89E00B:7A,89E00C:FA,89E00D:18,89E00E:6B,89E00F:22,89E010:AC,89E011:D4,89E012:81,89E013:6B")
poke("80848E:22,80848F:00,808490:E0,808491:89,808492:EA,808493:EA,808494:EA,808495:EA,808496:EA")
poke("89E020:AD,89E021:C2,89E022:00,89E023:F0,89E024:0A,89E025:9C,89E026:67,89E027:00,89E028:9C,89E029:6B,89E02A:00,89E02B:EE,89E02C:C0,89E02D:00,89E02E:6B")
poke("89E02F:AD,89E030:BE,89E031:00,89E032:D0,89E033:0A,89E034:22,89E035:5C,89E036:D6,89E037:81,89E038:A9,89E039:01,89E03A:00,89E03B:8D,89E03C:BE,89E03D:00,89E03E:6B")
poke("81CF06:5C,81CF07:20,81CF08:E0,81CF09:89,81CF0A:EA")
poke("80EDA9:C9,80EDAA:D7,80EDAB:81") end
if FIX then poke("81D6F8:5C,81D6FA:60,81D700:5A,81D7D5:43,81D7D6:D4") end
local function on(a, fn) local o = (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)
  emu.addMemoryCallback(fn, emu.callbackType.exec, o, o, emu.cpuType.snes, P) end
print('saveram size', emu.getMemorySize(SR))
local pass, arm, armp, before = 1, nil, nil, nil
local function sram() local t = {} for i = 0, 0x17FF do t[i] = emu.read(i, SR) end return t end
on(0x81CF03, function()   -- hole ready, just before the stub
  if pass == 1 and not arm then
    before = sram()
    for i = 0, 0x17FF do emu.write(i, 0, SR) end   -- nothing writes the end marker ($81D695 is uncalled)
    emu.write(0x1B48, 1, SR)
  end
  if armp ~= pass then arm = frame armp = pass end
  print('pass', pass, 'hole ready, frame', frame, 'C2', rw(0xC2), 'rng 79/7B', string.format('%04X %04X', rw(0x79), rw(0x7B)))
end)
on(0x89E03B, function() local t = {} for i = 0, 19 do t[#t+1] = string.format('%04X', emu.readWord(i * 2, SR)) end
  print('snapshot at SaveRam $0000:', table.concat(t, ' ')) end)
on(0x81D7C9, function() pass = 2
  if rec then local n = 0 for i = 0, 0x17FF do if emu.read(i, SR) ~= rec[i] then n = n + 1 emu.write(i, rec[i], SR) end end
    print('demo start: bytes of the recording changed since the shot (put back)', n) end if (USER or 1) == 1 then emu.writeWord(0xED47, 1, W) end
  print('demo start, frame', frame, 'USER DEMO', rw(0xED47)) end)
-- the game-start branch ($80ED65) runs a gameplay demo when $00C2 is set: after the reset, the title's two-player
-- choice is made with $00C2 set there ($6A68 = 0 so the branch picks the demo, not the intro story $89D156)
on(0x80ED65, function() if resetdone and pass == 1 then emu.writeWord(0xC2, 1, W) emu.writeWord(0x6A68, 0, W) end end)
local function ball() if arm then local f = frame - arm
  if f >= 0 and f <= 700 and f % 20 == 0 then print('pass', pass, 'f+' .. f, string.format('ball %04X %04X %04X  pad %04X  rec C4 %04X C6 %04X C8 %04X ptr %02X%04X BE %04X 4F %04X', rw(0xD9F2), rw(0xD9F6), rw(0xD9FA), rw(0x67), rw(0xC4), rw(0xC6), rw(0xC8), rd(0xD0), rw(0xCE), rw(0xBE), rw(0x4F))) end end end
emu.addEventCallback(ball, emu.eventType.endFrame)
to_game2p() at(function() MIRROR = true end) wait(300) S('p1_ready') shoot(0) wait(650) S('p1_after')
at(function() local a, n = sram(), 0 rec = a for i = 0, 0x17FF do if a[i] ~= before[i] then n = n + 1 end end
  local t = {} for i = 40, 79, 2 do t[#t+1] = string.format('%04X', emu.readWord(i, SR)) end
  print('SaveRam $0000-$17FF bytes changed by the recording', n, ' pairs from $28:', table.concat(t, ' ')) end)
press({l=true,r=true,select=true,start=true,p2={l=true,r=true,select=true,start=true}}, 10)
at(function() MIRROR = true resetdone = true end) to_2p() press({a=true}) wait(170) press({a=true}) wait(170) at(function() MIRROR = false end)
wait(3000)
wait(1000) S('end')
at(function() print('end frame', frame, 'pass', pass) end)
