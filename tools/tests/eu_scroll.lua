-- US/EU: the star background of the MEMBERS LIST / NAME ENTRY screen. $81EBB1 (a per-frame task of that screen)
-- adds 1 to BG3's scroll words $8E/$90 when ($4E & 3) == 0 on the US cart, ($4E & 1) == 0 on the European one.
-- Samples them over 300 frames on the members list and on NAME ENTRY.
MAXF = 3000
watch(0x81EBB1)
local function sample(name) local a, b, h
  at(function() a, b, h = rw(0x8E), rw(0x4E), hits[0x81EBB1] end) wait(300)
  at(function() print(string.format('%s: 300 frames, $8E +%d, $4E +%d, task runs %d', name, (rw(0x8E) - a) & 0xFFFF,
    (rw(0x4E) - b) & 0xFFFF, hits[0x81EBB1] - h)) end) end
wait(600) press({start=true}) wait(200) press({a=true}) wait(250) press({a=true}) wait(250) S('members0') sample('members list') S('members1')
press({a=true}) wait(250) sample('name entry')
