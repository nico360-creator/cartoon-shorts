# Sound for "The Town That Moved" (Hibbing 1919): synthesized SFX timed to src/videos/hibbing/story.ts + an original
# score (the bouncy oom-pah in C for the day shots, a lighter pluck variant for the explanation, a warm pad + glock
# for the golden end), ducked under the voice. Standard mix: music +3 dB (bed ~-10 LU under the voice), SFX -6 dB,
# voice unchanged. Master to -15 LUFS integrated, look-ahead limiter (~-1.2 dBFS), exactly TOTAL/30 s, 48 kHz stereo.
# Usage: python audio/hibbing_mix.py -> out/hibbing/audio/{mix,stem_*}.wav + audio-final/HibbingShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle, vibes
from sfx_gen import whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, timber_tear, breeze, hurrah

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "hibbing", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 1935
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

# ---- picture constants (mirrored from story.ts) ----
HOTEL_T, SOMETHING, UNDER, PAY = 7.44, 9.08, 11.9, 13.66
JACK, SLIDE, ROLL = 15.1, 16.2, 17.22
HORSES, TRACTOR, CRAWLER = 19.08, 19.92, 21.08
KIDS, SAW, SPLIT = 23.98, 28.16, 28.9
SLIP, CRASH, FIREWOOD = 34.02, 34.45, 35.66
SCRAPE, ROLLERS = 37.96, 40.04
BREAK, DRAGGING = 44.2, 44.8
LOGOUT, CARRY, FRONT = 46.44, 46.75, 48.6
SWALLOW, NOSALE, DROVE, CENTS, GREY, LAST = 50.78, 55.62, 56.54, 57.76, 59.78, 62.18
SHOT_A = [0, 138, 244, 394, 446, 570, 664, 796, 896, 1080, 1252, 1365, 1478, 1590, 1790]
CUTS = [fr(f) for f in [297, 512, 597, 632, 966, 1197, 1512, 1697]] + [fr(f) for f in SHOT_A[1:]]
FLASH = fr(138)

R = rng(1919)
sfx = np.zeros((2, N))
events = []


def ev(name, t, x, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(sfx, pan(x, p) if x.ndim == 1 else x, t, g)
    events.append((t, name))


def bed(x, a, b, fade=0.3):
    x = np.asarray(x, float)
    if x.ndim == 1:
        x = st(x)
    n = min(x.shape[1], ns(b - a))
    x = x[:, :n].copy()
    k = min(ns(fade), n // 2)
    x[:, :k] *= np.linspace(0, 1, k)
    x[:, n - k:] *= np.linspace(1, 0, k)
    return x


# ---------------------------------------------------------------- sound makers
def seq(parts):
    """sum mono sounds at offsets [(t, x), ...]"""
    n = max(ns(t) + len(x) for t, x in parts)
    y = np.zeros(n)
    for t, x in parts:
        y[ns(t):ns(t) + len(x)] += x
    return y


def thud(r, f=90, dur=0.35, g=1.0):
    t = tt(dur)
    body = np.sin(2 * np.pi * f * t * (1 - 0.25 * t / dur)) * np.exp(-t / 0.08)
    knock = modal(dur, [(f * 2, 1.0, 0.05), (f * 4.6, 0.7, 0.04), (f * 8.3, 0.5, 0.03), (f * 14, 0.3, 0.02)], r) * 0.5
    return fades((body + knock[: len(t)] + lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.02) * 0.6) * g, 0.001, 0.05)


def clank(r, f=420, g=1.0):
    return fades(modal(0.8, [(f, 1.0, 0.35), (f * 2.76, 0.7, 0.2), (f * 5.4, 0.4, 0.1), (f * 8.9, 0.25, 0.06)], r) * g, 0.0005, 0.1) * 0.5


def click(r, f=2200):
    return modal(0.08, [(f, 1.0, 0.02), (f * 1.9, 0.5, 0.015)], r)


def clop(r):
    """a hoof on packed dirt: hollow knock"""
    return thud(r, r.uniform(240, 300), 0.12, 0.5) * 0.7


def rumble(r, d, f=45, rough=0.5):
    """logs rolling on wooden rails: a low uneven rumble with small knocks"""
    t = tt(d)
    y = lp(colored(len(t), r, 1.6), 220) * (0.7 + 0.3 * smooth_noise(len(t), r, 0.08))
    y += np.sin(2 * np.pi * f * t) * 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t))
    for k in range(int(d * 5 * rough)):
        i = r.integers(0, max(1, len(t) - ns(0.12)))
        kk = thud(r, r.uniform(120, 200), 0.12, 0.25)
        y[i:i + len(kk)] += kk
    return fades(y * 0.5, 0.15, 0.3)


