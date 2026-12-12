# Shorts engine

> **Note (Nov 2026):** this file documents the older styles (evidence board and the styles in `engine/STYLES.md`). New Shorts use the
> `real` style: see [docs/REAL_WORKFLOW.md](../docs/REAL_WORKFLOW.md) and [CLAUDE.md](../CLAUDE.md). `make.py new <name> --board` gives the template described here.

A new evidence-board short is a folder with `script.txt` and `short.json`. Everything else is derived from those two files: camera path, card layout, red strings, captions, sound effects and music alignment.

```
python engine/tools/make.py new my-topic           # scaffold shorts/my-topic
# write shorts/my-topic/script.txt, then:
python engine/tools/make.py shorts/my-topic voice vo align     # narration (paid) + word timings (free with stable-ts)
# fill short.json (cues are words from the script), then:
python engine/tools/make.py shorts/my-topic                    # music (if missing), events, mix, check, snaps, render
python engine/tools/make.py shorts/my-topic review             # optional paid AI critique (refuses while check fails)
```

Word timings use free local alignment once `pip install stable-ts` is done (`ALIGN=api` forces the old paid Whisper call).
`check` (free) writes `out/check.txt`: FAIL = guessed word timings, narration less than 6 dB over music+sfx, loudness off -14 LUFS or peaks over -1 dBTP;
WARN = 2.5s+ with no camera move or sound, captions shown under 0.3s. `review` sends the stills sheet + mix (not a 360p video), so card text is legible to the judge.

Typical timings: events 3s, mix 5s, snaps 4s, render ~80s for 37s at 1080x1920 (6 parallel Chrome workers).
Env knobs: `WORKERS=n` (render workers, default min(10, cores-2)), `CRF=16` (quality), `JPEG=1` (lossy frame transfer; PNG is the default and costs no extra time).

## Cues

Anything with a time takes a **cue**: a phrase from the narration, optionally `#n` (nth occurrence) and a `+/-` offset in seconds.
`"June"`, `"the agent finds"`, `"no#2"`, `"medical+0.25"`, `"website-0.1"`. Specials: `"start"`, `"end"` (the final hit), `"last"`.
Board items match from the start of the narration. Overlay pages match after the previous page (the finale after the last board item), so `#n` counts from there.
`events` fails loudly on any cue it can't find.

## short.json

| key | meaning |
|---|---|
| `voice`, `direction`, `tempo` | TTS voice, delivery notes, speed-up after pause tightening (1.06) |
| `music` | `{file, drop, prompt}`. `drop` is the cue where the track's first drop should land. Drops are auto-detected, and if the track has a later drop, the music jumps to it on the final hit |
| `keywords` | caption words shown in yellow |
| `endHit`, `tail` | final hit cue (default: 0.3s after the last word) and seconds after it (3.6) |
| `hook` | ransom-note pages over the blurred board: `{pages: [page]}` |
| `board` | `{start: cue, items: [item]}`. `start` is when the hook hands over to the board |
| `finale` | ransom-note pages over the zoomed-out board. Put `stamp: {text, at: "end"}` on the last page |

**Page**: `{at, y?, lines: [{size, words: ["WORD", ["WORD", size], ["WORD", size, cue]]}], stamp?: {text, at, size, rot, y}, typed?: {text, at, y}}`.
Words without a cue snap to the matching narration word in order.

**Item** (all types): `type, at` plus optional `pos: [x, y]` (auto-laid-out in two staggered columns otherwise), `rot, tag` (exhibit letter),
`stamps: [{text, at, dx, dy, rot, size, color, big}]`, `pin` (colour), `zoom` (camera multiplier), `focus` (cue the camera arrives for), `cam: false`, `string: false`, `from` (id to run the red string from), `id`.

| type | fields |
|---|---|
| `folder` | `file, title: [l1, l2], sub, date: {text, at}` |
| `terminal` | `title, lines: [[text, cue], ...]` (typed green text) |
| `browser` | `url, title, sub, denied: cue, deniedText, blocks: true, blocksLabel, bypass: [from, to]` |
| `clipping` | `header, quote: [lines], write: [from, to], byline, underline: {line, from, to, at}` (from/to = 0-1 of width) |
| `sticky` | `lines, paper: sticky/stickyPink, textSize, note: {text, at}` |
| `timeline` | `pages: [{month, day, note, at}], memo: {under, lines, at}, bracket: {text, at, end}, pan: cue` (full width) |
| `email` | `header, rows: [[label, value]], circle: {row, at}` |
| `document` (alias `statement`) | `header, quote: [lines], write: [from, to], textSize, circle: {line, at}` |
| `photo` | `img` (path in the short's folder), `caption, w` |
| `note` | `text, color, textSize, sub: {text, at}` (big marker text straight on the cork) |

New card types go in `web/js/exhibits.js`: `size`, optional `prep` (resolve cues into `e.T`), `draw` (local space), `events` (sounds), `shots` (custom camera).

## Why it's fast

- Drop shadows are pre-blurred once per shape (`paper.js` `shadowSprite`). Live `shadowBlur` was ~90% of frame time.
- The hook's blurred teaser board is drawn once and pre-blurred at two strengths (`scenes.js` `buildTeaser`). Live blur was ~9s per frame.
- Rendering is split across several Chrome processes and joined losslessly (`tools/render.js`).

Example: `shorts/ai-agent-v2/short.json` rebuilds the AI-agent short from its settings file.

## Blueprint style (16:9 long-form)

Set `"style": "blueprint"` and `"width": 1920` in short.json to render with `web/blueprint.html` instead of the evidence board.
Each entry in `scenes` is a 1920x1080 panel on one big blueprint sheet; the camera glides between panels on each scene's `at` cue
and pulls back to the whole sheet after the last word. Example: `shorts/panama-test/short.json`.

| scene type | fields |
|---|---|
| `title` | `kicker, heading, sub, stamp: {text, at}` |
| `bars` | `title, unit, bars: [{label, value, at}], note: {text, at}` (dimension line spanning the difference) |
| `diagram` | `title, shapes: [shape]` (panel coordinates, 0-1920 x 0-1080) |
| `stat` | `title, value, prefix, suffix, count: [from, to], label, note: {text, at}` |
| `timeline` | `title, from, to, marks: [{year, label, at}], note: {text, at}` |

Shapes (all take `at`): `line {pts, style, dur, closed}`, `rect {x, y, w, h}`, `circle {x, y, r}`, `arrow {pts, style, until}`,
`text {text, x, y, size, align, font: label/note/mono, color: accent/red/thin}`, `stamp {text, x, y, size, rot}`, `dim {a, b, text}`,
`water {id, x, w, bottom, levels: [from, to], rise: [cue, cue]}`, `gate {x, top, bottom, close, open}`, `fill {pts}`,
`ship {x, keys: [[cue, x, y?]], ride: [waterId...], path, travel: [cue, cue], scale}`. Line styles: main, thin, dash, accent, red, flow.

Other knobs: `captions: false` hides subtitles, `tail` (seconds after the last word, default 4), `music.db` (bed level, default -10; -17 suits narration-led long-form).
Render with `JPEG=1`: the grain makes PNG frame transfer 2.5-5x slower here, for an SSIM difference under 0.01.
