// Boot, live playback, and the deterministic renderFrame(t) API used by the exporter.
'use strict';

const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const canvas = document.getElementById('stage');
canvas.width = RENDER_W;
canvas.height = Math.round((RENDER_W * H) / W);
const ctx = canvas.getContext('2d');

async function loadFonts() {
  const faces = ["700 40px 'Caveat'", "500 40px 'Caveat'", "40px 'Caveat Brush'", "40px 'Abril Fatface'",
    "40px 'Archivo Black'", "40px 'Special Elite'", "40px 'DM Serif Display'", "40px 'Bebas Neue'",
    "40px 'Rubik Mono One'", "900 40px 'Playfair Display'", "40px 'Patrick Hand'",
    "300 40px 'Inter'", "600 40px 'Inter'", "800 40px 'Inter'"];
  await Promise.all(faces.map((f) => document.fonts.load(f, 'AaBb?!')));
}

async function loadJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`cannot load ${url} (HTTP ${res.status})`);
  return res.json();
}

async function init() {
  RS = RENDER_W / W;
  const [spec, words] = await Promise.all([loadJSON('short/short.json'), loadJSON('short/audio/words.json')]);
  await loadFonts();
  await loadPapers('assets');
  await loadSpecImages(spec);
  if (window.loadStyleAssets) await window.loadStyleAssets();  // e.g. map geometry for the map style
  initPost();
  initShort(spec, words);
  window.DURATION = DURATION;
  window.EVENTS = EVENTS;
  window.READY = true;
}

// Motion blur: short.json motionBlur {samples, shutter} (shutter as a fraction of a frame, 0.5 = film's 180 degrees).
// Each output frame is the average of `samples` renders spread across the shutter interval. ?mb=0 turns it off (fast previews).
let ACC = null;
function renderFrame(t) {
  const mb = SPEC && SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : (mb.samples || 6);
  if (n <= 1) return renderAt(t);
  if (!ACC) { ACC = document.createElement('canvas'); ACC.width = canvas.width; ACC.height = canvas.height; }
  const a = ACC.getContext('2d'), sh = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) {
    renderAt(Math.max(0, t + ((k + 0.5) / n - 0.5) * sh));  // never sample before 0
    a.globalAlpha = 1 / (k + 1);  // running average
    a.drawImage(canvas, 0, 0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(ACC, 0, 0);
}

function renderAt(t) {
  Frame.t = t;
  Frame.st = stepT(t);
  Frame.boil = boilSeed(t);
  ctx.setTransform(RS, 0, 0, RS, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawComposition(ctx, t);
  ctx.setTransform(RS, 0, 0, RS, 0, 0);
  drawPost(ctx, t);
}
window.renderFrame = renderFrame;

// ---- live playback ----
function startLive() {
  const audio = new Audio('short/audio/mix.wav');
  const btn = document.getElementById('play');
  let playing = false;
  const loop = () => {
    const t = Math.min(audio.currentTime, DURATION - 1 / FPS);
    renderFrame(t);
    if (playing) requestAnimationFrame(loop);
  };
  btn.onclick = () => {
    btn.style.display = 'none';
    audio.currentTime = 0;
    audio.play().catch(() => {});
    playing = true;
    loop();
  };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ Replay'; };
  renderFrame(Number(params.get('t') || 0.9));
}

init().then(() => { if (!params.has('render')) startLive(); })
  .catch((e) => { document.body.dataset.error = e.message; console.error(e); });
