"""VoxCPM2 voice-clone worker (Apache-2.0, 48 kHz), started by tts.py for short.json "tts": "clone", "tts_engine": "voxcpm".
Runs in its own environment (VOX_PY, default ~/tts_env/tests/vox). Same job format as tts_clone_worker.py; the reference clip
needs a .txt transcript next to it, because the model continues that clip (its "ultimate cloning" mode) to keep the voice steady."""
import json
import sys
from pathlib import Path

import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from voxcpm import VoxCPM

job = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out = Path(job["out"])
ref = Path(job["ref"])
text_of_ref = ref.with_suffix(".txt").read_text(encoding="utf-8").strip()
try:
    repo = snapshot_download("openbmb/VoxCPM2", local_files_only=True)
except Exception:
    repo = "openbmb/VoxCPM2"
model = VoxCPM.from_pretrained(repo, load_denoiser=False)
sr = model.tts_model.sample_rate
for i, text in enumerate(job["chunks"]):
    for k in range(job["takes"]):
        torch.manual_seed(job["seed"] + 101 * i + k)
        torch.cuda.manual_seed_all(job["seed"] + 101 * i + k)
        x = model.generate(text=text, prompt_wav_path=str(ref), prompt_text=text_of_ref, reference_wav_path=str(ref),
                           cfg_value=job.get("vox_cfg", 2.0), inference_timesteps=job.get("vox_steps", 20))
        sf.write(out / f"c{i}_t{k}.wav", x, sr)
        print(f"chunk {i} take {k}: {len(x) / sr:.1f}s", flush=True)
