# Voice test: Chatterbox (MIT) built-in voices, no Kokoro clone.
# Usage: python voice_sample_chatterbox.py <text_file> <out_dir>
import os
import sys
import time

import numpy as np
import scipy.io.wavfile as wavfile
import torch

text_file, out_dir = sys.argv[1], sys.argv[2]
lines = [l.strip() for l in open(text_file, encoding="utf-8") if l.strip()]
os.makedirs(out_dir, exist_ok=True)


def run(name, model, **kw):
    torch.manual_seed(7)
    t0 = time.time()
    parts = []
    for line in lines:
        w = model.generate(line, **kw)
        parts.append(w.squeeze(0).cpu().numpy().astype(np.float32))
        parts.append(np.zeros(int(model.sr * 0.3), dtype=np.float32))
    a = np.concatenate(parts)
    a = a / max(1e-6, float(np.max(np.abs(a)))) * 0.9
    wavfile.write(os.path.join(out_dir, name + ".wav"), model.sr, (a * 32767).astype(np.int16))
    print(f"{name}: {len(a) / model.sr:.1f} s audio in {time.time() - t0:.0f} s", flush=True)


from chatterbox.tts_turbo import ChatterboxTurboTTS

run("chatterbox_turbo_builtin", ChatterboxTurboTTS.from_pretrained(device="cpu"),
    temperature=0.8, repetition_penalty=1.2)

from chatterbox.tts import ChatterboxTTS

run("chatterbox_expressive", ChatterboxTTS.from_pretrained(device="cpu"),
    exaggeration=0.75, cfg_weight=0.3)
