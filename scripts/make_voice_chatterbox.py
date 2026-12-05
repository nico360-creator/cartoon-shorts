"""Make a human-sounding voice track with Chatterbox (MIT, free).

Default model = "expressive": original Chatterbox, built-in voice, exaggeration 0.75, cfg 0.3.
This is the channel narrator the user picked on 2026-12-04 (sample 4_chatterbox_expressive:
questions rise, excited lines get bigger, sleepy lines go soft). "--model turbo" = the older
Chatterbox Turbo (supports [laugh]/[sigh] tags, flatter tone).

Writes <out_dir>/voice.wav and <out_dir>/words.json (word timings for captions).

Usage:
  python make_voice_chatterbox.py <chapter.txt> <out_dir> [--voice clone.wav]
      [--model expressive|turbo] [--exaggeration 0.75] [--cfg 0.3] [--temperature 0.8] [--line-gap 0.25] [--para-gap 0.7] [--seed 42]
      [--lufs -16] [--whisper small.en] [--dry-run]

Input text rules:
  - One sentence per line. A blank line = longer pause (chapter end, punch line).
  - Tags [laugh] [chuckle] [sigh] are spoken as sounds with --model turbo, never shown in captions.
    The expressive model cannot do them: there they are removed before speaking.

Adapted from github.com/kedbin/chatterbox-skills (Apache-2.0):
fixed for chatterbox-tts 0.1.7 (no seed_num argument), added per-line pauses,
word timings via faster-whisper aligned to the script's own spelling.
"""
import argparse
import difflib
import json
import math
import os
import re
import sys

TAG_RE = re.compile(r"\[(laugh|chuckle|sigh|gasp|cough|clear throat|sniff|groan|shush)\]", re.I)


def read_lines(path):
    """Return list of (text, gap_after_kind). kind: 'line' or 'para'."""
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read().replace("\r\n", "\n")
    items = []
    for block in re.split(r"\n\s*\n", raw.strip()):
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        for i, line in enumerate(lines):
            items.append((line, "para" if i == len(lines) - 1 else "line"))
    if items:
        items[-1] = (items[-1][0], "end")
    return items


def split_long(text, max_chars=280):
    """Chatterbox works best under ~300 chars. Split long lines at commas."""
    if len(text) <= max_chars:
        return [text]
    parts, cur = [], ""
    for piece in re.split(r"(?<=[,;:])\s+", text):
        if cur and len(cur) + len(piece) + 1 > max_chars:
            parts.append(cur.strip())
            cur = ""
        cur += piece + " "
    if cur.strip():
        parts.append(cur.strip())
    return parts


