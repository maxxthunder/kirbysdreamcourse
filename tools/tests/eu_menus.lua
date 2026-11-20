-- US/EU graphics differences: walks title -> members list -> new member, taking shots and VRAM/CGRAM dumps
-- (<name>.vram, <name>.cgram) at each step, to find which screen shows the tiles of $8AF2F9 and palette $98F1E8.
MAXF = 6000
local function vdump(n) at(function()
  for _, m in ipairs({{'vram', emu.memType.snesVideoRam, 0xFFFF}, {'cgram', emu.memType.snesCgRam, 0x1FF}, {'oam', emu.memType.snesSpriteRam, 0x21F}}) do
    local t = {} for a = 0, m[3] do t[#t+1] = string.format('%02x', emu.read(a, m[2])) end
    print('DUMP ' .. n .. '.' .. m[1] .. ' ' .. table.concat(t)) end end) end
local function both(n) S(n) vdump(n) end
watch(0x80CD19) watch(0x81EBB1)
wait(300) S('t300') wait(300) both('title')
press({start=true}) wait(200) both('list')
for i = 1, 3 do press({a=true}) wait(250) both('a' .. i) end
at(function() print('80CD19 runs', hits[0x80CD19], 'first', first[0x80CD19], '81EBB1 runs', hits[0x81EBB1], 'first', first[0x81EBB1]) end)
