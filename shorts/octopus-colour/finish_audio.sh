#!/usr/bin/env bash
# Adds the real soundtrack to the already-rendered octopus-colour video, without re-rendering the picture.
# Needs ComfyUI running (C:\ComfyUI\ComfyUI_windows_portable\run_nvidia_gpu.bat) for ACE-Step music + Stable Audio SFX.
# Run from the repo root:  bash shorts/octopus-colour/finish_audio.sh
set -euo pipefail
D=shorts/octopus-colour
PY=.venv/Scripts/python.exe
$PY engine/tools/make.py $D music sfx events mix check
for f in "$D/out/octopus-colour.mp4" "$D/out/octopus-colour_1440.mp4"; do
  [ -f "$f" ] || continue
  tmp="${f%.mp4}_tmp.mp4"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  ffmpeg -v error -y -i "$f" -i "$D/audio/mix.wav" -map 0:v -map 1:a -c:v copy -af apad -c:a aac -b:a 320k -ar 48000 \
    -t "$dur" -movflags +faststart "$tmp"
  mv -f "$tmp" "$f"
done
$PY engine/tools/make.py $D qc
echo "done: check $D/out/check.txt and qc.txt, then upload with youtube.py"
