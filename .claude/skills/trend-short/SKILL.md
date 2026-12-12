---
name: trend-short
description: Fully automatic trending-curiosity Short. Finds what people are curious about today (Google Trends, Wikipedia most-viewed, Reddit ELI5/TIL), turns the best one into a "how/why does that work" angle, writes a detailed brief, builds the video in the house `real` style with local audio, quality-checks it, and uploads it private + scheduled in the next free 14:00Z slot. Use when the owner says /trend-short, "make a trending video", "what's trending, make a Short", or similar. Optional args: a count (e.g. "3") or a topic hint to bias the pick.
---

# /trend-short: trending curiosity → finished, scheduled Short

The owner chose (8 Nov 2026): **fully automatic, run on demand, trending *curiosity* (not hard news)**.
So: no approval stops. Pick, brief, build, check, upload, schedule, then report. The quality gates below replace the human
review, so never skip them. Follow `CLAUDE.md` (house style `real`, narration recipe, gotchas) for everything not covered here.

Args: a number N = make N Shorts (one brief each, next N free slots, different topics); any other text = a hint to bias the pick.

## 0. Preflight (1 min)
- `source env.sh`. Note today's date; every date you write is absolute.
- `curl -s localhost:8188/queue` and `ps -ax | grep main.py`: port 8188 belongs to other sessions, never kill it. Music needs
  `--bf16-unet`, so start your own instance (step 6) and stop only that pid at the end.
- Never print `client_secret.json` / `youtube_token.json`. Don't touch `~/one-shot-video`.

## 1. Gather
`python engine/tools/curiosity.py` → digest on stdout + `shorts/_briefs/<date>-candidates.json`
(Google Trends for US/GB/AU/IN/BR, Wikipedia top articles yesterday, Reddit top-of-week in ELI5/TIL/askscience/...,
every title already made, the next free slots, blocked topics). Reddit is rate-limited; partial sources are fine.
Optionally add 2-3 `WebSearch` (standard) queries like "viral science question <month year>" if the digest is thin.

## 2. Turn trends into curiosity angles (shortlist 8)
A trend is rarely the video. The video is the *question hiding inside it* that a 12-year-old would ask:
- "EU gas prices surge, storage at a 14-year low" → "Where does Europe actually keep its gas?" (salt caverns, 1 km down)
- "NRL World Cup final" → "Why is a rugby ball that shape?" · "Sao Paulo GP rain" → "How do F1 tyres clear 85 L of water a second?"
- ELI5 "why do people with fevers feel cold?" → use as-is if it has a visual mechanism.

Hard rules (drop the candidate if any fail):
- It must explain a **physical / visual mechanism** the raymarcher can show (objects, materials, light, flow, cut-aways,
  scale, motion). Abstract politics/finance/celebrity with nothing to build = drop.
- **Shelf life ≥ 5 days**: it publishes in the next free slot (often 1-2 weeks out). The hook may cite the trend
  ("After last week's ...", with the date on screen) but the explanation must stay true and interesting without it.
- Not already made: compare against `already_made` by meaning, not just words (e.g. fridge-heat already covers fridges).
- Nothing in `blocked`; no partisan politics (midterms etc. were skipped before as polarising); no depicting real living
  people; no tragedies with named victims; no medical advice.

## 3. Verify the top 3
For each, `WebSearch` to confirm (a) why it is trending now (date + outlet) and (b) the core science from **2+ reputable
sources** (university, agency, encyclopedia, major outlet). Write down exact figures with units. If a fact can't be sourced
twice, cut it from the script. Hedges in sources (likely, estimated, about) must survive into the script.

## 4. Score and pick (0-5 each; tie-break = visual payoff)
| Criterion | What a 5 looks like |
|---|---|
| Hook | One spoken line + first frame that stops a scroll: a surprising claim or a "wait, why?" question |
| Trend tie | Clearly in today's data (traffic, top-ranked post) and explainable as "you've seen X everywhere" |
| Visual payoff | A hero shot only a 3D render can give (cut-away, slow-mo, x-ray, scale jump, light doing something) |
| 35 s junior fit | Fully explained in 85-106 words, one idea per sentence, no jargon |
| Shelf life | Still true and interesting 2 weeks from now |
| Audience fit | Channel is 85% male 25-44, US then AU; true-story twists and "you've been wrong about X" do best |

Channel data says: Shorts with **≥ 65% average viewed** get a median 704 views vs 33 below, so retention beats everything.
News-as-news underperformed (51 views); curiosity Shorts plateau ~1,250. Pick the highest total; note the runners-up in the brief.

## 5. Write the brief: `shorts/_briefs/<date>-<slug>.md`
This is the hand-off prompt for the build. Be concrete enough that a fresh session could build it without asking anything:
1. **Topic & why now**: the trend, its date, traffic/rank, and the curiosity angle. Runners-up (2) with scores.
2. **Title** (≤ 60 chars, curiosity gap, one emoji, ends `#shorts` in upload.txt) + 2 alternates.
3. **Retention design**:
   - 0-1.5 s: hook line + hero visual already moving (no logo, no slow fade-in).
   - Open loop stated in the first 5 s, paid off in the last 5 s.
   - A visual change every 2-4 s (cut, camera move, overlay, sfx), so check.py finds no dead moments.
   - Ending: a warm payoff line that loops back to the opening frame, so the replay is seamless.
