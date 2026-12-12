"""Word timings for the final VO, re-spelled to match script.txt.
Usage: python tools/align.py <shortDir>   -> audio/words_raw.json, audio/words.json

Default: free local forced alignment against the known script (pip install stable-ts). Whisper-1's own word
timestamps often come back zero-length or smeared across neighbours, which drags captions and cues off the voice.
ALIGN=api forces the paid OpenRouter transcription; it is also the fallback when stable-ts isn't installed."""
import difflib
import importlib.util
import json
import os
import re
import subprocess

import requests

from common import VO_OFFSET, load_key, short_dir

MODEL = os.environ.get("STT_MODEL", "openai/whisper-1")
LOCAL_MODEL = os.environ.get("ALIGN_MODEL", "base.en")


def align_local(d) -> dict:
    """Force-align script.txt to vo.wav on CPU. Same shape as the API's verbose_json so respell() is shared."""
    import stable_whisper
    model = stable_whisper.load_model(LOCAL_MODEL, device="cpu")
    script = (d / "script.txt").read_text(encoding="utf-8").strip()
    result = model.align(str(d / "audio" / "vo.wav"), script, language="en")
    words = [{"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)} for w in result.all_words()]
    return {"text": result.text, "words": words, "aligner": f"stable-ts {LOCAL_MODEL}"}


def transcribe(d) -> dict:
    mp3 = d / "audio" / "vo16.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(d / "audio" / "vo.wav"), "-ar", "16000", "-ac", "1", "-b:a", "48k", str(mp3)], check=True)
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
    unmatched = []
    for j in range(len(out)):  # tokens with no audio match borrow a neighbour's slot
        if out[j] is None:
            prev = out[j - 1] if j else (0.0, 0.0)
            out[j] = (prev[1], prev[1] + 0.05)
            unmatched.append(toks[j])
    words = [{"w": t, "s": round(s + VO_OFFSET, 3), "e": round(e + VO_OFFSET, 3)} for t, (s, e) in zip(toks, out)]
    return words, unmatched


def fix_short_words(d, words, min_len=0.06):
    """The aligner gives words after a pause zero length (and lets the previous word swallow the pause).
    Snap each such word to the end of the silence before it, measured from vo.wav."""
    err = subprocess.run(["ffmpeg", "-i", str(d / "audio" / "vo.wav"), "-af", "silencedetect=n=-35dB:d=0.12", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    ends = [float(x) + VO_OFFSET for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    starts = [float(x) + VO_OFFSET for x in re.findall(r"silence_start: ([0-9.]+)", err)]
    fixed = 0
    for i, w in enumerate(words):
        if w["e"] - w["s"] >= min_len:
            continue
        lo = words[i - 1]["s"] if i else 0.0
        cand = [(s0, e0) for s0, e0 in zip(starts, ends) if lo < e0 <= w["s"] + 0.1]
        if not cand:
            continue
        s0, e0 = cand[-1]
        if i and words[i - 1]["e"] > s0:
            words[i - 1]["e"] = round(max(words[i - 1]["s"] + 0.05, s0), 3)
        nxt = words[i + 1]["e"] if i + 1 < len(words) else e0 + 0.5
        w["s"], w["e"] = round(e0, 3), round(max(w["e"], min(e0 + 0.25, e0 + (nxt - e0) / 2)), 3)
        if i + 1 < len(words) and words[i + 1]["s"] < w["e"]:
            words[i + 1]["s"] = w["e"]
        fixed += 1
    for i, w in enumerate(words[1:], 1):  # mid-phrase leftovers: borrow the tail of the previous word
        p = words[i - 1]
        if w["e"] - w["s"] < min_len and p["e"] - p["s"] > 0.2:
            p["e"] = w["s"] = round(max(p["s"] + (p["e"] - p["s"]) * 0.6, w["e"] - 0.1), 3)
            fixed += 1
    return fixed


def main():
    d = short_dir()
    local = os.environ.get("ALIGN") != "api" and importlib.util.find_spec("stable_whisper") is not None
    if not local and os.environ.get("ALIGN") != "api":
        print("stable-ts not installed: using the paid API (pip install stable-ts for free local alignment)")
    raw = align_local(d) if local else transcribe(d)
    (d / "audio" / "words_raw.json").write_text(json.dumps(raw, indent=1), encoding="utf-8")
    words, unmatched = respell(raw["words"], (d / "script.txt").read_text(encoding="utf-8"))
    fixed = fix_short_words(d, words)
    (d / "audio" / "words.json").write_text(json.dumps(words, indent=0), encoding="utf-8")
    heard = raw.get("text", "")
    diff = [w for w in difflib.ndiff([norm(x) for x in (d / "script.txt").read_text(encoding="utf-8").split()],
                                      [norm(x) for x in heard.split()]) if w[0] in "+-"]
    print(f"{len(words)} words, narration ends {words[-1]['e']:.2f}s ({fixed} zero-length words snapped to pauses)")
    if unmatched:
        print("no audio match for:", unmatched)
    if diff:
        print("transcript differs from script (check the take):", " ".join(diff[:30]))


if __name__ == "__main__":
    main()
