# Sound for "The Pig That Went on Trial" (Falaise 1386): synthesized SFX timed to src/videos/pig/story.ts + an original
# light march score, ducked under the voice. Standard mix: music +3 dB, SFX -6 dB, voice unchanged; -15 LUFS master.
# Usage: python audio/pig_mix.py -> out/pig/audio/{mix,stem_*}.wav + audio-final/PigShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "pig", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 1866
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(1386)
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



def hum(r, d, f=55):
    t = tt(d)
    return fades((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * 0.25 + lp(colored(len(t), r, 1.0), 200) * 0.2, 0.2, 0.3)



# ---------------------------------------------------------------- picture constants (mirrored from pig/story.ts)
PIG0, MURDER, LOST = 0.6, 1.64, 2.26
FALAISE, Y1386, SOW, ATTACKS, CHILD, DIES = 2.86, 3.7, 4.86, 6.0, 7.44, 7.84
TODAY, BLAMED, BUT, ARRESTED, JAIL = 8.34, 9.26, 9.8, 11.4, 12.7
JUDGE, WITNESS, VERDICT, GUILTY = 14.6, 14.84, 15.54, 16.64
CRIME, HEAD, LEGS, GALLOWS = 18.4, 19.38, 19.68, 21.64
BIGDAY, JACKET, TROUSERS, GLOVES, TOWN, FARMERS, PIGS, WATCH = 22.32, 24.3, 24.86, 25.3, 25.88, 27.22, 29.26, 29.66
SCARE, ONECROW, OTHERS = 31.1, 32.06, 32.66
WARNING, HUMAN, ANIMAL, BELIEVED, CHOOSE = 35.46, 36.68, 37.12, 37.96, 40.36
LUCKY, SOUS, NEWGLOVES, UNLUCKY, WEARING = 41.8, 43.32, 44.82, 45.52, 46.92
Y1522, RATS, LAWYER, COURTW, CATS, DANGER = 48.94, 49.72, 51.94, 53.22, 53.86, 54.86
PAINTED, YEARS = 57.0, 59.92
SHOT_A = [0, 86, 146, 250, 396, 520, 646, 900, 1030, 1235, 1420, 1665]
INNER_CUTS = [221, 292, 357, 688, 774, 815, 1237, 1364, 1490, 1556, 1614]
CUTS = [fr(f) for f in SHOT_A[1:] + INNER_CUTS]
FLASH = fr(86)


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)


def oink(r, d=0.35, f=260):
    t = tt(d)
    f0 = f * (1 + 0.35 * np.sin(np.pi * t / d)) * (1 + 0.04 * np.sin(2 * np.pi * 34 * t))
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * 0.2 + np.sin(2 * np.pi * np.cumsum(f0) / SR) * 0.4
    y = bp(y + bp(r.standard_normal(len(t)), 300, 2000) * 0.25, 200, 2600) * (np.abs(np.sin(2 * np.pi * 14 * t)) ** 0.5)
    return fades(y * np.sin(np.pi * t / d) ** 0.4, 0.01, 0.05) * 0.8


def squeak(r, d=0.12, f=3200):
    t = tt(d)
    return fades(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.3 * np.sin(np.pi * t / d))) / SR) * 0.3, 0.005, 0.03)


def meow(r, d=0.6, f=520):
    t = tt(d)
    f0 = f * (1 + 0.5 * np.sin(np.pi * t / d))
    y = np.sin(2 * np.pi * np.cumsum(f0) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f0) / SR)
    return fades(bp(y, 300, 4000) * np.sin(np.pi * t / d) ** 0.6 * 0.4, 0.02, 0.08)


def caw(r, d=0.3):
    t = tt(d)
    y = bp(np.sign(np.sin(2 * np.pi * 420 * t)) * 0.4 + r.standard_normal(len(t)) * 0.5, 600, 3000)
    return fades(y * np.sin(np.pi * t / d) * 0.5, 0.01, 0.05)


