-- Soft reset: in a one-player game hold L + R + Select + Start. Prints how often the reset branch ran and shoots the
-- screen 300 frames later (the title).
local a = REG == "jp" and 0x808333 or 0x808331
watch(a) to_game1p()
at(function() print('before: flag $16CD', rw(0x16CD), 'branch', hits[a]) end)
press({l=true,r=true,select=true,start=true}, 6) at(function() print('after: branch', hits[a]) end) wait(300) S('after')
