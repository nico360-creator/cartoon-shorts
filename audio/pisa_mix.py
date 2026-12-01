# Sound for "The Tower That Refused to Fall" (Pisa): synthesized SFX timed to src/videos/pisa/story.ts + an original
# score (the bouncy day section from the Hibbing mix in new keys, a quieter pluck bed for the explanation, a warm pad
# + glock for the golden end), ducked under the voice. Standard mix: music +3 dB (bed ~-10 LU under the voice),
# SFX -6 dB, voice unchanged. Master to -15 LUFS integrated, look-ahead limiter (~-1.2 dBFS), exactly TOTAL/30 s.
# Usage: python audio/pisa_mix.py -> out/pisa/audio/{mix,stem_*}.wav + audio-final/PisaShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "pisa", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2085
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

# ---- picture constants (mirrored from story.ts) ----
FALLING, WAR0 = 1.58, 3.82
Y1173, FANCY = 4.88, 7.76
NOTICED, LEANING = 11.3, 12.86
CLAY, DEEP = 15.2, 16.96
KEPT, TOPPLED = 18.26, 20.1
CRASH = TOPPLED + 0.07
GENOA, LUCCA, FLORENCE = 22.52, 23.34, 24.06
PUTDOWN, NOBODY, HUNDRED = 25.32, 26.52, 28.0
SPONGE, PRESS, SQUISH = 30.72, 31.38, 32.6
HEAVY, SQUEEZE, FIRM = 33.88, 35.6, 37.08
TAKE, BANANA = 39.66, 44.3
Y1934, MUSSO, PUMP = 45.02, 46.3, 47.62
LUCKY, CONFIDENT, MORE = 49.64, 50.26, 51.78
Y1990, SHUT = 53.14, 54.22
PILED, TONS, SUCKED, PULLING, CM45 = 55.12, 55.98, 57.52, 58.76, 59.28
QUAKE_T = [63.0 - 0.1, 64.22, 64.72, 65.14, 65.74]
SHOT_A = [0, 144, 302, 405, 534, 624, 746, 866, 996, 1130, 1212, 1345, 1478, 1585, 1640, 1810, 1990]
CUTS = [fr(f) for f in [112, 366, 1530, 1740]] + [fr(f) for f in SHOT_A[1:]]
FLASH = fr(144)

R = rng(1173)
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


# ---------------------------------------------------------------- beds
ev("birds", 0.0, bed(bird_chirps(fr(1990), R, 0.45), 0.0, fr(1990)), 0.35)
ev("breeze", 0.0, bed(breeze(DUR, R, 0.6), 0.0, DUR, 1.0), 0.3)

# ---------------------------------------------------------------- 1 hook
for k in range(6):
    ev("hammer", 0.15 + k * 0.24, hammer_hit(R, 0.6), 0.45, 0.2 * (k % 2 * 2 - 1))
ev("tower groan", FALLING - 0.35, creak(1.3, R, 40, 70) * 0.8, 0.9)
ev("whoa", FALLING + 0.05, whoa(R, 180), 0.5, 0.2)
ev("whoa 2", FALLING + 0.2, oof(R, "oh", 230, 1.1), 0.4, -0.2)
ev("war drum", fr(112) - 0.05, drum_roll(R, 0.6), 0.5)
march(R, fr(112), 4.8, g=0.45)
ev("war horn", WAR0, brass(m2f(55), 0.7, 0.7, R, "horn"), 0.5, 0.2)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)

# ---------------------------------------------------------------- 2 1173
ev("crowd", fr(144), widen(sum(babble(fr(302) - fr(144), R, R.uniform(110, 210), R.uniform(0.95, 1.1)) for _ in range(5)) * 0.2, R, 12, 1.0), 0.35)
ev("1173 board", Y1173 + 0.05, seq([(0, pop(R)), (0.02, glock(m2f(79), 0.6, R, 1.0))]), 0.5, -0.3)
for k in range(10):
    ev("hammers", 5.3 + k * 0.42 + R.uniform(0, 0.08), hammer_hit(R, 0.5), 0.3, R.uniform(-0.5, 0.5))
ev("fancy cheer", FANCY - 0.05, hurrah(R, 190, 1.0), 0.45)
for k in range(5):
    ev("sparkle", FANCY + k * 0.22, sparkle_chime(R), 0.35, R.uniform(-0.5, 0.5))

# ---------------------------------------------------------------- 3 plumb / leaning
for k in range(3):
    ev("hammer top", fr(302) + 0.1 + k * 0.3, hammer_hit(R, 0.5), 0.35, 0.3)
ev("noticed sting", NOTICED - 0.03, sting(R, [84, 80], 0.12), 0.55)
ev("lean groan", LEANING - 0.3, creak(0.9, R, 35, 60) * 0.9, 0.9)
ev("lean thud", LEANING, thud(R, 55, 0.6, 1.2), 0.9)
ev("gasp", LEANING + 0.12, oof(R, "oh", 260, 1.1), 0.4, 0.2)

