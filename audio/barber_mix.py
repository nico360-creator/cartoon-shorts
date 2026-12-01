# Sound for "The Phantom Barber": synthesized SFX timed to src/videos/barber/story.ts + an original score (a tiptoe
# pizzicato "sneak" in A minor for the night shots, the bouncy oom-pah in C for the day shots, a warm pad for the
# golden release), ducked under the voice. Standard mix: music +3 dB (bed ~-10 LU under the voice), SFX -6 dB, voice
# unchanged. Master to -15 LUFS integrated, look-ahead limiter (~-1.2 dBFS), exactly TOTAL/30 s, 48 kHz stereo.
# Usage: python audio/barber_mix.py -> out/barber/audio/{mix,stem_*}.wav + audio-final/BarberShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle, vibes
from sfx_gen import whoosh, oof, babble, bird_chirps, crickets, stroll_step, hammer_hit, creak, clink

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "barber", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2140
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

# ---- picture constants (mirrored from story.ts) ----
SNIP1, WAKE, SLICE0, SLICE1, SNIP2 = 6.22, 13.0, 17.9, 19.0, 19.46
SNIFF, NOWHERE, BONK, GAVEL1, GAVEL2, ARREST, BUNDLE, LIGHTS_OUT = 27.0, 28.55, 37.72, 42.25, 60.08, 53.45, 59.0, 69.22
SHOT_A = [0, 212, 351, 512, 688, 752, 872, 1033, 1156, 1200, 1290, 1530, 1575, 1693, 1795, 1900, 1955, 1995]
CUTS = [fr(f) for f in [110, 168, 296, 440, 575, 800, 955, 1085, 1130, 1352, 1434, 1840, 2050]] + [fr(f) for f in SHOT_A[1:]]
FLASH = fr(212)
NIGHT = [(0, 212), (351, 752), (1033, 1156), (1290, 1530), (1995, TOTAL)]

R = rng(1942)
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
def snip(r, g=1.0):
    """barber scissors: two quick bright metal clicks + a short shear"""
    a = modal(0.09, [(3100, 1.0, 0.015), (5200, 0.6, 0.01), (7400, 0.4, 0.008)], r)
    b = modal(0.09, [(2700, 1.0, 0.02), (4600, 0.6, 0.012)], r)
    sh = hp(r.standard_normal(ns(0.05)), 4000) * np.linspace(1, 0, ns(0.05)) * 0.5
    y = np.zeros(ns(0.16))
    y[:len(a)] += a
    y[ns(0.045):ns(0.045) + len(b)] += b * 0.8
    y[ns(0.03):ns(0.03) + len(sh)] += sh
    return fades(y * g, 0.0005, 0.02) * 0.6


def snore(r, d=2.4):
    t = tt(d)
    breath = np.clip(np.sin(np.pi * t / d), 0, 1) ** 1.5
    f = 70 + 15 * np.sin(np.pi * t / d)
    buzz = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + np.sin(2 * np.pi * np.cumsum(f) / SR)
    rasp = bp(r.standard_normal(len(t)), 150, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * f * t))
    return fades(lp(buzz * 0.5 + rasp, 1200) * breath, 0.05, 0.2) * 0.35


def tiptoe(r):
    d = 0.06
    t = tt(d)
    return fades(modal(d, [(900, 1.0, 0.012), (1700, 0.5, 0.008)], r)[:len(t)] * 0.4 + bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.01) * 0.3, 0.001, 0.01) * 0.5


def thud(r, f=90, dur=0.35, g=1.0):
    t = tt(dur)
    body = np.sin(2 * np.pi * f * t * (1 - 0.25 * t / dur)) * np.exp(-t / 0.08)
    knock = modal(dur, [(f * 2, 1.0, 0.05), (f * 4.6, 0.7, 0.04), (f * 8.3, 0.5, 0.03), (f * 14, 0.3, 0.02)], r) * 0.5
    return fades((body + knock[: len(t)] + lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.02) * 0.6) * g, 0.001, 0.05)


