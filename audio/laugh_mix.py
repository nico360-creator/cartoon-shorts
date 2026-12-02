# Sound for "The Laughter Epidemic" (Tanganyika 1962): synthesized SFX timed to src/videos/laugh/story.ts + an original
# light marimba score, ducked under the voice. Standard mix: music +3 dB, SFX -6 dB, voice unchanged; -15 LUFS master.
# Usage: python audio/laugh_mix.py -> out/laugh/audio/{mix,stem_*}.wav + audio-final/LaughShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import vox, vowel_track, _track, water_bed, whoosh, oof, babble, bird_chirps, stroll_step, hammer_hit, creak, clink, wood_crack, breeze, hurrah, boot, bubbles, splash_big, flag_flutter, whoa, crickets

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "laugh", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2010
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

R = rng(1962)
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



# ---------------------------------------------------------------- picture constants (mirrored from laugh/story.ts)
GIGGLES, FOURTEEN, TANGA, INDEP, STRICT, KASHASHA, PERFECT = 2.02, 3.0, 4.38, 7.12, 7.9, 9.08, 10.72
JAN, THREEG, LAUGHING, CANTSTOP, NEXT, TEN, THIRTY, NINETYFIVE = 11.66, 12.52, 13.1, 14.06, 14.92, 15.5, 16.2, 16.76
TEACHERS, NOTONE, HOURS, DAYS, CRYING, FAINTING, SCREAMING = 18.66, 19.14, 21.82, 22.58, 23.18, 23.72, 24.22
MARCH, GIVESUP, HOME, STOPS, UNLUCKILY, TAKE = 25.08, 25.8, 26.84, 28.32, 29.42, 30.2
NSHAMBA, N217, START, MOTHERS, BROTHERS, NEIGHBOURS = 32.04, 32.68, 33.78, 34.94, 35.12, 35.5
REACHES, CLOSE14, THOUSAND = 36.6, 37.74, 38.94
BLOOD, FOOD, WATER, NOTHING, GERM, POISON = 40.9, 41.24, 41.62, 42.04, 42.52, 43.1
WHAT, STRESS, RULES, COUNTRY, EXPECT = 43.78, 44.72, 45.26, 45.98, 46.94
PRESSURE, TENSION, SYMPTOMS, SPREAD, SEEN = 49.22, 50.48, 51.22, 51.92, 52.74
YAWN, YAWNS, YOU, IMAGINE, WONTSTOP, FORDAYS = 53.84, 54.3, 55.42, 56.22, 57.06, 57.64
PSYCHO, TODAY, HELPED, CLOSING, CURE, LAUGH = 59.22, 60.76, 61.94, 62.7, 64.06, 65.08
SHOT_A = [0, 131, 350, 556, 606, 747, 825, 940, 1078, 1204, 1308, 1600, 1748, 1840]
INNER_CUTS = [235, 446, 881, 1446]
CUTS = [fr(f) for f in SHOT_A[1:] + INNER_CUTS]
FLASH = fr(131)


def mixdown(xs, d=1.2):
    out = np.zeros((2, ns(d)))
    for x in xs:
        n = min(out.shape[1], x.shape[1]); out[:, :n] += x[:, :n]
    return out


def board_pop(t, note=79, p=0.0, g=0.5):
    ev("board", t, seq([(0, pop(R)), (0.02, glock(m2f(note), 0.55, R, 0.9))]), g, p)


