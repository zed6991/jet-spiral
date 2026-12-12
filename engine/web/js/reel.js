// "Reel" style: a fast-cut vertical edit of real footage (b-roll found by tools/broll.py) under a glassy motion-graphics HUD.
// short.json "clips": [{ id, at: cue, tr?: cut|whip|zoom|glitch|flash, push?: 0.06, drift?: [dx, dy], hold?: cue }]
//   frames come from short/broll/<id>/NNNN.jpg (1080x1920, 30 fps; manifest.json lists them).
// A kit (js/rl-<kit>.js, short.json "kit") draws the overlays: RLKIT.prep() books cues + sounds, RLKIT.draw(c, t) paints.
// Finish: grade (contrast, teal shadows / warm highlights), halation glow, vignette, grain, captions with keyword colour.
'use strict';

const RL = { c: null, clips: [], cache: new Map(), glow: null, gx: null, soft: null, sx: null, tmp: null, tx: null, grain: [], frame: null };
const RLKIT = { prep: null, draw: null, captionY: null, captions: true };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const RS = RENDER_W / W;
const UI = { accent: '#6CF2FF', warm: '#FFC24B', good: '#5BFF9E', bad: '#FF4D5E', ink: '#0A0E14', white: '#F4F7FA', mute: 'rgba(244,247,250,0.62)' };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function loadImg(src) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('image ' + src)); im.src = src; });
}

// ---------------------------------------------------------------- footage

function clipIndexAt(t) { let i = RL.clips.length - 1; while (i > 0 && t < RL.clips[i].T.at) i--; return i; }

async function frameOf(clip, t) {
  if (!clip.frames) return null;
  const hold = clip.T.hold != null && t > clip.T.hold ? clip.T.hold : t;      // freeze-frame from "hold" on
  const idx = clamp(Math.floor((hold - clip.T.at) * FPS + 1e-4) + 1, 1, clip.frames);
  const key = clip.id + ':' + idx;
  let im = RL.cache.get(key);
  if (!im) {
    im = await loadImg(`short/broll/${clip.id}/${String(idx).padStart(4, '0')}.jpg`);
    RL.cache.set(key, im);
    while (RL.cache.size > 12) RL.cache.delete(RL.cache.keys().next().value);
  }
  return im;
}

// one clip, full frame, with its slow push-in / drift and an optional extra transform
function drawClip(c, im, clip, t, o = {}) {
  if (!im) { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); return; }
  const span = Math.max(0.5, clip.T.end - clip.T.at);
  const k = ease.inOutSine(clamp((t - clip.T.at) / span));
  const s = (1 + (clip.push ?? 0.06) * k) * (o.scale || 1);
  const [dx, dy] = clip.drift || [0, 0];
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  c.translate(W / 2 + (o.x || 0) + dx * k, H / 2 + (o.y || 0) + dy * k);
  c.scale(s, s);
  if (o.filter) c.filter = o.filter;
  c.drawImage(im, -W / 2, -H / 2, W, H);
  c.restore();
}

// directional motion blur: squash the frame to a few pixels wide, stretch it back (horizontal-only smear), mix over the sharp frame
function smear(c, im, clip, t, x, amount) {
  drawClip(c, im, clip, t, { x });
  const k = clamp(amount / 260);
  if (k < 0.05 || !im) return;
  const sx = RL.smear.getContext('2d');
  sx.clearRect(0, 0, RL.smear.width, RL.smear.height);
  sx.drawImage(im, 0, 0, RL.smear.width, RL.smear.height);
  c.save(); c.globalAlpha = Math.min(1, k * 1.3); c.imageSmoothingQuality = 'high';
  c.drawImage(RL.smear, x - W * 0.15 * k, 0, W * (1 + 0.3 * k), H);
  c.restore();
}

const TR = { whip: 0.24, zoom: 0.3, glitch: 0.16, flash: 0.2, cut: 0.32 };

