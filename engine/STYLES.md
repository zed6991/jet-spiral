# Visual styles, audio and quality checks

Pick a style with `"style"` in `short.json`; it loads `engine/web/<style>.html`. Every style is drawn by code (Canvas 2D, or
three.js for 3D), so re-rendering always gives the same frames. For how to *write* the script, see [../docs/WRITING.md](../docs/WRITING.md).

| style | format | look | example |
|---|---|---|---|
| *(default)* evidence board | 1080x1920 | corkboard, cards, red string, stamps | `shorts/fbi-hacked` |
| `blueprint` | 1920x1080 | white technical drawings on blue paper | `shorts/panama-test` |
| `map` | 1920x1080 | dark world map, glowing routes, shipping lanes | `shorts/chokepoints` (10-min documentary) |
| `kinetic` | 1080x1920 | flat bold infographic, journey tracker, pop captions | `shorts/text-journey` |
| `nutshell` | 1080x1920 | Kurzgesagt-style flat vector science, cute characters | `shorts/ex-nutshell` |
| `toon` | 1080x1920 | OverSimplified-style cartoon history, hard cuts | `shorts/ex-cartoon` |
| `cinema3d` | 1080x1920 | Zack D. Films-style lit 3D, cutaways, labels pinned in 3D | `shorts/c3-tyre`, `c3-golf`, `c3-manhole`, `ex-3d` |
| `mograph` | 1080x1920 | WebGL2 motion graphics: shader globe, kinetic type, HDR bloom, zoom blur | `shorts/world-right-now` |
| `lumen` | 1080x1920 | cinematic light + type: shader light-lines, ~1M instanced 3D grass blades, 4x MSAA HDR, film grade | `shorts/discipline` |
| `lumen` + kintsugi kit | 1080x1920 | macro 3D still life: fractured lathe-turned bowl, gold seams, depth of field | `shorts/kintsugi` |
| `craft` | 1080x1920 | paper-craft stop-motion: hand-cut paper, torn rims, shadows, 12 fps boil | `shorts/habit-steps` |
| `pixel` | 1080x1920 | 8-bit game: real 270x480 canvas, PICO-8 palette, bitmap font, CRT finish | `shorts/dyson-5127` |
| `screen` | 1080x1920 | story told on a phone: chats, notifications, apps, tap ripples | `shorts/procrastinate` |
| `archive` | 1080x1920 | archival documentary: public-domain photos with Ken Burns, inked Natural Earth maps, typewriter cards, film grain | `shorts/shackleton` |
| `reel` | 1080x1920 | fast-cut real footage (2 s YouTube b-roll snippets found automatically) under a glass motion-graphics HUD | `shorts/agent-loop` |
| `voxel` | 1080x1920 | 3D voxel game diorama (Crossy Road / Minecraft trailer): baked corner AO, soft shadows, tilt-shift DOF, bloom, motion blur, extruded game UI + HUD | `shorts/phone-cold` |

## map (long-form documentary)

`short.json` holds `camera` keys (`{at, lon, lat, span, dur}`), `lanes` (animated ship traffic: `pts`, `ships`, `period`,
`block` = ships queue at a waypoint, `thin` = traffic collapses), `routes` (lines that draw themselves), `markers`, `regions`
(highlighted countries), `places` (sea names), `measures` (width callouts: "33 KM"), `vessels` (ship silhouettes that can turn),
`bars` (bar-chart cards), `counters`, `cards`, `titles` (chapter cards), `dates` (a dateline; `""` clears it), `waters`
(lakes the country outlines lack) and `detail` (boxes that get high-resolution coastlines). Long timelines are easiest to
write from a script: see `shorts/chokepoints/build_spec.py`.

The camera travels first and then zooms on big zoom-ins (and pulls back first on zoom-outs), and slowly creeps in on holds.

## kinetic, nutshell, toon

Scene lists: `"scenes": [{ "type", "at", ...cue fields }]`, one scene type per shot, with captions from the word timings.
Shared helpers (captions, grain, scene timing) live in `web/js/shortkit.js`. Each style's scene types are listed at the
top of its file (`web/js/kinetic.js`, `nutshell.js`, `toon.js`).

## cinema3d (3D)

The engine (`web/js/cinema3d.js`) renders a three.js scene on the GPU, then adds a lens pass (bloom on highlights, depth of
field around a focus point), pinned 3D labels, banners and captions. Each topic is a **kit** (`web/js/c3-<kit>.js`) chosen with
`"kit"`: it builds the props and defines the shots.

