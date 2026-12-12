"""Generate a score with Lyria 3 Pro (~60s+, long enough for any short) via OpenRouter.
Usage: python tools/music.py <shortDir> [tag]   prompt from short.json music.prompt -> audio/music/<tag>.mp3
short.json music.engine "local" (or env LOCAL=1) uses YuE2 + instrumental LoRA in a running local ComfyUI instead (free,
but ~20 min for 60 s on an M1 Ultra). music.engine "ace" uses ACE-Step 1.5 XL turbo in ComfyUI (free, fast, instrumental):
music.prompt becomes the style tags, plus music.bpm (100) and music.key ("D minor"). music.seconds sets the length (default 60)."""
import base64
import time
import json
import os
import sys
import urllib.request
from pathlib import Path

from common import load_key, load_spec, short_dir

MODEL = os.environ.get("LYRIA", "google/lyria-3-pro-preview")


def yue2_graph(style, seconds, seed, prefix):
    """YuE2 3B instrumental (same graph as ~/ai/runpod-comfyui quick_bench). Style text is the music prompt."""
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "yue2_3b_bf16.safetensors"}},
        "2": {"class_type": "LoraLoader", "inputs": {"lora_name": "yue2_ar_lora_inst_v3abc_comfyui.safetensors", "strength_model": 0.0,
              "strength_clip": 1.0, "model": ["1", 0], "clip": ["1", 1]}},
        "3": {"class_type": "LoraLoader", "inputs": {"lora_name": "yue2_nar_lora_joint_v4_comfyui.safetensors", "strength_model": 1.0,
              "strength_clip": 0.0, "model": ["2", 0], "clip": ["2", 1]}},
        "4": {"class_type": "PrimitiveStringMultiline", "inputs": {"value": style}},
        "5": {"class_type": "PrimitiveStringMultiline", "inputs": {"value": "[intro]\n[verse]\n[chorus]\n[verse]\n[chorus]\n[outro]"}},
        "6": {"class_type": "SeedNode", "inputs": {"seed": seed}},
        "7": {"class_type": "YuE2GenerateABC", "inputs": {"mode": "full", "max_abc_tokens": 2500, "temperature": 0.7, "top_p": 0.9, "top_k": 30,
              "repetition_penalty": 1.005, "penalty_window": 100, "clip": ["3", 1], "style": ["4", 0], "lyrics": ["5", 0], "seed": ["6", 0]}},
        "8": {"class_type": "PreviewAny", "inputs": {"source": ["7", 0]}},
        "9": {"class_type": "YuE2GenerateMusic", "inputs": {"mode": "full", "max_duration": float(seconds), "temperature": 1.0, "top_p": 0.95,
              "top_k": 100, "repetition_penalty": 1.2, "clip": ["3", 1], "style": ["4", 0], "lyrics": ["5", 0], "abc": ["8", 0], "seed": ["6", 0]}},
        "10": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["9", 0]}},
        "11": {"class_type": "EmptyYuE2LatentAudio", "inputs": {"batch_size": 1, "seconds": ["9", 1]}},
        "12": {"class_type": "KSampler", "inputs": {"steps": 32, "cfg": 1.0, "sampler_name": "dpm_2", "scheduler": "sgm_uniform", "denoise": 1.0,
               "model": ["3", 0], "positive": ["9", 0], "negative": ["10", 0], "latent_image": ["11", 0], "seed": ["6", 0]}},
        "13": {"class_type": "VAEDecodeAudio", "inputs": {"samples": ["12", 0], "vae": ["1", 2]}},
        "14": {"class_type": "SaveAudioMP3", "inputs": {"filename_prefix": prefix, "quality": "320k", "audio": ["13", 0]}},
    }


