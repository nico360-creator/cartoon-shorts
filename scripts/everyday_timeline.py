"""Join the EverydayThings voice parts into one timeline.

  python scripts/everyday_timeline.py

Inputs: out/long/everyday-things/voice/intro2/fast30/{voice.wav,words.json} (intro, 324 frames)
        out/long/everyday-things/voice/chNN/fast/{voice.wav,words.json} (chapters 1-10 + recap 11, made by
        scripts/voice_tighten.py: pauses tightened, 15 % faster, re-timed with Whisper).
Outputs: out/long/everyday-things/voice/full/voice.wav (48 kHz mono, every part padded to whole frames)
         src/videos/long/everyday-things/timeline.json {parts: [frames...], words: [{w, s, e, p}]} (global seconds,
         p = part index: 0 intro, 1..10 chapters, 11 recap)
"""
import json, math, os
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = os.path.join(ROOT, "out", "long", "everyday-things", "voice")
TAIL = 0.6  # seconds of air after each part
parts = [(os.path.join(V, "intro2", "fast30"), 324)] + [(os.path.join(V, f"ch{i:02d}", "fast"), None) for i in range(1, 12)]
audio, words, frames, t0 = [], [], [], 0.0
for p, (d, fixed) in enumerate(parts):
    x, sr = sf.read(os.path.join(d, "voice.wav"))
    assert sr == 48000
    if x.ndim > 1: x = x.mean(1)
    n = fixed or math.ceil((len(x) / sr + TAIL) * 30)
    pad = np.zeros(int(round(n / 30 * sr)))
    pad[:min(len(x), len(pad))] = x[:len(pad)]
    audio.append(pad)
    for w in json.load(open(os.path.join(d, "words.json"), encoding="utf-8")):
        words.append({"w": w["word"], "s": round(t0 + w["start"], 3), "e": round(t0 + w["end"], 3), "p": p})
    frames.append(n)
    t0 += n / 30
os.makedirs(os.path.join(V, "full"), exist_ok=True)
sf.write(os.path.join(V, "full", "voice.wav"), np.concatenate(audio), 48000, subtype="PCM_16")
json.dump({"parts": frames, "words": words}, open(os.path.join(ROOT, "src", "videos", "long", "everyday-things", "timeline.json"), "w", encoding="utf-8"))
print("parts (frames):", frames, "total", sum(frames), f"= {sum(frames) / 30:.1f} s")
