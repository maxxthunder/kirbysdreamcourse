-- The four unused frames after a background tile animation (US $94DE28, $60 bytes = 3 tiles each; the four used ones
-- are $94DCA8-$94DE27 and go to VRAM word $4F50 through the lists at $84CE29). Everything unlocked; MAP SELECT starts
-- normal courses 1-8 (hole k on course k). On the first course whose VRAM at $4F50 holds a used frame, the screen is
-- shot as is (pair), then each unused frame is written there every frame and the screen shot again.
MAXF = 30000
local P, V = emu.memType.snesPrgRom, emu.memType.snesVideoRam
poke("81C80E:80,81C837:80,81FBA3:80")
local function rom(a) return emu.read((a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), P) end
local function frame_in_vram() for f = 0, 3 do local ok = true
  for i = 0, 0x5F do if emu.read(0x9EA0 + i, V) ~= rom(0x94DCA8 + f * 0x60 + i) then ok = false break end end
  if ok then return f end end end
local force, found
emu.addEventCallback(function() if force then for i = 0, 0x5F do emu.write(0x9EA0 + i, rom(0x94DE28 + force * 0x60 + i), V) end end end, emu.eventType.endFrame)
for c = 1, 8 do local k = c - 1
  wait(600) press({start=true}) wait(200) for j = 1, 3 do press({down=true}) wait(20) end press({a=true}) wait(200)
  press({a=true}) wait(120) press({down=true}) wait(20) for j = 1, k do press({right=true}) wait(12) end
  press({down=true}) wait(20) for j = 1, k do press({right=true}) wait(12) end press({down=true}) wait(20) press({a=true}) wait(500)
  for t = 1, 8 do wait(5) at(function() if not found then local f = frame_in_vram() if f then found = c print('course', c, 'frame', f, 'at', frame)
    q = {} S('used_c' .. c)
    for e = 0, 3 do at(function() force = e end) wait(4) S('extra' .. e) end
  end end end) end
  at(function() if not found then emu.reset() end end)
end
