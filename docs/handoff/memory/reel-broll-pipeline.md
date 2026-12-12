---
name: reel-broll-pipeline
description: "Automated YouTube b-roll editing (reel style + broll.py) built Oct 2026; user's clip-length rules and first video agent-loop"
metadata:
  node_type: memory
  type: project
  originSessionId: dd51e610-4692-49a0-bb3b-9f1d709cac26
  modified: 2026-10-15T13:05:00.680Z
---

On 2026-10-16 the user asked for fully automated edited videos built from YouTube clips ("maybe 2 seconds or so").
Built in ~/one-shot-video-local: `engine/tools/broll.py` (make.py step `broll`) + `reel` style (`engine/web/js/reel.js`,
kits `rl-<kit>.js`). Documented in engine/STYLES.md "reel". First video: shorts/agent-loop ("What does an AI agent
actually do?", 52 s, 30 clips, kit rl-agent.js), out/agent-loop.mp4, credits in sources.txt. Not uploaded.

Rules agreed with the user: there is no "safe" length; use clips of about 1.5-3 s with the original audio muted, one clip
per source video, avoid films / music videos / sports / TV networks. Queries naming "stock footage / 4k b roll" mostly
find free-to-use uploads.

**Why:** User wants high-quality automated edits from real footage, not only code-drawn styles.
**How to apply:** Reuse broll.py for footage-based Shorts. The local vision model misses watermarks and gives every
candidate 9/10. Always look at out/broll_sheet.jpg, and re-pick bad clips with `--force` (it excludes the old source).
Cue words that appear twice need `#2`. ACE music is often flat: use `structure` tags + `loop_intro`/`drop_at`.
Related: [[channel-performance]], [[shorts-style-preferences]], [[local-comfyui-audio]].
