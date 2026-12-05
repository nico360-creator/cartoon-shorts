# Sound for the weird-history video "Violet Jessop" (Kokoro am_puck narration).
#   voice (high-pass 80 Hz + gentle compression, -16 LUFS) + 3 Tanner Helland tracks (CC BY 4.0) at about -30 LUFS,
#   ducked under the voice, crossfaded at act changes + discreet CC0 SFX Kit cues timed to words.
#   Master -14 LUFS, true peak about -1.5 dBTP, 48 kHz 16-bit.
# Usage: python audio/violet_mix.py  -> audio-final/VioletJessop.wav (+ stems in tmp/violet/mix/ for audio-ears)
import json, os, re, subprocess
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(os.path.expanduser("~"), "sound-lib")
meter = pyln.Meter(SR)
T = json.load(open(os.path.join(ROOT, "src", "videos", "history", "violet-jessop", "timing.json"), encoding="utf-8"))
L = {l["id"]: l for l in T["lines"]}
FRAMES = int(np.ceil((T["dur"] + 0.6) * 30))
DUR = FRAMES / 30
N = int(round(DUR * SR))

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
def lufs(x):
    if x.shape[1] < SR: x = np.concatenate([x, np.zeros((2, SR - x.shape[1]), x.dtype)], 1)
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
_n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
def at(lid, word=None, nth=0):
    l = L[lid]
    if not word: return l["s"]
    k = 0
    for w in l["words"]:
        if _n(word) in _n(w["w"]):
            if k == nth: return w["s"]
            k += 1
    return l["s"]

# ---- voice: high-pass + gentle compression, then -16 LUFS
vpath = os.path.join(ROOT, "out", "history", "violet-jessop", "voice", "voice.wav")
pol = os.path.join(ROOT, "tmp", "violet", "voice_pol.wav"); os.makedirs(os.path.dirname(pol), exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vpath, "-af", "highpass=f=80,equalizer=f=7000:t=q:w=1.4:g=-2.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2", "-ar", str(SR), "-ac", "2", pol], check=True)
voice = np.zeros((2, N), np.float32); place(voice, gain_to(load(pol), -16), 0)

# ---- music: three acts, 2.5 s crossfades
CH = {c["id"]: c for c in T["chapters"]}
ACTS = [("Leaving Millie (live piano)", 0.0, CH["c4"]["s"] - 0.6),
        ("Fate", CH["c4"]["s"] - 0.6, CH["c6"]["s"] - 0.4),
        ("Home", CH["c6"]["s"] - 0.4, DUR)]
XF = 2.5
music = np.zeros((2, N), np.float32)
for trk, a, b in ACTS:
    m = gain_to(load(os.path.join(LIB, "free-music", "mp3", trk + ".mp3")), -16)
    need = int((b - a + XF) * SR)
    while m.shape[1] < need:  # loop with a 2 s crossfade
        x = int(2 * SR); r = np.linspace(0, 1, x)
        m = np.concatenate([m[:, :-x], m[:, -x:] * (1 - r) + m[:, :x] * r, m[:, x:]], 1)
    seg = m[:, :need].copy()
    xi = int(XF * SR)
    if a > 0: seg[:, :xi] *= np.linspace(0, 1, xi)
    seg[:, -xi:] *= np.linspace(1, 0, xi)
    place(music, seg, max(0, a - XF / 2))
music = gain_to(music, -30)
fi = int(0.6 * SR); music[:, :fi] *= np.linspace(0, 1, fi)
env = np.abs(voice).max(0) > 10 ** (-40 / 20)
b_, a_ = signal.butter(1, 4 / (SR / 2))
duck = signal.filtfilt(b_, a_, env.astype(np.float32))
music *= 10 ** ((-10 * np.clip(duck, 0, 1)) / 20)

