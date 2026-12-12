# Replica guide: "Why Jet Engines Have a Spiral Painted On" (`shorts/jet-spiral`)

This explains exactly how the visuals of the jet-spiral Short were made, so it can be rebuilt 1:1 later.
Every pixel is drawn by code. There is no Blender, no stock footage and no AI video. The same code, the same
`short.json` and the same `words.json` timing give the same frames.

![Reference frames, one per scene](reference-sheet.jpg)

*One frame from the middle of each of the 12 scenes, taken from the final 1080p MP4. Read left to right, top row
first. The table in "Scene by scene" below uses the same numbers.*

## 1. The facts at a glance

| Item | Value |
|---|---|
| Final video | 1080x1920, 60 fps, 39.4 s (2,363 frames), mean brightness 89/255, 0% near-black frames |
| Upload master | `jet-spiral_1440.mp4`, a Lanczos upscale of the 1080p render to 1440x2560, x264 CRF 14 |
| YouTube | private, scheduled 29 Nov 2026 14:00Z, video ID `tJ2RQxTaqlk` (re-upload of 14 Nov) |
| Style | `real`: a WebGL2 signed-distance-field (SDF) raymarcher with physically based shading |
| Kit (all jet-specific visuals) | `engine/web/js/rl-jet.js` (250 lines) |
| Film spec (scenes, timing, captions) | `shorts/jet-spiral/short.json` |
| Word timing (drives every cut) | `shorts/jet-spiral/audio/words.json` (committed) |
| Code version | git tag `jet-spiral-v1` on `feat/quality-pass` (the commit that adds this guide, on top of `61babfc`). No file the film uses has changed since the final render on 14 Nov 2026 |
| Machine used | Mac Studio M1 Ultra 64 GB, macOS, Chrome on Metal |
| Tool versions | Node v24.21.0, puppeteer-core 25.12.0, Chrome for Testing 154.0.8037.92 (`CHROME` set by `env.sh`), FFmpeg 9.0.2 |

## 2. How the engine turns code into frames

1. `engine/tools/render.js` starts a small local web server and up to 6 headless Chrome workers
   (`engine/tools/browser.js`). For the `real` style Chrome is started with
   `--use-angle=metal --enable-gpu --ignore-gpu-blocklist --disable-gpu-watchdog` so WebGL runs on the real GPU.
2. Each worker opens `engine/web/real.html?render=1&w=1080&fps=60`. That page loads `core.js`, `spec.js`,
   `shortkit.js` and `real.js`. `real.js` then loads the kit named by `short.json` (`"kit": "jet"` means `rl-jet.js`).
3. For each frame time `t` the page:
   - finds the active scene from `short.json` (each scene starts at a cue phrase in `words.json`);
   - asks the scene's `gl(sc, t)` for the camera and 24 shader parameters (`uP[24]`);
   - raymarches the kit GLSL `map()` scene **16 times** with jittered sub-frame times, lens samples and pixel
     offsets, and averages the samples in fp16. That gives the motion blur, depth of field and anti-aliasing;
   - runs post: bloom, vignette, ACES tone mapping, saturation and grain;
   - draws the 2D overlay layer in Canvas 2D on top: the kit's scrims (`RLKIT.under`), the scene titles
     (`ui()`) and the word-by-word captions.
4. The frame goes to FFmpeg as a lossless PNG. Workers encode contiguous frame ranges with
   `libx264 -preset medium -crf 16 -pix_fmt yuv420p -profile:v high` (bt709). The segments are joined by stream
   copy, then `audio/mix.wav` is muxed in as AAC 320k 48 kHz.

**Samples per frame:** `max(RLKIT.spp = 12, ceil(960 / 60 fps)) = 16`. The 960 is the engine's quality floor of
shutter samples per second of film. The shutter is open for half a frame (`RLKIT.shutter = 0.5`).

## 3. The 3D model (`RLKIT.glsl` in `rl-jet.js`)

All shapes are SDFs. The engine centre is `C = (0, 1.75, 0)` and the engine faces +z, towards the camera.
Raymarch settings: `MAXT 40`, `STEPS 200`.

