# Sound for the long video "Money Words You Need to Understand", one part at a time (rules v2):
#   voice (Chatterbox expressive, built-in) + Tanner Helland music (CC BY 4.0) at about -30 LUFS ducked under the voice
#   + discreet CC0 SFX Kit cues. Master -14 LUFS, true peak <= -1.5 dBTP, 48 kHz 16-bit.
# Usage: python audio/money_mix.py intro  -> audio-final/MoneyWordsIntro.wav (+ stems in tmp/money/<part>/ for audio-ears)
import os, subprocess, sys
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(os.path.expanduser("~"), "sound-lib")
meter = pyln.Meter(SR)

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
def lufs(x):
    if x.shape[1] < SR: x = np.concatenate([x, np.zeros((2, SR - x.shape[1]), x.dtype)], 1)  # gate drops the padding
    return meter.integrated_loudness(x.T)
def gain_to(x, target): return x * 10 ** ((target - lufs(x)) / 20)
def place(dst, src, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: src, i = src[:, -i:], 0
    n = min(src.shape[1], dst.shape[1] - i)
    if n > 0: dst[:, i:i + n] += src[:, :n] * g
def sfx(name):
    for d, _, fs in os.walk(os.path.join(LIB, "sfx-kit", "sounds")):
        if name + ".wav" in fs: return load(os.path.join(d, name + ".wav"))
    raise FileNotFoundError(name)

PARTS = {
    "intro": dict(
        comp="MoneyWordsIntro", frames=85,
        voice=[(0.35, os.path.join("out", "long", "money-words", "voice", "intro", "voice.wav"))],
        music=("The Journey (Kroc's Theme)", 0.0),
        cues=[(0.05, "money-coin-drop", -26),        # soft coin as the line starts
              (2.05, "whoosh-fast-soft", -17)],      # portal zoom into Inflation (frame 65)
        fade_out=0.25,
    ),
}

# ---------------- word parts: phrase-timed cues from the voice timeline ----------------
import json, re
TL = json.load(open(os.path.join(ROOT, "src", "videos", "long", "money-words", "timeline.json"), encoding="utf-8"))
_n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
PSTART = [0.0]
for fr in TL["parts"][1:]: PSTART.append(PSTART[-1] + fr / 30)   # PSTART[k-1] = start of part k (s)
def at(p, phrase, nth=0):
    q = [_n(x) for x in phrase.split() if _n(x)]; W = TL["words"]; k = 0
    for i in range(len(W)):
        if all(i + j < len(W) and W[i + j]["p"] == p and _n(W[i + j]["w"]) == q[j] for j in range(len(q))):
            if k == nth: return W[i]["s"] - PSTART[p - 1]
            k += 1
    raise KeyError(phrase)
def wpart(p, comp, music, cues):
    return dict(comp=comp, frames=TL["parts"][p], words_p=p,
                voice=[(TL["voiceAt"][p] - PSTART[p - 1], os.path.join("out", "long", "money-words", "voice", f"w{p:02d}", "tight", "voice.wav"))],
                music=music, cues=[(at(p, ph) + dt, name, db) for ph, dt, name, db in cues], fade_out=0.4)
PARTS["w01"] = wpart(1, "MoneyWordsW01", ("The Journey (Kroc's Theme)", 2.83), [
    ("inflation", -0.25, "whoosh-fast-soft", -25),      # portal out of the orange circle
    ("rise over time", 0.0, "pop-small-in", -29),        # arrows pop over the shelves
    ("buys less", 0.0, "transform-shrink", -27),
    ("most prices", -0.1, "swish-medium", -27),          # whip pan along the street
    ("costs more", 0.0, "pop-medium-in", -28),
    ("weaker", 0.0, "transform-deflate", -28),
    ("so how does it", -0.35, "whoosh-slow-soft", -30),    # drone dive
    ("too much money", 0.0, "money-notes", -27),
    ("raise prices", 0.3, "money-register", -35),
    ("costs go up", 0.35, "mechanical-switch-light", -30),
    ("pass that cost", 0.0, "pop-small-bubble", -29),
    ("bread", 0.0, "pop-small-in", -30), ("rent", 0.0, "pop-medium-bubble", -30), ("gas", 0.0, "pop-small-bubble", -30), ("haircuts", 0.0, "pop-medium-in", -30),
    ("every month", 0.0, "appear-flip-quick", -28),
    ("two percent a year", 0.2, "tone-ding-mid", -30),
    ("a lot is a", -0.1, "whoosh-medium-soft", -27),
    ("prices doubled", 0.0, "time-clock-fast", -29),
    ("why it matters", -0.1, "swish-soft", -29),
    ("poorer", 0.0, "transform-shrink", -28),
])

# ---------------- words 2-8 + outro in one pass (music: King of the Desert for 2-4, Faith for 5-9) ----------------
GRIDZ = ["whoosh-fast-soft", "whoosh-fast-medium", "move-zoom-in", "whoosh-medium-soft"]
REST_CUES = {
  2: [("money goes round", 0.35, "money-coins-pour", -36), ("maybe a big bank", 0.35, "impact-medium-soft", -34), ("so it cuts", 0.3, "props-box-open", -35),
      ("smaller and smaller", 0.35, "data-decrease-medium", -35), ("the biggest recent", 0.35, "props-page-turn", -34), ("eighteen months", -0.1, "move-zoom-in", -35),
      ("seven million", 0.35, "notification-failure-low", -35), ("start spending again", 0.2, "data-countup-medium", -35), ("grows back", 0.35, "shimmer-short-bright", -35)],
  3: [("its like renting", 0.35, "foley-wood-slide", -35), ("borrow one thousand", 0.35, "money-notes", -36), ("plus one hundred", 0.35, "pop-small-in", -35),
      ("that gap", 0.35, "money-coin-stack", -35), ("year one", 0.35, "money-coin-drop", -36), ("year two", 0.35, "money-coin-spin", -36), ("its a snowball", 0.35, "move-spin", -34),
      ("people have argued", -0.2, "whoosh-medium-soft", -35), ("raise rates", 0.35, "mechanical-lock-heavy", -34), ("lower them", 0.35, "mechanical-lock-light", -35)],
  4: [("roads", 0.35, "pop-small-in", -36), ("schools", 0.35, "pop-medium-in", -36), ("fire trucks", 0.35, "appear-burst", -36), ("police", 0.35, "pop-small-bubble", -36), ("hospitals", 0.35, "pop-medium-bubble", -36),
      ("then money flows", 0.35, "money-coins-pour", -36), ("most of it", 0.35, "foley-paper-slide", -35), ("two sales tax", 0.6, "money-register", -36),
      ("so people bricked", 0.9, "impact-light-soft", -38), ("taxed urine", 0.2, "props-drip", -35), ("and in seventeen", 0.35, "writing-pen-write", -35)],
  5: [("own one slice", 0.35, "move-bounce", -35), ("to build factories", 0.35, "mechanical-ratchet-light", -35), ("the shares price goes up", 0.35, "data-countup-short", -35),
      ("two dividends", 0.3, "money-coin-drop", -35), ("the price goes up", 0.35, "tone-step-4", -36), ("the price goes down", 0.35, "tone-step-1", -36),
      ("the dutch east", 0.35, "props-shop-bell", -36), ("the risk", 0.35, "riser-2s-soft", -36), ("goes bust", 0.35, "faller-1s-soft", -35)],
  6: [("crypto replaces", 0.35, "move-zoom-out", -35), ("when you send", 0.35, "digital-process-subtle", -36), ("in a new page", 0.35, "props-page-turn", -35),
      ("a blockchain", 0.35, "mechanical-latch-light", -35), ("to cheat", 0.35, "digital-denied", -35), ("a secret code", 0.35, "digital-decrypt", -36),
      ("for two pizzas", 0.35, "props-doorbell", -35), ("years later", 0.35, "notification-success-sparkle", -36), ("no reset", 0.35, "notification-failure-fall", -35)],
  7: [("the principal", 0.35, "pop-small-in", -36), ("the interest the", 0.35, "pop-small-bubble", -36), ("and the time", 0.35, "time-clock", -37),
      ("meet the credit card", 0.35, "foley-card-slide", -35), ("leave some unpaid", 0.35, "notification-error-soft", -36), ("rolls the other way", 0.35, "move-spin", -35),
      ("pay on time", 0.35, "data-countup-short", -36), ("miss payments", 0.35, "data-decrease-short", -36), ("a country borrows", 0.3, "impact-light-soft", -35)],
  8: [("step one", 0.35, "money-notes", -36), ("step two", 0.35, "foley-paper-touch", -35), ("step three", 0.35, "data-progress-long", -37), ("stop paying", 0.35, "notification-failure-thud", -35),
      ("its split in two", 0.35, "transform-morph", -36), ("until the last", 0.4, "mechanical-latch-heavy", -35), ("fully yours", 0.35, "notification-success-ding-ding", -35),
      ("it means dead", 0.35, "props-book-close", -36)],
  9: [("is a debt", 0.35, "shimmer-short-soft", -36), ("debt costs interest", 0.35, "shimmer-short-sparkle", -36), ("fight inflation", 0.35, "shimmer-medium-soft", -36),
      ("a recession", 0.35, "shimmer-short-bright", -36), ("eight money words", 0.35, "notification-success-warm", -34)],
}
NAMES = ["", "inflation", "recession", "interest", "taxes", "stocks", "crypto", "debt", "mortgage"]
def at_end(p, phrase):
    q = [_n(x) for x in phrase.split() if _n(x)]; W = TL["words"]
    for i in range(len(W)):
        if all(i + j < len(W) and W[i + j]["p"] == p and _n(W[i + j]["w"]) == q[j] for j in range(len(q))): return W[i + len(q) - 1]["e"] - PSTART[p - 1]
    raise KeyError(phrase)
def rest():
    T0 = PSTART[1]                                   # start of part 2 (s from part 1 start)
    frames = sum(TL["parts"][2:]); DURr = frames / 30; Nn = int(round(DURr * SR))
    voice = np.zeros((2, Nn), np.float32); fx = np.zeros((2, Nn), np.float32); music = np.zeros((2, Nn), np.float32)
    for p in range(2, 10):
        v = load(os.path.join(ROOT, "out", "long", "money-words", "voice", f"w{p:02d}", "tight", "voice.wav"))
        place(voice, gain_to(v, -16), TL["voiceAt"][p] - T0)
        base = PSTART[p - 1] - T0
        if p <= 8:  # grid return: the check pops, then the zoom into the next circle
            place(fx, gain_to(sfx("click-tap-soft"), -34), base + 0.12)
            place(fx, gain_to(sfx(GRIDZ[p % 4]), -36), base + at_end(p, NAMES[p]) + 0.2)
        for ph, dt, name, db in REST_CUES[p]:
            place(fx, gain_to(sfx(name), db), base + at(p, ph) + dt)
    # music: two beds, crossfade 2 s at the start of Stocks
    t5 = PSTART[4] - T0
    def bed(track, a, b):
        m = load(os.path.join(LIB, "free-music", "mp3", track + ".mp3")); L = int((b - a) * SR) + SR * 2
        out = m
        while out.shape[1] < L:  # loop with a 2 s crossfade
            x = int(2 * SR); fade = np.linspace(0, 1, x)
            out = np.concatenate([out[:, :-x], out[:, -x:] * (1 - fade) + m[:, :x] * fade, m[:, x:]], 1)
        out = out[:, :L].copy(); fi = int(1.0 * SR); out[:, :fi] *= np.linspace(0, 1, fi); fo = int(2.0 * SR); out[:, -fo:] *= np.linspace(1, 0, fo)
        return gain_to(out, -30)
    place(music, bed("King of the Desert", 0, t5 + 1), 0)
    place(music, bed("Faith", t5 - 1, DURr), t5 - 1)
    env = np.abs(voice).max(0) > 10 ** (-40 / 20)
    b_, a_ = signal.butter(1, 4 / (SR / 2)); duck = signal.filtfilt(b_, a_, env.astype(np.float32))
    music *= 10 ** ((-12 * np.clip(duck, 0, 1)) / 20)
    mix = voice + music + fx
    fo = int(2.5 * SR); mix[:, -fo:] *= np.linspace(1, 0, fo)
    stems = os.path.join(ROOT, "tmp", "money", "rest"); os.makedirs(stems, exist_ok=True)
    for nm, x in (("voice", voice), ("music", music), ("sfx", fx)): sf.write(os.path.join(stems, nm + ".wav"), x.T, SR, subtype="PCM_16")
    pre = os.path.join(stems, "pre.wav"); sf.write(pre, mix.T, SR, subtype="FLOAT")
    out = os.path.join(stems, "rest.wav")
    g = -13.6 - lufs(mix)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false,atrim=0:{DURr}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
    json.dump([{"w": w["w"], "s": w["s"] - T0, "e": w["e"] - T0} for w in TL["words"] if w["p"] >= 2], open(os.path.join(stems, "words.json"), "w"))
    # the whole film: intro + Inflation (approved mixes, untouched) + the rest
    full = os.path.join(ROOT, "out", "long", "money-words", "MoneyWords_full.wav")
    lst = os.path.join(stems, "concat.txt")
    open(lst, "w").write("".join(f"file '{x.replace(os.sep, '/')}'\n" for x in [os.path.join(ROOT, "audio-final", "MoneyWordsIntro.wav"), os.path.join(ROOT, "audio-final", "MoneyWordsW01.wav"), out]))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "pcm_s16le", full], check=True)
    print(out, f"{DURr:.2f}s", full)
