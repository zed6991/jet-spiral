# Task: Build next JS VIDEO STYLE Short in `C:\Users\User\jet spiral type video`
Topic: <TOPIC_HERE>

## Token-Saving Rules
- **Do NOT re-read** `README.md`, `HANDOFF.md`, `GUIDE.md`, or `docs/replicas/jet-spiral/README.md`. Everything you need is below.
- Copy structure from `engine/web/js/rl-escalator.js` (or `rl-jet.js`) and `shorts/escalator-grooves/short.json`.
- Use `.venv\Scripts\python.exe` and `node` from repo root.

## How the Visuals Are Made (no ComfyUI, no Blender, no AI video, no stock footage)
- **ComfyUI is audio only:** voice (TTS), music (ACE-Step) and SFX (Stable Audio). Every visual step (kit, layout, snaps, render, qc) runs without it, so build and check the visuals while ComfyUI is off.
- **Core renderer:** `engine/web/real.html` + `engine/web/js/real.js`, a WebGL2 SDF raymarcher:
  - GGX metals/dielectrics, stochastic glossy bounce, soft area-light shadows, SDF AO, thin-lens DOF (`aper`), shutter motion blur (SPP accumulation), post (bloom, ACES, grain).
  - A Canvas 2D overlay on top: word-by-word captions, scrims, kinetic titles, counter cards, `pin3` callouts, traced `ring`s.
- **Scene and cameras:** one kit per film, `engine/web/js/rl-<slug>.js`. Example: `rl-escalator.js` defines the steps, grooves, comb plate, spring-switch cutaway, sneaker/shoelace SDFs, lights, camera moves and 2D callouts for the 10 cue-cut scenes in `shorts/escalator-grooves/short.json`.
- **Render and verify tools** (headless Chrome + Node):
  - `engine/tools/snap.js`: draft contact sheet `out/sheet.jpg`, to check framing and detail before a full render.
  - `engine/tools/layout.js`: checks titles and callouts don't clip off-frame or sit under the Shorts UI.
  - `engine/tools/render.js`: renders every frame across 6 Chrome workers (escalator-grooves: 2,353 frames at 1080x1920, 60 fps) and pipes them to FFmpeg for `<slug>.mp4` and, with `UPSCALE=1440`, `<slug>_1440.mp4`.
  - `engine/tools/make.py` runs the pipeline. `qc.py` checks resolution, frame rate, duration and mean brightness.

## Visual Spec (Mandatory — match `jet-spiral` & `escalator-grooves`)
- **Format:** `1080x1920`, `60 fps` (omit `fps` in `short.json`), `spp: 12` (16 effective), `shutter: 0.5`, `UPSCALE=1440`.
- **Look & Lighting:** `expo: 1.5`, `look: {bloom: .4, vig: .26, grain: .016, sat: 1.04, fill: 7, backdrop: [.3, .34, .42]}`, `accent: "#ffd23f"`, red `"#ff4b4b"`. Target `qc.txt` mean brightness **80–90** (floor 70+). Copy the 3-light rig + reflection-only (`BOUNCE==1`) softbox/strips from `rl-jet.js`.
- **3D SDF Hero (`engine/web/js/rl-<slug>.js`):**
  - **1 hero object** with **2+ scales of detail** (seams, ribs, bolts, grooves) + secondary parts + textured floor in the lower third.
  - Vary albedo/roughness with per-cell noise (never a visible grid). Keep dark metals dielectric-grey so they don't render black.
  - **Cutaways:** use a finite tray/box (`min(fl, tray)`), never negative SDF inversion (`-sdBox`), which breaks camera rays.
  - **Motion:** integrate rates in a 1/600s lookup table (never `rate * t`). Fast spins must offset angle by `shutterJ()` in GLSL.
  - **Shader slots:** `uP[1]` main motion, `uP[2]` payoff detail reveal, `uP[3]` floor marking, `uP[4..5]` prop on/pose, `uP[6]` mood light switch, `uP[7]` glow, `uP[8]` blur spread.
- **Cameras & Cuts (10–12 scenes):**
  - Cue on unique phrases (`"at": "<phrase>-0.1"`). Pull cameras back ~1.5x for 9:16; use 5+ distinct angles (push-ins, orbits, 3/4, straight-on, ECU, low angle). **Last shot must return to shot 1's position** to loop.
  - Transitions: alternating `whip` (`trDir: ±1`), `zoom`, `flash` (stamps only), dissolve into end.
