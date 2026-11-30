# Sound for "The Whale That Went Up": synthesized SFX timed to src/videos/whale/story.ts + an original bouncy
# tuba/glock/pluck score (stops dead for the blast, warm pad for the sunset burial, fanfare sting for the sale),
# ducked under the voice. Standard mix: music +3 dB (bed ~-10 LU under the voice), SFX -6 dB, voice unchanged.
# Master to -15 LUFS integrated, look-ahead peak limiter (~-1.2 dBFS), exactly TOTAL/30 s, 48 kHz stereo 24-bit.
# Usage: python audio/whale_mix.py  ->  out/whale/audio/{mix,stem_voice,stem_music,stem_sfx}.wav + audio-final/WhaleShort.wav
import json
import os
import numpy as np
from scipy import signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, modal, pan, st, place, widen, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, brass, glock, pluck, snare, cymbal, timpani, pad, triangle
from sfx_gen import WOOD, whoosh, oof, whoa, babble, splash_big, bubbles

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "whale", "audio")
os.makedirs(OUT, exist_ok=True)
FPS, TOTAL = 30, 2030
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS

# ---- picture constants (mirrored from story.ts) ----
BLAST, PUSH, SLAB_HIT, STOMP, SQUIRT, BURY0 = 29.45, 28.95, 36.6, 46.55, 49.2, 57.9
SHOT_A = [0, 160, 300, 442, 565, 736, 880, 985, 1035, 1179, 1271, 1394, 1547, 1669, 1736, 1851, 1895]
CUTS = [fr(f) for f in [58, 266, 378, 520, 699, 787, 839, 910, 948, 1126, 1474, 1600]] + [fr(f) for f in SHOT_A[1:]]
FLASH = fr(160)

R = rng(1970)
sfx = np.zeros((2, N))
events = []


def ev(name, t, x, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(sfx, pan(x, p) if x.ndim == 1 else x, t, g)
    events.append((t, name))


def env_exp(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


# ---------------------------------------------------------------- sound makers
def surf(dur, r):
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * np.arange(n) / SR / 7.5 + ch * 0.6) ** 2
        out[ch] = bp(colored(n, r, 1.0), 120, 5000, 1) * swell * (0.6 + 0.4 * smooth_noise(n, r, 0.3))
    return out * 0.25


def gull_cry(r, f0=None):
    f0 = f0 or r.uniform(1500, 2100)
    d = r.uniform(0.28, 0.45)
    t = tt(d)
    f = f0 * (1.0 + 0.35 * np.sin(np.pi * t / d)) * (1 - 0.25 * t / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.5 * np.sin(2 * ph + 0.3) + 0.25 * np.sin(3 * ph)
    y *= (np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.06, 0, 1)) * (0.8 + 0.2 * np.sin(2 * np.pi * 38 * t))
    return fades(bp(y + 0.15 * r.standard_normal(len(t)), 700, 6000, 1), 0.003, 0.02) * 0.35


def thud(r, f=90, dur=0.35, g=1.0):
    t = tt(dur)
    body = np.sin(2 * np.pi * f * t * (1 - 0.25 * t / dur)) * np.exp(-t / 0.08)
    knock = modal(dur, [(f * 2, 1.0, 0.05), (f * 4.6, 0.7, 0.04), (f * 8.3, 0.5, 0.03), (f * 14, 0.3, 0.02)], r) * 0.5
    return fades((body + knock[: len(t)] + lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.02) * 0.6) * g, 0.001, 0.05)


def splat(r, g=1.0):
    d = 0.32
    t = tt(d)
    wet = bp(r.standard_normal(len(t)), 250, 2600, 1) * np.exp(-t / 0.05)
    low = np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.06)
    return fades((wet * 0.8 + low * 0.7 + bubbles(d, r, 60, 300, 1500, (0.004, 0.015)) * 0.4) * g, 0.001, 0.04)


