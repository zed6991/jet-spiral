// "Screen" style: a story told entirely on a phone screen (vertical Shorts), Canvas 2D.
// The frame is the phone: rounded glass corners, a camera pill, a live status bar. Scenes are app states (lock screen,
// chat, feed, docs, notes, settings, app switcher) built from UI pieces: notification banners that slide in, chat
// bubbles that spring in, typing dots, tap ripples, toggles, a typing cursor. A virtual camera zooms around the screen.
// A film is a kit: js/sc-<kit>.js -> SCKIT.scenes {draw, prep, sfx, review, cam?}.
'use strict';

const SC = { c: null, scenes: [] };
const SCKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;
const UI = { bg: '#000000', panel: '#1c1c1e', panel2: '#2c2c2e', line: '#38383a', text: '#ffffff', dim: '#8e8e93', blue: '#0a84ff',
  green: '#30d158', red: '#ff453a', yellow: '#ffd60a', orange: '#ff9f0a', pink: '#ff375f', purple: '#bf5af2', teal: '#64d2ff' };
const F = (size, weight = 400) => `${weight} ${size}px 'Inter', 'Apple Color Emoji', sans-serif`;

// ---------------------------------------------------------------- UI pieces

function rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } }
function txt(c, s, x, y, size, color = UI.text, weight = 400, align = 'left', base = 'alphabetic') {
  c.font = F(size, weight); c.fillStyle = color; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y);
}
function wrap(c, s, maxW, size, weight = 400) {
  c.font = F(size, weight); const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const tryS = cur ? cur + ' ' + w : w; if (c.measureText(tryS).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryS; }
  if (cur) lines.push(cur); return lines;
}
// spring pop: 0 -> 1 with a little overshoot
const spring = (t, at, dur = 0.38) => { const k = clamp((t - at) / dur); if (k <= 0) return 0; return 1 - Math.exp(-6 * k) * Math.cos(9 * k) * (1 - k * 0.2) * (k < 1 ? 1 : 0); };
const fadeIn = (t, at, dur = 0.25) => ease.out(clamp((t - at) / dur));