async function drawFootage(c, t) {
  const i = clipIndexAt(t), cur = RL.clips[i], next = RL.clips[i + 1], prev = RL.clips[i - 1];
  // incoming whip / zoom transitions start a little before the cut
  if (next && (next.tr === 'whip' || next.tr === 'zoom') && t > next.T.at - TR[next.tr] / 2) return transition(c, cur, next, t);
  if (prev && (cur.tr === 'whip' || cur.tr === 'zoom') && t < cur.T.at + TR[cur.tr] / 2) return transition(c, prev, cur, t);
  const im = await frameOf(cur, t), lt = t - cur.T.at;
  const tr = i > 0 ? cur.tr || 'cut' : 'none';
  if (tr === 'cut') drawClip(c, im, cur, t, { scale: 1 + 0.07 * (1 - ease.out(clamp(lt / TR.cut))) });
  else drawClip(c, im, cur, t);
  if (tr === 'glitch' && lt < TR.glitch) glitchFx(c, im, cur, t, 1 - lt / TR.glitch);
  if (tr === 'flash' && lt < TR.flash) { c.fillStyle = `rgba(255,255,255,${0.75 * (1 - lt / TR.flash)})`; c.fillRect(0, 0, W, H); }
}

async function transition(c, a, b, t) {
  const d = TR[b.tr], p = clamp((t - (b.T.at - d / 2)) / d);
  const [ia, ib] = await Promise.all([frameOf(a, t), frameOf(b, t)]);
  if (b.tr === 'whip') {
    const dir = b.dir || 1, e = ease.inOut(p), blur = Math.sin(p * Math.PI) * 260;
    smear(c, ia, a, t, -dir * e * W, blur);
    smear(c, ib, b, t, dir * (1 - e) * W, blur);
  } else {   // zoom: punch through the outgoing shot into the next
    if (p < 0.5) drawClip(c, ia, a, t, { scale: 1 + ease.in(p * 2) * 0.9, filter: `blur(${(p * 2 * 14).toFixed(1)}px)` });
    else drawClip(c, ib, b, t, { scale: 1.35 - ease.out((p - 0.5) * 2) * 0.35, filter: `blur(${((1 - p) * 2 * 14).toFixed(1)}px)` });
    c.fillStyle = `rgba(255,255,255,${0.35 * Math.sin(p * Math.PI)})`; c.fillRect(0, 0, W, H);
  }
}

// RGB split + slice jitter on the incoming shot
function glitchFx(c, im, clip, t, k) {
  const R = rng(Math.floor(t * FPS) * 7 + 3), x = RL.tx;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, RL.tmp.width, RL.tmp.height);
  x.drawImage(c.canvas, 0, 0, RL.tmp.width, RL.tmp.height);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const cw = c.canvas.width, ch = c.canvas.height;
  for (let s = 0; s < 7; s++) {
    const y = Math.floor(R() * ch), h = Math.floor((0.02 + R() * 0.08) * ch), off = (R() - 0.5) * 120 * k * RS;
    c.drawImage(RL.tmp, 0, y, cw, h, off, y, cw, h);
  }
  // colour fringes: a red-shifted copy one way, a cyan-shifted copy the other
  c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.4 * k;
  c.filter = 'sepia(1) saturate(9) hue-rotate(-45deg) brightness(0.8)'; c.drawImage(RL.tmp, 16 * k * RS, 0);
  c.filter = 'sepia(1) saturate(9) hue-rotate(150deg) brightness(0.8)'; c.drawImage(RL.tmp, -16 * k * RS, 0);
  c.restore();
}

// ---------------------------------------------------------------- finish