def boom(r):
    d = 5.5
    t = tt(d)
    n = len(t)
    crack = hp(r.standard_normal(n), 900) * np.exp(-t / 0.03) * 1.4
    body = lp(colored(n, r, 1.5), 900, 2) * (np.exp(-t / 0.9) * 2.2)
    sub = np.sin(2 * np.pi * (48 - 14 * np.minimum(t, 1.5) / 1.5) * t) * np.exp(-t / 1.0) * 1.6
    rumble = lp(colored(n, r, 2.0), 160, 2) * np.exp(-t / 2.2) * 1.4
    y = fades(crack + body + sub + rumble, 0.0005, 0.4)
    return widen(np.tanh(y * 0.8), r, 14, 0.8)


def whistle_fall(r, d=1.4, f0=2400, f1=600):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(t / 0.1, 0, 1) * np.clip((d - t) / 0.05, 0, 1)
    return y * 0.18


def car_crunch(r):
    d = 1.6
    t = tt(d)
    n = len(t)
    metal = modal(d, [(310, 1.0, 0.5), (720, 0.8, 0.35), (1340, 0.6, 0.25), (2300, 0.4, 0.15), (3900, 0.25, 0.1)], r)[:n]
    crash = bp(r.standard_normal(n), 400, 7000, 1) * np.exp(-t / 0.18)
    glass = hp(r.standard_normal(n), 3500) * np.exp(-np.maximum(t - 0.05, 0) / 0.25) * (t > 0.05) * 0.5
    low = np.sin(2 * np.pi * 60 * t) * np.exp(-t / 0.15)
    return widen(fades(metal * 0.7 + crash + glass + low, 0.001, 0.2), r, 9, 0.6)


def engine(dur, r):
    t = tt(dur)
    f = 38 + 6 * smooth_noise(len(t), r, 0.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sign(np.sin(ph)) * 0.3 + np.sin(2 * ph) * 0.4 + lp(r.standard_normal(len(t)), 300) * 0.3
    return lp(y, 700) * 0.5


def motor_whirr(dur, r):
    t = tt(dur)
    y = np.sin(2 * np.pi * 410 * t) * 0.3 + np.sin(2 * np.pi * 820 * t) * 0.12 + bp(r.standard_normal(len(t)), 1500, 5000) * 0.15
    return fades(y * (0.8 + 0.2 * np.sin(2 * np.pi * 24 * t)), 0.05, 0.1) * 0.25


def click(r, f=2200):
    return modal(0.08, [(f, 1.0, 0.02), (f * 1.9, 0.5, 0.015)], r)


def sand_scrape(r):
    d = 0.45
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 800, 6000) * np.sin(np.pi * t / d) ** 2, 0.005, 0.05) * 0.35


def squelch(r, d=0.5):
    t = tt(d)
    f = 180 + 900 * t / d
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(r.standard_normal(len(t)), 400, 3500) * 0.5
    return fades(y * np.exp(-t / 0.25) + bubbles(d, r, 90, 400, 2500, (0.003, 0.012)) * 0.5, 0.002, 0.05)


# ---------------------------------------------------------------- SFX timeline
beach = [(fr(a), fr(b)) for a, b in [(0, 1394), (1547, 1895)]]
for a, b in beach:
    s = surf(b - a, R)
    s[:, :ns(0.3)] *= np.linspace(0, 1, ns(0.3))
    s[:, -ns(0.3):] *= np.linspace(1, 0, ns(0.3))
    ev("surf bed", a, s, 0.55)
# gulls before the blast + returning ones at sunset
for tm in np.arange(0.4, BLAST - 0.5, 1.7):
    ev("gull cry", tm + R.uniform(0, 0.8), gull_cry(R), 0.5, R.uniform(-0.6, 0.6))
for tm in [fr(1760), fr(1805), fr(1830)]:
    ev("gull cry (sunset)", tm, gull_cry(R), 0.3, R.uniform(-0.5, 0.5))
