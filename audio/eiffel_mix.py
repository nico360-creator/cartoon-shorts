# Sound for "The Tower Paris Almost Scrapped" (Eiffel): synthesized SFX timed to src/videos/eiffel/story.ts + an original
# light march score, ducked under the voice. Standard mix: music +3 dB, SFX -6 dB, voice unchanged; -15 LUFS master.
# Usage: python audio/eiffel_mix.py -> out/eiffel/audio/{mix,stem_*}.wav + audio-final/EiffelShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "eiffel", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 1960
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(1889)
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



# ---------------------------------------------------------------- picture constants (mirrored from eiffel/story.ts)
RADIO0, Y1889, GUSTAVE, M300, RIVETS = 2.08, 3.3, 4.4, 7.46, 8.56
HATES, SIGN, USELESS, MONSTER = 9.92, 11.92, 13.12, 13.64
WRITER, LUNCH, COULDNT, ONLY = 14.56, 15.74, 18.12, 17.0
PERMIT, Y20, Y1909, TORN, SCRAP = 19.88, 20.7, 21.84, 23.3, 24.38
CLEVER, LAB, WEATHER, DROP, AIR = 25.72, 27.34, 28.28, 30.14, 31.7
IDEA, ARMY, STRING, SUMMIT = 33.06, 34.28, 34.48, 35.84
WHY, SHOUT1, NOTHING, SHOUT2, CLEARS = 36.24, 37.56, 39.32, 40.32, 41.68
SAME, HIGHER, NOBODY, TALL300 = 43.06, 44.74, 46.86, 47.84
SHIPS, LUCKY, UNLUCKY, SEVENTY = 49.86, 50.74, 52.08, 53.92
WW1, ENEMY, INTERCEPT, CATCH, MATA = 55.24, 56.88, 58.02, 59.22, 60.24
EAR = 63.04
SHOT_A = [0, 96, 298, 436, 570, 748, 982, 1084, 1290, 1470, 1520, 1648, 1770, 1838]
INNER_CUTS = [56, 132, 212, 250, 650, 838, 893, 1336]
CUTS = [fr(f) for f in SHOT_A[1:] + INNER_CUTS]
FLASH = fr(96)


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)


def radio_zap(r, d=0.9):
    """crackly radio buzz with a falling whistle"""
    t = tt(d)
    f = 1800 - 900 * t / d
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + bp(r.standard_normal(len(t)), 1500, 6000) * (smooth_noise(len(t), r, 0.01) > 0.2) * 0.35
    return fades(y, 0.005, 0.15)


def morse(r, pattern, unit=0.07, f=880):
    parts, tm = [], 0.0
    for c in pattern:
        if c == " ":
            tm += unit * 3
            continue
        d = unit * (3 if c == "-" else 1)
        tt_ = tt(d)
        parts.append((tm, fades(np.sin(2 * np.pi * f * tt_) * 0.4, 0.004, 0.004)))
        tm += d + unit
    return seq(parts)


def shout(r, f=300, d=0.5):
    t = tt(d)
    f0 = f * (1 + 0.15 * np.sin(np.pi * t / d))
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * 0.15 + np.sin(2 * np.pi * np.cumsum(f0) / SR) * 0.3
    return fades(bp(y, 300, 3500) * np.sin(np.pi * t / d) ** 0.6, 0.02, 0.08)


def horn(r, d=1.4):
    t = tt(d)
    y = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(110, 1.0), (220, 0.5), (330, 0.3), (165, 0.4)])
    return fades(lp(y, 1200) * 0.35, 0.15, 0.3)


# ---------------------------------------------------------------- beds
ev("park breeze", 0.0, bed(breeze(fr(1084), R, 0.6) + babble(fr(1084), R, 150, 0.6) * 0.05, 0, fr(1084)), 0.35)
for t0 in (1.0, 6.0, 26.0, 51.0):
    ev("birds", t0, bird_chirps(1.5, R), 0.2, R.uniform(-0.5, 0.5))
ev("street bed", fr(1084), bed(babble(fr(1290) - fr(1084), R, 160, 0.8) * 0.06 + breeze(fr(1290) - fr(1084), R, 0.5), fr(1084), fr(1290)), 0.35)
ev("sea bed", fr(1470), bed(water_bed(fr(1520) - fr(1470), R, 0.8), fr(1470), fr(1520)), 0.5)
ev("gull", fr(1475), gull(R), 0.3, 0.3)
ev("night hum", fr(1648), bed(hum(R, fr(1838) - fr(1648), 50) * 0.6 + breeze(fr(1838) - fr(1648), R, 0.5), fr(1648), fr(1838)), 0.4)

# ---------------------------------------------------------------- 1 hook
for k in range(6):
    ev("crowbar clank", 0.5 + k * 0.27, clank(R, 520 + 60 * (k % 3), 0.8), 0.35, R.uniform(-0.4, 0.4))