4. **Narration**: final script, 85-106 words, tempo 1.0, the CLAUDE.md `direction`. No "this week/today"; dates go on screen.
5. **Scene list**: 6-9 scenes with `at` cue phrases (unique in the script, `#n` for repeats), duration, camera
   (pos/tgt/fov, pulled back ~1.5x for 9:16), what moves, overlays/callouts/stamps, and the sfx moment.
6. **Kit plan** (`engine/web/js/rl-<slug>.js`): objects as SDFs, materials (dielectric `ior/absorb/disp`, `sss`, `film`,
   emissive, `HAS_INTERIOR`/`HAS_VOLUME`), lights, background, accent colour, and which existing kit to start from
   (closest of: ice, diamond, lava, eye, sunset, mirror, quake, swift, dino, giant, milk, egg, apple, ...).
   Plan the **detail pass** for each hero object (CLAUDE.md "Model detail standard"): seams/bolts/ribs, albedo and
   roughness variation, small secondary parts, a textured surface under it. Set `look.fill`/`look.backdrop` for brightness.
7. **Sources** (2+ per fact, URLs) and the on-screen date if the hook cites the trend.
8. **upload.txt draft** (Title, `Category: 27`, description with the facts + numbers, sources, "Rendered entirely in code …
   AI-generated narration.", tags).

## 6. Build (follow CLAUDE.md "Workflow")
- `shorts/<slug>/`: `script.txt`, `short.json` (copy from the newest real-style Short, e.g. `shorts/diamond-fire`; new
  `seed`; `"tts_window": [33, 40]`; `tts_takes` 4), `upload.txt`, kit file.
- Start own ComfyUI for voice + music + sfx:
  `~/ai/comfy --port 8189 --gpu-only --force-fp16 --bf16-unet` (run in background), then `export COMFY_URL=http://127.0.0.1:8189`.
  Don't run TTS while a render is running (5x slower).
- `python engine/tools/make.py shorts/<slug> voice vo align`, then check the last words in words.json
  (`ALIGN_MODEL=small.en` if stable-ts collapsed words; zero-length first word → patch words.json).
- `UPSCALE=1440 python engine/tools/make.py shorts/<slug>` (preflight, music, events, sfx, mix, check, layout, snaps, render, qc;
  also writes the 1440p master that `youtube.py` uploads). Volumedetect the score
  (silent music happened before when `--bf16-unet` was missing).

## 7. Quality gates (these are the owner's review)
1. **Drafts before the full render**: `W=540 node engine/tools/snap.js shorts/<slug> <one time per scene>` and *look* at
   `out/sheet.jpg` (Read the image). Fix: subject cropped or too small, titles over the subject, black metal, white-chrome
   film, blown highlights, unreadable text on bright areas (add `RLKIT.under` scrims), empty frames. Re-snap until clean.
   Also take one close-up of each hero object at `W=1080`: if it looks like a smooth toy, add detail (CLAUDE.md "Model detail standard").
2. `out/preflight.txt`, `out/check.txt`, `out/layout.txt` and `out/qc.txt`: **0 FAIL** (`youtube.py` refuses to upload otherwise); mean brightness 70+ in `qc.txt`. Fix dead moments (add camera moves/sfx) and caption warnings where possible.
3. After the render: look at 4+ frames from the final MP4 (ffmpeg `-ss`), confirm duration 30-45 s, 1080x1920 at 60 fps,
   loudness about -14 LUFS, and that the music track is not silent.
4. Fact check the final script against the brief's sources one last time.
If a gate still fails after 2 fix rounds: upload **private and unscheduled** (no `PUBLISH_AT`), and say exactly why in the
report instead of scheduling.

## 8. Upload + schedule
- Re-run `python engine/tools/curiosity.py` (or read every `shorts/*/out/youtube.json` publishAt) right before uploading,
  because other sessions book slots too. Take the first free date at 14:00Z.
- `PUBLISH_AT=<YYYY-MM-DD>T14:00:00Z python engine/tools/youtube.py shorts/<slug>`. If the token has expired (`invalid_grant`), stop
  and tell the owner to run `! python engine/tools/youtube.py login` (move the old token aside first).
- Stop your ComfyUI: kill the pid from `pgrep -f "port 8189"` only.

## 9. Report + memory
- Reply with: title, link, publish date, the trend it came from (with date), the one-line angle, runners-up, any gate that
  needed fixes, and the brief path.
- Append a dated line to the `real-style` memory (kit, video id, slot, gotchas learned) and update the "next free slot" in MEMORY.md.
- Leave changes uncommitted unless the owner asks.
