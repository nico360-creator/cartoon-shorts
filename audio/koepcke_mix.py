# Sound for the weird-history video "How She Survived Falling Out of the Sky" (Juliane Koepcke, Chatterbox narration).
#   voice (high-pass 80 Hz + gentle compression, -16 LUFS) + 3 Tanner Helland tracks (CC BY 4.0) ducked under the voice,
#   crossfaded at act changes + discreet CC0 SFX Kit cues timed to words. Master -14 LUFS, true peak about -1.5 dBTP.
# Usage: python audio/koepcke_mix.py  -> audio-final/JulianeKoepcke.wav (+ stems in tmp/koepcke/mix/ for audio-ears)
import json, os, re, subprocess
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(os.path.expanduser("~"), "sound-lib")
meter = pyln.Meter(SR)
T = json.load(open(os.path.join(ROOT, "src", "videos", "history", "juliane-koepcke", "timing.json"), encoding="utf-8"))
L = {l["id"]: l for l in T["lines"]}
FRAMES = int(np.ceil(T["dur"] * 30))
DUR = FRAMES / 30
N = int(round(DUR * SR))
MUSIC_LUFS = float(os.environ.get("MUSIC_LUFS", "-31"))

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
    raise KeyError(f"{word} not in {lid}")

# ---- voice
vpath = os.path.join(ROOT, "out", "history", "juliane-koepcke", "voice", "voice.wav")
pol = os.path.join(ROOT, "tmp", "koepcke", "voice_pol.wav"); os.makedirs(os.path.dirname(pol), exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vpath, "-af", "highpass=f=80,equalizer=f=7000:t=q:w=1.4:g=-2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2", "-ar", str(SR), "-ac", "2", pol], check=True)
voice = np.zeros((2, N), np.float32); place(voice, gain_to(load(pol), -16), 0)

# ---- music: three acts (curious -> tense storm/fall -> lonely jungle + ending)
CH = {c["id"]: c for c in T["chapters"]}
ACTS = [("Lost Islands", 0.0, CH["ch04"]["s"] - 0.5),
        ("Ominosity", CH["ch04"]["s"] - 0.5, CH["ch05"]["s"] - 0.3),
        ("Hidden Tears", CH["ch05"]["s"] - 0.3, DUR)]
XF = 2.5
music = np.zeros((2, N), np.float32)
for trk, a, b in ACTS:
    m = gain_to(load(os.path.join(LIB, "free-music", "mp3", trk + ".mp3")), -16)
    need = int((b - a + XF) * SR)
    while m.shape[1] < need:
        x = int(2 * SR); r = np.linspace(0, 1, x)
        m = np.concatenate([m[:, :-x], m[:, -x:] * (1 - r) + m[:, :x] * r, m[:, x:]], 1)
    seg = m[:, :need].copy()
    xi = int(XF * SR)
    if a > 0: seg[:, :xi] *= np.linspace(0, 1, xi)
    seg[:, -xi:] *= np.linspace(1, 0, xi)
    place(music, seg, max(0, a - XF / 2))
music = gain_to(music, MUSIC_LUFS)
fi = int(0.6 * SR); music[:, :fi] *= np.linspace(0, 1, fi)
# a beat of near-silence for "It was completely quiet."
q0, q1 = at("4_10") - 0.2, at("4_11") - 0.1
qa, qb = int(q0 * SR), int(q1 * SR)
ramp = int(0.3 * SR)
music[:, qa:qb] *= 0.25
music[:, qa - ramp:qa] *= np.linspace(1, 0.25, ramp); music[:, qb:qb + ramp] *= np.linspace(0.25, 1, ramp)
env = np.abs(voice).max(0) > 10 ** (-40 / 20)
b_, a_ = signal.butter(1, 4 / (SR / 2))
duck = signal.filtfilt(b_, a_, env.astype(np.float32))
music *= 10 ** ((-10 * np.clip(duck, 0, 1)) / 20)

