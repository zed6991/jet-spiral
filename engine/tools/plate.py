"""Background plates for the "epic" style: Qwen-Image 2.1 paints each plate in short.json "plates", Depth Anything 3 estimates
its depth and sky mask in the same ComfyUI job. Output in shorts/<name>/plates/:
  <id>.jpg     the painting (1088x1920)
  <id>_d.png   depth, 16-bit packed into R (high byte) and G (low byte), smoothed; 0 = nearest, 1 = farthest
  <id>_s.png   sky probability (white = sky)
short.json: "plates": {"<id>": {"prompt": "...", "seed": 7}, ...} plus optional "plateStyle" appended to every prompt.
Usage: python engine/tools/plate.py shorts/<name> [id ...] [--force]     (~2-3 min per plate on the M1 Ultra)"""
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comfy  # noqa: E402

W, H = 1088, 1920
STYLE = ("cinematic film still, photorealistic, shot on ARRI Alexa, anamorphic lens, volumetric light, atmospheric haze, rich colour grade, "
         "ultra detailed, no text, no letters, no logos, no watermark")


def graph(prompt, seed, steps, prefix):
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_2.1_turbo_bf16.safetensors", "weight_dtype": "default"}},
        # the w4a8 encoder needs NVIDIA kernels; the bf16 one works on the Mac
        "3": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_8b_bf16.safetensors", "type": "qwen_image", "device": "default"}},
        "4": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_2.1_vae_bf16.safetensors"}},
        "5": {"class_type": "TextEncodeQwenImage21", "inputs": {"clip": ["3", 0], "negative_prompt": "", "resolution": 1024, "prompt": prompt}},
        "6": {"class_type": "EmptyLatentImage", "inputs": {"width": W, "height": H, "batch_size": 1}},
        "7": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["5", 0], "negative": ["5", 1], "latent_image": ["6", 0],
              "seed": seed, "steps": steps, "cfg": 1, "sampler_name": "euler", "scheduler": "simple", "denoise": 1}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["4", 0]}},
        "16": {"class_type": "SplitImageWithAlpha", "inputs": {"image": ["8", 0]}},  # this VAE decodes RGBA; DA3 wants RGB
        "9": {"class_type": "SaveImage", "inputs": {"images": ["16", 0], "filename_prefix": f"{prefix}_rgb"}},
        "10": {"class_type": "LoadDA3Model", "inputs": {"model_name": "depth_anything_3_mono_large.safetensors", "weight_dtype": "default"}},
        "11": {"class_type": "DA3Inference", "inputs": {"da3_model": ["10", 0], "image": ["16", 0], "resolution": 1008,
               "resize_method": "upper_bound_resize", "mode": "mono"}},
        "12": {"class_type": "DA3Render", "inputs": {"da3_geometry": ["11", 0], "output": "depth", "output.normalization": "min_max",
               "output.apply_sky_clip": True}},
        "13": {"class_type": "DA3Render", "inputs": {"da3_geometry": ["11", 0], "output": "sky_mask", "output.colored": False}},
        "14": {"class_type": "SaveImage", "inputs": {"images": ["12", 0], "filename_prefix": f"{prefix}_depth"}},
        "15": {"class_type": "SaveImage", "inputs": {"images": ["13", 0], "filename_prefix": f"{prefix}_sky"}},
    }


def run(g, label):
    comfy.ensure_up()
    t0 = time.time()
    pid = comfy.call("/prompt", {"prompt": g})["prompt_id"]
    while True:
        h = comfy.call(f"/history/{pid}").get(pid)
        if h and h["status"].get("status_str") in ("success", "error"):
            break
        time.sleep(2)
    if h["status"]["status_str"] != "success":
        raise SystemExit(f"{label} failed: {json.dumps(h['status'].get('messages'))[-1500:]}")
    out = {}
    for node, o in h["outputs"].items():
        for a in o.get("images", []):
            out[node] = comfy.COMFY_OUT / a.get("subfolder", "") / a["filename"]
    print(f"  {label}: {time.time() - t0:.0f}s in ComfyUI", flush=True)
    return out


def save_depth(src, dst, sky):
    """8-bit depth -> smoothed float -> 16 bits in R/G, so the displaced mesh has no terraces. Near = 0. Sky pushed to 1."""
    d = gaussian_filter(np.asarray(Image.open(src).convert("L"), dtype=np.float32) / 255.0, 3)
    s = np.asarray(Image.open(sky).convert("L"), dtype=np.float32) / 255.0
    if d[: d.shape[0] // 8].mean() < d[-d.shape[0] // 8:].mean():  # model gave near = white (top of frame is usually far)
        d = 1.0 - d
    d = np.maximum(d, np.clip((s - 0.4) / 0.2, 0, 1))
    q = np.clip(np.round(d * 65535), 0, 65535).astype(np.uint32)
    rgb = np.stack([(q >> 8).astype(np.uint8), (q & 255).astype(np.uint8), np.zeros_like(q, dtype=np.uint8)], -1)
    Image.fromarray(rgb, "RGB").save(dst)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    d = Path(args[0]).resolve()
    spec = json.loads((d / "short.json").read_text(encoding="utf-8"))
    plates = spec.get("plates", {})
    only = set(args[1:])
    out = d / "plates"
    out.mkdir(exist_ok=True)
    style = spec.get("plateStyle", STYLE)
    for pid, p in plates.items():
        if only and pid not in only:
            continue
        if (out / f"{pid}.jpg").exists() and "--force" not in sys.argv:
            continue
        files = run(graph(f"{p['prompt']}. {style}", p.get("seed", 7), p.get("steps", 8), f"plates/{d.name}_{pid}"), f"plate {pid}")
        Image.open(files["9"]).convert("RGB").save(out / f"{pid}.jpg", quality=93)
        Image.open(files["15"]).convert("L").save(out / f"{pid}_s.png")
        save_depth(files["14"], out / f"{pid}_d.png", files["15"])


if __name__ == "__main__":
    main()
