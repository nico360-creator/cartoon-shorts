# Voice test: Qwen3-TTS (Apache-2.0) on CPU.
# Usage: python voice_sample_qwen.py design|custom <text_file> <out_dir>
import os
import sys
import time

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

mode, text_file, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
text = " ".join(l.strip() for l in open(text_file, encoding="utf-8") if l.strip())
os.makedirs(out_dir, exist_ok=True)
torch.manual_seed(7)

STYLE = (
    "Warm, curious American male storyteller narrating a kids' cartoon explainer. "
    "Very expressive and human: questions clearly rise in pitch at the end, "
    "surprising lines get bigger and brighter, sleepy lines get soft, slow and quiet. "
    "Natural pauses, a light smile in the voice."
)


def save(name, wavs, sr, t0):
    path = os.path.join(out_dir, name + ".wav")
    sf.write(path, wavs[0], sr)
    print(f"{name}: {len(wavs[0]) / sr:.1f} s audio in {time.time() - t0:.0f} s", flush=True)


if mode == "design":
    m = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32
    )
    t0 = time.time()
    wavs, sr = m.generate_voice_design(text=text, language="English", instruct=STYLE)
    save("qwen_design_storyteller", wavs, sr, t0)
else:
    m = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map="cpu", dtype=torch.float32
    )
    print("speakers:", m.get_supported_speakers(), flush=True)
    for spk in ("Ryan", "Aiden"):
        t0 = time.time()
        wavs, sr = m.generate_custom_voice(
            text=text,
            language="English",
            speaker=spk,
            instruct="Lively, curious storyteller. Questions rise at the end; sleepy lines soft and slow.",
        )
        save(f"qwen_{spk.lower()}", wavs, sr, t0)
