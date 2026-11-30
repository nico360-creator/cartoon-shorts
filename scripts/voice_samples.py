# Make short Kokoro voice samples so you can pick a narrator.
# Usage: python scripts/voice_samples.py [outdir] [voice1,voice2,...]
import os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

here = os.path.dirname(os.path.abspath(__file__))
vdir = os.path.join(here, "..", "voices")
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, "..", "out", "voice-samples")
voices = sys.argv[2].split(",") if len(sys.argv) > 2 else [
    "am_michael", "af_heart", "am_fenrir", "af_bella", "am_onyx", "af_nicole"]
os.makedirs(out, exist_ok=True)

text = ("In 1970, the state of Oregon tried to get rid of a dead whale with half a ton of dynamite. "
        "A forty-five foot sperm whale has washed up on the beach in Florence, and it's starting to smell. "
        "A man in the crowd with army explosives training says twenty sticks would do it. "
        "They use twenty cases.")

k = Kokoro(os.path.join(vdir, "kokoro-v1.0.onnx"), os.path.join(vdir, "voices-v1.0.bin"))
for v in voices:
    audio, sr = k.create(text, voice=v, speed=1.0, lang="en-us")
    p = os.path.join(out, f"{v}.wav")
    sf.write(p, audio, sr)
    print(f"{v}: {len(audio) / sr:.1f} s -> {p}")