board_pop(0.23, 72)
ev("tilt whoosh", fr(56) - 0.1, whoosh(0.5, R, 0.5, 400, 2600), 0.45)
ev("radio zap", RADIO0 - 0.05, radio_zap(R, 1.0), 0.55)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)
# ---------------------------------------------------------------- 2 1889
board_pop(Y1889 - 0.03, 76)
ev("build rumble", 4.2, rumble(R, 3.0, 40, 0.6), 0.45)
for k in range(10):
    ev("build clank", 4.3 + k * 0.29, clank(R, 380 + 40 * (k % 4), 0.6), 0.25, R.uniform(-0.5, 0.5))
ev("crowd hurrah", 5.3, hurrah(R, 160, 1.0), 0.5)
board_pop(M300 - 0.05, 84)
board_pop(RIVETS - 0.05, 79)
for k in range(12):
    ev("rivet hammer", fr(250) + 0.05 + k * 0.14, clink(R, R.uniform(2200, 3400)), 0.4, R.uniform(-0.4, 0.4))
# ---------------------------------------------------------------- 3 protest
ev("crowd grumble", HATES - 0.05, babble(3.5, R, 120, 1.0) * 0.4, 0.45)
ev("pen scratch", SIGN - 0.05, scrape(R, 0.4, 2000, 6000, 0.3), 0.35)
board_pop(USELESS - 0.05, 70)
ev("boo horn", USELESS + 0.05, brass(m2f(43), 0.5, 0.5, R, "tuba", fall=-3.0), 0.4)
board_pop(MONSTER - 0.05, 67)
ev("boo horn 2", MONSTER + 0.05, brass(m2f(40), 0.6, 0.55, R, "tuba", fall=-4.0), 0.45)
# ---------------------------------------------------------------- 4 lunch
ev("cutlery", LUNCH - 0.05, seq([(0, clink(R, 3600)), (0.3, clink(R, 3100)), (0.7, clink(R, 3800))]), 0.35)
ev("wind up high", fr(436), bed(breeze(fr(570) - fr(436), R, 0.9), fr(436), fr(570)), 0.3)
board_pop(ONLY - 0.05, 81)
ev("content chime", COULDNT, sting(R, [79, 84, 88], 0.08), 0.45)
# ---------------------------------------------------------------- 5 permit
ev("paper rustle", PERMIT, scrape(R, 0.35, 1500, 5000, 0.3), 0.35)
board_pop(Y20 - 0.05, 74)
ev("clock tick", Y20 + 0.3, tick(R, 0.9, 6), 0.4)
board_pop(Y1909 - 0.05, 62)
ev("doom sting", Y1909 - 0.05, brass(m2f(38), 0.9, 0.7, R, "tuba", fall=-2.0), 0.55)
for k in range(7):
    ev("work boots", 22.3 + k * 0.27, stroll_step(R, 0.7), 0.35)
