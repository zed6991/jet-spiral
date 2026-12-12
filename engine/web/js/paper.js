// Paper materials and cut-paper drawing primitives.
'use strict';

const PAL = {
  ink: '#2a2220',
  cream: '#f4ead3',
  core: '#fbf6ea',      // white core showing on torn edges
  night: '#1b2446',
  yellow: '#ffd21f',
  string: '#c8201e',
  night2: '#2a3867',
  dusk: '#43508a',
  mustard: '#eab546',
  coral: '#e8684a',
  red: '#d4453a',
  teal: '#2f7f7a',
  teal2: '#3f9a8f',
  sage: '#9bbf8e',
  forest: '#2c5a4c',
  hill: '#1f3f3d',
  pink: '#f3aaa0',
  sky: '#93c8d6',
  ochre: '#e3b86e',
  lavender: '#a597d4',
  plum: '#5b3e6b',
  white: '#fbf8f0',
  brown: '#8a5a3c',
};

const TEX = {};     // loaded images
const PAPERS = {};  // name -> CanvasPattern

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('failed to load ' + src));
    im.src = src;
  });
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Tint the real watercolour-paper scan so every colour carries genuine paper grain.
function tintedPaper(color, opts = {}) {
  const size = 768;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 1;
  g.drawImage(TEX[opts.grain || 'Paper001'], 0, 0, size, size);
  g.globalAlpha = opts.fibers ?? 0.35;
  g.drawImage(TEX.Paper002, 0, 0, size, size);
  if (opts.crumple) {
    g.globalAlpha = opts.crumple;
    g.drawImage(TEX.Paper003, 0, 0, size, size);
  }
  // lift back toward the intended colour (multiply darkens)
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = opts.lift ?? 0.22;
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  if (opts.halftone) {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = opts.halftone;
    g.fillStyle = '#000';
    const step = 9;
    for (let y = 0; y < size; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x < size; x += step) {
        g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
      }
    }
  }
  if (opts.lines) { // notebook ruling
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.5;
    g.strokeStyle = '#7fa7c9';
    g.lineWidth = 1.5;
    for (let y = 24; y < size; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke(); }
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  return c;
}

async function loadPapers(base) {
  const names = ['Paper001', 'Paper002', 'Paper003', 'Paper004', 'Paper006', 'Cardboard004', 'Cork'];
  await Promise.all(names.map(async (n) => { TEX[n] = await loadImage(`${base}/tex/${n}.jpg`); }));

  const tmp = makeCanvas(4, 4).getContext('2d');
  const pat = (canvas) => tmp.createPattern(canvas, 'repeat');
  for (const [k, v] of Object.entries(PAL)) PAPERS[k] = pat(tintedPaper(v));
  PAPERS.nightSky = pat(tintedPaper(PAL.night, { crumple: 0.35, fibers: 0.25, lift: 0.1 }));
  PAPERS.creamCrumple = pat(tintedPaper(PAL.cream, { crumple: 0.5 }));
  PAPERS.whiteSheet = pat(tintedPaper('#fbf8f1', { crumple: 0.18, fibers: 0.2, lift: 0.3 }));
  PAPERS.notebook = pat(tintedPaper('#fbf7ec', { lines: true, fibers: 0.2 }));
  PAPERS.ochreDots = pat(tintedPaper(PAL.ochre, { halftone: 0.08 }));
  PAPERS.coralDots = pat(tintedPaper(PAL.coral, { halftone: 0.12 }));
  PAPERS.tealDots = pat(tintedPaper(PAL.teal2, { halftone: 0.12 }));
  PAPERS.mustardDots = pat(tintedPaper(PAL.mustard, { halftone: 0.1 }));
  PAPERS.kraft = pat(TEX.Paper004);
  PAPERS.kraftDark = pat(TEX.Paper006);
  PAPERS.cardboard = pat(TEX.Cardboard004);
  PAPERS.cork = pat(TEX.Cork);
  PAPERS.manila = pat(tintedPaper('#e2c68c', { fibers: 0.3, lift: 0.15 }));
  PAPERS.manilaDark = pat(tintedPaper('#cfae6e', { fibers: 0.3, lift: 0.1 }));
  PAPERS.sticky = pat(tintedPaper('#f7dc5a', { fibers: 0.15, lift: 0.35 }));
  PAPERS.stickyPink = pat(tintedPaper('#f59aa8', { fibers: 0.15, lift: 0.35 }));
  PAPERS.slip = pat(tintedPaper('#f3f0e6', { fibers: 0.2, lift: 0.3 }));
  PAPERS.slipBlue = pat(tintedPaper('#dfe8ee', { fibers: 0.2, lift: 0.3 }));
  PAPERS.signGreen = pat(tintedPaper('#1f6b45', { fibers: 0.15, lift: 0.1 }));
  PAPERS.metal = pat(tintedPaper('#b9bcbf', { fibers: 0.1, lift: 0.3 }));
  PAPERS.black = pat(tintedPaper('#1d1b1a', { fibers: 0.2, lift: 0.05 }));
  PAPERS.newsprint = pat(tintedPaper('#e9e4d6', { fibers: 0.35, halftone: 0.05 }));
}

