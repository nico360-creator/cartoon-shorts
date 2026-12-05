# Weird-history narration: lines.json -> one voice.wav (Kokoro am_puck) + timing.json (line + word times).
# Usage: python scripts/history_voice.py <lines.json> <outdir> [only_ids_comma]
#   lines.json: [[chapterId, [[lineId, text, pauseAfterSec], ...]], ...]
#   Each line is voiced alone (cached in outdir/lines/<id>.wav); re-run with ids to redo only those lines.
#   First line of the video is voiced at speed 0.93 (hook rule).
import json, os, sys
import numpy as np, soundfile as sf

src, out = sys.argv[1], sys.argv[2]
redo = set(sys.argv[3].split(",")) if len(sys.argv) > 3 and sys.argv[3] else set()
here = os.path.dirname(os.path.abspath(__file__))
vdir = os.path.join(here, "..", "voices")
os.makedirs(os.path.join(out, "lines"), exist_ok=True)
data = json.load(open(src, encoding="utf-8"))
# pronunciation fixes: text shown in lines.json stays readable, spoken text can differ
SAY = json.load(open(os.path.join(os.path.dirname(src), "say.json"), encoding="utf-8")) if os.path.exists(os.path.join(os.path.dirname(src), "say.json")) else {}

k = None
SR = 24000
first = True
for ch, lines in data:
    for lid, text, _ in lines:
        p = os.path.join(out, "lines", lid + ".wav")
        if os.path.exists(p) and lid not in redo:
            first = False
            continue
        if k is None:
            from kokoro_onnx import Kokoro
            k = Kokoro(os.path.join(vdir, "kokoro-v1.0.onnx"), os.path.join(vdir, "voices-v1.0.bin"))
        spoken = text
        for a, b in SAY.items():
            spoken = spoken.replace(a, b)
        a, sr = k.create(spoken, voice="am_puck", speed=0.93 if first else 1.0, lang="en-us")
        SR = sr
        sf.write(p, a, sr, subtype="PCM_16")
        print("voiced", lid, f"{len(a)/sr:.2f}s")
        first = False

from faster_whisper import WhisperModel
from scipy.signal import resample_poly
wm = WhisperModel("small.en", device="cpu", compute_type="int8")
wcache_p = os.path.join(out, "words_cache.json")
wcache = json.load(open(wcache_p)) if os.path.exists(wcache_p) else {}

chunks, timing, t = [], {"lines": [], "chapters": []}, 0.25  # 0.25 s lead-in
chunks.append(np.zeros(int(SR * 0.25), np.float32))
for ch, lines in data:
    cs = t
    for lid, text, pause in lines:
        a, sr = sf.read(os.path.join(out, "lines", lid + ".wav"), dtype="float32")
        if lid in redo or lid not in wcache:
            pcm = resample_poly(a, 16000, sr).astype(np.float32)
            segs, _ = wm.transcribe(pcm, word_timestamps=True, language="en")
            wcache[lid] = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
        fz = int(sr * 0.008)  # 8 ms fades: no clicks where lines join
        a = a.copy(); a[:fz] *= np.linspace(0, 1, fz); a[-fz:] *= np.linspace(1, 0, fz)
        d = len(a) / sr
        timing["lines"].append({"id": lid, "ch": ch, "text": text, "s": round(t, 3), "e": round(t + d, 3),
                                "words": [{"w": w["w"], "s": round(t + w["s"], 3), "e": round(t + w["e"], 3)} for w in wcache[lid]],
                                "heard": " ".join(w["w"] for w in wcache[lid])})
        chunks.append(a)
        chunks.append(np.zeros(int(sr * pause), np.float32))
        t += d + pause
    timing["chapters"].append({"id": ch, "s": round(cs, 3), "e": round(t, 3)})
json.dump(wcache, open(wcache_p, "w"), indent=0)
audio = np.concatenate(chunks)
sf.write(os.path.join(out, "voice.wav"), audio, SR, subtype="PCM_16")
timing["dur"] = round(len(audio) / SR, 3)
json.dump(timing, open(os.path.join(out, "timing.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"voice.wav {timing['dur']:.1f}s, {len(timing['lines'])} lines")