```js
C3KITS.mykit = {
  build(C3) {},                                   // make meshes, lights; store them on C3.obj
  shots: { name: (sc, t, u) => ({ cam: {pos, look, fov}, ...state }) },  // pure functions of time
  apply(state, t) {},                             // set the props from a shot's state
  overlay(ctx, sc, state, t) {},                  // 2D labels / banners
  sfx(S) {},                                      // book sound effects: S('shotName').T.cue
  cues: ['field', ...],                           // scene fields resolved to times (sc.T.field)
  hdri: 'studio_small_09', exposure: 0.85, shadows: false, lens: { bloom: 0.5, dof: 0.55 },
};
```

Kits: `window` (aeroplane window panes), `manhole` (square vs round covers, shaft, soil), `golf` (dimpled ball, wind
tunnel, driving range), `tyre` (slick / treaded / worn tyres, water film, glass-road underside).
HDRIs are Poly Haven CC0 files in `web/assets/hdri/`. `"motionBlur": {"samples": 6, "shutter": 0.5}` smooths fast moves
(it multiplies render time: about 2-5 minutes for a 30 s Short).

## mograph (WebGL2 motion graphics)

`web/js/mograph.js` renders each frame in three layers: a GPU scene pass (a ray-traced globe with Natural Earth land and
borders baked into an 8K texture, a hi-res 1:10m detail patch, up to 4 glowing highlighted countries, pulse rings, a
graticule and an atmosphere, over a drifting backdrop), a Canvas 2D motion-graphics layer (per-letter masked type, slot
counters, charts, icons, routes pinned to lon/lat with `gproj`), then a lens pass (dual-Kawase HDR bloom fed by the scene
and the glowing UI, radial zoom blur, chromatic aberration, ACES, vignette, grain, flashes). `motionBlur` works as in
cinema3d. A topic is a kit (`web/js/mg-<kit>.js`) that sets `MGKIT.highlights`, `MGKIT.detail` and scene types:

```js
MGKIT.scenes.myScene = {
  cues: ['field'],                       // scene fields resolved to times (sc.T.field)
  cam: (sc) => [{ at, dur, lon, lat, dist, cx, cy, roll, dim, ease }],  // globe camera keys (dist zooms in log space)
  fx(f, sc, t) {},                       // f.zoom, f.zoomC, f.ca, f.flash, f.shake, f.hiW[0-3], f.pulse
  draw(c, sc, t) {},                     // 2D layer, 1080x1920 units
  sfx(sc, S) {}, review: (sc) => [times],
};
```

Example kit: `web/js/mg-world.js` (world-news briefing: chapter wipes, Hormuz shipping lane, carriers, rial crash, Iraq, Russia).

**News explainer workflow** (how `shorts/world-right-now` was made, ~45 s, 4 stories):

1. Pick 3-5 of this week's biggest world stories that most people care about; check every number against two sources
   and list them in `upload.txt` (charts without a source are labelled illustrative there).
2. Write `script.txt` as numbered beats ("One. ... Two. ..."), ending on a line that loops back to the hook. Then
   `make.py <dir> voice vo align music`.
3. Fill `short.json` `scenes`: one `wChapter` per story plus one scene per story, cue fields = narration words.
4. `make.py <dir> events` (validates cues), then `W=1080 node engine/tools/snap.js <dir> [t ...]` and look at full-res
   stills: routes must stay in water, labels inside the frame, highlighted countries must not wash out text.
5. `make.py <dir> mix check`. If a word after a pause is mistimed, fix it in `audio/words.json` from the waveform
   (times include the 0.15 s `VO_OFFSET`) and keep transition sounds off the spoken chapter numbers.
6. `make.py <dir> render` (~65 s for 43 s with 4-sample motion blur), then check frames from the MP4 itself.

### Fully local episodes (free, unattended)

`python engine/tools/auto.py [name]` makes a whole "World right now" episode on this Mac with no paid APIs:

1. `news.py`: BBC World, NPR World and Al Jazeera RSS -> `news.md` (headlines, summaries, article excerpts). The only fact source.
2. Ollama (`OLLAMA_MODEL`, default `qwen3.8:27b-mlx`): story plan + script as strict JSON; rejected and retried if it is the
   wrong length, has digits or misses the "One. Two. Three." beats (~1.5 min).
3. Qwen3-TTS (mlx-audio, `~/ai/tts-venv`, voice `Ryan`) + stable-ts alignment (~1 min).
4. Ollama again, one call per story: a JSON `wStory` scene. Every cue is checked against the narration (retry with the errors),
   on-screen numbers must appear in the facts, stamps can't repeat the title, and a second fact-check call removes any text
   that overstates the facts (e.g. CONFIRMED for a suspected case, or a dropped "alleged").
5. YuE2 + instrumental LoRA in ComfyUI for music (~3 min when the GPU is free; `SKIP_MUSIC=1` reuses the last score).
6. events, mix, check, stills, render (~1 min).

