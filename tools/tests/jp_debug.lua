-- Kirby Bowl (Japan): the debug menu on Start. Three ROM bytes turn the pause call at $81B037 (JSL $83AE27) into
-- JSL $88F3C2, the debug menu nothing calls. Start goes to both pads (it must come from the player whose turn it is).
-- Shots: the three pages (R = next page), then after leaving with Start; prints how often the menu was entered.
local P = emu.memType.snesPrgRom
for a, v in pairs({[0x81B038]=0xC2, [0x81B039]=0xF3, [0x81B03A]=0x88}) do emu.write((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), v, P) end
watch(0x88F3C2) watch(0x88F462)
to_game2p() wait(300) at(function() emu.writeWord(0xED3D, 0x17, W) end)
press({start=true,p2={start=true}}) wait(90) S('page1')
press({r=true,p2={r=true}}) wait(40) S('page2') press({r=true,p2={r=true}}) wait(40) S('page3')
at(function() print('before exit: entered', hits[0x88F3C2], 'left', hits[0x88F462]) end)
press({start=true,p2={start=true}}, 2) wait(200) S('back')
at(function() print('after exit: entered', hits[0x88F3C2], 'left', hits[0x88F462]) end)
