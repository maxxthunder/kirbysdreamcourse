-- Dumps video RAM, sprite RAM, palette RAM and the PPU's sprite settings on the title screen (frame AT, default 700),
-- so tools/sprite_cut.py can draw a sprite on its own (the page's Kirby).
MAXF = 1200
local function dumpmem(name, mt, n)   -- printed as hex; the runner writes <name> next to the shots
  local t = {} for i = 0, n - 1 do t[#t + 1] = string.format("%02x", emu.read(i, mt)) end
  print("DUMP " .. name .. " " .. table.concat(t))
end
wait(AT or 700)
at(function()
  dumpmem("vram.bin", emu.memType.snesVideoRam, 0x10000)
  dumpmem("oam.bin", emu.memType.snesSpriteRam, 544)
  dumpmem("cgram.bin", emu.memType.snesCgRam, 512)
  local st = emu.getState()
  for k, v in pairs(st) do if tostring(k):lower():find("^ppu") and not tostring(k):lower():find("window") then print("STATE", k, v) end end
  shot("title")
end)
wait(5)