def giggle(r, dur, base=None, scale=None, rate=None):
    """one girl laughing: aspirated 'ha / hee' syllables, pitch falling over each run, breath catches between runs"""
    base = base or r.uniform(250, 340)
    scale = scale or r.uniform(1.12, 1.25)
    rate = rate or r.uniform(6.5, 8.5)
    n = ns(dur)
    t = np.arange(n) / SR
    fp, ap, segs = [(0, 1.0)], [(0, 0.0)], [(0, "a")]
    tm = r.uniform(0, 0.15)
    while tm < dur - 0.1:
        run = int(r.integers(3, 8))
        v = ["a", "ae", "i", "e"][int(r.integers(4))]
        for k in range(run):
            L = 1 / rate * r.uniform(0.85, 1.15)
            if tm + L > dur:
                break
            hi = 1.25 - 0.06 * k + r.uniform(-0.04, 0.04)
            segs.append((tm + L * 0.5, v))
            fp += [(tm, hi * 1.05), (tm + L * 0.7, hi * 0.92)]
            ap += [(tm, 0.0), (tm + L * 0.15, 0.35), (tm + L * 0.3, 1.0), (tm + L * 0.65, 0.7), (tm + L * 0.85, 0.0)]
            tm += L
        tm += r.uniform(0.12, 0.35)   # in-breath
    fp.append((dur, 1.0)); ap.append((dur, 0.0)); segs.append((dur, "a"))
    f0 = base * _track(n, sorted(fp), t)
    amp = _track(n, sorted(ap), t)
    y = vox(f0, vowel_track(n, sorted(segs)), amp, r, scale, tilt=1.05, breath=0.55)
    h = bp(r.standard_normal(n), 900, 5000) * np.clip(np.gradient(amp) * SR * 0.03, 0, 1) * 0.6
    return fades(y + h, 0.01, 0.05)


def laugh_crowd(r, dur, people, base=(240, 340), g=1.0, spread=0.9):
    out = np.zeros((2, ns(dur)))
    for k in range(people):
        d = r.uniform(dur * 0.6, dur)
        x = giggle(r, d, r.uniform(*base))
        place(out, pan(x, r.uniform(-spread, spread)), r.uniform(0, dur - d + 0.01), r.uniform(0.5, 1.0) / np.sqrt(people))
    return out * g


def yawn(r, base=140, d=1.1):
    n = ns(d)
    t = np.arange(n) / SR
    f0 = base * _track(n, [(0, 1.3), (d * 0.3, 1.5), (d, 0.8)], t)
    amp = np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.3, 0, 1)
    return vox(f0, vowel_track(n, [(0, "a"), (d * 0.6, "o"), (d, "u")]), amp, r, 1.0, tilt=1.2, breath=0.6) * 0.8


def sob(r, d=1.2, base=320):
    y = np.zeros(ns(d))
    for k in range(int(d * 3)):
        L = 0.22
        n = ns(L); tt_ = np.arange(n) / SR
        f0 = base * _track(n, [(0, 1.2), (L, 0.9)], tt_)
        x = vox(f0, vowel_track(n, [(0, "u"), (L, "U")]), np.sin(np.pi * tt_ / L), r, 1.2, breath=0.7)
        i = ns(k / 3)
        y[i:i + n] += x[: len(y) - i]
    return y * 0.6


def scream(r, d=0.8, base=520):
    n = ns(d); t = np.arange(n) / SR
    f0 = base * _track(n, [(0, 1.0), (0.1, 1.25), (d, 1.05)], t) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))
    amp = np.clip(t / 0.04, 0, 1) * np.clip((d - t) / 0.15, 0, 1)
    return vox(f0, vowel_track(n, [(0, "a"), (d, "ae")]), amp, r, 1.25, tilt=0.8, breath=0.3) * 0.7


def school_bell(r, n=6):
    return seq([(k * 0.18, fades(modal(0.6, [(1180, 1.0, 0.5), (2830, 0.5, 0.3), (4100, 0.3, 0.2)], r) * 0.4, 0.001, 0.1)) for k in range(n)])


def thump_fall(r):
    return seq([(0, thud(r, 80, 0.4, 1.0)), (0.05, thud(r, 140, 0.25, 0.5))])


def gate_clang(r):
    return seq([(0, clank(r, 310, 1.0)), (0.05, thud(r, 110, 0.4, 0.7)), (0.25, clank(r, 620, 0.4))])