def ratchet(r, d, rate=14):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = click(r, r.uniform(1800, 2400)) * 0.5
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return y


def putt(r, d, rate=9, f=70):
    """small engine: periodic low pops"""
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = thud(r, f * r.uniform(0.9, 1.1), 0.09, 0.45) + bp(r.standard_normal(ns(0.09)), 300, 2000) * np.exp(-tt(0.09) / 0.015) * 0.3
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return fades(y, 0.05, 0.1)


def chuff(r, d, rate=2.6):
    """steam crawler: chuffs of filtered noise + a whistle"""
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = bp(r.standard_normal(ns(0.3)), 300, 3000) * np.exp(-tt(0.3) / 0.07) * 0.7
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return fades(y, 0.05, 0.1)


def steam_whistle(r, d=0.9):
    t = tt(d)
    y = sum(np.sin(2 * np.pi * f * t * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))) for f in [740, 880, 1110]) / 3
    y += bp(r.standard_normal(len(t)), 600, 3000) * 0.25
    return fades(y * 0.35, 0.05, 0.15)


def saw_stroke(r, d=0.25, f0=1600):
    t = tt(d)
    teeth = (np.sin(2 * np.pi * 70 * t) > 0.3).astype(float)
    y = bp(r.standard_normal(len(t)), f0, f0 * 3.5) * (0.4 + 0.6 * teeth) * np.sin(np.pi * t / d)
    return fades(y * 0.45, 0.01, 0.03)


def scrape(r, d, lo=300, hi=2500, g=0.4):
    t = tt(d)
    y = bp(r.standard_normal(len(t)), lo, hi) * (0.5 + 0.5 * smooth_noise(len(t), r, 0.03))
    return fades(y * g, 0.05, 0.1)


def horn(r, f0=330, f1=220, d=0.8):
    """ah-OO-ga: a nasal saw sweeping up then down"""
    t = tt(d)
    f = np.where(t < d * 0.4, f0 * (0.75 + 0.25 * t / (d * 0.4)), f1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k for k in range(1, 9))
    return fades(bp(y, 300, 3000) * 0.3, 0.02, 0.1)


def bus_horn(r, d=0.7):
    t = tt(d)
    y = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * t) for f in [311, 392])
    return fades(lp(y, 2500) * 0.12, 0.02, 0.1)


def coin(r, f=2600):
    return fades(modal(0.6, [(f, 1.0, 0.25), (f * 2.3, 0.6, 0.15), (f * 3.9, 0.3, 0.08)], r), 0.0005, 0.1) * 0.4


def sparkle_chime(r):
    return glock(m2f(int(r.integers(84, 96))), 0.35, r, 0.8)


def debris(r, d=1.4, n=30):
    y = np.zeros(ns(d))
    for k in range(n):
        tm = (k / n) ** 1.6 * d * 0.9
        c = thud(r, r.uniform(150, 420), 0.15, r.uniform(0.2, 0.6))
        i = ns(tm)
        y[i:i + len(c)] += c[: len(y) - i]
    return y


# ---------------------------------------------------------------- beds
ev("birds", 0.0, bed(bird_chirps(fr(1790), R, 0.5), 0.0, fr(1790)), 0.4)
ev("breeze", 0.0, bed(breeze(DUR, R, 0.6), 0.0, DUR, 1.0), 0.35)
ev("street chatter", fr(138), widen(sum(babble(fr(244) - fr(138), R, R.uniform(110, 200), R.uniform(0.95, 1.1)) for _ in range(4)) * 0.22, R, 12, 1.0), 0.35)
for k in range(20):
    ev("boardwalk steps", fr(140) + k * 0.17, stroll_step(R, 0.4), 0.3, R.uniform(-0.6, 0.6))

