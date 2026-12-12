---
name: mograph-world-news
description: User wants "wow" motion-graphics Shorts on real-world trending news; mograph WebGL style built for it 2026-10-05
metadata:
  type: feedback
---

On 2026-10-05 the user asked for a brand-new, state-of-the-art JS/headless-Chrome video. They steered it mid-task: "dynamic
motion graphics that shows what an incredible motion designer you are", "real world news that most people would be interested
in, not about planets", "an explainer on what's going on around the world", longer than 30 s is fine.

**Why:** They want showcase-quality motion design, and mass-interest news topics rather than niche science.

**How to apply:** For news explainers, use the `mograph` style (engine/web/js/mograph.js + a kit like mg-world.js; example
shorts/world-right-now). Pick topics from this week's top world headlines (check facts and put sources in upload.txt). Run
snaps at W=1080 to check geography (lanes must run through water). Narration words in words.json include the 0.15 s VO_OFFSET.
For "how X works" Shorts, [[shorts-style-preferences]] (kinetic) still applies.

Kits are now chosen per Short with short.json "kit" (js/mg-<kit>.js, default world). 2026-10-05: single-story
breaking-news explainer shorts/flydubai-1073 (kit mg-fz.js, 69 s, measured pace per the user: "not too fast, people should
actually understand"). Keep shake/zoom blur brief on text-heavy frames, and attribute contested claims on screen.

2026-10-08: shorts/siberia-plague (kit mg-plague.js, 87 s, news then history then risk) in ~/one-shot-video-local. Lessons:
core.js hash() truncates to int (wrap it for float seeds); the kit "detail" patch blanks highlights inside its box
unless detail.hi names the countries; close-ups of inland places need a drawn overlay (e.g. Lake Baikal) to read as a map.
