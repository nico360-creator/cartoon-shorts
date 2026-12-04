# Sound for "The Franklin Expedition" (1845): synthesized SFX timed to src/videos/franklin/story.ts + an original
# sea-shanty-to-arctic score, ducked under the voice. Same mix as the other shorts; -15 LUFS master.
# Usage: python audio/franklin_mix.py -> out/franklin/audio/{mix,stem_*}.wav + audio-final/FranklinShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import vox, vowel_track, _track, water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa, crickets

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "franklin", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2060
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(1845)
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



def mixdown(xs, d=1.2):
    out = np.zeros((2, ns(d)))
    for x in xs:
        n = min(out.shape[1], x.shape[1]); out[:, :n] += x[:, :n]
    return out


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)



def section(t0, t1, vel=0.6, tune=True, transpose=0, bpm=110, minor=False, shaker=True):
    """bass + offbeat plucks + glock tune; major = a shanty lilt, minor = the cold north"""
    beat = 60 / bpm
    PROG = [(45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62]), (40, [52, 56, 59])] if minor else [(50, [62, 66, 69]), (55, [59, 62, 67]), (57, [61, 64, 69]), (50, [62, 66, 69])]
    TUNE = [69, 72, 76, 74, 72, 71, 69, None, 71, 72, 74, 76, 74, 72, 71, None] if minor else [74, 74, 78, 81, 79, 78, 76, None, 74, 76, 78, 79, 81, 78, 74, None]
    for b in range(int((t1 - t0) / beat)):
        tm = t0 + b * beat
        bar, pos = divmod(b, 4)
        root, chord = PROG[bar % 4]
        place(mus, pan(brass(m2f(root + transpose), beat * 0.6, vel * (1 if pos % 2 == 0 else 0.6), R, "tuba"), -0.15), tm, 0.45)
        if shaker:
            for h in range(2):
                sh = bp(R.standard_normal(ns(0.06)), 4000, 9000) * np.exp(-tt(0.06) / 0.015)
                place(mus, pan(sh, 0.4), tm + h * beat / 2, 0.1 * vel)
        if pos in (1, 3):
            for m in chord:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.45, R, 0.3), 0.2), tm + R.uniform(0, 0.008), 0.22)
        if tune:
            for h in range(2):
                m = TUNE[(b * 2 + h) % len(TUNE)]
                if m is not None:
                    place(mus, pan(glock(m2f(m + transpose - 12), vel * 0.5, R, 0.5), -0.3), tm + h * beat / 2, 0.2)


def crunch(r):
    t = tt(0.16)
    return fades(bp(r.standard_normal(len(t)), 700, 5000) * np.exp(-t / 0.04) * (0.5 + 0.5 * (r.random(len(t)) > 0.6)), 0.002, 0.04)


def ice_groan(r, d=2.5, f0=55, f1=35):
    return creak(d, r, f0, f1) * 0.6 + rumble(r, d, 32, 0.4)


def bell(r, f=520):
    return fades(modal(2.4, [(f, 1.0, 1.4), (f * 2.0, 0.5, 0.9), (f * 2.76, 0.4, 0.6), (f * 5.4, 0.15, 0.3)], r) * 0.45, 0.001, 0.4)


def ping(r, f=1250, d=1.6):
    t = tt(d)
    return fades(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.45) * 0.5 + np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / 0.2) * 0.1, 0.002, 0.2)


def crackle(r, d, rate=14):
    y = np.zeros(ns(d))
    for k in range(int(d * rate)):
        c = click(r, r.uniform(1500, 4000)) * r.uniform(0.2, 0.6)
        i = ns(r.uniform(0, d - 0.1))
        y[i:i + len(c)] += c[: len(y) - i]
    return y + lp(colored(ns(d), r, 1.0), 900) * 0.08


def power_down(r, d=1.0):
    t = tt(d)
    f = 900 * np.exp(-t / 0.35) + 80
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 * (1 - t / d), 0.005, 0.1)


def under_bed(r, d):
    return fades(lp(colored(ns(d), r, 1.6), 350) * 0.6 + bubbles(d, r, 3, 200, 1200) * 0.3, 0.3, 0.3)


