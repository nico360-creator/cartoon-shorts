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
        comp="EverydayThingsIntro", frames=324,
        # Chatterbox take, pauses tightened + 15 % faster (scripts/voice_tighten.py --thr 30), every word checked
        voice=os.path.join("out", "long", "everyday-things", "voice", "intro2", "fast30", "voice.wav"),
        music=[(0.0, None, "Syntheticity", 0.0)],  # (from s, to s, track, start offset in the track)
        hum=[],
        dips=[],
        cues=[
            # one soft swish on each quick picture (cut 2 frames before each name)
            (0.0, "pop-small-in", -12), (0.83, "swish-soft", -14), (1.63, "zip-in-soft", -14), (2.35, "whoosh-fast-soft", -14),
            (3.11, "swish-soft", -14), (3.97, "zip-in-soft", -14), (4.87, "whoosh-fast-soft", -14), (5.35, "swish-soft", -14),
            (5.45, "digital-blip-subtle", -14),   # lift arrives (doors open)
            (6.09, "zip-in-soft", -14), (7.05, "whoosh-fast-soft", -14),
            (8.49, "whoosh-slow-soft", -10),      # the crane up to the ring
            (9.3, "pop-small-bubble", -9),        # the big question mark
        ],
    ),
}

# ---------------- the whole video: phrase-timed cues from the voice timeline ----------------
import re as _re
_TL = json.load(open(os.path.join(ROOT, "src", "videos", "long", "everyday-things", "timeline.json"), encoding="utf-8"))
_N = lambda w: _re.sub(r"[^a-z0-9]", "", w.lower())
_W = [(w["p"], _N(w["w"]), w["s"]) for w in _TL["words"]]
_PS = [0.0]
for n in _TL["parts"]: _PS.append(_PS[-1] + n / 30)
def at(p, phrase):
    q = [_N(x) for x in phrase.split() if _N(x)]
    for i in range(len(_W)):
        if all(i + j < len(_W) and _W[i + j][:2] == (p, q[j]) for j in range(len(q))): return _W[i][2]
    raise KeyError((p, phrase))
