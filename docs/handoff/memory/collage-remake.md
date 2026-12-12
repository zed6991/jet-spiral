---
name: collage-remake
description: 26-27 Oct 2026 remake of the 5 voxel Shorts in a new cut-out collage style; owner disliked voxel visuals; paused mid-way
metadata:
  type: project
---
26 Oct 2026: owner watched the 5 voxel Shorts (brain-freeze, elevator-snap, spicy-lie, knuckle-crack, toilet-siphon), "didn't like the visuals", had me DELETE the 5 YouTube uploads (done; youtube.py now has a `delete` command) and redo them as "cutout collage style motion graphics".

Built: engine/web/collage.html + js/collage.js (photo cut-outs with sticker border/halftone/duo, torn paper, ransom letters, label tape, marker doodles, 12 fps boil) and kits js/cl-{freeze,lift,spicy,knuckle,toilet}.js. Cut-outs: engine/tools/cutout.py (Qwen-Image 2.1 turbo + BiRefNet in ComfyUI, ~2 min each) from short.json "cutouts"; PD prints in shorts/<n>/pd via "prints". Narration + music reused. DRAFT=1 snaps use placeholders for missing cut-outs.

Status when owner paused (went to sleep): brain-freeze/elevator/spicy rendered (brain-freeze needs re-render for later tweaks); knuckle has 1/11 cut-outs, toilet 0/8; their sfx not regenerated. Resume: start ComfyUI, `python engine/tools/cutout.py shorts/<n>` then `make.py shorts/<n> events sfx mix check render`. Not uploaded; owner reviews first. Nothing committed.
Related: [[channel-performance]], [[shorts-style-preferences]]