`engine/tools/daily.sh` starts Ollama/ComfyUI when needed and runs one episode (log: `logs/daily.log`). To run it every
6 hours, install a launchd agent (`~/Library/LaunchAgents/com.oneshot.daily.plist` with `StartInterval` 21600 and
`ProgramArguments` = the script path), then `launchctl load` it. Review `out/sheet.jpg` and `upload.txt` before posting:
the checks catch most mistakes, not all.

The generic scenes (`wStory`, `wEnd`, see the top of their block in `mg-world.js`) also work by hand: an episode can be pure JSON.

## reel (real footage + HUD)

Footage comes from `tools/broll.py` (make.py step `broll`, after `align`). short.json `"clips"`: one entry per cut,
`{id, at: cue, q: [YouTube searches], want: "what the shot shows", tr?: cut|whip|zoom|glitch|flash, push?, drift?, hold?: cue}`.
For each clip it searches YouTube, drops risky sources (films, music videos, sports, TV networks, anything under 1080p),
has the local Ollama vision model (`qwen3.6-moe-uncensored`) score the storyboard thumbnails, downloads only ~4 s around the
best moment (video only, VP9 up to 4K), keeps one unbroken shot, removes baked-in letterbox bars, lets the model pick the
best of five 9:16 crops, and writes `broll/<id>/NNNN.jpg` (30 fps). `broll/manifest.json` records every source (put it in
the upload description); `out/broll_sheet.jpg` shows the picks. ~1-2 min per clip.
- Re-pick one clip: `broll.py shorts/x <id> --force`. Re-cut the same moment (new crop code): `--reframe <id>`.
  Force a source: `"pick": {"id": "<youtubeId>", "t": seconds}`, `"x": 0-1` crop centre.
- Rules baked in: snippets of about 1.5-3 s, original audio never used, one snippet per source video, no two clips in a
  row from one channel. Search terms that name stock footage ("4k b roll", "stock footage") find mostly free-to-use uploads.
- The HUD is a kit, `js/rl-<kit>.js`: `RLKIT.prep()` resolves cues and books sounds, `RLKIT.draw(c, t)` paints. reel.js
  gives kits `glass()` (frosted panel over the footage), `chip`, `text`, `typing`, `popIn`, `env`, and line `ICON`s.
- Music: `"loop_intro": 16` (+ optional `"drop_at"`, track seconds) loops the calm half of a short build-up so the
  track's drop lands on `music.drop`. `"structure"` passes ACE-Step section tags ("[Intro]\n\n[Build]\n\n[Drop]").

## Audio

- **Narration:** Gemini TTS through OpenRouter, or `"tts": "local"` / `LOCAL=1` for Qwen3-TTS on this Mac (free; voices Ryan, Aiden,
  Vivian, Serena; `direction` becomes the style instruction). Long scripts can be generated in one request (most consistent voice) or in
  chunks cached by their text, so editing one paragraph only re-pays for that paragraph.