STINGS = ["sting-playful-short", "sting-bright-short", "sting-airy-short", "sting-warm-short", "sting-tech-short"]
FULL_CUES = list(PARTS["intro"]["cues"]) + [(at(p, "chapter") - 1.4, STINGS[(p - 1) % 5], -24) for p in range(1, 11)] + [
    # 1 microwave
    (at(1, "you press start") + 0.3, "tone-ding-high", -14), (at(1, "magnetron"), "digital-power-up", -16), (at(1, "all that jiggling"), "move-spring", -14),
    (at(1, "cant get out"), "click-latch-medium", -14), (at(1, "melted"), "transform-deflate", -14),
    # 2 fridge
    (at(2, "moves heat"), "pop-small-in", -14), (at(2, "boiling soaks"), "whoosh-slow-soft", -14), (at(2, "warmer"), "notification-failure-pluck", -14),
    # 3 touchscreen
    (at(3, "why does it"), "click-tap-soft", -14), (at(3, "pulls a tiny"), "zip-in-medium", -14), (at(3, "a chip scans"), "digital-scan-subtle", -16),
    (at(3, "a glove doesnt"), "notification-error-soft", -14), (at(3, "sausages"), "pop-medium-bubble", -12), (at(3, "salty wet"), "notification-success-pluck", -14),
    # 4 wi-fi
    (at(4, "sometimes when"), "tone-ding-mid", -14), (at(4, "stutters"), "digital-glitch-subtle", -14), (at(4, "your laptop"), "digital-blip-clear", -14),
    (at(4, "everything is chopped"), "data-tick", -14), (at(4, "dead zones"), "digital-signal-drop", -14),
    # 5 wings
    (at(5, "chapter five") + 3.4, "whoosh-slow-medium", -18), (at(5, "and yet it flies") - 1.2, "riser-2s-soft", -22), (at(5, "myth") + 0.35, "notification-error-clear", -20),
    (at(5, "downward"), "whoosh-medium-soft", -14), (at(5, "up it goes"), "move-bounce", -14), (at(5, "tilt it up"), "swish-medium", -14),
    # 6 tap to pay
    (at(6, "heres the strange") - 0.3, "money-card-tap", -12), (at(6, "through thin air"), "digital-interference", -16), (at(6, "the chip wakes"), "digital-power-up", -16),
    (at(6, "half a second") + 0.8, "notification-success-ding-ding", -12),
    # 7 soap
    (at(7, "dont mix") + 0.3, "notification-failure-wobble", -20), (at(7, "when you scrub"), "props-splash", -14), (at(7, "carries it away"), "whoosh-fast-soft", -14),
    (at(7, "apart"), "pop-large-bubble", -12), (at(7, "twenty seconds"), "time-stopwatch", -16),
    # 8 elevator
    (at(8, "climb on top"), "mechanical-slider-light", -14), (at(8, "a stack of heavy"), "impact-medium-soft", -12), (at(8, "cut") - 0.12, "props-scissors", -12),
    (at(8, "cut") + 0.1, "impact-heavy-firm", -12), (at(8, "spring brakes"), "notification-success-chime", -14), (at(8, "grab"), "mechanical-latch-heavy", -14),
    # 9 QR
    (at(9, "nineteen ninety-four"), "pop-small-in", -14), (at(9, "go"), "click-clap-soft", -14), (at(9, "and which way"), "digital-scan-clear", -14),
    (at(9, "even if up to"), "transform-fill", -14), (at(9, "and a big one"), "whoosh-slow-soft", -14),
    # 10 headphones
    (at(10, "listen to the noise"), "bass-rumble-medium", -22), (at(10, "a chip instantly"), "digital-process-subtle", -16), (at(10, "cancel out"), "appear-dissolve", -14),
    (at(10, "amar bose"), "writing-pencil-write", -16),
    # recap: one swish per quick picture, then the gag
    *[(at(11, ph) - 0.07, sid, -16) for ph, sid in [("fridges move", "reverse-whoosh-short-soft"), ("screens feel", "swipe-fast-soft"), ("wifi rides", "zip-in-soft"), ("wings push", "swipe-medium-soft"),
      ("cards run", "move-zoom-in"), ("soap grabs", "swish-medium"), ("elevators balance", "zip-out-soft"), ("qr codes repair", "swipe-fast-soft"), ("and headphones", "swish-soft")]],
    (at(11, "every one"), "tone-ding-low", -14), (at(11, "every one") + 0.6, "digital-glitch-clear", -14), (at(11, "every one") + 1.2, "celebration-confetti", -16),
]
PARTS["full"] = dict(
    comp="EverydayThings", frames=sum(_TL["parts"]),
    voice=os.path.join("out", "long", "everyday-things", "voice", "full", "voice.wav"),
    # act 1 intro-ch3 curious, act 2 ch4-ch7 bright, act 3 ch8-recap warm (crossfades over the chapter-title stings)
    music=[(0.0, _PS[4] + 1.0, "Syntheticity", 0.0), (_PS[4], _PS[8] + 1.0, "From Here", 0.0), (_PS[8], None, "Familiar Roads", 0.0)],
    hum=[(at(1, "you press start"), at(1, "inside sits")), (at(2, "then a pump"), at(2, "so in the coils")), (at(4, "sometimes when"), at(4, "thats because")),
         (_PS[10], at(10, "how do you erase")), (at(11, "every one"), _PS[12] - 0.3)],
    # music dips under the chapter titles and the recap ending (short words need room)
    dips=[(at(p, "chapter") - 0.2, at(p, "chapter") + 2.2, -7) for p in range(1, 11)] + [(at(11, "ten everyday") - 0.2, at(11, "ten everyday") + 2.0, -6)],
    cues=FULL_CUES,
)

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
music *= 10 ** ((-11 * np.clip(duck, 0, 1)) / 20)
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
if np.any(hum): hum = gain_to(hum, -52)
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
