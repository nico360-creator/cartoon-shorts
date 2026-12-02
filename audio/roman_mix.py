# Sound for "The Concrete That Heals Itself" (Roman harbours): synthesized SFX timed to src/videos/roman/story.ts + an original
# score (the bouncy day section from the Hibbing mix in new keys, a quieter pluck bed for the explanation, a warm pad
# + glock for the golden end), ducked under the voice. Standard mix: music +3 dB (bed ~-10 LU under the voice),
# SFX -6 dB, voice unchanged. Master to -15 LUFS integrated, look-ahead limiter (~-1.2 dBFS), exactly TOTAL/30 s.
# Usage: python audio/roman_mix.py -> out/roman/audio/{mix,stem_*}.wav + audio-final/RomanShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "roman", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2090
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(2023)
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


def seq(parts):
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


def putt(r, d, rate=9, f=70):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = thud(r, f * r.uniform(0.9, 1.1), 0.09, 0.45) + bp(r.standard_normal(ns(0.09)), 300, 2000) * np.exp(-tt(0.09) / 0.015) * 0.3
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return fades(y, 0.05, 0.1)


def rumble(r, d, f=38, g=0.6):
    t = tt(d)
    y = lp(colored(len(t), r, 1.8), 160) * (0.6 + 0.4 * smooth_noise(len(t), r, 0.05))
    y += np.sin(2 * np.pi * f * t) * 0.4 * np.exp(-t / max(0.2, d * 0.6))
    return fades(y * g, 0.03, 0.25)


def scrape(r, d, lo=300, hi=2500, g=0.4):
    t = tt(d)
    y = bp(r.standard_normal(len(t)), lo, hi) * (0.5 + 0.5 * smooth_noise(len(t), r, 0.03))
    return fades(y * g, 0.05, 0.1)


def pop(r):
    t = tt(0.12)
    return fades(np.sin(2 * np.pi * (500 + 1400 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.03) * 0.5, 0.001, 0.03)


def boing(r, d=0.7, f0=180, f1=520):
    t = tt(d)
    f = f0 + (f1 - f0) * (1 - np.exp(-t / 0.08)) + 40 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / 0.3)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.35)
    return fades(y * 0.5, 0.005, 0.1)


def squelch(r, d=0.45):
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 250, 1600) * np.exp(-t / 0.09) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    y += np.sin(2 * np.pi * (140 - 60 * t / d) * t) * np.exp(-t / 0.08) * 0.6
    return fades(y * 0.7, 0.002, 0.08)


def drip(r):
    t = tt(0.09)
    f = r.uniform(900, 1500)
    return fades(np.sin(2 * np.pi * f * (1 + 2.5 * t) * t) * np.exp(-t / 0.018) * 0.45, 0.001, 0.02)


def drips(r, d, rate=5.0):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = drip(r)
        i = ns(k / rate + r.uniform(0, 0.1))
        y[i:i + len(c)] += c[: max(0, len(y) - i)]
    return y


def tick(r, d, rate=8.0):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = click(r, 3000 if k % 2 else 2400) * 0.5
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return y


def gull(r, d=0.5):
    t = tt(d)
    f = 1300 + 500 * np.sin(np.pi * t / d) - 300 * t / d
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return fades(bp(y * np.sin(np.pi * t / d) ** 0.5, 600, 4000) * 0.25, 0.02, 0.08)


def sparkle_chime(r):
    return glock(m2f(int(r.integers(84, 96))), 0.35, r, 0.8)


def sting(r, notes, gap=0.09, vel=0.6):
    return seq([(k * gap, glock(m2f(m), vel, r, 1.0)) for k, m in enumerate(notes)])


def debris(r, d=1.4, n=30):
    y = np.zeros(ns(d))
    for k in range(n):
        tm = (k / n) ** 1.6 * d * 0.9
        c = thud(r, r.uniform(150, 420), 0.15, r.uniform(0.2, 0.6))
        i = ns(tm)
        y[i:i + len(c)] += c[: len(y) - i]
    return y


def drum_roll(r, d, rate=12):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = snare(0.25 + 0.15 * (k % 2), r, 0.12, snappy=0.7)
        c = c.mean(0) if c.ndim > 1 else c
        i = ns(k / rate)
        y[i:i + len(c)] += c[: len(y) - i]
    return y


def march(r, t0, t1, rate=3.8, g=0.5, p=0.0):
    for k in range(int((t1 - t0) * rate)):
        ev("boots", t0 + k / rate + r.uniform(0, 0.01), sum(boot(r, 0.8) for _ in range(3)) * 0.4, g, p)