def bonk(r):
    """cartoon off-screen BONK: hollow wooden knock with a pitch drop + a ringing boing"""
    d = 0.9
    t = tt(d)
    k = thud(r, 140, d, 1.2)
    f = 520 * (1 - 0.35 * np.minimum(t, 0.4) / 0.4)
    boing = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 14 * t))) / SR) * np.exp(-t / 0.3) * 0.5
    return fades(k + boing, 0.0005, 0.1)


def screen_tear(r, d):
    t = tt(d)
    grit = bp(r.standard_normal(len(t)), 2500, 9000) * (0.5 + 0.5 * (np.sin(2 * np.pi * 26 * t) > 0))
    return fades(grit * 0.35, 0.02, 0.08)


def sniff(r):
    d = 0.14
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 1200, 5000) * np.sin(np.pi * t / d) ** 2, 0.005, 0.02) * 0.45


def whine(r, f0=900, d=0.9):
    t = tt(d)
    f = f0 * (1 + 0.25 * np.sin(np.pi * t / d)) * (1 - 0.3 * t / d)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return fades(bp(y, 400, 4000) * np.sin(np.pi * t / d) ** 0.7, 0.02, 0.1) * 0.25


def clank(r, f=420, g=1.0):
    return fades(modal(0.8, [(f, 1.0, 0.35), (f * 2.76, 0.7, 0.2), (f * 5.4, 0.4, 0.1), (f * 8.9, 0.25, 0.06)], r) * g, 0.0005, 0.1) * 0.5


def click(r, f=2200):
    return modal(0.08, [(f, 1.0, 0.02), (f * 1.9, 0.5, 0.015)], r)


def foghorn(r, d=2.2):
    t = tt(d)
    y = sum(np.sin(2 * np.pi * h * 98 * t) / h for h in range(1, 7))
    return fades(lp(y, 600) * np.clip(t / 0.3, 0, 1), 0.2, 0.6) * 0.18


def scratch(r, d):
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 3000, 8000) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t)) * 0.12, 0.05, 0.1)


def hum(d, f=120):
    t = tt(d)
    return fades((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * 0.06, 0.1, 0.2)


def rustle(r, d=0.6):
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 1500, 7000) * (0.5 + 0.5 * smooth_noise(len(t), r, 0.02)) * 0.4, 0.02, 0.1)


# ---------------------------------------------------------------- beds
for a, b in NIGHT:
    ta, tb = fr(a), fr(b)
    ev("crickets", ta, bed(crickets(tb - ta, R, 3), ta, tb), 0.5)
for a, b, dens in [(212, 351, 0.6), (752, 1033, 0.5), (1156, 1200, 0.6), (1575, 1795, 0.5), (1955, 1995, 0.4)]:
    ta, tb = fr(a), fr(b)
    ev("birds", ta, bed(bird_chirps(tb - ta, R, dens), ta, tb), 0.45)
# shipyard: distant riveting and clanks; workers' footsteps in the street
for k in range(9):
    ev("yard clank", fr(214) + k * 0.33 + R.uniform(0, 0.1), clank(R, R.uniform(300, 700), 0.5), 0.5, R.uniform(-0.6, 0.6))
for k in range(26):
    ev("crowd steps", fr(296) + k * 0.075, stroll_step(R, 0.4), 0.35, R.uniform(-0.7, 0.7))
ev("crowd chatter", fr(296), widen(sum(babble(fr(351) - fr(296), R, R.uniform(100, 180), R.uniform(0.95, 1.1)) for _ in range(4)) * 0.25, R, 12, 1.0), 0.35)

# ---------------------------------------------------------------- night 1: the hook
for k in range(int(3.5 * 3.2)):
    ev("tiptoe", 0.15 + k / 3.2, tiptoe(R), 0.8, -0.2 + 0.04 * k)
ev("snore", 3.7, snore(R), 0.8, -0.3)
for k in range(int(1.5 * 3.2)):
    ev("tiptoe (room)", fr(112) + k / 3.2, tiptoe(R), 0.7, 0.4 - 0.15 * k)
