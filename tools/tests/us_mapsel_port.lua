-- Run on the ROM tools/port_mapsel.py makes (the US cart with the Japanese map select in bank $A0): from a
-- two-player game's course select it opens the map select; moves through the rows, changes values, plays a sound
-- effect and a track, then picks a map and starts it.
MAXF = 9000
watch(0xA0E141)
MIRROR = true to_2p()
for i = 1, 2 do press({a=true}) wait(170) end wait(100) S('open')
at(function() print('map select entered', hits[0xA0E141]) end)
press({right=true}) wait(20) press({right=true}) wait(20) S('class')                  -- CLASS +2
press({down=true}) wait(20) press({right=true}) wait(20) S('hole')                     -- HOLE NUM +1
press({down=true}) wait(20) for i = 1, 5 do press({right=true}) wait(12) end press({a=true}) wait(60) S('sound') -- SOUND 5
press({down=true}) wait(20) for i = 1, 4 do press({right=true}) wait(12) end press({a=true}) wait(90) S('music') -- MUSIC 4
press({up=true}) wait(20) press({up=true}) wait(20) press({up=true}) wait(20) press({start=true}) wait(400) S('start')
at(function() print('course', rw(0x6A5A), 'hole', rw(0x6A5E)) end)
