"""Record the page's sound clips in BizHawk (WAV dump) and make docs/audio/<game>/<name>.mp3 with ffmpeg.

Usage (inside the emulator lock): python tools/emu/record_audio.py [name ...]   (default: every clip)
SCRATCH = scratch folder (patched ROMs, WAVs, BizHawk config copy). Each clip runs on a patched copy of the ROM:
- US effects: the title's music request (LDA #$82; JSL $80B4AC at $83B623) calls a stub at $80F950 (free ROM) doing
  what the SOUND ROOM does ($83BA11): request track $7E (MUON), then the effect through $80B542.
- US BYOON: the same title request asks for track $81 instead of $82.
- Prototype: the boot request (block 0 = driver, then falls into block 1 at $8480FC) branches to block N's entry
  instead; the title then starts it (port 0 = $10). The title's 600-frame countdown to the attract demo ($81F187 DEX)
  is NOPed so the song runs on, and so are its four effect requests ($8085B1 at $81F075, $81F084, $81F113, $81F122). The clip starts at the first sound after 6 s (the logo's jingle comes before).
- Japan OPENING DEMO: the unpatched attract mode asks for track $83 itself ($89D237, under the intro story) after
  BYOON and the title; only the effect routine $80B721 is stubbed (LDA #$FFFF; RTL), as the story ends with effects.
  The body logs each change of the current track ($1004); the clip
  starts at the first sound after $1004 = $83 and runs to the song's last sound (it plays once), cut at 60 s.
The music (every song and OPENING DEMO) is for your own ears: .gitignore keeps it out of the repo and the site.
Prints peak / RMS (dBFS) of each trimmed clip.
"""
import array, json, math, os, subprocess, sys, time, wave
T = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = os.environ.get("SCRATCH") or sys.exit("set SCRATCH to a scratch folder")
BH = "K:/Emulators/Bizhawk"
US, TEE, JP = "Kirby's Dream Course (USA).sfc", "Special Tee Shot (USA) (Proto).sfc", "Kirby Bowl (Japan).sfc"


def off(a): return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)  # LoROM


def put(rom, a, old, new):
    o = off(a)
    if old is not None: assert rom[o:o + len(old)] == bytes(old), (hex(a), rom[o:o + len(old)].hex())
    rom[o:o + len(new)] = bytes(new)


def us_effect(n):
    def f(rom):
        put(rom, 0x83B623, [0xA9, 0x82, 0, 0x22, 0xAC, 0xB4, 0x80], [0x22, 0x50, 0xF9, 0x80, 0xEA, 0xEA, 0xEA])
        put(rom, 0x80F950, [0xFF] * 15, [0xA9, 0x7E, 0, 0x22, 0xAC, 0xB4, 0x80, 0xA9, n, 0, 0x22, 0x42, 0xB5, 0x80, 0x6B])
    return f


def us_byoon(rom): put(rom, 0x83B624, [0x82], [0x81])


def tee_block(n):
    def f(rom):
        t = off(0x8480C9) + 2 * n; target = rom[t] | rom[t + 1] << 8  # jump-table entry, bank $84
        if n != 1: put(rom, 0x8480FC, [0xA9, 0xF3, 0xD8], [0x80, target - 0x80FE, 0xEA])  # BRA block n
        put(rom, 0x81F187, [0xCA], [0xEA])
        for a in (0x81F075, 0x81F084, 0x81F113, 0x81F122): put(rom, a, [0x22, 0xB1, 0x85, 0x80], [0xEA] * 4)
    return f


def tee_driver_song(n):
    """Song n of the driver block's own table ($9AA5EA in the ROM, $0440 in APU RAM): slot 16, which the title starts, gets n's pointer."""
    def f(rom):
        tee_block(1)(rom); t = off(0x9AA5EA)
        rom[t + 30:t + 32] = rom[t + 2 * n - 2:t + 2 * n]
    return f


def tee_effect(n):
    """Effect n in place of the title's last one ($81F11F), the other three off and slot 16 (the title's song) an empty song: $3CD2 in APU RAM holds a 0 word."""
    def f(rom):
        tee_block(1)(rom); t = off(0x9AA5EA)
        rom[t + 30:t + 32] = b"\xD2\x3C"
        put(rom, 0x81F11F, [0xA9, 0x19, 0x03, 0xEA, 0xEA, 0xEA, 0xEA], [0xA9, n, 0x03, 0x22, 0xB1, 0x85, 0x80])
    return f


def jp_no_sfx(rom): put(rom, 0x80B721, [0xAA, 0xD0, 0x0F, 0xA2], [0xA9, 0xFF, 0xFF, 0x6B])


TRACK_LOG = """client.speedmode(800)
local last = -1
for f = 1, 6600 do
  local v = r16(0x1004)
  if v ~= last then log("track " .. f .. " " .. v) last = v end
  emu.frameadvance()
end
"""