- **Music:** Lyria via OpenRouter, or `music.engine: "local"` / `LOCAL=1` for YuE2 in a running ComfyUI (free, `music.seconds`).
  `music.file` for one track, or `music.tracks: [{file, at, from?}]` for chapter music with looped bodies and
  crossfades (generated tracks' fade-out tails are never looped).
- **Ambience:** `"ambience": [{ "name": "rain" | "city" | "wind" | "cabin" | "tunnel" | "room", "from"?, "to"?, "db"? }]`.
  Synthesized by default; drop a real recording at `engine/assets/ambience/<name>.wav|mp3|ogg|flac` and it is used instead.
- The mix is normalized to -14 LUFS; the check step flags narration buried under music or effects.

## Quality checks (lessons learned)

The render verifies every segment's frame count and the joined video, so a silently truncated video can't ship.
Before a render, also check:

1. **Model orientation comes from the geometry, never from a listing.** Poly Haven lists sizes in Blender's axes; the file
   uses different ones. A tyre stood up the wrong way tumbled end over end while its rim rolled.
2. **Things that belong together rotate together.** A wheel's tyre, rim and spokes share one parent; check that its axle,
   width and ground contact are right after building it.
3. **Physics agrees:** a rolling tyre's tread speed and direction at the road must match the road's scroll. Extra spin is
   only for shots that are *about* losing grip.
4. **Look at motion, not just stills.** A strip of 5 consecutive frames shows tumbling, sliding or floating that a single
   still hides. Fine repeating patterns (tread, spokes) can also appear to spin backwards (the wagon-wheel effect) when they
   move more than half their spacing per frame.
5. **Text stays readable:** banners shrink to fit the frame; labels stay clear of each other and of the captions.
6. **Portrait framing:** side-by-side comparisons get cut off in a 9:16 frame; stack them vertically.
7. **Light the diagram, not the glare:** strong HDRIs blow out white objects and glare off low-angle roads; diagram colours
   use `toneMapped: false` so they stay saturated.

## lumen (cinematic light and type)

`web/js/lumen.js` draws each scene into its own 4x MSAA HDR buffer, blends overlapping scenes (`xf` seconds, `xmode`
"light" or a noise dissolve), adds a Canvas 2D type layer (`revealText`, quiet captions), then bloom with warm halation,
ACES, lifted shadows, grain. A film is a kit (`web/js/lm-<kit>.js`, short.json `"kit"`) with scene types
`{cues, prep, gl, draw, fx, sfx, review}`; `camera()` / `camPath()` give 3D cameras. `music.drop_fill: true` picks the
first score drop that lets music play from frame one. Lessons: instanced `TRIANGLE_STRIP`s can join across instances on
ANGLE/Metal (use triangle lists), and MSAA extrapolates varyings, so clamp before `pow()`; the bloom pass discards
NaN pixels, which would otherwise smear across the whole frame.

## craft, pixel, screen, archive (Canvas 2D, Oct 2026)

All four share the lumen pattern: an engine page (`<style>.html` + `js/<style>.js`) and a per-film kit loaded from
short.json `"kit"` (`js/cr-*.js`, `js/px-*.js`, `js/sc-*.js`, `js/ar-*.js`) that registers scene types with
`{prep(sc) -> sc.T cues, draw, sfx(sc, S), review}`. Archive maps are data in the kit (`ARKIT.shots[id]`: view keys,
routes, labels, marks, notes); photos and typewritten cards are plain data in short.json (`text`, `lines`, `strike`, `sfx`).
Gotchas: kit globals must not reuse names from core.js/shortkit.js (`pop`, `stepT` broke two kits: a `const` clash
stops the whole script and the page hangs); macOS sed has no `\b` (use perl); cue words like "to" or "were" match
their first occurrence, so cue unique phrases; spell years out for the TTS ("nineteen-fifteen").

## voxel (3D voxel game diorama, Oct 2026)

`web/js/voxel.js` (three.js): models are built voxel by voxel (`new Vox().box/sphere/line/set(x, y, z, colour, glow)`) and
meshed with `voxMesh` (visible faces only, Minecraft corner AO and colour jitter baked into vertex colours; glow voxels go to
an unlit HDR mesh that blooms). `voxInstanced` draws one model many times (ions, snow, confetti). Frame: sun shadows ->
HDR 4x MSAA (+ `motionBlur` sub-frames) -> depth pass -> sky gradient + depth of field -> bloom -> ACES/grade/grain ->
blocky wipes at cuts -> Canvas 2D UI (`gameText`, `badge`, `pin3d`, `vxCaption`, kit HUD). A kit (`js/vx-<kit>.js`) builds
far-apart worlds once and returns a state per frame (`world, cam, focus, aperture, bg, sun, hemi, tint, flash, shake, hud`).
Fine voxels: short.json `"voxFine": 8` (or `?fine=8`) splits each model voxel into 8^3 micro cubes and rounds the shape
(blurred occupancy, so 1-voxel stairs become slopes; 1-thick parts keep their thickness), with smooth AO. Colours stay per
model voxel; single-voxel particles stay blocky; `voxMesh(v, { fine: 1 })` opts a model out. Page load ~15 s longer.
Lessons: a 9:16 frame is narrow (38 deg vertical fov is only ~22 deg across), so a 55-voxel diorama needs the camera
~120 units away; keep layouts under ~50 voxels wide. Characters need a colour that contrasts with every background they
cross (orange ions vanished in honey; pink works in water and honey). Renders 35 s with 3-sample motion blur in ~35 s.

Shared kit helpers live in `js/vxlib.js` (loaded after voxel.js): `rise/fall/bump` curves, `camAt/camPath/drift`, `voxText` (5x7 voxel font),
`voxChar` (posable blocky character: `pose`, `walk`), `vxParticles` + `burst/fallField/riseField/tintParticles`, `voxIsland/voxTree`,
and UI `slam`, `chip`, `speedLines`. Frame state also takes `rays: {at, k, col}` (god rays from a 3D point) and `invert` (impact frame).
Lessons from the Oct 24 batch: stills catch most problems (camera inside props, foreground blobs, blown-out white scenes: keep exposure
0.55-0.75 for bright sets); cue phrases ignore punctuation, so a repeated word needs `#n`; a bolt/flash shown for under 0.1 s never reads.