# ---------------------------------------------------------------- picture constants (mirrored from roman/story.ts)
POURED, SEA, STILL, OURS, CRUMBLE, FIFTY = 1.34, 2.9, 3.38, 4.46, 4.88, 5.4
SUNK, FILLED, LIME, RUBBLE, ASH = 8.24, 9.1, 9.58, 10.08, 10.48
ATTACKED, STORMS, SALT, TWOK = 12.02, 12.84, 13.34, 13.82
FELL, DIDNT = 15.98, 16.92
PLINY_T, STRONGER, KIDDING = 18.22, 19.62, 22.12
LUMPS, LIME2, SLOPPY = 23.94, 25.26, 26.76
Y2023, MIT, SECRET = 27.86, 29.2, 30.54
QUICK, HOT, WATER, LEAVES = 32.06, 33.16, 33.56, 34.02
TRICK, CRACK, SNEAKS, DISSOLVES, TURNSBACK, STONE, SHUT = 36.08, 36.7, 37.6, 38.3, 40.54, 41.3, 42.44
CRUST, KETTLE, BANDAGE = 43.82, 45.2, 46.86
TEAM, RAN, WEEKS, HEALED, LEAKING = 47.52, 49.24, 50.54, 51.52, 52.88
STRONGER2, DAYONE, STEEL, RUST, SWELL, CRACKIT, WITHIN = 54.98, 55.7, 57.34, 58.8, 59.36, 59.82, 60.44
RECIPE, FIXES, MISTAKE, SECRETEND = 63.06, 64.74, 67.16, 67.92
SHOT_A = [0, 96, 132, 186, 336, 466, 525, 640, 690, 826, 935, 1068, 1290, 1370, 1422, 1600, 1680, 1836, 1975]
CUTS = [fr(f) for f in [776]] + [fr(f) for f in SHOT_A[1:]]
FLASH = fr(186)
SEA_SHOTS = [(0, 186), (186, 640), (640, 690), (1600, 1680), (1975, TOTAL)]


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)


# ---------------------------------------------------------------- beds
for a, b in SEA_SHOTS:
    ev("sea bed", fr(a), bed(water_bed(fr(b) - fr(a), R, 0.8), fr(a), fr(b)), 0.45)
ev("gulls", 0.6, gull(R), 0.35, 0.4)
ev("gulls", 6.8, gull(R, 0.45), 0.3, -0.3)
ev("birds", fr(690), bed(bird_chirps(fr(1600) - fr(690), R, 0.3), fr(690), fr(1600)), 0.25)
ev("birds 2", fr(1680), bed(bird_chirps(fr(1975) - fr(1680), R, 0.3), fr(1680), fr(1975)), 0.25)

# ---------------------------------------------------------------- 1-3 hook
for k in range(5):
    ev("concrete pour", 0.1 + k * 0.6, bubbles(0.6, R, 14, 150, 700), 0.5, -0.2)
ev("pour slap", POURED, squelch(R, 0.5), 0.6)
ev("box splash", SEA - 0.2, splash_big(R) * 0.5, 0.5)
ev("still sting", STILL - 0.05, sting(R, [76, 79, 84], 0.09), 0.55)
ev("crack groan", CRUMBLE - 0.1, creak(0.7, R, 40, 70) * 0.8, 0.8, 0.3)
for k in range(3):
    ev("chunk fall", CRUMBLE + 0.45 + k * 0.12, thud(R, 70 + 10 * k, 0.5, 1.0), 0.8, 0.3)
    ev("chunk splash", CRUMBLE + 0.55 + k * 0.12, splash_big(R) * 0.5, 0.55, 0.3)
board_pop(FIFTY - 0.1, 72)
ev("sad trombone", FIFTY + 0.2, brass(m2f(46), 0.6, 0.45, R, "tuba", fall=-4.0), 0.4)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)

# ---------------------------------------------------------------- 4 building
for k in range(10):
    ev("hammers", 6.3 + k * 0.38 + R.uniform(0, 0.08), hammer_hit(R, 0.5), 0.3, R.uniform(-0.5, 0.5))
ev("box lower creak", SUNK - 0.4, creak(1.0, R, 90, 60) * 0.5, 0.5)
ev("box splash", SUNK + 0.45, splash_big(R), 0.8)
for t0, m in [(LIME, 76), (RUBBLE, 79), (ASH, 83)]:
    board_pop(t0 - 0.05, m)
    ev("heap pour", t0 + 0.1, scrape(R, 0.5, 400, 3000, 0.4), 0.4)

