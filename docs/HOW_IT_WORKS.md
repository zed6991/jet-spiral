# How a video is generated

Every frame of these Shorts is computed by a program. There is no video footage, no AI-generated video and no 3D
modelling package. The narration, music and sound effects come from AI models running on one PC. This page follows one
Short from script to MP4, using `shorts/can-dome` ("Why Soda Cans Curve In at the Bottom") as the example.

![Frames from can-dome](images/can-dome-frames.jpg)

## The short version

1. Write a script of about 100 words.
2. An AI voice reads it, and a speech aligner finds when each word is spoken.
3. Each scene is tied to a phrase in the script, so the picture follows the voice.
4. A graphics program describes the objects with maths, and the GPU works out every pixel of every frame.
5. Titles and captions are drawn on top.
6. Music and sound effects are generated and mixed under the voice.
7. The frames and sound are joined into an MP4, checked, and uploaded.

## What is written for each video, and what is generated

| Written for each video | What it holds |
|---|---|
| `shorts/<name>/script.txt` | The narration |
| `shorts/<name>/short.json` | Voice, music and sound settings, and the scene list |
| `shorts/<name>/upload.txt` | Title, description and sources |
| `engine/web/js/rl-<kit>.js` | The "kit": this film's 3D objects, materials, lights, cameras and on-screen graphics |

Everything else is generated. The shared engine, `engine/web/js/real.js`, stays the same from one video to the next.

## 1. Voice and word timings

`tts.py` splits the script into chunks of a few sentences and makes several takes of each with VoxCPM2, which copies a
reference voice. Each take is transcribed and scored on how closely it matches the script, its long pauses, its speed
and how far its pitch drifts from the reference. The best take of each chunk is kept.

`edit_vo.py` tightens long pauses. `align.py` then finds the start and end of every word and writes `audio/words.json`:

```json
{"w": "soda", "s": 1.19, "e": 1.39}
```

The times are in seconds. The whole film is timed from that file.

## 2. Scenes cued by words

Scenes in `short.json` start on a spoken phrase, never on a typed time:

```json
{"type": "gas",  "at": "The gas-0.1",      "tr": "whip"},
{"type": "dome", "at": "The fix-0.1",      "tr": "zoom"},
{"type": "arch", "at": "like an arch-0.1", "tr": "whip", "trDir": -1}
```

`"The gas-0.1"` means a tenth of a second before the voice says "The gas". `tr` picks the cut: a whip pan, a zoom
through, a light flash, or a plain cut. If the voice is recorded again, the scenes, titles and sounds move with it.

## 3. Objects made of maths

There are no 3D model files. Each object is a signed distance function: a formula that gives the distance from any
point to the nearest surface. This is the dome in the bottom of the can:

```glsl
float domeY(float r){ float u = r/DA; return 0.20 + uP[1]*(1.0 - u*u); }
```

`r` is the distance from the middle of the can, and `uP[1]` is the height of the dome. At 1.04 the can looks real, at 0
the bottom is flat, and below 0 it has popped inside out. The video shows all three by changing that one number.

A kit's `map(p)` function combines all the shapes in a scene and returns the distance and which material was hit. Its
`material()` function sets colour, shine and wear with layered noise, so surfaces have grain, scratches and rust
without any image textures.

## 4. Turning maths into a picture

`real.js` runs this on the GPU for every pixel:

1. Send a ray from the camera through the pixel.
2. Ask `map()` how far the nearest surface is, step almost that far, and repeat until the ray arrives. This is called
   raymarching (or sphere tracing).
3. Work out which way the surface faces, then its light, soft shadows and the darkening in corners.
4. Follow one reflection, or bend the ray through glass and water.
5. Repeat at least 16 times per frame at 60 fps, with small shifts in time, lens position and pixel position, then
   average. This gives motion blur, depth of field and smooth edges.
6. Finish with bloom, film-style colour, a vignette and a little grain.

The camera and the moving parts come from each scene's `gl()` function, which returns the state of the scene at time
`t`. No frame depends on the one before it, so frames can be drawn in any order.

## 5. Titles and captions

Each scene's `ui()` function draws titles, arrows and labels on a 2D canvas over the 3D picture. `project()` turns a
point in the 3D scene into a screen position, so a label stays attached to its object while the camera moves. Captions
come from `words.json`.

## 6. Music and sound

Music comes from ACE-Step and sound effects from Stable Audio, both run locally through ComfyUI. Each scene's `sfx()`
function lists its sounds with a cue, for example a "pop" on the phrase "snaps inside". `mix.py` lowers the music under
the voice and sets the final loudness to -14 LUFS.

## 7. Rendering

`render.js` opens up to ten headless Chrome windows (`WORKERS=n` changes it). Each one draws its own part of the film and passes the frames to
ffmpeg. The parts are joined without re-encoding and the sound is added. The result is 1080x1920 at 60 fps, with an
optional upscaled 1440p copy for YouTube.

On an RTX 5080, a 38 to 45 second Short took between 6 and 20 minutes to render, depending on how complex its scene is.

## 8. Checks before upload

| Check | What it catches |
|---|---|
| `preflight` | Script length, missing files or sources |
| `check` | Loudness, voice too quiet under the music, bad word timings, dull stretches |
| `layout` | Text that overlaps, runs off the frame or sits under the YouTube buttons |
| `qc` | Wrong size, frame rate or length, or a picture that is too dark |

`youtube.py` refuses to upload while `check`, `layout` or `qc` reports a failure. These checks can't judge whether the
film looks good or is true, so draft stills are reviewed by eye and facts are sourced in `upload.txt`.

## Where to read next

- [REAL_WORKFLOW.md](REAL_WORKFLOW.md): the commands, step by step
- [WRITING.md](WRITING.md): how scripts are written
- [replicas/jet-spiral/README.md](replicas/jet-spiral/README.md): one video taken apart in full detail
- The comment at the top of [`engine/web/js/real.js`](../engine/web/js/real.js): everything a kit can define
- [`engine/web/js/rl-can.js`](../engine/web/js/rl-can.js): the kit used on this page