# gulls flee (squawks + flaps)
for k in range(10):
    ev("gull squawk flee", BLAST + 0.15 + k * 0.12, gull_cry(R, R.uniform(1800, 2500)), 0.5, R.uniform(-0.8, 0.8))
for k in range(14):
    ev("gull flock", fr(1179) + k * 0.2 + R.uniform(0, 0.1), gull_cry(R), 0.35, R.uniform(-0.8, 0.8))
flap = lambda: fades(bp(R.standard_normal(ns(0.09)), 300, 2500) * np.hanning(ns(0.09)), 0.002, 0.01) * 0.4
for k in range(24):
    ev("wing flap", fr(1179) + k * 0.12, flap(), 0.6, R.uniform(-0.6, 0.6))
# hook: crate set down, crowd murmur
ev("crate set down", fr(70), thud(R, 110, 0.3, 0.8), 0.9, 0.2)
ev("crowd murmur", 0.0, widen(sum(babble(DUR * 0 + 24.5, R, R.uniform(100, 180), R.uniform(0.95, 1.1)) for _ in range(5)) * 0.25, R, 12, 1.0), 0.35)
# shot 3: highway truck drives in, brakes, doors
tr = engine(4.0, R) * np.concatenate([np.linspace(0.2, 1, ns(2.5)), np.linspace(1, 0.4, ns(1.5))])
ev("truck engine", 11.4, tr, 0.9, -0.3)
ev("truck brake", 13.9, fades(bp(R.standard_normal(ns(0.5)), 2500, 6000) * np.linspace(1, 0, ns(0.5)), 0.01, 0.05) * 0.4, 0.8, 0.1)
for k, tm in enumerate([14.1, 14.35, 14.55]):
    ev("truck door", tm, thud(R, 140, 0.25, 0.7), 0.8, 0.2)
# shot 5c: twenty crates stacked fast
for i in range(16):
    ev("crate stack", 23.25 + i * 0.055 + 0.11, thud(R, 100 + 20 * (i % 3), 0.25, 0.6), 0.55, (i % 5 - 2) * 0.2)
# shot 6: crowd footsteps in sand, TV camera rolls, plunger
for i in range(16):
    ev("sand steps", 24.7 + i * 0.12, sand_scrape(R), 0.5, R.uniform(-0.6, 0.6))
ev("camera motor", fr(808), motor_whirr(fr(880) - fr(808), R), 0.7, 0.3)
ev("camera switch", fr(806), click(R, 1800), 0.7, 0.3)
ev("plunger down", PUSH - 0.05, fades(np.concatenate([click(R, 900), np.zeros(ns(0.25) - ns(0.08))]) * 0.8 + whoosh(0.25, R, 0.6, 400, 1500) * 0.3, 0.001, 0.02), 1.0)
# THE BLAST
ev("BOOM", BLAST, boom(R), 1.3)
for k in range(5):
    ev("debris whistle", BLAST + 0.6 + k * 0.35, whistle_fall(R, R.uniform(1.0, 1.6), R.uniform(2000, 2800), R.uniform(500, 800)), 0.7, R.uniform(-0.7, 0.7))
for k in range(6):
    ev("crowd scream", 31.3 + k * 0.12, whoa(R, R.uniform(150, 260)), 0.45, R.uniform(-0.7, 0.7))
for k in range(22):  # blubber raining down
    tm = 31.5 + k * 0.17 + R.uniform(0, 0.1)
    ev("blubber splat", tm, splat(R, R.uniform(0.5, 1.0)), 0.75, R.uniform(-0.8, 0.8))
for k, kind in enumerate(["oof", "ugh", "oh"]):
    ev("crowd oof", 33.0 + k * 0.28, oof(R, kind), 0.5, (k - 1) * 0.5)
