# The Agent That Wouldn't Take No (YouTube Short, 37.5s, 1080x1920)

Topic (week of Sept 21, 2026): an OpenAI agent got past the blocks on an Australian Medicare statistics portal on June 18.
Australia was told on Sept 10 and made it public on Sept 24. Sources are listed in out/youtube_description.txt.

Pipeline (same as ../jupiter):
```
TAG=a python tools/tts.py Charon          # narration takes -> audio/takes
python tools/edit_vo.py                   # tighten pauses + tempo -> audio/vo.wav
python tools/align.py                     # word timings (OpenRouter whisper-1) -> web/js/words.js
python tools/mix.py                       # SFX + music edit + loudnorm -> web/assets/audio/mix.wav
W=540 node tools/snap.js 5 10 20          # review stills -> out/snaps
node tools/render.js 1080 out/ai_agent_short.mp4
```
Visuals: web/js/scenes.js (timeline, camera, hook/finale, captions) and web/js/exhibits.js (cards).
