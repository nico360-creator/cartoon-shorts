"""Join Chatterbox chapter takes into one narration track with extra pauses, and write timing.json for Remotion.

usage: python scripts/history_assemble.py <slug> <out_timing.json> <out_voice.wav> [--line-gap 0.30] [--para-gap 0.55] [--ch-gap 0.9]

Reads voice-in/<slug>/chNN.txt (one sentence per line, blank line = paragraph) and
out/history/<slug>/voice/chNN/{voice.wav,words.json}. Words in words.json follow the script tokens one-to-one.
Line ids: "<chapter>_<n>" (e.g. "4_12"), n = 1-based count of non-empty lines in that chapter.
"""
import json, sys, argparse, os
import numpy as np
from scipy.io import wavfile

ap = argparse.ArgumentParser()
ap.add_argument("slug"); ap.add_argument("timing"); ap.add_argument("wav")
ap.add_argument("--line-gap", type=float, default=0.30)
ap.add_argument("--para-gap", type=float, default=0.55)
ap.add_argument("--ch-gap", type=float, default=0.9)
ap.add_argument("--lead", type=float, default=0.35)
a = ap.parse_args()

src = f"voice-in/{a.slug}"
chs = sorted(x[:-4] for x in os.listdir(src) if x.endswith(".txt"))
SR = None
out = []
lines_out, chapters = [], []
t = a.lead
def sil(sec): return np.zeros(int(sec * SR), dtype=np.float32)

for ci, ch in enumerate(chs):
    raw = open(f"{src}/{ch}.txt", encoding="utf-8").read().replace("\r", "").split("\n")
    items = []  # (text, para_after)
    for i, ln in enumerate(raw):
        if ln.strip():
            nxt_blank = i + 1 < len(raw) and not raw[i + 1].strip()
            items.append((ln.strip(), nxt_blank))
    words = json.load(open(f"out/history/{a.slug}/voice/{ch}/words.json", encoding="utf-8"))
    sr, w = wavfile.read(f"out/history/{a.slug}/voice/{ch}/voice.wav")
    if w.dtype == np.int16: w = w.astype(np.float32) / 32768
    elif w.dtype == np.int32: w = w.astype(np.float32) / 2147483648
    if w.ndim > 1: w = w.mean(axis=1)
    if SR is None:
        SR = sr; out.append(sil(a.lead))
    assert sr == SR
    ntok = sum(len(x[0].split()) for x in items)
    if ntok != len(words):
        sys.exit(f"{ch}: script has {ntok} tokens, words.json has {len(words)}")
    if ci > 0:
        out.append(sil(a.ch_gap)); t += a.ch_gap
    chapters.append({"id": ch, "s": round(t, 3)})
    k = 0
    for li, (text, para) in enumerate(items):
        n = len(text.split())
        ws = words[k:k + n]; k += n
        a0 = max(0.0, ws[0]["start"] - 0.06) if li else 0.0
        a1 = (words[k]["start"] - 0.06) if k < len(words) else len(w) / SR
        a1 = max(a1, ws[-1]["end"] + 0.04) if k >= len(words) else a1
        seg = w[int(a0 * SR):int(a1 * SR)].copy()
        fade = int(0.008 * SR)
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        lines_out.append({"id": f"{ci + 1}_{li + 1}", "ch": ch, "text": text, "s": round(t + ws[0]["start"] - a0, 3), "e": round(t + ws[-1]["end"] - a0, 3),
                          "words": [{"w": x["word"], "s": round(t + x["start"] - a0, 3), "e": round(t + x["end"] - a0, 3)} for x in ws]})
        out.append(seg); t += len(seg) / SR
        if li < len(items) - 1:
            g = a.para_gap if para else a.line_gap
            out.append(sil(g)); t += g
out.append(sil(1.2)); t += 1.2
full = np.concatenate(out)
wavfile.write(a.wav, SR, (np.clip(full, -1, 1) * 32767).astype(np.int16))
json.dump({"dur": round(t, 3), "chapters": chapters, "lines": lines_out}, open(a.timing, "w", encoding="utf-8"), indent=1)
print(f"{len(lines_out)} lines, {len(chapters)} chapters, {t:.1f} s")
