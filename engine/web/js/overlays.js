// Full-screen overlays: ransom-note "pages" (hook + finale) and burned-in captions.
//
// Overlay spec: { pages: [ { at, y?, lines: [line...], stamp?: {text, at, y?, size?, color?}, typed?: {text, at, y?} } ] }
// line: ["WORD", ["WORD", size], ["WORD", size, cue]] or { size, words: [...] }. Words without a cue are matched
// to the narration in order (e.g. "AI" finds the next "AI"); unmatched words follow the previous one by 0.15s.
'use strict';

function wordMatches(key, tok) {
  return key === tok || (tok.length >= 2 && key.startsWith(tok)) || (key.length >= 3 && tok.startsWith(key));
}

function compilePage(pg, seedBase, after) {
  const t0 = cue(pg.at, after);
  let cursor = wordIndexAt(t0);
  let prev = t0 - 0.15;
  const lines = pg.lines.map((ln) => {
    const size = Array.isArray(ln) ? 100 : (ln.size || 100);
    const words = (Array.isArray(ln) ? ln : ln.words).map((w, j) => {
      const [text, sz, at] = Array.isArray(w) ? w : [w];
      let t;
      if (at !== undefined) {
        t = cue(at);
        cursor = wordIndexAt(t) + 1;
      } else {
        const tok = normTok(text.split(/\s+/)[0]);
        let hit = -1;
        for (let k = cursor; k < Math.min(WORDS.length, cursor + 4); k++) if (wordMatches(WORD_KEYS[k], tok)) { hit = k; break; }
        if (hit >= 0) { t = WORDS[hit].s; cursor = hit + 1; } else t = prev + 0.15;
      }
      prev = t;
      const s = sz || size;
      return { cards: buildWord(text, seedBase + j * 131 + strSeed(text) % 997, s), t, size: s };
    });
    return { words, size: Math.max(...words.map((w) => w.size)) };
  });
  const gapH = (l) => l.size * 1.55;
  const totalH = lines.reduce((a, l) => a + gapH(l), 0);
  let y = (pg.y ?? 820) - totalH / 2 + gapH(lines[0]) / 2;
  for (const l of lines) { l.y = y; y += gapH(l); }
  const last = lines[lines.length - 1].y;
  const stampSpec = pg.stamp ? { ...pg.stamp, t: cue(pg.stamp.at), y: pg.stamp.y ?? last + 180 } : null;
  const typedSpec = pg.typed ? { ...pg.typed, t: cue(pg.typed.at), y: pg.typed.y ?? (stampSpec ? stampSpec.y + 150 : last + 160) } : null;
  return { t: t0, lines, stamp: stampSpec, typed: typedSpec };
}

function compileOverlay(spec, seedBase, after = 0) {
  if (!spec) return null;
  const pages = [];
  spec.pages.forEach((pg, i) => pages.push(compilePage(pg, seedBase + i * 1000, i ? pages[i - 1].t + 0.05 : after)));
  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    for (const ln of pg.lines) for (const w of ln.words) sfx('slap', w.t, { gain: w.size >= 140 ? -10 : w.size >= 110 ? -12 : -16 });
    if (i > 0) sfx('whooshDown', pg.t - 0.1);
    if (pg.stamp && pg.stamp.t !== END_HIT) { sfx('stamp', pg.stamp.t, { gain: -9 }); sfx('boom', pg.stamp.t, { gain: -13 }); }
    if (pg.typed) sfx('type', pg.typed.t, { dur: 0.9 });
  }
  return { ...spec, pages };
}

function drawLines(ctx, t, lines, maxW = 960) {
  for (const ln of lines) {
    const gap = 26;
    const total = ln.words.reduce((a, w) => a + wordWidth(w.cards) + gap, -gap);
    const k = Math.min(1, maxW / total);
    ctx.save();
    ctx.translate(W / 2, ln.y);
    ctx.scale(k, k);
    let x = -total / 2;
    for (const w of ln.words) { drawWord(ctx, w.cards, x, 0, t - w.t, { align: 'left' }); x += wordWidth(w.cards) + gap; }
    ctx.restore();
  }
}

