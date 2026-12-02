# Sound for "Why Pirates Really Wore Eye Patches": synthesized SFX timed to src/videos/pirate/story.ts + an original
# shanty-flavoured score, ducked under the voice. Standard mix: music +3 dB, SFX -6 dB, voice unchanged; -15 LUFS master.
# Usage: python audio/pirate_mix.py -> out/pirate/audio/{mix,stem_*}.wav + audio-final/PirateShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "pirate", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 1830
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(1700)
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



# ---------------------------------------------------------------- picture constants (mirrored from pirate/story.ts)
BUT, MISSING, EYE1, CARIB, Y1700, BLINDING, PITCH = 1.46, 2.48, 2.9, 3.54, 4.24, 6.1, 7.52
ATTACKS, STORMS, SUNSHINE, JUMP, HATCH_T = 8.8, 9.86, 11.12, 12.42, 12.86
GOLD, POWDER, ENEMY, NOTHING, ABS = 14.26, 14.7, 15.4, 17.34, 18.14
TOES, SWITCH, MIN20, SWORD, WAIT = 23.46, 25.2, 27.28, 28.68, 29.44
THEORY, DARK2, JUMP2, FLIP, PATCH2, SUDDENLY, SEE = 30.78, 33.42, 34.98, 35.72, 36.22, 37.32, 38.02
EACH, UNLUCKY, WROTE = 38.94, 40.74, 41.94
Y2007, TV, PLAUSIBLE, RED, VISION = 43.26, 44.22, 47.1, 50.82, 52.24
REAL, LOSE, BATTLE, JUST, PATCH4 = 53.86, 55.7, 56.42, 58.12, 58.42
SHOT_A = [0, 102, 153, 201, 249, 348, 390, 492, 579, 650, 726, 855, 903, 1047, 1158, 1220, 1293, 1434, 1586, 1708]
CUTS = [fr(f) for f in SHOT_A[2:]]
FLASH = fr(102)
SEA_SHOTS = [(0, 201), (249, 390), (903, 1047), (1220, 1293), (1586, TOTAL)]


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)


def cannon(r):
    return seq([(0, thud(r, 48, 0.9, 1.6)), (0.0, rumble(r, 1.2, 32, 1.0)), (0.01, lp(r.standard_normal(ns(0.25)), 2500) * np.exp(-tt(0.25) / 0.05) * 0.8)])


def sonar(r):
    t = tt(2.2)
    y = np.sin(2 * np.pi * 1180 * t) * np.exp(-t / 0.6) * 0.5
    return fades(y + 0.3 * np.roll(y, ns(0.35)) * 0.5, 0.002, 0.3)


def hum(r, d, f=55):
    t = tt(d)
    return fades((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * 0.25 + lp(colored(len(t), r, 1.0), 200) * 0.2, 0.2, 0.3)


# ---------------------------------------------------------------- beds
for a, b in SEA_SHOTS:
    ev("sea bed", fr(a), bed(water_bed(fr(b) - fr(a), R, 0.8), fr(a), fr(b)), 0.45)
for t0 in (0.4, 4.6, 30.6, 54.2, 58.8):
    ev("gulls", t0, gull(R), 0.3, R.uniform(-0.4, 0.4))
for a, b in [(201, 249), (390, 579), (855, 903), (1047, 1158)]:
    ev("hold creak bed", fr(a), bed(creak(fr(b) - fr(a), R, 18, 26) * 0.25 + hum(R, fr(b) - fr(a), 45) * 0.6, fr(a), fr(b)), 0.5)
ev("beach waves", fr(579), bed(water_bed(fr(650) - fr(579), R, 1.0), fr(579), fr(650)), 0.5)
ev("cinema rumble", fr(650), bed(lp(colored(ns(fr(726) - fr(650)), R, 1.2), 400) * 0.4 + babble(fr(726) - fr(650), R, 140, 1.0) * 0.05, fr(650), fr(726)), 0.5)
ev("maze hum", fr(1293), bed(hum(R, fr(1434) - fr(1293), 60), fr(1293), fr(1434)), 0.35)
ev("sub hum", fr(1434), bed(hum(R, fr(1586) - fr(1434), 50) * 1.2, fr(1434), fr(1586)), 0.6)

# ---------------------------------------------------------------- 1 hook
ev("patch lift boing", BUT + 0.3, boing(R, 0.5, 220, 640), 0.5)
board_pop(MISSING - 0.05, 79)
ev("eye sparkle", EYE1 - 0.05, sparkle_chime(R), 0.45)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)
board_pop(CARIB - 0.05, 76)
board_pop(Y1700 - 0.07, 81)
ev("blinding shimmer", fr(153), seq([(k * 0.05, glock(m2f(88 + (k % 3) * 3), 0.35, R, 1.0)) for k in range(8)]), 0.4)
board_pop(BLINDING - 0.07, 84)
# ---------------------------------------------------------------- 4 below deck
ev("drop to dark", fr(201) - 0.05, whoosh(0.4, R, 0.5, 300, 1200), 0.4)
ev("drips", fr(201), drips(R, 1.5, 3), 0.4)
board_pop(PITCH - 0.07, 64)
# ---------------------------------------------------------------- 5-6 attack
for i in range(4):
    ev("cannon", ATTACKS + i * 0.08, cannon(R), 0.9, 0.3 - 0.2 * i)
