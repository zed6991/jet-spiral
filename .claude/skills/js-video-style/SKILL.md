---
name: js-video-style
description: JS VIDEO STYLE, the jet-spiral recipe. Makes a new 35-40 s "why does X look like that" Short built the same way as shorts/jet-spiral. One hero machine or object is modelled as SDFs in a new real-style kit and lit like a studio product shot. 10-12 short scenes are cut on narration cues, with whip, zoom and flash transitions, kinetic titles, stamps and word-by-word captions. Renders at 1080p60 with 16 spp and a 1440p master. Use when the owner says "JS VIDEO STYLE", "/js-video-style", "make it like the jet spiral one", or names a topic to build in this style. Args: the topic (required), and optionally "draft" to stop after the draft sheet.
---

# JS VIDEO STYLE: a Short built like `shorts/jet-spiral`

The reference film is `shorts/jet-spiral` ("Why Jet Engines Have a Spiral Painted On", 39.4 s, 1080p60). Its full
breakdown is in `docs/replicas/jet-spiral/README.md`, with `reference-sheet.jpg` beside it.
**Read that README before building.** This skill is the reusable version of that film. Everything not covered here
follows `CLAUDE.md`: the `real` house style, the narration recipe, the model detail standard and the gotchas.

Args: a topic, for example "why tyres have little rubber hairs". If none is given, ask for one. `draft` means stop after
step 5 and show the sheet.

## What makes it JS VIDEO STYLE (keep all of these)
| Trait | jet-spiral value | Rule for new films |
|---|---|---|
| Subject | One jet engine with a painted spiral | **One hero object** with one curious detail. The film is "why is this detail here?" |
| Structure | 12 scenes in 39 s, about 3.3 s each | 10-12 scenes. Cut on every sentence, so there's a visual change every 1-4 s |
| Arc | Hook question, "not X", "it's Y", how it works (3-4 beats), myth plus "NOT PROVEN", real job | Same arc: **hook, wrong guess, real answer, mechanism, myth-bust (optional), payoff that loops** |
| Hero motion | Fan speed keyed to cue phrases, angle integrated through a lookup table | One animated quantity (speed, fill, angle, reveal) as a function of cue times. Integrate rates, never `rate * t` |
| Reveal trick | The spiral paints on through `uP[2]` with a warm glow in `uP[7]` | One shader parameter that "draws" the key detail on in the payoff scene |
| Mood light | Red warning key and reflections through `uP[6]` | One mood switch (warning red, cold blue, etc.) for the 1-2 punch scenes |
| Cameras | Push-ins, orbits, 3/4 view with context, a straight-on view, extreme close-up, low angle, pull back to the opening shot | Use at least 5 of these. The **last shot returns to the first shot's position** so the replay loops |
| Transitions | whip (with `trDir` ±1 alternating), zoom, flash on stamps, dissolve into the end | Same mix. `flash` only on stamp words (WARNING, STAY BACK) |
| 2D layer | Kinetic titles at y 300, stamps (red / grey "NOT PROVEN"), a live counter card, traced rings, simple 2D props (birds, sound bars) | 1-2 words per title, one accent word in yellow, at least one live number and one traced highlight on the 3D |
| Look | `expo 1.5`, `look {bloom .4, vig .26, grain .016, sat 1.04, fill 7, backdrop [.3,.34,.42]}`, accent `#ffd23f`, red `#ff4b4b` | Start from exactly these values. Aim for qc mean brightness 80-90 |
| Lights | Key (-0.55,0.75,0.6) warm, rim (0.8,0.45,-0.5) cool, fill (0.5,0.25,0.9); softbox plus two strips in reflections only | Copy this 3-light rig and env. Only tune the intensities |
| Ground | Textured concrete floor with optional hazard stripes and ring | A textured surface in the lower third, plus one diegetic marking that can fade in |
| Captions | 90 px, at most 3 words and 14 characters per line, current word yellow; two scrims (0-560 px, 1380-1700 px) through `RLKIT.under` | Same values |
| Render | 60 fps, `spp 12` (the floor makes it 16), `shutter 0.5`, `UPSCALE=1440` | Same values |
| Audio | Qwen3-TTS voice design, `tts_takes 4`, `tts_window [33,40]`, ACE-Step around 104 bpm documentary synth, Stable Audio SFX named per beat | Same setup. New seeds. One SFX name per mechanism beat |

## 1. Research and script
- Verify the core facts with **2+ reputable sources** (use WebSearch). Keep the hedges. If a common myth is not proven,
  say so on screen with the grey stamp, as jet-spiral does for birds.