# ---------------------------------------------------------------- 4 clay
ev("wet ground", fr(405), bubbles(fr(534) - fr(405), R, 7, 200, 900), 0.35)
ev("drips", fr(405), drips(R, fr(534) - fr(405), 4), 0.4, -0.3)
ev("clay board", CLAY - 0.05, pop(R), 0.5, -0.3)
ev("sink squelch", CLAY + 0.4, squelch(R, 0.6), 0.6)
ev("3m board", DEEP - 0.1, seq([(0, pop(R)), (0.02, glock(m2f(76), 0.5, R, 0.8))]), 0.5, 0.3)

# ---------------------------------------------------------------- 5 what-if
for k in range(5):
    ev("storey pop", KEPT + k * 0.28, seq([(0, thud(R, 160 + 20 * k, 0.2, 0.7)), (0, glock(m2f(72 + 2 * k), 0.4, R, 0.5))]), 0.6)
ev("topple groan", KEPT + 1.3, creak(1.2, R, 30, 80) * 0.9, 0.9)
ev("fall whoosh", TOPPLED - 0.5, whoosh(0.6, R, 0.7, 150, 1200), 0.7, 0.3)
ev("CRASH", CRASH, thud(R, 45, 1.0, 1.5), 1.2)
ev("debris", CRASH + 0.02, debris(R, 1.6, 40), 0.9, 0.3)
ev("crash rumble", CRASH, rumble(R, 1.2, 32, 0.9), 0.9)

# ---------------------------------------------------------------- 6 war
march(R, fr(624), fr(746), g=0.5)
ev("war drum", fr(624), drum_roll(R, fr(746) - fr(624), 6), 0.35)
for t0, m, p in [(GENOA, 55, -0.5), (LUCCA, 58, 0.0), (FLORENCE, 62, 0.5)]:
    ev("banner rise", t0 - 0.1, whoosh(0.3, R, 0.5, 400, 2400), 0.4, p)
    ev("enemy fanfare", t0 - 0.02, brass(m2f(m), 0.45, 0.65, R, "horn"), 0.5, p)
    ev("flags", t0, flag_flutter(1.0, R), 0.4, p)

# ---------------------------------------------------------------- 7 waiting
for k in range(3):
    ev("tool drop", PUTDOWN + k * 0.08, clank(R, 380 + 60 * k, 0.8), 0.5, -0.3 + 0.3 * k)
for k in range(8):
    ev("steps away", PUTDOWN + 0.9 + k * 0.3, stroll_step(R, 0.5), 0.35, 0.3)
ev("years tick", NOBODY - 0.05, tick(R, HUNDRED + 0.3 - NOBODY + 0.05, 14), 0.4)
ev("years ding", HUNDRED + 0.3, glock(m2f(84), 0.6, R, 1.2), 0.5)
ev("gull", 27.0, gull(R), 0.4, -0.3)
ev("gull 2", 27.7, gull(R, 0.4), 0.3, 0.3)

# ---------------------------------------------------------------- 8 sponge
ev("sponge drips", SPONGE - 0.1, drips(R, SQUISH - SPONGE + 0.1, 5), 0.5)
ev("raise whoosh", PRESS - 0.15, whoosh(0.25, R, 0.4, 600, 2600), 0.4)
ev("SQUISH", SQUISH - 0.02, squelch(R, 0.5), 1.0)
ev("splash", SQUISH, splash_big(R) * 0.4, 0.6)
ev("squish laugh", SQUISH + 0.25, hurrah(R, 160, 1.0) * 0.5, 0.3, 0.3)

# ---------------------------------------------------------------- 9 weight
ev("stone thud", HEAVY - 0.02, thud(R, 80, 0.5, 1.1), 0.9)
ev("stone squish", HEAVY, squelch(R, 0.4) * 0.6, 0.6)
ev("weight drips", HEAVY + 0.2, drips(R, FIRM - HEAVY - 0.3, 7), 0.55)
ev("squeeze creak", SQUEEZE - 0.05, creak(0.9, R, 60, 40) * 0.4, 0.4)
ev("firm knock", FIRM - 0.02, seq([(0, thud(R, 300, 0.15, 0.7)), (0.16, thud(R, 300, 0.15, 0.7))]), 0.6)
ev("firm sparkle", FIRM + 0.05, sparkle_chime(R), 0.5)

# ---------------------------------------------------------------- 10 return, 11 banana
for k in range(9):
    ev("return steps", fr(1130) + 0.1 + k * 0.28, stroll_step(R, 0.4), 0.35, 0.3)
ev("return sting", TAKE - 0.05, sting(R, [72, 76, 79], 0.1), 0.5)
for k in range(2):
    ev("storey up", TAKE - 0.5 + k * 0.45, thud(R, 170, 0.2, 0.6), 0.5)
for k in range(8):
    ev("hammers", fr(1212) + 0.2 + k * 0.33, hammer_hit(R, 0.5), 0.3, R.uniform(-0.4, 0.4))
