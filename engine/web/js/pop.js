// "Pop" style: flat 2D motion graphics for vertical Shorts. Bold solid-colour scenes, shapes that spring in, diagrams that
// draw themselves, counters, waves and flow arrows; every new scene opens out of a growing circle (match-cut style);
// Hormozi-style captions (the spoken word sits in a coloured box). One big visual + one or two words per beat.
// A film is a kit (js/pp-<kit>.js, short.json "kit"):
//   PPKIT.scenes[type] = { cues: [fields], prep(sc), sfx(sc, S), bg: '#hex' | (sc, t) => '#hex', cam(sc, t, lt) -> { x, y, s, r },
//                          from(sc) -> [x, y] (where the opening circle grows from), draw(ctx, sc, t, lt), ui(ctx, sc, t, lt), review(sc) }
//   PPKIT.accent = caption box colour. draw() is in a 1080x1920 world under the scene camera; ui() is in screen space.
// Everything is a pure function of t.
'use strict';

const PP = { scenes: [], ctx: null, stage: null, acc: null };
const PPKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const C = { red: '#ff5a4e', blue: '#2f5bff', yellow: '#ffc83d', mint: '#2ed3a3', violet: '#7b5cff', pink: '#ff7eb6', ink: '#14142b',
  cream: '#fff6e5', white: '#ffffff', orange: '#ff8a3d', sky: '#5cc8ff', green: '#4cd964', navy: '#1d2a6b', grey: '#c9cbd6' };

// ---------------------------------------------------------------- motion helpers

