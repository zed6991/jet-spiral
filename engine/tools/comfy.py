"""Minimal client for a local ComfyUI (env COMFY_URL, default http://127.0.0.1:8188): queue an API-format graph,
wait for it, and return the audio files it saved. Used by tts.py, music.py and sfx_ai.py for local generation.
Mac: start ComfyUI with ~/ai/comfy --gpu-only --force-fp16 --bf16-unet.
Windows PC: the portable install at C:\\ComfyUI\\ComfyUI_windows_portable (run_nvidia_gpu.bat, default flags; never
--force-fp16, ACE-Step goes silent). COMFY_OUT defaults to the first output folder that exists."""
import json
import os
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path

COMFY = os.environ.get("COMFY_URL", "http://127.0.0.1:8188")
_OUTS = [Path.home() / "ai" / "ComfyUI" / "output", Path("C:/ComfyUI/ComfyUI_windows_portable/ComfyUI/output")]
COMFY_OUT = Path(os.environ.get("COMFY_OUT") or next((str(p) for p in _OUTS if p.is_dir()), str(_OUTS[0])))


def call(path, body=None):
    req = urllib.request.Request(COMFY + path, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(req, timeout=60).read())


def ensure_up():
    try:
        call("/system_stats")
    except Exception:
        raise SystemExit(f"ComfyUI is not running at {COMFY} (start it with: ~/ai/comfy --gpu-only --force-fp16 --bf16-unet)")


def run(graph, label):
    """Queue a graph and block until it finishes. Returns the saved audio files (Paths), in node order."""
    ensure_up()
    t0 = time.time()
    try:
        pid = call("/prompt", {"prompt": graph})["prompt_id"]
    except urllib.error.HTTPError as err:
        raise SystemExit(f"{label}: ComfyUI rejected the graph: {err.read()[:1500]!r}")
    while True:
        h = call(f"/history/{pid}").get(pid)
        if h and (h["status"].get("completed") is not None or h["status"].get("status_str") == "error"):
            break
        time.sleep(2)
    if h["status"].get("status_str") != "success":
        raise SystemExit(f"{label} failed: {json.dumps(h['status'].get('messages'))[-1500:]}")
    files = [COMFY_OUT / a.get("subfolder", "") / a["filename"] for o in h["outputs"].values() for a in o.get("audio", [])]
    print(f"  {label}: {time.time() - t0:.0f}s in ComfyUI")
    return files


def fetch(src, dst, rate=None, mono=False):
    """Copy a ComfyUI output to dst; converts with ffmpeg when the format, rate or channels differ."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    if src.suffix == dst.suffix and not rate and not mono:
        shutil.copyfile(src, dst)
        return dst
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(src)]
    cmd += ["-ar", str(rate)] if rate else []
    cmd += ["-ac", "1"] if mono else []
    subprocess.run(cmd + [str(dst)], check=True)
    return dst