function grade(c, t) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const cw = c.canvas.width, ch = c.canvas.height;
  // soft copy of the plain footage: halation glow now, frosted glass for HUD panels later
  RL.sx.filter = 'blur(5px)'; RL.sx.drawImage(c.canvas, 0, 0, RL.soft.width, RL.soft.height); RL.sx.filter = 'none';
  RL.gx.filter = 'blur(9px) brightness(1.15)'; RL.gx.drawImage(c.canvas, 0, 0, RL.glow.width, RL.glow.height); RL.gx.filter = 'none';
  // contrast + slight desaturation baked by redrawing through a filter
  c.filter = 'contrast(1.12) saturate(0.88) brightness(0.93)'; c.drawImage(c.canvas, 0, 0); c.filter = 'none';
  // split tone: teal shadows, warm highlights
  c.globalCompositeOperation = 'soft-light';
  const g = c.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, 'rgba(0,120,150,0.55)'); g.addColorStop(1, 'rgba(255,140,60,0.35)');
  c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.2;
  c.drawImage(RL.glow, 0, 0, cw, ch);
  c.restore();
  c.save();
  // top/bottom falloff so the HUD and captions read on any shot
  const v = c.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, 'rgba(4,6,10,0.55)'); v.addColorStop(0.18, 'rgba(4,6,10,0.0)'); v.addColorStop(0.6, 'rgba(4,6,10,0.0)'); v.addColorStop(1, 'rgba(4,6,10,0.7)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.75);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  c.restore();
}

function grain(c, t) {
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.09;
  const g = RL.grain[Math.floor(t * FPS) % RL.grain.length];
  for (let x = 0; x < W; x += 256) for (let y = 0; y < H; y += 256) c.drawImage(g, x, y);
  c.restore();
}

// ---------------------------------------------------------------- HUD toolkit (used by kits)

// appear/disappear envelope: 0 -> 1 over `inD` after `a`, back to 0 over `outD` after `b`
function env(t, a, b = Infinity, inD = 0.3, outD = 0.25) { return Math.min(ease.out(clamp((t - a) / inD)), 1 - ease.inOut(clamp((t - b) / outD))); }

function font(c, size, weight = 600, face = 'Inter') { c.font = `${weight} ${size}px '${face}'`; }

// frosted glass panel: blurred footage behind, dark tint, hairline border, top sheen
function glass(c, x, y, w, h, r = 28, o = {}) {
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = 'rgba(0,0,0,0.01)'; c.fill();
  c.shadowColor = 'transparent';
  c.clip();
  c.globalAlpha = o.alpha ?? 1;
  c.drawImage(RL.soft, 0, 0, W, H);
  c.fillStyle = o.tint || 'rgba(12,16,24,0.62)'; c.fillRect(x, y, w, h);
  const sh = c.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)');
  c.fillStyle = sh; c.fillRect(x, y, w, h);
  c.restore();
  c.save(); c.globalAlpha = o.alpha ?? 1;
  c.beginPath(); c.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  c.lineWidth = 1.5; c.strokeStyle = o.border || 'rgba(255,255,255,0.18)'; c.stroke();
  c.restore();
}

// scale+fade a block in around its centre: run draw() inside
function popIn(c, k, cx, cy, draw, from = 0.86) {
  if (k <= 0.001) return;
  c.save(); c.globalAlpha *= clamp(k * 1.4);
  const s = lerp(from, 1, ease.back(clamp(k), 1.6));
  c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy);
  draw(); c.restore();
}

function text(c, s, x, y, size, o = {}) {
  font(c, size, o.weight ?? 600, o.face); c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'middle';
  c.letterSpacing = (o.ls || 0) + 'px'; c.fillStyle = o.color || UI.white;
  if (o.glow) { c.save(); c.shadowColor = o.glow; c.shadowBlur = 24; c.fillText(s, x, y); c.restore(); }
  else c.fillText(s, x, y);
  c.letterSpacing = '0px';
  return c.measureText(s).width;
}

// typed string with caret; returns chars shown
function typing(c, s, x, y, size, t, a, b, o = {}) {
  const n = t < a ? 0 : Math.min(s.length, Math.round(((t - a) / Math.max(0.05, b - a)) * s.length));
  const shown = s.slice(0, n);
  const w = n ? text(c, shown, x, y, size, o) : 0;
  if (o.caret !== false && (n < s.length || Math.floor(t * 2.2) % 2 === 0)) { c.fillStyle = o.caretColor || UI.accent; c.fillRect(x + w + 4, y - size * 0.55, 4, size * 1.1); }
  return n;
}