- **2D Overlays & Captions (`real.js` helpers):**
  - Captions: `90px`, max `3` words / `14` chars/line, yellow current word; two scrims (`0–560px`, `1380–1700px`) via `RLKIT.under`.
  - Titles: 1–2 words (`y ~300`, one yellow accent word), plus a live counter `card`, traced `ring`/`pin3` callouts, and red/grey `stamp`.
  - **Safe zones:** keep all text out of the right `140px` (`52%–86%` height) and bottom `14%`.

## Signature Shots (non-stock-footage angles: a real camera can't go there)
1. **Internal / Cutaway Macro** (`min(fl, tray)` or `max(d, -cutBox)`): slice cleanly into a floor, housing or casing mid-shot to reveal hidden springs, gears or wiring running underneath. No real camera can see through solid steel or concrete while it runs.
2. **Microscopic / Sub-Millimetre Grazing Angle** (`fov: 24–28`, tiny `aper`): lens 2–3 cm off a surface (comb teeth, razor edge, tyre hairs, water droplets), looking almost parallel across the ridges so specular highlights catch every groove.
3. **Inside-the-Gap / Clearance View:** camera inside a narrow mechanical gap (between interlocking comb teeth, inside a turbine intake, inside a lock cylinder), looking out as parts pass millimetres from the lens.
4. **Impossible Low-Angle Hero Sweep:** camera flush on the ground (`y ≈ 0.02`), looking up at 45°–60° through a rotating blade, wheel or step edge. Stock footage either hits the tripod or blurs out.
5. **Freeze-Time / Shutter-Controlled Orbit** (`shutterJ()` + `uP[8]`): orbit smoothly around a fast-spinning part while dialling `uP[8]` from crisp frozen detail to realistic directional motion blur on cue.
6. **Diegetic Shader X-Ray / Paint-On Reveal** (`uP[2]` + `uP[7]`): keep the same physical object and sweep a glowing edge or material reveal across it (painting the spiral on mid-spin, lighting up stress points or hazard zones) without cutting to a diagram.
7. **Seamless 1:1 Loop-Back Pullout:** start tight on the hero detail, dive through or around the mechanism across the 10–12 cuts, and pull back to the exact opening camera coordinates on the final beat so the Short loops invisibly.

## Script & Audio
- **Script (`script.txt`):** 85–106 words (35–40s), junior-level, 2+ verified sources. Arc: hook question → wrong guess → real answer → 3–4 mechanism beats → optional myth (`NOT PROVEN` grey stamp) → looping payoff.
- **Metadata (`upload.txt`):** `Category: 27`, sources, `"Rendered entirely in code … AI-generated narration."`
- **Audio (`short.json`):** `tts: "clone"`, `tts_engine: "voxcpm"`, `voice` and `voice_ref: "voice1"`, `tts_takes: 6`, `voice_fx: "natural"`, `tempo: 1.0`, `music.engine: "ace"` (~104–106 bpm), `sfx_ai: true` (one SFX per beat).

## Execution Gates (Run in Order)
1. **Scaffold & Voice:** `python engine/tools/make.py new <slug>`, write `script.txt`/`short.json`/`upload.txt`, start ComfyUI (`C:\ComfyUI\ComfyUI_windows_portable\run_nvidia_gpu.bat` on `127.0.0.1:8188`), run `make.py shorts/<slug> voice vo align` (use `ALIGN_MODEL=small.en` if words collapse).
2. **Kit & Visual Gate (DO NOT SKIP):** Build `rl-<slug>.js`. Run `node engine/tools/layout.js shorts/<slug>` (`0 FAIL`) and `W=540 node engine/tools/snap.js shorts/<slug>` + one `W=1080` hero close-up. Inspect `out/sheet.jpg` and fix framing/detail before rendering.
3. **Audio & Render:** Run `make.py shorts/<slug> music events sfx mix check` (`0 FAIL`). **Stop ComfyUI to free VRAM**, then run `UPSCALE=1440 python engine/tools/make.py shorts/<slug> render qc` (`0 FAIL`). Spot-check 4 extracted MP4 frames (`ffmpeg`) and verify `score.mp3` isn't silent.
4. **Stop** unless asked to upload (`youtube.py`). Report title, `qc.txt` line, `out/sheet.jpg` & MP4 paths, and any fixes made.
