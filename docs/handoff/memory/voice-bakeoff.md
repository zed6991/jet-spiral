---
name: voice-bakeoff
description: 15 Nov 2026 bake-off to make narration sound less AI; cloned real LibriVox readers on 4 local models; awaiting owner's pick
metadata:
  type: project
---

15 Nov 2026: owner said the narration voice itself (timbre) sounds AI. Chose: bake-off of local models, cloning a licensed/open reference (not their own voice).

- References: Hi-Fi TTS dataset (LibriVox readers, CC BY 4.0, 44.1 kHz) in `~/ai/voice-refs/refs/` (m1 = speaker 9017, m2 = 6097, f1 = 92; .txt = transcript). Credit the dataset in upload.txt if a clone is adopted.
- Models run through mlx-audio in `~/ai/tts-venv` (`~/ai/voice-refs/bake.sh <label> <model> <ref>`): Qwen3-TTS Base clone, Chatterbox (`mlx-community/chatterbox-fp16`), VoxCPM2 (`mlx-community/VoxCPM2-bf16`, 48 kHz), CSM (`mlx-community/csm-1b`). 10-25 s per 20 s clip.
- Excluded for non-commercial licences: Higgs Audio v3 (`bosonai/higgs-tts-3-4b`), OmniVoice (CC BY-NC).
- Clips + player page: `shorts/_voice-auditions/bakeoff/index.html`. Chatterbox and CSM sometimes garble the first words (re-roll the seed; keep the whisper take check).
- Owner liked **Chatterbox** but wanted different voices: 17 more readers added (Hi-Fi TTS `s*`, LibriTTS-R dev-clean `L*`, CC BY 4.0), 20 in all on `bakeoff/chatterbox.html`, lettered A-T (`bakeoff/voices.json` maps letter -> ref id). The seed barely changes Chatterbox output.
- Owner disliked the 20 ("need something more real"); only **Q (Hi-Fi TTS speaker 8051, female) was close**. Found the mlx-audio CLI ran Chatterbox at exaggeration 0.1 (flat; upstream default 0.5), so round 3 = 10 takes of Q on `bakeoff/q.html` (exaggeration 0.5/0.7, cfg_weight 0.3, livelier ref `refs/Q3.wav`, Chatterbox Turbo, VoxCPM2, Qwen) via `~/ai/voice-refs/q.py` (calls model.generate directly). Chatterbox only uses the first 6-10 s of the reference. Fallbacks if still not real enough: owner's own/a friend's recording as reference, or a paid cloud voice.
- Owner then asked for **American-accent male, 5-second examples**: 18 male readers (f0 < 145 Hz; mostly LibriTTS-R dev-clean, accents not verified) on `bakeoff/male.html`, numbered 1-18 (`bakeoff/male-voices.json`), Chatterbox exaggeration 0.5 via `~/ai/voice-refs/am.py`. Keep audition clips short (~5 s).
- **Decision (15 Nov): owner picked voice 16 = `L3000` (LibriTTS-R speaker 3000, male).** Wired in as `"tts": "clone", "voice_ref": "L3000"` (`engine/tools/tts.py` synth_clone + `tts_clone_worker.py`: Chatterbox, chunked, best of n takes per chunk, exaggeration 0.5). Uncommitted. `make.py new` still scaffolds the old Qwen voice. Credit LibriTTS-R (CC BY 4.0) in upload.txt.
- **In progress: `shorts/titanic-eaten`** ("The Titanic Is Being Eaten", kit `engine/web/js/rl-titanic.js`, brief not yet written). Done: script, voice 16 narration (36.4 s), words.json (first 3 words hand-patched: do NOT re-run align), kit + scenes, 3 rounds of draft stills. Left: music/sfx (own ComfyUI on 8189), `make.py shorts/titanic-eaten events sfx mix check layout snaps render qc` with UPSCALE=1440, upload.txt + sources, brief, upload private + scheduled 3 Dec 14:00Z (owner approved). Known nits: bacteria still read a bit like candy pills; floating chunks in the decay time-lapse; hook a little dark.
