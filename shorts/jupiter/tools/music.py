"""Generate a 30s score with Lyria 3 via OpenRouter streamed chat completions.
Usage: python tools/music.py <tag> "<prompt>" """
import base64
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = __import__("os").environ.get("LYRIA", "google/lyria-3-clip-preview")


def load_key() -> str:
    for line in (ROOT.parent.parent / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("OPENROUTER_API_KEY missing")


def main() -> None:
    tag, prompt = sys.argv[1], sys.argv[2]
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
    ext = "wav" if data[:4] == b"RIFF" else "mp3"
    out = ROOT / "audio" / "music" / f"{tag}.{ext}"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    print(f"saved {out.name} ({len(data)} bytes)")
    print("text:", "".join(text)[:800])
    print("usage:", usage)


if __name__ == "__main__":
    main()