ev("snore 2", 6.3, snore(R, 2.0), 0.7, -0.3)
for tm in [5.4, 5.7, 5.95]:
    ev("scissor snick", tm, snip(R, 0.45), 0.6, -0.2)
ev("SNIP", SNIP1, snip(R, 1.2), 1.0, -0.1)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)

# ---------------------------------------------------------------- convent
ev("girl gasp", WAKE + 0.05, oof(R, "oh", 330, 1.25), 0.6, 0.2)
ev("window creak", 13.55, creak(0.7, R, 140, 220) * 0.5, 0.6, 0.6)
ev("exit whoosh", 14.2, whoosh(0.45, R, 0.5, 400, 2200), 0.5, 0.7)
ev("both girls gasp", fr(440) + 0.1, oof(R, "oh", 300, 1.3), 0.6, -0.2)
ev("lock sting", 16.14, glock(m2f(83), 0.6, R, 0.9), 0.5, 0.0)

# ---------------------------------------------------------------- the Peatties
ev("screen tear", SLICE0, screen_tear(R, SLICE1 - SLICE0 + 0.1), 0.9, 0.1)
for k in range(8):
    ev("slicing snicks", SLICE0 + k * 0.14, snip(R, 0.5), 0.5, 0.1)
for tm in [fr(578), fr(588) / 1.0 - 0.3]:
    ev("scissor snick", tm, snip(R, 0.45), 0.5, -0.3)
ev("SNIP 2", SNIP2, snip(R, 1.2), 1.0, -0.3)
ev("twin snore", 20.6, snore(R, 2.2), 0.8, 0.2)
for k in range(int(2.0 * 3.2)):
    ev("tiptoe away", fr(612) + k / 3.2, tiptoe(R), 0.6, -0.4 + 0.12 * k)
ev("footprint sting", 24.3, pluck(m2f(57), 0.7, R, 0.9) + 0 * 1, 0.6)
ev("footprint sting hi", 24.42, glock(m2f(76), 0.5, R, 1.2), 0.4)

# ---------------------------------------------------------------- bloodhounds
for k in range(10):
    ev("paws", fr(752) + k * 0.16, tiptoe(R) * 0.7, 0.5, 0.5 - 0.1 * k)
for k in range(14):
    ev("sniff", 26.75 + k * 0.13 + R.uniform(0, 0.03), sniff(R), 0.7, R.uniform(-0.4, 0.4))
ev("dog whine", NOWHERE + 0.05, whine(R), 0.7, -0.2)
ev("dog whine 2", NOWHERE + 0.35, whine(R, 760, 0.8), 0.6, 0.3)

# ---------------------------------------------------------------- reward + permits
ev("town murmur", fr(955), widen(sum(babble(fr(1033) - fr(955), R, R.uniform(110, 190), R.uniform(0.95, 1.1)) for _ in range(3)) * 0.2, R, 12, 1.0), 0.3)
ev("poster rustle", fr(905), rustle(R, 0.4), 0.6)
for i in range(6):
    ev("permit swish", fr(962 + 9 * i) - 0.05, whoosh(0.18, R, 0.4, 1200, 4500), 0.35, -0.6 + 0.24 * i)

# ---------------------------------------------------------------- the iron bar
for k in range(int(1.6 * 3.2)):
    ev("tiptoe", fr(1035) + k / 3.2, tiptoe(R), 0.7, 0.3 - 0.1 * k)
ev("scissors toss", fr(1070), whoosh(0.4, R, 0.5, 600, 3000), 0.5, 0.5)
ev("scissors land", fr(1084), clink(R, 2600, 0.15), 0.5, 0.7)
ev("couple snore", fr(1086), snore(R, 1.4), 0.6, -0.2)
ev("bar scrape", fr(1090), fades(bp(R.standard_normal(ns(0.5)), 900, 4000) * np.linspace(0.2, 1, ns(0.5)) * 0.25, 0.02, 0.05), 0.6)
ev("BONK", BONK, bonk(R), 1.2)
ev("light switch", BONK + 0.1, click(R, 1600), 0.5, 0.3)

