// Spec-driven evidence-board short: layout, strings, camera path, hook/finale, captions.
// Everything is derived from short.json + the narration word timings; see engine/README.md for the spec.
'use strict';

const SCN = { items: [], strings: [], cam: [], impacts: [], chunks: [], keys: new Set(), bounds: null, teaser: null };
const COL_X = [720, 1640];
const FULL_X = 1180;
const GAP = 120;

// ---------- setup ----------

function initShort(spec, words) {
  SPEC = spec;
  WORDS = words;
  WORD_KEYS = words.map((w) => normTok(w.w));
  const lastWord = words[words.length - 1];
  END_HIT = spec.endHit ? cue(spec.endHit) : lastWord.e + 0.3;
  DURATION = +(END_HIT + (spec.tail ?? 3.6)).toFixed(3);
  SCN.keys = new Set((spec.keywords || []).map((k) => k.toUpperCase()));

  SCN.items = spec.board.items.map(compileItem);
  layoutItems(SCN.items);
  SCN.bounds = boardBounds(SCN.items);
  SCN.start = spec.board.start !== undefined ? cue(spec.board.start) : SCN.items[0].T.at;
  SCN.hook = compileOverlay(spec.hook, 11);
  SCN.finale = compileOverlay(spec.finale, 501, Math.max(...SCN.items.map((e) => e.T.at)));
  SCN.finaleAt = SCN.finale ? SCN.finale.pages[0].t - 0.1 : END_HIT;
  buildStrings();
  buildCamera();
  SCN.chunks = buildChunks(SCN.start + 0.5, SCN.finaleAt);
  itemEvents();
  sfx('riser', END_HIT - 0.9, { dur: 0.9 });
  sfx('endhit', END_HIT);
  EVENTS.sort((a, b) => a.t - b.t);
  SCN.teaser = buildTeaser();
}

function compileItem(it, i) {
  const def = EXHIBITS[it.type];
  if (!def) throw new Error(`unknown exhibit type "${it.type}" (item ${i})`);
  const e = { ...it, id: it.id || `item${i}`, T: {}, stamps: it.stamps || [] };
  e.T.at = cue(it.at);
  if (def.prep) def.prep(e);
  e.T.stamps = e.stamps.map((s) => cue(s.at));
  e.size = def.size(e);
  e.rot = it.rot ?? def.rot ?? (i % 2 ? 0.04 : -0.035);
  return e;
}

// Two staggered columns down the board; wide items (timeline) span both and reset the stagger.
function layoutItems(items) {
  const bottom = [0, 0];
  let prev = null, col = 0, y = 620;
  for (const e of items) {
    const [w, h] = e.size;
    const wide = w > 1000;
    if (e.pos) { [e.x, e.y] = e.pos; } else if (wide) {
      e.x = FULL_X;
      e.y = Math.max(...bottom, prev ? prev.y + prev.size[1] / 2 : 0) + GAP + h / 2;
    } else {
      if (!prev) e.y = y;
      else if (prev.size[0] > 1000) e.y = prev.y + prev.size[1] / 2 + GAP + h / 2;
      else e.y = Math.max(prev.y + ((prev.size[1] + h) / 2) * 0.6 + 130, bottom[col] + GAP + h / 2);
      e.x = COL_X[col];
    }
    if (wide) { bottom[0] = bottom[1] = e.y + h / 2; col = 0; } else { bottom[col] = Math.max(bottom[col], e.y + h / 2); col = 1 - col; }
    prev = e;
  }
}

function boardBounds(items) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of items) {
    x0 = Math.min(x0, e.x - e.size[0] / 2); x1 = Math.max(x1, e.x + e.size[0] / 2);
    y0 = Math.min(y0, e.y - e.size[1] / 2); y1 = Math.max(y1, e.y + e.size[1] / 2);
  }
  x0 = Math.min(x0, 150); x1 = Math.max(x1, 2250);
  return { x: x0 - 200, y: y0 - 200, w: x1 - x0 + 400, h: y1 - y0 + 400 };
}

