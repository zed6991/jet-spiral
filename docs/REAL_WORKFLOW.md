# The `real` workflow, as used up to 14 Nov 2026

This records how a house-style Short is made today, and exactly how the last four uploads (the 11 Nov "motion batch")
were built. It is the baseline that the `feat/quality-pass` branch changes. Style rules and gotchas live in `CLAUDE.md`.

## What a Short is

| File | Role |
|---|---|
| `shorts/<name>/script.txt` | Narration, 85-106 words |
| `shorts/<name>/short.json` | Voice, music, SFX prompts and the scene list (`"style": "real", "kit": "<kit>"`) |
| `shorts/<name>/upload.txt` | Title, `Category: 27`, description, sources |
| `engine/web/js/rl-<kit>.js` | The film itself: SDF scene, materials, lights, cameras and 2D overlays, one kit per Short |
| `engine/web/js/real.js` + `engine/web/real.html` | Shared raymarcher, post chain, captions and 2D helpers |

Everything under `audio/` except `words.json`, `words_raw.json` and `events.json` is generated and not in git; so is `out/`.

## Steps

1. **Pick a topic.** `engine/tools/curiosity.py` gathers candidates (Google Trends, Wikipedia most-viewed, Reddit
   ELI5/TIL) into `shorts/_briefs/<date>-candidates.json`. The `/trend-short` skill automates the whole chain.
2. **Write** `script.txt`, `short.json` (copied from a recent Short) and `upload.txt`.
   On `feat/quality-pass`, `python engine/tools/make.py new <name>` scaffolds all three in this style.
3. **Voice and timings.** Since 12 Dec 2026 the voice is a VoxCPM2 clone (`"tts": "clone", "tts_engine": "voxcpm"`), which
   does not need ComfyUI. The `voice` line below describes the older Qwen setup.
   `python engine/tools/make.py shorts/<name> voice vo align`
   - `voice`: Qwen3-TTS VoiceDesign via ComfyUI, best of `tts_takes`, optionally filtered by `tts_window` (seconds).
   - `vo`: pause tightening, tempo and the `hq` vocal chain.
   - `align`: stable-ts word timings into `audio/words.json` (re-run with `ALIGN_MODEL=small.en` if words collapse).
4. **Write the kit** `rl-<kit>.js`: scenes keyed by `type`, each cued in `short.json` as `"at": "<phrase>-0.1"`.
5. **Drafts.** `W=540 node engine/tools/snap.js shorts/<name> [times]`, then read `out/sheet.jpg`. Iterate on the kit.
6. **Music.** ACE-Step needs a second ComfyUI on port 8189 started with `--bf16-unet`; run the music step with
   `COMFY_URL=http://127.0.0.1:8189`, then stop that instance.
7. **Build.** `python engine/tools/make.py shorts/<name>` runs music, events, sfx (Stable Audio), mix, check, snaps, render.
   After kit or cue edits only: `python engine/tools/make.py shorts/<name> events sfx mix check render`.
8. **Review** frames from the MP4 and `out/check.txt` (loudness -14 LUFS, narration 6 dB over the bed).
9. **Upload** private and scheduled: `PUBLISH_AT=<iso> python engine/tools/youtube.py shorts/<name>`. One Short per day at 14:00Z.

## The motion batch (11 Nov 2026)

Brief: `shorts/_briefs/2026-11-11-motion-batch.md`. Four trending-curiosity Shorts with motion transitions.

| Short | Kit | Scenes | Voice | Slot (14:00Z) |
|---|---|---|---|---|
| `jet-spiral` | `rl-jet.js` | 12 | male | 29 Nov |
| `ship-waves` | `rl-waves.js` | 10 | female | 30 Nov |
| `fever-chills` | `rl-fever.js` | 12 | male | 1 Dec |
| `winter-sky` | `rl-winter.js` | 8 | female | 2 Dec |

What was new in this batch:
- **Transitions.** Each scene in `short.json` takes `"tr": "whip" | "zoom" | "flash" | "cut"` (default is a 0.4 s
  dissolve) and optional `"trDir"`. `real.js` moves the camera on both sides of the cut and adds directional or radial
  blur, or a flash, in the post shader.
- **Kinetic 2D helpers** in `real.js`: `kinetic()` (spring letters and wipe bar), `counter()`, `ring()` (HUD target
  ring), `meter()`, `pin3()` (3D-tracked callout) and `streak()`.
- **Voices.** `voice_design` describes the speaker in prose; `tts_takes` 4 with `tts_window` `[33, 40]` keeps takes of
  the right length.

Settings shared by all four: 30 fps, 1080x1920, `captionSize` 90, `captionWords` 3, `tempo` 1.0, `tail` 1.8,
ACE-Step music at -16 dB, AI SFX on, kit `spp` 12 and `shutter` 0.5, x264 CRF 16.

Timings from `shorts/jet-spiral/make.log`: voice 26 s in ComfyUI, music 32 s, SFX 57 s, mix 7 s, render 233 s
(39 s film), 340 s for the full build. Each Short was built two or three times (`make.log`, `make2.log`, `make3.log`)
as the kit was revised after reviewing stills.

## Known weaknesses (review of 14 Nov)

1. Frames are dark: mean brightness 47-72 of 255 for this batch, against 102-124 for `delhi-smog` and `giant-humans`.
2. Titles, HUD labels and captions overlap in places; nothing checks for it.
3. The bottom third of most shots is empty floor, and a few scenes are blank or out of focus.
4. Models are flat, untextured shapes.
5. Motion blur steps visibly at 12 samples per frame on fast motion.
6. Sparkle on very thin geometry (jet blade tips) that extra samples do not remove.
7. 30 fps.

## What `feat/quality-pass` changed (14 Nov 2026)

| Weakness | Change |
|---|---|
| 1. Dark frames | `look.fill` and `look.backdrop` in `real.js`; the four kits retuned. Mean brightness: jet 64 to 89, waves 47 to 71, fever 72 to 90, winter 56 to 77 |
| 2. Overlapping text | `layout` step (`engine/tools/layout.js`), `pin3` labels kept inside the frame and above the captions, captions capped at 800 px |
| 3. Blank or cramped shots | Fever dial cameras pulled back. The empty lower third is still open |
| 4. Flat models | Not started |
| 5. Stepped motion blur | At least 960 shutter samples per second, and a per-pixel shutter offset (`shutterJ()`) for fast spins |
| 6. Sparkle on thin geometry | Wider highlight lobe when a surface is seen in a glossy reflection |
| 7. 30 fps | 60 fps is the default for the real style |

Also new: `preflight` and `qc` steps, an upload gate in `youtube.py`, `UPSCALE=1440` masters, the `clip` test render and
a real-style `make.py new`. Proof renders are `shorts/<name>/out/<name>_q.mp4`; the scheduled uploads were not replaced.
