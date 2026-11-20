-- Kirby Bowl (Japan): the uncalled VRAM viewer at $80AA28 (not in the US or European carts). The pause call at
-- $81B037 (JSL $83AE27) is pointed at it (81B038:28 81B039:AA 81B03A:80, Game Genie 4687-44D0 CC87-4400 6D87-4460)
-- and Start is pressed in a one-player game. Then: A next page, B previous page, R/X and L/Y rotate the palettes,
-- Up/Down scroll.
MAXF = 9000
poke("81B038:28,81B039:AA,81B03A:80")
watch(0x80AA28)
to_game1p() wait(200) S('play') press({start=true}) wait(60) S('page0')
for i = 1, 3 do press({a=true}) wait(40) S('page' .. i) end
press({a=true}) wait(40) press({r=true}) wait(30) S('pal1') press({r=true}) wait(30) S('pal2')
press({down=true}, 40) wait(10) S('scroll') press({b=true}) wait(40) S('back')
at(function() print('viewer entered', hits[0x80AA28]) end)
-- EXIT=1: then hold L + R + Select + Start (the soft reset combo) inside the viewer
if EXIT then press({l=true, r=true, select=true, start=true}, 20) wait(200) S('exit') wait(300) S('exit2') end