for i in range(3):
    ev("hit wood", ATTACKS + 0.4 + i * 0.1, wood_crack(R), 0.5, 0.4)
ev("pirates cheer", STORMS - 0.2, hurrah(R, 160, 1.0), 0.6)
for i in range(6):
    ev("swing whoosh", STORMS - 0.2 + i * 0.12, whoosh(0.4, R, 0.5, 500, 2400), 0.3, R.uniform(-0.5, 0.5))
for i in range(10):
    ev("sword clink", 10.8 + i * 0.22 + R.uniform(0, 0.05), clink(R, R.uniform(2400, 3600)), 0.35, R.uniform(-0.6, 0.6))
ev("merchant whoa", ATTACKS + 0.3, whoa(R), 0.4, 0.5)
ev("jump whoosh", JUMP + 0.1, whoosh(0.5, R, 0.4, 900, 300), 0.5)
board_pop(HATCH_T - 0.07, 74)
# ---------------------------------------------------------------- 7-8 hold
ev("landing", 13.2, thud(R, 90, 0.4, 1.0), 0.7)
ev("gold sparkle", GOLD - 0.05, sting(R, [84, 88, 91], 0.07), 0.5)
board_pop(GOLD - 0.07, 81)
board_pop(POWDER - 0.07, 72)
ev("enemy sting", ENEMY - 0.05, brass(m2f(41), 0.6, 0.7, R, "tuba", fall=-2.0), 0.6)
board_pop(ENEMY - 0.05, 69)
ev("lights out", NOTHING - 0.4, seq([(0, glock(m2f(72), 0.5, R, 1.0)), (0.16, glock(m2f(67), 0.5, R, 1.0)), (0.32, glock(m2f(60), 0.5, R, 1.4))]), 0.45)
board_pop(ABS - 0.05, 60)
ev("blinks", 18.9, seq([(0, click(R, 2600)), (0.4, click(R, 2600))]), 0.4)
# ---------------------------------------------------------------- 9-10 beach + cinema
for k in range(7):
    ev("sand steps", 19.4 + k * 0.33, stroll_step(R, 0.7), 0.3)
ev("door whoosh", fr(650) - 0.1, whoosh(0.3, R, 0.4, 400, 1500), 0.4)
for k in range(6):
    ev("cinema steps", 21.8 + k * 0.32, stroll_step(R, 0.4), 0.35)
ev("OUCH", TOES - 0.02, oof(R, "oof", 210, 1.0), 0.8, 0.2)
ev("toe squish", TOES - 0.04, squelch(R, 0.3), 0.5)
board_pop(TOES - 0.05, 84)
# ---------------------------------------------------------------- 11 eye meter
ev("meter rise", SWITCH, seq([(k * 0.26, glock(m2f(60 + k * 2), 0.35, R, 0.6)) for k in range(9)]), 0.4)
board_pop(MIN20 - 0.07, 77)
# ---------------------------------------------------------------- 12 fight
for k in range(5):
    ev("sword clang", SWORD - 0.05 + k * 0.28, clank(R, 900 + 120 * k, 1.0), 0.45, R.uniform(-0.4, 0.4))
