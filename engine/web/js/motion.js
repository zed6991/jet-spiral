// "Motion" test style: premium kinetic typography (masked letter reveals, springs, sheen, drips, traced outlines, slab
// drops). A 5 s prototype for the ice-slippery narration (0-5 s): ICE ISN'T SLIPPERY -> MELTS -> textbook chain -> WEIGHT.
'use strict';

const MC = { bg0: '#05080f', bg1: '#0c1a2e', ice: '#8ee8ff', ice2: '#3fb6ee', hot: '#ff6b3d', sun: '#ffd166', ink: '#e9f6ff' };
const LAYER = document.createElement('canvas'); LAYER.width = W; LAYER.height = H;
const LX = LAYER.getContext('2d');

function bgField(ctx, t, hue = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, MC.bg0); g.addColorStop(1, MC.bg1);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const blobs = [[300 + Math.sin(t * 0.6) * 120, 600 + Math.cos(t * 0.5) * 140, 700, hue ? '255,107,61' : '63,182,238', 0.22],
    [800 + Math.cos(t * 0.45) * 140, 1400 + Math.sin(t * 0.7) * 120, 800, '60,90,220', 0.2]];
  for (const [x, y, r, c, a] of blobs) { const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${c},${a})`); rg.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }
  // fine grid that draws in from the centre
  const k = prog(t, 0, 0.8, ease.outQuint);
  ctx.strokeStyle = 'rgba(160,220,255,0.06)'; ctx.lineWidth = 2;
  for (let x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, H / 2 - H / 2 * k); ctx.lineTo(x, H / 2 + H / 2 * k); ctx.stroke(); }
  for (let y = 0; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(W / 2 - W / 2 * k, y); ctx.lineTo(W / 2 + W / 2 * k, y); ctx.stroke(); }
}

// letters that rise out of a mask one by one. o: { at, stagger, size, font, fill (string | gradient fn), ls, sx, sy, skew, out }
function riseWord(ctx, str, x, y, o) {
  const size = o.size, t = o.t;
  ctx.save(); ctx.font = `400 ${size}px '${o.font || 'Archivo Black'}'`; ctx.textBaseline = 'alphabetic';
  const ls = (o.ls || 0) * size, ws = [...str].map((c) => ctx.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + ls * (str.length - 1);
  ctx.translate(x, y); ctx.scale(o.sx ?? 1, o.sy ?? 1); ctx.transform(1, 0, o.skew || 0, 1, 0, 0);
  ctx.fillStyle = typeof o.fill === 'function' ? o.fill(ctx, size) : o.fill;
  let cx = -tot / 2;
  [...str].forEach((c, i) => {
    const k = spring(t, o.at + i * (o.stagger ?? 0.045), o.f || 2.6, o.z || 0.7), out = o.out ? prog(t, o.out + i * 0.03, o.out + 0.25 + i * 0.03, ease.in) : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - size, -size * 1.05, ws[i] + size * 2, size * 1.3); ctx.clip();
    ctx.fillText(c, cx, (1 - k) * size * 1.15 - out * size * 1.15);
    ctx.restore();
    cx += ws[i] + ls;
  });
  ctx.restore();
  return tot;
}
const iceFill = (ctx, size) => { const g = ctx.createLinearGradient(0, -size * 0.8, 0, size * 0.05); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c8f4ff'); g.addColorStop(1, MC.ice2); return g; };

// sheen: a bright diagonal band swept across whatever is on the layer
function sheen(ctx, t, t0, dur = 0.7) {
  const p = prog(t, t0, t0 + dur, ease.inOutSine); if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  const x = mix(-400, W + 400, p), g = ctx.createLinearGradient(x - 160, 0, x + 160, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.setTransform(1, 0, 0.35, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(-1000, 0, W + 2000, H); ctx.restore();
}

function label(ctx, str, x, y, t, at, o = {}) {
  const k = spring(t, at, 3, 0.65); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k * 1.5) * (o.alpha ?? 1); ctx.font = `800 ${o.size || 40}px 'Inter'`; ctx.letterSpacing = `${o.ls ?? 10}px`;
  ctx.textAlign = 'center'; ctx.fillStyle = o.color || MC.ink; ctx.fillText(str, x, y + (1 - k) * 30); ctx.restore();
}

// ---------------------------------------------------------------- beat A+B: ICE ISN'T SLIPPERY / it MELTS

function hook(ctx, t) {
  bgField(ctx, t, prog(t, 1.4, 2.0));
  const tm = cue('melts'), lift = springKeys(t, [[0, 0], [1.3, 1]], 1.4, 0.8);
  // ICE on its own layer so the sheen and drips share its gradient
  LX.setTransform(1, 0, 0, 1, 0, 0); LX.clearRect(0, 0, W, H);
  const iy = 900 - lift * 180, isz = 400 - lift * 40;
  const tot = riseWord(LX, 'ICE', 540, iy, { t, at: cue('Ice') - 0.12, size: isz, fill: iceFill, ls: 0.02, f: 2.4, z: 0.62 });
  // drips grow from the bottom of the letters once it "melts"
  const dr = [[-0.38, 1.0, 26], [-0.24, 0.55, 18], [-0.02, 1.3, 30], [0.12, 0.7, 20], [0.3, 1.15, 26], [0.41, 0.5, 16]];
  LX.save(); LX.translate(540, iy - 8); LX.fillStyle = iceFill(LX, isz);
  dr.forEach(([fx, len, w], i) => {
    const k = prog(t, tm + i * 0.07, tm + 1.1 + i * 0.07, ease.out) * len * 230; if (k <= 1) return;
    const x = fx * tot; LX.beginPath(); LX.roundRect(x - w / 2, -10, w, k, w / 2); LX.fill();
    LX.beginPath(); LX.arc(x, k - w * 0.2, w * 0.78, 0, TAU); LX.fill();
  });
  LX.restore();
  sheen(LX, t, 0.45, 0.8);
  ctx.drawImage(LAYER, 0, 0);
  // ISN'T: a tilted orange tag
  const kn = spring(t, cue("isn't") - 0.06, 3.0, 0.5), outA = prog(t, tm - 0.1, tm + 0.2, ease.in);
  if (kn > 0 && outA < 1) {
    ctx.save(); ctx.translate(540, 1040 - lift * 180); ctx.rotate(-0.07 + (1 - kn) * 0.4); ctx.scale(kn * (1 - outA), kn * (1 - outA));
    ctx.fillStyle = MC.hot; ctx.beginPath(); ctx.roundRect(-150, -58, 300, 116, 18); ctx.fill();
    ctx.font = "400 84px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText("ISN'T", 0, 6);
    ctx.restore();
  }
  // SLIPPERY skids in from the right: lean follows its speed
  const ts = cue('slippery') - 0.08, sk = spring(t, ts, 1.5, 0.38), skPrev = spring(t - 1 / 120, ts, 1.5, 0.38), vel = (sk - skPrev) * 120;
  if (t > ts && outA < 1) {
    const x = 540 + (1 - sk) * 1100, y = 1250 - lift * 180;
    ctx.save(); ctx.globalAlpha = 1 - outA;
    ctx.strokeStyle = 'rgba(142,232,255,0.5)'; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const len = clamp(vel * 0.25) * (260 + i * 60); if (len < 4) continue; ctx.lineWidth = 6 - i; const yy = y - 120 + i * 30; ctx.beginPath(); ctx.moveTo(x + 330, yy); ctx.lineTo(x + 330 + len, yy); ctx.stroke(); }
    ctx.font = "400 158px 'Archivo Black'"; ctx.textAlign = 'center';
    ctx.translate(x, y); ctx.transform(1, 0, clamp(vel * 0.12, -0.4, 0.4), 1, 0, 0);
    ctx.fillStyle = MC.ink; ctx.fillText('SLIPPERY', 0, 0);
    ctx.restore();
  }
  // MELTS replaces them, warm
  const km = spring(t, tm - 0.06, 2.6, 0.55);
  if (km > 0) {
    ctx.save(); ctx.translate(540, 1300); ctx.scale(0.7 + km * 0.3, 0.7 + km * 0.3); ctx.globalAlpha = clamp(km * 1.5);
    ctx.shadowColor = 'rgba(255,107,61,0.65)'; ctx.shadowBlur = 60;
    ctx.font = "400 230px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillStyle = MC.hot; ctx.fillText('MELTS?', 0, 0);
    ctx.restore();
    // "under your feet" with an underline sweep
    label(ctx, 'UNDER YOUR FEET', 540, 1420, t, cue('under') - 0.05, { size: 46, ls: 14 });
    const u = prog(t, cue('your'), cue('feet') + 0.25, ease.inOutSine);
    if (u > 0) { ctx.strokeStyle = MC.sun; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(300, 1452); ctx.lineTo(300 + 480 * u, 1452); ctx.stroke(); }
  }
}

// ---------------------------------------------------------------- beat C: the textbook chain

function chain(ctx, t) {
  bgField(ctx, t + 3);
  label(ctx, "WHAT WE WERE ALL TAUGHT", 540, 470, t, 2.78, { size: 38, ls: 12, color: MC.sun });
  const nodes = [['PRESSURE', 'were', MC.ink], ['MELT', 'all', MC.ice], ['SLIDE', 'taught', MC.hot]];
  nodes.forEach(([lab, w, col], i) => {
    const t0 = cue(w) - 0.18, y = 720 + i * 330, tr = prog(t, t0, t0 + 0.38, ease.inOutSine), k = spring(t, t0 + 0.12, 2.8, 0.6);
    if (tr <= 0) return;
    // box outline traces on, then the word rises
    const bw = 640, bh = 190, per = 2 * (bw + bh);
    ctx.save(); ctx.translate(540, y);
    ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.setLineDash([per * tr, per]); ctx.lineDashOffset = 0;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 34); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = hexA(col, 0.09 * k); ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 34); ctx.fill();
    ctx.font = "800 30px 'Inter'"; ctx.fillStyle = hexA(col, 0.7 * k); ctx.textAlign = 'left'; ctx.fillText(`0${i + 1}`, -bw / 2 + 34, -bh / 2 + 52);
    ctx.restore();
    riseWord(ctx, lab, 540, y + 40, { t, at: t0 + 0.12, size: 112, fill: col, stagger: 0.025, f: 3, z: 0.7 });
    if (i < 2) {  // connector
      const c = prog(t, cue(nodes[i + 1][1]) - 0.3, cue(nodes[i + 1][1]) - 0.15, ease.inOut);
      if (c > 0) { ctx.strokeStyle = 'rgba(233,246,255,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(540, y + bh / 2 + 10); ctx.lineTo(540, y + bh / 2 + 10 + 120 * c); ctx.stroke(); }
    }
  });
}

// ---------------------------------------------------------------- beat D: WEIGHT drops on ICE

function weight(ctx, t) {
  bgField(ctx, t + 6);
  const tw = cue('weight') - 0.12, land = cue('squeezes') + 0.02;
  const fall = prog(t, tw, land, ease.in), hit = t > land ? spring(t, land, 2.6, 0.3) : 0;
  const squash = t > land ? 0.42 * hit : 0;  // ICE ends up 42% flatter
  const shake = t > land ? Math.exp(-(t - land) * 8) * 16 : 0;
  ctx.save(); ctx.translate(Math.sin(t * 71) * shake, Math.cos(t * 53) * shake);
  // ICE sits on a floor line
  const floor = 1380;
  ctx.strokeStyle = 'rgba(142,232,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(90, floor + 24); ctx.lineTo(990, floor + 24); ctx.stroke();
  LX.setTransform(1, 0, 0, 1, 0, 0); LX.clearRect(0, 0, W, H);
  riseWord(LX, 'ICE', 540, floor, { t, at: 3.95, size: 420, fill: iceFill, ls: 0.02, sy: 1 - squash, sx: 1 + squash * 0.45, f: 2.4, z: 0.7 });
  sheen(LX, t, land + 0.05, 0.6);
  ctx.drawImage(LAYER, 0, 0);
  // the slab
  const topIce = floor - 420 * 0.72 * (1 - squash), sy = mix(-400, topIce - 12, fall);
  if (t > tw) {
    ctx.save(); ctx.translate(540, sy);
    const s = t > land ? 1 + 0.08 * Math.sin((t - land) * 30) * Math.exp(-(t - land) * 10) : 1;
    ctx.scale(s, 2 - s);
    ctx.fillStyle = MC.sun; ctx.beginPath(); ctx.roundRect(-380, -260, 760, 260, 26); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-380, -60, 760, 60);
    ctx.font = "400 150px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillStyle = MC.bg0; ctx.fillText('WEIGHT', 0, -80);
    ctx.restore();
    // speed lines while falling
    if (fall > 0 && fall < 1) { ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { const x = 200 + i * 136; ctx.beginPath(); ctx.moveTo(x, sy - 300 - fall * 200); ctx.lineTo(x, sy - 300); ctx.stroke(); } }
  }
  // shock lines
  if (t > land) {
    const q = clamp((t - land) / 0.45);
    ctx.strokeStyle = `rgba(255,255,255,${1 - q})`; ctx.lineWidth = 8 * (1 - q); ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.35, r0 = 420 + q * 80, r1 = r0 + 90; ctx.beginPath(); ctx.moveTo(540 + s * r0 * Math.cos(a), topIce + r0 * Math.sin(a) * 0.4); ctx.lineTo(540 + s * r1 * Math.cos(a), topIce + r1 * Math.sin(a) * 0.4); ctx.stroke(); }
  }
  ctx.restore();
  label(ctx, 'SQUEEZE', 540, 1560, t, land + 0.05, { size: 46, ls: 22, color: MC.sun });
}

// ---------------------------------------------------------------- transitions

PROTO.init = () => initGrain(51, 60);
PROTO.draw = (ctx, t) => {
  const T1 = 2.66, T2 = 3.9;
  if (t < T1 + 0.4) hook(ctx, t);
  if (t >= T1 && t < T2 + 0.4) {  // diagonal slab wipe
    const p = prog(t, T1, T1 + 0.4, ease.inOutSine);
    ctx.save(); ctx.beginPath(); const e = mix(-900, W + 900, p);
    ctx.moveTo(e - 900, H); ctx.lineTo(e, 0); ctx.lineTo(-1200, 0); ctx.lineTo(-1200, H); ctx.closePath(); ctx.clip();
    const push = prog(t, T2, T2 + 0.4, ease.inOutSine);
    ctx.translate(-push * W, 0); chain(ctx, t); ctx.restore();
    if (p < 1) { ctx.save(); ctx.fillStyle = MC.ice; ctx.beginPath(); ctx.moveTo(e - 900, H); ctx.lineTo(e, 0); ctx.lineTo(e + 26, 0); ctx.lineTo(e - 874, H); ctx.fill(); ctx.restore(); }
  }
  if (t >= T2) {  // push in from the right
    const push = prog(t, T2, T2 + 0.4, ease.inOutSine);
    ctx.save(); ctx.translate((1 - push) * W, 0); weight(ctx, t); ctx.restore();
  }
  softCaption(ctx, t, { y: 1730, size: 58, hot: MC.sun, fill: 'rgba(233,246,255,0.92)' });
  drawGrain(ctx, t, 0.05);
};
