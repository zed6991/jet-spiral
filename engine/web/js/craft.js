// "Craft" style: paper-craft stop-motion (vertical Shorts), Canvas 2D.
// Every element is a hand-cut piece of coloured paper: jittered cut edges, an optional white torn rim, paper grain
// that travels with the piece, and a soft drop shadow whose size comes from the piece's height above the table.
// Animation runs "on twos" at 12 fps with a per-frame boil (tiny shifts, as if each frame were re-placed by hand).
// Scenes are sheets of paper that slide in over each other. A film is a kit: js/cr-<kit>.js -> CRKIT.scenes.
'use strict';

const CR = { c: null, scenes: [], grain: null, grainPat: null };
const CRKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;
const STOP = 12;
const stopT = (t) => Math.floor(t * STOP + 1e-6) / STOP;
const PAL = {
  mustard: '#f2b134', teal: '#2a9d8f', coral: '#e76f51', peach: '#f4a261', cream: '#f6efe2', ink: '#22223b', lav: '#b8b3e9',
  green: '#8ab17d', kraft: '#c9a27a', red: '#d62828', white: '#fbf8f1', navy: '#264653', sky: '#9fd3e6', pink: '#f7b2bd',
};
const FONTS = { block: "'Archivo Black'", hand: "'Caveat Brush'", note: "'Patrick Hand'", sans: "'Inter'" };

// ---------------------------------------------------------------- paper pieces

function makeGrain() {
  const g = document.createElement('canvas'); g.width = g.height = 512;
  const x = g.getContext('2d'), R = rng(77);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  const img = x.getImageData(0, 0, 512, 512), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (R() - 0.5) * 34; d[i] = d[i + 1] = d[i + 2] = v; }
  x.putImageData(img, 0, 0);
  x.globalAlpha = 0.18; x.lineWidth = 1;
  for (let i = 0; i < 900; i++) {  // fibres
    const px = R() * 512, py = R() * 512, a = R() * TAU, l = 6 + R() * 22;
    x.strokeStyle = R() < 0.5 ? '#ffffff' : '#3a3a3a';
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  CR.grain = g;
}

// hand-cut outline: subdivide each edge and nudge points sideways (seeded, so the same piece keeps its cut)
function cutPts(pts, seed, amp = 1.6, step = 14) {
  const R = rng(seed), out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / step)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let k = 0; k < n; k++) {
      const f = k / n, j = k === 0 ? 0 : (R() - 0.5) * 2 * amp;
      out.push([lerp(a[0], b[0], f) + nx * j, lerp(a[1], b[1], f) + ny * j]);
    }
  }
  return out;
}
function pathOf(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function grainFill(c, ox, oy) {
  if (!CR.grainPat) CR.grainPat = c.createPattern(CR.grain, 'repeat');
  const m = new DOMMatrix([1, 0, 0, 1, ox, oy]);
  CR.grainPat.setTransform(m);
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha *= 0.55; c.fillStyle = CR.grainPat; c.fill(); c.restore();
}

// draw a paper piece (pts in local coords around 0,0). o: {depth, torn, seed, amp, shade}
function piece(c, pts, color, o = {}) {
  const seed = o.seed ?? 1, depth = o.depth ?? 1;
  const cut = cutPts(pts, seed, o.amp ?? 1.6);
  if (o.torn) {  // white fibrous rim of torn paper, slightly larger and rougher
    const rim = cutPts(pts.map(([x, y]) => { const l = Math.hypot(x, y) || 1; return [x + (x / l) * o.torn, y + (y / l) * o.torn]; }), seed + 9, (o.amp ?? 1.6) + 2.4, 7);
    c.save(); shadow(c, depth); pathOf(c, rim); c.fillStyle = PAL.white; c.fill(); c.restore();
    pathOf(c, cut); c.fillStyle = color; c.fill(); grainFill(c, seed * 37, seed * 53);
  } else {
    c.save(); shadow(c, depth); pathOf(c, cut); c.fillStyle = color; c.fill(); c.restore();
    pathOf(c, cut); grainFill(c, seed * 37, seed * 53);
  }
  if (o.shade) {  // soft fold shading
    c.save(); pathOf(c, cut); c.clip();
    const g = c.createLinearGradient(-200, -200, 200, 200); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
    c.fillStyle = g; c.fillRect(-2000, -2000, 4000, 4000); c.restore();
  }
}
function shadow(c, depth) {
  c.shadowColor = `rgba(45,28,12,${0.22 + 0.06 * depth})`;
  c.shadowBlur = 4 + depth * 5; c.shadowOffsetX = 1.5 + depth * 2.2; c.shadowOffsetY = 2.5 + depth * 3.8;
}

// shape builders (local coords, centred)
const P = {
  rect: (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
  rrect: (w, h, r) => { const o = []; const q = (cx, cy, a0) => { for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    q(w / 2 - r, h / 2 - r, 0); q(-w / 2 + r, h / 2 - r, Math.PI / 2); q(-w / 2 + r, -h / 2 + r, Math.PI); q(w / 2 - r, -h / 2 + r, Math.PI * 1.5); return o; },
  circle: (r, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]),
  ellipse: (rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * rx, Math.sin((i / n) * TAU) * ry]),
  poly: (pts) => pts,
  star: (r1, r2, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU - Math.PI / 2, r = i % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  gear: (r, teeth = 10, d = 0.22) => { const o = []; const n = teeth * 4; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = i % 4; o.push([Math.cos(a) * r * (k < 2 ? 1 : 1 - d), Math.sin(a) * r * (k < 2 ? 1 : 1 - d)]); } return o; },
};

// place a piece with hand-placed boil: pos jitter per stop-frame, seeded per piece
function place(c, x, y, rot, s, seed, t, fn) {
  const f = Math.floor(t * STOP + 1e-6), R = rng(seed * 131 + f * 7);
  c.save(); c.translate(x + (R() - 0.5) * 2.2, y + (R() - 0.5) * 2.2); c.rotate(rot + (R() - 0.5) * 0.008); c.scale(s, s);
  fn(c); c.restore();
}

// a word on a paper strip
function strip(c, str, o = {}) {
  const size = o.size || 64, font = o.font || FONTS.block, padX = o.padX ?? size * 0.45, padY = o.padY ?? size * 0.3;
  c.save(); c.font = `${o.weight || 400} ${size}px ${font}`; c.letterSpacing = (o.ls || 0) + 'px';
  const w = c.measureText(str).width; c.restore();
  piece(c, P.rect(w + padX * 2, size + padY * 2), o.bg || PAL.white, { seed: o.seed ?? strSeed(str), depth: o.depth ?? 1, torn: o.torn, amp: 1.2 });
  c.save(); c.font = `${o.weight || 400} ${size}px ${font}`; c.letterSpacing = (o.ls || 0) + 'px';
  c.fillStyle = o.fg || PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, 0, size * 0.04); c.restore();
  return w + padX * 2;
}
// handwritten text straight on paper (no strip)
function hand(c, str, x, y, o = {}) {
  c.save(); c.font = `${o.size || 56}px ${o.font || FONTS.hand}`; c.fillStyle = o.color || PAL.ink; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.rot) { c.translate(x, y); c.rotate(o.rot); c.fillText(str, 0, 0); } else c.fillText(str, x, y);
  c.restore();
}
const slideK = (t, at, dur = 0.5) => ease.inOut(clamp((stopT(t) - at) / dur));

