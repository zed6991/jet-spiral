---
name: channel-performance
description: Exhibit This! Shorts views as of 2026-10-05 - true-story case-file shorts beat how-it-works explainers
metadata:
  node_type: memory
  type: project
  originSessionId: 95111ada-8f61-44b9-8ad1-f1fbca7e746e
  modified: 2026-10-05T07:00:36.727Z
---

YouTube channel "Exhibit This!" Shorts views on 2026-10-05 (from the user's Studio screenshot): AI agent broke into a
government website 737, printer heist 327, text-message journey 291, Roman telescope 216, traffic light 31,
noise-cancelling 24, hotel doors 19, seatbelt 4 (published that day).

**Why:** The evidence-board "case file" true stories (recent tech/crime news with an ironic twist) clearly outperform
the everyday how-it-works series so far.

**How to apply:** When asked what to make next, favour fresh real stories in the case-file style; check sources twice.
On 2026-10-05 made shorts/sandbox-escape (OpenAI agent escaping its sandbox via DNS) as a sequel to the top video,
with fully local audio (see [[local-comfyui-audio]]). Related: [[shorts-topic-taste]], [[shorts-style-preferences]].

2026-10-11: made shorts/fake-tip in ~/one-shot-video-local (Anthropic agent's fake homicide tip to Philly police, case-file,
46 s, local audio). Evidence-board document/clipping cards fit ~15 chars per line and 3 lines; email values ~10 chars.

- 11 Oct 2026: uploaded public — kintsugi (A71t1g8MXrY), habit-steps (cOcFYYsGQN4), dyson-5127 (VZ5Z5kD_p0A), procrastinate (TRFDqM61thc), shackleton (s1ZnVcvmy-g, 3:04 so not a Short). Check views later to compare styles. Big renders (>150 MB) need re-encoding before upload (crf 19-24; originals kept as *_master.mp4).
- 11 Oct 2026 analytics pull (engine/tools/yt_insights.py, own token youtube_analytics_token.json; dashboard https://claude.ai/artifact/WbDV4ojUQPziWhaWCaXpia): 96% of views from Shorts, 89% via Shorts feed. Shorts with avg viewed >=65% median 704 views vs 33 below. Best types: true story (median ~400), how-it-works (~218), news roundup; heist mini-series and money batch ~0-3. Audience 85% male, 25-44; US then AU. Only 15 subs (~650 views per sub). Long-form ~26% viewed, negligible.
- 12 Oct 2026 pull: seatbelt 1,833 (now #1; title typo "ow Does..."), dyson-5127 1,187 in 1 day (8-bit pixel style a hit), Siberia plague 1,026. Broken duplicate fake-tip upload (0 s). Channel 9,945 views, 15 subs. Run yt_insights.py from ~/one-shot-video-local/engine/tools with system python3.
- 12 Oct 2026: made shorts/upf-brain (ultra-processed food & brain, pixel style, kit px-upf.js, 51.8 s, local audio). Uploaded public 12 Oct as 8VB3goQ56C0; compare views vs dyson-5127 later.
- 12 Oct 2026: upf-brain was uploaded WITH SILENT MUSIC (ComfyUI had been relaunched without --bf16-unet). Fixed render exists; re-upload is the owner's call. Also made airbag-30ms (pixel, kit px-airbag.js) and smoke-alarm (nutshell; nutshell.js now loads js/ns-<kit>.js via short.json "kit"). Custom sfx kinds must be ones mix.py knows (pin, whoosh, whooshDown, zip, type, stamp, boom, buzz, glitch, rip, vibrate, riser, ...).
- 12 Oct 2026: owner liked smoke-alarm but asked for "profoundly" different visuals; v2 = one continuous powers-of-ten zoom (house > bedroom > alarm > chamber > molecules, rocket back out on the scream), kit ns-smoke2.js (generic nested-portal zoom camera, reusable). v1 kept as out/smoke-alarm_v1.mp4.

**Upload schedule (set 12 Oct 2026):** the user wants daily posts at 9am US Eastern (13:00 UTC while EDT; 14:00 UTC after 1 Nov). Uploads use `PUBLISH_AT=<UTC ISO> python engine/tools/youtube.py shorts/<name>`, which uploads the video private and lets YouTube publish it at that time.
- airbag-30ms: N2yFxghnFWA, goes public 2026-10-12 13:00Z
- smoke-alarm v2: 4vHA8l_KXtY, goes public 2026-10-13 13:00Z
Since 17 Oct 2026 the token has the full `youtube` scope (owner: "I want you to handle full publishing"); `python engine/tools/youtube.py publish shorts/<name> [public|unlisted|private]` changes privacy.
- 16 Oct 2026: made shorts/tattoo-ink in ~/one-shot-video-local ("why tattoos never fade", Zack D. Films-style; owner chose upgraded cinema3d over AI video). Kit engine/web/js/c3-tattoo.js: translucent deforming macrophages (fresnel rim, engulf pods), wet skin cross-section + needle, lymph node, tattooed arm; motionBlur 5 samples renders 50 s in ~40 s. Local audio (Qwen3-TTS, ACE, SA3 sfx). Not uploaded.
- 16 Oct 2026: also made shorts/tattoo-pixel (same tattoo story in the airbag's 8-bit pixel style, kit px-tattoo.js: macrophages as Pac-Man chompers, angry ink "bad guys", STABS counter, CELL #n respawns, HIGH SCORE FOREVER; 31 s; first and last frames match for a seamless replay). User asked for it "aimed for people scrolling through youtube shorts" after the cinema3d version. Not uploaded; compare against dyson/airbag pixel views.
- 17 Oct 2026: uploaded tattoo-pixel PUBLIC immediately (owner asked to publish it first, not scheduled): T5buvoAserM. tattoo-ink (cinema3d) not uploaded.
- 17 Oct 2026: youtube_token.json had expired ("invalid_grant": OAuth app in Testing mode, refresh tokens die after 7 days). `youtube.py login` reuses the old token, so move it aside first, then run login with env.sh sourced. Suggested setting the app to "In production".
- 17 Oct 2026: made shorts/microwave-shake ("Your Microwave Doesn't Cook Food... it shakes it", pixel style, kit px-microwave.js: oven, x-ray magnetron, water-meter foods, H2O sprite with +/- ends flipping in field arrows, spinning grid, thermometer, door mesh blocking the 12 cm wave; 29.7 s, 85 words, local audio). Uploaded r_RtkRs7gXQ, made PUBLIC 17 Oct on the owner's say-so.
- 17 Oct 2026: OAuth app is still in Testing (7-day tokens). 'Publish app' is greyed out until Branding has app name, support email, homepage URL and privacy policy URL; owner hasn't chosen how to host those pages yet.
- 17 Oct 2026: made + scheduled 10 how-it-works Shorts in mixed styles (owner chose "mix of styles" to compare). Kits px-popcorn, sc-tappay, cr-onion, ns-soap, px-qr, sc-gps, cr-lock, ns-touch, cr-fridge, ns-ears. Daily at 13:00Z: popcorn-bomb 18 Oct (cD1e5XOVmGA), tap-to-pay 19 (wttbjVW8-oI), onion-tears 20 (dCb8mbU1K3k), soap-germs 21 (V1Bw9Xe4yGg), qr-damage 22 (yDoxGX_mec0), gps-listen 23 (gTcdS0CiJ9w), key-code 24 (ijb_j3dAkGI), touch-glove 25 (IorYPyGWI8c), fridge-heat 26 (DvCClYYYSOw), ear-pop 27 (Cop5GJ-fCQY). Compare views by style (pixel / screen / craft / nutshell).
- Gotchas from that batch: make.py voice skips if a take exists (use --force to re-voice); copying sfx prompts from smoke-alarm brings its alarm-beep "buzz"; "drops []" alone is not a silent score, check volumedetect; other sessions' YuE2 jobs share the ComfyUI queue and made ACE take ~8 min per track.

- 24 Oct 2026: uploaded phone-cold (voxel style) as 0JQ2FJ3Es_0, made PUBLIC immediately on 24 Oct at the owner's request (29 Oct slot freed). Before scheduling, list every shorts/*/out/youtube.json publishAt: other sessions book slots too (freezer-hack holds 28 Oct; ear-pop and tap-to-pay-edit share 27 Oct). `youtube.py schedule shorts/<name> <UTC ISO>` moves a slot.
- 24 Oct 2026: made 10 more voxel Shorts aimed at mass reach (owner: "10 shorts that can reach 10M views", chose my slate, upgraded voxel, schedule daily): black-hole, mantis-punch, earth-tunnel, lightning-man, cat-landing, hiccup-68, plane-windows, tickle-self, salty-ocean, wrinkly-fingers (kits vx-<first word>.js, all rendered + upload.txt with sources). Re-signed in 24 Oct (I ran `youtube.py login` in background; browser opened, owner approved) and all 10 uploaded private + scheduled: 29/30/31 Oct 13:00Z, then 1-7 Nov 14:00Z in that order (black-hole B3UE3LSi2Vw ... wrinkly-fingers KOKpyLAKdXY; ids in each out/youtube.json). Token will expire again ~31 Oct. Check their views after a week to see if voxel mass-reach topics beat earlier how-it-works.
- 24 Oct 2026: fixed the 27 Oct double booking by moving tap-to-pay-edit to 28 Oct 22:00Z (6pm ET); ear-pop stays 27 Oct 13:00Z, freezer-hack 28 Oct 13:00Z.
- 26 Oct 2026 views (Data API via youtube_token.json; analytics token expired): phone-cold (voxel) 1,317 in 3 days, popcorn (pixel) 1,315, airbag 1,254, dyson 1,254, key-code (craft) 1,135; gps/qr/touch/tap-to-pay under 100. Voxel + pixel lead.
- 26 Oct 2026: owner asked for "the next 5 videos" (autonomous). Made 5 voxel Shorts in ~/one-shot-video-local, all rendered with local audio + upload.txt, uploaded 26 Oct as private, scheduled 13-17 Nov 14:00Z in this order (next free slot is 18 Nov): brain-freeze (kit vx-freeze.js), elevator-snap (vx-lift.js, Otis 1854), spicy-lie (vx-spicy.js), knuckle-crack (vx-knuckle.js, Unger: Ig Nobel says 60+ yrs, his 1998 letter 50), toilet-siphon (vx-toilet.js, cutaway with water cells sorted so level = instance count).
- Voxel camera lesson: vertical 9:16 at fov 36 shows only ~0.33 x distance across, so a subject W units wide needs distance ~3W. First drafts of every kit were far too close; check W=540 snaps of all scenes before rendering.
