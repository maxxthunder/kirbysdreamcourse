"""Waveforms for the page's sound board: docs/audio/peaks.json, {clip path: [80 peak levels 0-99]} for every .mp3 under
docs/audio, read with ffmpeg. Run after adding a clip:  python tools/peaks.py"""
import array, json, subprocess
from pathlib import Path

AUDIO = Path(__file__).resolve().parent.parent / "docs" / "audio"
BARS = 80
out = {}
for f in sorted(AUDIO.rglob("*.mp3")):
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    s = array.array("h", pcm)
    n = max(1, len(s) // BARS)
    peaks = [max((abs(v) for v in s[i * n:(i + 1) * n]), default=0) for i in range(BARS)]
    top = max(peaks) or 1
    out[f.relative_to(AUDIO).as_posix()] = [round(99 * p / top) for p in peaks] + [round(len(s) / 8000, 1)]
(AUDIO / "peaks.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print("docs/audio/peaks.json: %d clips" % len(out))
