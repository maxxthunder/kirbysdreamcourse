-- "No life lost out of bounds": shots are tried from the first tee until Kirby leaves the course (the life-loss
-- instruction AT runs), then the same shot is replayed with the code's byte in place. Prints lives each time.
MAXF = 90000
local J = REG == "jp" and 2 or 0
local AT = REG == "jp" and 0x81887B or 0x80F8D0
watch(AT)
shot_search(110, function() return hits[AT] > 0 end, function(k, st)
  wait(60) at(function() print('plain cart: lives', rw(0xD7F4 + J)) end) S('plain')
  at(function() poke(string.format("%06X:%s", AT, REG == "jp" and "AD" or "BD")) in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() print('at the tee: lives', rw(0xD7F4 + J)) hits[AT] = 0 end) shoot(k)
  for i = 1, 76 do wait(10) end at(function() print('with the code: lives', rw(0xD7F4 + J), 'instruction ran', hits[AT]) end) S('code')
end)
