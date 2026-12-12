# Handoff: moving one-shot-video to the new PC (30 Nov 2026)

**Old machine:** Mac Studio M1 Ultra, 64 GB.
**New machine:** RTX 5080 16 GB, 64 GB RAM.

Read this first on the new PC. It records where every piece of work stands, what git does *not* carry, and what
has to change because the new PC is NVIDIA instead of Apple Silicon.

Claude's project memory from the Mac is copied into `docs/handoff/memory/`. See section 7 for how to restore it.

**Paused work (8 Dec 2026): read `shorts/_briefs/RESUME.md` first.**

## 1. Where things stand

**Branch:** `feat/quality-pass`. It's pushed, and it's the latest engine (60 fps, 1440p masters, layout/qc gates,
the voice-clone TTS). **It is not merged into `main`**: `main` is several commits behind. Work from this branch.

**Tag:** `jet-spiral-v1` marks the exact code for the jet-spiral Short. Rebuild guide:
`docs/replicas/jet-spiral/README.md`.

**House style:** `real` (photoreal WebGL2 raymarcher). See `CLAUDE.md` for the recipe, the kits, the quality floor
and the model detail standard.

### YouTube schedule

Private Shorts go out at 14:00Z daily on the **Exhibit This!** channel (@exhibit_this). This is the channel the
older notes call "chillzhuq".

**Checked against YouTube on 2 Dec 2026.** The plan this file first had for 30 Nov to 6 Dec was replaced on the new
PC. The channel now has:

| Date | Short | Video ID | State |
|---|---|---|---|
| 29 Nov | `jet-spiral` | tJ2RQxTaqlk | public |
| 2 Dec | `rates-dial` | BrCCGFMwk00 | private, scheduled |
| 3 Dec | `recession-loop` | eriBpYboe2Y | private, scheduled |
| 4 Dec | `trade-islands` | 4MJ-TNCoIaM | private, scheduled |
| 5 Dec | `kettle-off` | PYpG7DslO5I | private, scheduled |
| 6 Dec | `thermos-hot` | KLyVYlpgW-g | private, scheduled |
| 7 Dec | `plug-holes` | dmugnG5dKVM | private, scheduled (moved from 10 Dec). `lighter-flick` (HhihxqBOuoE) has been public since 2 Dec 09:18Z |
| 8 Dec | `noise-cancel` | PT8BgWFI-_g | private, scheduled |
| 9 Dec | `padlock-hole` | j8emfVa8E3g | **public since 2 Dec 09:18Z** (made public outside this pipeline); the 9 Dec slot is empty |
| 9 Dec | `tape-wiggle` | DWuwuzv61J8 | private, scheduled 14:00Z (uploaded 8 Dec; checked on the channel: next free slot is 10 Dec) |
| 10 Dec | `lights-door` | 085zhfwY7Bw | private, scheduled 14:00Z (uploaded 8 Dec; next free slot is 11 Dec) |
| 11 Dec | `usb-holes` | nUC6BiCDfRk | private, scheduled 14:00Z (next free slot is 12 Dec) |

**Free slots: 9 Dec and 10 Dec, then 11 Dec 14:00Z onwards.** Before you pick a slot, check the channel rather than this table. List the
upcoming `publishAt` times with the `exhibit this!` login (section 2).

- **Not on the channel:** the video IDs this file listed for `ship-waves` (WDLxJb3NYYY), `fever-chills`
  (QtSoFz2QeFE) and `winter-sky` (L3jqGnd164w) weren't found on 2 Dec.
- **Not scheduled anywhere:** `titanic-eaten`, `sand-slope`, `candle-germs` and `atm-jackpot`.
- **Local only:** `shorts/print-money` exists here but isn't uploaded.

### Unfinished work, in order

