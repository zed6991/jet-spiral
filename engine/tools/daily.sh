#!/bin/bash
# One unattended "World right now" episode: trends -> Claude script -> local voice/music -> render -> PRIVATE YouTube upload.
# Run it by hand when you want an episode: bash engine/tools/daily.sh (wrap in caffeinate -i so the Mac stays awake).
# You publish it yourself in Studio.
# Logs: shorts/<name>/out/auto.log and logs/daily.log. Review list: logs/review.md. Needs OPENROUTER_API_KEY (env, .env, or the main checkout's .env).
cd "$(dirname "$0")/../.." || exit 1
source env.sh
mkdir -p logs
NAME="world-$(date +%Y-%m-%d-%H%M)"
notify() { osascript -e "display notification \"$1\" with title \"One-shot video\"" >/dev/null 2>&1; }
fail() { echo "FAILED $NAME: $1 (see shorts/$NAME/out/auto.log)"; notify "FAILED: $1"; exit 1; }
{
  echo "=== $(date) $NAME"
  # ComfyUI jobs share the GPU: if one is running, stop instead of wrecking it (run again when it is done)
  if [ "${SKIP_MUSIC:-0}" != "1" ]; then
    if ! curl -s -m 5 localhost:8188/system_stats >/dev/null; then
      (nohup "$HOME/ai/comfy" --gpu-only --force-fp16 >> "$HOME/ai/comfy.run.log" 2>&1 &); sleep 60
    fi
    busy=$(curl -s -m 5 localhost:8188/queue | python3 -c "import sys,json;q=json.load(sys.stdin);print(len(q.get('queue_running',[]))+len(q.get('queue_pending',[])))" 2>/dev/null || echo 0)
    [ "$busy" = "0" ] || fail "ComfyUI is busy with another job; run again when it finishes"
  fi
  mkdir -p "shorts/$NAME/out"
  python engine/tools/trends.py "shorts/$NAME" 4 || fail "trend research"
  python engine/tools/auto.py "$NAME" || fail "episode build"
  [ -f "shorts/$NAME/out/$NAME.mp4" ] || fail "no mp4"
  secs=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "shorts/$NAME/out/$NAME.mp4" | cut -d. -f1)
  { [ "$secs" -ge 20 ] && [ "$secs" -le 60 ]; } || fail "video is ${secs}s, expected 20-60"
  [ "${THUMB:-1}" = "1" ] && { python engine/tools/thumb.py "shorts/$NAME" || echo "thumbnail skipped"; }
  PRIVACY=private python engine/tools/youtube.py "shorts/$NAME" || fail "upload"
  python engine/tools/ledger.py "shorts/$NAME"
  url=$(python3 -c "import json;print(json.load(open('shorts/$NAME/out/youtube.json'))['url'])")
  echo "- $(date '+%a %d %b') $NAME $url (private, review and publish in Studio)" >> logs/review.md
  notify "New Short uploaded as Private: review and publish in Studio"
  echo "OK $NAME $url"
} >> logs/daily.log 2>&1