# ---- SFX cues: (time s, name, LUFS-ish level). Few, on key moments; no file more than 4 times.
CUES = [
    (at("h1", "titanic") - 0.1, "pop-small-in", -27),
    (at("h4", "disaster") - 0.05, "impact-light-soft", -26),
    (at("h5", "violet") - 0.1, "pop-medium-in", -28),
    (at("a1"), "whoosh-slow-soft", -27),
    (at("a5", "tuberculosis") - 0.1, "pop-small-bubble", -28),
    (at("a7") - 0.1, "writing-chalk-write", -28),
    (at("a8", "moved") - 0.1, "whoosh-medium-soft", -27),
    (at("a11") - 0.1, "swish-soft", -27),
    (at("a15", "boring") - 0.1, "pop-medium-bubble", -28),
    (at("o1") - 0.1, "swish-medium", -28),
    (at("o4") - 0.1, "whoosh-slow-medium", -28),
    (at("o7", "smashed") - 0.05, "impact-heavy-firm", -25),
    (at("o7", "smashed") + 0.05, "bass-rumble-short", -30),
    (at("o8", "repairs") - 0.1, "appear-flip-quick", -27),
    (at("o10") - 0.1, "boom-hit-soft", -27),
    (at("t3") - 0.1, "whoosh-slow-soft", -28),
    (at("t3", "crunching") - 0.05, "impact-deep-hard", -28),
    (at("t3", "crunching") + 0.05, "bass-rumble-medium", -31),
    (at("t12") - 0.1, "appear-flip-quick", -27),
    (at("t13", "toothbrush") - 0.1, "pop-small-bubble", -28),
    (at("b1") - 0.1, "cinematic-drum-big", -31),
    (at("b5") - 0.1, "whoosh-medium-medium", -28),
    (at("b6", "hit") - 0.05, "cinematic-metal-big", -29),
    (at("b6", "hit") + 0.15, "props-splash", -30),
    (at("b9", "toothbrush") - 0.1, "pop-large-in", -27),
    (at("b10", "fifty") - 0.1, "time-clock", -31),
    (at("b13", "jumped") + 0.2, "props-splash", -29),
    (at("b13", "head") - 0.05, "impact-medium-soft", -29),
    (at("b15") - 0.1, "appear-flip-slow", -27),
    (at("e2", "nineteen") - 0.1, "swish-soft", -28),
    (at("e3") - 0.1, "whoosh-slow-medium", -29),
    (at("e6") - 0.1, "whoosh-medium-soft", -28),
    (at("e7") - 0.25, "cinematic-thunder-big", -28),
    (at("e7") + 0.2, "phone-ring-classic", -28),
    (at("e8") - 0.1, "writing-chalk-write", -28),
    (at("e13", "toothbrush") + 0.5, "pop-large-bubble", -27),
    (at("z1", "like", 1) - 0.05, "pop-medium-in", -27),
    (at("z1", "subscribe") - 0.05, "pop-large-in", -27),
]
fx = np.zeros((2, N), np.float32)
used = {}
for t, name, db in CUES:
    used[name] = used.get(name, 0) + 1
    s = sfx(name)
    if name == "phone-ring-classic": s = s[:, :int(1.6 * SR)]; s[:, -int(0.2 * SR):] *= np.linspace(1, 0, int(0.2 * SR))
    if name == "time-clock": s = s[:, :int(2.2 * SR)]; s[:, -int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR))
    place(fx, gain_to(s, db), t)
assert max(used.values()) <= 4, used

mix = voice + music + fx
fo = int(1.0 * SR); mix[:, -fo:] *= np.linspace(1, 0, fo)
stems = os.path.join(ROOT, "tmp", "violet", "mix"); os.makedirs(stems, exist_ok=True)
for nm, x in (("voice", voice), ("music", music), ("sfx", fx)):
    sf.write(os.path.join(stems, nm + ".wav"), x.T, SR, subtype="PCM_16")
pre = os.path.join(stems, "pre.wav"); sf.write(pre, mix.T, SR, subtype="FLOAT")
out = os.path.join(ROOT, "audio-final", "VioletJessop.wav")
g = -13.8 - lufs(mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.75:level=false:attack=1:release=60,atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
json.dump([w for l in T["lines"] for w in l["words"]], open(os.path.join(stems, "words.json"), "w"))
print(out, f"{DUR:.2f}s", f"{len(CUES)} cues", used)