// ---------- path builders (return arrays of [x, y]) ----------

// Subdivide a closed polygon and displace points along the normal.
// amp ~0.6 => clean scissor cut, amp ~6 => torn paper.
function roughen(points, amp, seed, seg = 14, closed = true) {
  const out = [];
  const n = points.length;
  const last = closed ? n : n - 1;
  let dist = 0;
  for (let i = 0; i < last; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % n];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.round(len / seg));
    const nx = -(y1 - y0) / (len || 1);
    const ny = (x1 - x0) / (len || 1);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const d = dist + u * len;
      const off = amp * (fbm1(d * 0.045, seed, 3) + 0.35 * noise1(d * 0.4, seed + 5));
      out.push([x0 + (x1 - x0) * u + nx * off, y0 + (y1 - y0) * u + ny * off]);
    }
    dist += len;
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

function circlePts(cx, cy, rx, ry = rx, n = 48, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

function rectPts(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }

function starPts(cx, cy, r1, r2, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = rot + (i / (n * 2)) * TAU;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function tracePoly(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

// smooth closed curve through points (Catmull-Rom -> bezier)
function traceSmooth(ctx, pts, closed = true) {
  const n = pts.length;
  const get = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  const lim = closed ? n : n - 1;
  for (let i = 0; i < lim; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

// ---------- drawing ----------

let RS = 1; // render scale (device px per world px), set by main

function setShadow(ctx, depth = 1) {
  ctx.shadowColor = `rgba(28, 16, 10, ${0.22 + 0.1 * Math.min(depth, 2)})`;
  ctx.shadowBlur = (5 + 7 * depth) * RS;
  ctx.shadowOffsetX = 3 * depth * RS;
  ctx.shadowOffsetY = 5 * depth * RS;
}

function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

// Drop shadows are pre-blurred once per shape and reused: live shadowBlur was ~90% of frame time.
// The sprite lives in the shape's local space, so it follows the piece's transform exactly.
const SHADOW_CACHE = new Map();
const SHADOW_RES = 0.5; // sprite px per device px - shadows are soft, half resolution is invisible

function shapeKey(pts, depth, smooth) {
  let h = 2166136261 ^ pts.length;
  for (const [x, y] of pts) {
    h = Math.imul(h ^ Math.round(x * 4), 16777619);
    h = Math.imul(h ^ Math.round(y * 4), 16777619);
  }
  return `${h >>> 0}:${depth}:${smooth ? 1 : 0}`;
}

function shadowSprite(pts, depth, smooth) {
  const key = shapeKey(pts, depth, smooth);
  const hit = SHADOW_CACHE.get(key);
  if (hit) return hit;
  const sigma = ((5 + 7 * depth) * 0.85) / 2; // canvas shadowBlur b ~ gaussian sigma b/2
  const off = [3 * depth, 5 * depth];
  const b = bounds(pts);
  const pad = sigma * 3 + 2;
  const S = RS * SHADOW_RES;
  const w = Math.ceil((b.w + pad * 2) * S), h = Math.ceil((b.h + pad * 2) * S);
  const c = makeCanvas(Math.max(1, w), Math.max(1, h));
  const g = c.getContext('2d');
  g.filter = `blur(${(sigma * S).toFixed(2)}px)`;
  g.scale(S, S);
  g.translate(pad - b.x, pad - b.y);
  g.beginPath();
  (smooth ? traceSmooth : tracePoly)(g, pts);
  g.fillStyle = `rgba(28, 16, 10, ${0.22 + 0.1 * Math.min(depth, 2)})`;
  g.fill();
  const sprite = { c, x: b.x - pad + off[0], y: b.y - pad + off[1], w: w / S, h: h / S };
  if (SHADOW_CACHE.size > 600) SHADOW_CACHE.delete(SHADOW_CACHE.keys().next().value);
  SHADOW_CACHE.set(key, sprite);
  return sprite;
}

function dropShadow(ctx, pts, depth, smooth) {
  const s = shadowSprite(pts, depth, smooth);
  ctx.drawImage(s.c, s.x, s.y, s.w, s.h);
}

/**
 * Draw a cut-paper piece.
 * pts: polygon points; opts: { paper, depth, torn (0..1 white core width), smooth, rim, alpha }
 */
function cut(ctx, pts, opts = {}) {
  const paper = PAPERS[opts.paper || 'cream'] || opts.paper;
  const depth = opts.depth ?? 1;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  const trace = opts.smooth ? traceSmooth : tracePoly;
  if (opts.torn) {
    // white fibrous core slightly larger than the coloured face
    const core = opts.corePts || pts;
    if (depth > 0) dropShadow(ctx, core, depth, opts.smooth);
    ctx.beginPath(); trace(ctx, core);
    ctx.fillStyle = PAPERS.core;
    ctx.fill();
  } else if (depth > 0) {
    dropShadow(ctx, pts, depth, opts.smooth);
  }
  ctx.beginPath(); trace(ctx, pts);
  ctx.fillStyle = paper;
  ctx.fill();
  if (opts.rim !== false && !opts.torn) {
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.28)';
    ctx.stroke();
  }
  if (opts.shade) { // soft inner shading for volume
    ctx.clip();
    const b = bounds(pts);
    const gr = ctx.createLinearGradient(b.x, b.y, b.x + b.w * 0.3, b.y + b.h);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)');
    gr.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = gr;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  ctx.restore();
}

// Torn piece: generates core + face from a base polygon.
function torn(ctx, pts, opts = {}) {
  const seed = opts.seed ?? 1;
  const amp = opts.amp ?? 5;
  const face = roughen(pts, amp, seed, opts.seg ?? 10);
  const core = roughen(pts, amp * 1.25, seed + 99, opts.seg ?? 10).map(([x, y], i) => {
    const c = centroid(pts);
    const dx = x - c[0], dy = y - c[1];
    const d = Math.hypot(dx, dy) || 1;
    const g = opts.coreGrow ?? 3.5;
    return [x + (dx / d) * g, y + (dy / d) * g];
  });
  cut(ctx, face, { ...opts, torn: true, corePts: core });
}

function bounds(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function centroid(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length];
}

// Strip of translucent masking tape
function tape(ctx, x, y, w, h, rot, seed = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const r = rng(seed);
  const pts = [];
  const teeth = 5;
  for (let i = 0; i <= teeth; i++) pts.push([-w / 2 + (r() - 0.5) * 4, -h / 2 + (i / teeth) * h]);
  for (let i = teeth; i >= 0; i--) pts.push([w / 2 + (r() - 0.5) * 4, -h / 2 + (i / teeth) * h]);
  const ordered = pts;
  ctx.globalAlpha = 0.78 * alpha;
  ctx.shadowColor = 'rgba(40,25,10,0.18)';
  ctx.shadowBlur = 4 * RS;
  ctx.shadowOffsetY = 1.5 * RS;
  ctx.beginPath(); tracePoly(ctx, ordered);
  ctx.fillStyle = PAPERS.cream;
  ctx.fill();
  clearShadow(ctx);
  ctx.globalAlpha = 0.25 * alpha;
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}