# ---------------------------------------------------------------- the hook: a house rolling behind horses
ev("logs rolling", 0.0, rumble(R, fr(138)), 0.9, -0.1)
for k in range(int(4.6 * 2.6)):
    ev("hooves", 0.1 + k / 2.6 + R.uniform(0, 0.03), clop(R), 0.5, 0.4)
ev("house creak", 1.6, creak(0.8, R, 90, 140) * 0.5, 0.5, -0.3)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)
ev("hotel sting", HOTEL_T, glock(m2f(79), 0.6, R, 1.2), 0.45, 0.3)

# ---------------------------------------------------------------- the ore
ev("something sting", SOMETHING - 0.03, seq([(0, glock(m2f(84), 0.6, R, 1.2)), (0.1, glock(m2f(88), 0.5, R, 1.0))]), 0.6)
for k in range(9):
    ev("ore sparkle", fr(300) + k * 0.36 + R.uniform(0, 0.1), sparkle_chime(R), 0.35, R.uniform(-0.5, 0.5))
ev("under sting", UNDER, timpani(m2f(38), 0.6, R, 1.4), 0.6)
ev("coin sack jingle", PAY - 0.05, seq([(0.04 * k, coin(R, R.uniform(2200, 3200))) for k in range(5)]) * 0.6, 0.6, -0.2)

# ---------------------------------------------------------------- jack, logs, roll
ev("jack ratchet", JACK - 0.15, ratchet(R, 0.75), 0.6, -0.4)
ev("house lift creak", JACK, creak(0.6, R, 70, 110) * 0.6, 0.7)
ev("logs slide", SLIDE, scrape(R, 0.5, 200, 1500, 0.35), 0.6, 0.2)
ev("logs thunk", SLIDE + 0.5, thud(R, 140, 0.3, 0.9), 0.7)
ev("roll start", ROLL, rumble(R, fr(570) - ROLL), 0.9)
ev("horses clop", ROLL, seq([(k / 2.6, clop(R)) for k in range(4)]), 0.5, 0.4)

# ---------------------------------------------------------------- horses, tractor, steam crawler
for k in range(int((fr(597) - fr(570)) * 2.6)):
    ev("hooves", fr(570) + k / 2.6, clop(R), 0.7, R.uniform(-0.2, 0.2))
ev("horse snort", HORSES + 0.35, bp(R.standard_normal(ns(0.35)), 300, 2500) * np.exp(-tt(0.35) / 0.1) * 0.4, 0.6, 0.2)
ev("tractor putt", fr(597), putt(R, fr(632) - fr(597)), 0.8)
ev("crawler chuff", fr(632), chuff(R, fr(664) - fr(632)), 0.8)
ev("steam whistle", CRAWLER + 0.2, steam_whistle(R), 0.6, 0.3)

# ---------------------------------------------------------------- kids ride along
ev("house creep", fr(664), rumble(R, fr(796) - fr(664), rough=0.3), 0.6)
ev("kid laugh", KIDS + 0.05, hurrah(R, 300, 1.3, kid=True), 0.5, -0.3)
ev("kid laugh 2", KIDS + 0.35, hurrah(R, 340, 1.35, kid=True), 0.45, -0.2)

# ---------------------------------------------------------------- sawn in half
for k in range(int((SPLIT - 0.2 - fr(796)) / 0.26)):
    ev("saw stroke", fr(796) + 0.1 + k * 0.26, saw_stroke(R, 0.24, 1400 + 300 * (k % 2)), 0.6, 0.1 * (k % 2 * 2 - 1))
ev("split crack", SPLIT - 0.08, wood_crack(R), 0.9)
ev("halves part", SPLIT, rumble(R, 1.0, rough=0.4), 0.7)
ev("crowd whoa", SPLIT + 0.1, oof(R, "oh", 220, 1.0), 0.5, 0.3)

# ---------------------------------------------------------------- made it / the hotel
ev("queue rumble", fr(896), rumble(R, fr(966) - fr(896), rough=0.6) * 0.6, 0.6)
ev("tiny cheer", 30.6, hurrah(R, 180, 1.0) * 0.6, 0.35, 0.2)
ev("hotel creak", SLIP - 0.25, creak(0.5, R, 80, 120) * 0.7, 0.8)
ev("timber tear", SLIP, timber_tear(R, 0.45), 0.9)
ev("tip whoosh", SLIP + 0.1, whoosh(0.35, R, 0.6, 200, 1200), 0.6, 0.3)
ev("CRASH", CRASH, thud(R, 70, 0.6, 1.4), 1.2)
ev("debris", CRASH + 0.02, debris(R), 0.9, 0.2)
ev("last plank", FIREWOOD - 0.1, thud(R, 380, 0.15, 0.6), 0.6, 0.3)
ev("plank clatter", FIREWOOD + 0.08, thud(R, 520, 0.12, 0.4), 0.5, 0.35)

