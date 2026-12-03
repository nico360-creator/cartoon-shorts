# Sound for the long video "Ways the Universe Can End" (UniverseEnd, 413.4 s):
#   voice (Chatterbox, joined chapters) + 3 music tracks by Tanner Helland (CC BY 4.0, one per act, crossfaded)
#   + CC0 SFX Kit cues on key moments (each file <= 4 times, never twice in a row, placed by its sync point).
# Music is ducked ~7 dB under the voice. Master -14 LUFS integrated, true peak <= -1 dBTP.
# Usage: python audio/universe_end_mix.py  -> audio-final/UniverseEnd.wav (48 kHz stereo)
# Needs ~/sound-lib/sfx-kit and ~/sound-lib/free-music (see the video-sound-kit skill).
import json, os, subprocess, collections
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(os.path.expanduser("~"), "sound-lib")
DUR = 12401 / 30
N = int(round(DUR * SR))
meter = pyln.Meter(SR)

def load(path):
    """any audio file -> float stereo (2, n) at 48 kHz via ffmpeg"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
def lufs(x): return meter.integrated_loudness(x.T)
def gain_to(x, target): return x * 10 ** ((target - lufs(x)) / 20)
def place(dst, src, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: src, i = src[:, -i:], 0
    n = min(src.shape[1], dst.shape[1] - i)
    if n > 0: dst[:, i:i + n] += src[:, :n] * g

# ---------------- voice ----------------
voice = np.zeros((2, N))
place(voice, load(os.path.join(ROOT, "out", "long", "universe-end", "voice", "full", "voice.wav")), 0)
voice = gain_to(voice, -16)
print("voice", round(lufs(voice), 1), "LUFS")

# ---------------- music: one track per act, 2 s crossfades ----------------
ACTS = [(0.0, 94.6, "Unknown"), (94.6, 272.9, "Assault on Mist Castle"), (272.9, DUR, "Nevermore")]
music = np.zeros((2, N))
XF = 2.0
for a, b, name in ACTS:
    m = gain_to(load(os.path.join(LIB, "free-music", "mp3", name + ".mp3")), -16)
    need = b - a + XF
    while m.shape[1] / SR < need:  # loop with a 2 s crossfade, never a hard cut
        k = int(XF * SR); r = np.linspace(0, 1, k)
        m = np.concatenate([m[:, :-k], m[:, -k:] * (1 - r) + m[:, :k] * r, m[:, k:]], axis=1)
    seg = m[:, :int(need * SR)].copy()
    fi, fo = int((0.8 if a == 0 else XF) * SR), int((2.0 if b >= DUR - 0.1 else XF) * SR)
    seg[:, :fi] *= np.linspace(0, 1, fi); seg[:, -fo:] *= np.linspace(1, 0, fo)
    place(music, seg, a - (0 if a == 0 else XF / 2))
# duck under the voice: envelope of the voice (50 ms attack, 400 ms release) -> up to -7 dB
env = np.abs(voice[0])
win = int(0.05 * SR)
env = np.sqrt(np.maximum(signal.convolve(env ** 2, np.ones(win) / win, mode="same"), 0))
active = (env > 10 ** (-40 / 20)).astype(float)
b_, a_ = signal.butter(1, 1.5 / (SR / 2))
duck = signal.filtfilt(b_, a_, active)
music *= 10 ** ((-7 * np.clip(duck, 0, 1)) / 20)
music = gain_to(music, -26)
print("music bed", round(lufs(music), 1), "LUFS")

# ---------------- SFX cues: (time the sound must meet, id, gain dB) ----------------
DB = {s["id"]: s for s in json.load(open(os.path.join(LIB, "sfx-kit", "sounds.json"), encoding="utf-8"))["sounds"]}
CUES = [
    (1.4, "boom-hit-soft", -4), (16.7, "impact-light-firm", -6),
    (20.5, "tone-step-1", -10), (22.0, "tone-step-2", -10), (23.4, "tone-step-3", -10), (25.1, "tone-step-4", -10), (26.4, "tone-step-5", -10),
    (28.1, "pop-medium-in", -8), (29.8, "pop-small-in", -8), (37.5, "shimmer-medium-soft", -8), (45.6, "whoosh-medium-medium", -5),
    # heat death
    (60.3, "notification-failure-knock", -6),     (82.6, "digital-power-down", -7), (88.2, "notification-error-soft", -7),
    # big crunch
    (94.6, "reverse-whoosh-medium-soft", -6), (98.9, "swish-medium", -6), (103.5, "impact-medium-soft", -4), (108.9, "bass-rumble-medium", -6),
    (115.8, "impact-heavy-firm", -5), (117.4, "impact-deep-firm", -5), (120.6, "riser-2s-soft", -7), (120.7, "boom-drop-medium", -3),
        # big rip
    (145.2, "transform-inflate", -6), (147.9, "pop-large-bubble", -3), (157.6, "appear-materialise", -6),
    (164.9, "cinematic-slam-big", -6), (170.4, "impact-medium-hard", -6),
    # vacuum decay
    (182.5, "reverse-whoosh-medium-soft", -6), (209.4, "riser-2s-strong", -8),
    (211.8, "boom-hit-medium", -5), (214.2, "whoosh-fast-medium", -6), (222.2, "notification-success-soft", -7),
    # big bounce
    (235.3, "move-spring", -4), (242.4, "boom-hit-strong", -5),
    (264.7, "notification-failure-thud", -6),
    # black holes
    (272.9, "bass-sub-drop-medium", -5), (281.7, "shimmer-long-soft", -9),     (321.4, "notification-error-soft", -7),
    # proton decay
    (327.7, "impact-light-firm", -6), (342.8, "shimmer-short-bright", -7),
    (346.6, "notification-failure-low", -6), (360.0, "transform-deflate", -7), (363.4, "impact-deep-soft", -6),
    # which ending wins: a quick tour, then home
    (374.3, "whoosh-fast-soft", -8), (376.7, "swish-medium", -8), (379.3, "whoosh-fast-soft", -8),
    (382.8, "zip-in-medium", -8), (385.8, "swish-soft", -8), (388.1, "zip-out-medium", -8),     (410.6, "sting-warm-short", -6),
]
use = collections.Counter(c[1] for c in CUES)
assert max(use.values()) <= 4, use.most_common(3)
assert all(CUES[i][1] != CUES[i + 1][1] for i in range(len(CUES) - 1))
sfx = np.zeros((2, N))
for t, sid, g in CUES:
    s = DB[sid]
    x = load(os.path.join(LIB, "sfx-kit", s["file"]))
    x = x * 10 ** ((-20 - s["level"]["lufs"]) / 20)  # library loudness -> -20 LUFS before the cue gain
    place(sfx, x, t - s["sync"]["at"], 10 ** (g / 20))
print("sfx cues", len(CUES), "per min", round(len(CUES) / (DUR / 60), 1))

mix = voice + music + sfx
pre = os.path.join(ROOT, "tmp", "UniverseEnd_premaster.wav")
os.makedirs(os.path.dirname(pre), exist_ok=True)
sf.write(pre, (mix * 10 ** ((-20 - lufs(mix)) / 20)).T.astype(np.float32), SR, subtype="FLOAT")
# master: loudnorm (I -14, TP -1.5), 48 kHz 16-bit (GitHub 100 MB limit), exact length
out = os.path.join(ROOT, "audio-final", "UniverseEnd.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample={SR},atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
fin = load(out)
up = signal.resample_poly(fin, 4, 1, axis=1)
print("wrote", out, round(fin.shape[1] / SR, 2), "s,", round(lufs(fin), 2), "LUFS, true peak", round(20 * np.log10(np.max(np.abs(up))), 2), "dBTP")