# ---------------------------------------------------------------- beds
ev("class giggles", 0.0, laugh_crowd(R, fr(131), 14), 0.75)
ev("yard bed", fr(131), bed(breeze(fr(350) - fr(131), R, 0.5) + babble(fr(350) - fr(131), R, 200, 1.1) * 0.04, fr(131), fr(350)), 0.35)
ev("cheer", INDEP - 0.05, mixdown([pan(hurrah(R, R.uniform(150, 280), R.uniform(1.0, 1.2)), R.uniform(-0.7, 0.7)) * 0.4 for _ in range(8)]), 0.55)
ev("flag flutter", TANGA, flag_flutter(3.5, R), 0.3)
ev("three giggle", THREEG - 0.05, laugh_crowd(R, CANTSTOP + 0.8 - THREEG, 3, spread=0.3), 0.7)
ev("ten", TEN - 0.05, laugh_crowd(R, THIRTY - TEN + 0.2, 8), 0.7)
ev("thirty", THIRTY - 0.05, laugh_crowd(R, NINETYFIVE - THIRTY + 0.2, 14), 0.8)
ev("all", NINETYFIVE - 0.05, laugh_crowd(R, fr(606) - NINETYFIVE, 22), 0.85)
ev("verandah laughs", fr(606), laugh_crowd(R, CRYING - fr(606), 6), 0.6)
ev("sobs", CRYING - 0.05, pan(sob(R, 2.0), -0.4), 0.45)
ev("faint thump", FAINTING + 0.05, thump_fall(R), 0.6)
ev("scream", SCREAMING - 0.03, pan(scream(R, 0.8), 0.4), 0.5)
ev("leave steps bed", fr(747), bed(babble(fr(825) - fr(747), R, 230, 1.2) * 0.05 + breeze(fr(825) - fr(747), R, 0.4), fr(747), fr(825)), 0.35)
for k in range(10):
    ev("cases", MARCH + 0.1 + k * 0.25, stroll_step(R, 0.6), 0.25, R.uniform(-0.5, 0.5))
ev("quiet room tone", fr(825), bed(lp(colored(ns(fr(881) - fr(825)), R, 1.5), 400) * 0.06, fr(825), fr(881)), 0.3)
ev("phew", STOPS + 0.1, whoa(R, 180, 0.45), 0.3)
ev("road laughs", fr(881), laugh_crowd(R, fr(940) - fr(881), 5), 0.6)
ev("road birds", fr(881), bird_chirps(1.8, R), 0.25)
ev("village bed", fr(940), bed(breeze(fr(1078) - fr(940), R, 0.5) + babble(fr(1078) - fr(940), R, 180, 1.0) * 0.04, fr(940), fr(1078)), 0.35)
ev("girls home", fr(940), laugh_crowd(R, START - fr(940), 3, spread=0.3), 0.5)
ev("village laughs", START - 0.05, laugh_crowd(R, fr(1078) - START, 12, base=(150, 320)), 0.7)
ev("mothers", MOTHERS - 0.05, laugh_crowd(R, 1.2, 4, base=(200, 260)), 0.6)
ev("brothers", BROTHERS - 0.05, laugh_crowd(R, 1.0, 4, base=(220, 330)), 0.6)
ev("neighbours", NEIGHBOURS - 0.05, laugh_crowd(R, 0.9, 5, base=(110, 160)), 0.6)
ev("aerial wind", fr(1078), bed(breeze(fr(1204) - fr(1078), R, 0.9), fr(1078), fr(1204)), 0.45)
for k in range(7):
    ev("far laughs", REACHES - 0.3 + k * 0.32, laugh_crowd(R, 1.4, 3), 0.35, R.uniform(-0.6, 0.6))
