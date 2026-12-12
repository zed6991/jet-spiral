# Guide: using and improving One Shot Video

> **Note (Nov 2026):** this file documents the older styles (evidence board and the styles in `engine/STYLES.md`). New Shorts use the
> `real` style: see [docs/REAL_WORKFLOW.md](docs/REAL_WORKFLOW.md) and [CLAUDE.md](CLAUDE.md). `make.py new <name> --board` gives the template described here.

This repo turns a narration script into a finished vertical video. Every frame is drawn in code (Canvas 2D) in the paper-collage / evidence-board style, rendered in headless Chrome, and encoded with ffmpeg.

It contains two things:

| Part | What it is | Where |
|---|---|---|
| **Shorts engine** | The main tool. A short is two files, `script.txt` + `short.json`, and one command builds the video. | `engine/`, `shorts/<name>/` |
| **Original film** | "What's the Point?", a hand-built 30s 1440p film. Kept as a reference. | `legacy/original-film/` |

`shorts/ai-agent/` and `shorts/jupiter/` are older hand-written shorts made before the engine existed. `shorts/ai-agent-v2/` and `shorts/fbi-hacked/` are engine shorts, and they're the examples to copy.

---

## 1. Setup

You need:

- **Python 3.11+** and `pip install -r requirements.txt` (numpy, scipy, soundfile, requests)
- **Node.js** (current LTS) and `npm install` (installs `puppeteer-core`)
- **ffmpeg** on your `PATH`
- **Google Chrome**. The default path is `C:/Program Files/Google/Chrome/Application/chrome.exe`. On other systems, set `CHROME=/path/to/chrome`.
- An **OpenRouter API key** for narration, music, word timings and AI review:

```bash
cp .env.example .env      # then paste your key into .env
```

`.env` is gitignored, so never commit it.

> **Media is not in git.** `.mp4`, `.wav`, `.mp3` and `out/` folders are ignored to keep the repo small. After cloning, the example shorts need their audio regenerated before they render. See step 2 below, and use `--force` if you want new takes.

---

## 2. Make a new short

```bash
# 1. Scaffold shorts/my-topic/ with a template short.json and an empty script.txt
python engine/tools/make.py new my-topic

# 2. Write the narration in shorts/my-topic/script.txt (about 35-45 s spoken)

# 3. Narration, pause tightening, and word timings (costs about $0.02)
python engine/tools/make.py shorts/my-topic voice vo align

# 4. Fill in shorts/my-topic/short.json. Timings are words from the script (see "Cues").
#    Check audio/words.json to see exactly how each word was transcribed.

# 5. Build everything else: music (if missing), events, mix, snaps, render
python engine/tools/make.py shorts/my-topic

# 6. Optional: paid AI critique of the finished video
python engine/tools/make.py shorts/my-topic review
```

The finished video goes to `shorts/my-topic/out/my-topic.mp4` (1080×1920). A contact sheet of review stills goes to `out/sheet.jpg`.

### Pipeline steps

You can run any subset of steps, always in this order:

| Step | Does | Output |
|---|---|---|
| `voice` | TTS narration using `voice` + `direction` (skipped if a take exists; `--force` redoes it) | `audio/takes/<voice>.wav` |
| `vo` | Tightens pauses and applies `tempo` | `audio/vo.wav` |
| `align` | Word-level timestamps | `audio/words.json` |
| `music` | Generates a score from `music.prompt` if `music.file` is missing | `audio/music/*.mp3` |
| `events` | Checks every cue and exports sound events. **Fails loudly on a bad cue.** | `audio/events.json` |
| `mix` | Sound design, music ducking, and -14 LUFS loudness | `audio/mix.wav` |
| `snaps` | Review stills | `out/sheet.jpg` |
| `render` | Parallel headless-Chrome export | `out/<name>.mp4` |

Common loops:

```bash
make.py shorts/foo snaps                # changed visuals only: check stills (~4 s)
make.py shorts/foo events mix render    # changed cue timings
make.py shorts/foo voice --force        # re-record narration
```

Render settings (environment variables): `WORKERS=n` sets the number of parallel Chrome workers (default is min(10, cores−2)). `CRF=18` sets quality, where lower means better and bigger. `PNG=1` sends frames losslessly.

### Cues (how timing works)

Anything with a time takes a **cue**, which is a phrase from the narration:

- `"June"` means the first time "June" is spoken
- `"no#2"` means the second "no"
- `"medical+0.25"` or `"website-0.1"` shifts the time by some seconds
- `"start"`, `"end"` (the final hit) and `"last"` are special cues

Board items match from the start of the narration. Overlay pages match after the previous page.

### `short.json` structure

```text
title, voice, direction, tempo          narration settings
music      {file, drop, prompt}         "drop" = cue where the beat drops
keywords   [...]                        caption words shown in yellow
hook       {pages: [...]}               ransom-note title pages over the blurred board
board      {start, items: [...]}        the evidence cards, each with a type + "at" cue
finale     {pages: [...]}               closing pages; put a stamp {at: "end"} on the last one
```

