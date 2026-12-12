"""Word timings for the final VO via OpenRouter transcription, re-spelled to match script.txt.
Usage: python tools/align.py   -> audio/words_raw.json, audio/words.json, web/js/words.js"""
import json
import os
import re
import subprocess
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
MODEL = os.environ.get("STT_MODEL", "openai/whisper-1")
VO_OFFSET = 0.15  # must match mix.py


def load_key() -> str:
    for line in (ROOT.parent.parent / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("OPENROUTER_API_KEY missing")


def transcribe() -> dict:
    mp3 = ROOT / "audio" / "vo16.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(ROOT / "audio" / "vo.wav"), "-ar", "16000", "-ac", "1", "-b:a", "48k", str(mp3)], check=True)
    with mp3.open("rb") as fh:
        resp = requests.post(
            "https://openrouter.ai/api/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {load_key()}"},
            files={"file": ("vo.mp3", fh, "audio/mpeg")},
            data={"model": MODEL, "response_format": "verbose_json", "timestamp_granularities[]": "word"},
            timeout=300,
        )
    if resp.status_code != 200:
        raise SystemExit(f"HTTP {resp.status_code}: {resp.text[:400]}")
    return resp.json()


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def respell(raw_words: list, script: str) -> list:
    """Map transcribed timings onto the script's own tokens (sequence alignment by normalised text)."""
    import difflib
    toks = script.split()
    a = [norm(w["word"]) for w in raw_words]
    b = [norm(t) for t in toks]
    out = [None] * len(toks)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal" or (i2 - i1) == (j2 - j1):
            for k in range(j2 - j1):
                out[j1 + k] = (raw_words[i1 + k]["start"], raw_words[i1 + k]["end"])
        elif i2 > i1:  # spread the span evenly across script tokens
            s, e = raw_words[i1]["start"], raw_words[i2 - 1]["end"]
            n = j2 - j1
            for k in range(n):
                out[j1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    for j in range(len(out)):  # tokens with no audio match borrow a neighbour's slot
        if out[j] is None:
            prev = out[j - 1] if j else (0.0, 0.0)
            out[j] = (prev[1], prev[1] + 0.05)
    return [{"w": t, "s": round(s + VO_OFFSET, 3), "e": round(e + VO_OFFSET, 3)} for t, (s, e) in zip(toks, out)]


def main():
    raw = transcribe()
    (ROOT / "audio" / "words_raw.json").write_text(json.dumps(raw, indent=1), encoding="utf-8")
    print("heard:", raw.get("text"))
    words = respell(raw["words"], (ROOT / "script.txt").read_text(encoding="utf-8"))
    (ROOT / "audio" / "words.json").write_text(json.dumps(words, indent=0), encoding="utf-8")
    (ROOT / "web" / "js" / "words.js").write_text("const WORDS = " + json.dumps(words) + ";\n", encoding="utf-8")
    for w in words:
        print(f"{w['s']:6.2f} {w['w']}")


if __name__ == "__main__":
    main()