def flutter(r, d=1.0, rate=14):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = bp(r.standard_normal(ns(0.04)), 400, 2500) * np.exp(-tt(0.04) / 0.01) * 0.6
        i = ns(k / rate + r.uniform(0, 0.02))
        y[i:i + len(c)] += c[: max(0, len(y) - i)]
    return fades(y, 0.02, 0.2)


def gavel(r):
    return seq([(0, thud(r, 180, 0.3, 1.0)), (0, clank(r, 900, 0.25))])


def bell(r, f=330, d=2.5):
    return fades(modal(d, [(f, 1.0, 1.2), (f * 2.0, 0.6, 0.8), (f * 2.4, 0.5, 0.6), (f * 3.0, 0.3, 0.4), (f * 4.2, 0.2, 0.3)], r) * 0.4, 0.002, 0.4)


# ---------------------------------------------------------------- beds
ev("court room tone", 0.0, bed(lp(colored(ns(fr(86)), R, 1.5), 400) * 0.08, 0, fr(86)), 0.3)
ev("town bed", fr(86), bed(breeze(fr(146) - fr(86), R, 0.6) + babble(fr(146) - fr(86), R, 150, 0.6) * 0.05, fr(86), fr(146)), 0.35)
ev("church bell far", 3.1, bell(R, 300, 3.0), 0.25)
ev("street bed", fr(250), bed(babble(fr(357) - fr(250), R, 150, 0.7) * 0.05 + breeze(fr(357) - fr(250), R, 0.5), fr(250), fr(357)), 0.35)
ev("square crowd", fr(646), bed(babble(fr(900) - fr(646), R, 140, 0.9) * 0.08 + breeze(fr(900) - fr(646), R, 0.5), fr(646), fr(900)), 0.4)
ev("field breeze", fr(900), bed(breeze(fr(1030) - fr(900), R, 0.8), fr(900), fr(1030)), 0.4)
ev("square crowd 2", fr(1030), bed(babble(fr(1139) - fr(1030), R, 140, 1.0) * 0.1, fr(1030), fr(1139)), 0.4)
ev("square bed 3", fr(1235), bed(babble(fr(1420) - fr(1235), R, 150, 0.8) * 0.05 + breeze(fr(1420) - fr(1235), R, 0.4), fr(1235), fr(1420)), 0.3)
ev("country bed", fr(1490), bed(breeze(fr(1665) - fr(1490), R, 0.6), fr(1490), fr(1665)), 0.3)
ev("evening bed", fr(1665), bed(breeze(fr(1866) - fr(1665), R, 0.5), fr(1665), fr(1866)), 0.3)
for t0 in (3.0, 30.5, 50.0, 56.5):
    ev("birds", t0, bird_chirps(1.5, R), 0.2, R.uniform(-0.5, 0.5))

# ---------------------------------------------------------------- 1 hook
ev("oink", PIG0 + 0.1, oink(R, 0.35, 280), 0.5, 0.3)
ev("gavel", LOST - 0.03, gavel(R), 0.7)
board_pop(LOST - 0.03, 62)
ev("shock oink", LOST + 0.15, oink(R, 0.3, 420), 0.45, 0.3)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)
# ---------------------------------------------------------------- 2-3 Falaise, the house
board_pop(Y1386 - 0.05, 76)
for k in range(5):
    ev("trotters", SOW + k * 0.24, click(R, 1500 + 200 * (k % 2)) * 0.8, 0.4, 0.2)
