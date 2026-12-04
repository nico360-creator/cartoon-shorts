# Sound for the long video "Money Words You Need to Understand", one part at a time (rules v2):
#   voice (Chatterbox expressive, built-in) + Tanner Helland music (CC BY 4.0) at about -30 LUFS ducked under the voice
#   + discreet CC0 SFX Kit cues. Master -14 LUFS, true peak <= -1.5 dBTP, 48 kHz 16-bit.
# Usage: python audio/money_mix.py intro  -> audio-final/MoneyWordsIntro.wav (+ stems in tmp/money/<part>/ for audio-ears)
import os, subprocess, sys
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(os.path.expanduser("~"), "sound-lib")
meter = pyln.Meter(SR)

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
def lufs(x):
    if x.shape[1] < SR: x = np.concatenate([x, np.zeros((2, SR - x.shape[1]), x.dtype)], 1)  # gate drops the padding
    return meter.integrated_loudness(x.T)
def gain_to(x, target): return x * 10 ** ((target - lufs(x)) / 20)
def place(dst, src, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: src, i = src[:, -i:], 0
    n = min(src.shape[1], dst.shape[1] - i)
    if n > 0: dst[:, i:i + n] += src[:, :n] * g
def sfx(name):
    for d, _, fs in os.walk(os.path.join(LIB, "sfx-kit", "sounds")):
        if name + ".wav" in fs: return load(os.path.join(d, name + ".wav"))
    raise FileNotFoundError(name)

PARTS = {
    "intro": dict(
        comp="MoneyWordsIntro", frames=85,
        voice=[(0.35, os.path.join("out", "long", "money-words", "voice", "intro", "voice.wav"))],
        music=("The Journey (Kroc's Theme)", 0.0),
        cues=[(0.05, "money-coin-drop", -26),        # soft coin as the line starts
              (2.05, "whoosh-fast-soft", -17)],      # portal zoom into Inflation (frame 65)
        fade_out=0.25,
    ),
}

# ---------------- word parts: phrase-timed cues from the voice timeline ----------------
import json, re
TL = json.load(open(os.path.join(ROOT, "src", "videos", "long", "money-words", "timeline.json"), encoding="utf-8"))
_n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
PSTART = [0.0]
for fr in TL["parts"][1:]: PSTART.append(PSTART[-1] + fr / 30)   # PSTART[k-1] = start of part k (s)
def at(p, phrase, nth=0):
    q = [_n(x) for x in phrase.split() if _n(x)]; W = TL["words"]; k = 0
    for i in range(len(W)):
        if all(i + j < len(W) and W[i + j]["p"] == p and _n(W[i + j]["w"]) == q[j] for j in range(len(q))):
            if k == nth: return W[i]["s"] - PSTART[p - 1]
            k += 1
    raise KeyError(phrase)
def wpart(p, comp, music, cues):
    return dict(comp=comp, frames=TL["parts"][p], words_p=p,
                voice=[(TL["voiceAt"][p] - PSTART[p - 1], os.path.join("out", "long", "money-words", "voice", f"w{p:02d}", "tight", "voice.wav"))],
                music=music, cues=[(at(p, ph) + dt, name, db) for ph, dt, name, db in cues], fade_out=0.4)
PARTS["w01"] = wpart(1, "MoneyWordsW01", ("The Journey (Kroc's Theme)", 2.83), [
    ("inflation", -0.25, "whoosh-fast-soft", -25),      # portal out of the orange circle
    ("rise over time", 0.0, "pop-small-in", -29),        # arrows pop over the shelves
    ("buys less", 0.0, "transform-shrink", -27),
    ("most prices", -0.1, "swish-medium", -27),          # whip pan along the street
    ("costs more", 0.0, "pop-medium-in", -28),
    ("weaker", 0.0, "transform-deflate", -28),
    ("so how does it", -0.35, "whoosh-slow-soft", -30),    # drone dive
    ("too much money", 0.0, "money-notes", -27),
    ("raise prices", 0.3, "money-register", -35),
    ("costs go up", 0.35, "mechanical-switch-light", -30),
    ("pass that cost", 0.0, "pop-small-bubble", -29),
    ("bread", 0.0, "pop-small-in", -30), ("rent", 0.0, "pop-medium-bubble", -30), ("gas", 0.0, "pop-small-bubble", -30), ("haircuts", 0.0, "pop-medium-in", -30),
    ("every month", 0.0, "appear-flip-quick", -28),
    ("two percent a year", 0.2, "tone-ding-mid", -30),
    ("a lot is a", -0.1, "whoosh-medium-soft", -27),
    ("prices doubled", 0.0, "time-clock-fast", -29),
    ("why it matters", -0.1, "swish-soft", -29),
    ("poorer", 0.0, "transform-shrink", -28),
])

part = sys.argv[1]
P = PARTS[part]
DUR = P["frames"] / 30
N = int(round(DUR * SR))

voice = np.zeros((2, N), np.float32)
for t, path in P["voice"]:
    v = load(os.path.join(ROOT, path))
    place(voice, gain_to(v, -16), t)

trk, off = P["music"]
m = load(os.path.join(LIB, "free-music", "mp3", trk + ".mp3"))
m = m[:, int(off * SR):][:, :N]
music = np.zeros((2, N), np.float32); place(music, m, 0)
music = gain_to(music, -30) if lufs(music) > -70 else music
fi = int(0.4 * SR); music[:, :fi] *= np.linspace(0, 1, fi)
# duck ~12 dB under the voice (smoothed envelope)
env = np.abs(voice).max(0) > 10 ** (-40 / 20)
b_, a_ = signal.butter(1, 4 / (SR / 2))
duck = signal.filtfilt(b_, a_, env.astype(np.float32))
music *= 10 ** ((-12 * np.clip(duck, 0, 1)) / 20)

fx = np.zeros((2, N), np.float32)
for t, name, db in P["cues"]:
    s = sfx(name); place(fx, gain_to(s, db), t)

mix = voice + music + fx
fo = int(P["fade_out"] * SR); mix[:, -fo:] *= np.linspace(1, 0, fo)
stems = os.path.join(ROOT, "tmp", "money", part); os.makedirs(stems, exist_ok=True)
for nm, x in (("voice", voice), ("music", music), ("sfx", fx)):
    sf.write(os.path.join(stems, nm + ".wav"), x.T, SR, subtype="PCM_16")
pre = os.path.join(stems, "pre.wav"); sf.write(pre, mix.T, SR, subtype="FLOAT")
out = os.path.join(ROOT, "audio-final", P["comp"] + ".wav")
# master: gain to -14 LUFS + true-peak limit (loudnorm is unreliable on very short clips)
g = -13.6 - lufs(mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false,atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
if "words_p" in P:  # words.json on the part's own timeline, for audio-ears
    json.dump([{"w": w["w"], "s": w["s"] - PSTART[P["words_p"] - 1], "e": w["e"] - PSTART[P["words_p"] - 1]} for w in TL["words"] if w["p"] == P["words_p"]], open(os.path.join(stems, "words.json"), "w"))
print(out, f"{DUR:.2f}s")
