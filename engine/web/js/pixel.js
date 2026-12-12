// "Pixel" style: retro 8-bit game (vertical Shorts). Everything is drawn on a real 270x480 canvas in the PICO-8
// palette with a hand-made 5x7 bitmap font, then scaled 4x with hard pixel edges and given a CRT finish
// (scanlines, phosphor glow, vignette). A film is a kit: js/px-<kit>.js -> PXKIT.scenes {draw, prep, sfx, review}.
'use strict';

const LW = 270, LH = 480;
const PX = { lo: null, l: null, c: null, glow: null, scenes: [] };
const PXKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const PAL = ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
  '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'];
const STEP = 15;                                   // animation steps per second (chunky retro motion)
const pstep = (t) => Math.floor(t * STEP + 1e-6) / STEP;

// ---------------------------------------------------------------- drawing primitives (integer pixels)

function rect(x, y, w, h, col) { PX.l.fillStyle = typeof col === 'number' ? PAL[col] : col; PX.l.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function px(x, y, col) { rect(x, y, 1, 1, col); }
function frame(x, y, w, h, col, t = 1) { rect(x, y, w, t, col); rect(x, y + h - t, w, t, col); rect(x, y, t, h, col); rect(x + w - t, y, t, h, col); }
function line(x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { px(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
function disc(cx, cy, r, col) { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); rect(cx - w, cy + y, w * 2 + 1, 1, col); } }
// sprite: array of strings, chars 0-9a-f = palette index, '.' = transparent
function sprite(rows, x, y, s = 1, flip = false, swap = null) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.' || ch === ' ') return;
    let k = parseInt(ch, 16); if (swap && swap[k] != null) k = swap[k];
    rect(x + (flip ? row.length - 1 - i : i) * s, y + j * s, s, s, k);
  }));
}

// ---------------------------------------------------------------- 5x7 bitmap font

const GLYPH = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100011000101010001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100',
  '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', '!': '00100001000010000100001000000000100',
  '?': '01110100010000100010001000000000100', "'": '00100001000100000000000000000000000', ':': '00000011000110000000011000110000000',
  '-': '00000000000000011111000000000000000', '$': '00100011111010001110001011111000100', '#': '01010010101111101010111110101001010',
  '/': '00001000100001000100010000100010000', '%': '11000110010001000100010001001100011', '+': '00000001000010011111001000010000000',
  '>': '01000001000001000001000100010001000', '<': '00010001000100010000010000010000010', '=': '00000000001111100000111110000000000',
  '(': '00010001000100001000010000010000010', ')': '01000001000001000010000100010001000', '*': '00000101010111011111011101010100000',
  '"': '01010010100000000000000000000000000', '~': '00000000000100010101000100000000000',
  '♥': '00000010101111111111011100010000000', '▶': '01000011000111001111011100110001000',
};
function textW(str, s = 1) { return [...str].length * 6 * s - s; }
function text(str, x, y, col = 7, s = 1, o = {}) {
  str = String(str).toUpperCase();
  let cx = o.align === 'center' ? Math.round(x - textW(str, s) / 2) : o.align === 'right' ? Math.round(x - textW(str, s)) : Math.round(x);
  for (const ch of str) {
    const g = GLYPH[ch];
    if (g) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j * 5 + i] === '1') {
      if (o.shadow != null) rect(cx + i * s + s, y + j * s + s, s, s, o.shadow);
      rect(cx + i * s, y + j * s, s, s, col);
    }
    cx += 6 * s;
  }
}
// wavy rainbow text for big moments
function rainbow(str, x, y, s, t) {
  str = String(str).toUpperCase(); let cx = Math.round(x - textW(str, s) / 2); const cols = [8, 9, 10, 11, 12, 14];
  [...str].forEach((ch, i) => { const dy = Math.round(Math.sin(pstep(t) * 8 + i * 0.7) * s); const save = cx; text(ch, cx, y + dy, cols[(i + Math.floor(t * 8)) % cols.length], s, { shadow: 0 }); cx = save + 6 * s; });
}
const blink = (t, hz = 2) => Math.floor(t * hz * 2) % 2 === 0;

// ---------------------------------------------------------------- captions (pixel font, black box)

function drawCaption(t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const keys = new Set((SPEC.keywords || []).map(normTok));
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  const s = 2, sp = 8, ws = toks.map((q) => textW(q, s)), tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const y = SPEC.captionY || 418, x0 = Math.round(LW / 2 - tot / 2);
  rect(x0 - 6, y - 5, tot + 12, 7 * s + 10, 0); frame(x0 - 6, y - 5, tot + 12, 7 * s + 10, 7);
  let x = x0;
  toks.forEach((q, i) => { const w = ch.words[i], on = t >= w.s - 0.03; text(q, x, y, on ? (keys.has(normTok(w.w)) ? 10 : 7) : 5, s); x += ws[i] + sp; });
}

// ---------------------------------------------------------------- frame + CRT

function renderFrame(t) {
  const l = PX.l;
  l.setTransform(1, 0, 0, 1, 0, 0); rect(0, 0, LW, LH, 0);
  const i = PX.scenes.findIndex((s, k) => t >= s.T.at && (k === PX.scenes.length - 1 || t < PX.scenes[k + 1].T.at));
  const sc = PX.scenes[Math.max(0, i)];
  PXKIT.scenes[sc.type].draw(sc, t, t - sc.T.at);
  // pixel wipe between scenes (blocky diagonal)
  const lt = t - sc.T.at;
  if (i > 0 && lt < 0.27) { const k = Math.floor((lt / 0.27) * 10); for (let y = 0; y < LH; y += 30) for (let x = 0; x < LW; x += 30) if ((x + y) / 30 >= k * 2.6) rect(x, y, 30, 30, 0); }
  drawCaption(t);
  if (PXKIT.over) PXKIT.over(t);
  // upscale + CRT finish
  const c = PX.c, W2 = c.canvas.width, H2 = c.canvas.height;
  c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.globalAlpha = 1;
  c.drawImage(PX.lo, 0, 0, W2, H2);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22; c.filter = `blur(${Math.round(W2 / 160)}px)`; c.drawImage(PX.lo, 0, 0, W2, H2); c.restore();
  c.drawImage(PX.scan, 0, 0, W2, H2);
}
window.renderFrame = renderFrame;

function makeScan(w, h) {
  const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d');
  const k = w / LW;                                     // one scanline per low-res pixel row
  for (let y = 0; y < LH; y++) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, Math.round((y + 0.7) * k), w, Math.max(1, Math.round(k * 0.28))); }
  const g = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return s;
}

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  PX.scenes = sceneList(spec.scenes);
  for (const sc of PX.scenes) {
    const def = PXKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown pixel scene type "${sc.type}"`);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.3);
  }
  SCN.chunks = captionChunks(3, 16);
  SCN.start = PX.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => PX.scenes.flatMap((s) => (PXKIT.scenes[s.type].review ? PXKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  PX.c = canvas.getContext('2d');
  PX.lo = document.createElement('canvas'); PX.lo.width = LW; PX.lo.height = LH; PX.l = PX.lo.getContext('2d');
  PX.scan = makeScan(canvas.width, canvas.height);
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/px-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  initShort(spec, words);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = 'CONTINUE?'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