# ---------------------------------------------------------------- judge, gavels
for G in [GAVEL1, GAVEL2]:
    ev("gavel", G, thud(R, 190, 0.35, 1.0) + np.pad(click(R, 1400), (0, ns(0.35) - ns(0.08))) * 0.5, 1.0)
    ev("gavel room", G + 0.01, lp(colored(ns(0.6), R, 1.0), 700) * np.exp(-tt(0.6) / 0.15) * 0.2, 0.6)

# ---------------------------------------------------------------- spy theory, the sleepless worker
ev("water lapping", fr(1290), bed(lp(colored(ns(2.1), R, 1.2), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * tt(2.1) * 0.7)) * 0.3, 0, 2.1), 0.6)
ev("foghorn", 43.4, foghorn(R), 0.6, -0.5)
ev("phantom snick", 44.5, snip(R, 0.6), 0.6, 0.4)
for k, tm in enumerate([49.6, 49.9, 50.15, 50.4, 50.9]):
    s = snip(R, 0.7)
    ev("ghost snip", tm, widen(s + np.pad(s[:-ns(0.03)], (ns(0.03), 0)) * 0.5, R, 10, 0.8), 0.55)
ev("heartbeat", 47.9, np.concatenate([thud(R, 55, 0.3, 0.5), np.zeros(ns(0.12)), thud(R, 50, 0.3, 0.4)]), 0.5)
ev("heartbeat 2", 48.9, np.concatenate([thud(R, 55, 0.3, 0.5), np.zeros(ns(0.12)), thud(R, 50, 0.3, 0.4)]), 0.5)

# ---------------------------------------------------------------- slow ships
ev("lazy hammer", 51.45, clank(R, 520, 0.8), 0.7, 0.2)
ev("standing snore", fr(1532), snore(R, 1.4), 0.6, -0.4)
ev("yawn", 52.0, oof(R, "oh", 150, 0.85), 0.5, 0.2)

# ---------------------------------------------------------------- the arrest, the hair
ev("door creak", 52.65, creak(0.6, R, 110, 160) * 0.5, 0.6, 0.2)
for k in range(10):
    ev("path steps", fr(1585) + k * 0.28, stroll_step(R, 0.5), 0.55, R.uniform(-0.4, 0.4))
ev("handcuffs", ARREST, click(R, 2600) + np.pad(click(R, 2300), (ns(0.06), 0))[:ns(0.08)], 0.7, 0.1)
ev("bush rustle", 57.6, rustle(R, 0.8), 0.7, -0.3)
ev("bundle sting", BUNDLE, glock(m2f(84), 0.7, R, 1.2), 0.5)
ev("bundle sting 2", BUNDLE + 0.12, glock(m2f(88), 0.6, R, 1.2), 0.4)

# ---------------------------------------------------------------- cell, polygraph, gate
ev("cell door clang", 61.25, clank(R, 230, 1.4), 1.0, 0.2)
ev("lock turn", 61.7, click(R, 1800), 0.6, 0.2)
ev("polygraph hum", fr(1900), hum(fr(1955) - fr(1900)), 0.8)
ev("needle scratch", fr(1900), scratch(R, fr(1955) - fr(1900)), 0.8)
ev("gate creak", 65.2, creak(1.0, R, 90, 130) * 0.6, 0.7)
for k in range(5):
    ev("free steps", fr(1960) + k * 0.28, stroll_step(R, 0.5), 0.45)

# ---------------------------------------------------------------- the end
for k in range(int(1.8 * 3.2)):
    ev("far tiptoe", fr(1997) + k / 3.2, tiptoe(R) * 0.5, 0.4, 0.2)
ev("sign flip", fr(2067), creak(0.35, R, 260, 340) * 0.4, 0.6, -0.4)
ev("sign swing", fr(2067) + 0.05, whoosh(0.2, R, 0.4, 600, 2500), 0.4, -0.4)
ev("door shut", 69.05, thud(R, 120, 0.3, 0.8), 0.8, -0.2)
ev("light switch off", LIGHTS_OUT, click(R, 1500), 0.8)