// ---------------------------------------------------------------- captions on paper strips

function drawCaption(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const size = 50, keys = new Set((SPEC.keywords || []).map(normTok));
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  c.save(); c.font = `400 ${size}px ${FONTS.block}`;
  const ws = toks.map((q) => c.measureText(q).width), sp = size * 0.32, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, 900 / tot);
  c.translate(W / 2, SPEC.captionY || 1640); c.scale(k, k);
  piece(c, P.rect(tot + 60, size + 34), PAL.white, { seed: Math.round(ch.s * 10), depth: 1.2, amp: 1.4 });
  c.textBaseline = 'middle';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, hot = keys.has(normTok(w.w));
    if (hot && on) { c.fillStyle = 'rgba(242,177,52,0.75)'; c.fillRect(x - 6, 2, ws[i] + 12, size * 0.42); }
    c.fillStyle = on ? PAL.ink : 'rgba(34,34,59,0.35)'; c.fillText(q, x, 3);
    x += ws[i] + sp;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

function renderFrame(t) {
  const c = CR.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  const i = CR.scenes.findIndex((s, k) => t >= s.T.at && (k === CR.scenes.length - 1 || t < CR.scenes[k + 1].T.at));
  const cur = CR.scenes[Math.max(0, i)], prev = CR.scenes[i - 1];
  const SL = 0.42, k = prev ? slideK(t, cur.T.at, SL) : 1;
  if (prev && k < 1) drawScene(c, prev, t);
  c.save();
  if (k < 1) {
    const dir = cur.from || 'right', off = (1 - k) * 1.06;
    c.translate(dir === 'right' ? off * W : dir === 'left' ? -off * W : 0, dir === 'up' ? -off * H : dir === 'down' ? off * H : 0);
    c.save(); c.shadowColor = 'rgba(30,18,6,0.45)'; c.shadowBlur = 40; c.shadowOffsetX = -12; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
  }
  drawScene(c, cur, t);
  c.restore();
  drawCaption(c, t);
  // table light: warm vignette
  const g = c.createRadialGradient(W / 2, H * 0.42, H * 0.25, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(60,35,10,0.32)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (CRKIT.over) CRKIT.over(c, t);
}
function drawScene(c, sc, t) {
  const def = CRKIT.scenes[sc.type];
  c.save();
  piece(c, [[-30, -30], [W + 30, -30], [W + 30, H + 30], [-30, H + 30]], sc.sheet || PAL.cream, { seed: strSeed(sc.type), depth: 0, amp: 0 });
  def.draw(c, sc, t, t - sc.T.at);
  c.restore();
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  CR.scenes = sceneList(spec.scenes);
  for (const sc of CR.scenes) {
    const def = CRKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown craft scene type "${sc.type}"`);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.42);
    if (sc !== CR.scenes[0]) sfx('whoosh', sc.T.at, { gain: -14 });
  }
  SCN.chunks = captionChunks(3, 20);
  SCN.start = CR.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => CR.scenes.flatMap((s) => (CRKIT.scenes[s.type].review ? CRKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  CR.c = canvas.getContext('2d');
  makeGrain();
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/cr-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  await Promise.all(["40px 'Archivo Black'", "40px 'Caveat Brush'", "40px 'Patrick Hand'", "800 40px 'Inter'"].map((f) => document.fonts.load(f, 'AaBb09')));
  initShort(spec, words);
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