# ---------------------------------------------------------------- 5 storm
ev("storm wind", fr(336), bed(breeze(fr(466) - fr(336), R, 1.6), fr(336), fr(466)), 0.7)
ev("rain", fr(336), bed(lp(colored(ns(fr(466) - fr(336)), R, 0.3), 6000) * 0.25, fr(336), fr(466)), 0.6)
ev("thunder", STORMS - 0.05, rumble(R, 2.0, 30, 1.2), 1.0)
for k in range(7):
    t0 = ATTACKED - 0.2 + k * 0.6
    ev("wave crash", t0, splash_big(R), 0.6, R.uniform(-0.5, 0.5))
board_pop(SALT - 0.05, 74)
ev("years tick", TWOK - 0.05, tick(R, 1.5, 14), 0.4)
ev("years ding", TWOK + 1.45, glock(m2f(84), 0.6, R, 1.2), 0.5)

# ---------------------------------------------------------------- 6 empire falls
ev("temple groan", FELL - 0.2, creak(0.8, R, 35, 60), 0.9)
ev("temple crash", FELL + 0.4, thud(R, 45, 1.0, 1.5), 1.0)
ev("temple debris", FELL + 0.42, debris(R, 1.3, 30), 0.8)
ev("didnt sting", DIDNT - 0.05, sting(R, [72, 76, 79, 84], 0.08), 0.6)

# ---------------------------------------------------------------- 7-8 Pliny
ev("crowd", fr(525), widen(sum(babble(fr(640) - fr(525), R, R.uniform(110, 200), R.uniform(0.95, 1.1)) for _ in range(3)) * 0.16, R, 12, 1.0), 0.3)
board_pop(PLINY_T - 0.05, 77)
ev("brag fanfare", STRONGER - 0.07, brass(m2f(60), 0.5, 0.65, R, "horn"), 0.5)
board_pop(STRONGER - 0.07, 84)
for k in range(5):
    ev("sparkle", 21.4 + k * 0.2, sparkle_chime(R), 0.35, R.uniform(-0.5, 0.5))
board_pop(KIDDING - 0.1, 81)

# ---------------------------------------------------------------- 9-10 lab
ev("magnify whoosh", 23.4, whoosh(0.3, R, 0.4, 600, 2600), 0.35)
ev("lumps ding", LUMPS, sting(R, [84, 88], 0.08), 0.5)
board_pop(LIME2 - 0.05, 79)
board_pop(SLOPPY - 0.08, 70)
ev("hmm", SLOPPY + 0.2, oof(R, "oh", 150, 1.0), 0.3)
board_pop(Y2023 - 0.05, 76)
board_pop(MIT - 0.05, 79)
board_pop(SECRET - 0.08, 84)
ev("secret cheer", SECRET, hurrah(R, 190, 1.0) * 0.6, 0.4)

# ---------------------------------------------------------------- 11 hot mixing
ev("sack pour", QUICK, scrape(R, 0.8, 300, 2500, 0.4), 0.5, -0.3)
ev("water pour", WATER - 0.2, bubbles(0.9, R, 30, 400, 2000), 0.5, 0.3)
ev("HISS", HOT - 0.05, fades(hp(R.standard_normal(ns(2.2)), 2500) * np.exp(-tt(2.2) / 1.2) * 0.5, 0.02, 0.3), 0.8)
board_pop(HOT - 0.07, 86)
ev("ouch", HOT + 0.1, oof(R, "oof", 220, 1.0), 0.4, 0.3)
board_pop(LEAVES + 0.5, 79)

# ---------------------------------------------------------------- 12-14 the crack
board_pop(TRICK - 0.1, 76)
ev("CRACK", CRACK - 0.02, wood_crack(R), 0.9)
ev("crack thud", CRACK, thud(R, 70, 0.4, 0.8), 0.6)
ev("trickle", SNEAKS - 0.2, drips(R, DISSOLVES + 1.6 - SNEAKS, 7), 0.55)
ev("dissolve fizz", DISSOLVES, bubbles(1.6, R, 25, 1500, 5000), 0.4)
ev("crystal grow", TURNSBACK, seq([(k * 0.22, glock(m2f(72 + 2 * k), 0.4, R, 0.6)) for k in range(8)]), 0.5)
board_pop(STONE - 0.05, 81)
ev("SEALED", SHUT - 0.05, sting(R, [79, 84, 88], 0.08), 0.6)
ev("kettle boil", fr(1290), bubbles(fr(1370) - fr(1290), R, 20, 300, 1500), 0.35)
ev("crust ding", CRUST, sparkle_chime(R), 0.45)
board_pop(KETTLE - 0.08, 77)
ev("bandage slap", BANDAGE - 0.05, seq([(0, thud(R, 200, 0.15, 0.8)), (0.02, pop(R))]), 0.7)

