"""Shrink every pause in a take to at most MAX_GAP, then apply a tempo lift.
Usage: python tools/edit_vo.py <shortDir> [voice]   (voice defaults to short.json "voice") -> audio/vo.wav"""
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

from common import load_spec, short_dir

MAX_GAP = 0.30
CHAPTER_MIN = 1.3
FADE = 0.012


def pauses(path):
    err = subprocess.run(["ffmpeg", "-i", str(path), "-af", "silencedetect=n=-40dB:d=0.2", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    return list(zip(starts, ends))


def main():
    d = short_dir()
    spec = load_spec(d)
    voice = sys.argv[2] if len(sys.argv) > 2 else spec.get("voice", "Charon")
    tempo = float(spec.get("tempo", 1.06))
    src = d / "audio" / "takes" / f"{voice}.wav"
    audio, sr = sf.read(src, dtype="float64")
    gaps = pauses(src)
    head = gaps[0][1] - 0.05 if gaps and gaps[0][0] == 0 else 0.0
    tail = gaps[-1][0] + 0.15 if gaps and gaps[-1][1] >= len(audio) / sr - 0.01 else len(audio) / sr
    # long-form: pauses longer than CHAPTER_MIN are deliberate chapter breaks (tts.py inserts them) -> spec "chapterGap"
    max_gap, chap = float(spec.get("maxGap", MAX_GAP)), spec.get("chapterGap")
    inner = [g for g in gaps if g[0] > head + 0.01 and g[1] < tail - 0.01 and g[1] - g[0] > max_gap]
    n = int(FADE * sr)
    ro, ri = np.cos(np.linspace(0, np.pi / 2, n)), np.sin(np.linspace(0, np.pi / 2, n))
    pieces, cur = [], int(head * sr)
    for s, e in inner:
        keep = chap if chap and e - s >= CHAPTER_MIN else max_gap
        if spec.get("naturalPauses") and keep == max_gap:
            # shrink long pauses in proportion instead of cutting all of them to one length: sentence breaks keep a
            # breath, short commas stay short, so the rhythm doesn't sound machine-even
            keep = min(0.7, max_gap + 0.4 * (e - s - max_gap))
        pieces.append(audio[cur:int((s + keep / 2) * sr)])
        cur = int((e - keep / 2) * sr)
    pieces.append(audio[cur:int(tail * sr)])
    out = pieces[0]
    for p in pieces[1:]:
        out = np.concatenate([out[:-n], out[-n:] * ro + p[:n] * ri, p[n:]])
    edit = d / "audio" / "vo_edit.wav"
    sf.write(edit, out, sr, subtype="PCM_16")
    final = d / "audio" / "vo.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(edit), "-af", f"atempo={tempo},aresample=48000", "-ar", "48000", str(final)], check=True)
    print(f"{len(audio)/sr:.2f}s -> {len(out)/sr:.2f}s -> {sf.info(final).duration:.2f}s ({len(inner)} pauses tightened, tempo {tempo})")


if __name__ == "__main__":
    main()
