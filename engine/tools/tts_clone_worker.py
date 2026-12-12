"""Chatterbox voice-clone worker, started by tts.py in the TTS venv (~/ai/tts-venv).
Two backends with the same job format and settings:
  - Apple Silicon: mlx-audio (`CLONE_MODEL`, default mlx-community/chatterbox-fp16).
  - NVIDIA / anything else: the PyTorch `chatterbox-tts` package (Resemble AI, MIT) on CUDA if present.
argv: <job.json>  with {"ref": wav, "out": dir, "chunks": [text], "takes": n, "seed": s, "exaggeration": e, "cfg": c,
"temperature": t, "model": repo}. Writes <out>/c<i>_t<k>.wav (24 kHz mono) for every chunk i and take k.
Takes also step the temperature a little (+0.05 per take, cycling over 3): the seed alone changes a Chatterbox read
very little."""
import json
import random
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

job = json.loads(Path(sys.argv[1]).read_text())
out = Path(job["out"])
out.mkdir(parents=True, exist_ok=True)

try:
    import mlx.core as mx  # noqa: F401
    BACKEND = "mlx"
except ImportError:
    BACKEND = "torch"


def run_mlx():
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model
    from mlx_audio.utils import load_audio
    model = load_model(job["model"])
    ref = mx.array(np.array(load_audio(job["ref"], sample_rate=model.sample_rate)))

    def gen(text, seed, temp):
        mx.random.seed(seed)
        parts = [np.array(r.audio) for r in model.generate(text, ref_audio=ref, verbose=False, max_new_tokens=1500,
                 exaggeration=job["exaggeration"], cfg_weight=job["cfg"], temperature=temp)]
        return np.concatenate(parts).astype(np.float32)
    return gen, model.sample_rate


def run_torch():
    import torch
    from chatterbox.tts import ChatterboxTTS
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTTS.from_pretrained(device=device)
    model.prepare_conditionals(job["ref"], exaggeration=job["exaggeration"])
    print(f"chatterbox (torch) on {device}", flush=True)

    def gen(text, seed, temp):
        torch.manual_seed(seed)
        if device == "cuda":
            torch.cuda.manual_seed_all(seed)
        with torch.inference_mode():
            wav = model.generate(text, exaggeration=job["exaggeration"], cfg_weight=job["cfg"], temperature=temp)
        return wav.squeeze(0).float().cpu().numpy()
    return gen, model.sr


gen, sr = run_mlx() if BACKEND == "mlx" else run_torch()
for i, text in enumerate(job["chunks"]):
    for k in range(job["takes"]):
        seed = job["seed"] + 101 * i + k
        np.random.seed(seed); random.seed(seed)
        x = gen(text, seed, job["temperature"] + 0.05 * (k % 3))
        sf.write(out / f"c{i}_t{k}.wav", x, sr)
        print(f"chunk {i} take {k}: {len(x) / sr:.1f}s", flush=True)
