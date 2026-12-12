# Resume here (paused by the owner late on 8 Dec 2026)

Approved by the owner on 8 Dec: ComfyUI for music/SFX and scheduling when finished, for usb-holes, windshield-dots, charger-lump and can-dome.
The owner also asked to pause after the windshield video: check before starting charger-lump or can-dome.

1. **usb-holes**: done. Uploaded as nUC6BiCDfRk, private, scheduled for 2026-12-11T14:00:00Z.
2. **windshield-dots**: script, voice, kit (`rl-windshield.js`), music, SFX and mix done; 0 FAIL. NOT rendered.
   - Optional fixes first: "HOTTER" label sits under the Shorts buttons at 19.3-19.9 s (move it left, scene `heat`); quiet gap 32.15-35.01 s (add a sound in scene `end`, then re-run events + mix + check).
   - The last edits (no gold glow on the dots, less dust on the bonnet) have not been seen in a still yet: snap 0.1, 2.2, 25.4 and 26.9 first.
   - Then `UPSCALE=1440 READY_TIMEOUT=1800000 python engine/tools/make.py shorts/windshield-dots render qc` (about 12-15 min), check frames, upload for 2026-12-12T14:00:00Z.
3. **charger-lump** (13 Dec) and **can-dome** (14 Dec): not started. Sources in `2026-12-08-next-five.md`.

ComfyUI note: on 8 Dec it was running with its output folder set to another project (`winter_greenhouse\ai\out`). Read `--output-directory`
from `/system_stats`, set `COMFY_OUT` to it, and delete only our own `audio/oneshot/<slug>_*` files afterwards.
Already scheduled: tape-wiggle (9 Dec), lights-door (10 Dec), usb-holes (11 Dec), octopus-colour (12 Dec, LYRRlB4dM-g, added 9 Dec).
**12 Dec is now taken by octopus-colour:** windshield-dots, charger-lump and can-dome each move back a day (13, 14, 15 Dec) unless the owner says otherwise.

## Update 12 Dec 2026: can-dome started, windshield-dots left alone

- **windshield-dots:** the owner said not to fix it. Still unrendered, exactly as it was on 8 Dec.
- **can-dome** (kit `rl-can.js`): script, voice (34.2 s), timings, scenes, upload.txt and draft stills done. Layout 0 FAIL.
  The owner asked for no GPU work while another render was running, so these are still to do:
  1. Start ComfyUI (see the output-folder note above), then `make.py shorts/can-dome music events sfx mix check`. Stop ComfyUI afterwards.
  2. `UPSCALE=1440 READY_TIMEOUT=1800000 python engine/tools/make.py shorts/can-dome render qc`, then look at frames from the MP4.
  3. Upload only when the owner asks.
- **Drafts without the GPU:** `ANGLE=swiftshader CHROME_PROFILE=0 SPP=3 W=270 node engine/tools/snap.js shorts/<slug> <times>` takes about 5 s a still
  on the CPU. `CUDA_VISIBLE_DEVICES=-1` does the same for the voice (about 10 min).
- **GitHub:** https://github.com/zed6991/jet-spiral (public) gets clean snapshots without the old commit history, which holds private emails.

## can-dome finished (12 Dec 2026, evening)
Rendered: `shorts/can-dome/out/can-dome.mp4` and `can-dome_1440.mp4` (36.4 s, 60 fps). check, layout and qc: 0 FAIL. Not uploaded or scheduled.
First word "See" was timed by hand from the waveform (0.19-0.43 s); re-running `align` will undo that.
Next topics: pitches in `2026-12-12-viral-research.md`, waiting for the owner's pick.