# ---------------------------------------------------------------- 15 the test
ev("test drips", RAN - 0.1, drips(R, fr(1600) - RAN, 6), 0.5)
ev("lab hum", fr(1422), lp(colored(ns(fr(1600) - fr(1422)), R, 1.0), 300) * 0.1, 0.4)
board_pop(WEEKS - 0.08, 76)
ev("calendar ticks", WEEKS, tick(R, 0.9, 12), 0.35)
board_pop(HEALED - 0.05, 84)
ev("healed cheer", HEALED + 0.05, hurrah(R, 200, 1.0) * 0.5, 0.35, -0.3)
board_pop(LEAKING - 0.08, 70, 0.3)
ev("leak groan", LEAKING + 0.1, oof(R, "oh", 170, 1.0), 0.35, 0.3)

# ---------------------------------------------------------------- 16-17 modern
ev("day one sparkle", STRONGER2, sparkle_chime(R), 0.45)
board_pop(DAYONE - 0.1, 79)
board_pop(STEEL - 0.05, 74)
board_pop(RUST - 0.05, 70)
ev("rust creak", RUST, creak(0.6, R, 60, 40) * 0.5, 0.5)
board_pop(SWELL - 0.05, 72)
ev("swell groan", SWELL, creak(0.5, R, 40, 30) * 0.7, 0.6)
ev("CRACK 2", CRACKIT - 0.02, wood_crack(R), 0.9)
ev("chunk drop", WITHIN + 0.3, thud(R, 60, 0.6, 1.2), 0.9)
ev("chunk debris", WITHIN + 0.32, debris(R, 0.8, 12), 0.6)

# ---------------------------------------------------------------- 18 copy + 19 end
board_pop(RECIPE - 0.07, 77)
board_pop(FIXES - 0.07, 84)
ev("fix sparkle", FIXES + 0.1, sparkle_chime(R), 0.4)
for k in range(3):
    ev("end sparkle", MISTAKE - 0.1 + k * 0.4, sparkle_chime(R), 0.35, R.uniform(-0.4, 0.4))
ev("end gull", 66.6, gull(R), 0.3, 0.3)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.22, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original)
mus = np.zeros((2, N))


def day_section(t0, t1, vel=0.65, tune=True, transpose=0, bpm=120, minor=False):
    beat = 60 / bpm
    PROG = [(45, [57, 60, 64]), (40, [56, 59, 64]), (45, [57, 60, 64]), (38, [57, 62, 65])] if minor else [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    TUNE = [76, 74, 72, 74, 76, 79, 76, None, 77, 76, 74, 72, 71, 72, 74, None] if not minor else [69, 71, 72, 74, 76, 74, 72, None, 71, 72, 69, 68, 69, None, None, None]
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


day_section(0.0, 6.1, 0.62)
day_section(6.2, 11.1, 0.6, transpose=2)
day_section(11.2, 15.5, 0.6, tune=True, minor=True, bpm=126)
place(mus, st(timpani(m2f(33), 0.9, R, 1.8)), FELL + 0.4, 0.45)
place(mus, st(cymbal(0.5, R, 1.4)), FELL + 0.4, 0.2)
day_section(15.6, 23.0, 0.58, transpose=5)
day_section(23.05, 31.1, 0.45, tune=False, transpose=-3, bpm=110)
day_section(31.2, 35.6, 0.55, bpm=126)
day_section(35.7, 47.3, 0.42, tune=False, transpose=-3, bpm=104)
day_section(47.4, 53.3, 0.55, transpose=2, bpm=116)
day_section(53.4, 56.1, 0.55)
day_section(56.2, 61.2, 0.5, tune=False, minor=True)
day_section(61.3, 65.7, 0.58, transpose=5)
for k, ch in enumerate([[48, 55, 64, 67], [41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 72]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.1, 0.5, R, att=0.3, rel=0.8)), 65.8 + k * 0.8, 0.45)
for k, m in enumerate([72, 76, 79, 84]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), SECRETEND + k * 0.14, 0.22)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "roman", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "roman", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "RomanShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Concrete That Heals Itself sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