ev("BANANA boing", BANANA - 0.06, boing(R), 0.9, 0.3)
ev("banana sparkle", BANANA + 0.1, sparkle_chime(R), 0.4, 0.3)

# ---------------------------------------------------------------- 12/13 1934
ev("1934 board", Y1934 - 0.05, seq([(0, pop(R)), (0.02, glock(m2f(77), 0.6, R, 1.0))]), 0.5)
ev("command fanfare", MUSSO - 0.05, brass(m2f(48), 0.5, 0.7, R, "horn"), 0.4, -0.2)
ev("pump", fr(1345) + 0.5, putt(R, fr(1478) - fr(1345) - 0.5, 4, 60), 0.6, 0.3)
ev("concrete gloop", PUMP - 0.05, bubbles(49.3 - PUMP, R, 10, 120, 600), 0.6, -0.2)
ev("confident ding", CONFIDENT, sparkle_chime(R), 0.45)
ev("more groan", MORE - 0.35, creak(0.8, R, 35, 55), 0.9)
ev("more thud", MORE, thud(R, 50, 0.7, 1.3), 1.0)
ev("sad trombone", MORE + 0.35, brass(m2f(46), 0.8, 0.5, R, "tuba", fall=-4.0), 0.45)

# ---------------------------------------------------------------- 14 1990, 15 fix
ev("1990 board", Y1990, seq([(0, pop(R)), (0.02, glock(m2f(74), 0.6, R, 1.0))]), 0.5)
ev("tourist groan", SHUT - 0.05, oof(R, "oh", 200, 1.0), 0.45)
for k in range(12):
    ev("lead block", PILED - 0.3 + k * 1.5 / 12, seq([(0, clank(R, 180 + R.uniform(-20, 20), 0.7)), (0, thud(R, 120, 0.2, 0.6))]), 0.45, -0.3)
ev("900 board", TONS - 0.1, pop(R), 0.5, -0.2)
ev("drill", SUCKED - 0.1, putt(R, fr(1740) - SUCKED + 0.1, 16, 90), 0.6, -0.3)
ev("soil spit", SUCKED, scrape(R, fr(1740) - SUCKED, 200, 1200, 0.4), 0.4, -0.4)
ev("pull back creak", PULLING - 0.1, creak(1.1, R, 70, 45) * 0.7, 0.8)
ev("45 board", CM45 - 0.05, seq([(0, pop(R)), (0.02, sting(R, [79, 84], 0.1))]), 0.55, 0.3)

# ---------------------------------------------------------------- 16 quakes
ev("clay drips", fr(1810), drips(R, fr(1990) - fr(1810), 3), 0.35)
for i, t0 in enumerate(QUAKE_T):
    d = 1.1 if i == 0 else 0.42
    ev("quake rumble", t0 - 0.02, rumble(R, d + 0.3, 30, 1.0), 1.0)
    ev("quake rattle", t0, scrape(R, d, 600, 3000, 0.25), 0.4)
    if i:
        ev("quake count", t0, pop(R), 0.5, 0.3)
ev("absorb boing", 63.05, boing(R, 0.9, 120, 260) * 0.6, 0.5)

# ---------------------------------------------------------------- 17 golden end
ev("evening murmur", fr(1990), widen(sum(babble(DUR - fr(1990), R, R.uniform(120, 200), R.uniform(0.95, 1.1)) for _ in range(3)) * 0.16, R, 12, 1.0), 0.3)
ev("camera click", 67.3, seq([(0, click(R, 3200)), (0.05, click(R, 2600))]), 0.6, 0.3)

for c in CUTS:
    if abs(c - CRASH) < 0.4:
        continue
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


day_section(0.0, 4.75, 0.62)
day_section(4.85, 17.8, 0.6, tune=True, transpose=2)
day_section(17.85, 20.0, 0.55, tune=False, minor=True)
place(mus, st(timpani(m2f(33), 0.9, R, 1.8)), CRASH, 0.45)
place(mus, st(cymbal(0.5, R, 1.4)), CRASH, 0.2)
day_section(20.85, 28.9, 0.6, tune=True, minor=True, bpm=126)
day_section(28.95, 37.7, 0.45, tune=False, transpose=-3, bpm=110)
day_section(37.8, 49.2, 0.58, tune=True, transpose=5)
day_section(49.3, 53.0, 0.5, tune=False, minor=True)
day_section(53.05, 60.4, 0.55, tune=True, transpose=0, bpm=116)
day_section(60.5, 66.2, 0.48, tune=False, transpose=-3, bpm=110)
for k, ch in enumerate([[48, 55, 64, 67], [41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 72]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.1, 0.5, R, att=0.3, rel=0.8)), 66.3 + k * 0.75, 0.45)
for k, m in enumerate([72, 76, 79, 84]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), 68.5 + k * 0.14, 0.22)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "pisa", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "pisa", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "PisaShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Tower That Refused to Fall sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