def norm_word(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def script_words(items):
    words = []
    for text, _ in items:
        clean = TAG_RE.sub(" ", text)
        clean = re.sub(r"\*\*|\[[^\]]*\]", " ", clean)  # strip markdown bold / leftover markers
        for w in clean.split():
            if norm_word(w):
                words.append(w)
    return words


def align(script, heard):
    """Give each script word a start/end using whisper word times.
    Spelling always comes from the script, timing from whisper."""
    a = [norm_word(w) for w in script]
    b = [norm_word(h["word"]) for h in heard]
    out = [None] * len(script)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                h = heard[j1 + k]
                out[i1 + k] = (h["start"], h["end"])
        elif tag == "replace" and i2 > i1 and j2 > j1:
            s, e = heard[j1]["start"], heard[j2 - 1]["end"]
            step = (e - s) / (i2 - i1)
            for k in range(i2 - i1):
                out[i1 + k] = (s + k * step, s + (k + 1) * step)
    # fill gaps by interpolation between known neighbours
    known = [i for i, t in enumerate(out) if t]
    for i, t in enumerate(out):
        if t:
            continue
        prev = max([k for k in known if k < i], default=None)
        nxt = min([k for k in known if k > i], default=None)
        s = out[prev][1] if prev is not None else 0.0
        e = out[nxt][0] if nxt is not None else s + 0.3
        out[i] = (s, max(s + 0.05, e))
    return [
        {"word": w, "start": round(t[0], 3), "end": round(t[1], 3)}
        for w, t in zip(script, out)
    ]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("input")
    p.add_argument("out_dir")
    p.add_argument("--voice", default=None, help="WAV to clone (5+ s). Omit = built-in voice.")
    p.add_argument("--model", choices=["expressive", "turbo"], default="expressive")
    p.add_argument("--exaggeration", type=float, default=0.75, help="expressive only: 0.5 calm, 0.75 lively, 1.0 wild")
    p.add_argument("--cfg", type=float, default=0.3, help="expressive only: lower = slower, more natural pacing")
    p.add_argument("--temperature", type=float, default=0.8)
    p.add_argument("--line-gap", type=float, default=0.25)
    p.add_argument("--para-gap", type=float, default=0.7)
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--lufs", type=float, default=-16.0)
    p.add_argument("--whisper", default="small.en")
    p.add_argument("--dry-run", action="store_true", help="Only show how the text is split.")
    args = p.parse_args()

    items = read_lines(args.input)
    if not items:
        sys.exit(f"Error: {args.input} is empty.")
    if args.dry_run:
        for text, kind in items:
            for part in split_long(text):
                print(f"[{kind}] {part}")
        print("caption words:", len(script_words(items)))
        return

    import numpy as np
    import pyloudnorm as ln
    import scipy.io.wavfile as wavfile
    import torch
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Device: {device}. Loading Chatterbox ({args.model})...", flush=True)
    torch.manual_seed(args.seed)
    if args.model == "turbo":
        from chatterbox.tts_turbo import ChatterboxTurboTTS

        model = ChatterboxTurboTTS.from_pretrained(device=device)
        gen_kw = dict(temperature=args.temperature, repetition_penalty=1.2)
    else:
        from chatterbox.tts import ChatterboxTTS

        model = ChatterboxTTS.from_pretrained(device=device)
        gen_kw = dict(temperature=args.temperature, exaggeration=args.exaggeration, cfg_weight=args.cfg)
    if args.voice:
        if not os.path.exists(args.voice):
            sys.exit(f"Error: voice file {args.voice} not found.")
        if args.model == "turbo":
            model.prepare_conditionals(args.voice)
        else:
            model.prepare_conditionals(args.voice, exaggeration=args.exaggeration)
    sr = model.sr

    gaps = {"line": args.line_gap, "para": args.para_gap, "end": 0.3}
    pieces = []
    total = sum(len(split_long(t)) for t, _ in items)
    n = 0
    for text, kind in items:
        if args.model == "expressive":
            text = re.sub(r"\s+", " ", TAG_RE.sub(" ", text)).strip()
            if not text:
                continue
        parts = split_long(text)
        for j, part in enumerate(parts):
            n += 1
            print(f"{n}/{total}: {part[:60]}", flush=True)
            wav = None
            for attempt in range(3):
                try:
                    wav = model.generate(part, **gen_kw)
                    break
                except Exception as e:  # retry odd failures once or twice
                    print(f"  retry {attempt + 1}: {e}", flush=True)
            if wav is None:
                sys.exit(f"Error: could not generate line: {part}")
            pieces.append(wav.squeeze(0).cpu().numpy().astype(np.float32))
            gap = gaps[kind] if j == len(parts) - 1 else 0.15
            pieces.append(np.zeros(int(sr * gap), dtype=np.float32))

    audio = np.concatenate(pieces)
    meter = ln.Meter(sr)
    gain = args.lufs - meter.integrated_loudness(audio)
    if math.isfinite(gain):
        audio = audio * (10 ** (gain / 20))
    peak = float(np.max(np.abs(audio))) or 1.0
    if peak > 0.98:
        audio = audio * (0.98 / peak)

    os.makedirs(args.out_dir, exist_ok=True)
    wav_path = os.path.join(args.out_dir, "voice.wav")
    wavfile.write(wav_path, sr, (audio * 32767).astype(np.int16))
    print(f"Saved {wav_path} ({len(audio) / sr:.1f} s)", flush=True)

    print("Word timings (faster-whisper)...", flush=True)
    from faster_whisper import WhisperModel

    wm = WhisperModel(args.whisper, device="cpu", compute_type="int8")
    segs, _ = wm.transcribe(wav_path, word_timestamps=True, language="en")
    heard = [
        {"word": w.word.strip(), "start": w.start, "end": w.end}
        for s in segs
        for w in (s.words or [])
    ]
    words = align(script_words(items), heard)
    with open(os.path.join(args.out_dir, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words, f, indent=1)
    heard_text = " ".join(h["word"] for h in heard)
    with open(os.path.join(args.out_dir, "heard.txt"), "w", encoding="utf-8") as f:
        f.write(heard_text + "\n")
    print(f"Saved words.json ({len(words)} words) and heard.txt", flush=True)


if __name__ == "__main__":
    main()