// Draw the pages of an overlay; each page falls away as the next one arrives.
function drawPages(ctx, ov, t) {
  const P = ov.pages;
  for (let i = 0; i < P.length; i++) {
    const pg = P[i];
    if (t < pg.t - 0.1) break;
    const next = P[i + 1];
    const away = next ? prog(t, next.t - 0.12, next.t + 0.08, ease.in) : 0;
    if (away >= 1) continue;
    ctx.save();
    ctx.translate(0, away * 1500);
    ctx.rotate(away * 0.1);
    drawLines(ctx, t, pg.lines);
    if (pg.stamp) stamp(ctx, pg.stamp.text, W / 2, pg.stamp.y, pg.stamp.rot ?? -0.1, pg.stamp.size ?? 110, t, pg.stamp.t, { comp: 'source-over', color: pg.stamp.color });
    if (pg.typed) typed(ctx, pg.typed.text, W / 2, pg.typed.y, 40, inv(pg.typed.t, pg.typed.t + 0.9, t), { align: 'center', color: CREAM_TEXT });
    ctx.restore();
  }
}

// ---------- captions (channel style: white + yellow keywords) ----------

const capTok = (w) => w.replace(/["“”]/g, '').replace(/[,.!?:;…]+$/g, '').toUpperCase();

// up to 3 words / 16 chars per chunk, always break after sentence punctuation
function buildChunks(t0, t1) {
  const words = WORDS.filter((w) => w.s >= t0 - 0.1 && w.s < t1 - 0.05);
  const chunks = [];
  let cur = [];
  for (const w of words) {
    const len = cur.reduce((a, c) => a + capTok(c.w).length + 1, 0) + capTok(w.w).length;
    if (cur.length && (cur.length >= 3 || len > 16)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?:"]$|\.\.\.$/.test(w.w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((c, k) => ({
    words: c, s: c[0].s,
    e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.6) : Math.min(t1 - 0.1, c[c.length - 1].e + 0.9),
  }));
}

function drawCaptions(ctx, t, chunks, keys) {
  const ch = chunks.find((c) => t >= c.s - 0.03 && t < c.e);
  if (!ch) return;
  const size = 86;
  ctx.save();
  ctx.font = `400 ${size}px 'Archivo Black'`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const toks = ch.words.map((w) => capTok(w.w));
  const widths = toks.map((s) => ctx.measureText(s).width);
  const space = size * 0.55;
  const total = widths.reduce((a, b) => a + b, 0) + space * (toks.length - 1);
  const scale = Math.min(1, 940 / total);
  const age = t - ch.s;
  const popS = age < 0.1 ? lerp(0.82, 1.06, age / 0.1) : age < 0.18 ? lerp(1.06, 1, (age - 0.1) / 0.08) : 1;
  ctx.translate(W / 2, 1290);
  ctx.scale(scale * popS, scale * popS);
  let x = -total / 2;
  toks.forEach((s, i) => {
    const w = ch.words[i];
    const active = t >= w.s - 0.03;
    const key = keys.has(s.replace(/[^A-Z0-9$']/g, ''));
    ctx.save();
    ctx.translate(x + widths[i] / 2, 0);
    if (t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e)) ctx.scale(1.05, 1.05);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16 * RS; ctx.shadowOffsetY = 6 * RS;
    ctx.lineWidth = 14; ctx.strokeStyle = '#0b0b0b';
    ctx.textAlign = 'center';
    ctx.globalAlpha = active ? 1 : 0.55;
    ctx.strokeText(s, 0, 0);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = key ? PAL.yellow : '#ffffff';
    ctx.fillText(s, 0, 0);
    ctx.restore();
    x += widths[i] + space;
  });
  ctx.restore();
}
