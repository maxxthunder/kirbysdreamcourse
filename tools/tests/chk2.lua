-- The second copy-protection check ($878000) tripped on purpose: its stored sum ($878039) is changed by one (TRIP=1;
-- without it the cart is unchanged). A member is made, the game is reset, and DANCE SELECT starts a dance, whose Kirby
-- runs the check. Prints whether the check ran, the first save word and how much of battery RAM is non-zero.
MAXF = 9000
local S7 = emu.memType.snesSaveRam
watch(0x878000) watch(0x878019)
if TRIP then poke("878039:65") end
poke("81C80E:80,81C837:80")  -- unlock DANCE SELECT
local function sram() local n = 0 for i = 0, 0x1FFF do if emu.read(i, S7) ~= 0 then n = n + 1 end end return n end
to_map1p() at(function() print('before: file word', emu.read(0x10, S7) | emu.read(0x11, S7) << 8, 'non-zero bytes', sram()) emu.reset() end)
wait(600) press({start=true}) wait(200) for j = 1, 5 do press({down=true}) wait(20) end press({a=true}) wait(200)
press({a=true}) wait(200) press({a=true}) wait(900) S('dance')
at(function() print('check ran', hits[0x878000], 'failed path', hits[0x878019], 'file word', emu.read(0x10, S7) | emu.read(0x11, S7) << 8, 'non-zero bytes', sram()) end)
wait(300) S('after')
