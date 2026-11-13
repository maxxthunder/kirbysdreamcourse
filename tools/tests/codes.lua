-- One-player checks for the Game Genie codes in docs/kdc_codes.json. CODES="addr:val,addr:val" (hex) patches ROM bytes
-- first (none = the plain cart). Prints lives, tomatoes and the shot counter at the first tee, after one shot, and
-- after a shot taken with one tomato left; CRIPPLE is the copy-protection result (0 = the cart thinks it is genuine).
local P, J = emu.memType.snesPrgRom, REG == "jp" and 2 or 0
for a, v in (CODES or ""):gmatch("(%x+):(%x+)") do a = tonumber(a, 16) emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), tonumber(v, 16), P) end
local function st(t) print(t, 'lives', rw(0xD7F4 + J), 'tomatoes', rw(0xD7F0 + J), 'shot', rw(0xD82A + J), 'CRIPPLE', rw(0x3798)) end
to_game1p() wait(300) at(function() st("tee") end) S("tee")
press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(600) at(function() st('after shot 1') end) S('shot1')
at(function() emu.writeWord(0xD7F0 + J, 1, W) end)
press({a=true}) wait(40) press({a=true}) wait(40) press({a=true}) wait(900) at(function() st('after last tomato') end) S('shot2')