// string anchors: top pin, or the first/last calendar page for timelines
function anchor(e, incoming) {
  if (e.type === 'timeline') {
    const i = incoming ? 0 : e.pages.length - 1;
    return [e.x + EXHIBITS.timeline.pageX(e, i), e.y + [0, -60, 20, -40][i % 4] - 173];
  }
  return [e.x, e.y - e.size[1] / 2 + 10];
}

function buildStrings() {
  SCN.strings = [];
  const byId = Object.fromEntries(SCN.items.map((e) => [e.id, e]));
  SCN.items.forEach((e, i) => {
    if (e.string === false || EXHIBITS[e.type].noCard) return;
    const from = e.from ? byId[e.from] : SCN.items.slice(0, i).reverse().find((p) => !EXHIBITS[p.type].noCard);
    if (!from) return;
    const t0 = (e.type === 'timeline' ? e.T.pages[0] : e.T.at) - 0.1;
    SCN.strings.push({ a: anchor(from, false), b: anchor(e, true), t0, sag: 70 });
  });
}

// ---------- camera ----------

function shotFor(e) {
  const [w, h] = e.size;
  const z = clamp(Math.min(900 / w, 820 / h), 0.55, 1.5) * (e.zoom || 1);
  const base = { x: e.x, y: e.y + 190 / z, z, focus: e.focus !== undefined ? cue(e.focus) : e.T.at };
  const def = EXHIBITS[e.type];
  return def.shots ? def.shots(e, base) : [base];
}

function buildCamera() {
  const B = SCN.bounds;
  const ovZ = Math.min(W / B.w, H / B.h) * 1.05;
  const ov = { x: B.x + B.w / 2, y: B.y + B.h / 2, z: ovZ };
  SCN.overview = ov;
  const start = SCN.start;
  const shots = SCN.items.filter((e) => e.cam !== false).flatMap(shotFor);
  const keys = [[0, { ...ov, z: ovZ * 0.98 }]];
  const first = shots[0];
  keys.push([start - 0.15, { x: lerp(ov.x, first.x, 0.1), y: lerp(ov.y, first.y, 0.1), z: ovZ * 1.65 }, ease.inOutSine]);
  let prev = first, prevArrive = Math.max(first.focus - 0.15, start + 0.3);
  keys.push([prevArrive, strip(first), ease.inOut]);
  const hold = (until) => keys.push([until, { ...strip(prev), z: prev.z * 1.03 }, ease.lin]);
  for (const s of shots.slice(1)) {
    let arrive = s.focus - 0.15;
    let begin = Math.max(arrive - 0.42, prevArrive + 0.25);
    arrive = Math.max(arrive, begin + 0.3);
    hold(begin);
    keys.push([arrive, strip(s), ease.inOut]);
    sfx('whoosh', begin, { dur: 0.4 });
    prev = s; prevArrive = arrive;
  }
  const pullArrive = Math.max(SCN.finaleAt - 0.55, prevArrive + 0.9);
  const pullBegin = Math.max(pullArrive - 1.2, prevArrive + 0.3);
  hold(pullBegin);
  keys.push([pullArrive, { ...ov }, ease.inOut]);
  keys.push([DURATION, { ...ov, z: ovZ * 1.05 }, ease.lin]);
  sfx('whooshDown', pullBegin, { dur: 1.0 });
  SCN.cam = keys;
}

const strip = (s) => ({ x: s.x, y: s.y, z: s.z });

function camAt(keys, t) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1];
      const [t1, b, fn] = keys[i];
      const p = (fn || ease.inOut)(inv(t0, t1, t));
      return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)) };
    }
  }
  return { ...keys[keys.length - 1][1] };
}

