# Long-video voice: SCRIPT.md -> one Kokoro clip per script line -> chapter wavs + timeline.json.
# Every line gets exact start/end times, so scenes and cards can lock to sentences. Word times come from
# faster-whisper per line (captions), with the script's own words as caption text.
# Usage: python scripts/long_voice_lines.py <out/long/slug> <src/videos/long/slug/timeline.json> [voice] [speed]
# SCRIPT.md format: "## chNN - Title" headings, one sentence per line, **key** words, [CARD: X], [SFX-TEXT: X], [n] fact refs.
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

out_dir, tl_path = sys.argv[1], sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else "am_michael"
speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
ONLY = set(sys.argv[5].split(",")) if len(sys.argv) > 5 else None  # e.g. "ch02,ch06": redo only these, keep the rest
HOOK = 0.93  # first line of chapter 1 a bit slower
here = os.path.dirname(os.path.abspath(__file__))
vdir = os.path.join(here, "..", "voices")

src = open(os.path.join(out_dir, "SCRIPT.md"), encoding="utf-8").read()
parts = re.split(r"^## (ch\d\d) - (.*)$", src, flags=re.M)

def parse_line(raw):
    """-> spoken text, tokens [{w,key}], markers [(kind, text, token_index)]"""
    toks, marks = [], []
    for m in re.finditer(r"\[(CARD|SFX-TEXT):\s*([^\]]+)\]|\[\d+\]|(\S+)", raw):
        if m.group(1):
            # pop on the last key word before the marker (else the line start)
            keys = [i for i, t in enumerate(toks) if t["key"]]
            marks.append((m.group(1), m.group(2).strip(), keys[-1] if keys else 0))
        elif m.group(3):
            w = m.group(3)
            toks.append({"w": w.replace("**", ""), "key": "**" in w})
    # bold spanning two words ("**mould juice**"): mark both
    txt = re.sub(r"\[(CARD|SFX-TEXT):[^\]]*\]|\[\d+\]", "", raw)
    for span in re.findall(r"\*\*(.+?)\*\*", txt):
        ws = span.split()
        if len(ws) > 1:
            for i in range(len(toks) - len(ws) + 1):
                if [t["w"].strip(".,!?;:") for t in toks[i:i + len(ws)]] == [w.strip(".,!?;:") for w in ws]:
                    for t in toks[i:i + len(ws)]: t["key"] = True
    spoken = " ".join(t["w"] for t in toks)
    return spoken, toks, marks

from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(vdir, "kokoro-v1.0.onnx"), os.path.join(vdir, "voices-v1.0.bin"))
from faster_whisper import WhisperModel
wm = WhisperModel("small.en", device="cpu", compute_type="int8")

def trim(a, sr, thr=0.008):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    return a[max(0, idx[0] - int(0.02 * sr)): idx[-1] + int(0.06 * sr)]

norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
timeline, diffs = {"voice": voice, "chapters": []}, []
os.makedirs(os.path.join(out_dir, "voice"), exist_ok=True)
for ci in range(1, len(parts), 3):
    cid, title, body = parts[ci], parts[ci + 1].strip(), parts[ci + 2]
    if ONLY and cid not in ONLY:
        timeline["chapters"].append(next(c for c in json.load(open(tl_path, encoding="utf-8"))["chapters"] if c["id"] == cid))
        continue
    lines = [l.strip() for l in body.strip().splitlines() if l.strip()]
    chunks, t, sr, L = [], 0.25, 24000, []
    chunks.append(np.zeros(int(0.25 * sr), np.float32))
    for li, raw in enumerate(lines):
        spoken, toks, marks = parse_line(raw)
        sp = speed * (HOOK if (cid == "ch01" and li == 0) else 1.0)
        a, sr = k.create(spoken, voice=voice, speed=sp, lang="en-us")
        a = trim(a.astype(np.float32), sr)
        dur = len(a) / sr
        # word times from whisper on this clip
        pcm = resample_poly(a, 16000, sr).astype(np.float32)
        segs, _ = wm.transcribe(np.pad(pcm, (1600, 1600)), word_timestamps=True, language="en")
        ww = [w for s in segs for w in s.words]
        heard = " ".join(w.word.strip() for w in ww)
        if norm(heard) != norm(spoken):
            diffs.append(f"{cid} L{li}: SCRIPT: {spoken}\n        HEARD : {heard}")
        if len(ww) == len(toks):
            times = [(max(0, w.start - 0.1), max(0, w.end - 0.1)) for w in ww]
        else:  # distribute by characters across the clip
            n = [len(x["w"]) + 2 for x in toks]; c = np.cumsum([0] + n) / sum(n)
            times = [(c[i] * dur, c[i + 1] * dur) for i in range(len(toks))]
        words = [{"w": x["w"], "key": x["key"], "s": round(t + s, 3), "e": round(t + min(e, dur), 3)} for x, (s, e) in zip(toks, times)]
        cards = [{"kind": kd, "text": tx, "t": words[wi]["s"] if words else t} for kd, tx, wi in marks]
        L.append({"text": spoken, "s": round(t, 3), "e": round(t + dur, 3), "words": words, "cards": cards})
        chunks.append(a)
        last = li == len(lines) - 1
        gap = 0.9 if last else 0.6 if (spoken.endswith("...") or len(toks) <= 3) else 0.3
        chunks.append(np.zeros(int(gap * sr), np.float32))
        t += dur + gap
        print(f"{cid} L{li:02d} {dur:5.2f}s  {spoken}", flush=True)
    audio = np.concatenate(chunks)
    raw_wav = os.path.join(out_dir, "voice", f"{cid}_raw.wav")
    sf.write(raw_wav, audio, sr, subtype="PCM_16")
    fin = os.path.join(out_dir, "voice", f"{cid}.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw_wav, "-af",
                    "highpass=f=80,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-16:TP=-1.5:LRA=9",
                    "-ar", "48000", "-ac", "1", fin], check=True)
    secs = len(audio) / sr
    timeline["chapters"].append({"id": cid, "title": title, "seconds": round(secs, 3), "frames": int(np.ceil(secs * 30)), "lines": L})
    print(f"== {cid} {title}: {secs:.1f}s", flush=True)

json.dump(timeline, open(tl_path, "w", encoding="utf-8"), indent=1)
open(os.path.join(out_dir, "voice", "diff.txt"), "a" if ONLY else "w", encoding="utf-8").write("\n".join(diffs))
tot = sum(c["seconds"] for c in timeline["chapters"])
print(f"TOTAL {tot:.1f}s ({tot/60:.2f} min), {len(diffs)} lines differ (see voice/diff.txt)")
