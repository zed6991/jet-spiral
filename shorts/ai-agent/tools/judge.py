"""Ask an audio/vision-capable model to critique media. Usage: python tools/judge.py "<prompt>" file1 [file2 ...]"""
import base64
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = "google/gemini-3.8-flash"


def load_key() -> str:
    for line in (ROOT.parent.parent / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("OPENROUTER_API_KEY missing")


def part_for(path: Path) -> list:
    data = base64.b64encode(path.read_bytes()).decode()
    ext = path.suffix.lower().lstrip(".")
    label = {"type": "text", "text": f"[{path.name}]"}
    if ext in ("wav", "mp3"):
        return [label, {"type": "input_audio", "input_audio": {"data": data, "format": ext}}]
    if ext in ("png", "jpg", "jpeg"):
        mime = "png" if ext == "png" else "jpeg"
        return [label, {"type": "image_url", "image_url": {"url": f"data:image/{mime};base64,{data}"}}]
    if ext == "mp4":
        return [label, {"type": "video_url", "video_url": {"url": f"data:video/mp4;base64,{data}"}}]
    raise SystemExit(f"unsupported: {path}")


def main() -> None:
    prompt, files = sys.argv[1], [Path(p) for p in sys.argv[2:]]
    content = [{"type": "text", "text": prompt}]
    for f in files:
        content.extend(part_for(f))
    body = {"model": MODEL, "messages": [{"role": "user", "content": content}], "max_tokens": 1500}
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {load_key()}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        out = json.load(resp)
    print(out["choices"][0]["message"]["content"])
    print(f"\n[cost ${out.get('usage', {}).get('cost', '?')}]")


if __name__ == "__main__":
    main()
