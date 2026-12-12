# Handoff: one-shot-video (from a Claude Code session, 5 Oct 2026)

Project: code-driven YouTube Shorts. Pages in `engine/web/` render frames in headless Chrome; `engine/tools/make.py` runs
the pipeline (voice, vo, align, music, events, mix, check, snaps, render). Read `engine/README.md` and `engine/STYLES.md`.

## Where things are
- This folder (`~/one-shot-video-local`) is a git worktree on branch **feat/local-pipeline** (commit bd83f87, not pushed).
- `~/one-shot-video` is the main checkout, on `feat/roman-cinema3d` with the owner's own uncommitted work. Don't touch it.
- `main` has the "mograph" style + the first news Short (`shorts/world-right-now`, made with paid Gemini TTS + Lyria).

## The goal
Fully local, free, 24/7 generation of "What's happening in the world right now" news Shorts on this Mac Studio (M1 Ultra 64 GB).

## Mograph style (WebGL2)
- `engine/web/js/mograph.js`: GPU globe (Natural Earth textures, 4 highlight sets, pulse, atmosphere), Canvas 2D motion
  graphics layer, lens pass (bloom, zoom blur, chromatic aberration, grain), optional motion blur. Don't break it.
- `engine/web/js/mg-world.js`: scene types. Hand-made: wHook, wChapter, wHormuz, wOil, wCarrier, wRial, wIraq, wRussia, wOutro.
  Generic, data-only: **wStory** and **wEnd** (documented at the top of their block). short.json `"highlights"` sets countries.

## Local pipeline (engine/tools/auto.py)
`source env.sh && python engine/tools/auto.py [name]` (~5 min): news.py RSS digest -> Ollama qwen3.8:27b-mlx plan + script
(JSON, validated) -> Qwen3-TTS via mlx-audio (`~/ai/tts-venv`, voice Ryan) + stable-ts -> one JSON wStory per story with
cue checks, number-in-facts check, stamp de-dup, and an LLM fact-check pass -> YuE2 music via ComfyUI API
(`~/ai/comfy --gpu-only --force-fp16`, port 8188; `SKIP_MUSIC=1` reuses the last score) -> mix/check/snaps/render.
`engine/tools/daily.sh` runs one episode (not scheduled yet; owner must approve a launchd job).
Example output: `shorts/world-2026-10-05/` (MP4 in out/, gitignored).

## YouTube upload (9 Oct 2026)
- `python engine/tools/youtube.py shorts/<name>`: out/<name>.mp4 + upload.txt -> private Short, out/youtube.json (no
  double posts). PRIVACY=unlisted|public to change. Signed in to the chillzhuq Shorts channel (youtube_token.json,
  client_secret.json: gitignored, never print). Not in daily.sh: auto-posting needs the owner's OK.

## Lessons learned
- Running the local 27B model as a free-roaming coding agent was far too slow (75 min, no output). Use small, strict,
  validated prompts (JSON schema) instead.
- The model invents certainty: keep the fact-check pass (hedges like suspected/alleged must survive).
- words.json times include the 0.15 s VO_OFFSET. Check stills at W=1080: routes in water, text inside the frame.
- YuE2 is ~10x slower when the GPU is shared with Ollama: run steps one at a time.

## Open to-do (owner chose nothing yet)
1. Fix: keywords in auto.py include stop-words from country names ("of" glows in captions).
2. Visual improvements (reviewed by Qwen + Claude): (a) close-up globe should read as 3D: camera tilt/orbit, raised
   glowing country, cloud/haze layers; (b) one text zone per moment: drop label when the title names the country, scrim
   behind headlines, keep callouts off the stats panel; (c) story-type graphics (election bars, strike markers, case
   file, warning ring) and a recap ending that pins all stories on the globe.
3. Thumbnail per episode with Qwen-Image 2.1 in ComfyUI (title text drawn by code). Keep images illustrative, not fake photos.
4. Mix: narration sometimes only ~4 dB over the bed (target 6). Script target is 110-140 words.
5. Push the branch / merge to main / schedule daily.sh when the owner says so.