ev("door creak", SOW - 0.2, creak(0.6, R, 120, 180) * 0.5, 0.35)
ev("alarm sting", ATTACKS - 0.05, seq([(0, timpani(m2f(40), 0.8, R, 1.2)), (0, brass(m2f(52), 0.5, 0.5, R, "tuba", fall=-2.0))]), 0.5)
ev("sad chord", DIES - 0.05, st(pad([m2f(m) for m in [57, 60, 64]], 0.5, 1.2, R, att=0.2, rel=0.6)), 0.4)
# ---------------------------------------------------------------- 4 farmer / arrest / cell
board_pop(BLAMED - 0.05, 72)
ev("huh", BLAMED + 0.2, brass(m2f(55), 0.4, 0.4, R, "tuba", fall=3.0), 0.3)
march(R, BUT, 11.85, 3.2, 0.4)
board_pop(ARRESTED - 0.05, 67)
ev("sad oink", 10.6, oink(R, 0.5, 200), 0.35)
ev("cell door", fr(357) + 0.1, seq([(0, clank(R, 300, 1.0)), (0.08, thud(R, 100, 0.4, 0.8))]), 0.55)
ev("key jingle", fr(357) + 0.5, seq([(k * 0.06, clink(R, R.uniform(3000, 4200))) for k in range(5)]), 0.3)
# ---------------------------------------------------------------- 5-6 trial + sentence
ev("court murmur", 13.3, babble(3.3, R, 130, 0.9) * 0.3, 0.35)
ev("gavel 2", GUILTY - 0.03, gavel(R), 0.7)
board_pop(GUILTY - 0.03, 62)
ev("gasp", GUILTY + 0.08, whoa(R), 0.35)
board_pop(CRIME - 0.05, 72)
ev("bandage pop", HEAD - 0.05, pop(R), 0.5)
ev("bandage pop 2", LEGS - 0.05, pop(R), 0.5)
ev("ouch oink", HEAD + 0.05, oink(R, 0.25, 360), 0.35)
ev("gallows drum", GALLOWS - 0.05, st(timpani(m2f(36), 0.9, R, 1.6)), 0.55)
# ---------------------------------------------------------------- 7 the square
ev("drum roll", BIGDAY, drum_roll(R, 3.4, 12) * 0.5, 0.35)
for k in range(9):
    ev("trotters 2", 22.4 + k * 0.3, click(R, 1600 + 200 * (k % 2)) * 0.7, 0.35)
for t0, n in ((JACKET, 84), (TROUSERS, 86), (GLOVES, 91)):
    ev("dress sparkle", t0 - 0.05, glock(m2f(n), 0.6, R, 0.9), 0.4)
ev("crowd swell", TOWN - 0.05, babble(1.4, R, 140, 1.0) * 0.5, 0.4)
ev("farm oinks", WATCH - 0.3, seq([(0, oink(R, 0.3, 240)), (0.25, oink(R, 0.3, 300))]), 0.45, -0.3)
# ---------------------------------------------------------------- 8 scarecrow
for k in range(4):
    ev("caw", 30.2 + k * 0.5, caw(R), 0.3, R.uniform(-0.5, 0.5))
ev("one crow huh", ONECROW + 0.05, caw(R, 0.2), 0.35)
ev("flap away", OTHERS - 0.05, flutter(R, 1.4, 18), 0.6)
ev("caws away", OTHERS + 0.1, seq([(k * 0.13, caw(R, 0.22)) for k in range(5)]), 0.4)
# ---------------------------------------------------------------- 9 warning / believed
ev("warning sting", WARNING - 0.05, seq([(0, timpani(m2f(38), 0.8, R, 1.2)), (0, glock(m2f(86), 0.5, R, 0.8))]), 0.5)
board_pop(WARNING - 0.03, 67)
ev("crowd gasp", HUMAN, whoa(R), 0.4)
ev("pigs gasp", ANIMAL, oink(R, 0.3, 380), 0.4, -0.3)
ev("devil sting", CHOOSE - 0.05, brass(m2f(40), 0.7, 0.6, R, "tuba", fall=-3.0), 0.45)
ev("devil sparkle", CHOOSE + 0.05, glock(m2f(94), 0.5, R, 0.8), 0.35)
# ---------------------------------------------------------------- 10 hangman
ev("coin jingle", SOUS - 0.05, seq([(k * 0.05, clink(R, R.uniform(3200, 4800))) for k in range(7)]), 0.5)
board_pop(SOUS - 0.03, 79)
ev("glove pop", NEWGLOVES - 0.05, sting(R, [84, 88, 91], 0.07), 0.45)
ev("wearing sting", WEARING - 0.05, sting(R, [79, 76, 72], 0.1), 0.45)
ev("smug oink", WEARING + 0.3, oink(R, 0.3, 250), 0.35)
# ---------------------------------------------------------------- 11 rats
board_pop(Y1522 - 0.05, 72)
ev("gavel 3", Y1522 + 0.1, gavel(R) * 0.5, 0.4)
for k in range(10):
    ev("rat squeak", RATS + 0.1 + k * 0.17, squeak(R, 0.1, R.uniform(2800, 4200)), 0.3, R.uniform(-0.5, 0.5))
