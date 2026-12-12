# one-shot-video: notes for Claude

@AGENTS.md

**Moved to a new PC (RTX 5080, 64 GB) on 30 Nov 2026: read `HANDOFF.md` first** for unfinished work, files to copy by hand, and the Mac-to-NVIDIA porting steps.

## Current house style: `real` (since 1 Nov 2026)
The owner's preferred look for new Shorts. Use it unless asked otherwise. The examples to copy are:
- **First Shorts in this style:** `shorts/bubble-colors`, `shorts/flame-up`.
- **Junior-narration batch:** `shorts/hack-billions`, `prices-up`, `penguin-mystery`, `milk-back`, `egg-fridge`, `apple-wax`.
- **Hypothetical:** `shorts/giant-humans`.
- **16:9 long-form:** `shorts/bank-money`.

**JS VIDEO STYLE** (named 1 Dec 2026) is the `real` style built the way `shorts/jet-spiral` was: one hero object,
10-12 cue-cut scenes, a reveal parameter and a loop-back ending. When the owner asks for "JS VIDEO STYLE", use the
`/js-video-style` skill (`.claude/skills/js-video-style/SKILL.md`). Its reference is `docs/replicas/jet-spiral/README.md`.

All Shorts made in older styles that were scheduled for 2–22 Nov 2026 were set to private on 1 Nov. Don't suggest those styles for new work.

### What it is
Photoreal studio renders made entirely in code by one WebGL2 SDF raymarcher (no Blender, no AI video). Clean documentary overlays and captions are drawn on top in Canvas 2D.
- **Engine:** `engine/web/real.html` + `engine/web/js/real.js`. Read the header comment of `real.js` first.
- **Rendering:**
  - Materials: GGX metals/dielectrics, one stochastic glossy bounce, thin-film soap optics (`m.film`), SSS (`m.sss`) and optional emissive volumes (`HAS_VOLUME`).
  - Lighting: soft area-light shadows and SDF AO.
  - Camera: thin-lens DOF, plus shutter motion blur from SPP accumulation.
  - Post: bloom, ACES and grain.
- **Speed:** ~0.6 s/frame at 1080x1920 and spp 8-14. A 35-40 s Short takes 8-21 min to render.
- **Quality floor (14 Nov):** final frames get at least 960 shutter samples per second of film (16 per frame at 60 fps, 32 at 30 fps), whatever `RLKIT.spp` says. `DRAFT=1` and `SPP=n` still override for stills. New Shorts default to 60 fps: leave `fps` out of `short.json`.
- **GPU flags:** `engine/tools/browser.js` launches Chrome with Metal GPU flags only when `style` is `real`.

### Kits (one per film)
Set `"style": "real", "kit": "<kit>"` in `short.json`. The kit lives in `engine/web/js/rl-<kit>.js`. Existing kits: bubble, flame, money, agent, hack, prices, penguin, milk, egg, apple, giant.
- **`RLKIT.glsl`** defines:
  - `map(p) -> vec2(dist, matId)`
  - `material(id,p,n,rd) -> Mat`
  - `env(d)`
  - `ambient(n)`
  - `NLIGHT` and `getLight(...)`
- **`RLKIT.scenes[type]`** = `{ cues, prep, sfx, gl(sc,t,lt) -> {cam:{pos,tgt,fov,focus,aper}, P:[24 floats], V:[16 vec4], id}, ui(ctx,sc,t,lt), review }`.
  - The kit GLSL reads `uP[24]`, `uV[16]`, `uScene`, `uTime` and `uSeed`.
- **Optional:**
  - `RLKIT.accent` sets the caption colour.
  - `RLKIT.expo`, `spp`, `look {bloom,vig,grain,sat,fill,backdrop}` and `shutter` tune the image.
  - **Brightness:** `look.fill` multiplies the kit's ambient light and `look.backdrop: [r,g,b]` puts a lit studio wall behind the subject instead of a black void. Start from `expo` 1.5, `fill` 7, `backdrop` `[0.3, 0.34, 0.42]` (see `rl-jet.js`) and aim for a mean brightness of 70+ in `out/qc.txt`. A scene in `short.json` can override `fill` and `backdrop`.
  - `RLKIT.under(ctx,t)` draws scrims *under* titles and captions.
  - `RLKIT.ui(ctx,t)` draws *over* everything.
- **Shared 2D helpers in `real.js`:** `title`, `callout`, `glowLine`, `card`, `stamp(ctx,t,t0,t1,text,x,y,o)`, `fade` and `font`.
- **Scene cues:** written as `"at": "<phrase>-0.1"`. A cue matches the **first** occurrence of the phrase in the script, so a repeated word needs a unique phrase (e.g. `"push blood"` rather than `"twice"`).

