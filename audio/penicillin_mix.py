# Sound for the long video "Penicillin": voice (Kokoro, per chapter) + original synthesized score (one mood per chapter)
# + synthesized SFX timed to timeline.json words. Music ducked under the voice. Master ~-14 LUFS, true peak <= -1 dBTP.
# Usage: python audio/penicillin_mix.py -> out/long/penicillin/audio/{stem_*}.wav + audio-final/Penicillin.wav
import json, os, sys
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, fades, pan, st, place, read_wav, write_wav, integrated, true_peak, norm_to
from instruments import m2f, glock, pluck, pad, brush, snare, triangle, vibes
from sfx_gen import whoosh, crickets, applause, bubbles, hammer_hit, boot, water_bed, breeze

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out", "long", "penicillin", "audio")
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(ROOT, "src", "videos", "long", "penicillin", "timeline.json"), encoding="utf-8"))
CH = TL["chapters"]
OFF = np.cumsum([0] + [c["frames"] / 30 for c in CH])
DUR = OFF[-1]
N = ns(DUR)
R = rng(1928)
print(f"total {DUR:.2f} s")

def wt(ci, li, word=None, k=0):
    """absolute time of a word (or the line start) in chapter ci, line li"""
    L = CH[ci]["lines"][li]
    if word is None:
        return OFF[ci] + L["s"]
    hits = [w for w in L["words"] if w["w"].lower().strip(".,!?'").startswith(word.lower())]
    return OFF[ci] + (hits[k] if len(hits) > k else hits[0])["s"] if hits else OFF[ci] + L["s"]

def line_span(ci, li):
    L = CH[ci]["lines"]
    a = OFF[ci] + (0 if li == 0 else L[li]["s"])
    b = OFF[ci] + (L[li + 1]["s"] if li + 1 < len(L) else CH[ci]["frames"] / 30)
    return a, b

# ------------------------------------------------------------------ voice
voice = np.zeros((2, N))
for ci, c in enumerate(CH):
    v, vsr = read_wav(os.path.join(ROOT, "out", "long", "penicillin", "voice", f"{c['id']}.wav")); assert vsr == SR, vsr; v = v[0]
    place(voice, v, OFF[ci])
print("voice", round(integrated(voice), 1), "LUFS")