ev("clinic tone", fr(1204), bed(lp(colored(ns(fr(1308) - fr(1204)), R, 1.5), 500) * 0.06, fr(1204), fr(1308)), 0.3)
ev("patients", fr(1204), laugh_crowd(R, fr(1308) - fr(1204), 3, spread=0.5), 0.3, 0.3)
ev("vial clink", BLOOD - 0.05, clink(R, 3600), 0.4)
ev("bowl clink", FOOD - 0.05, clink(R, 2400), 0.4)
ev("water slosh", WATER - 0.05, bubbles(0.4, R, 30) * 0.5, 0.4)
ev("nothing buzzer", NOTHING - 0.05, brass(m2f(43), 0.5, 0.6, R, "tuba", fall=-2.0), 0.45)
ev("cross 1", GERM + 0.1, pop(R), 0.4)
ev("cross 2", POISON + 0.1, pop(R), 0.4)
ev("class tone", fr(1308), bed(lp(colored(ns(fr(1446) - fr(1308)), R, 1.5), 400) * 0.05, fr(1308), fr(1446)), 0.3)
ev("stress sting", STRESS - 0.05, seq([(0, timpani(m2f(38), 0.7, R, 1.0)), (0, brass(m2f(50), 0.5, 0.5, R, "tuba", fall=-1.0))]), 0.5)
ev("book thumps", EXPECT, seq([(k * 0.125, thud(R, 160, 0.15, 0.5)) for k in range(6)]), 0.4)
ev("yard tone", fr(1446), bed(breeze(fr(1600) - fr(1446), R, 0.4), fr(1446), fr(1600)), 0.3)
ev("gauge creak", PRESSURE, creak(1.4, R, 60, 160) * 0.4, 0.3)
ev("first laugh", SYMPTOMS - 0.05, pan(giggle(R, 1.5), -0.5), 0.5)
for k in range(5):
    ev("chain laugh", SPREAD + k * 0.16, pan(giggle(R, 2.6 - k * 0.16), -0.3 + k * 0.15), 0.4)
ev("all laugh 2", SEEN - 0.05, laugh_crowd(R, fr(1600) - SEEN, 6), 0.5)
ev("village bed 2", fr(1600), bed(breeze(fr(1748) - fr(1600), R, 0.4), fr(1600), fr(1748)), 0.3)
ev("yawn 1", YAWNS - 0.05, pan(yawn(R, 130), -0.4), 0.5)
ev("yawn 2", YOU - 0.05, pan(yawn(R, 170), 0.4), 0.5)
for k in range(6):
    ev("yawns", WONTSTOP + k * 0.05, pan(yawn(R, R.uniform(120, 220), 1.4), -0.6 + k * 0.24), 0.25)
for k in range(15):
    ev("day ticks", WONTSTOP + k / 22, click(R, 2600) * 0.5, 0.25)
ev("clinic tone 2", fr(1748), bed(lp(colored(ns(fr(1840) - fr(1748)), R, 1.5), 500) * 0.06, fr(1748), fr(1840)), 0.3)
ev("evening bed", fr(1840), bed(breeze(fr(2010) - fr(1840), R, 0.5) + crickets(fr(2010) - fr(1840), R) * 0.3, fr(1840), fr(2010)), 0.3)
ev("gate clang", fr(1840) + 0.2, gate_clang(R), 0.45)
ev("cheer end", CLOSING + 0.1, mixdown([pan(hurrah(R, R.uniform(200, 320), 1.2, kid=True), R.uniform(-0.7, 0.7)) * 0.35 for _ in range(8)]), 0.5)
ev("end laughs", LAUGH - 0.15, laugh_crowd(R, fr(2010) - LAUGH + 0.1, 14), 0.75)
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)
ev("school bell", STRICT + 0.1, school_bell(R), 0.35, 0.3)
ev("school bell 2", fr(350) + 0.1, school_bell(R, 4), 0.3)