function chip(c, s, x, y, o = {}) {
  const size = o.size || 30;
  font(c, size, o.weight ?? 800, o.face); c.letterSpacing = (o.ls ?? 3) + 'px';
  const w = c.measureText(s).width + size * 1.4, h = size * 1.9;
  const x0 = o.align === 'center' ? x - w / 2 : x;
  c.save(); c.beginPath(); c.roundRect(x0, y - h / 2, w, h, h / 2);
  c.fillStyle = o.fill || UI.accent; c.fill(); c.restore();
  c.letterSpacing = '0px';
  text(c, s, x0 + w / 2, y + 1, size, { align: 'center', weight: o.weight ?? 800, color: o.color || UI.ink, ls: o.ls ?? 3, face: o.face });
  return w;
}

// simple line icons (stroke in the current strokeStyle), centred at x, y, size s
const ICON = {
  globe(c, x, y, s) { c.beginPath(); c.arc(x, y, s / 2, 0, TAU); c.moveTo(x - s / 2, y); c.lineTo(x + s / 2, y); c.ellipse(x, y, s / 4.5, s / 2, 0, 0, TAU); c.stroke(); },
  search(c, x, y, s) { c.beginPath(); c.arc(x - s * 0.08, y - s * 0.08, s * 0.32, 0, TAU); c.moveTo(x + s * 0.16, y + s * 0.16); c.lineTo(x + s * 0.45, y + s * 0.45); c.stroke(); },
  keys(c, x, y, s) {
    c.beginPath(); c.roundRect(x - s / 2, y - s * 0.32, s, s * 0.64, s * 0.1); c.stroke();
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) c.fillRect(x - s * 0.36 + k * s * 0.22, y - s * 0.16 + r * s * 0.18, s * 0.1, s * 0.08);
    c.fillRect(x - s * 0.22, y + s * 0.16, s * 0.44, s * 0.06);
  },
  check(c, x, y, s) { c.beginPath(); c.moveTo(x - s * 0.35, y); c.lineTo(x - s * 0.1, y + s * 0.25); c.lineTo(x + s * 0.38, y - s * 0.3); c.stroke(); },
  cross(c, x, y, s) { c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.3); c.lineTo(x + s * 0.3, y + s * 0.3); c.moveTo(x + s * 0.3, y - s * 0.3); c.lineTo(x - s * 0.3, y + s * 0.3); c.stroke(); },
  plane(c, x, y, s) {
    c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.beginPath();
    c.moveTo(0, -s * 0.5); c.quadraticCurveTo(s * 0.07, -s * 0.45, s * 0.07, -s * 0.25); c.lineTo(s * 0.5, s * 0.05); c.lineTo(s * 0.5, s * 0.14);
    c.lineTo(s * 0.07, 0.02 * s); c.lineTo(s * 0.07, s * 0.3); c.lineTo(s * 0.2, s * 0.42); c.lineTo(s * 0.2, s * 0.5); c.lineTo(0, s * 0.44);
    c.lineTo(-s * 0.2, s * 0.5); c.lineTo(-s * 0.2, s * 0.42); c.lineTo(-s * 0.07, s * 0.3); c.lineTo(-s * 0.07, 0.02 * s); c.lineTo(-s * 0.5, s * 0.14);
    c.lineTo(-s * 0.5, s * 0.05); c.lineTo(-s * 0.07, -s * 0.25); c.quadraticCurveTo(-s * 0.07, -s * 0.45, 0, -s * 0.5); c.fill(); c.restore();
  },
  cursor(c, x, y, s) {
    c.save(); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + s); c.lineTo(x + s * 0.28, y + s * 0.74); c.lineTo(x + s * 0.48, y + s * 1.12);
    c.lineTo(x + s * 0.62, y + s * 1.05); c.lineTo(x + s * 0.42, y + s * 0.68); c.lineTo(x + s * 0.76, y + s * 0.66); c.closePath();
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 10; c.fill(); c.shadowColor = 'transparent';
    c.lineWidth = 2.5; c.strokeStyle = '#000'; c.stroke(); c.restore();
  },
};

// ---------------------------------------------------------------- captions

