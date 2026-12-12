"""Thumbnail for a finished episode: Claude writes an illustrative image prompt, Qwen-Image 2.1 (ComfyUI) paints it,
the title is drawn on top by code. Output: shorts/<name>/out/thumb.jpg (1080x1920). Illustrative only: no real people, no text in the art.
Usage: python engine/tools/thumb.py shorts/<name>      (needs ComfyUI up and idle; ~3 min on the M1 Ultra)"""
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comfy  # noqa: E402
from auto import llm  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

FONTS = ["/System/Library/Fonts/Supplemental/Arial Black.ttf", "/System/Library/Fonts/Supplemental/Impact.ttf",
         "/System/Library/Fonts/Helvetica.ttc"]
STYLE = ("dramatic editorial illustration, bold cinematic lighting, rich colour, clean composition with empty space at the top "
         "and bottom, no text, no letters, no logos, no real people or recognisable faces")


def graph(prompt, seed):
    return {
        "1": {"class_type": "UnetLoaderGGUF", "inputs": {"unet_name": "qwen-image-2.1-UC-Q4_K_M.gguf"}},
        "2": {"class_type": "QwenImage21Cache", "inputs": {"model": ["1", 0], "device": "auto", "dtype": "default"}},
        # the w4a8 encoder needs NVIDIA kernels; the bf16 one works on the Mac
        "3": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_8b_bf16.safetensors", "type": "qwen_image", "device": "default"}},
        "4": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_2.1_vae_bf16.safetensors"}},
        "5": {"class_type": "TextEncodeQwenImage21", "inputs": {"clip": ["3", 0], "negative_prompt": "", "resolution": 1024, "prompt": prompt}},
        "6": {"class_type": "EmptyLatentImage", "inputs": {"width": 864, "height": 1536, "batch_size": 1}},
        "7": {"class_type": "KSampler", "inputs": {"model": ["2", 0], "positive": ["5", 0], "negative": ["5", 1], "latent_image": ["6", 0],
              "seed": seed, "steps": 25, "cfg": 1, "sampler_name": "euler", "scheduler": "simple", "denoise": 1}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["4", 0]}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": "thumb/ep"}},
    }


def paint(prompt):
    comfy.ensure_up()
    t0 = time.time()
    pid = comfy.call("/prompt", {"prompt": graph(prompt, random.randrange(2**32))})["prompt_id"]
    while True:
        h = comfy.call(f"/history/{pid}").get(pid)
        if h and h["status"].get("status_str") in ("success", "error"):
            break
        time.sleep(2)
    if h["status"]["status_str"] != "success":
        raise SystemExit(f"image failed: {json.dumps(h['status'].get('messages'))[-800:]}")
    img = next(a for o in h["outputs"].values() for a in o.get("images", []))
    print(f"  image: {time.time() - t0:.0f}s in ComfyUI")
    return comfy.COMFY_OUT / img.get("subfolder", "") / img["filename"]


def font(size):
    for f in FONTS:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def wrap(draw, text, fnt, width):
    lines, cur = [], ""
    for w in text.split():
        if draw.textlength((cur + " " + w).strip(), font=fnt) <= width:
            cur = (cur + " " + w).strip()
        else:
            lines.append(cur); cur = w
    return lines + [cur]


def main():
    d = Path(sys.argv[1]).resolve()
    plan = json.loads((d / "plan.json").read_text(encoding="utf-8"))
    title = (plan.get("hook_title") or "WORLD RIGHT NOW").upper()
    stories = "; ".join(s["headline"] for s in plan["stories"])
    desc = llm("You write prompts for an image model. Reply with one paragraph, no preamble.",
               f"Write an image prompt for a vertical thumbnail that symbolises these news stories without showing real people, "
               f"text or flags of real events: {stories}. Use one strong central visual metaphor (e.g. a globe, a storm, a cracked map). "
               f"Style: {STYLE}.", None, 0.8).strip()
    print("  prompt:", desc[:160])
    art = Image.open(paint(desc)).convert("RGB").resize((1080, 1920), Image.LANCZOS)
    shade = Image.new("RGBA", art.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for y in range(1920):  # dark gradient at the bottom so the title is readable on any art
        a = int(200 * max(0, (y - 1000) / 920) ** 1.4)
        sd.line([(0, y), (1080, y)], fill=(0, 0, 0, a))
    art = Image.alpha_composite(art.convert("RGBA"), shade).convert("RGB")
    dr = ImageDraw.Draw(art)
    size = 120
    while size > 56:
        fnt = font(size)
        lines = wrap(dr, title, fnt, 960)
        if len(lines) <= 4:
            break
        size -= 8
    y = 1780 - len(lines) * int(size * 1.1)
    for ln in lines:
        dr.text((60, y), ln, font=fnt, fill=(255, 214, 10), stroke_width=6, stroke_fill=(0, 0, 0))
        y += int(size * 1.1)
    out = d / "out" / "thumb.jpg"
    art.save(out, quality=90)
    print("thumbnail:", out)


if __name__ == "__main__":
    main()
