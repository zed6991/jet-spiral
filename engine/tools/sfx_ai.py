"""AI sound-effect pack from Stable Audio 3 Medium in a local ComfyUI.
Usage: python tools/sfx_ai.py <shortDir> [--force]
For every sound kind in audio/events.json that has a prompt below, makes a few takes -> audio/sfx/<kind>_<n>.wav
(trimmed, faded, peak-normalised). mix.py uses these instead of the synth/sample versions when they exist; delete the
folder to go back. short.json "sfx": {"<kind>": "prompt"} overrides or adds prompts."""
import json
import sys

import numpy as np
import soundfile as sf

import comfy
from common import load_spec, short_dir
from sfx import SR

# kind: (prompt, seconds generated, takes, max seconds kept)
PROMPTS = {
    "slap": ("A single sheet of thick paper slapped flat onto a cork board, close-up, dry, one-shot", 2, 4, 0.3),
    "pin": ("A single metal push pin pressed into a cork board, tiny sharp click, close-up one-shot", 2, 3, 0.25),
    "whoosh": ("A fast short air whoosh swish passing by, clean transition one-shot", 2, 3, 0.7),
    "whooshDown": ("A descending deep swoosh falling down in pitch, transition one-shot", 2, 2, 1.0),
    "zip": ("A thin red string pulled tight very quickly, short taut zip, one-shot", 2, 3, 0.5),
    "type": ("Fast typing on an old mechanical computer keyboard, clicky keys, continuous", 6, 2, 6.0),
    "marker": ("A felt-tip marker writing quickly on paper, squeaky strokes, continuous", 6, 2, 6.0),
    "stamp": ("A heavy rubber stamp slammed hard onto paper on a wooden desk, one-shot thud", 2, 3, 0.6),
    "boom": ("A deep cinematic boom impact with sub bass and a short rumble tail, one-shot", 4, 2, 2.5),
    "buzz": ("A harsh computer error buzzer, access denied alarm beep, one-shot", 2, 2, 0.8),
    "rip": ("A sheet of paper torn quickly in one rip, one-shot", 2, 2, 0.6),
    "riser": ("A cinematic tension riser, rising noise and synth swell building up to a peak, ends abruptly", 4, 2, 4.0),
    "glitch": ("A short digital glitch stutter, data corruption sound effect, one-shot", 2, 2, 0.6),
    "endhit": ("A huge cinematic trailer hit, deep boom with metallic slam and a long dark reverb tail, one-shot", 6, 2, 5.0),
}


def graph(prompt, seconds, takes, seed, prefix):
    """Same graph as ComfyUI's audio_stable_audio_3_medium template (prompt written directly, no LLM rewrite)."""
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "stable_audio_3_medium.safetensors"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "t5gemma_b_b_ul2.safetensors", "type": "stable_audio", "device": "default"}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": prompt}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": ""}},
        "5": {"class_type": "EmptyLatentAudio", "inputs": {"seconds": float(seconds), "batch_size": takes}},
        "6": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["3", 0], "negative": ["4", 0], "latent_image": ["5", 0],
              "seed": seed, "steps": 8, "cfg": 1.0, "sampler_name": "lcm", "scheduler": "simple", "denoise": 1.0}},
        "7": {"class_type": "VAEDecodeAudio", "inputs": {"samples": ["6", 0], "vae": ["1", 2]}},
        "8": {"class_type": "SaveAudio", "inputs": {"audio": ["7", 0], "filename_prefix": prefix}},
    }


def clean(x, keep, tail_end=False):
    """Mono, trim leading silence (or keep the end for risers), cap length with a fade-out, peak-normalise."""
    x = x.mean(axis=1) if x.ndim > 1 else x
    lvl = np.abs(x) > 0.02 * (np.abs(x).max() + 1e-9)
    if lvl.any():
        a, b = np.argmax(lvl), len(x) - np.argmax(lvl[::-1])
        x = x[max(0, a - int(0.003 * SR)):b]
    n = int(keep * SR)
    x = x[-n:] if tail_end else x[:n]
    f = min(len(x) // 4, int(0.08 * SR))
    if f:
        x[-f:] *= np.linspace(1, 0, f) if not tail_end else 1
    x[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return 0.95 * x / (np.abs(x).max() + 1e-9)


def main():
    d = short_dir()
    force = "--force" in sys.argv
    facts = json.loads((d / "audio" / "events.json").read_text(encoding="utf-8"))
    kinds = sorted({e["kind"] for e in facts["events"]} | {"endhit"})
    spec = load_spec(d)
    # "kind": "prompt" or ["prompt", seconds kept] (custom kinds default to 2 s kept)
    prompts = {**PROMPTS}
    for k, v in spec.get("sfx", {}).items():
        base = PROMPTS.get(k, ("", 3, 3, 2.0))
        prompts[k] = (v, *base[1:]) if isinstance(v, str) else (v[0], max(2, int(v[1] + 1)), base[2], float(v[1]))
    # ambience beds with a "prompt": one 11 s take -> amb_<name>.wav (mix.py loops it)
    for a in spec.get("ambience", []):
        if a.get("prompt"):
            k = "amb_" + a["name"]
            kinds.append(k)
            prompts[k] = (a["prompt"], 11, 1, 11.0)
    out_dir = d / "audio" / "sfx"
    out_dir.mkdir(parents=True, exist_ok=True)
    for i, k in enumerate(kinds):
        if k not in prompts:
            print(f"  {k}: no prompt, keeps the synth version")
            continue
        if not force and (list(out_dir.glob(f"{k}_*.wav")) or (out_dir / f"{k}.wav").exists()):
            continue
        prompt, secs, takes, keep = prompts[k]
        files = comfy.run(graph(prompt, secs, takes, 1000 + i, f"audio/oneshot/{d.name}_sfx_{k}"), f"Stable Audio 3: {k}")
        for f in list(out_dir.glob(f"{k}_*.wav")) + list(out_dir.glob(f"{k}.wav")):
            f.unlink()
        for n, src in enumerate(files):
            tmp = comfy.fetch(src, out_dir / f"_{k}.wav", rate=SR)
            x, _ = sf.read(tmp, always_2d=True)
            name = f"{k}.wav" if k.startswith("amb_") else f"{k}_{n}.wav"
            sf.write(out_dir / name, clean(x, keep, tail_end=(k == "riser")), SR, subtype="PCM_16")
            tmp.unlink()
    print(f"AI sfx pack: {len(list(out_dir.glob('*.wav')))} files in {out_dir}")


if __name__ == "__main__":
    main()
