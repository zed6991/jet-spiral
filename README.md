# One-Shot Video

Code-driven YouTube Shorts. Every frame is drawn by a program (no AI video, no Blender), the narration, music and
sound effects are generated locally, and one command takes a script to a checked, upload-ready MP4.

| Read this | For |
|---|---|
| **[docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md)** | **How a video is generated, from script to MP4. Start here** |
| [docs/REAL_WORKFLOW.md](docs/REAL_WORKFLOW.md) | The current workflow, step by step |
| [CLAUDE.md](CLAUDE.md) | House style rules, narration recipe and gotchas |
| [docs/WRITING.md](docs/WRITING.md) | How to write a script |
| [engine/STYLES.md](engine/STYLES.md), [engine/README.md](engine/README.md), [GUIDE.md](GUIDE.md) | The older styles (evidence board, mograph, clay and others). Kept working, not used for new Shorts |

## How it works

```
script.txt ──► voice (VoxCPM2) ───► word timings (stable-ts) ──┐
                                                                ▼
short.json (scenes cued by spoken phrases) ──► kit  engine/web/js/rl-<kit>.js
                                                                │
                              WebGL2 raymarcher draws each frame in headless Chrome
                                                                │
                music (ACE-Step) + SFX (Stable Audio) ──► mix   │
                                                                ▼
                                    ffmpeg ──► out/<name>.mp4 (1080x1920, 60 fps)
```

A Short is three hand-written files in `shorts/<name>/` (`script.txt`, `short.json`, `upload.txt`) plus one kit file
that defines the 3D scene, cameras and on-screen graphics. Scenes are cued by phrases from the narration
(`"at": "In your brain-0.1"`), never by typed times. Rendering the same inputs again gives the same video.

## Setup

- Python 3.11+ with `pip install -r requirements.txt`, Node.js with `npm install`, `ffmpeg` and Google Chrome.
- `env.sh` is not in git. It is a small local script that puts the tools on the path and activates the Python environment.
- Local audio needs ComfyUI on port 8188 for music and SFX. On a Mac, the music step needs a second instance on port 8189
  started with `--bf16-unet` (`COMFY_URL=http://127.0.0.1:8189`).
- The voice (VoxCPM2) runs in its own Python environment (`VOX_PY`) and copies a reference clip: a `.wav` plus a `.txt`
  transcript in `VOICE_REFS`. Neither the model nor the clip is in git.
- Uploading needs `client_secret.json` and `youtube_token.json` in the repo root. Both are gitignored.

## Make a Short

```bash
python engine/tools/make.py new my-topic                    # scaffold short.json, script.txt and upload.txt
# write script.txt (85-106 words) and upload.txt
python engine/tools/make.py shorts/my-topic voice vo align  # narration and word timings
# write engine/web/js/rl-<kit>.js and the scenes in short.json
W=540 node engine/tools/snap.js shorts/my-topic             # draft stills -> out/sheet.jpg
python engine/tools/make.py shorts/my-topic clip            # optional: 15 s test render
python engine/tools/make.py shorts/my-topic                 # full build with every check
PUBLISH_AT=<iso time> python engine/tools/youtube.py shorts/my-topic   # private, scheduled upload
```

## Quality checks

The full build writes four reports into `shorts/<name>/out/`. `youtube.py` refuses to upload while any has a `FAIL`.

| Report | Step | Catches |
|---|---|---|
| `preflight.txt` | `preflight` | Script length, missing kit or scenes, upload title, category and sources |
| `check.txt` | `check` | Loudness (-14 LUFS), narration level over the music, guessed word timings |
| `layout.txt` | `layout` | Captions overlapping labels, text off the frame or under the Shorts buttons, text too small |
| `qc.txt` | `qc` | Frame size, frame rate, length and brightness of the finished MP4 |

Render with `UPSCALE=1440` to also write a 1440p master, which YouTube serves at about three times the 1080p bitrate.

## Repository layout

| Path | What |
|---|---|
| `engine/web/` | The pages that draw frames. `real.html` + `js/real.js` is the house-style raymarcher; `js/rl-*.js` are the kits |
| `engine/tools/` | The pipeline: `make.py` runs the steps; `render.js`, `layout.js`, `qc.py`, `youtube.py` and others do the work |
| `shorts/<name>/` | One folder per Short. Generated audio and `out/` are not in git |
| `docs/` | Workflow and writing guides |
| `legacy/original-film/` | "What's the Point?", the hand-built film the engine grew out of. `engine/tools/sfx.py` still borrows its synth kit |