- Write a script of 85-106 words in the jet-spiral pattern, one idea per sentence:
  1. "See that <detail> on <object>?"
  2. "It's not <wrong guess>."
  3. "It's <real answer>."
  4. 3-4 mechanism sentences, each one picture.
  5. Optional: "Some people say <myth>. <Evidence> hasn't proven that."
  6. "Its real job is <payoff>."
- Every scene's cue phrase must be unique in the script (cues match the first occurrence).

## 2. Scaffold
- Run `python engine/tools/make.py new <slug>`. Then copy `shorts/jet-spiral/short.json` and change: `title`,
  `kit: "<slug>"`, a new `tts_seed`, a new `music.seed`, `music.prompt`, the `sfx` names, and `scenes` (copy the
  jet-spiral pattern of `at` / `tr` / `trDir`). Leave `fps` out, so it defaults to 60.
- In `upload.txt`: `Category: 27`, the sources, "Rendered entirely in code … AI-generated narration.", and mark any
  on-screen number as illustrative if it is.

## 3. Kit `engine/web/js/rl-<slug>.js`
**Copy `engine/web/js/rl-jet.js` and rebuild it.** It is the template for this style. Keep its structure:
- **Header:** `RLKIT.expo`, `spp`, `shutter`, `look`, `accent` and `under` (the two scrims), as in jet-spiral.
- **Motion:** a `speed(t)` / `level(t)` keyed to `cueT('<phrase>')`, eased between keys. Integrate it into a 1/600 s
  lookup table, like `fanAngle(t)`.
- **Parameters:** a `P(t, o)` helper that fills `uP[24]`. Keep the jet slot meanings where they fit: `[0]` time,
  `[1]` main angle or level, `[2]` reveal, `[3]` floor marking, `[4]`/`[5]` prop on and pose, `[6]` mood light,
  `[7]` glow, `[8]` blur spread.
- **Camera:** a `cam(pos, tgt, fov=34, aper, roll)` helper. Pull first-draft cameras back about 1.5x for 9:16.
- **GLSL:**
  - `map()` builds the hero object from SDF parts, with material IDs 1-9 and a floor.
  - `material()` paints the key detail procedurally, with the reveal set by `uP[2]`.
  - Copy `getLight` and `env` from rl-jet.
  - Anything spinning faster than a few rev/s offsets its angle by `uP[8] * shutterJ() * period`, like `blades()`.
- **Detail pass** (CLAUDE.md "Model detail standard"): seams, bolts or ribs at 2 scales, noise on albedo and
  roughness, secondary parts, and a textured floor. Metal stays dielectric-grey enough not to render black.
- **Scenes:** one `RLKIT.scenes[type]` per scene with `gl()` (camera plus `P`), `ui()` (titles, stamps, counters,
  traced rings and 2D props using the `real.js` helpers `title`, `callout`, `glowLine`, `card`, `stamp`, `fade`,
  `font`), plus `sfx` and `review` notes.

## 4. Audio (Windows / RTX 5080)
- Start ComfyUI with CUDA (see `HANDOFF.md` section 4.3 for paths and flags) and set `$env:COMFY_URL` if it isn't on
  8188. Never kill a ComfyUI you didn't start.
- Run `python engine/tools/make.py shorts/<slug> voice vo align`, then check the last words in `words.json`
  (use `ALIGN_MODEL=small.en` if words collapsed).

## 5. Drafts (gate)
- Take one draft per scene: `W=540 node engine/tools/snap.js shorts/<slug> <mid-time of each scene>`, then Read
  `out/sheet.jpg`. Compare it side by side with `docs/replicas/jet-spiral/reference-sheet.jpg`. The new sheet should
  feel like the same series: same brightness, same text positions, a clearly different camera per scene.
- Take one `W=1080` close-up of the hero object. If it looks like a toy, add detail and re-snap.
- If the arg was `draft`, stop here and report.

## 6. Render and check
- Run `UPSCALE=1440 python engine/tools/make.py shorts/<slug>` (music, events, sfx, mix, check, layout, snaps,
  render, qc).
- `check.txt`, `layout.txt` and `qc.txt` must have **0 FAIL**. Read the WARNs. Expect 1080x1920, 60 fps, 35-40 s,
  mean brightness 70+.
- Look at 4+ frames from the final MP4, and check the music isn't silent.

## 7. Upload
- Only when the owner asks, or as part of `/trend-short`: run
  `PUBLISH_AT=<YYYY-MM-DD>T14:00:00Z python engine/tools/youtube.py shorts/<slug>` in the next free 14:00Z slot.
  Otherwise leave it rendered and say it's ready to upload.
- Never print `client_secret.json` or `youtube_token.json`. Leave changes uncommitted unless asked.

## Report
Give the title, a one-line angle, the scene count, the qc line, the paths to `out/sheet.jpg` and the MP4, any gate that
needed fixes, and the upload status.