CLIPS = {  # name: (rom, patch, frames to dump, kind)
    "kdc/butukar2": (US, us_effect(0x0A), 1500, "sfx"), "kdc/de_tobi": (US, us_effect(0x12), 1500, "sfx"),
    "kdc/select_stop": (US, us_effect(0x56), 1500, "sfx"), "kdc/spin_y": (US, us_effect(0x5D), 1500, "sfx"),
    "kdc/spin_y2": (US, us_effect(0x5E), 1500, "sfx"), "kdc/byoon": (US, us_byoon, 1500, "sfx"),
    **{"tee/effect_%02x" % n: (TEE, tee_effect(n), 1500, "once") for n in (0x29, 0x2A, 0x2B, 0x36, 0x47, 0x49, 0x4A, 0x57)},   # once: 6 s in, past the logo
    "kirbybowl/opening_demo": (JP, jp_no_sfx, 6500, "once", TRACK_LOG),
    **{"tee/song_%02d" % n: (TEE, tee_block(n), 2700, "song") for n in range(1, 15) if n not in (11, 13)},  # 11 = 8, 13 = 9
    **{"tee/" + k: (TEE, tee_driver_song(n), 2700, "song") for n, k in ((1, "over_par"), (2, "par_or_better"), (3, "hole_in_one"), (7, "unheard_song"))},   # 4 is the loop they all run into, 8 = 7
}


def config():
    p = S + "/../bizhawk/config.ini"
    if not os.path.exists(p):  # a copy with the SNES paths moved off the emulator folder
        c = json.load(open(BH + "/config.ini", encoding="utf-8-sig"))
        for e in c["PathEntries"]["Paths"]:
            if e["System"] == "SNES" and e["Type"] == "Base": e["Path"] = os.path.abspath(S + "/../bizhawk/SNES").replace("\\", "/")
        os.makedirs(os.path.dirname(p), exist_ok=True); json.dump(c, open(p, "w"), indent=2)
    return os.path.abspath(p)


def db(x): return 20 * math.log10(x / 32768) if x else -999


def trim(wav, kind, skip=600, stop=None):
    """-> (mono samples of the clip, rate). sfx: first sound to the first 0.7 s of quiet (6 s at most); song: 28 s from
    the first sound after 6 s; once: the first sound after skip windows (10 ms) to the last before stop, 60 s at most."""
    w = wave.open(wav); rate, ch = w.getframerate(), w.getnchannels()
    a = array.array("h", w.readframes(w.getnframes())); m = [(a[i] + a[i + 1]) // 2 for i in range(0, len(a), 2)] if ch == 2 else list(a)
    win = rate // 100; loud = [max(map(abs, m[i:i + win])) > 100 for i in range(0, len(m), win)]  # 10 ms windows, -50 dBFS
    if kind != "sfx": loud[:skip] = [False] * skip
    if stop: loud[stop:] = [False] * (len(loud) - stop)
    if True not in loud: return [], rate
    s = loud.index(True)
    if kind == "song": e = s + 2800
    elif kind == "once":
        last = len(loud) - 1 - loud[::-1].index(True); print("  last sound %.2f s after the first" % ((last - s) / 100))
        e = min(last + 30, s + 6000)
    else:
        e, q = s, 0
        for i in range(s, min(len(loud), s + 600)):
            q = 0 if loud[i] else q + 1
            if loud[i]: e = i + 1
            if q >= 70: break
        e += 10
    return m[max(0, s - 2) * win:e * win], rate


def main(names):
    cfg = config()
    for name in names:
        romname, patch, frames, kind, *body = CLIPS[name]
        o = os.path.join(S, "audio", name.replace("/", "_")); os.makedirs(o, exist_ok=True)
        rom = bytearray(open(os.path.join(T, "roms", romname), "rb").read()); patch(rom)
        open(o + "/rom.sfc", "wb").write(rom); open(o + "/body.lua", "w").write(body[0] if body else "client.speedmode(800)\n")
        wav = o + "/dump.wav"
        if os.path.exists(wav): os.remove(wav)
        env = dict(os.environ, DUMP=wav, DUMPLEN=str(frames), CONFIG=cfg)
        for _ in range(3):  # a launch right after the last EmuHawk closed sometimes dumps nothing
            subprocess.run([sys.executable, os.path.join(T, "tools/emu/bizhawk.py"), o + "/body.lua", o + "/rom.sfc"], env=env, capture_output=True)
            if os.path.exists(wav) and os.path.getsize(wav) > 1000: break
            time.sleep(3)
        skip, stop = 600, None
        if body:  # only the stretch the log shows $1004 = $83, frames -> 10 ms windows
            lg = open(o + "/log.txt").read(); print(lg.strip())
            tr = [(int(l.split()[1]), int(l.split()[2])) for l in lg.splitlines() if l.startswith("track")]
            i = [v for f, v in tr].index(0x83); skip = int(tr[i][0] * 100 / 60.0988)
            stop = int(tr[i + 1][0] * 100 / 60.0988) if i + 1 < len(tr) else None
        m, rate = trim(wav, kind, skip, stop)
        if not m: print(name, "SILENT"); continue
        cw = wave.open(o + "/clip.wav", "wb"); cw.setnchannels(1); cw.setsampwidth(2); cw.setframerate(rate)
        cw.writeframes(array.array("h", m).tobytes()); cw.close()
        d = len(m) / rate; fd = 3 if kind == "song" or kind == "once" and d >= 59 else 0.5 if d >= 6 else 0  # a looping effect cut at 6 s fades too
        af = ["-af", "afade=t=out:st=%.2f:d=%g" % (d - fd, fd)] if fd else []
        mp3 = os.path.join(T, "docs/audio", name + ".mp3"); os.makedirs(os.path.dirname(mp3), exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", o + "/clip.wav", *af, "-ac", "1", "-b:a", "96k", mp3], check=True)
        print("%-16s %5.2f s  peak %6.1f dBFS  RMS %6.1f dBFS  %d bytes" % (name, d, db(max(map(abs, m))),
              db(math.sqrt(sum(x * x for x in m) / len(m))), os.path.getsize(mp3)))


if __name__ == "__main__":
    main(sys.argv[1:] or list(CLIPS))