| Material ID | Part | How it's built | Material |
|---|---|---|---|
| 1 | Nacelle (engine cowling) | A rounded box (radius 0.11) swept around the z axis: inner radius 1.7, length 3.0, with a slight bulge towards the back | Outside: light grey `0.82`, roughness 0.22. Inlet lip and duct: polished, metal 0.28, roughness 0.16. Acoustic liner inside: dark grey `0.34`, roughness 0.45. A dark panel seam at z = -1.05 |
| 3 | 18 fan blades | Polar repeat over 18 sectors. Each blade is a thin box (0.56 x 0.011 x chord) that twists `1 - 0.55u` radians from root to tip, with a camber sweep of `0.03 sin(3u)`. Chord grows from 0.075 to 0.195. Radius 0.42-1.5 | Titanium: albedo `0.6, 0.62, 0.66`, metal 0.45, roughness 0.24, tips slightly brighter |
| 4 | Spinner (nose cone) | Ellipsoid with radii 0.46, 0.46, 0.92 merged with a short cylinder behind it | Glossy black `0.018`, roughness 0.12, with the white painted spiral (see below) |
| 5 | Engine core and back plate | A disc at z = -0.75 and a cylinder (radius 0.55), so you can't see through the engine | Near-black `0.025`, roughness 0.6 |
| 6 | Floor | The plane `y = 0` | Concrete: dark grey with fbm noise on albedo and roughness. Optional red/white hazard stripes and a yellow ring of radius 4.5 in front of the intake, both lightly emissive and pulsing at 7 rad/s |
| 7 | Pylon and wing stub | Boxes above the engine; the wing is 8 units wide, thinner at the tips and swept 0.12 rad | Light grey `0.72`, roughness 0.3 |
| 8 / 9 / 10 | Ear defenders (only in the `ears` scene) | Two ellipsoid cups, torus cushions and a torus headband at (0, 1.5, 4.6), yaw set from the scene | Cups: safety orange `0.95, 0.38, 0.03`, glossy. Cushions: black, roughness 0.65. Headband: black, roughness 0.3 |

**The spiral.** It is painted in `material()`, not modelled. In the spinner's rotating frame:

```
phase = fract(angle / TAU + 0.62 u^2 + 0.08 u)      // u = radius / 0.46, from 0 at the tip to 1 at the base
width = 0.03 + 0.13 u
arm   = smoothstep(width + 0.012, width, phase) * step(u, 0.04 + reveal)
paint = max(arm, white dot of radius ~0.05 at the tip)
```

Paint is white `0.92` with roughness 0.35. `uP[2]` (reveal) grows the arm outwards, which is the "paints on"
effect in the `paint` scene. `uP[7]` adds a warm glow `(1, 0.85, 0.45)` while it is being painted.

**Lights** (`getLight`, 3 soft area lights, all directional with distance 30):

| # | Direction | Colour | Softness |
|---|---|---|---|
| 0 key | (-0.55, 0.75, 0.6) | (3.4, 3.25, 3.05), tinted red to (1.6, 0.18, 0.12) by `uP[6]` warning | 20 |
| 1 rim | (0.8, 0.45, -0.5) | cool (1.7, 1.9, 2.3) | 16 |
| 2 fill | (0.5, 0.25, 0.9) | (0.55, 0.6, 0.7), dimmed to 40% in warning | 12 |

**Environment.** The background is near-black. Reflection rays only (`BOUNCE == 1`) also see one large overhead
softbox and two horizontal light strips, left and right. These make the long highlights on the spinner and lip.
They turn red with `uP[6]`. `ambient(n) = (0.03, 0.034, 0.042) * (0.6 + 0.4 n.y)`.

**Look.** `RLKIT.look = { bloom 0.4, vig 0.26, grain 0.016, sat 1.04, fill 7.0, backdrop [0.3, 0.34, 0.42] }`,
`expo 1.5`. `fill` multiplies the ambient light and `backdrop` puts a lit blue-grey hangar wall behind the engine
instead of a black void. Accent colour (yellow captions and titles): `#ffd23f`. Red: `#ff4b4b`.

## 4. The fan speed and the see-through disc

The fan speed is a function of film time in revolutions per second, keyed to the narration (`speed(t)`):

| From cue | Speed |
|---|---|
| start | 0.45 rev/s idle |
| "When the engine" | eases up to 40 rev/s (2,400 rpm) over 2.2 s |
| "So engineers" | drops to 0.22 rev/s in 0.3 s, so the spiral can be painted on |
| "When it turns" | eases to 3.2 rev/s over 1 s, so the spiral visibly swirls |
| "Some people" | 2.4 rev/s |
| "Its real job" | back to 0.45 rev/s over 1 s |

The angle is **integrated**, not computed as speed times time. `fanAngle(t)` sums `TAU * speed * dt` with
`dt = 1/600 s` into a lookup table, so the blades never jump when the speed changes.

**Motion blur that reads as a real disc.** At 40 rev/s a blade moves many blade-widths per frame. Plain
sub-frame sampling then shows a few stepped ghost copies. The fix (14 Nov, commit `58f27ae`): each pixel also
offsets the blade angle by `uP[8] * shutterJ() * TAU / 18`. `shutterJ()` is a per-pixel random shutter phase
(`fract(uSeed * 0.618034 + PXJ)`), and `uP[8] = clamp((speed - 6) / 20)` turns it on only when the fan is fast.
The blur is spread over one blade period, so it averages into the smooth see-through disc in scene 5. The spinner
gets the same spread over a full turn.

