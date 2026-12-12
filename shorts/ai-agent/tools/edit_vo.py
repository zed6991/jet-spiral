"""Shrink every pause in the chosen take to at most MAX_GAP, then apply a tempo lift."""
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "audio" / "takes" / "a_Charon.wav"
OUT = ROOT / "audio" / "vo_edit.wav"
FINAL = ROOT / "audio" / "vo.wav"
MAX_GAP = 0.30
TEMPO = 1.06
FADE = 0.012


def pauses(path):
    err = subprocess.run(["ffmpeg", "-i", str(path), "-af", "silencedetect=n=-40dB:d=0.2", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    return list(zip(starts, ends))


def main():
    audio, sr = sf.read(SRC, dtype="float64")
    gaps = pauses(SRC)
    head = gaps[0][1] - 0.05 if gaps and gaps[0][0] == 0 else 0.0
    tail = gaps[-1][0] + 0.15 if gaps and gaps[-1][1] >= len(audio) / sr - 0.01 else len(audio) / sr
    inner = [g for g in gaps if g[0] > head + 0.01 and g[1] < tail - 0.01 and g[1] - g[0] > MAX_GAP]
    n = int(FADE * sr)
    ro, ri = np.cos(np.linspace(0, np.pi / 2, n)), np.sin(np.linspace(0, np.pi / 2, n))
    pieces, cur = [], int(head * sr)
    for s, e in inner:
        keep = MAX_GAP / 2
        pieces.append(audio[cur:int((s + keep) * sr)])
        cur = int((e - keep) * sr)
    pieces.append(audio[cur:int(tail * sr)])
    out = pieces[0]
    for p in pieces[1:]:
        out = np.concatenate([out[:-n], out[-n:] * ro + p[:n] * ri, p[n:]])
    sf.write(OUT, out, sr, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(OUT), "-af", f"atempo={TEMPO},aresample=48000", "-ar", "48000", str(FINAL)], check=True)
    print(f"{len(audio)/sr:.2f}s -> {len(out)/sr:.2f}s -> {sf.info(FINAL).duration:.2f}s ({len(inner)} pauses tightened)")


if __name__ == "__main__":
    main()