# ---------------------------------------------------------------- picture constants (mirrored from franklin/story.ts)
FOOD, YEARS, DIED = 2.36, 3.64, 5.98
Y1845, EREBUS_T, TERROR_T, ROUTE, CANADA = 7.48, 9.82, 10.46, 11.18, 12.18
STEAM, HEATED, BOOKS, TINS = 13.5, 14.3, 15.28, 16.24
ICE, WINTER1, SECOND, FREEZE, SOLID, NEVER = 18.02, 19.16, 20.1, 20.82, 21.14, 21.78
JUNE, FRANKLIN, DIES = 23.08, 24.96, 25.36
SPRING, N105, WALK, DRAG, NOTONE, HOME = 26.98, 27.44, 29.06, 29.76, 31.76, 32.58
LUCKILY, SUPPLIES, UNLUCKILY, FORKS, SOAP, SLIPPERS = 33.16, 34.36, 35.22, 36.46, 37.26, 37.9
WHY, E1980, THAWED, THREE = 38.7, 40.72, 41.98, 42.42
HAIR, LEAD, RUSH, SEALED, LEAKED = 44.86, 45.82, 47.28, 48.1, 48.5
IMAGINE, PAINT, SPOON, ONCE, YEARS3, POISON = 49.84, 50.62, 51.28, 51.82, 52.6, 53.28
LEMON, SCURVY, LOST, GUMS, FOGGY = 54.02, 54.96, 55.62, 56.92, 57.84
ARGUE, LEADQ, Y2016, TERROR2, INUITW = 59.24, 60.02, 60.84, 61.3, 63.36
PLATES, STACKED = 65.74, 66.38
SHOT_A = [0, 222, 385, 530, 685, 795, 990, 1155, 1338, 1393, 1490, 1605, 1752, 1820, 1890, 1945]
INNER_CUTS = [948]
CUTS = [fr(f) for f in SHOT_A[1:] + INNER_CUTS]
FLASH = fr(222)
S = lambda i: fr(SHOT_A[i - 1])
E = lambda i: fr(SHOT_A[i]) if i < len(SHOT_A) else DUR