### Narration recipe (owner feedback, 1 Nov)
"Junior level, easy to follow with half your attention."
- **Length:** 85-106 words, so 35-40 s.
- **Sentences:** short, with one idea each and no jargon.
- **Pacing:** `"tempo": 1.0`. 1.05 felt rushed.
- **`direction`:** "Simple, friendly and clear, like explaining to a curious 12-year-old. Relaxed pace, short sentences, a little playful, warm payoff at the end."
- **Voice (owner's pick, 12 Dec 2026):** voice 1, a local VoxCPM2 clone: `"tts": "clone", "tts_engine": "voxcpm", "voice": "voice1", "voice_ref": "voice1", "tts_takes": 6, "voice_fx": "natural"`. About 7 min for 110 words. `make.py new` still scaffolds the old Qwen voice: change it by hand. Credit LibriTTS-R (CC BY 4.0) in `upload.txt`.
- **Music:** ACE-Step (`"engine": "ace"`). It needs a second ComfyUI on port 8189 started with `--bf16-unet`, selected via `COMFY_URL`. Stop it afterwards.
- **SFX:** Stable Audio (`"sfx_ai": true`).
- **Dates:** don't say "this week" or "today" in news scripts, because the take may publish days later. Put the event date on screen instead.

### Workflow
1. Run `python engine/tools/make.py new <n>` to scaffold `script.txt`, `short.json` and `upload.txt` in this style, then write them (or copy from `shorts/jet-spiral`). In `upload.txt` use `Category: 27` and list the sources. Say "Rendered entirely in code … AI-generated narration."
2. Run `python engine/tools/make.py shorts/<n> voice vo align`, then `python engine/tools/make.py shorts/<n>` (music, events, sfx, mix, check, layout, snaps, render, qc).
   - `layout` writes `out/layout.txt`: captions overlapping labels, text off the frame, text under the Shorts buttons or title bar, text under 28 px. Fix every FAIL and read the WARNs.
   - `qc` writes `out/qc.txt` from the finished MP4: size, frame rate, length and brightness.
   - `youtube.py` refuses to upload while `check.txt`, `layout.txt` or `qc.txt` has a FAIL (`SKIP_QC=1` overrides).
3. Make drafts with `W=540 node engine/tools/snap.js shorts/<n> [times]`, then look at `out/sheet.jpg` before the full render.
   - Render with `UPSCALE=1440` to also write `out/<n>_1440.mp4`. `youtube.py` uploads it when present: YouTube then serves an extra 1440p stream at about three times the 1080p bitrate (tested 14 Nov).
   - For a test, render 15 s instead of the whole film: `python engine/tools/make.py shorts/<n> clip` writes `out/<n>_clip.mp4` (`FROM=10 TO=25` picks another stretch).
4. Upload as a private, scheduled Short with `PUBLISH_AT=<iso> python engine/tools/youtube.py shorts/<n>`. Shorts go out at 14:00Z daily.
   - To reschedule: `youtube.py schedule shorts/<n> <iso>`.
   - To unschedule: `youtube.py publish shorts/<n> private`.

### Model detail standard (owner decision, 14 Nov 2026: new Shorts only)
Smooth single-colour shapes read as toys. Every hero object in a **new** kit gets a detail pass before the full render. Don't rework older kits unless asked.
- **Break up big surfaces:** panel seams, grooves, ribs, bolts or stitching cut into the SDF, at least two scales of detail.
- **No flat colour:** vary albedo and roughness with noise (grain, streaks, wear at edges, dust in creases). Randomise per cell, never on a visible grid.
- **Small parts:** add the secondary pieces a real one has (hinges, vents, labels, cables, feet).
- **Ground it:** contact shadow, a floor or surface with its own texture, and something in the lower third of the frame.
- **Check:** a close-up draft still of each hero object at `W=1080` must not look like a toy before the full render.

### Gotchas
- **Framing:**
  - Keep text out of the right 140 px between 52% and 86% of the height (Shorts buttons) and out of the bottom 14% (title bar). Captions are capped at 800 px wide for this.
  - First-draft cameras are almost always too close for 9:16. Pull them back ~1.5x.
  - Keep titles clear of the subject.
- **Materials:**
  - Metal in the black studio renders black. Use dielectric grey for things like laptops.
  - Film materials must step past the hit threshold, or they look like white chrome.
  - Huge softboxes make bubbles read as glass balls. Softboxes only show in reflection rays (`BOUNCE==1`).
- **Text:**
  - Text on bright backgrounds (snow) needs scrims via `RLKIT.under`.
  - Don't put accent-coloured captions on a same-coloured subject (red on a red apple).
- **Procedural detail:** spots and pores laid out on a grid look fake. Randomise them per cell.
- **DOF:** keep `aper` small on close-ups and microscope shots.
- **Fast spins:** anything turning more than a few times a second (fans, wheels) must offset its angle by `shutterJ()` in the kit GLSL (see `blades()` in `rl-jet.js`). Without it the motion blur shows stepped ghost copies at any sample count.
- **Dark frames:** the black studio void reads as murky on a phone. Use `look.fill` and `look.backdrop`, and check `out/qc.txt`.
- **JS:** `const top` clashes with `window.top`.
- **Alignment:**
  - stable-ts `base.en` sometimes collapses or guesses words. Re-align with `ALIGN_MODEL=small.en`.
  - Check the last words. `words.json` times include the 0.15 s `VO_OFFSET`.
- **Re-voicing:** to change a word, re-voice with `--force`. Splicing TTS takes sounds wrong.
- **Secrets:** never print `client_secret.json` or `youtube_token.json`.