# ---------------------------------------------------------------- drag vs rollers
ev("crate drag", fr(1080), scrape(R, fr(1197) - fr(1080), 200, 1800, 0.5), 0.8)
for k in range(5):
    ev("strain grunt", 36.3 + k * 0.75, oof(R, "oof", 140, 0.9) * 0.6, 0.35, 0.2)
ev("rollers glide", fr(1197), rumble(R, fr(1252) - fr(1197), f=60, rough=0.2) * 0.8, 0.7)
ev("glide whoosh", ROLLERS, whoosh(0.5, R, 0.4, 400, 2000), 0.5, 0.3)

# ---------------------------------------------------------------- the suitcase
ev("wheels", fr(1252), lp(colored(ns(BREAK - fr(1252)), R, 1.0), 1200) * 0.25, 0.6)
for k in range(int((BREAK - fr(1252)) * 1.9 * 2)):
    ev("steps", fr(1252) + k / 3.8, stroll_step(R, 0.5), 0.4)
ev("wheel ping", BREAK, clink(R, 2400, 0.3), 0.8)
for k, d in enumerate([0.25, 0.42, 0.55]):
    ev("wheel bounce", BREAK + d, clink(R, 1800 - 200 * k, 0.1), 0.4 - 0.1 * k, -0.4)
ev("case drag", DRAGGING - 0.3, scrape(R, fr(1365) - DRAGGING + 0.3, 800, 5000, 0.5), 0.7)

# ---------------------------------------------------------------- the log carried round
ev("house roll", fr(1365), rumble(R, fr(1478) - fr(1365), rough=0.3) * 0.7, 0.6)
ev("log out", LOGOUT, thud(R, 160, 0.25, 0.6), 0.6, -0.4)
ev("lift grunt", CARRY + 0.05, oof(R, "oof", 150, 1.0), 0.5, -0.3)
for k in range(9):
    ev("running steps", CARRY + 0.2 + k * 0.19, stroll_step(R, 0.6), 0.45, -0.3 + 0.07 * k)
ev("log drop", FRONT, thud(R, 150, 0.3, 1.0), 0.8, 0.3)

# ---------------------------------------------------------------- the old site, the pit
ev("shovel chuff", fr(1478), chuff(R, fr(1512) - fr(1478), 2.0), 0.6)
ev("shovel clank", fr(1490), clank(R, 380, 0.8), 0.6, 0.3)
ev("swallow rumble", SWALLOW - 0.1, thud(R, 45, 1.2, 1.2), 0.9)
ev("pit wind", fr(1512), bed(breeze(fr(1590) - fr(1512), R, 1.2, bright=600), 0, fr(1590) - fr(1512)), 0.6)

# ---------------------------------------------------------------- 1914: the car
ev("street murmur", fr(1590), widen(sum(babble(fr(1697) - fr(1590), R, R.uniform(110, 190), R.uniform(0.95, 1.1)) for _ in range(3)) * 0.18, R, 12, 1.0), 0.3)
ev("sad trombone-ish", NOSALE + 0.05, brass(m2f(50), 0.6, 0.5, R, "tuba", fall=-4.0), 0.4)
ev("ahooga", DROVE - 0.1, horn(R), 0.8, 0.2)
ev("engine", fr(1697), putt(R, fr(1790) - fr(1697), 11, 80), 0.8)
ev("fare coin", CENTS, coin(R, 2900), 0.8, 0.2)
ev("fare coin 2", CENTS + 0.12, coin(R, 3300), 0.6, 0.2)

# ---------------------------------------------------------------- golden: Greyhound
ev("bus horn", GREY - 0.05, bus_horn(R), 0.8, -0.2)
ev("bus pass", GREY + 0.3, whoosh(1.4, R, 0.5, 150, 1200, 1.0, 0.4), 0.8)
ev("bus engine", fr(1790), lp(colored(ns(DUR - fr(1790)), R, 1.5), 300) * np.linspace(1, 0.2, ns(DUR - fr(1790))) * 0.3, 0.6)
ev("last hooves", 60.6, seq([(k / 2.6, clop(R)) for k in range(7)]) * 0.6, 0.4, 0.3)