The "2,390 FAN TURNS PER MINUTE" readout in scene 4 is `speed(t) * 60` rounded to 10. It is illustrative, as
`upload.txt` says.

## 5. Scene by scene

Shader parameters passed by `P(t, o)`: `uP[0]` time, `[1]` fan angle, `[2]` spiral reveal (default 1), `[3]`
hazard zone, `[4]` ear defenders on, `[5]` defender yaw, `[6]` red warning light, `[7]` spiral glow, `[8]` blur
spread. The camera helper is `cam(pos, target, fov = 34, aperture, roll)`, with focus at the target distance.
`k` is an eased 0-1 progress through the scene. Times come from `words.json` (including the 0.15 s VO offset).

| # | Scene | Starts at (cue) | Time | Camera | Shader state | 2D overlay | Cut in |
|---|---|---|---|---|---|---|---|
| 1 | `hook` | start | 0.00-2.71 | Push in from (2.6, 2.5, 9.6) to (0.55, 1.95, 3.4), aperture 0.02 | idle | "THE SPIRAL" kinetic title (SPIRAL in yellow) at y 300; HUD ring "why is this here?" tracked to the spinner from "white spiral" | - |
| 2 | `deco` | "It's not" | 2.71-4.28 | Orbit at radius 2.9, angle 0.75 to 0.5 rad, height +0.35 | idle | "NOT" / "DECORATION" | whip |
| 3 | `warn` | "It's a warning" | 4.28-5.32 | Orbit at radius 2.6, angle 0.45 to 0.25, roll -0.04 | warn = 1 (red key light and reflections) | Red "WARNING" stamp, rotated -0.05 | flash |
| 4 | `spin` | "When the engine" | 5.32-9.67 | Slow pull from (6.4, 2.3, 8.6) towards (5.2, 2.7, 7.2), 3/4 view with the wing | fan spools to 40 rev/s | Card with live rpm counter and "FAN TURNS PER MINUTE"; yellow "THOUSANDS" at y 1240 | whip, direction -1 |
| 5 | `blur` | "At that speed" | 9.67-13.73 | Straight on, z 10.8 to 8.4, aperture 0 | 40 rev/s, blur spread on | "SEE-THROUGH DISC"; light-blue ring `#9fe3ff` traced round the blade disc | zoom |
| 6 | `ears` | "And ground" | 13.73-17.81 | Close on the defenders at (0, 1.45, 4.6), fov 30, aperture 0.045 (soft background engine) | defenders on, yaw 0.5 to -0.1 | "EAR PROTECTION"; animated sound bars with a red strike-through and "CAN'T HEAR IT" | whip |
| 7 | `paint` | "So engineers" | 17.81-20.49 | Very close on the spinner, z 2.45 to 2.1, gentle sway | fan nearly stopped; reveal 0 to 1; glow 0.6 fading | "PAINTED ON" | zoom |
| 8 | `swirl` | "When it turns" | 20.49-24.06 | Orbit at radius 3.2, angle -0.35 to 0.15, roll up to 0.05 | 3.2 rev/s | Yellow "SWIRLS", then "& FLICKERS" | whip, direction -1 |
| 9 | `alive` | "One glance" | 24.06-28.08 | Wide high 3/4 from (-5, 3.4, 11), drifting towards (-4, 3, 10) | hazard zone fades in on "alive" | "ONE GLANCE", then yellow "IT'S ALIVE" | zoom |
| 10 | `back` | "Stay back" | 28.08-28.91 | From (-4, 2.6, 9.6), slight push | zone 1, warn 0.85 | Red "STAY BACK" stamp, rotated +0.04 | flash |
| 11 | `birds` | "Some people" | 28.91-33.51 | Low angle from (3.6, 0.6, 7.4) to (2.4, 0.6, 7.4), fov 36, roll 0.06 | 2.4 rev/s | Three white 2D birds flap across; "SCARES BIRDS?", then grey "NOT PROVEN" stamp on "Studies" | whip |
| 12 | `end` | "Its real job" | 33.51-39.38 | Pull back from (0, 2.2, 6) to the opening position, so the film loops | zone fades out, fan slows | Yellow "REAL JOB:" and "KEEP PEOPLE OUT" | dissolve |

**Transitions** (`real.js`):
- **whip:** the camera yaws away and the new shot lands from the other side, with a directional post blur (0.16
  times the eased amount). The hard cut happens at the peak, and each side lasts 0.24 s.
- **zoom:** pushes through by changing the fov, with a radial blur.
- **flash:** cuts on a light flash.
- **The default** (used for `end`) is a 0.4 s dissolve.
- A whoosh (or a stamp, for a flash) is added automatically 0.2 s before each cut.

**Text layout:**
- **Scrims:** `RLKIT.under` draws two black gradient scrims under the text, one behind the titles at the top
  (0-560 px, 55%) and one behind the captions (1380-1700 px).
