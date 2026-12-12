// Shared runtime for the smooth test styles (clay, flat, motion): boot, motion-blurred renderFrame(t), live playback,
// spring maths and soft word-by-word captions. A style sets PROTO.init (async, optional) and PROTO.draw(ctx, t), where
// ctx is a 1080x1920 Canvas 2D context. short.json "motionBlur": {samples, shutter} as in the other styles.
'use strict';

const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const PROTO = { init: null, draw: null, fonts: ["400 96px 'Archivo Black'", "800 40px 'Inter'", "600 40px 'Inter'", "300 40px 'Inter'", "400 40px 'Bebas Neue'"] };

// damped spring 0 -> 1 started at t0 (f: Hz, z: damping ratio; z < 1 overshoots)
function spring(t, t0, f = 2.2, z = 0.5) {
  const x = t - t0; if (x <= 0) return 0;
  const w = TAU * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + ((z * w) / wd) * Math.sin(wd * x));
}
// spring between two values, keyed: [[t0, value], [t1, value], ...]
function springKeys(t, keys, f = 2.2, z = 0.6) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * spring(t, keys[i][0], f, z);
  return v;
}
// smooth keyed tween with easing: [[t, value], ...]
function tweenKeys(t, keys, fn = ease.inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], fn(inv(keys[i - 1][0], keys[i][0], t)));
  return keys[keys.length - 1][1];
}
const mix = (a, b, k) => a + (b - a) * k;
if (typeof makeCanvas === 'undefined') window.makeCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });  // shortkit grain
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// soft captions: each word rises in on a spring as it is spoken; the spoken word takes the hot colour.
// o: { y, size, font, fill, hot, shadow, box, upper }
function softCaption(ctx, t, o = {}) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.06 && t < c.e + 0.12);
  if (!ch) return;
  const out = prog(t, ch.e - 0.02, ch.e + 0.12, ease.in);
  const size = o.size || 84;
  ctx.save();
  ctx.font = `${o.weight || 400} ${size}px '${o.font || 'Archivo Black'}'`;
  const toks = ch.words.map((w) => { const q = w.w.replace(/["“”]/g, ''); return o.upper === false ? q : q.toUpperCase(); });
  const ws = toks.map((q) => ctx.measureText(q).width), sp = size * 0.28, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, (o.maxW || 940) / tot);
  ctx.translate(W / 2, (o.y ?? 1420) - out * 24); ctx.scale(k, k); ctx.globalAlpha = 1 - out;
  ctx.textBaseline = 'middle';
  if (o.box) { ctx.fillStyle = o.box; ctx.beginPath(); ctx.roundRect(-tot / 2 - size * 0.45, -size * 0.75, tot + size * 0.9, size * 1.5, size * 0.75); ctx.fill(); }
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], a = spring(t, w.s - 0.08, 3.2, 0.62), now = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e);
    ctx.save();
    ctx.globalAlpha *= clamp(a * 1.4);
    ctx.translate(x + ws[i] / 2, (1 - a) * size * 0.45); ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a);
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(q, -ws[i] / 2 + size * 0.04, size * 0.07); }
    ctx.fillStyle = now && o.hot ? o.hot : o.fill || '#fff';
    ctx.fillText(q, -ws[i] / 2, 0);
    ctx.restore();
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- frame + boot

const STAGE = document.getElementById('stage');
STAGE.width = RENDER_W; STAGE.height = Math.round((RENDER_W * H) / W);
const SCTX = STAGE.getContext('2d');
let ACC = null;

function renderAt(t) {
  SCTX.setTransform(STAGE.width / W, 0, 0, STAGE.height / H, 0, 0);
  SCTX.globalAlpha = 1; SCTX.globalCompositeOperation = 'source-over';
  PROTO.draw(SCTX, t);
}
// motion blur: average `samples` renders across the shutter (fraction of a frame)
function renderFrame(t) {
  const mb = SPEC && SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 4;
  if (n <= 1) return renderAt(t);
  if (!ACC) { ACC = document.createElement('canvas'); ACC.width = STAGE.width; ACC.height = STAGE.height; }
  const a = ACC.getContext('2d'), sh = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) {
    renderAt(Math.max(0, t + ((k + 0.5) / n - 0.5) * sh));
    a.globalAlpha = 1 / (k + 1); a.drawImage(STAGE, 0, 0);
  }
  SCTX.setTransform(1, 0, 0, 1, 0, 0); SCTX.globalAlpha = 1; SCTX.drawImage(ACC, 0, 0);
}
window.renderFrame = renderFrame;

async function bootProto() {
  await Promise.all(PROTO.fonts.map((f) => document.fonts.load(f, 'AaBb?!')));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  initWords(spec, words);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 14);
  if (PROTO.init) await PROTO.init(spec);
  renderAt(0.5);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderAt(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderAt(Number(params.get('t') || 0.9));
}
window.addEventListener('load', () => bootProto().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); }));