# the slab lands on the car
ev("slab whistle", SLAB_HIT - 1.4, whistle_fall(R, 1.35, 1800, 400), 0.9)
ev("car crunch", SLAB_HIT, car_crunch(R), 1.1)
ev("slab splat", SLAB_HIT + 0.02, splat(R, 1.2), 0.9)
ev("car alarm-less creak", SLAB_HIT + 0.9, modal(0.8, [(220, 1.0, 0.3), (470, 0.6, 0.2)], R) * 0.4, 0.6)
# shot 11 slow replay: low boom
slow = boom(R)
slow = np.stack([signal.resample(ch, int(len(ch) * 1.6))[: ns(4.0)] for ch in slow])
ev("slow-mo boom", fr(1279), lp(slow, 1200) * 0.8, 0.9)
# ketchup
ev("shoe stomp", 46.45, thud(R, 80, 0.3, 1.0), 1.0)
ev("packet squish", STOMP, squelch(R, 0.3), 0.6)
ev("ketchup squirt", SQUIRT, squelch(R, 0.55), 1.0, 0.3)
ev("ketchup splat on shoe", SQUIRT + 0.25, splat(R, 0.7), 0.8, 0.5)
# burial shovels at sunset
for k in range(18):
    ev("shovel", BURY0 + 0.1 + k * 0.32 + R.uniform(0, 0.08), sand_scrape(R), 0.8, R.uniform(-0.6, 0.6))
# whooshes on cuts, flash sting
for c in CUTS:
    if abs(c - BLAST) < 0.5:
        continue
    ev("cut whoosh", c - 0.12, whoosh(0.3, R, 0.4, 500, 2600), 0.28, R.uniform(-0.3, 0.3))
ev("flash sting", FLASH - 0.05, triangle(0.6, R, 1.2) * 0.5, 0.6)

# ---------------------------------------------------------------- music (original)
mus = np.zeros((2, N))
BPM = 118
beat = 60 / BPM
# key C major, bouncy oom-pah: tuba roots on 1 and 3, pluck chords on 2 and 4, glock tune on top
PROG = [("C", 48, [60, 64, 67]), ("G", 43, [59, 62, 67]), ("A", 45, [60, 64, 69]), ("F", 41, [60, 65, 69])]
TUNE = [76, 74, 72, 74, 76, 76, 76, None, 74, 74, 74, None, 76, 79, 79, None,
        76, 74, 72, 74, 76, 76, 76, 76, 74, 74, 76, 74, 72, None, None, None]


def section(t0, t1, vel=0.7, tune=True, drums=True, prog=PROG, transpose=0):
    nb = int((t1 - t0) / beat)
    for b in range(nb):
        tm = t0 + b * beat
        bar, pos = divmod(b, 4)
        name, root, chord = prog[bar % len(prog)]
        if pos in (0, 2):
            place(mus, pan(brass(m2f(root + transpose - (0 if pos == 0 else -7 if root < 45 else 0)), beat * 0.8, vel, R, "tuba"), -0.15), tm, 0.55)
        else:
            for m in chord:
                place(mus, pan(pluck(m2f(m + transpose), vel * 0.5, R, 0.4), 0.25), tm + R.uniform(0, 0.008), 0.25)
        if drums:
            if pos in (1, 3):
                place(mus, pan(snare(vel * 0.35, R, 0.18, snappy=0.6), 0.1), tm, 0.25)
        if tune:
            for h in range(2):
                m = TUNE[(b * 2 + h) % len(TUNE)]
                if m is not None:
                    place(mus, pan(glock(m2f(m + transpose), vel * 0.55, R, 0.9), 0.35), tm + h * beat / 2, 0.22)


section(0.0, 5.2, 0.8)                     # hook
section(5.4, 23.2, 0.7)                    # setting + plan
section(23.25, 29.2, 0.75, tune=False, transpose=2)  # tension: stack + backing up (no tune, up a step)
# drum roll into the plunger, then silence at the blast
for k in range(int(1.0 / 0.035)):
    place(mus, pan(snare(0.15 + 0.6 * k / 28, R, 0.12, snappy=0.8), 0.1), 27.9 + k * 0.035, 0.22)