board_pop(WAIT - 0.07, 70)
ev("nope horn", WAIT + 0.3, brass(m2f(43), 0.5, 0.5, R, "tuba", fall=-5.0), 0.45)
# ---------------------------------------------------------------- 13-14 the theory + flip
board_pop(THEORY - 0.07, 76)
ev("night panel", DARK2 - 0.07, seq([(0, pop(R)), (0.03, glock(m2f(84), 0.5, R, 1.4)), (0.12, glock(m2f(91), 0.4, R, 1.4))]), 0.5)
ev("jump 2 whoosh", JUMP2, whoosh(0.4, R, 0.4, 900, 300), 0.45)
ev("landing 2", JUMP2 + 0.35, thud(R, 85, 0.4, 1.0), 0.7)
ev("flip pop", PATCH2 - 0.05, boing(R, 0.4, 300, 700), 0.5)
board_pop(PATCH2 - 0.07, 79)
ev("reveal shimmer", SUDDENLY - 0.05, seq([(k * 0.06, glock(m2f(m), 0.5, R, 1.2)) for k, m in enumerate([72, 76, 79, 84, 88])]), 0.55)
board_pop(SEE - 0.07, 86)
ev("see cheer", SEE + 0.05, hurrah(R, 170, 1.0) * 0.5, 0.35)
# ---------------------------------------------------------------- 15-16
board_pop(EACH - 0.07, 79)
ev("sad trombone", UNLUCKY + 0.2, brass(m2f(46), 0.7, 0.45, R, "tuba", fall=-4.0), 0.4)
ev("page flip", 40.8, whoosh(0.25, R, 0.3, 1500, 5000), 0.35)
board_pop(WROTE - 0.07, 70)
# ---------------------------------------------------------------- 17 the maze
for k in range(12):
    ev("maze steps", 43.5 + k * 0.33, stroll_step(R, 0.5), 0.3)
board_pop(Y2007 - 0.07, 76)
board_pop(TV - 0.07, 79)
ev("stamp", PLAUSIBLE - 0.05, thud(R, 120, 0.3, 1.2), 0.7)
ev("plausible fanfare", PLAUSIBLE, sting(R, [72, 76, 79, 84], 0.08), 0.6)
# ---------------------------------------------------------------- 18 the sub
for t0 in (48.0, 50.2, 52.4):
    ev("sonar ping", t0, sonar(R), 0.45, -0.2)
board_pop(RED - 0.07, 74)
# ---------------------------------------------------------------- 19-20
ev("dhow wind", fr(1586), bed(breeze(fr(1708) - fr(1586), R, 1.0), fr(1586), fr(1708)), 0.4)
board_pop(REAL - 0.07, 77)
board_pop(LOSE - 0.07, 72)
ev("battle drum", BATTLE - 0.05, st(timpani(m2f(38), 0.8, R, 1.6)), 0.5)
ev("battle clang", BATTLE, clank(R, 700, 1.0), 0.4)
ev("patch boing", PATCH4 - 0.9, boing(R, 0.4, 260, 640), 0.45)
ev("end laugh", JUST, hurrah(R, 180, 1.0) * 0.6, 0.35)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.2, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original)
mus = np.zeros((2, N))


def day_section(t0, t1, vel=0.65, tune=True, transpose=0, bpm=120, minor=False):
    beat = 60 / bpm
    PROG = [(45, [57, 60, 64]), (40, [56, 59, 64]), (45, [57, 60, 64]), (38, [57, 62, 65])] if minor else [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    TUNE = [69, 72, 74, 76, 74, 72, 69, None, 67, 69, 72, 69, 64, None, 69, None] if minor else [72, 76, 79, 76, 74, 72, 74, None, 76, 74, 72, 71, 72, None, 67, None]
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


day_section(0.0, 6.6, 0.6, minor=True, bpm=126, transpose=2)
for k, ch in enumerate([[38, 45, 50], [37, 44, 49]]):
    place(mus, st(pad([m2f(m) for m in ch], 0.8, 0.35, R, att=0.2, rel=0.5)), 6.7 + k * 0.8, 0.35)
day_section(8.3, 12.4, 0.66, minor=True, bpm=138, transpose=2)
place(mus, st(timpani(m2f(38), 0.9, R, 1.6)), ATTACKS, 0.4)
day_section(12.45, 16.4, 0.4, tune=False, minor=True, bpm=100, transpose=2)
for k, ch in enumerate([[38, 45, 53], [36, 43, 51]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.0, 0.3, R, att=0.4, rel=0.8)), 16.5 + k * 1.2, 0.35)
day_section(19.3, 24.1, 0.5, bpm=120, transpose=5)
day_section(24.2, 30.0, 0.4, tune=False, transpose=0, bpm=104)
day_section(30.1, 38.6, 0.55, bpm=124, transpose=2)
day_section(38.65, 43.1, 0.45, tune=False, transpose=-3, bpm=110)
day_section(43.15, 47.8, 0.55, bpm=124)
day_section(47.85, 52.9, 0.38, tune=False, minor=True, bpm=96)
day_section(52.95, 56.9, 0.55, minor=True, bpm=126, transpose=2)
for k, ch in enumerate([[50, 57, 62, 66], [43, 50, 59, 62], [45, 52, 61, 64], [50, 57, 62, 69]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.1, 0.5, R, att=0.3, rel=0.8)), 57.0 + k * 0.9, 0.45)
for k, m in enumerate([74, 78, 81, 86]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), 58.9 + k * 0.14, 0.22)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "pirate", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "pirate", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "PirateShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Why Pirates Really Wore Eye Patches sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