for c in CUTS:
    if abs(c - BONK) < 0.4:
        continue
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.22, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original)
mus = np.zeros((2, N))


def day_section(t0, t1, vel=0.65, tune=True, transpose=0):
    BPM = 118
    beat = 60 / BPM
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


def sneak(t0, t1, vel=0.6, transpose=0, tense=False):
    """tiptoe pizzicato in A minor: tuba on 1 and 3, staccato plucked melody, vibes on the downbeat"""
    BPM = 104
    beat = 60 / BPM
    BASS = [45, 40, 45, 40, 41, 40, 45, 44]
    MEL = [69, None, 72, None, 71, None, 69, None, 68, None, 71, None, 76, None, 75, 74,
           72, None, 69, None, 71, None, 68, None, 69, None, 64, None, 69, None, None, None]
    for b in range(int((t1 - t0) / beat)):
        tm = t0 + b * beat
        if b % 2 == 0:
            place(mus, pan(brass(m2f(BASS[(b // 2) % len(BASS)] - 12 + transpose), beat * 0.45, vel * 0.9, R, "tuba"), -0.2), tm, 0.5)
        for h in range(2):
            m = MEL[(b * 2 + h) % len(MEL)]
            if m is not None:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.7, R, 0.25, bright=0.35), 0.3), tm + h * beat / 2, 0.32)
        if b % 8 == 0:
            place(mus, pan(vibes(m2f(57 + transpose), vel * 0.4, R, 2.0), -0.3), tm, 0.18)
        if tense and b % 2 == 1:
            place(mus, pan(snare(vel * 0.2, R, 0.1, snappy=0.4), 0.1), tm, 0.15)


sneak(0.0, 6.95)
place(mus, pan(glock(m2f(81), 0.6, R, 1.0), 0.2), SNIP1, 0.25)
day_section(7.07, 11.6, 0.7)
sneak(11.7, 25.0, 0.55)
day_section(25.07, 34.3, 0.55, tune=False, transpose=5)
sneak(34.43, BONK - 0.05, 0.6, transpose=-2, tense=True)
place(mus, st(timpani(m2f(38), 0.7, R, 1.4)), BONK, 0.4)
day_section(38.6, 41.9, 0.5, tune=True, transpose=5)
place(mus, st(timpani(m2f(36), 0.9, R, 1.8)), GAVEL1, 0.45)
place(mus, st(cymbal(0.5, R, 1.4)), GAVEL1, 0.2)
sneak(43.0, 50.9, 0.5, tense=True)
day_section(51.0, 52.45, 0.45, tune=False)
day_section(52.55, 59.7, 0.6, tune=True, transpose=-3)
place(mus, st(timpani(m2f(36), 0.9, R, 1.8)), GAVEL2, 0.45)
day_section(60.4, 63.2, 0.45, tune=False, transpose=-3)
for k, ch in enumerate([[48, 55, 64, 67], [41, 48, 57, 60], [43, 50, 59, 62]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.4, 0.5, R, att=0.4, rel=0.7)), 63.35 + k * 1.05, 0.45)
for k, m in enumerate([72, 76, 79, 84]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), 65.45 + k * 0.16, 0.2)
sneak(66.45, LIGHTS_OUT - 0.05, 0.55)
place(mus, pan(pluck(m2f(45), 0.8, R, 1.2), -0.1), LIGHTS_OUT, 0.4)
place(mus, pan(vibes(m2f(69), 0.5, R, 2.2), 0.2), LIGHTS_OUT + 0.2, 0.2)
place(mus, pan(vibes(m2f(72), 0.45, R, 2.0), 0.2), LIGHTS_OUT + 0.35, 0.18)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "barber", "voice", "voice.wav"))
v = v.mean(0)
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "barber", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "BarberShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Phantom Barber sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