# ------------------------------------------------------------------ music
SCALES = {"maj": [0, 2, 4, 5, 7, 9, 11], "min": [0, 2, 3, 5, 7, 8, 10]}
def chord(root, mode, deg):
    sc = SCALES[mode]
    return [root + sc[(deg + i) % 7] + 12 * ((deg + i) // 7) for i in (0, 2, 4)]

def score(dur, root, mode, bpm, prog, style, seed):
    """bars of bass pluck + pad + melody arpeggio, style: bouncy | science | sparse | hopeful | march | sad | warm"""
    r = rng(seed)
    beat = 60 / bpm
    bar = 4 * beat
    out = np.zeros((2, ns(dur) + ns(3)))
    nb = int(np.ceil(dur / bar))
    for b in range(nb):
        t0 = b * bar
        deg = prog[b % len(prog)]
        ch = chord(root, mode, deg)
        # pad (quiet) on every bar except bouncy/march, which use it every 2 bars
        if style in ("sparse", "sad", "warm", "hopeful", "science") or b % 2 == 0:
            place(out, pad([m2f(n) for n in ch], bar * (1 if style not in ("bouncy", "march") else 2), vel=0.32 if style != "sad" else 0.4, r=r, att=0.3, rel=0.8), t0, 0.5)
        if style == "sad":
            continue
        # bass
        for k, (beat_i, n) in enumerate([(0, ch[0] - 24), (2, ch[2] - 24)] if style not in ("bouncy", "march") else [(0, ch[0] - 24), (1, ch[2] - 24), (2, ch[0] - 24), (3, ch[1] - 24)]):
            place(out, pan(pluck(m2f(n), vel=0.75, r=r, dur=0.9, bright=0.35), -0.1), t0 + beat_i * beat, 0.9)
        # melody
        if style == "sparse":
            for beat_i in (0, 2):
                if r.random() < 0.8:
                    place(out, pan(vibes(m2f(ch[int(r.integers(0, 3))] + 12), vel=0.5, r=r), 0.25), t0 + beat_i * beat, 0.5)
            continue
        steps = 8
        pat = [0, 1, 2, 1, 2, 0, 1, 2] if b % 2 == 0 else [2, 1, 0, 1, 2, 2, 1, 0]
        for s in range(steps):
            if style in ("hopeful", "warm") and s % 2:
                continue
            if r.random() < (0.12 if style == "bouncy" else 0.2):
                continue
            n = ch[pat[s]] + (24 if style == "science" else 12)
            inst = glock(m2f(n), vel=0.5, r=r, dur=1.0) if style in ("science", "warm", "hopeful") else pluck(m2f(n), vel=0.55, r=r, dur=0.6, bright=0.6)
            sw = (beat / 2) * (0.08 if style == "bouncy" and s % 2 else 0)
            place(out, pan(inst, 0.3 if s % 2 else -0.2), t0 + s * beat / 2 + sw, 0.45)
        if style == "march":
            for beat_i in range(4):
                place(out, brush(vel=0.45 if beat_i % 2 else 0.3, r=r), t0 + beat_i * beat, 0.5)
            if b % 4 == 3:
                place(out, snare(vel=0.4, r=r), t0 + 3.5 * beat, 0.35)
    out = out[:, : ns(dur)]
    k = ns(0.6)
    out[:, :k] *= np.linspace(0, 1, k)
    out[:, -k:] *= np.linspace(1, 0, k)
    return out

music = np.zeros((2, N))
C4, D4, F4, G4, A3 = 60, 62, 65, 67, 57
plan = [  # chapter: (root, mode, bpm, progression, style)
    (C4, "maj", 104, [0, 5, 3, 4], "bouncy"),     # messy lab: curious, light
    (F4, "maj", 110, [0, 3, 5, 4], "science"),    # mould juice: playful science
    (A3, "min", 80, [0, 5, 3, 6], "sparse"),      # ten years on a shelf: slow
    (D4, "min", 96, [0, 5, 2, 6], "hopeful"),     # oxford: building hope
    (G4 - 12, "maj", 116, [0, 3, 4, 0], "march"), # war + melon: march
    (C4, "maj", 88, [0, 3, 5, 4], "warm"),        # ending: warm
]
for ci, (root, mode, bpm, prog, style) in enumerate(plan):
    a, b = OFF[ci], OFF[ci + 1]
    if ci == 3:  # Albert Alexander dies: drop to a sad pad for the last two lines
        cut = line_span(3, 18)[0]
        place(music, norm_to(score(cut - a + 0.6, root, mode, bpm, prog, style, 40 + ci), -20, "integrated"), a)
        place(music, norm_to(score(b - cut, D4 - 12, "min", 60, [0, 5], "sad", 99), -24, "integrated"), cut)
    else:
        place(music, norm_to(score(b - a + 0.6, root, mode, bpm, prog, style, 40 + ci), -20, "integrated"), a)

# duck under speech (word spans), -7 dB, fast attack, slow release
ctrl = 1000
va = np.zeros(int(DUR * ctrl) + 2)
for ci, c in enumerate(CH):
    for L in c["lines"]:
        va[int((OFF[ci] + L["s"] - 0.08) * ctrl): int((OFF[ci] + L["e"] + 0.15) * ctrl)] = 1
env, e = np.zeros_like(va), 0.0
ka, kr = 1 - np.exp(-1 / (0.06 * ctrl)), 1 - np.exp(-1 / (0.5 * ctrl))
for i in range(len(va)):
    e += (va[i] - e) * (ka if va[i] > e else kr)
    env[i] = e
music *= dbg(np.interp(np.arange(N) / SR, np.arange(len(env)) / ctrl, -7.0 * env))[None, :]

# ------------------------------------------------------------------ sfx
sfx = np.zeros((2, N))
def ev(x, t, db=-22.0, p=0.0, mode="momentary"):
    x = np.asarray(x, float)
    x = pan(x, p) if x.ndim == 1 else x
    place(sfx, norm_to(x, db, mode), t)

def pop(r, f0=500, f1=1500, dur=0.09):
    t = tt(dur)
    f = f0 + (f1 - f0) * (t / dur) ** 0.6
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.03)
    return fades(y + 0.3 * hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.004), 0.001, 0.01)