1. **`shorts/titanic-eaten`** ("The Titanic Is Being Eaten", kit `engine/web/js/rl-titanic.js`, brief
   `shorts/_briefs/2026-11-15-titanic-eaten.md`).
   - **Done:** the script, the voice-16 narration (36.4 s), `words.json` (the first 3 words were hand-patched:
     **don't re-run `align`**), the kit and scenes, and 3 rounds of draft stills.
   - **Still to do:**
     1. Music and SFX.
     2. Run `UPSCALE=1440 python engine/tools/make.py shorts/titanic-eaten events sfx mix check layout snaps render qc`.
     3. Write upload.txt with sources, and credit LibriTTS-R (CC BY 4.0) for the voice.
     4. Upload into the next free slot (10 Dec or later, see the schedule above).
   - **Known nits:** the bacteria still look a bit like candy pills; chunks float in the decay time-lapse; the
     hook is a little dark.
2. **`shorts/sand-slope`, `candle-germs`, `atm-jackpot`** (the 16 Nov trend batch; kits `rl-sand`, `rl-candle`,
   `rl-atm`; voice 16; briefs in `shorts/_briefs/2026-11-16-*.md`).
   - **Done:** fully built, with check and layout clean and the audio done.
   - **Still to do, per Short:** run `UPSCALE=1440 python engine/tools/make.py shorts/<slug> render qc`, check the
     frames, loudness and facts, then upload into the next free slots.
   - **Audio on this PC:** `sand-slope` has only `events.json`, `takes` and `words.json`, and `titanic-eaten` has
     none. Copy the finished audio from the Mac first (section 2).
   - **Why it stopped:** the owner paused the render because sand ran at 6.7 s/frame (11x normal) while League of
     Legends was using the GPU. The 5080 should be far faster.
3. **Voice:** the owner picked **voice 16 = `L3000`** (LibriTTS-R speaker 3000, male, Chatterbox clone) on
   15 Nov. Use it for new Shorts: `"tts": "clone", "voice_ref": "L3000"`. `make.py new` still scaffolds the old
   Qwen voice, so change that by hand.
4. **Other notes:**
   - `shorts/solitaire` is a narration-free ring render test (kit `ring`), not a Short.
   - The `~/one-shot-video` checkout (branch `feat/roman-cinema3d`, pushed as `bfddd30`) is the owner's own work.
     Don't touch it.

## 2. What git does not carry: copy these by hand

Rendered media, audio and secrets are gitignored. Copy them from the Mac, keeping the same paths:

| What | Path on the Mac | Size | Why it's needed |
|---|---|---|---|
| Audio of the 4 unfinished Shorts | `~/one-shot-video-local/shorts/{titanic-eaten,sand-slope,candle-germs,atm-jackpot}/audio/` | about 45 MB each | Finished voice, music and SFX. Re-voicing changes all the timing |
| Partial sand render (optional) | `shorts/sand-slope/out/` | 34 MB | Only the draft sheet and segments; safe to re-render |
| YouTube OAuth | `client_secret.json`, `youtube_token.json`, `youtube_analytics_token.json` (repo root) | small | Needed for uploads. **Never commit or print these** |
| Voice-clone reference | `~/ai/voice-refs/refs/L3000.wav` + `L3000.txt` | 0.8 MB | The chosen narrator voice. Put it in `~/ai/voice-refs/refs/`, or set `VOICE_REFS` |
| Other voice refs and the bake-off (optional) | `~/ai/voice-refs/` | 1.7 GB | Only if you want to revisit the voice choice |
| Old finished MP4s (optional) | `shorts/*/out/*.mp4` | about 15 GB across all Shorts | Archive only; everything can be re-rendered |
| ComfyUI models (optional) | `~/ai/ComfyUI/models/` | large | Easier to download again on the PC (section 4) |
| `.env` (if used) | repo root | small | API keys. See `.env.example` |

**YouTube login on this PC (set up 2 Dec):**
- **Source:** the owner's separate multi-channel uploader at `C:\Users\User\yt-uploader` already held a working
  login.
- **What was copied:** its `client_secret.json`, plus the refresh token from `tokens\exhibit this!.json` (scopes:
  upload, youtube and analytics readonly). Both went to the repo root as `client_secret.json` and
  `youtube_token.json`. Both are gitignored. **Never commit or print them.**
- **If uploads start failing with an OAuth error:** sign in again, either with `yt link "exhibit this!"` in
  `yt-uploader` (then copy the token across again) or with `python engine/tools/youtube.py login`, picking Exhibit
  This!.
- **Not set up:** the analytics token for `yt_insights.py`.

## 3. Set up the new PC

Windows is assumed, and the same steps work on Linux.

```bash
git clone git@github.com:zed6991/one-shot-video.git one-shot-video-local
cd one-shot-video-local
git checkout feat/quality-pass
npm install                       # puppeteer-core 25.12.0
python -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt   # numpy scipy soundfile requests stable-ts
# also install: Node 24, FFmpeg (with libx264), Google Chrome or Chrome for Testing 154, Python 3.12+
```

`env.sh` is Mac-only and gitignored. On the PC, set these yourself (in PowerShell `$env:...`, or in a small
`env.ps1`):
- `CHROME`: path to Chrome. Optional, because `browser.js` finds a standard install.
- `PATH`: must include Node and FFmpeg.

## 4. Porting changes needed (Mac to NVIDIA)

These are code or config changes.

**Status on 2 Dec 2026 (uncommitted on `feat/quality-pass`):**
- **Done:** 4.1, 4.2 and 4.3.
  - `browser.js` uses `--use-angle=d3d11` off macOS.
  - `tts_clone_worker.py` falls back to PyTorch `chatterbox-tts` on CUDA. It lives in `~/ai/tts-venv` with torch
    2.11 cu128, and `chatterbox-tts` was installed with `--no-deps`.
  - Music and SFX run in the owner's portable ComfyUI at `C:\ComfyUI\ComfyUI_windows_portable`, which already has
    ACE-Step 1.5 XL turbo and Stable Audio 3 Medium. Start it with `run_nvidia_gpu.bat` (default flags; one instance
    is enough). `comfy.py` finds its output folder by itself.
- **Speeds:** a 40 s Short at 1080p60 plus the 1440p master renders in about 8 min. Voice takes about 2 min, music
  about 30 s, and the SFX pack about 40 s.
- **Python:** run the pipeline with `.venv\Scripts\python.exe`. The system Python has no `stable_whisper`.
- **Big kits compile slowly on D3D11.** `rl-meteor` takes about 3 min per Chrome page to compile, which is past
  browser.js's default 180 s READY wait.
  - **Fix:** render with `READY_TIMEOUT=1200000`.
  - **Cost:** the meteor Short took 21 min to render against 8 min for padlock.
- **Don't render while a game is running.** League of Legends takes GPU priority and every snap times out. Check
  `tasklist` first.
- **Stop ComfyUI before snaps or renders.** It holds VRAM, which slows Chrome's GPU.

The original notes for each item follow.

1. **GPU in headless Chrome (needed for every render).**
   - **Problem:** `engine/tools/browser.js` launches Chrome with `--use-angle=metal` for the `real` style, and
     that flag is macOS-only.
   - **Fix:** on Windows, use `--use-angle=d3d11` (or `vulkan`) and keep `--enable-gpu --ignore-gpu-blocklist
     --disable-gpu-watchdog`.
   - **Check:** one `W=540 node engine/tools/snap.js shorts/jet-spiral 7.5`. It should take about a second, not a
     minute; slow or black means the software renderer. Compare with `docs/replicas/jet-spiral/reference-sheet.jpg`.
   - **Then:** benchmark a 15 s clip with `make.py shorts/jet-spiral clip` to get the new s/frame figure, and update
     the "~0.6 s/frame" note in `CLAUDE.md`.
2. **Voice (TTS is Mac-only today).**
   - **Problem:** both voices run through **mlx-audio** in `~/ai/tts-venv`, which is Apple Silicon only:
     - `"tts": "clone"` is Chatterbox via `engine/tools/tts_clone_worker.py`;
     - `"tts": "comfy"` / Qwen3-TTS is the `ComfyUI-Qwen3TTS-MLX` node.
   - **Fix:** port `tts_clone_worker.py` to the PyTorch `chatterbox-tts` package (Resemble AI, MIT) on CUDA. Keep
     the same settings: exaggeration 0.5, chunked, best of n takes per chunk, reference `L3000`. `tts.py` already
     takes `LOCAL_TTS_PY`, `CLONE_MODEL` and `VOICE_REFS` from environment variables.
   - **Not needed for the 4 unfinished Shorts,** because their audio is done (copy it, section 2).
3. **ComfyUI for music and SFX.**
   - **Install:** a fresh ComfyUI with CUDA PyTorch. Download ACE-Step 1.5 XL turbo (music) and Stable Audio 3
     Medium (SFX).
   - **Launch flags:** the Mac launcher `~/ai/comfy` was MPS-specific. On CUDA, start with `--gpu-only` and
     **don't use `--force-fp16`**: ACE-Step produced silent output under it.
   - **Second instance:** `CLAUDE.md` says ACE-Step needs a second ComfyUI on port 8189 with `--bf16-unet`, picked
     via `COMFY_URL`. That was a Mac workaround; on CUDA one instance with bf16 may be enough.
   - **Always check the score after the music step** for silence (`volumedetect`; "drops []" in the log).
4. **Mac-only gotchas that no longer apply:** the `uni_pc` sampler garbage on MPS, the `qwen3vl_8b_bf16` encoder
   swap, and the GPU sharing with Ollama. On the 5080, ComfyUI streams weights from system RAM, so 64 GB is enough
   even for Wan 2.2 14B (see the benchmarks in the global notes).
5. **Paths:** the Python tools use `Path.home() / "ai" / ...` (`tts-venv`, `voice-refs`). Keep the same layout
   under `%USERPROFILE%\ai\`, or set the environment variables above.

## 5. First session on the new PC (suggested order)

1. Do sections 2 and 3, then the Chrome GPU fix (4.1). Render the jet-spiral reference still.
2. Finish and upload **titanic-eaten** into the next free slot (10 Dec or later). ComfyUI music and SFX (4.3) now
   work.
3. Render and upload sand-slope, candle-germs and atm-jackpot into the slots after that.
4. ~~Port the Chatterbox voice to CUDA (4.2)~~ done on 2 Dec.
5. Later: merge `feat/quality-pass` into `main` (owner's call), and decide whether to publish the OAuth app to
   "In production" so tokens stop expiring every 7 days.

## 6. Where the knowledge lives

- `CLAUDE.md`: the house style, workflow, gotchas and narration recipe. **Follow it.**
- `AGENTS.md`: the original 5 Oct handoff (mograph news pipeline, lessons learned).
- `engine/README.md`, `engine/STYLES.md`, `GUIDE.md`: engine docs.
- `.claude/skills/trend-short/SKILL.md`: the `/trend-short` fully automatic trending Short.
- `shorts/_briefs/`: one brief per batch, with topic research and sources.
- `docs/replicas/jet-spiral/`: an exact rebuild guide for one finished Short, a good template for others.
- `docs/handoff/memory/`: Claude's memory from the Mac. It covers channel performance (what gets views), style
  history (what the owner rejected and why), the voice bake-off, the schedule history and the gotchas.

## 7. Restoring Claude's memory on the new PC

Claude Code keeps project memory per folder at `~/.claude/projects/<folder-path-with-dashes>/memory/`. After the
first Claude Code session in the new checkout, copy the notes in:

```bash
cp docs/handoff/memory/*.md ~/.claude/projects/<new-project-folder>/memory/
```

Alternatively, ask Claude: "restore the memory files from docs/handoff/memory". Some notes mention Mac paths
(`~/ai/...`, `/Users/zaeed/...`) and Mac speeds. Treat those as history, not as instructions for the new PC.

## 8. Workflow review & fixes to implement (5 Dec 2026)

Reviewed on `feat/quality-pass` (`90302b0`). The core pipeline and quality gates work well on the new PC (e.g.
`shorts/kettle-off` rendered 2,374 frames @ 1080p60 + 1440p upscale in 358 s with 0 failures/warnings), but the items
below need fixing:

### High priority

1. **`youtube.py` misses `real`-style `upload.txt` sources and `Sources (checked ...):` formatting.**
   - `engine/tools/youtube.py` (`metadata()`, lines 146–152) splits `Description:` on `"\nFacts"` and only extracts URLs
     wrapped in parentheses (`re.findall(r"\((https?://[^)\s]+)\)", text)`).
   - `make.py new` (`UPLOAD_TEMPLATE`) and `real` Shorts (e.g. `shorts/kettle-off/upload.txt`) write `Sources (checked ...):`
     with plain `- Publisher, Title: https://...` lines. `preflight.py` checks `https?://` so it passes, while `youtube.py`
     leaves the `Sources` block inside `body` and extracts `links = []`.
   - **Fix:** Update `metadata()` in `engine/tools/youtube.py` to support both formats cleanly (split on `\nSources` or
     `\nFacts`, and extract plain `https?://\S+` URLs when parenthesised links aren't used).

2. **`make.py new` and recent Shorts drifted away from the free local `L3000` TTS setup.**
   - `engine/tools/make.py` (`REAL_TEMPLATE`, lines 67–83) still scaffolds `"tts": "comfy"`, `"voice": "Narrator"`, and
     `"voice_design"`.
   - `engine/tools/tts.py` (`synth_comfy_take()`, line 238) still calls `"class_type": "Qwen3TTSMLX"`, which is the
     macOS MLX ComfyUI node.
   - Recent Shorts (`kettle-off`, `rates-dial`, `print-money`) have `"voice": "Puck"` with no `"tts"` key, which causes
     `tts.py` (lines 254–273) to silently fall back to paid OpenRouter Gemini TTS (`google/gemini-3.8-flash-tts`).
   - **Fix:** Update `REAL_TEMPLATE` in `engine/tools/make.py` to default to `"tts": "clone", "voice_ref": "L3000"` (or
     confirm with the owner whether `Puck` via OpenRouter was intentional for those three Shorts), and add a `WARN` in
     `engine/tools/preflight.py` if a `real`-style `short.json` omits `"tts"` and falls back to paid OpenRouter TTS.

### Medium priority

3. **Don't waste a 6–20 min render when `check` or `layout` fails.**
   - `engine/tools/make.py` (lines 196–205) uses unchecked `subprocess.run(...)` for `check` and `layout`, so `make.py`
     proceeds into `render` even when `check.txt` or `layout.txt` has a `FAIL`.
   - **Fix:** Have `make.py` stop before `render` on `check` / `layout` `FAIL` unless `--force` is passed.

4. **`check.py` `dead_gaps()` is blind on `real`-style Shorts.**
   - `engine/tools/check.py` (`dead_gaps()`, lines 19–25) reads `facts["board"]["start"]` and `facts["moves"]`.
   - In `engine/tools/events.js` (lines 15–17), `SCN.cam` is empty in `real` style (`RL.scenes` holds the cameras), so
     `facts["moves"]` is always `[]` and hook gaps before `RL.scenes[1]` are skipped.
   - **Fix:** Export `RL.scenes` start/transition times in `events.js` (or treat scene transitions as camera moves) so
     `dead_gaps()` works accurately for `real` Shorts.

5. **Avoid the throwaway 7th WebGL shader compile in `render.js`.**
   - `engine/tools/render.js` (lines 61–64) launches a `64px` probe Chrome page (`openStage(shortDir, 64)`) just to read
     `window.DURATION`, compiling the full WebGL2 shader on D3D11 and discarding it before spawning up to 6 worker pages.
   - **Fix:** Read `duration` from `audio/events.json` when present (falling back to the probe page only if missing).

6. **Windows / RTX 5080 ergonomics & log cleanup.**
   - **`.gitignore`:** Add `.venv/` to `.gitignore` (currently untracked in `git status`, risking accidental staging).
   - **`snap.js`:** `engine/tools/snap.js` (line 33) calls `spawnSync('python', ...)` instead of preferring
     `.venv\Scripts\python.exe` on Windows when `.venv` isn't activated.
   - **`browser.js`:** Serve `204` or an empty response for `/favicon.ico` in `engine/tools/browser.js` to eliminate the
     7 `[page] Failed to load resource: ... 404` lines per render in `render.log`.
   - **Stale Mac references:** Update `engine/tools/comfy.py` (line 29 error message still mentions `~/ai/comfy --force-fp16`,
     which makes ACE-Step silent on CUDA), `make.py` `review()` prompt (line 135 still says `"evidence-board explainer"`),
     and Windows equivalents in `.claude/skills/trend-short/SKILL.md` (`source env.sh`, `ps -ax`, `pgrep`, `--force-fp16`).

## 9. Visual & viral-quality recommendations from Gemini (5 Dec 2026)

*Recommendations from Gemini based on reviewing `docs/replicas/jet-spiral/reference-sheet.jpg`,
`shorts/{plug-holes,lighter-flick,kettle-off,noise-cancel,rates-dial,print-money}/out/sheet.jpg`, and
`engine/web/js/real.js`.*

### Engine & tooling changes to implement

1. **Caption contrast & readability (`engine/web/js/real.js`, `rlCaption()`, lines 559–575):**
   - Upcoming words currently render at `globalAlpha = 0.25 + 0.75 * a`, making unspoken words look washed-out grey on
     busy/bright frames.
   - **Fix:** Raise the baseline unspoken alpha (e.g. `0.85` instead of `0.25`) and add a subtle dark `strokeText`
     outline behind `fillText` so captions stay crisp over any background.

2. **Faster `kinetic()` settle & fewer repetitive headers (`engine/web/js/real.js`, `kinetic()`, lines 486–502):**
   - `kinetic()` uses `stagger = 0.035` s per character, which gets caught mid-clipping in draft snaps (`TWO ME_`,
     `SEE THE HOLE_`, `PURE FRICTI_`) and forces a big underlined banner at `y = 300` on almost every scene.
   - **Fix:** Tighten default `stagger` to `~0.02` s so headlines settle cleanly, and update `.claude/skills/js-video-style/SKILL.md`
     so `kinetic()` headlines are used on **3–4 anchor beats** (hook, reveal, myth-bust, payoff) rather than every scene—letting
     pure 3D motion + `pin3()` / `counter()` / `ring()` carry the middle scenes.

3. **Typography variety (`engine/web/assets/fonts.css` + `real.js`):**
   - `fonts.css` already preloads `DM Serif Display`, `Bebas Neue`, `Archivo Black`, `Special Elite`, etc., but `real.js`
     defaults almost everything to `Inter`.
   - **Fix:** Support clean font pairing in kits/skills (e.g., condensed/technical display for `kinetic()` / `counter()` /
     `ring()` HUD labels, `Inter` for `rlCaption()`).

### Creative & skill rules to enforce in `js-video-style` / `trend-short`

4. **Topic filter — play to SDF strengths (no organic food or abstract pipe metaphors):**
   - Hard-surface, mechanical, optical, and cutaway subjects (`jet-spiral`, `plug-holes`, `lighter-flick`) look photoreal
     and tactile. Organic shapes (`print-money` bread loaves) and abstract metaphors (`rates-dial` coins in a glass pipe)
     read as plastic CGI toys.
   - Reject topics that lack a real, recognizable physical/mechanical hero object.

5. **No empty studio voids or infinite grid floors:**
   - Ground every Short in a real physical environment (kitchen tile + counter like `kettle-off`, drywall + outlet like
     `plug-holes`, tarmac/hangar concrete like `jet-spiral`)—even if blurred by shallow DOF.

6. **Scroll-stopping Hook (0.0–1.5 s) & mid-film mood shifts:**
   - Frame 1 must be a tight macro/unusual angle with one highlighted visual anomaly (`ring()`, glow, cutaway, or active
     motion) before a word is finished.
   - Include at least **1–2 deliberate lighting/color-grade shifts** (e.g., red warning key in `jet-spiral`, sepia `1904`
     flashback + cool industrial blue in `plug-holes`) so the middle 15 s doesn't feel visually flat.
