// Shared bits for the vertical "study" styles (nutshell, cinema3d, toon): word timing, caption chunks + styles,
// film grain, and the SCN fields tools/events.js expects. A style defines initShort / drawComposition / reviewTimes.
'use strict';

const SCN = { cam: [[0, {}]], chunks: [], start: 0, finaleAt: 0, marks: [] };

function initWords(spec, words) {
  SPEC = spec;
  WORDS = words;
  WORD_KEYS = words.map((w) => normTok(w.w));
  END_HIT = spec.endHit ? cue(spec.endHit) : words[words.length - 1].e + 0.25;
  DURATION = +(END_HIT + (spec.tail ?? 1.6)).toFixed(3);
  SCN.finaleAt = END_HIT;
}

// book a "move" for the pacing checker (a cut or camera move at time t)
function mark(t, dur = 0.4) { SCN.cam.push([t, {}, ease.lin], [t + dur, {}, ease.inOut]); }

// scene list helper: [{ at: cue, ... }] -> sorted with T.at / T.end
function sceneList(list) {
  const s = list.map((sc) => ({ ...sc, T: { at: cue(sc.at) } })).sort((a, b) => a.T.at - b.T.at);
  s.forEach((sc, i) => { sc.T.end = s[i + 1]?.T.at ?? DURATION; });
  return s;
}
const sceneAt = (list, t) => { let i = list.length - 1; while (i > 0 && t < list[i].T.at) i--; return list[i]; };
const local = (sc, t) => ({ lt: t - sc.T.at, p: inv(sc.T.at, sc.T.end, t) });

// caption chunks: up to maxW words / maxC chars, breaking at sentence ends and commas
function captionChunks(maxW = 3, maxC = 18) {
  const chunks = [];
  let cur = [];
  for (const w of WORDS) {
    const len = cur.map((c) => c.w).join(' ').length + w.w.length + 1;
    if (cur.length && (cur.length >= maxW || len > maxC)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?:]$|\.\.\.$/.test(w.w) || (/,$/.test(w.w) && cur.length > 1)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  // merge chunks that would flash by unread (< 0.32 s on screen) into a neighbour, if the line stays short
  const dur = (k) => (k < chunks.length - 1 ? chunks[k + 1][0].s : chunks[k][chunks[k].length - 1].e + 0.7) - chunks[k][0].s;
  const fits = (a, b) => a.length + b.length <= maxW + 2 && [...a, ...b].map((c) => c.w).join(' ').length <= maxC + 8;
  for (let k = 0; k < chunks.length; k++) {
    if (dur(k) >= 0.32) continue;
    if (k < chunks.length - 1 && fits(chunks[k], chunks[k + 1])) { chunks.splice(k, 2, [...chunks[k], ...chunks[k + 1]]); k--; }
    else if (k > 0 && fits(chunks[k - 1], chunks[k])) { chunks.splice(k - 1, 2, [...chunks[k - 1], ...chunks[k]]); k -= 2; }
  }
  return chunks.map((c, k) => ({ words: c, s: c[0].s, e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.45) : c[c.length - 1].e + 0.7 }));
}

// o: { y, size, font, weight, upper, fill, hot, stroke, strokeW, shadow, pop, box }
function drawCaption(ctx, t, o = {}) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.04 && t < c.e);
  if (!ch) return;
  const size = o.size || 80;
  ctx.save();
  ctx.font = `${o.weight || 400} ${size}px '${o.font || 'Archivo Black'}'`;
  ctx.letterSpacing = o.ls || '0px';
  const toks = ch.words.map((w) => { let q = w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, ''); return o.upper ? q.toUpperCase() : q; });
  const widths = toks.map((q) => ctx.measureText(q).width), space = size * 0.3;
  const total = widths.reduce((a, b) => a + b, 0) + space * (toks.length - 1);
  const k = Math.min(1, (o.maxW || 960) / total) * (o.pop === false ? 1 : lerp(0.86, 1, pop(t, ch.s - 0.04, 0.2)));
  ctx.translate(W / 2, o.y ?? H * 0.72); ctx.scale(k, k);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  if (o.box) {
    ctx.fillStyle = o.box; ctx.beginPath(); ctx.roundRect(-total / 2 - size * 0.4, -size * 0.72, total + size * 0.8, size * 1.44, size * 0.35); ctx.fill();
  }
  let x = -total / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, now = on && t < (ch.words[i + 1]?.s ?? ch.e);
    ctx.save();
    if (now && o.bump !== false) { const b = 1 + 0.07 * (1 - prog(t, w.s - 0.03, w.s + 0.12)); ctx.translate(x + widths[i] / 2, 0); ctx.scale(b, b); ctx.translate(-(x + widths[i] / 2), 0); }
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(q, x + size * 0.05, size * 0.07); }
    if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 14; ctx.strokeStyle = o.stroke; ctx.strokeText(q, x, 0); }
    ctx.fillStyle = now && o.hot ? o.hot : on || !o.dim ? (o.fill || '#fff') : o.dim;
    ctx.fillText(q, x, 0);
    ctx.restore();
    x += widths[i] + space;
  });
  ctx.restore();
}

// film grain overlay (cheap: 3 pre-baked tiles)
const GRAIN = [];
function initGrain(seed = 51, amp = 70) {
  for (let i = 0; i < 3; i++) {
    const c = makeCanvas(256, 256), g = c.getContext('2d'), img = g.createImageData(256, 256), r = rng(seed + i);
    for (let p = 0; p < img.data.length; p += 4) { img.data[p] = img.data[p + 1] = img.data[p + 2] = 128 + (r() + r() - 1) * amp; img.data[p + 3] = 255; }
    g.putImageData(img, 0, 0);
    GRAIN.push(c);
  }
}
function drawGrain(ctx, t, alpha = 0.05) {
  ctx.save();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = alpha;
  const gi = GRAIN[((Math.floor(t * 15) % 3) + 3) % 3];
  for (let x = 0; x < W; x += 256) for (let y = 0; y < H; y += 256) ctx.drawImage(gi, x, y);
  ctx.restore();
}
function vignette(ctx, strength = 0.45, col = '0,0,0') {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