for c in CUTS:
    if abs(c - CRASH) < 0.4:
        continue
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.22, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original)
mus = np.zeros((2, N))


def day_section(t0, t1, vel=0.65, tune=True, transpose=0, bpm=118):
    beat = 60 / bpm
    PROG = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    TUNE = [72, 74, 76, 79, 76, 74, 72, None, 74, 76, 77, 81, 79, 76, 74, None]
    for b in range(int((t1 - t0) / beat)):
        tm = t0 + b * beat
        bar, pos = divmod(b, 4)
        root, chord = PROG[bar % 4]
        if pos in (0, 2):
            place(mus, pan(brass(m2f(root + transpose + (7 if pos == 2 else 0)), beat * 0.8, vel, R, "tuba"), -0.15), tm, 0.55)
        else:
            for m in chord:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.5, R, 0.4), 0.25), tm + R.uniform(0, 0.008), 0.25)
            place(mus, pan(snare(vel * 0.3, R, 0.16, snappy=0.6), 0.1), tm, 0.2)
        if tune:
            for h in range(2):
                m = TUNE[(b * 2 + h) % len(TUNE)]
                if m is not None:
                    place(mus, pan(glock(m2f(m + transpose), vel * 0.5, R, 0.9), 0.35), tm + h * beat / 2, 0.2)


day_section(0.0, 4.55, 0.65)
day_section(4.65, 14.8, 0.6, tune=True)
day_section(14.9, 26.4, 0.62, tune=True, transpose=2)
day_section(26.5, 33.9, 0.55, tune=False, transpose=2)
place(mus, st(timpani(m2f(36), 0.9, R, 1.8)), CRASH, 0.45)
place(mus, st(cymbal(0.5, R, 1.4)), CRASH, 0.2)
day_section(36.0, 49.0, 0.5, tune=False, transpose=-3, bpm=112)
place(mus, st(timpani(m2f(33), 0.8, R, 2.0)), SWALLOW, 0.4)
day_section(53.0, 59.6, 0.55, tune=True, transpose=5)
for k, ch in enumerate([[48, 55, 64, 67], [41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 72]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.3, 0.5, R, att=0.35, rel=0.8)), 59.75 + k * 0.95, 0.45)
for k, m in enumerate([72, 76, 79, 84]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), LAST - 0.1 + k * 0.16, 0.22)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "hibbing", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "hibbing", "voice", "words.json"), encoding="utf-8"))
speak = np.zeros(N)
for w in words:
    speak[ns(w["s"]):ns(w["e"] + 0.12)] = 1
speak = np.convolve(speak, np.hanning(ns(0.15)) / np.hanning(ns(0.15)).sum(), "same")

voice = norm_to(voice, -16.0, "integrated")
LV = integrated(voice)
music = norm_to(mus, LV - 10.0, "integrated")
music *= dbg(-3.0 * speak)
sfxs = norm_to(sfx, LV - 6.0, "integrated")
mix = voice + music + sfxs
mix = norm_to(mix, -15.0, "integrated")


def limit(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    up = signal.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(0).reshape(-1, 4).max(1)[: x.shape[1]]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    L = ns(look)
    g = np.lib.stride_tricks.sliding_window_view(np.pad(need, (0, L), constant_values=1), L + 1).min(1)
    a = np.exp(-1 / (rel * SR))
    out = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else a * cur + (1 - a) * g[i]
        out[i] = cur
    return x * out


mix = limit(mix)
mix[:, -ns(0.4):] *= np.linspace(1, 0, ns(0.4))
assert mix.shape[1] == N
write_wav(os.path.join(OUT, "mix.wav"), mix)
for name, x in [("voice", voice), ("music", music), ("sfx", sfxs)]:
    write_wav(os.path.join(OUT, f"stem_{name}.wav"), x)
os.makedirs(os.path.join(ROOT, "audio-final"), exist_ok=True)
write_wav(os.path.join(ROOT, "audio-final", "HibbingShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Town That Moved sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
