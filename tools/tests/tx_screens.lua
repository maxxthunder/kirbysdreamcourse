-- Kirby Bowl's text against the US cart, on screen. MODE:
--  "demo" (FROM..TO, 0-19, or ONLY="0,1,4"): DEMO PLAY from a savestate at its menu; each demo runs DF frames and a shot is taken each
--         time the caption box (lower part of the screen) changes and then holds still for 20 frames.
--  "pause1" / "pause2" / "pausemap": the pause menu of a one-player game, a two-player game and a game started from
--         MAP SELECT (the unlock codes on).  "copier" / "region": the boot's copier and region screens, by flipping
--         the branch after each test.  "closed" (Japan): the unused "closed" notice, through the MAP SELECT entry.
MAXF = 60000
local function patch(s) poke(s) end
local boot = REG == "jp" and 1300 or 600
if MODE == "copier" then patch(REG == "jp" and "808128:D0" or "808126:D0") wait(300) S('copier') wait(300) S('copier2')
elseif MODE == "region" then patch(REG == "jp" and "80813D:D0" or "80813B:D0") wait(300) S('region') wait(300) S('region2')
elseif MODE == "pause1" then to_game1p() wait(300) press({start=true}) wait(60) S('pause1')
elseif MODE == "pause2" then to_game2p() wait(300) press({start=true, p2={start=true}}) wait(60) S('pause2')
elseif MODE == "pausemap" then
  poke(REG == "jp" and "88ABC6:80,88ABEF:80" or "81C80E:80,81C837:80")
  wait(boot) press({start=true}) wait(200) for k = 1, 3 do press({down=true}) wait(10) end
  press({a=true}) wait(150) S('pm1') press({a=true}) wait(250) S('pm2')
  for k = 1, 3 do press({down=true}) wait(10) end S('pm3') press({a=true}) wait(400) S('pm4') wait(300)
  press({start=true}) wait(60) S('pausemap')
elseif MODE == "closed" then  -- Japan only: the title menu's MAP SELECT opens the unused menu entry $83B7D9 instead
  poke("88ABC6:80,88ABEF:80,83B790:D9")
  wait(boot) press({start=true}) wait(200) for k = 1, 3 do press({down=true}) wait(10) end
  S('closed0') press({a=true}) wait(150) S('closed') press({a=true}) wait(100) S('closed_a') press({b=true}) wait(100) S('closed_b')
elseif MODE == "demo" then
  local st, last, prev, cnt = nil, nil, nil, 0
  local function hash()  -- the inside of the caption box only (rows 63-90%, columns 8-92%), so camera moves don't count
    local b = emu.getScreenBuffer(); local n = #b; local w = n >= 512 * 448 and 512 or 256; local hh = n // w; local h = 0
    for y = math.floor(hh * 0.63), math.floor(hh * 0.90), 2 do
      for x = math.floor(w * 0.08), math.floor(w * 0.92), 3 do h = (h * 31 + b[y * w + x + 1]) & 0xFFFFFFFF end
    end
    return h
  end
  local list = {}
  if ONLY then for v in ONLY:gmatch('%d+') do list[#list+1] = tonumber(v) end else for v = (FROM or 0), (TO or 19) do list[#list+1] = v end end
  wait(boot) press({start=true}) wait(200) press({down=true}) wait(20) press({down=true}) wait(20) press({a=true}) wait(250)
  S('menu') at(function() in_cpu(function() st = emu.createSavestate() end) end) wait(3)
  for _, n in ipairs(list) do
    at(function() in_cpu(function() emu.loadSavestate(st) end) last, prev = nil, nil end) wait(3)
    for k = 1, n // 5 do press({down=true}) wait(12) end
    for k = 1, n % 5 do press({right=true}) wait(12) end
    press({a=true}) cnt = 0
    for f = 1, (DF or 2400) // 20 do
      wait(19)
      at(function()
        local h = hash()
        if h == prev and h ~= last then cnt = cnt + 1 shot(string.format('d%02d_%02d', n, cnt)) last = h end
        prev = h
      end)
    end
  end
end