if len(sys.argv) > 1 and sys.argv[1] == "rest":
    rest(); sys.exit(0)

part = sys.argv[1]
P = PARTS[part]
DUR = P["frames"] / 30
N = int(round(DUR * SR))

voice = np.zeros((2, N), np.float32)
for t, path in P["voice"]:
    v = load(os.path.join(ROOT, path))
    place(voice, gain_to(v, -16), t)

trk, off = P["music"]
m = load(os.path.join(LIB, "free-music", "mp3", trk + ".mp3"))
m = m[:, int(off * SR):][:, :N]
music = np.zeros((2, N), np.float32); place(music, m, 0)
music = gain_to(music, -30) if lufs(music) > -70 else music
fi = int(0.4 * SR); music[:, :fi] *= np.linspace(0, 1, fi)
# duck ~12 dB under the voice (smoothed envelope)
env = np.abs(voice).max(0) > 10 ** (-40 / 20)
b_, a_ = signal.butter(1, 4 / (SR / 2))
duck = signal.filtfilt(b_, a_, env.astype(np.float32))
music *= 10 ** ((-12 * np.clip(duck, 0, 1)) / 20)

fx = np.zeros((2, N), np.float32)
for t, name, db in P["cues"]:
    s = sfx(name); place(fx, gain_to(s, db), t)

mix = voice + music + fx
fo = int(P["fade_out"] * SR); mix[:, -fo:] *= np.linspace(1, 0, fo)
stems = os.path.join(ROOT, "tmp", "money", part); os.makedirs(stems, exist_ok=True)
for nm, x in (("voice", voice), ("music", music), ("sfx", fx)):
    sf.write(os.path.join(stems, nm + ".wav"), x.T, SR, subtype="PCM_16")
pre = os.path.join(stems, "pre.wav"); sf.write(pre, mix.T, SR, subtype="FLOAT")
out = os.path.join(ROOT, "audio-final", P["comp"] + ".wav")
# master: gain to -14 LUFS + true-peak limit (loudnorm is unreliable on very short clips)
g = -13.6 - lufs(mix)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false,atrim=0:{DUR}", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
if "words_p" in P:  # words.json on the part's own timeline, for audio-ears
    json.dump([{"w": w["w"], "s": w["s"] - PSTART[P["words_p"] - 1], "e": w["e"] - PSTART[P["words_p"] - 1]} for w in TL["words"] if w["p"] == P["words_p"]], open(os.path.join(stems, "words.json"), "w"))
print(out, f"{DUR:.2f}s")
