// Spec runtime: resolve word cues against the narration timings, and collect sound events.
//
// A cue is a number (seconds) or a string: "<phrase>[#n][+/-offset]", matched against the
// narration words ignoring case and punctuation. Examples: "June", "the agent finds", "no#2",
// "medical+0.25", "website-0.1". Board items match from the start of the narration; overlay pages
// match after the previous page (the finale after the last board item), so "#n" counts from there. Special cues: "start" (0), "end" (the final hit), "last" (end of last word).
'use strict';

let SPEC = null;
let WORDS = [];
let WORD_KEYS = [];
let END_HIT = 0;
const EVENTS = [];   // sound design events, read by tools/events.js -> mix.py

const normTok = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

function findPhrase(phrase, nth, from = 0) {
  const toks = phrase.split(/\s+/).map(normTok).filter(Boolean);
  let seen = 0;
  for (let i = from; i + toks.length <= WORD_KEYS.length; i++) {
    if (toks.every((tk, k) => WORD_KEYS[i + k] === tk) && ++seen === nth) return i;
  }
  return -1;
}

// after: only match words starting at/after this time (used for sequential overlay pages)
function cue(ref, after = null) {
  if (typeof ref === 'number') return ref;
  if (typeof ref !== 'string') throw new Error(`bad cue ${JSON.stringify(ref)}`);
  const m = ref.trim().match(/^(.*?)(?:#(\d+))?\s*([+-]\s*\d*\.?\d+)?$/);
  const phrase = m[1].trim();
  const nth = m[2] ? parseInt(m[2], 10) : 1;
  const dt = m[3] ? parseFloat(m[3].replace(/\s/g, '')) : 0;
  if (phrase === 'start') return dt;
  if (phrase === 'end') return END_HIT + dt;
  if (phrase === 'last') return WORDS[WORDS.length - 1].e + dt;
  const i = findPhrase(phrase, nth, after === null ? 0 : wordIndexAt(after));
  if (i < 0) throw new Error(`cue not found in narration: "${ref}"${after === null ? '' : ` (after ${after.toFixed(2)}s)`}`);
  return WORDS[i].s + dt;
}

// Word index at/after time t (for sequential auto-cueing of ransom letters)
function wordIndexAt(t) {
  const i = WORDS.findIndex((w) => w.s >= t - 0.02);
  return i < 0 ? WORDS.length : i;
}

// ---- sound events ----
// kinds: slap, whoosh, whooshDown, pin, zip, type, marker, stamp, boom, buzz, thuds, riser, glitch, rip, endhit
function sfx(kind, t, extra = {}) {
  if (!Number.isFinite(t)) return;
  EVENTS.push({ kind, t: +t.toFixed(3), ...extra });
}

async function loadSpecImages(spec) {
  const paths = new Set();
  for (const it of spec.board?.items || []) if (it.img) paths.add(it.img);
  for (const sc of spec.scenes || []) {  // lab style image scenes (+ depth layers made by tools/depth.py)
    for (const v of [sc.src, sc.xray, sc.next?.src]) if (v) paths.add(v);
    for (const sh of sc.shapes || []) if (sh.src) paths.add(sh.src);  // photos mounted in explainer diagrams
    for (const s of [sc, sc.next]) if (s?.depth) { const stem = s.src.replace(/\.[a-z]+$/i, ''); paths.add(stem + '.bg.jpg'); paths.add(stem + '.fg.png'); }
  }
  await Promise.all([...paths].map(async (p) => { TEX['img:' + p] = await loadImage('short/' + p); }));
}
