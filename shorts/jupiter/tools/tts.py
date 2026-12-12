"""Generate narration takes via OpenRouter TTS. Usage: python tools/tts.py <voice> [<voice> ...]"""
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = os.environ.get("TTS_MODEL", "google/gemini-3.8-flash-tts")
SAMPLE_RATE = 24000

DIRECTION = (
    "Narrate this YouTube Short like a gripping true-crime documentary: a confident, low, "
    "slightly gravelly storyteller revealing a secret. Punchy, fast-paced and urgent, but crisp and clear. "
    "Land the numbers with weight. Only short beats at the ellipses. Say the misspelling 'Fandation' "
    "exactly as written, with a knowing, slightly amused emphasis. End with a satisfying, wry payoff."
)

SCRIPT = (ROOT / "script.txt").read_text(encoding="utf-8").strip()


def load_key() -> str:
    for line in (ROOT.parent.parent / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("OPENROUTER_API_KEY missing from .env")


def synth(voice: str, key: str, tag: str) -> Path:
    body = {
        "model": MODEL,
        "input": f"{DIRECTION}\n\n{SCRIPT}" if os.environ.get("INLINE_DIRECTION") else SCRIPT,
        "voice": voice,
        "response_format": "pcm",
    }
    if not os.environ.get("INLINE_DIRECTION"):
        body["instructions"] = DIRECTION
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/audio/speech",
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=180) as resp:
        ctype = resp.headers.get("Content-Type", "")
        data = resp.read()
    rate = SAMPLE_RATE
    if "rate=" in ctype:
        rate = int(ctype.split("rate=")[1].split(";")[0])
    out_dir = ROOT / "audio" / "takes"
    out_dir.mkdir(parents=True, exist_ok=True)
    pcm = out_dir / f"{tag}_{voice}.pcm"
    pcm.write_bytes(data)
    wav = pcm.with_suffix(".wav")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", str(pcm), str(wav)],
        check=True,
    )
    pcm.unlink()
    print(f"{wav.name}: {len(data) / 2 / rate:.2f}s")
    return wav


if __name__ == "__main__":
    api_key = load_key()
    run_tag = os.environ.get("TAG", "take")
    for v in sys.argv[1:]:
        try:
            synth(v, api_key, run_tag)
        except urllib.error.HTTPError as err:
            print(f"{v}: HTTP {err.code} {err.read()[:300]!r}")