def big_pop(r):
    t = tt(0.6)
    thump = np.sin(2 * np.pi * (60 + 80 * np.exp(-t / 0.05)) * t) * np.exp(-t / 0.12)
    burst = bp(r.standard_normal(len(t)), 300, 5000) * np.exp(-t / 0.05)
    return fades(thump + 0.8 * burst, 0.0005, 0.05)
def thud(r):
    t = tt(0.4)
    return fades(np.sin(2 * np.pi * (55 + 60 * np.exp(-t / 0.04)) * t) * np.exp(-t / 0.1) + 0.3 * lp(r.standard_normal(len(t)), 600) * np.exp(-t / 0.02), 0.0005, 0.05)
def boing(r, f=220, dur=0.7):
    t = tt(dur)
    f_ = f * (1 + 0.5 * np.exp(-t / 0.15)) * (1 + 0.06 * np.sin(2 * np.pi * 9 * t))
    return fades(np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t / 0.25), 0.002, 0.05)
def squeak(r):
    t = tt(0.16)
    f = 2600 + 900 * np.sin(np.pi * t / 0.16)
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.16), 0.002, 0.02)
def twinkle(r, base=84):
    y = np.zeros(ns(1.6))
    for i, n in enumerate([0, 4, 7, 12]):
        g = glock(m2f(base + n), vel=0.5, r=r, dur=1.0)
        a = ns(i * 0.07); y[a:a + len(g)] += g[: len(y) - a]
    return y
def tick(r):
    t = tt(0.05)
    return fades(bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.008), 0.0005, 0.01)
def drone(dur, r, f=110):
    t = tt(dur)
    y = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.01 * f * t)) * 0.4 + 0.6 * lp(r.standard_normal(len(t)), 700)
    return fades(y * np.sin(np.pi * t / dur) ** 0.5, 0.2, 0.4)
def glug(r):
    return bubbles(1.4, r, 14)

# scene cuts: soft whoosh/tick on every new line
for ci, c in enumerate(CH):
    for li in range(1, len(c["lines"])):
        t = line_span(ci, li)[0]
        ev(whoosh(0.35, R, peak=0.4) if li % 3 == 0 else tick(R), t - 0.08, -34 if li % 3 == 0 else -36, p=0.2 * ((li % 2) * 2 - 1))
    if ci > 0:
        ev(whoosh(0.7, R, peak=0.5), OFF[ci] - 0.15, -27)  # chapter banner
# sign cards + sound words
for ci, c in enumerate(CH):
    for L in c["lines"]:
        for cd in L["cards"]:
            t = OFF[ci] + cd["t"] - 0.02
            if cd["kind"] == "CARD":
                ev(pop(R), t, -22, 0.15)
            elif cd["text"].startswith("POP"):
                ev(big_pop(R), t, -17)
            elif cd["text"].startswith("EW"):
                ev(boing(R, 180), t, -21)

# story moments (chapter, line, word)
ev(np.concatenate([boot(R) * 0.4 for _ in range(1)]), wt(0, 0), -40)
for k in range(5):
    ev(boot(R, 0.4), wt(0, 0) + 0.45 * k, -36, -0.2)        # footsteps out of the lab
ev(applause(2.4, R, people=30), wt(0, 1, "millions"), -28)       # millions of lives
for k in range(3):
    ev(pop(R, 700, 1900, 0.06), wt(0, 4, ["boils", "abscesses", "infections"][k]), -25, [-0.5, 0.5, 0][k])
ev(twinkle(R, 79), wt(0, 10, "visitor"), -24)                    # the mould appears
ev(drone(2.5, R, 98), wt(0, 11), -32)                            # halo spreads
ev(thud(R), wt(0, 12, "Dead"), -18)
ev(pop(R, 400, 1200), wt(1, 3, "spore"), -26)
ev(twinkle(R, 86), wt(1, 3, "open"), -26)
ev(glug(R), wt(1, 5, "broth"), -28)
ev(twinkle(R, 84), wt(1, 8, "Penicillin"), -23)
for li in (13, 14):
    ev(bubbles(0.8, R, 8), wt(1, li), -32)