# ---------------------------------------------------------------- beds
harbour = lambda a, b: bed(water_bed(b - a, R, 0.4) * 0.6 + babble(b - a, R, 170, 1.0) * 0.05, a, b)
ev("harbour 1", 0.0, harbour(0.0, S(2)), 0.35)
for t0 in (0.8, 3.1, 8.6, 11.4): ev("gull", t0, gull(R, 0.5), 0.15, R.uniform(-0.6, 0.6))
ev("tin clink", 0.55, seq([(k * 0.07, clink(R, R.uniform(2600, 4200))) for k in range(5)]), 0.3)
ev("died hit", DIED + 0.45, seq([(0, timpani(m2f(33), 0.9, R, 1.6)), (0, brass(m2f(40), 1.2, 0.6, R, "tuba", fall=-3.0))]), 0.35)
ev("harbour 2", S(2), harbour(S(2), S(3)) + bed(babble(S(3) - S(2), R, 200, 1.1) * 0.06, S(2), S(3)), 0.4)
ev("cheer", Y1845 + 0.1, mixdown([pan(hurrah(R, R.uniform(150, 280), R.uniform(1.0, 1.2)), R.uniform(-0.7, 0.7)) * 0.4 for _ in range(8)]), 0.45)
ev("ship bell", EREBUS_T - 0.1, seq([(0, bell(R, 880)), (0.35, bell(R, 880))]), 0.3, 0.3)
ev("flutter", S(2), flag_flutter(4.0, R), 0.2)
ev("hold tone", S(3), bed(lp(colored(ns(S(4) - S(3)), R, 1.5), 400) * 0.07 + creak(S(4) - S(3), R, 40, 60) * 0.05, S(3), S(4)), 0.35)
ev("engine chug", STEAM - 0.05, putt(R, S(4) - STEAM, 5, 60), 0.35, -0.4)
ev("stove crackle", HEATED - 0.05, crackle(R, S(4) - HEATED), 0.3)
ev("book thump", BOOKS - 0.05, seq([(k * 0.1, thud(R, 170, 0.15, 0.5)) for k in range(3)]), 0.4, 0.3)
ev("tins cascade", TINS - 0.05, seq([(k * 0.05, clink(R, R.uniform(2400, 4200))) for k in range(10)]), 0.35, 0.4)
ev("ice wind", S(4), bed(breeze(E(4) - S(4), R, 1.0, 0.3, 1400), S(4), E(4)), 0.55)
ev("ice groan", ICE - 0.1, ice_groan(R, 2.6), 0.5)
ev("ice grind", ICE + 0.4, scrape(R, 2.6, 150, 1400, 0.5), 0.35)
ev("frozen crack", SOLID - 0.04, seq([(0, wood_crack(R)), (0.02, thud(R, 70, 0.5, 1.0))]), 0.6)
ev("funeral wind", S(5), bed(breeze(E(5) - S(5), R, 0.6, 0.2, 900), S(5), E(5)), 0.45)
for k in range(3): ev("toll", JUNE - 0.2 + k * 1.3, bell(R, 330), 0.35)
ev("march wind", S(6), bed(breeze(E(6) - S(6), R, 1.0, 0.35, 1200), S(6), E(6)), 0.55)
ev("sledge scrape", S(6), bed(scrape(R, fr(948) - S(6), 200, 1800, 0.5), S(6), fr(948)), 0.35)
for k in range(int((fr(948) - S(6)) * 3.4)): ev("crunch", S(6) + k / 3.4 + R.uniform(0, 0.03), crunch(R), 0.35, R.uniform(-0.4, 0.4))
ev("gust", fr(948) - 0.1, whoosh(1.6, R, 0.5, 200, 1600), 0.45)
ev("home sting", HOME + 0.35, brass(m2f(38), 1.4, 0.6, R, "tuba", fall=-2.0), 0.4)
ev("boat wind", S(7), bed(breeze(E(7) - S(7), R, 0.6, 0.2, 1000), S(7), E(7)), 0.4)
for k in range(3): ev("crate thud", SUPPLIES - 0.35 + k * 0.12, thud(R, 120, 0.3, 0.8), 0.4, -0.4 + k * 0.4)
ev("unlucky fall", UNLUCKILY - 0.04, brass(m2f(45), 0.9, 0.5, R, "tuba", fall=-4.0), 0.4)
for k in range(3): ev("fork clink", FORKS - 0.05 + k * 0.08, clink(R, 4200 + 300 * k), 0.4, -0.4)
ev("soap bubbles", SOAP - 0.05, bubbles(0.6, R, 25, 800, 3000), 0.35)
ev("slipper boing", SLIPPERS - 0.05, boing(R, 0.6), 0.4, 0.4)
ev("beechey wind", S(8), bed(breeze(E(9) - S(8), R, 0.6, 0.2, 1000), S(8), E(9)), 0.4)
ev("why", WHY - 0.05, sparkle_chime(R), 0.3)
ev("thaw crack", THAWED - 0.05, seq([(0, wood_crack(R)), (0.1, drips(R, 1.2, 6))]), 0.45)
ev("needle", HAIR, tick(R, LEAD - HAIR, 10), 0.3, 0.3)
ev("lead alarm", LEAD + 0.3, seq([(0, brass(m2f(50), 0.35, 0.7, R, "tuba")), (0.18, brass(m2f(50), 0.6, 0.7, R, "tuba", fall=-1.0)), (0, timpani(m2f(38), 0.8, R, 1.2))]), 0.3)
ev("cannery tone", S(10), bed(lp(colored(ns(E(10) - S(10)), R, 1.2), 600) * 0.08, S(10), E(10)), 0.35)
for k in range(int((E(10) - S(10)) * 8)): ev("hammer", S(10) + k / 8, hammer_hit(R, 0.4), 0.18, (k % 4 - 1.5) * 0.3)
ev("clock tick", S(10), tick(R, E(10) - S(10), 4), 0.25, -0.4)
ev("solder sizzle", SEALED - 0.05, fades(bp(R.standard_normal(ns(1.2)), 3000, 9000) * 0.3, 0.05, 0.3), 0.3)
ev("drip", LEAKED - 0.05, drips(R, 0.8, 5), 0.4)
ev("mess tone", S(11), bed(lp(colored(ns(E(12) - S(11)), R, 1.5), 400) * 0.07 + creak(E(12) - S(11), R, 40, 60) * 0.04, S(11), E(12)), 0.35)
ev("spoon clink", PAINT, clink(R, 3300), 0.35)
ev("lick", SPOON - 0.05, squelch(R, 0.4), 0.35)
ev("once chime", ONCE - 0.05, sparkle_chime(R), 0.3)
ev("poison sting", POISON + 0.25, seq([(0, timpani(m2f(36), 0.8, R, 1.2)), (0, brass(m2f(43), 0.8, 0.6, R, "tuba", fall=-2.0))]), 0.5)
ev("pour", LEMON - 0.05, bubbles(0.7, R, 18, 300, 1500), 0.35)
ev("power down", LOST - 0.05, power_down(R, 1.2), 0.4)
ev("ouch", GUMS - 0.05, oof(R, "oof", 150), 0.3)
ev("fog whoosh", FOGGY - 0.05, whoosh(0.9, R, 0.4, 300, 1500), 0.3)
ev("argue wind", S(13), bed(breeze(E(13) - S(13), R, 0.5), S(13), E(13)), 0.35)
ev("argue babble", ARGUE - 0.6, mixdown([pan(babble(1.8, R, R.uniform(110, 200), 1.0, rate=5.5), R.uniform(-0.7, 0.7)) * 0.4 for _ in range(4)], 2.0), 0.4)
ev("under bed", S(14), bed(under_bed(R, E(14) - S(14)), S(14), E(14)), 0.5)
ev("sonar", Y2016 - 0.05, ping(R), 0.45)
ev("sonar 2", TERROR2 - 0.05, ping(R, 1250, 1.2), 0.35)
ev("inuit wind", S(15), bed(breeze(E(15) - S(15), R, 0.5, 0.2, 900), S(15), E(15)), 0.4)
ev("ping hole", S(15) + 0.1, seq([(k * 0.83, ping(R, 1100, 0.8)) for k in range(2)]), 0.25)
ev("under bed 2", S(16), bed(under_bed(R, E(16) - S(16)), S(16), E(16), 0.6), 0.5)
ev("plates chime", PLATES - 0.05, sting(R, [84, 88, 91, 96], 0.08, 0.5), 0.35)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.5)