place(mus, st(timpani(m2f(36), 0.9, R, 2.5)), BLAST, 0.5)
place(mus, st(cymbal(0.8, R, 2.6)), BLAST, 0.35)
section(33.0, 46.2, 0.6, drums=True)       # aftermath, car, gulls, the explanation (lighter)
section(46.3, 51.4, 0.55, tune=False, drums=False)  # ketchup
section(51.5, 57.8, 0.6, tune=True, drums=True, transpose=-3)
# sunset burial: warm pad, slow glock
for k, ch in enumerate([[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62]]):
    place(mus, st(pad([m2f(m) for m in ch], 1.05 * 2, 0.55, R, att=0.5, rel=0.8)), BURY0 + k * 0.96 * 2, 0.45)
for k, m in enumerate([76, 74, 72, 67, 69, 72, 71, 67]):
    place(mus, pan(glock(m2f(m), 0.45, R, 1.6), 0.3), BURY0 + 0.3 + k * 0.48, 0.18)
section(61.7, 65.9, 0.75)                  # the car / dealership
# fanfare sting on "Whale of a Sale" and the button
for k, (m, d) in enumerate([(67, 0.18), (72, 0.18), (76, 0.18), (79, 0.6)]):
    place(mus, pan(brass(m2f(m), d, 0.8, R, "stab"), 0.0), 65.6 + k * 0.17, 0.35)
place(mus, st(cymbal(0.6, R, 1.8)), 66.45, 0.25)
place(mus, pan(brass(m2f(36), 0.8, 0.9, R, "tuba"), 0), 66.45, 0.5)

# ---------------------------------------------------------------- voice + mix
v, vsr = read_wav(os.path.join(ROOT, "out", "whale", "voice", "voice.wav"))
v = v.mean(0)
v = signal.resample_poly(v, SR // 1000 * 1000 // 1000 * 160, vsr // 100 * 160 // 160 * 1) if False else signal.resample_poly(v, 480, vsr // 100)
voice = np.zeros((2, N))
place(voice, st(v[: N]), 0.0)
words = json.load(open(os.path.join(ROOT, "out", "whale", "voice", "words.json"), encoding="utf-8"))
speak = np.zeros(N)
for w in words:
    speak[ns(w["s"]):ns(w["e"] + 0.12)] = 1
speak = np.convolve(speak, np.hanning(ns(0.15)) / np.hanning(ns(0.15)).sum(), "same")

voice = norm_to(voice, -16.0, "integrated")
LV = integrated(voice)
music = norm_to(mus, LV - 10.0 + 0.0, "integrated")     # bed ~10 LU under the voice (the +3 dB standard)
music *= dbg(-3.0 * speak)                               # duck while speaking
sfxs = norm_to(sfx, LV - 6.0, "integrated")             # SFX -6 dB vs the voice
mix = voice + music + sfxs
mix = norm_to(mix, -15.0, "integrated")


def limit(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    up = signal.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(0).reshape(-1, 4).max(1)[: x.shape[1]]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    L = ns(look)
    g = np.minimum.accumulate(np.lib.stride_tricks.sliding_window_view(np.pad(need, (0, L), constant_values=1), L + 1).min(1)[None])[0] if False else \
        np.lib.stride_tricks.sliding_window_view(np.pad(need, (0, L), constant_values=1), L + 1).min(1)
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
write_wav(os.path.join(ROOT, "audio-final", "WhaleShort.wav"), mix)
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Whale short sound cues (s, frame, event)\n\n")
    for t0, name in sorted(events):
        f.write(f"- {t0:7.3f} s  f{int(round(t0 * FPS)):4d}  {name}\n")
    f.write(f"\nIntegrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, length {mix.shape[1] / SR:.3f} s\n")
print(f"mix: {integrated(mix):.2f} LUFS, TP {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.3f} s, {len(events)} events")
