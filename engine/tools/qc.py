"""Checks on the finished MP4, run after render. Usage: python engine/tools/qc.py <shortDir> [file.mp4]
Writes out/qc.txt. FAIL = wrong size, frame rate or length (exit 1). WARN = picture too dark for a phone feed.
Brightness is the mean luma (0-255) of frames sampled twice a second."""
import json
import subprocess
import sys
from pathlib import Path

from common import load_spec, short_dir

MIN_MEAN_LUMA = 70      # the 11 Nov batch sat at 47-72 and reads as murky; delhi-smog (102) and giant-humans (124) read well
DARK_FRAME = 40         # a frame this dark is close to a black screen on a phone outdoors
MAX_DARK_SHARE = 0.20
MIN_S, MAX_S = 20, 60


def probe(mp4):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(mp4)],
                         capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    st = j["streams"][0]
    num, den = st["r_frame_rate"].split("/")
    return st["width"], st["height"], float(num) / float(den), float(j["format"]["duration"])


def luma(mp4):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp4), "-vf",
                          "fps=2,scale=270:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-"],
                         capture_output=True, text=True, check=True).stdout
    return [float(line.split("=")[1]) for line in out.splitlines() if "YAVG" in line]


def main():
    d = short_dir()
    mp4 = Path(sys.argv[2]) if len(sys.argv) > 2 else d / "out" / f"{d.name}.mp4"
    if not mp4.exists():
        raise SystemExit(f"no {mp4}: run the render step first")
    spec = load_spec(d)
    fails, warns = [], []
    w, h, fps, secs = probe(mp4)
    land = bool(spec.get("landscape")) or spec.get("width", 1080) > 1080
    if not land and (w * 16 != h * 9 or w < 1080):
        fails.append(f"frame is {w}x{h}, want 9:16 at 1080 wide or more")
    want_fps = spec.get("fps", 60 if spec.get("style") == "real" else 30)
    if abs(fps - want_fps) > 0.01:
        fails.append(f"frame rate is {fps:g}, short.json asks for {want_fps}")
    if not land and not MIN_S <= secs <= MAX_S:
        fails.append(f"length is {secs:.1f}s, want {MIN_S}-{MAX_S}s")
    ys = luma(mp4)
    mean, dark = sum(ys) / len(ys), sum(y < DARK_FRAME for y in ys) / len(ys)
    if mean < MIN_MEAN_LUMA:
        warns.append(f"picture is dark: mean brightness {mean:.0f}/255, want {MIN_MEAN_LUMA}+ (raise RLKIT.look fill / backdrop or the lights)")
    if dark > MAX_DARK_SHARE:
        worst = [f"{i / 2:.1f}s" for i, y in enumerate(ys) if y < DARK_FRAME][:8]
        warns.append(f"{dark:.0%} of frames are near-black (under {DARK_FRAME}/255), e.g. at {', '.join(worst)}")
    lines = [f"FAIL  {f}" for f in fails] + [f"WARN  {x}" for x in warns]
    lines.append(f"info  {mp4.name}: {w}x{h}, {fps:g} fps, {secs:.1f}s, mean brightness {mean:.0f}/255, {dark:.0%} near-black frames")
    lines.append(f"{len(fails)} failure(s), {len(warns)} warning(s)")
    (d / "out" / "qc.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