def ace_graph(tags, seconds, seed, prefix, bpm, key, lyrics="[Instrumental]"):
    """ACE-Step 1.5 XL turbo, instrumental (same graph as ComfyUI's audio_ace_step1_5_xl_turbo template, no lyrics)."""
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "acestep_v1.5_xl_turbo_bf16.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3.0}},
        "3": {"class_type": "DualCLIPLoader", "inputs": {"clip_name1": "qwen_0.6b_ace15.safetensors", "clip_name2": "qwen_4b_ace15.safetensors",
              "type": "ace", "device": "default"}},
        "4": {"class_type": "VAELoader", "inputs": {"vae_name": "ace_1.5_vae.safetensors"}},
        "5": {"class_type": "TextEncodeAceStepAudio1.5", "inputs": {"clip": ["3", 0], "tags": tags, "lyrics": lyrics, "seed": seed,
              "bpm": int(bpm), "duration": float(seconds), "timesignature": "4", "language": "en", "keyscale": key,
              "generate_audio_codes": True, "cfg_scale": 2.0, "temperature": 0.85, "top_p": 0.9, "top_k": 0, "min_p": 0.0}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
        "7": {"class_type": "EmptyAceStep1.5LatentAudio", "inputs": {"seconds": float(seconds), "batch_size": 1}},
        "8": {"class_type": "KSampler", "inputs": {"model": ["2", 0], "positive": ["5", 0], "negative": ["6", 0], "latent_image": ["7", 0],
              "seed": seed, "steps": 8, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0}},
        "9": {"class_type": "VAEDecodeAudio", "inputs": {"samples": ["8", 0], "vae": ["4", 0]}},
        "10": {"class_type": "SaveAudioMP3", "inputs": {"filename_prefix": prefix, "quality": "320k", "audio": ["9", 0]}},
    }


def main_local(root, tag, m):
    import comfy
    seed = int(m.get("seed", int(time.time()) % 100000))
    prefix = f"audio/oneshot/{root.name}_{tag}_{seed}"
    if m.get("engine") == "ace":
        name = "ACE-Step 1.5"
        graph = ace_graph(m["prompt"], m.get("seconds", 60), seed, prefix, m.get("bpm", 100), m.get("key", "D minor"),
                          m.get("structure", "[Instrumental]"))  # section tags, e.g. "[Intro]\n\n[Build]\n\n[Drop]"
    else:
        name = "YuE2"
        graph = yue2_graph(m["prompt"], m.get("seconds", 60), seed, prefix)
    files = comfy.run(graph, name)
    out = comfy.fetch(files[0], root / "audio" / "music" / f"{tag}.mp3")
    print(f"saved {out.name} from local {name} (seed {seed})")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Lyria's text may hold symbols cp1252 can't print
    ROOT = short_dir()
    tag = sys.argv[2] if len(sys.argv) > 2 else "score"
    m = load_spec(ROOT).get("music", {})
    # long-form: music.tracks [{file, at, prompt?}] - the prompt comes from the track whose file stem is <tag>
    prompt = next((tr["prompt"] for tr in m.get("tracks", []) if tr.get("prompt") and Path(tr["file"]).stem == tag), m.get("prompt"))
    if not prompt:
        raise SystemExit("short.json needs music.prompt")
    if m.get("engine") in ("local", "ace") or os.environ.get("LOCAL") == "1":
        return main_local(ROOT, tag, {**m, "prompt": prompt})
    body = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "modalities": ["text", "audio"],
        "audio": {"format": "wav"},
        "stream": True,
    }
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {load_key()}", "Content-Type": "application/json"},
    )
    chunks, text, usage = [], [], None
    with urllib.request.urlopen(req, timeout=600) as resp:
        for raw in resp:
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            payload = line[5:].strip()
            if payload == "[DONE]":
                break
            evt = json.loads(payload)
            usage = evt.get("usage") or usage
            for choice in evt.get("choices", []):
                delta = choice.get("delta", {})
                if delta.get("content"):
                    text.append(delta["content"])
                audio = delta.get("audio") or {}
                if audio.get("data"):
                    chunks.append(audio["data"])
                if audio.get("transcript"):
                    text.append(audio["transcript"])
    data = b"".join(base64.b64decode(c) for c in chunks)
    if not data:
        raise SystemExit(f"no audio returned; model said: {''.join(text)[:400]!r}")
    ext = "wav" if data[:4] == b"RIFF" else "mp3"
    out = ROOT / "audio" / "music" / f"{tag}.{ext}"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    print(f"saved {out.name} ({len(data)} bytes)")
    print("text:", "".join(text)[:800])
    print("usage:", usage)


if __name__ == "__main__":
    main()
