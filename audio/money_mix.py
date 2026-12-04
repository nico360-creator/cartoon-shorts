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
# duck ~9 dB under the voice (smoothed envelope)
env = np.abs(voice).max(0) > 10 ** (-40 / 20)
b_, a_ = signal.butter(1, 4 / (SR / 2))
duck = signal.filtfilt(b_, a_, env.astype(np.float32))
music *= 10 ** ((-9 * np.clip(duck, 0, 1)) / 20)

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
# short clip: loudnorm is unreliable under 3 s, so match -14 LUFS by gain + true-peak limit
g = -13.4 - lufs(mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false,atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
print(out, f"{DUR:.2f}s")