ev("munching", RATS, drips(R, 1.8, 9) * 0.5, 0.3)
board_pop(RATS + 0.25, 79)
ev("echo empty court", COURTW, brass(m2f(55), 0.4, 0.4, R, "tuba", fall=3.0), 0.3)
ev("meow", CATS + 0.05, meow(R, 0.6, 520), 0.5, 0.2)
ev("meow 2", CATS + 0.6, meow(R, 0.5, 620), 0.35, -0.3)
ev("scared squeak", CATS + 0.3, squeak(R, 0.15, 4400), 0.4, -0.4)
board_pop(DANGER - 0.05, 67)
# ---------------------------------------------------------------- 12 fresco
ev("church bell", fr(1665) + 0.3, bell(R, 262, 3.5), 0.4)
ev("paint swish", PAINTED - 0.05, whoosh(0.5, R, 0.4, 600, 3000), 0.35)
board_pop(YEARS - 0.05, 84)
ev("end sparkle", YEARS + 0.2, sparkle_chime(R), 0.4)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.2, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original medieval-ish dance: modal tune over a drone)
mus = np.zeros((2, N))
def day_section(t0, t1, vel=0.65, tune=True, transpose=0, bpm=120, minor=False):
    beat = 60 / bpm
    PROG = [(45, [57, 60, 64]), (43, [55, 59, 62]), (45, [57, 60, 64]), (40, [52, 55, 59])] if minor else [(50, [62, 66, 69]), (48, [60, 64, 67]), (50, [62, 66, 69]), (45, [57, 61, 64])]
    TUNE = [69, 72, 74, 72, 69, 67, 69, None, 72, 74, 76, 74, 72, None, 69, None] if minor else [74, 76, 78, 81, 78, 76, 74, None, 72, 74, 76, 74, 71, None, 69, None]
    for b in range(int((t1 - t0) / beat)):
        tm = t0 + b * beat
        bar, pos = divmod(b, 4)
        root, chord = PROG[bar % 4]
        if pos in (0, 2):
            place(mus, pan(brass(m2f(root + transpose), beat * 0.8, vel, R, "tuba"), -0.15), tm, 0.5)
        else:
            for m in chord:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.5, R, 0.4), 0.25), tm + R.uniform(0, 0.008), 0.25)
            place(mus, pan(snare(vel * 0.25, R, 0.16, snappy=0.4), 0.1), tm, 0.18)
        if tune:
            for h in range(2):
                m = TUNE[(b * 2 + h) % len(TUNE)]
                if m is not None:
                    place(mus, pan(pluck(m2f(m + transpose), vel * 0.55, R, 0.7), 0.35), tm + h * beat / 2, 0.22)


day_section(0.0, 2.8, 0.6, bpm=128, minor=True)
day_section(2.9, 6.0, 0.6, bpm=120)
day_section(6.0, 8.3, 0.4, tune=False, minor=True, bpm=88)
day_section(8.35, 13.2, 0.55, bpm=124, transpose=-2)
day_section(13.25, 21.6, 0.5, minor=True, bpm=112)
day_section(21.7, 30.0, 0.55, tune=False, minor=True, bpm=100, transpose=-2)
day_section(30.05, 41.7, 0.58, bpm=124)
day_section(41.75, 47.4, 0.62, bpm=130, transpose=2)
day_section(47.45, 55.7, 0.6, bpm=136, transpose=3)
day_section(55.75, 60.4, 0.45, bpm=104, transpose=0)
for k, ch in enumerate([[50, 57, 62, 66], [43, 50, 59, 62], [45, 52, 61, 64], [50, 57, 62, 69]]):
    place(mus, st(pad([m2f(m) for m in ch], 0.9, 0.5, R, att=0.3, rel=0.8)), 60.4 + k * 0.45, 0.45)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "pig", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "pig", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "PigShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Pig That Went on Trial sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