for t0, n in ((FOURTEEN, 62), (TANGA, 76), (INDEP, 79), (KASHASHA, 72), (PERFECT, 67), (JAN, 74), (TEN, 72), (THIRTY, 76), (NINETYFIVE, 79),
              (NOTONE, 67), (HOURS, 70), (DAYS, 65), (MARCH, 72), (GIVESUP, 62), (STOPS, 79), (TAKE, 74), (NSHAMBA, 72), (N217, 76),
              (MOTHERS, 79), (BROTHERS, 81), (NEIGHBOURS, 84), (CLOSE14, 62), (THOUSAND, 67), (NOTHING, 62), (RULES, 70), (COUNTRY, 74),
              (PRESSURE, 67), (WONTSTOP, 72), (PSYCHO, 76), (TODAY, 72), (HELPED, 74), (CLOSING, 84)):
    board_pop(t0 - 0.05, n)
for t0 in (CANTSTOP, WHAT, PSYCHO):
    ev("sparkle", t0, sparkle_chime(R), 0.3)

for c in CUTS:
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.2, R.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- music: original bouncy marimba tune (plucks) over bass + shaker
mus = np.zeros((2, N))
def section(t0, t1, vel=0.6, tune=True, transpose=0, bpm=118, minor=False):
    beat = 60 / bpm
    PROG = [(45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62]), (40, [52, 56, 59])] if minor else [(48, [60, 64, 67]), (53, [57, 60, 65]), (55, [59, 62, 67]), (48, [60, 64, 67])]
    TUNE = [72, 76, 79, 76, 77, 76, 74, None, 72, 74, 76, 79, 81, 79, 76, None] if not minor else [69, 72, 76, 72, 74, 72, 71, None, 69, 71, 72, 74, 76, 74, 71, None]
    for b in range(int((t1 - t0) / beat)):
        tm = t0 + b * beat
        bar, pos = divmod(b, 4)
        root, chord = PROG[bar % 4]
        place(mus, pan(brass(m2f(root + transpose), beat * 0.6, vel * (1 if pos % 2 == 0 else 0.6), R, "tuba"), -0.15), tm, 0.45)
        for h in range(2):
            sh = bp(R.standard_normal(ns(0.06)), 4000, 9000) * np.exp(-tt(0.06) / 0.015)
            place(mus, pan(sh, 0.4), tm + h * beat / 2, 0.12 * vel)
        if pos in (1, 3):
            for m in chord:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.45, R, 0.3), 0.2), tm + R.uniform(0, 0.008), 0.22)
        if tune:
            for h in range(2):
                m = TUNE[(b * 2 + h) % len(TUNE)]
                if m is not None:
                    place(mus, pan(glock(m2f(m + transpose - 12), vel * 0.5, R, 0.5), -0.3), tm + h * beat / 2, 0.2)


section(0.0, 4.3, 0.6, bpm=126)
section(4.4, 11.6, 0.6, bpm=118)
section(11.7, 20.2, 0.55, bpm=122, transpose=2)
section(20.3, 27.4, 0.5, tune=False, minor=True, bpm=96)
section(27.5, 31.3, 0.55, bpm=118)
section(31.4, 40.1, 0.6, bpm=124, transpose=2)
section(40.2, 48.1, 0.45, tune=False, minor=True, bpm=100)
section(48.2, 53.3, 0.55, minor=True, bpm=108)
section(53.4, 61.3, 0.45, tune=False, bpm=92)
section(61.4, 66.2, 0.6, bpm=124)
for k, ch in enumerate([[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 64, 72]]):
    place(mus, st(pad([m2f(m) for m in ch], 0.8, 0.45, R, att=0.2, rel=0.8)), 65.3 + k * 0.3, 0.4)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "laugh", "voice", "voice.wav"))
v = v.mean(0) if v.ndim > 1 else v
v = signal.resample_poly(v, SR, vsr)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "laugh", "voice", "words.json"), encoding="utf-8"))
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
write_wav(os.path.join(ROOT, "audio-final", "LaughShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# The Laughter Epidemic sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
