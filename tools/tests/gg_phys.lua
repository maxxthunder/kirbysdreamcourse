-- Game Genie candidates for the ball, one-player game, course 1 hole 1. From a savestate on the course map each variant in
-- VARS (a list of "addr:val,addr:val" strings, "" = the plain cart) is poked, the same shot is played (FLY=1 adds Up for a
-- fly shot, PW = frames the power gauge runs before A stops it), and the original bytes are put back afterwards.
-- Prints per variant: power $6ADC, highest ball z ($D9FA), frames the ball moved, frames airborne ($D9EC), how far it
-- got, CRIPPLE ($3798), and a screenshot at the end. LEN = frames watched (default 900); TRACE=n prints the ball every n frames.
MAXF = 40000
local P = emu.memType.snesPrgRom
local J = REG == "jp" and 2 or 0
local function off(a) return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF) end
local function patch(s) local old = {} for a, v in s:gmatch("(%x+):(%x+)") do a = tonumber(a, 16)
  old[#old+1] = string.format("%06X:%02X", a, emu.read(off(a), P)) emu.write(off(a), tonumber(v, 16), P) end return table.concat(old, ",") end
local st, m, undo
for _, a in ipairs(WATCH or {}) do watch(a) end
to_map1p() at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
for i, v in ipairs(VARS or {""}) do
  at(function() in_cpu(function() emu.loadSavestate(st) end) end) wait(3)
  at(function() undo = patch(v) end)   -- poked before the hole starts: the ball constants are copied to RAM then
  for k = 1, 3 do press({a=true}) wait(200) end wait(300)
  at(function() m = {zmax = 0, move = 0, air = 0, x0 = rw(0xD9F2 + J), y0 = rw(0xD9F6 + J), first = nil, last = nil} end)
  if FLY then press({up=true}, 4) end
  if TRACE then S('tee' .. i) end
  press({a=true}) wait(40) press({a=true}) wait(40) if TRACE then S('panel' .. i) end press({a=true}) wait(PW or 30) if TRACE then S('gauge' .. i) end press({a=true})
  for k = 1, (LEN or 900) do at(function()
    local z = ((rw(0xD9FA + J) + 0x8000) % 0x10000 - 0x8000) + rw(0xD9F8 + J) / 65536 if z > m.zmax then m.zmax = z end
    local mv = rw(0xD9D4 + J) ~= 0 or rw(0xD9D6 + J) ~= 0 or rw(0xD9D8 + J) ~= 0
    if k == 2 then m.p, m.v0 = rw(0x6ADC + J), string.format('%04X %04X %04X', rw(0xD9D4 + J), rw(0xD9D6 + J), rw(0xD9D8 + J)) end
    if mv then m.move = m.move + 1 m.first = m.first or k m.last = k elseif m.first and not m.stop then m.stop = k
      m.sx, m.sy = rw(0xD9F2 + J) + rw(0xD9F0 + J) / 65536, rw(0xD9F6 + J) + rw(0xD9F4 + J) / 65536 end
    if rw(0xD9EC + J) ~= 0 then m.air = m.air + 1 end
    if TRACE and k % TRACE == 0 then print(k, string.format('x %04X y %04X z %04X.%04X v %04X %04X %04X air %d gauge %d power %04X',
      rw(0xD9F2 + J), rw(0xD9F6 + J), rw(0xD9FA + J), rw(0xD9F8 + J), rw(0xD9D4 + J), rw(0xD9D6 + J), rw(0xD9D8 + J), rw(0xD9EC + J), rw(0x6B3A + J), rw(0x6ADC + J))) end end)
    if TRACE and k % (TRACE * 10) == 0 then S(string.format('t%02d_%03d', i, k)) end end
  at(function()
    print(string.format('[%s] power %s v0 %s gauge %d/%d zmax %.2f stopped at frame %s (moving %d) airborne %d, stop point %.2f,%.2f from %d,%d; shot %d lives %d CRIPPLE %d',
      v, string.format('%04X', m.p), m.v0, rw(0x6B3A + J), rw(0x6B3C + J), m.zmax, tostring(m.stop), m.move, m.air, m.sx or -1, m.sy or -1, m.x0, m.y0, rw(0xD82A + J), rw(0xD7F4 + J), rw(0x3798)))
    local w = {} for _, a in ipairs(WATCH or {}) do w[#w+1] = string.format('%06X=%d', a, hits[a]) end if #w > 0 then print('  hits', table.concat(w, ' ')) end
    shot(string.format('v%02d', i)) patch(undo) end)
end
