"""Tighten and speed up a narration take, then re-time its words (for the long videos' faster pace).

  python scripts/voice_tighten.py <voice.wav> <script.txt> <out_dir> [--speed 1.15] [--max-gap 0.18] [--keep-para 0.35]

1. Pauses longer than --max-gap are cut down to --max-gap (silence = 10 ms frames 38 dB under the take's loud
   frames; 15 ms fades at each cut, nothing inside a word is touched). The pause before a line that starts a new
   sentence after a full stop keeps --keep-para.
2. ffmpeg atempo --speed (pitch kept).
3. faster-whisper small.en word times, aligned to the script's own spelling (same rules as make_voice_chatterbox.py).
Writes voice.wav (48 kHz mono 16-bit), words.json ([{word,start,end}]), heard.txt, and prints each word's length
so rushed words (very short for their syllables) can be spotted.
"""
import argparse, json, os, subprocess, sys
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_voice_chatterbox import read_lines, script_words, align  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("wav"); ap.add_argument("script"); ap.add_argument("out")
ap.add_argument("--speed", type=float, default=1.15)
ap.add_argument("--max-gap", type=float, default=0.18)
ap.add_argument("--keep-para", type=float, default=0.35)
ap.add_argument("--thr", type=float, default=38, help="silence = this many dB under the loud frames")
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)

x, sr = sf.read(a.wav)
if x.ndim > 1: x = x.mean(1)
hop = int(0.01 * sr)
rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, len(x), hop)])
db = 20 * np.log10(rms)
thr = np.percentile(db, 90) - a.thr
quiet = db < thr
# silent runs (in frames)
runs, i = [], 0
while i < len(quiet):
    if quiet[i]:
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        runs.append((i, j)); i = j
    else: i += 1
# which runs follow a full stop? use whisper-free heuristic: the longest internal runs = sentence ends
items = read_lines(a.script)
n_para = sum(1 for t, _ in items if t.rstrip().endswith((".", "?", "!"))) - 1
internal = [r for r in runs if r[0] > 0 and r[1] < len(quiet)]
para = set(sorted(internal, key=lambda r: r[1] - r[0], reverse=True)[:max(0, n_para)])
fade = int(0.015 * sr)
out, last = [], 0
for r in internal:
    keep = (a.keep_para if r in para else a.max_gap)
    L = (r[1] - r[0]) * hop / sr
    if L <= keep: continue
    s0, s1 = r[0] * hop, r[1] * hop
    half = int(keep * sr / 2)
    seg = x[last:s0 + half].copy()
    seg[-fade:] *= np.linspace(1, 0, fade)
    out.append(seg)
    last = s1 - half
    nxt = x[last:last + fade].copy()  # fade-in handled on the next piece
    x[last:last + fade] = nxt * np.linspace(0, 1, fade)
out.append(x[last:])
y = np.concatenate(out)
tmp = os.path.join(a.out, "_tight.wav")
sf.write(tmp, y, sr, subtype="PCM_16")
wav = os.path.join(a.out, "voice.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"atempo={a.speed},adeclick=w=55:o=75:t=2", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav], check=True)
os.remove(tmp)
print(f"tightened {len(x) / sr:.2f} s -> {len(y) / sr:.2f} s, x{a.speed} -> {len(y) / sr / a.speed:.2f} s")

from faster_whisper import WhisperModel
from scipy.signal import resample_poly
z, zsr = sf.read(wav)
z16 = resample_poly(z, 16000, zsr).astype(np.float32)
wm = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = wm.transcribe(z16, word_timestamps=True, language="en")
heard = [{"word": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in s.words]
open(os.path.join(a.out, "heard.txt"), "w", encoding="utf-8").write(" ".join(h["word"] for h in heard))
words = align(script_words(items), heard)
json.dump(words, open(os.path.join(a.out, "words.json"), "w", encoding="utf-8"), indent=1)
print("heard:", " ".join(h["word"] for h in heard))
for w in words:
    print(f"  {w['word']:<20} {w['start']:6.2f} {w['end'] - w['start']:5.2f} s")