Card types: `folder`, `terminal`, `browser`, `clipping`, `sticky`, `timeline`, `email`, `document`, `photo`, `note`. [engine/README.md](engine/README.md) is the full field reference. [shorts/fbi-hacked/short.json](shorts/fbi-hacked/short.json) is a complete working example.

### Tips for good results

- **Write for the ear.** Short sentences, and one idea per board card. Ellipses in the script become short beats.
- **Give each card a strong cue word.** Use a noun that is spoken exactly once, or disambiguate it with `#n`.
- **Always run `snaps` before `render`.** Stills take seconds and a render takes about 80 s.
- **Keep `keywords` short.** Yellow only works as emphasis when most caption words stay white.

---

## 3. How it works

```
script.txt ──tts──► vo.wav ──align──► words.json ─┐
short.json ───────────────────────────────────────┼─► events.js (cues → times, sound events)
                                                  │        │
                                         mix.py ◄─┘        ▼
                                           │        engine/web (Canvas scene, deterministic per frame)
                                           ▼               │
                                        mix.wav ──► render.js (N Chrome workers → ffmpeg) ──► .mp4
```

Key files in `engine/`:

| File | Role |
|---|---|
| `tools/make.py` | Runs the pipeline |
| `tools/common.py` | Shared paths, `.env` key loading, `VO_OFFSET` |
| `tools/tts.py`, `align.py`, `music.py`, `judge.py` | OpenRouter calls. Models can be overridden with the `TTS_MODEL`, `STT_MODEL` and `LYRIA` env vars. |
| `tools/mix.py`, `sfx.py` | Sound design (paper rips, pin clicks, booms, typing) and loudness |
| `tools/render.js`, `browser.js`, `snap.js` | Headless rendering |
| `web/js/spec.js` | Loads `short.json` and resolves cues |
| `web/js/scenes.js` | Timeline: hook, then board, then finale |
| `web/js/board.js` | Cork board layout, camera path, red strings |
| `web/js/exhibits.js` | **Card types.** Most extensions go here. |
| `web/js/overlays.js`, `letters.js` | Ransom-note pages and lettering |
| `web/js/paper.js`, `ink.js`, `post.js` | Paper materials, cached shadows, brush and ink, grain and vignette |

Rendering is **deterministic**: frame *n* depends only on *n*. That's why the export can be split across workers and joined losslessly. Keep it that way. Don't use `Math.random()` or wall-clock time in drawing code; use the seeded noise in `core.js`.

---

## 4. How to improve it

### Add a new card type

Add an entry to `EXHIBITS` in [engine/web/js/exhibits.js](engine/web/js/exhibits.js):

```js
stamp_card: {
  size: (e) => [520, 360],                         // card width/height on the board
  prep: (e) => { e.T.hit = cue(e.hit); },          // resolve extra cues into e.T
  draw(ctx, e, t) {                                // local space, centred on the card
    const p = inv(e.T.at, e.T.at + 0.5, t);        // 0→1 progress after the card's cue
    writeText(ctx, e.text, 0, 0, { size: 60, align: 'center', progress: p });
  },
  events(e) { sfx('marker', e.T.at, { dur: 0.6 }); },  // sounds, picked up by the mix
},
```

Then use it in `short.json` as `{ "type": "stamp_card", "at": "<cue>", "text": "...", "hit": "<cue>" }` and document the fields in `engine/README.md`. The `note` exhibit is the smallest real example to copy.

### Other improvements, roughly by value

1. **Add tests for the cue parser and `events` validation.** These are the parts most likely to break quietly. Use a fixed `words.json` fixture and assert the resolved times.
2. **Stop hardcoding the Chrome path.** Look it up per OS, or use `puppeteer` (bundled Chromium) instead of `puppeteer-core`, so the repo works on macOS and Linux without setting `CHROME`.
3. **Retire the legacy shorts.** `shorts/ai-agent` and `shorts/jupiter` each carry their own copy of the tools and JS. Port them to `short.json` specs (as was done for `ai-agent-v2`) and delete the duplicates.
4. **Store media properly.** Attach final MP4s to GitHub Releases, or track `audio/takes/` and `audio/music/` with Git LFS, so clones can render the examples without paying to regenerate the audio.
5. **Add a JSON Schema for `short.json`** so editors autocomplete fields and typos are caught before `events` runs.
6. **Make narration choices reproducible.** Save the model ID and settings next to each take so older shorts can be rebuilt the same way.
7. **Add more output formats.** A 16:9 layout or 1440p output would mostly be a change to camera framing in `board.js`, plus the size passed to `render.js`.

### Performance rules (don't regress these)

- Never use live `ctx.shadowBlur` or `ctx.filter = blur()` per frame. Pre-render to a sprite once (see `shadowSprite` in `paper.js` and `buildTeaser` in `scenes.js`). Live blur used to be about 90% of frame time.
- After a visual change, time a `render` against the ~80 s baseline for a 37 s short.

### Workflow for changes

1. Make the change on a branch.
2. Rebuild an existing example (`make.py shorts/fbi-hacked snaps render`) and compare `out/sheet.jpg` with the previous one.
3. Commit using conventional messages (`feat:`, `fix:`, `perf:`...).