function captions(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch) return;
  const size = 78, y = RLKIT.captionY ? RLKIT.captionY(t) : H * 0.745;
  c.save();
  font(c, size, 400, 'Archivo Black');
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  const ws = toks.map((q) => c.measureText(q).width), gap = size * 0.28, total = ws.reduce((a, b) => a + b, 0) + gap * (toks.length - 1);
  const k = Math.min(1, 940 / total) * lerp(0.9, 1, ease.back(clamp((t - ch.s + 0.04) / 0.18), 2));
  c.translate(W / 2, y); c.scale(k, k); c.textBaseline = 'middle';
  let x = -total / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03;
    const key = (SPEC.keywords || []).includes(normTok(w.w));
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 18; c.shadowOffsetY = 4;
    c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(q, x, 0);
    c.shadowColor = 'transparent';
    c.fillStyle = !on ? 'rgba(255,255,255,0.45)' : key ? UI.accent : '#fff';
    c.fillText(q, x, 0);
    c.restore();
    x += ws[i] + gap;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

async function renderFrame(t) {
  const c = RL.c;
  c.setTransform(RS, 0, 0, RS, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  await drawFootage(c, t);
  grade(c, t);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  if (RLKIT.draw) RLKIT.draw(c, t);
  if (RLKIT.captions !== false) captions(c, t);
  grain(c, t);
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words, manifest) {
  initWords(spec, words);
  const have = Object.fromEntries((manifest.clips || []).map((m) => [m.id, m]));
  RL.clips = sceneList(spec.clips || []);
  for (const cl of RL.clips) {
    cl.frames = have[cl.id]?.frames || 0;
    if (cl.hold) cl.T.hold = cue(cl.hold);
    if (!cl.frames) console.warn(`no footage for clip ${cl.id} (run tools/broll.py)`);
    mark(cl.T.at, 0.3);
    if (cl.tr === 'whip' || cl.tr === 'zoom') sfx('whoosh', cl.T.at - 0.12, { gain: -20 });
    if (cl.tr === 'glitch') sfx('glitch', cl.T.at, { gain: -22 });
  }
  SPEC.keywords = (spec.keywords || []).map(normTok);
  SCN.chunks = captionChunks(3, 18);
  SCN.start = RL.clips[1]?.T.at ?? 0;
  if (RLKIT.prep) RLKIT.prep();
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => RL.clips.map((cl) => cl.T.at + Math.min(0.9, (cl.T.end - cl.T.at) * 0.6));

async function boot() {
  const el = document.getElementById('stage');
  el.width = RENDER_W; el.height = Math.round((RENDER_W * H) / W);
  RL.c = el.getContext('2d');
  RL.glow = canvas(270, 480); RL.gx = RL.glow.getContext('2d');
  RL.soft = canvas(360, 640); RL.sx = RL.soft.getContext('2d');
  RL.tmp = canvas(el.width, el.height); RL.tx = RL.tmp.getContext('2d');
  RL.smear = canvas(24, 480);
  for (let i = 0; i < 4; i++) {
    const g = canvas(256, 256), x = g.getContext('2d'), img = x.createImageData(256, 256), r = rng(77 + i);
    for (let p = 0; p < img.data.length; p += 4) { img.data[p] = img.data[p + 1] = img.data[p + 2] = 128 + (r() + r() - 1) * 90; img.data[p + 3] = 255; }
    x.putImageData(img, 0, 0); RL.grain.push(g);
  }
  const [spec, words, manifest] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json()),
    fetch('short/broll/manifest.json').then((r) => (r.ok ? r.json() : { clips: [] }))]);
  if (spec.kit) {
    await new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = `js/rl-${spec.kit}.js`;
      s.onload = ok; s.onerror = () => fail(new Error(`kit script ${s.src} failed to load`)); document.head.appendChild(s);
    });
  }
  await Promise.all(["400 40px 'Archivo Black'", "800 40px 'Inter'", "600 40px 'Inter'", "300 40px 'Inter'", "400 40px 'Bebas Neue'"].map((f) => document.fonts.load(f, 'AaBb09')));
  initShort(spec, words, manifest);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false, busy = false;
  const loop = () => {
    if (!busy) { busy = true; renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)).finally(() => { busy = false; }); }
    if (playing) requestAnimationFrame(loop);
  };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ Replay'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