ev("scrap clang", SCRAP - 0.05, seq([(0, clank(R, 340, 1.0)), (0.12, thud(R, 110, 0.4, 0.8))]), 0.6)
board_pop(SCRAP - 0.03, 60)
# ---------------------------------------------------------------- 6 lab
ev("idea ding", CLEVER - 0.05, glock(m2f(91), 0.7, R, 1.2), 0.55)
board_pop(LAB - 0.05, 79)
ev("summit wind", fr(838), bed(breeze(fr(893) - fr(838), R, 1.2), fr(838), fr(893)), 0.45)
ev("anemometer whirr", fr(838), bed(bp(R.standard_normal(ns(fr(893) - fr(838))), 600, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 4.3 * tt(fr(893) - fr(838)))) * 0.25, fr(838), fr(893)), 0.35)
ev("drop whistle", DROP, seq([(0, np.sin(2 * np.pi * np.cumsum(1400 - 900 * tt(2.0) / 2.0) / SR) * np.exp(-tt(2.0) * 0.2) * 0.25)]), 0.45)
ev("plate whoosh", DROP + 0.8, whoosh(1.2, R, 0.5, 600, 2600), 0.4)
ev("plate land", DROP + 2.0, seq([(0, thud(R, 140, 0.35, 0.9)), (0.01, clank(R, 820, 0.6))]), 0.5)
board_pop(30.4, 76)
# ---------------------------------------------------------------- 7 wires
ev("idea ding 2", IDEA - 0.05, glock(m2f(93), 0.7, R, 1.2), 0.55)
ev("army hup", ARMY, hurrah(R, 150, 0.8) * 0.5, 0.35)
ev("tilt up whoosh", fr(1030), whoosh(0.9, R, 0.45, 300, 1800), 0.4)
ev("wire zing", STRING, seq([(k * 0.12, np.sin(2 * np.pi * (2400 - 400 * k) * tt(0.6)) * np.exp(-tt(0.6) / 0.15) * 0.3) for k in range(4)]), 0.4)
ev("radio zap 2", SUMMIT - 0.1, radio_zap(R, 1.0), 0.5)
# ---------------------------------------------------------------- 8 shouting
ev("HEY 1", SHOUT1 - 0.03, shout(R, 320, 0.45), 0.55, -0.3)
ev("HEY 1b", SHOUT1 + 0.9, shout(R, 330, 0.45), 0.45, -0.3)
ev("wall thud", SHOUT1 + 0.35, thud(R, 160, 0.25, 0.5), 0.3)
ev("huh", NOTHING - 0.03, brass(m2f(55), 0.4, 0.4, R, "tuba", fall=3.0), 0.35)
ev("climb whoosh", fr(1206) - 0.05, whoosh(0.4, R, 0.4, 400, 2200), 0.4)
ev("HEY 2", SHOUT2 - 0.03, shout(R, 340, 0.6), 0.6, -0.3)
ev("echo HEY", SHOUT2 + 0.5, shout(R, 340, 0.5) * 0.4, 0.4, 0.3)
ev("heard ding", CLEARS + 0.25, sting(R, [84, 88, 91], 0.07), 0.5, 0.3)
# ---------------------------------------------------------------- 9 rings
ev("small beep", SAME, morse(R, ". . .", 0.06, 1200), 0.35)
ev("big boom pulse", HIGHER - 0.05, seq([(0, timpani(m2f(36), 0.9, R, 1.8)), (0, radio_zap(R, 1.4))]), 0.55)
board_pop(TALL300 - 0.05, 84)
# ---------------------------------------------------------------- 10 ship
ev("morse at sea", SHIPS - 0.5, morse(R, ".. -- .", 0.06, 990), 0.45)
ev("ship horn", SHIPS + 0.2, horn(R, 1.0), 0.35)
board_pop(SHIPS - 0.05, 86)
# ---------------------------------------------------------------- 11 lucky
ev("soldiers cheer", LUCKY, hurrah(R, 170, 1.0), 0.55, -0.3)
ev("sad trombone", UNLUCKY + 0.1, brass(m2f(46), 0.8, 0.5, R, "tuba", fall=-5.0), 0.45, 0.3)
board_pop(SEVENTY - 0.05, 72)
# ---------------------------------------------------------------- 12-13 WWI + spy
board_pop(WW1 - 0.05, 62)
ev("war drum", WW1 - 0.05, st(timpani(m2f(36), 0.8, R, 1.6)), 0.45)
ev("enemy morse", ENEMY - 0.05, morse(R, "-.- --. .-.. -", 0.055, 760), 0.45, -0.4)
ev("crackle", ENEMY, radio_zap(R, 1.2), 0.3, -0.4)
ev("stamp", INTERCEPT - 0.05, thud(R, 120, 0.3, 1.2), 0.65)
board_pop(INTERCEPT - 0.03, 79)
ev("caught hit", CATCH - 0.05, seq([(0, thud(R, 90, 0.4, 1.0)), (0.0, clank(R, 600, 0.7))]), 0.6)
board_pop(CATCH - 0.03, 67)
ev("gasp", CATCH + 0.05, whoa(R), 0.4)
# ---------------------------------------------------------------- 14 end
ev("golden radio", 61.0, radio_zap(R, 1.2) * 0.6, 0.35)
ev("ear boing", EAR - 0.05, boing(R, 0.5, 240, 620), 0.55)
ev("ear sparkle", EAR + 0.1, sparkle_chime(R), 0.45)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.2, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music (original, a light musette-flavoured waltz-march)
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



day_section(0.0, 3.2, 0.6, bpm=132, transpose=0, minor=True)
day_section(3.3, 9.8, 0.62, bpm=124, transpose=2)
day_section(9.9, 14.4, 0.5, tune=False, minor=True, bpm=112)
day_section(14.5, 19.0, 0.5, bpm=108, transpose=5)
day_section(19.05, 24.9, 0.45, tune=False, minor=True, bpm=100, transpose=-2)
day_section(25.0, 36.1, 0.58, bpm=126, transpose=2)
day_section(36.2, 43.0, 0.45, bpm=116, transpose=0)
day_section(43.05, 50.6, 0.6, bpm=128, transpose=3)
day_section(50.7, 54.9, 0.55, bpm=124, transpose=2)
day_section(54.95, 61.2, 0.4, tune=False, minor=True, bpm=104, transpose=-3)
for k, ch in enumerate([[48, 55, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 67]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.0, 0.5, R, att=0.3, rel=0.8)), 61.3 + k * 0.85, 0.45)
for k, m in enumerate([72, 76, 79, 84]):
    place(mus, pan(glock(m2f(m), 0.5, R, 1.4), 0.3), EAR + k * 0.14, 0.22)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "eiffel", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "eiffel", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "EiffelShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Tower Paris Almost Scrapped sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