function shake(t, cues, amp = 8, dur = 0.22) {
  let x = 0, y = 0;
  for (const c of cues) {
    const d = t - c;
    if (d >= 0 && d < dur) {
      const k = (1 - d / dur) * amp;
      const s = Math.floor(d * 30);
      x += (hash(s + c * 97) - 0.5) * 2 * k;
      y += (hash(s + c * 97 + 5) - 0.5) * 2 * k;
    }
  }
  return [x, y];
}

// ---------- sound events for the board ----------

function itemEvents() {
  const imp = [END_HIT];
  for (const e of SCN.items) {
    const def = EXHIBITS[e.type];
    if (!def.noPin && !def.noCard) sfx('pin', e.T.at - 0.05);
    if (def.events) def.events(e);
    e.T.stamps.forEach((t, i) => { sfx('stamp', t, { gain: e.stamps[i].big ? -9 : -11 }); imp.push(t); });
    if (e.T.denied) imp.push(e.T.denied);
  }
  for (const s of SCN.strings) sfx('zip', s.t0, { dur: 0.5 });
  for (const ov of [SCN.hook, SCN.finale]) {
    if (!ov) continue;
    for (const pg of ov.pages) {
      if (pg.stamp) imp.push(pg.stamp.t);
      for (const ln of pg.lines) for (const w of ln.words) if (w.size >= 140) imp.push(w.t);
    }
  }
  SCN.impacts = imp;
}

// ---------- board ----------

const VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
function visible(e) {
  const r = Math.max(e.size[0], e.size[1]) * 0.75 + 120;
  return e.x + r > VIEW.x0 && e.x - r < VIEW.x1 && e.y + r > VIEW.y0 && e.y - r < VIEW.y1;
}

function drawBoard(ctx, t) {
  const B = SCN.bounds;
  ctx.fillStyle = PAPERS.cork;
  ctx.fillRect(B.x - 1600, B.y - 1600, B.w + 3200, B.h + 3200);
  const r = rng(5);
  const n = Math.round((B.w * B.h) / 69000);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.35)';
    ctx.beginPath(); ctx.arc(B.x + r() * B.w, B.y + r() * B.h, 1.5 + r() * 1.5, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < Math.round(n / 18); i++) {
    const x = B.x + r() * B.w, y = B.y + r() * B.h;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r() - 0.5); ctx.globalAlpha = 0.55;
    torn(ctx, rectPts(-40, -30, 80 + r() * 60, 50 + r() * 40), { paper: r() < 0.5 ? 'newsprint' : 'manila', seed: i + 60, amp: 3, depth: 0.4 });
    ctx.restore();
  }
  for (const s of SCN.strings) redString(ctx, s.a, s.b, prog(t, s.t0, s.t0 + 0.5, ease.out), s.sag);
  for (const e of SCN.items) if (visible(e)) drawItem(ctx, e, t);
}

// The hook shows the finished board, blurred and dark. Blurring the live board cost ~9s/frame,
// so it is drawn once into a sprite and pre-blurred at two strengths that we crossfade between.
function buildTeaser() {
  const B = SCN.bounds;
  const S = Math.min(RS * 0.62, Math.sqrt(12e6 / (B.w * B.h)));
  const w = Math.ceil(B.w * S), h = Math.ceil(B.h * S);
  const sharp = makeCanvas(w, h);
  const g = sharp.getContext('2d');
  g.scale(S, S);
  g.translate(-B.x, -B.y);
  drawBoard(g, 1e6);
  const blurPx = (6 * S) / (RS * SCN.overview.z * 1.2); // 6 device px at hook zoom, in sprite px
  const blurred = (px) => {
    const c = makeCanvas(w, h);
    const cg = c.getContext('2d');
    cg.filter = `blur(${px.toFixed(2)}px)`;
    cg.drawImage(sharp, 0, 0);
    return c;
  };
  return { levels: [sharp, blurred(blurPx / 2), blurred(blurPx)], B };
}

