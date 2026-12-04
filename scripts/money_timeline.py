"""Word timeline of "Money Words" (3D parts only; the 2D intro is its own composition).
Part p (1..9 = the eight words + outro) = LEAD s of picture, the tightened voice take, TAIL s.
Writes src/videos/long/money-words/timeline.json: {parts: [0, frames_1, ..], words: [{w, s, e, p}], voiceAt: [..]}
with s/e in seconds from the start of part 1.
  python scripts/money_timeline.py
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30
LEAD, TAIL = 0.25, 0.4
parts, words, voice_at = [0], [], [0.0]
t0 = 0.0
for p in range(1, 10):
    d = os.path.join(ROOT, "out", "long", "money-words", "voice", f"w{p:02d}", "tight")
    if not os.path.exists(os.path.join(d, "words.json")):
        break
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(d, "voice.wav")], capture_output=True, text=True).stdout)
    frames = round((LEAD + dur + TAIL) * FPS)
    for w in json.load(open(os.path.join(d, "words.json"), encoding="utf-8")):
        words.append({"w": w["word"], "s": round(t0 + LEAD + w["start"], 3), "e": round(t0 + LEAD + w["end"], 3), "p": p})
    voice_at.append(round(t0 + LEAD, 3))
    parts.append(frames)
    t0 += frames / FPS
out = os.path.join(ROOT, "src", "videos", "long", "money-words", "timeline.json")
json.dump({"parts": parts, "words": words, "voiceAt": voice_at}, open(out, "w", encoding="utf-8"))
print(out, parts, f"{t0:.1f} s")