# ---- SFX cues: few, on key moments; no file more than 4 times; no signature sound from the last 5 videos.
CUES = [
    (at("1_1") - 0.2, "cinematic-thunder-massive", -31),
    (at("1_1", "fell") - 0.1, "whoosh-slow-hard", -29),
    (at("1_3", "name") - 0.05, "pop-medium-in", -29),
    (at("1_4") - 0.1, "whoosh-medium-soft", -29),
    (at("1_7") - 0.1, "riser-1s-soft", -31),
    (at("2_1") - 0.1, "swish-soft", -30),
    (at("2_5", "left") - 0.1, "whoosh-medium-soft", -30),
    (at("2_7", "step") - 0.15, "pop-small-bubble", -29),
    (at("3_1", "school") - 0.1, "pop-small-in", -30),
    (at("3_2", "earlier") - 0.05, "writing-marker-draw", -31),
    (at("3_3", "graduation") - 0.05, "writing-marker-draw", -31),
    (at("3_4") - 0.05, "appear-flip-quick", -29),
    (at("3_5", "LANSA") - 0.05, "props-shop-bell", -31),
    (at("3_10") - 0.1, "whoosh-slow-medium", -29),
    (at("3_12", "row") - 0.05, "pop-small-in", -30),
    (at("4_1", "thunderstorm") - 0.2, "bass-rumble-long", -31),
    (at("4_2") - 0.05, "impact-medium-soft", -30),
    (at("4_3", "Christmas") - 0.1, "foley-paper-slide", -30),
    (at("4_3", "lockers") - 0.05, "impact-light-firm", -30),
    (at("4_4", "white") - 0.1, "cinematic-thunder-massive", -29),
    (at("4_7", "air") + 0.45, "cinematic-slam-massive", -31),
    (at("4_7", "air") + 0.55, "bass-rumble-medium", -34),
    (at("4_8") - 0.1, "whoosh-slow-soft", -30),
    (at("4_11") - 0.1, "whoosh-fast-soft", -31),
    (at("4_13", "Eiffel") - 0.2, "pop-small-bubble", -31),
    (at("4_14") - 0.45, "pop-large-in", -33),
    (at("4_18", "treetops") + 0.1, "impact-light-soft", -30),
    (at("5_3", "collarbone") - 0.05, "pop-small-out", -31),
    (at("5_3", "concussion") - 0.05, "pop-small-out", -31),
    (at("5_6", "sweets") - 0.05, "pop-medium-bubble", -30),
    (at("5_10") - 0.1, "writing-chalk-write", -30),
    (at("5_11", "Small") - 0.05, "appear-materialise", -31),
    (at("5_13", "people") - 0.05, "pop-medium-in", -30),
    (at("6_1", "swam") - 0.1, "props-splash", -31),
    (at("6_3", "helicopters") - 0.3, "whoosh-slow-soft", -31),
    (at("6_6", "fourth") - 0.05, "appear-flip-slow", -30),
    (at("6_13", "hoatzin") - 0.1, "pop-small-in", -31),
    (at("6_15", "wide") - 0.1, "whoosh-medium-soft", -30),
    (at("6_16") - 0.05, "time-clock-fast", -32),
    (at("7_1") - 0.05, "appear-flip-slow", -30),
    (at("7_2", "boat") + 0.35, "pop-large-bubble", -34),
    (at("7_4", "gasoline") - 0.05, "foley-plastic-touch", -29),
    (at("7_6", "poured") - 0.05, "props-drip", -30),
    (at("7_8") - 0.05, "time-countdown", -33),
    (at("7_9") - 0.05, "pop-large-in", -30),
    (at("7_9", "anywhere") - 0.05, "impact-medium-firm", -30),
    (at("7_12", "found") - 0.05, "pop-medium-out", -30),
    (at("7_16", "hospital") - 0.1, "swish-medium", -30),
    (at("8_1") - 0.05, "appear-flip-quick", -30),
    (at("8_6", "permit") - 0.02, "impact-heavy-soft", -28),
    (at("8_7") - 0.05, "riser-1s-soft", -31),
    (at("8_9", "change") - 0.05, "foley-paper-touch", -29),
    (at("8_14", "bats") - 0.05, "pop-small-in", -31),
    (at("8_16", "luck") + 0.45, "appear-burst", -34),
    (at("8_18", "like", 1) - 0.05, "pop-medium-in", -29),
    (at("8_18", "subscribe") - 0.05, "pop-large-in", -29),
]
fx = np.zeros((2, N), np.float32)
used = {}
for t, name, db in CUES:
    used[name] = used.get(name, 0) + 1
    s = sfx(name)
    if name in ("time-clock-fast", "time-countdown", "bass-rumble-long"):
        ln = int((2.6 if name != "bass-rumble-long" else 3.5) * SR); s = s[:, :ln].copy(); s[:, -int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
    place(fx, gain_to(s, db), t)
assert max(used.values()) <= 4, used

mix = voice + music + fx
fo = int(1.0 * SR); mix[:, -fo:] *= np.linspace(1, 0, fo)
stems = os.path.join(ROOT, "tmp", "koepcke", "mix"); os.makedirs(stems, exist_ok=True)
for nm, x in (("voice", voice), ("music", music), ("sfx", fx)):
    sf.write(os.path.join(stems, nm + ".wav"), x.T, SR, subtype="PCM_16")
pre = os.path.join(stems, "pre.wav"); sf.write(pre, mix.T, SR, subtype="FLOAT")
out = os.path.join(ROOT, "audio-final", "JulianeKoepcke.wav")
g = -13.8 - lufs(mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.75:level=false:attack=1:release=60,atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
json.dump([w for l in T["lines"] for w in l["words"]], open(os.path.join(stems, "words.json"), "w"))
print(out, f"{DUR:.2f}s", f"{len(CUES)} cues", used)