function drawTeaser(ctx, dim) {
  const { levels, B } = SCN.teaser;
  const lv = clamp(dim) * 2;
  const i = Math.min(1, Math.floor(lv));
  ctx.drawImage(levels[i], B.x, B.y, B.w, B.h);
  const f = lv - i;
  if (f > 0) { ctx.save(); ctx.globalAlpha = f; ctx.drawImage(levels[i + 1], B.x, B.y, B.w, B.h); ctx.restore(); }
}

// ---------- composition ----------

function hookDim(t) {
  const B = SCN.start;
  const p2 = SCN.hook && SCN.hook.pages[1] ? SCN.hook.pages[1].t : null;
  return 1 - (p2 !== null ? 0.45 * prog(t, p2 - 0.05, p2 + 0.65, ease.inOut) : 0) - (p2 !== null ? 0.55 : 1) * prog(t, B - 0.15, B + 0.3, ease.inOut);
}

function drawComposition(ctx, t) {
  const cam = camAt(SCN.cam, t);
  const [sx, sy] = shake(t, SCN.impacts, 9);
  const z = cam.z;
  const m = 60 / z;
  VIEW.x0 = cam.x - W / 2 / z - m; VIEW.x1 = cam.x + W / 2 / z + m;
  VIEW.y0 = cam.y - H / 2 / z - m; VIEW.y1 = cam.y + H / 2 / z + m;
  ctx.save();
  ctx.translate(W / 2 + sx, H / 2 + sy);
  ctx.scale(z, z);
  ctx.translate(-cam.x, -cam.y);
  const dim = SCN.hook ? hookDim(t) : 0;
  if (dim > 0.25) {
    ctx.fillStyle = PAPERS.cork;
    ctx.fillRect(VIEW.x0 - 100, VIEW.y0 - 100, VIEW.x1 - VIEW.x0 + 200, VIEW.y1 - VIEW.y0 + 200);
    drawTeaser(ctx, dim);
  } else {
    drawBoard(ctx, t < SCN.start ? 1e6 : t);
  }
  ctx.restore();
  if (dim > 0) { ctx.fillStyle = `rgba(0,0,0,${(0.62 * dim).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }

  // warm desk-lamp pool + dark edges
  const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 150, W * 0.5, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(255, 200, 120, 0.06)');
  g.addColorStop(1, 'rgba(8, 4, 2, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (SCN.hook && t < SCN.start + 0.3) {
    ctx.save();
    ctx.translate(0, prog(t, SCN.start - 0.1, SCN.start + 0.25, ease.in) * 1400);
    drawPages(ctx, SCN.hook, t);
    ctx.restore();
  }
  if (SCN.finale && t > SCN.finaleAt) {
    ctx.fillStyle = `rgba(10, 6, 4, ${0.5 * prog(t, SCN.finaleAt, SCN.finaleAt + 0.4)})`;
    ctx.fillRect(0, 0, W, H);
    drawPages(ctx, SCN.finale, t);
  }
  if (t > SCN.start) drawCaptions(ctx, t, SCN.chunks, SCN.keys);
  const fo = prog(t, DURATION - 0.45, DURATION - 0.05, ease.in);
  if (fo > 0) { ctx.fillStyle = `rgba(0,0,0,${fo})`; ctx.fillRect(0, 0, W, H); }
}

// Default review stills: hook pages, each camera shot once it has settled, finale pages, end card.
window.reviewTimes = () => {
  const ts = [];
  if (SCN.hook) SCN.hook.pages.forEach((pg) => ts.push(pg.t + 1.0));
  for (let i = 2; i < SCN.cam.length - 2; i++) {
    const [t0] = SCN.cam[i], [t1] = SCN.cam[i + 1];
    if (SCN.cam[i + 1][2] === ease.lin && t1 - t0 > 0.6) ts.push(t0 + (t1 - t0) * 0.8);
  }
  if (SCN.finale) SCN.finale.pages.forEach((pg) => ts.push(pg.t + 1.2));
  ts.push(Math.min(DURATION - 0.6, END_HIT + 1.3));
  return ts.map((t) => +t.toFixed(2));
};