for t0, n in ((0.6, 74), (YEARS, 79), (Y1845, 74), (EREBUS_T, 76), (TERROR_T, 79), (ROUTE, 81), (STEAM, 72), (HEATED, 74), (BOOKS, 76), (TINS, 79),
              (WINTER1, 67), (SECOND, 65), (NEVER, 62), (JUNE, 64), (FRANKLIN, 62), (N105, 67), (NOTONE, 60), (E1980, 74), (THREE, 72), (RUSH, 76),
              (LEAKED, 67), (ONCE, 79), (YEARS3, 62), (LEMON, 74), (SCURVY, 65), (Y2016, 76), (TERROR2, 79), (INUITW, 81), (STACKED, 84)):
    board_pop(t0 - 0.05, n)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.2, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music: an original shanty that freezes into the cold north
mus = np.zeros((2, N))
section(0.0, DIED - 0.05, 0.55, bpm=112)
section(7.3, 17.7, 0.6, bpm=116)
section(17.8, 26.4, 0.45, tune=False, minor=True, bpm=80, shaker=False)
section(26.5, 33.0, 0.5, minor=True, bpm=88, shaker=False)
section(33.1, 38.4, 0.55, bpm=112)
section(38.5, 49.7, 0.45, tune=False, minor=True, bpm=96)
section(49.8, 53.2, 0.5, minor=True, bpm=104)
section(53.4, 60.6, 0.4, tune=False, minor=True, bpm=84, shaker=False)
section(60.7, 66.4, 0.5, bpm=96, transpose=-2, shaker=False)
for k, ch in enumerate([[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 64, 72]]):
    place(mus, st(pad([m2f(m) for m in ch], 0.8, 0.45, R, att=0.2, rel=0.8)), 66.2 + k * 0.3, 0.4)
v, vsr = read_wav(os.path.join(ROOT, "out", "franklin", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "franklin", "voice", "words.json"), encoding="utf-8"))
speak = np.zeros(N)
for w in words:
    speak[ns(w["s"]):ns(w["e"] + 0.12)] = 1
speak = np.convolve(speak, np.hanning(ns(0.15)) / np.hanning(ns(0.15)).sum(), "same")

voice = norm_to(voice, -16.0, "integrated")
LV = integrated(voice)
music = norm_to(mus, LV - 13.0, "integrated")
music *= dbg(-7.0 * speak)
sfxs = norm_to(sfx, LV - 13.0, "integrated")
sfxs *= dbg(-5.0 * speak)
mix = voice + music + sfxs
mix = norm_to(mix, -14.0, "integrated")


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
write_wav(os.path.join(ROOT, "audio-final", "FranklinShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Franklin Expedition sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
