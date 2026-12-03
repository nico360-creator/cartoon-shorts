# Sound for the long video "How Everyday Things Actually Work", one part at a time (rules v2):
#   voice (Chatterbox, male clone of Kokoro am_michael) + music by Tanner Helland (CC BY 4.0) at about -30 LUFS,
#   ducked under the voice + more, quieter CC0 SFX Kit cues (each file <= 4 times per part, never twice in a row)
#   + a faint synthesized kitchen room tone. Master -14 LUFS, true peak <= -1.5 dBTP, 48 kHz 16-bit.
# Usage: python audio/everyday_mix.py intro  -> audio-final/EverydayThingsIntro.wav (+ stems in tmp/everyday/<part>/)
# Needs ~/sound-lib/sfx-kit and ~/sound-lib/free-music (see the video-sound-kit skill).
import json, os, subprocess, collections, sys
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
def lufs(x): return meter.integrated_loudness(x.T)
def gain_to(x, target): return x * 10 ** ((target - lufs(x)) / 20)
def place(dst, src, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: src, i = src[:, -i:], 0
    n = min(src.shape[1], dst.shape[1] - i)
    if n > 0: dst[:, i:i + n] += src[:, :n] * g

# ---------------- parts ----------------
PARTS = {
    "intro": dict(
        comp="EverydayThingsIntro", frames=450,
        voice=os.path.join("out", "long", "everyday-things", "voice", "intro", "voice_clean.wav"),
        music=[(0.0, None, "Syntheticity", 0.0)],  # (from s, to s, track, start offset in the track)
        hum=[(7.7, 10.9)],  # microwave running
        dips=[(8.2, 10.3, -3)],  # music a bit lower under the short "pressure, and electric charge"
        cues=[
            # ten pings, one per machine (0.2 + i * 0.19 s)
            (0.20, "digital-blip-subtle", -12), (0.39, "pop-small-in", -12), (0.58, "shimmer-short-soft", -11), (0.77, "click-tap-medium", -10),
            (0.96, "digital-blip-subtle", -12), (1.15, "pop-small-in", -12), (1.34, "shimmer-short-soft", -11), (1.53, "click-tap-medium", -10),
            (1.72, "digital-blip-subtle", -12), (1.91, "pop-small-in", -12),
            (0.75, "click-snap-soft", -9),                       # "10 THINGS" sign
            (3.15, "pop-small-bubble", -10), (3.30, "pop-small-out", -10), (3.45, "pop-small-bubble", -10),  # question marks
            (4.9, "whoosh-medium-soft", -8),                     # cut to the walk
            (7.7, "click-button-firm", -12), (7.75, "tone-ding-mid", -14),  # microwave starts
            (7.99, "digital-radio", -16),                        # waves
            (8.71, "transform-inflate", -15),                    # pressure
            (9.39, "digital-glitch-subtle", -14),                # electric charge
            (10.9, "whoosh-fast-soft", -8),                      # cut to the shrink
            (11.2, "shimmer-medium-sparkle", -11), (11.25, "transform-shrink", -6),  # ZWOOP
            (14.5, "reverse-whoosh-short-soft", -10),            # into chapter one
        ],
    ),
}

part = sys.argv[1] if len(sys.argv) > 1 else "intro"
P = PARTS[part]
DUR = P["frames"] / 30
N = int(round(DUR * SR))
stems = os.path.join(ROOT, "tmp", "everyday", part)
os.makedirs(stems, exist_ok=True)

# ---------------- voice ----------------
voice = np.zeros((2, N))
place(voice, load(os.path.join(ROOT, P["voice"])), 0)
voice = gain_to(voice, -16)
print("voice", round(lufs(voice), 1), "LUFS")

# ---------------- music, ducked ----------------
music = np.zeros((2, N))
for a, b, name, off in P["music"]:
    b = DUR if b is None else b
    m = gain_to(load(os.path.join(LIB, "free-music", "mp3", name + ".mp3")), -16)[:, int(off * SR):]
    seg = m[:, :int((b - a) * SR)].copy()
    fi, fo = int(0.3 * SR), int(1.0 * SR)
    seg[:, :fi] *= np.linspace(0, 1, fi); seg[:, -fo:] *= np.linspace(1, 0, fo)
    place(music, seg, a)
env = np.abs(voice[0]); win = int(0.05 * SR)
env = np.sqrt(np.maximum(signal.convolve(env ** 2, np.ones(win) / win, mode="same"), 0))
active = (env > 10 ** (-40 / 20)).astype(float)
b_, a_ = signal.butter(1, 1.5 / (SR / 2))
duck = signal.filtfilt(b_, a_, active)
music *= 10 ** ((-9 * np.clip(duck, 0, 1)) / 20)
music = gain_to(music, -30)
for a, b, db in P.get("dips", []):  # local music dips, 0.3 s ramps
    g = np.ones(N); i0, i1, r = int(a * SR), int(b * SR), int(0.3 * SR); lo = 10 ** (db / 20)
    g[i0:i1] = lo; g[i0 - r:i0] = np.linspace(1, lo, r); g[i1:i1 + r] = np.linspace(lo, 1, r)
    music *= g
print("music bed", round(lufs(music), 1), "LUFS")

# ---------------- room tone + machine hum (synthesized, very quiet) ----------------
rng = np.random.default_rng(7)
room = signal.lfilter(*signal.butter(2, [80 / (SR / 2), 900 / (SR / 2)], "band"), rng.standard_normal((2, N)), axis=1)
room = gain_to(room, -50)
hum = np.zeros((2, N))
for a, b in P.get("hum", []):
    tt = np.arange(int((b - a) * SR)) / SR
    h = 0.6 * np.sin(2 * np.pi * 100 * tt) + 0.3 * np.sin(2 * np.pi * 200 * tt) + 0.1 * np.sin(2 * np.pi * 300 * tt)
    h *= np.minimum(1, np.minimum(tt / 0.15, (tt[-1] - tt) / 0.3))
    place(hum, np.stack([h, h]), a)
if np.any(hum): hum = gain_to(hum, -46)
amb = room + hum

# ---------------- SFX cues ----------------
DB = {s["id"]: s for s in json.load(open(os.path.join(LIB, "sfx-kit", "sounds.json"), encoding="utf-8"))["sounds"]}
CUES = sorted(P["cues"])
use = collections.Counter(c[1] for c in CUES)
assert max(use.values()) <= 4, use.most_common(3)
assert all(CUES[i][1] != CUES[i + 1][1] for i in range(len(CUES) - 1)), "same SFX twice in a row"
sfx = np.zeros((2, N))
for t, sid, g in CUES:
    s = DB[sid]
    x = load(os.path.join(LIB, "sfx-kit", s["file"]))
    x = x * 10 ** ((-20 - s["level"]["lufs"]) / 20)
    place(sfx, x, t - s["sync"]["at"], 10 ** (g / 20))
print("sfx cues", len(CUES))

mix = voice + music + sfx + amb
k = 10 ** ((-20 - lufs(mix)) / 20)
for name, x in (("voice", voice), ("music", music), ("sfx", sfx + amb)):
    sf.write(os.path.join(stems, name + ".wav"), (x * k).T.astype(np.float32), SR, subtype="FLOAT")
pre = os.path.join(stems, "premaster.wav")
sf.write(pre, (mix * k).T.astype(np.float32), SR, subtype="FLOAT")
out = os.path.join(ROOT, "audio-final", P["comp"] + ".wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample={SR},atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
fin = load(out)
up = signal.resample_poly(fin, 4, 1, axis=1)
print("wrote", out, round(fin.shape[1] / SR, 2), "s,", round(lufs(fin), 2), "LUFS, true peak", round(20 * np.log10(np.max(np.abs(up))), 2), "dBTP")
