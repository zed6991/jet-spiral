---
name: render-quality-upgrades
description: "30 Oct 2026 smoothness + voice upgrades in ~/one-shot-video-local (short.json fps 60, tts_takes best-of-N, voice_fx hq)"
metadata:
  node_type: memory
  type: project
  originSessionId: ec572bfb-cdf7-4fe2-890c-9a92de8cb7de
  modified: 2026-10-30T07:51:54.778Z
---

30 Oct 2026, owner asked to "improve the video quality and smoothness including voice" and chose: 60 fps + motion blur, tuned local voice.

- `short.json "fps": 60` (render.js reads it, env FPS overrides; browser.js passes &fps= so core.js FPS and the motion-blur shutter follow). Used with `"motionBlur": {"samples": 4, "shutter": 0.75}`.
- `"tts_takes": 3` (tts.py, comfy backend): makes seeds tts_seed..+2, transcribes each with stable-ts base.en, keeps the best word accuracy minus long pauses; ties go to the shortest take (a tie once picked a slow 47 s take over 39 s). Others kept as takes/Narrator_s<seed>.wav. `tts_temperature` 0.8.
- `"voice_fx": "hq"` (mix.py VO_HQ): mud cut, de-esser, two compressors, aexciter to rebuild air above 12 kHz (Qwen3-TTS is 24 kHz). ~+2.6 dB above 11 kHz.
- Mixes of the batch: narration min 6.5 dB over bed, -14 LUFS.

**Before recommending a style, read [[collage-remake]]**: on 26 Oct the owner rejected voxel visuals; on 30 Oct I recommended voxel anyway (missed that note) and they picked it. Batch made: ice-slippery, baby-memory, goosebumps, stomach-growl, turkey-sleep (kits vx-ice/baby/goosebumps/stomach/turkey).
Related: [[channel-performance]], [[local-comfyui-audio]]

Status 30 Oct: all 5 rendered (60 fps, 30-39 s, upload.txt written, sources checked). NOT uploaded: owner chose to watch first. If approved, schedule 18-22 Nov 14:00Z (turkey-sleep last, Thanksgiving week). Nothing committed.
