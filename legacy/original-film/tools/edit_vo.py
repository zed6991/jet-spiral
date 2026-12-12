"""Tighten pauses in the chosen narration take and apply a gentle tempo lift.

Each pause (start, end) found by silencedetect is shrunk to TARGET seconds by removing
audio from its middle, with short equal-power crossfades so no clicks are introduced.
"""
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "audio" / "takes" / "b_Sulafat.wav"
OUT = ROOT / "audio" / "vo_edit.wav"
FINAL = ROOT / "audio" / "vo.wav"
TEMPO = 1.035
FADE = 0.015

# (pause_start, pause_end, target_length) from silencedetect at -40dB
PAUSES = [
    (5.824625, 6.711958, 0.60),   # question... | What is
    (8.919750, 9.759875, 0.55),   # life? | We searched
    (15.552542, 16.554625, 0.72), # note. | Maybe
    (17.708708, 18.626250, 0.60), # point. | Purpose
    (22.039875, 22.668542, 0.50), # make. | In a kindness
    (26.732500, 27.772292, 0.68), # close. | So...
    (28.142500, 28.950250, 0.62), # So... | what
]
HEAD_TRIM = 0.20
TAIL_END = 29.95


def main() -> None:
    audio, sr = sf.read(SRC, dtype="float64")
    fade_n = int(FADE * sr)
    ramp_out = np.cos(np.linspace(0, np.pi / 2, fade_n))
    ramp_in = np.sin(np.linspace(0, np.pi / 2, fade_n))

    pieces = []
    cursor = int(HEAD_TRIM * sr)
    for start, end, target in PAUSES:
        length = end - start
        remove = length - target
        cut_a = int((start + target / 2) * sr)
        cut_b = int((start + target / 2 + remove) * sr)
        pieces.append(audio[cursor:cut_a])
        cursor = cut_b
    pieces.append(audio[cursor:int(TAIL_END * sr)])

    joined = pieces[0]
    for nxt in pieces[1:]:
        # pauses are near-silent, so an equal-power crossfade is inaudible
        overlap = joined[-fade_n:] * ramp_out + nxt[:fade_n] * ramp_in
        joined = np.concatenate([joined[:-fade_n], overlap, nxt[fade_n:]])
    joined[-int(0.2 * sr):] *= np.linspace(1, 0, int(0.2 * sr))
    sf.write(OUT, joined, sr, subtype="PCM_16")
    print(f"edited: {len(joined) / sr:.2f}s")

    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(OUT), "-af",
         f"atempo={TEMPO},aresample=48000", "-ar", "48000", str(FINAL)],
        check=True,
    )
    print(f"final: {sf.info(FINAL).duration:.2f}s")


if __name__ == "__main__":
    main()