ev(boing(R, 300, 0.4), wt(1, 15, "stuck"), -25)
ev(applause(0.1, R) * 0, 0, -60)
ev(crickets(3.0, R), wt(2, 2, "nothing"), -30)
ev(glug(R), wt(2, 3), -30)
ev(thud(R), wt(2, 7, "fix"), -26)
for k in range(10):
    ev(tick(R), wt(2, 9) + 0.25 * k, -30)                        # calendar pages
ev(twinkle(R, 88), wt(2, 12, "important"), -24)
for k in range(6):
    ev(hammer_hit(R, 0.6), wt(3, 3) + 0.42 * k, -30)              # Heatley builds
for k in range(8):
    ev(squeak(R), wt(3, 5, "mice") + 0.12 * k, -32, (k / 7) * 1.4 - 0.7)
ev(twinkle(R, 84), wt(3, 8, "alive"), -24)
for k in range(4):
    ev(squeak(R), wt(3, 8, "alive") + 0.3 + 0.18 * k, -30, -0.4)
ev(glug(R), wt(3, 11, "bedpans"), -30)
for k in range(9):
    ev(pop(R, 300, 700, 0.07), wt(3, 12, "pottery") + 0.07 * k, -31)
ev(twinkle(R, 81), wt(3, 15, "better"), -26)
ev(thud(R), wt(3, 16, "out"), -27)
for k in range(10):
    ev(boot(R, 0.7), wt(4, 0) + 0.5 * k, -33, 0.3)                # soldiers march
ev(drone(3.0, R, 140), wt(4, 2), -28)                            # plane
ev(bubbles(3.0, R, 10), wt(4, 3), -30)
ev(twinkle(R, 86), wt(4, 5, "cantaloupe"), -22)
ev(water_bed(3.5, R), wt(4, 8), -30, mode="integrated")
for k in range(14):
    ev(thud(R), wt(4, 9, "million") - 0.47 + 0.066 * k, -32)       # crates stack
ev(twinkle(R, 84), wt(4, 10, "heal"), -24)
ev(applause(3.0, R, people=40), wt(5, 0, "Nobel"), -26)
ev(pop(R, 300, 600), wt(5, 1, "warning"), -22)
ev(applause(4.0, R, people=60), wt(5, 7, "lives"), -26)
ev(applause(3.0, R, people=60), wt(5, 8), -27)
ev(twinkle(R, 84), wt(5, 9, "dishes"), -23)

# ------------------------------------------------------------------ master
mix = voice + music + sfx
g = -14.0 - integrated(mix)
mix *= dbg(g)

def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    # simple release: running max-recovery via exponential smoothing of the reduction (vectorized approximation)
    red = 1 - g1
    k = int(rel * SR)
    red2 = ndimage.maximum_filter1d(red, k, mode="nearest", origin=-(k // 2) + 1)
    red2 = ndimage.uniform_filter1d(red2, 2 * La + 1, mode="nearest")
    gg = np.minimum(1 - np.maximum(red, red2 * 0.0 + red), 1.0)
    gg = np.minimum(ndimage.uniform_filter1d(1 - np.maximum(red, red2), 2 * La + 1, mode="nearest"), 1.0)
    return x * gg[None, :], gg

mix, gg = limiter(mix)
fin = os.path.join(ROOT, "audio-final", "Penicillin.wav")
write_wav(fin, mix[:, :N], bits=16)
write_wav(os.path.join(OUT, "stem_music.wav"), music * dbg(g))
write_wav(os.path.join(OUT, "stem_sfx.wav"), sfx * dbg(g))
print(f"master gain {g:+.2f} dB, integrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, limiter max GR {-20*np.log10(gg.min()):.2f} dB")
print(f"voice {integrated(voice * dbg(g)):.1f}  music {integrated(music * dbg(g)):.1f}  sfx {integrated(sfx * dbg(g)):.1f}  ->", fin, f"{mix.shape[1]/SR:.3f} s")
