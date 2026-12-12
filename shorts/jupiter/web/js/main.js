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
    "40px 'Rubik Mono One'", "900 40px 'Playfair Display'", "40px 'Patrick Hand'"];
  await Promise.all(faces.map((f) => document.fonts.load(f, 'AaBb?!')));
}

async function init() {
  RS = RENDER_W / W;
  await loadFonts();
  await loadPapers('assets');
  initPost();
  initScenes();
  window.READY = true;
}

function renderFrame(t) {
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
  const audio = new Audio('assets/audio/mix.wav');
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