- **Captions:** 90 px, at most 3 words and 14 characters per line, current word highlighted in yellow (set in
  `short.json`).
- **Titles:** the `kinetic()` titles are spring-animated letters with a yellow wipe bar, positioned by y in
  1080x1920 canvas pixels.

## 6. Rebuild it

### 6a. Get the exact code

```bash
git clone git@github.com:zed6991/one-shot-video.git
cd one-shot-video
git checkout jet-spiral-v1          # film code identical to commit 61babfc
npm install                         # puppeteer-core 25.12.0 (from package.json)
# also needed: Chrome (or Chrome for Testing 154 to match exactly; point CHROME at it), FFmpeg, Node 24, Python 3
```

### 6b. Visuals only (no audio models needed)

The renderer reads the timing from the committed `audio/words.json` and `audio/events.json`. It only needs
`audio/mix.wav` (gitignored) to mux the soundtrack. For a visuals-only replica, use silence of the right length:

```bash
ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t 39.38 shorts/jet-spiral/audio/mix.wav

# quick draft stills to compare with reference-sheet.jpg (times in seconds)
W=540 node engine/tools/snap.js shorts/jet-spiral 1.35 3.5 4.8 7.5 11.7 15.77 19.15 22.27 26.07 28.49 31.21 36.45
#   then open shorts/jet-spiral/out/sheet.jpg

# full 1080p60 render, plus the 1440p upload master
UPSCALE=1440 node engine/tools/render.js shorts/jet-spiral 1080 shorts/jet-spiral/out/jet-spiral.mp4
#   or the pipeline steps: UPSCALE=1440 python engine/tools/make.py shorts/jet-spiral render qc
```

`qc` should report: `1080x1920, 60 fps, 39.4s, mean brightness 89/255, 0% near-black frames`.

**Do not run `make.py shorts/jet-spiral` with no steps, or with `voice`/`vo`/`align`.** That re-records the
voice and re-aligns `words.json`. That moves every cut, and the timing would no longer match.

### 6c. With sound

The voice (Qwen3-TTS voice design, seed 1301, best of 4 takes), the music (ACE-Step, seed 8811, 104 bpm, D minor)
and the SFX (Stable Audio) were generated locally. The settings are in `short.json`, but these models don't give
bit-identical output on a different machine or version. The original audio files are only on the old Mac
(`shorts/jet-spiral/audio/`, about 45 MB), and the finished MP4s are in `shorts/jet-spiral/out/`. Copy them across
if you want the original sound.

To make new audio with the same settings:

```bash
python engine/tools/make.py shorts/jet-spiral music events sfx mix check layout render qc
```

This keeps the committed `words.json`. Only run `voice vo align` as well if you accept new timing. See the
CLAUDE.md "Narration recipe" for the ComfyUI setup (ACE-Step needs a second ComfyUI on port 8189 with
`--bf16-unet`).

## 7. Porting notes (new PC)

- `browser.js` finds Chrome on Windows, macOS and Linux, or uses the `CHROME` environment variable. The
  `--use-angle=metal` flag is macOS-only. On Windows, use `--use-angle=d3d11` or `--use-angle=vulkan` (or just
  remove that flag) so WebGL runs on the NVIDIA GPU instead of the software renderer. Check `chrome://gpu` if
  frames are slow or black.
- Results should match the Mac to within GPU floating-point differences: the noise and jitter are integer hashes,
  not driver randoms. Compare against `reference-sheet.jpg`.
- On the M1 Ultra, the 30 fps render on 11 Nov took 225 s (6 workers, 1,181 frames, 12 spp). Expect roughly 2.5x
  that for 60 fps at 16 spp, and much faster on a 50-series card.

## 8. Files that make up this film

```
engine/web/real.html              page shell (loads core/spec/shortkit/real)
engine/web/js/real.js             raymarcher, sampling, post, transitions, captions, 2D helpers
engine/web/js/rl-jet.js           THIS FILM: geometry, materials, lights, fan speed, 12 scenes
engine/web/js/core.js, spec.js, shortkit.js   timing, cues, easing, shared 2D text
engine/web/assets/fonts/          Inter (600/800) etc., self-hosted woff2
engine/tools/render.js            parallel headless-Chrome render + x264 encode + upscale
engine/tools/browser.js           Chrome launch flags and frame grab
engine/tools/make.py              pipeline runner (steps: voice vo align music events sfx mix check layout snaps render qc)
shorts/jet-spiral/short.json      scene list, cues, transitions, caption settings, audio settings
shorts/jet-spiral/script.txt      narration (100 words)
shorts/jet-spiral/audio/words.json   word timing (drives the scene cuts)
shorts/jet-spiral/audio/events.json  SFX timing
shorts/jet-spiral/upload.txt      YouTube title, description, sources
```