function statusBar(c, t, time, o = {}) {
  const col = o.dark ? '#000' : '#fff';
  txt(c, time, 120, 92, 40, col, 600, 'center');
  // signal, wifi, battery
  for (let i = 0; i < 4; i++) rr(c, 820 + i * 14, 84 - (i + 1) * 8, 9, (i + 1) * 8, 2, col);
  c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(905, 90, 8 + i * 9, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke(); }
  rr(c, 940, 64, 64, 32, 9); c.lineWidth = 3; c.stroke(); rr(c, 945, 69, 54 * (o.battery ?? 0.18), 22, 5, (o.battery ?? 0.18) < 0.2 ? UI.red : col);
  rr(c, 1007, 74, 5, 12, 2, col);
}
function notif(c, t, at, y, icon, iconCol, app, title, body, o = {}) {
  const k = spring(t, at, 0.45); if (k <= 0) return 0;
  const out = o.out != null ? ease.in(clamp((t - o.out) / 0.3)) : 0;
  const yy = lerp(y - 220, y, k) - out * 260, h = body ? 170 : 130;
  c.save(); c.globalAlpha *= clamp(k * 1.5) * (1 - out);
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 30;
  rr(c, 40, yy, W - 80, h, 44, 'rgba(58,58,64,0.88)'); c.shadowBlur = 0;
  rr(c, 72, yy + 34, 80, 80, 20, iconCol); txt(c, icon, 112, yy + 76, 48, '#fff', 600, 'center', 'middle');
  txt(c, app.toUpperCase(), 178, yy + 54, 26, 'rgba(255,255,255,0.6)', 600);
  txt(c, 'now', W - 80, yy + 54, 26, 'rgba(255,255,255,0.6)', 400, 'right');
  txt(c, title, 178, yy + 96, 36, '#fff', 700);
  if (body) txt(c, body, 178, yy + 140, 34, 'rgba(255,255,255,0.85)', 400);
  c.restore();
  return h + 20;
}
function bubble(c, t, at, s, side, y, o = {}) {   // returns height; y = top
  const size = o.size || 52, maxW = 720, lines = wrap(c, s, maxW, size), lh = size * 1.28;
  c.font = F(size); const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 64, h = lines.length * lh + 44;
  const k = spring(t, at, 0.42); if (k <= 0) return h + 18;
  const x = side === 'right' ? W - 50 - w : 50;
  c.save(); c.globalAlpha *= clamp(k * 2);
  const ox = side === 'right' ? x + w : x; c.translate(ox, y + h); c.scale(lerp(0.5, 1, k), lerp(0.5, 1, k)); c.translate(-ox, -(y + h));
  const col = o.color || (side === 'right' ? UI.blue : UI.panel2);
  rr(c, x, y, w, h, 40, col);
  c.beginPath(); if (side === 'right') { c.moveTo(x + w - 30, y + h - 30); c.quadraticCurveTo(x + w + 6, y + h + 4, x + w + 16, y + h); c.quadraticCurveTo(x + w - 6, y + h - 6, x + w - 8, y + h - 40); }
  else { c.moveTo(x + 30, y + h - 30); c.quadraticCurveTo(x - 6, y + h + 4, x - 16, y + h); c.quadraticCurveTo(x + 6, y + h - 6, x + 8, y + h - 40); }
  c.fillStyle = col; c.fill();
  lines.forEach((l, i) => txt(c, l, x + 32, y + 22 + size + i * lh - size * 0.18, size, '#fff'));
  c.restore();
  return h + 18;
}
function typing(c, t, x, y) {
  rr(c, x, y, 150, 86, 40, UI.panel2);
  for (let i = 0; i < 3; i++) { const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - i * 0.9)); c.globalAlpha = a; c.beginPath(); c.arc(x + 44 + i * 31, y + 43, 10, 0, TAU); c.fillStyle = '#aeaeb2'; c.fill(); }
  c.globalAlpha = 1;
}
function tap(c, t, at, x, y) {
  const k = clamp((t - at) / 0.45); if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha = (1 - k) * 0.7; c.beginPath(); c.arc(x, y, 40 + k * 50, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
  c.globalAlpha = (1 - k); c.beginPath(); c.arc(x, y, 34, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); c.restore();
}
function toggle(c, x, y, on, col = UI.green) {
  rr(c, x, y, 130, 78, 39, on > 0.5 ? col : '#39393d');
  c.save(); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 8; c.beginPath(); c.arc(x + 39 + on * 52, y + 39, 33, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore();
}
function cursor(c, t, x, y, h) { if (Math.floor(t * 2.2) % 2 === 0) { c.fillStyle = UI.blue; c.fillRect(x, y - h, 5, h * 1.2); } }
function appHeader(c, title, o = {}) {
  rr(c, 0, 0, W, 300, 0, o.bg || '#0f0f12');
  if (o.back) txt(c, '‹', 50, 230, 80, UI.blue, 300);
  txt(c, title, o.center ? W / 2 : 70, o.center ? 230 : 250, o.center ? 40 : 80, '#fff', 700, o.center ? 'center' : 'left');
  rr(c, 0, 299, W, 2, 0, UI.line);
}

// ---------------------------------------------------------------- captions (video-style subtitles)

function drawCaption(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const keys = new Set((SPEC.keywords || []).map(normTok)), size = 52;
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, ''));
  c.font = F(size, 800); const ws = toks.map((q) => c.measureText(q).width), sp = 16, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const y = SPEC.captionY || 1690; let x = W / 2 - tot / 2;
  c.save(); c.lineJoin = 'round';
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, hot = keys.has(normTok(w.w));
    c.font = F(size, 800); c.textAlign = 'left'; c.textBaseline = 'middle';
    c.lineWidth = 12; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(q, x, y);
    c.fillStyle = on ? (hot ? UI.yellow : '#fff') : 'rgba(255,255,255,0.45)'; c.fillText(q, x, y);
    x += ws[i] + sp;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

function renderFrame(t) {
  const c = SC.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  const i = SC.scenes.findIndex((s, k) => t >= s.T.at && (k === SC.scenes.length - 1 || t < SC.scenes[k + 1].T.at));
  const sc = SC.scenes[Math.max(0, i)], def = SCKIT.scenes[sc.type], lt = t - sc.T.at;
  // app switch: new screen scales up from 0.94 and fades in
  const k = i > 0 ? ease.out(clamp(lt / 0.28)) : 1;
  const cam = def.cam ? def.cam(sc, t) : { x: W / 2, y: H / 2, s: 1 };
  c.save();
  c.translate(W / 2, H / 2); c.scale(lerp(0.94, 1, k) * cam.s, lerp(0.94, 1, k) * cam.s); c.translate(-cam.x, -cam.y);
  if (SCKIT.shake) { const sh = SCKIT.shake(t); if (sh) c.translate(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh * 0.5); }
  c.globalAlpha = k;
  def.draw(c, sc, t, lt);
  c.restore();
  c.globalAlpha = 1;
  if (!def.noStatus) statusBar(c, t, SCKIT.clock ? SCKIT.clock(t) : '11:00', { dark: typeof def.darkStatus === 'function' ? def.darkStatus(sc, t) : def.darkStatus });
  // phone glass: camera pill + rounded corners
  rr(c, W / 2 - 120, 40, 240, 70, 35, '#000');
  c.save(); c.fillStyle = '#000'; c.beginPath(); c.rect(0, 0, W, H); c.roundRect(14, 14, W - 28, H - 28, 110); c.fill('evenodd'); c.restore();
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 3; c.beginPath(); c.roundRect(14, 14, W - 28, H - 28, 110); c.stroke(); c.restore();
  drawCaption(c, t);
  if (SCKIT.over) SCKIT.over(c, t);
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  SC.scenes = sceneList(spec.scenes);
  for (const sc of SC.scenes) {
    const def = SCKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown screen scene type "${sc.type}"`);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.28);
  }
  SCN.chunks = captionChunks(3, 20);
  SCN.start = SC.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => SC.scenes.flatMap((s) => (SCKIT.scenes[s.type].review ? SCKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  SC.c = canvas.getContext('2d');
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/sc-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  await Promise.all(["400 40px 'Inter'", "600 40px 'Inter'", "800 40px 'Inter'", "300 40px 'Inter'"].map((f) => document.fonts.load(f, 'AaBb09')));
  initShort(spec, words);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ Replay'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