function spring(t, t0, f = 2.2, z = 0.5) {
  const x = t - t0; if (x <= 0) return 0;
  const w = TAU * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + ((z * w) / wd) * Math.sin(wd * x));
}
const popIn = (t, t0, f = 2.8, z = 0.5) => Math.max(0, spring(t, t0, f, z));
const mix = (a, b, k) => a + (b - a) * k;
function tweenKeys(t, keys, fn = ease.inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], fn(inv(keys[i - 1][0], keys[i][0], t)));
  return keys[keys.length - 1][1];
}
const wobble = (t, t0, f = 9, d = 4) => (t > t0 ? Math.sin((t - t0) * f * TAU) * Math.exp(-(t - t0) * d) : 0);
// visibility envelope: pops in at t0, shrinks out over the last 0.15 s before t1
const env = (t, t0, t1 = 1e9, f = 2.8, z = 0.5) => popIn(t, t0, f, z) * (1 - prog(t, t1 - 0.15, t1, ease.in));
function shade(hex, k) { // k < 0 darker, > 0 lighter
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function alpha(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ---------------------------------------------------------------- drawing kit

function txt(ctx, s, x, y, size, col = C.white, o = {}) {
  ctx.save(); ctx.font = `${o.weight ?? 400} ${size}px '${o.font ?? 'Archivo Black'}'`; ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle';
  if (o.maxW) { const w = ctx.measureText(s).width; if (w > o.maxW) { const k = o.maxW / w; ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0; } }
  if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(s, x + size * 0.05, y + size * 0.09); }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.lineJoin = 'round'; ctx.strokeStyle = o.strokeCol ?? C.ink; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}
// word that slams in (big -> settle), optional exit at t1
function slam(ctx, t, t0, s, x, y, size, col = C.white, o = {}) {
  const a = popIn(t, t0, 3, 0.55), out = prog(t, (o.t1 ?? 1e9) - 0.15, o.t1 ?? 1e9, ease.in); if (a <= 0.001 || out >= 1) return;
  ctx.save(); ctx.translate(x, y); const k = (1.5 - 0.5 * Math.min(1, a)) * (1 - out); ctx.scale(k, k); ctx.rotate(o.rot ?? 0); ctx.globalAlpha = clamp(a * 2) * (1 - out);
  txt(ctx, s, 0, 0, size, col, { shadow: o.shadow ?? 'rgba(20,20,43,0.25)', stroke: o.stroke, strokeCol: o.strokeCol, maxW: o.maxW ?? 980 });
  ctx.restore();
}
// pill label that pops in
function label(ctx, t, t0, t1, s, x, y, o = {}) {
  const k = env(t, t0, t1); if (k <= 0.001) return;
  const size = o.size ?? 48;
  ctx.save(); ctx.font = `400 ${size}px 'Archivo Black'`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.65;
  x = Math.min(Math.max(x, w / 2 + 24), W - w / 2 - 24);
  ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(o.rot ?? 0);
  ctx.fillStyle = 'rgba(20,20,43,0.25)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 10, w, h, h / 2); ctx.fill();
  ctx.fillStyle = o.bg ?? C.white; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
  txt(ctx, s, 0, 2, size, o.fg ?? C.ink); ctx.restore();
}
// flat shape with a hard drop shadow: path(ctx) builds the path
function flat(ctx, path, col, o = {}) {
  ctx.save();
  if (o.shadow !== false) { ctx.translate(o.sx ?? 0, o.sy ?? 14); ctx.beginPath(); path(ctx); ctx.fillStyle = o.shadowCol ?? 'rgba(20,20,43,0.22)'; ctx.fill(); ctx.translate(-(o.sx ?? 0), -(o.sy ?? 14)); }
  ctx.beginPath(); path(ctx); ctx.fillStyle = col; ctx.fill();
  if (o.line) { ctx.lineWidth = o.line; ctx.strokeStyle = o.lineCol ?? C.ink; ctx.stroke(); }
  ctx.restore();
}
const circ = (x, y, r) => (c) => c.arc(x, y, Math.max(0.01, r), 0, TAU);
const rect = (x, y, w, h, r = 0) => (c) => c.roundRect(x - w / 2, y - h / 2, w, h, r);
// polyline drawn on to fraction k
function drawOn(ctx, pts, k, w, col, o = {}) {
  if (k <= 0 || pts.length < 2) return;
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let rem = tot * clamp(k);
  ctx.save(); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; if (o.dash) ctx.setLineDash(o.dash);
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); let end = pts[0], dir = [1, 0];
  for (let i = 1; i < pts.length && rem > 0; i++) { const f = Math.min(1, rem / L[i - 1]); end = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; dir = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]; ctx.lineTo(end[0], end[1]); rem -= L[i - 1]; }
  ctx.stroke();
  if (o.head && k > 0.05) { const a = Math.atan2(dir[1], dir[0]), hs = o.head; ctx.setLineDash([]); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(end[0] + Math.cos(a) * hs, end[1] + Math.sin(a) * hs); ctx.lineTo(end[0] + Math.cos(a + 2.5) * hs, end[1] + Math.sin(a + 2.5) * hs); ctx.lineTo(end[0] + Math.cos(a - 2.5) * hs, end[1] + Math.sin(a - 2.5) * hs); ctx.fill(); }
  ctx.restore();
}
const sample = (f, n = 48) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const arrowOn = (ctx, x1, y1, x2, y2, k, col = C.ink, w = 14, bend = 0) => drawOn(ctx, sample((u) => [lerp(x1, x2, u) - (y2 - y1) * bend * Math.sin(u * Math.PI), lerp(y1, y2, u) + (x2 - x1) * bend * Math.sin(u * Math.PI)], 32), k, w, col, { head: w * 2.4 });
// travelling sine wave between two points (sound)
function waveLine(ctx, x1, y1, x2, y2, t, o = {}) {
  const amp = o.amp ?? 30, n = o.cycles ?? 5, k = o.k ?? 1;
  const pts = sample((u) => { const a = Math.atan2(y2 - y1, x2 - x1), d = Math.sin(u * n * TAU - t * (o.speed ?? 12)) * amp * Math.sin(Math.min(1, u * 4) * Math.PI / 2); return [lerp(x1, x2, u) - Math.sin(a) * d, lerp(y1, y2, u) + Math.cos(a) * d]; }, 90);
  drawOn(ctx, pts, k, o.w ?? 12, o.col ?? C.white);
}
function ring(ctx, t, t0, x, y, col = C.white, o = {}) {
  const q = clamp((t - t0) / (o.life ?? 0.6)); if (t < t0 || q >= 1) return;
  ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = col; ctx.lineWidth = (o.w ?? 12) * (1 - q * 0.6); ctx.beginPath(); ctx.arc(x, y, lerp(o.r0 ?? 40, o.r1 ?? 260, ease.out(q)), 0, TAU); ctx.stroke(); ctx.restore();
}
function sparks(ctx, t, t0, x, y, col = C.yellow, o = {}) {
  const n = o.n ?? 10, life = o.life ?? 0.55; if (t < t0 || t > t0 + life) return;
  const q = (t - t0) / life;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = o.w ?? 10; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (o.rot ?? 0), r0 = lerp(o.r0 ?? 60, o.r1 ?? 170, ease.out(q)), r1 = r0 + (o.len ?? 40) * (1 - q); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke(); }
  ctx.restore();
}
// counter text
function counter(ctx, t, t0, t1, from, to, x, y, size, col, o = {}) {
  if (t < t0 - 0.05) return; const v = lerp(from, to, ease.out(prog(t, t0, t1)));
  const s = (o.fmt ?? ((n) => Math.round(n).toString()))(v);
  const a = popIn(t, t0 - 0.05, 3, 0.55), out = prog(t, (o.t2 ?? 1e9) - 0.15, o.t2 ?? 1e9);
  ctx.save(); ctx.translate(x, y); ctx.scale(a * (1 - out), a * (1 - out)); txt(ctx, s, 0, 0, size, col, { shadow: 'rgba(20,20,43,0.25)', stroke: o.stroke, maxW: 980 }); ctx.restore();
}
// big round "badge" icon disc
function disc(ctx, x, y, r, col, k = 1) { if (k <= 0.001) return; flat(ctx, circ(x, y, r * k), col); }
// simple flat person (head + shoulders), facing f (1 right / -1 left)
function bust(ctx, x, y, s, col, skin = '#ffd2b8', o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.f ?? 1), s);
  flat(ctx, (c) => { c.moveTo(-170, 260); c.quadraticCurveTo(-170, 70, 0, 70); c.quadraticCurveTo(170, 70, 170, 260); c.closePath(); }, col);
  flat(ctx, circ(0, -60, 120), skin);
  if (o.hair) flat(ctx, (c) => { c.arc(0, -70, 124, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); }, o.hair, { shadow: false });
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(55, -60, 11, 0, TAU); ctx.fill();
  if (o.mouth !== false) { ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.beginPath(); if (o.open) ctx.ellipse(80, -5, 16 * o.open, 22 * o.open, 0, 0, TAU); else ctx.arc(70, -20, 26, 0.3, 1.4); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- scene renderer

function sceneCam(def, sc, t, lt) {
  const c = def.cam ? def.cam(sc, t, lt) : {};
  const drift = 1 + 0.035 * clamp(lt / Math.max(1, sc.T.end - sc.T.at));
  return { x: c.x ?? 540, y: c.y ?? 960, s: (c.s ?? 1) * (c.noDrift ? 1 : drift), r: c.r ?? 0 };
}
function drawScene(ctx, sc, t) {
  const def = PPKIT.scenes[sc.type], lt = t - sc.T.at;
  const bg = typeof def.bg === 'function' ? def.bg(sc, t) : def.bg ?? C.blue;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // drifting background discs in a lighter shade
  ctx.save(); ctx.fillStyle = shade(bg.startsWith('#') ? bg : C.blue, 0.1);
  for (let i = 0; i < 4; i++) { const sd = (sc.T.at * 7 + i) | 0, x = hash(sd) * W, y = hash(sd + 9) * H, r = 180 + hash(sd + 3) * 260; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.3 + i) * 40, y + Math.cos(t * 0.25 + i) * 50, r, 0, TAU); ctx.fill(); }
  ctx.restore();
  const cm = sceneCam(def, sc, t, lt);
  ctx.save(); ctx.translate(540, 960); ctx.scale(cm.s, cm.s); ctx.rotate(cm.r); ctx.translate(-cm.x, -cm.y);
  def.draw(ctx, sc, t, lt);
  ctx.restore();
  if (def.ui) def.ui(ctx, sc, t, lt);
}
const TR = 0.32;
function ppCaption(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.05 && t < c.e + 0.1); if (!ch) return;
  const size = Math.min(SPEC.captionSize ?? 88, 92);
  ctx.save(); ctx.font = `400 ${size}px 'Archivo Black'`;
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').toUpperCase()), ws = toks.map((q) => ctx.measureText(q).width), sp = size * 0.32;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1), k = Math.min(1, 940 / tot);
  ctx.translate(W / 2, 1585); ctx.scale(k, k); ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], a = popIn(t, w.s - 0.07, 4, 0.55), now = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e + 0.1);
    if (a > 0) {
      ctx.save(); ctx.translate(x + ws[i] / 2, 0); const s = (now ? 1.08 : 1) * (0.7 + 0.3 * Math.min(1.2, a)); ctx.scale(s, s); ctx.rotate(now ? -0.03 : 0);
      if (now) { ctx.fillStyle = PPKIT.accent ?? C.yellow; ctx.beginPath(); ctx.roundRect(-ws[i] / 2 - 18, -size * 0.66, ws[i] + 36, size * 1.32, 18); ctx.fill(); ctx.fillStyle = C.ink; ctx.fillText(q, 0, 4); }
      else { ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.strokeText(q, 0, 4); ctx.fillStyle = C.white; ctx.fillText(q, 0, 4); }
      ctx.restore();
    }
    x += ws[i] + sp;
  });
  ctx.restore();
}
function renderAt(t) {
  const ctx = PP.ctx;
  ctx.setTransform(PP.stage.width / W, 0, 0, PP.stage.height / H, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const sc = sceneAt(PP.scenes, t), i = PP.scenes.indexOf(sc);
  if (i > 0 && sc.tr !== 'cut' && t < sc.T.at + TR) {
    drawScene(ctx, PP.scenes[i - 1], t);
    const def = PPKIT.scenes[sc.type], from = def.from ? def.from(sc) : [540, 960], k = ease.inOut(inv(sc.T.at, sc.T.at + TR, t));
    const R = Math.hypot(Math.max(from[0], W - from[0]), Math.max(from[1], H - from[1])) * k;
    ctx.save(); ctx.beginPath(); ctx.arc(from[0], from[1], Math.max(1, R), 0, TAU); ctx.clip(); drawScene(ctx, sc, t); ctx.restore();
    ctx.save(); ctx.strokeStyle = C.white; ctx.lineWidth = 18 * (1 - k); ctx.beginPath(); ctx.arc(from[0], from[1], Math.max(1, R), 0, TAU); ctx.stroke(); ctx.restore();
  } else drawScene(ctx, sc, t);
  ppCaption(ctx, t);
}
function renderFrame(t) {
  const mb = SPEC && SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 4;
  if (n <= 1) return renderAt(t);
  if (!PP.acc) { PP.acc = document.createElement('canvas'); PP.acc.width = PP.stage.width; PP.acc.height = PP.stage.height; }
  const a = PP.acc.getContext('2d'), sh = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) { renderAt(Math.max(0, t + ((k + 0.5) / n - 0.5) * sh)); a.globalAlpha = 1 / (k + 1); a.drawImage(PP.stage, 0, 0); }
  PP.ctx.setTransform(1, 0, 0, 1, 0, 0); PP.ctx.globalAlpha = 1; PP.ctx.drawImage(PP.acc, 0, 0);
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  PP.scenes = sceneList(spec.scenes);
  if (PPKIT.build) PPKIT.build();
  PP.scenes.forEach((sc, i) => {
    const def = PPKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown pop scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    if (i > 0 && sc.tr !== 'cut') sfx('whoosh', sc.T.at - 0.08);
    mark(sc.T.at, 0.4);
  });
  if (PPKIT.sfx) PPKIT.sfx(sfx);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 14);
  SCN.start = PP.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => PP.scenes.flatMap((s) => (PPKIT.scenes[s.type].review ? PPKIT.scenes[s.type].review(s) : [s.T.at + 0.6, (s.T.at + s.T.end) / 2]))
  .map((t) => +Math.min(t, DURATION - 0.05).toFixed(2));

async function boot() {
  PP.stage = document.getElementById('stage');
  PP.stage.width = RENDER_W; PP.stage.height = Math.round((RENDER_W * H) / W);
  PP.ctx = PP.stage.getContext('2d');
  await Promise.all(["400 96px 'Archivo Black'", "800 40px 'Inter'", "400 60px 'Caveat Brush'"].map((f) => document.fonts.load(f, 'AaBb?!')));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/pp-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  initShort(spec, words);
  renderFrame(0.5);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
