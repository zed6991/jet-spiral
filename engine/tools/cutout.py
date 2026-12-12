"""Paper cutouts for the "collage" style: Qwen-Image 2.1 paints each subject on a plain backdrop and BiRefNet cuts it out,
in one ComfyUI job. A local picture (e.g. a public-domain engraving) can be cut out instead of painting one.
Output: shorts/<name>/cutouts/<id>.png (RGBA, trimmed to the subject plus a small margin).
short.json: "cutouts": {"<id>": {"prompt": "...", "seed": 7, "w": 1024, "h": 1024}, "<id2>": {"src": "path/to/picture.jpg"}}
plus optional "cutoutStyle" appended to every prompt; "cut": false keeps the whole rectangle (a photo print).
Usage: python engine/tools/cutout.py shorts/<name> [id ...] [--force]     (~1-1.5 min per cutout on the M1 Ultra)"""
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, gaussian_filter, label

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comfy  # noqa: E402

STYLE = ("studio product photograph, sharp focus, high detail, the whole subject in frame with space around it, "
         "isolated on a plain flat light grey background, soft even light, no text, no letters, no logos, no watermark")
COMFY_IN = Path.home() / "ai/ComfyUI/input"


def graph(prompt, seed, steps, w, h, prefix, src=None):
    g = {
        "20": {"class_type": "LoadBackgroundRemovalModel", "inputs": {"bg_removal_name": "birefnet.safetensors"}},
        "21": {"class_type": "RemoveBackground", "inputs": {"bg_removal_model": ["20", 0], "image": ["16", 0]}},
        "22": {"class_type": "MaskToImage", "inputs": {"mask": ["21", 0]}},
        "23": {"class_type": "SaveImage", "inputs": {"images": ["22", 0], "filename_prefix": f"{prefix}_mask"}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["16", 0], "filename_prefix": f"{prefix}_rgb"}},
    }
    if src:
        g["16"] = {"class_type": "LoadImage", "inputs": {"image": src}}
        return g
    g.update({
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_2.1_turbo_bf16.safetensors", "weight_dtype": "default"}},
        "3": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_8b_bf16.safetensors", "type": "qwen_image", "device": "default"}},
        "4": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_2.1_vae_bf16.safetensors"}},
        "5": {"class_type": "TextEncodeQwenImage21", "inputs": {"clip": ["3", 0], "negative_prompt": "", "resolution": 1024, "prompt": prompt}},
        "6": {"class_type": "EmptyLatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "7": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["5", 0], "negative": ["5", 1], "latent_image": ["6", 0],
              "seed": seed, "steps": steps, "cfg": 1, "sampler_name": "euler", "scheduler": "simple", "denoise": 1}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["4", 0]}},
        "16": {"class_type": "SplitImageWithAlpha", "inputs": {"image": ["8", 0]}},  # this VAE decodes RGBA
    })
    return g


def run(g, label_):
    comfy.ensure_up()
    t0 = time.time()
    pid = comfy.call("/prompt", {"prompt": g})["prompt_id"]
    while True:
        h = comfy.call(f"/history/{pid}").get(pid)
        if h and h["status"].get("status_str") in ("success", "error"):
            break
        time.sleep(2)
    if h["status"]["status_str"] != "success":
        raise SystemExit(f"{label_} failed: {json.dumps(h['status'].get('messages'))[-1500:]}")
    out = {}
    for node, o in h["outputs"].items():
        for a in o.get("images", []):
            out[node] = comfy.COMFY_OUT / a.get("subfolder", "") / a["filename"]
    print(f"  {label_}: {time.time() - t0:.0f}s in ComfyUI", flush=True)
    return out


def compose(rgb_path, mask_path, dst, cut=True, keep_parts=False):
    """RGB + soft mask -> RGBA trimmed to the subject. Specks are dropped and holes inside the subject filled, so the
    white sticker border drawn around the alpha later stays one clean outline."""
    rgb = Image.open(rgb_path).convert("RGB")
    if not cut:
        rgb.save(dst)
        return
    a = np.asarray(Image.open(mask_path).convert("L").resize(rgb.size), dtype=np.float32) / 255.0
    solid = a > 0.5
    lab, n = label(solid)
    if n > 1 and not keep_parts:  # keep blobs at least 4% of the biggest one
        sizes = np.bincount(lab.ravel())[1:]
        keep = np.flatnonzero(sizes >= sizes.max() * 0.04) + 1
        solid = np.isin(lab, keep)
        a = a * gaussian_filter(solid.astype(np.float32), 2).clip(0, 1)
    filled = binary_fill_holes(solid)
    a = np.maximum(a, (filled & ~solid).astype(np.float32))
    ys, xs = np.nonzero(a > 0.05)
    m = 12
    box = (max(xs.min() - m, 0), max(ys.min() - m, 0), min(xs.max() + m + 1, rgb.width), min(ys.max() + m + 1, rgb.height))
    out = np.dstack([np.asarray(rgb), np.round(a * 255).astype(np.uint8)])
    Image.fromarray(out, "RGBA").crop(box).save(dst)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    d = Path(args[0]).resolve()
    spec = json.loads((d / "short.json").read_text(encoding="utf-8"))
    only = set(args[1:])
    out = d / "cutouts"
    out.mkdir(exist_ok=True)
    style = spec.get("cutoutStyle", STYLE)
    for cid, p in spec.get("cutouts", {}).items():
        if only and cid not in only:
            continue
        if (out / f"{cid}.png").exists() and "--force" not in sys.argv:
            continue
        prefix = f"cutouts/{d.name}_{cid}"
        if p.get("src"):
            name = f"{d.name}_{cid}{Path(p['src']).suffix}"
            shutil.copy(d / p["src"], COMFY_IN / name)
            g = graph(None, 0, 0, 0, 0, prefix, src=name)
        else:
            g = graph(f"{p['prompt']}. {p.get('style', style)}", p.get("seed", 7), p.get("steps", 8),
                      p.get("w", 1024), p.get("h", 1024), prefix)
        files = run(g, f"cutout {cid}")
        compose(files["9"], files["23"], out / f"{cid}.png", p.get("cut", True), p.get("parts", False))


if __name__ == "__main__":
    main()
