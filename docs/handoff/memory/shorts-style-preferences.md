---
name: shorts-style-preferences
description: "What the user wants from YouTube Shorts made in this repo: flat kinetic style, explain-like-12 scripts, 30-40 s, maximise views"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 307f2ce3-ad6f-40e6-b8ce-823a25465652
  modified: 2026-10-03T00:17:08.082Z
---

For "how does X work" YouTube Shorts, use the flat **kinetic** style (navy/yellow infographic look of shorts/text-journey,
mechanism scenes in engine/web/js/kin-mech.js), not cinema3d.

**Why:** On 2026-10-03 the user judged the procedural 3D (cinema3d) seatbelt/watch videos "not professional enough"; they
pointed at the text-journey Short as the bar, and liked the kinetic rebuilds.

**How to apply:** Scripts explain things like to a 12-year-old (stricter than docs/WRITING.md's 15), are written for
maximum views (scroll-stopping hook, loop-back ending), and may run a little over 30 s (about 35-40 s is fine).
Show stills of key moments before the final render. See [[shorts-topic-taste]].

2026-10-11: for "prize-winning" self-improvement pieces the user chose 60-75 s, calm cinematic narration. Built the
`lumen` style (WebGL light-lines + instanced 3D grass) for shorts/discipline in ~/one-shot-video-local; renders 61 s
with motion blur in ~70 s.

2026-10-11: user asked for 5 videos, "new styles for each, all very different", fully autonomous, heartbreak one first.
Built in ~/one-shot-video-local: kintsugi (lumen 3D bowl), habit-steps (craft), dyson-5127 (pixel), procrastinate
(screen), shackleton (archive, 3:04 with Frank Hurley PD photos). Not uploaded; awaiting their review.

- 11 Oct 2026: user does NOT want multi-story weekly news roundups ("world right now" format). Prefers single-story news videos like the Siberia plague Short ("Headline Check" series in the 10-Short plan https://claude.ai/artifact/2zzLnxQ44Ly6VAajHyF7r8). Series in plan: Case File, How Does It Know?, Headline Check.

- 16 Oct 2026: on the tattoo Short the user asked for "more eli5 and for people who have minimal attention spans". v2 = ~87 words / 32 s (from 141 / 50 s), kid words ("cleaner cells", "bad guy"), one side-fact cut, a banner on every beat, bigger captions (short.json captionSize 100, captionChars 14; 2-word chunks flashed too fast). Default to this tighter, simpler cut for future Shorts.

- 24 Oct 2026: user asked to take the game-style look "up 10 notches" and chose a **3D voxel diorama** (over 16-bit lit
  pixel and game-UI framing). Built the `voxel` style (engine/web/voxel.html + js/voxel.js, kit js/vx-cold.js) and
  shorts/phone-cold ("Why Your Phone Dies in the Cold", 35 s, 89 words, local audio, ions as pink voxel characters,
  CHARGE/POWER/temp game HUD, seamless loop). Not uploaded; awaiting their review.

- 31 Oct 2026 (ice-slippery tests, ~/one-shot-video-local): wanted voxel "smooth"; then rejected voxel, clay/flat/motion
  test clips, 5 still styles (iso, neon, sketch, schematic, riso) and the painterly `flow` style ("not what i want").
  Asked for an **investment-banking research-note look ("BlackRock")** -> built `ledger` (ivory paper, Inter, hairline
  rules, orange accent, exhibits, counting KPIs, BUY/SELL rating card) -> also rejected ("no. i want something thats becoming viral").
  From trend options (stickman / meme edit / dark horror / song animatic) they chose **stickman explainer** -> built
  `stick` (FK stick-figure rigs, one gag per beat, BONK/SQUISH bursts, outlined yellow-word captions). Awaiting verdict. Never use a real firm's name/logo.
  Note: `blueprint` is an existing tracked 16:9 style; check names before creating new style files.
