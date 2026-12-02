# Free voice-over for a short: script text -> voice.wav (Kokoro, local) -> words.json (faster-whisper word times).
# Usage: python scripts/make_voice.py <script.txt> <outdir> [voice] [speed]
#   voice: Kokoro voice name (default am_fenrir). Others: am_michael, af_heart, af_bella, am_onyx.
#          Blend two voices with "am_fenrir:0.7,am_michael:0.3".
#   speed: < 1 speaks slower, > 1 faster (1.0 = normal; am_fenrir ~3.9 words/s at 1.0).
# Needs voices/kokoro-v1.0.onnx + voices/voices-v1.0.bin (see README).
# Output words.json: [{"w": "Seventy-four", "s": 0.12, "e": 0.61}, ...] in seconds. Hand-fix it after.
import json, os, sys, wave

txt_path, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
vdir = os.path.join(here, "..", "voices")
voice_arg = sys.argv[3] if len(sys.argv) > 3 else "am_fenrir"
speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
os.makedirs(out, exist_ok=True)
text = open(txt_path, encoding="utf-8-sig").read().strip()
wav_path = os.path.join(out, "voice.wav")

import soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(vdir, "kokoro-v1.0.onnx"), os.path.join(vdir, "voices-v1.0.bin"))
if ":" in voice_arg:  # blend, e.g. "am_fenrir:0.7,am_michael:0.3"
    parts = [p.split(":") for p in voice_arg.split(",")]
    voice = sum(k.get_voice_style(n) * float(w) for n, w in parts)
else:
    voice = voice_arg
# Hook rule (2026-12-02): the first sentence is voiced a tiny bit slower so it lands. 5th arg = factor (1.0 = off).
hook_factor = float(sys.argv[5]) if len(sys.argv) > 5 else 0.93
import re
import numpy as np
m = re.match(r"(.+?[.!?])\s+(.*)", text, re.S)
if hook_factor != 1.0 and m:
    a1, sr = k.create(m.group(1), voice=voice, speed=speed * hook_factor, lang="en-us")
    a2, sr = k.create(m.group(2), voice=voice, speed=speed, lang="en-us")
    gap = np.zeros(int(sr * 0.12), dtype=a1.dtype)  # Kokoro already trims; small breath between hook and story
    audio = np.concatenate([a1, gap, a2])
    print(f"hook voiced at speed {speed * hook_factor:.3f}: {m.group(1)!r}")
else:
    audio, sr = k.create(text, voice=voice, speed=speed, lang="en-us")
sf.write(wav_path, audio, sr, subtype="PCM_16")
print(f"voice ({voice_arg}, speed {speed}) ->", wav_path)

from faster_whisper import WhisperModel
wm = WhisperModel("small.en", device="cpu", compute_type="int8")
# feed 16 kHz mono float audio directly (skips PyAV decoding)
import numpy as np
from scipy.signal import resample_poly
with wave.open(wav_path) as wf:
    sr, ch = wf.getframerate(), wf.getnchannels()
    pcm = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
if ch > 1:
    pcm = pcm.reshape(-1, ch).mean(1)
pcm = resample_poly(pcm, 16000, sr).astype(np.float32)
segs, _ = wm.transcribe(pcm, word_timestamps=True, language="en")
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
json.dump(words, open(os.path.join(out, "words.json"), "w", encoding="utf-8"), indent=1)
dur = wave.open(wav_path).getnframes() / wave.open(wav_path).getframerate()
print(f"words.json -> {len(words)} words, {dur:.1f} s, {len(words) / dur:.2f} words/s")
