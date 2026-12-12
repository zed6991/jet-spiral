// Export the spec-derived sound events + timing facts for the mixer: node tools/events.js <shortDir>
// Writes <shortDir>/audio/events.json. Also the fastest way to validate a short.json (bad cues fail here).
const fs = require('fs');
const path = require('path');
const { openStage } = require('./browser');

(async () => {
  const shortDir = path.resolve(process.argv[2] || '.');
  const stage = await openStage(shortDir, 64);
  const data = await stage.page.evaluate(() => ({
    duration: window.DURATION, endHit: END_HIT, drop: SPEC.music && SPEC.music.drop ? cue(SPEC.music.drop) : null, events: window.EVENTS,
    musicAt: (SPEC.music?.tracks || []).map((tr) => cue(tr.at)),  // long-form chapter music
    ambienceAt: (SPEC.ambience || []).map((a) => [a.from ? cue(a.from) : 0, a.to ? cue(a.to) : null]),  // ambience beds
    // timing facts for tools/check.py: board start, caption chunks, camera moves (non-linear segments)
    board: { start: SCN.start, finaleAt: SCN.finaleAt },
    captions: SCN.chunks.map((c) => ({ s: c.s, e: c.e, text: c.words.map((w) => w.w).join(' ') })),
    moves: SCN.cam.slice(1).map((k, i) => [SCN.cam[i][0], k[0], k[2] === ease.lin]).filter((m) => !m[2]).map((m) => [m[0], m[1]]),
  }));
  await stage.close();
  const out = path.join(shortDir, 'audio', 'events.json');
  fs.writeFileSync(out, JSON.stringify(data, null, 1));
  console.log(`${data.events.length} events, duration ${data.duration}s, end hit ${data.endHit.toFixed(2)}s, drop cue ${data.drop} -> ${out}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
