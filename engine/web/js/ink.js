// Hand-drawn ink: pressure-tapered brush strokes with line boil, and write-on lettering.
'use strict';

// Dense sampling of a Catmull-Rom spline through pts (open curve).
function sampleSpline(pts, perSeg = 10) {
  if (pts.length < 3) {
    const out = [];
    const [a, b] = [pts[0], pts[pts.length - 1]];
    for (let i = 0; i <= perSeg; i++) out.push([lerp(a[0], b[0], i / perSeg), lerp(a[1], b[1], i / perSeg)]);
    return out;
  }
  const out = [];
  const n = pts.length;
  const g = (i) => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/**
 * Pressure-tapered ink stroke.
 * opts: w, color, seed, boil (px jitter), progress (0..1 draw-on), taper [start,end], alpha
 */
function ink(ctx, pts, opts = {}) {
  const w = opts.w ?? 4;
  const seed = opts.seed ?? 3;
  const boilAmp = opts.boil ?? 1.1;
  const bs = Frame.boil;
  let path = sampleSpline(pts, opts.perSeg ?? 10);
  if (boilAmp > 0) {
    path = path.map(([x, y], i) => [
      x + noise1(i * 0.21, seed + bs * 31) * boilAmp,
      y + noise1(i * 0.21, seed + 7 + bs * 31) * boilAmp,
    ]);
  }
  const progress = opts.progress ?? 1;
  if (progress <= 0) return;
  // arc-length truncate
  const lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = lens[lens.length - 1] || 1;
  const cutLen = total * progress;
  const P = [];
  for (let i = 0; i < path.length; i++) {
    if (lens[i] <= cutLen) P.push(path[i]);
    else {
      const k = (cutLen - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
      P.push([lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)]);
      break;
    }
  }
  if (P.length < 2) return;
  const [ta, tb] = opts.taper ?? [0.35, 0.45];
  const left = [], right = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d;
    const u = lens[i] !== undefined ? Math.min(lens[i], cutLen) / total : 1;
    const taperIn = ta > 0 ? ease.out(clamp(u / 0.18)) * (1 - ta) + ta : 1;
    const taperOut = tb > 0 ? ease.out(clamp((1 - u) / 0.22)) * (1 - tb) + tb : 1;
    const press = 0.82 + 0.3 * noise1(u * 6, seed + 11);
    const hw = (w / 2) * Math.min(taperIn, taperOut) * press;
    left.push([P[i][0] + nx * hw, P[i][1] + ny * hw]);
    right.push([P[i][0] - nx * hw, P[i][1] - ny * hw]);
  }
  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 0.94;
  ctx.fillStyle = opts.color || PAL.ink;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const p of left) ctx.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
  // round caps
  const cap = (p, r) => { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill(); };
  cap(P[0], (w / 2) * ta * 0.9);
  cap(P[P.length - 1], (w / 2) * tb * 0.9);
  ctx.restore();
}

// Closed loop outline drawn as one stroke (for doodled circles, heads etc.)
function inkLoop(ctx, pts, opts = {}) {
  ink(ctx, [...pts, pts[0], pts[1]], { taper: [0.5, 0.5], ...opts });
}

// Write-on handwriting. Characters appear in sequence with a quick left-to-right wipe.
function writeText(ctx, text, x, y, opts = {}) {
  const size = opts.size ?? 64;
  const font = opts.font ?? 'Caveat';
  const weight = opts.weight ?? 700;
  const progress = clamp(opts.progress ?? 1);
  if (progress <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.font = `${weight} ${size}px '${font}'`;
  ctx.textBaseline = 'alphabetic';
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width * (opts.tracking ?? 1));
  const total = widths.reduce((a, b) => a + b, 0);
  let cx = opts.align === 'center' ? -total / 2 : opts.align === 'right' ? -total : 0;
  const n = chars.length;
  const boil = opts.boil ?? 1;
  ctx.fillStyle = opts.color || PAL.ink;
  if (opts.stroke) { ctx.strokeStyle = opts.stroke; ctx.lineWidth = opts.strokeW ?? 8; ctx.lineJoin = 'round'; }
  for (let i = 0; i < n; i++) {
    const vis = clamp(progress * n - i);
    if (vis > 0 && chars[i] !== ' ') {
      const jx = noise1(i * 1.7, 5 + Frame.boil * 13) * boil;
      const jy = noise1(i * 1.7, 9 + Frame.boil * 13) * boil;
      const jr = noise1(i * 1.3, 21 + Frame.boil * 13) * 0.025 * boil;
      ctx.save();
      ctx.translate(cx + jx, jy + Math.sin(i * 2.1) * (opts.wave ?? 0));
      ctx.rotate(jr);
      if (vis < 1) {
        ctx.beginPath();
        ctx.rect(-size * 0.1, -size * 1.2, widths[i] * vis + size * 0.1, size * 1.8);
        ctx.clip();
      }
      if (opts.stroke) ctx.strokeText(chars[i], 0, 0);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    cx += widths[i];
  }
  ctx.restore();
  return total;
}

// Scribbled strike-through across [x0, x1]
function scribbleOut(ctx, x0, x1, y, progress, seed = 4, color) {
  if (progress <= 0) return;
  const pts = [];
  const loops = 5;
  for (let i = 0; i <= loops * 2; i++) {
    const u = i / (loops * 2);
    pts.push([lerp(x0, x1, u) + (i % 2 ? 18 : -18), y + (i % 2 ? -14 : 12) + (hash(i + seed) - 0.5) * 8]);
  }
  ink(ctx, pts, { w: 7, progress, seed, color: color || PAL.red, perSeg: 6, taper: [0.5, 0.6] });
}

// Hand-drawn dotted/dashed line (e.g. constellation joins)
function dashedInk(ctx, a, b, opts = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dash = opts.dash ?? 16;
  const gap = opts.gap ?? 12;
  const progress = opts.progress ?? 1;
  const n = Math.floor(len / (dash + gap));
  for (let i = 0; i < n; i++) {
    const u0 = (i * (dash + gap)) / len;
    const u1 = (i * (dash + gap) + dash) / len;
    if (u0 > progress) break;
    const uu1 = Math.min(u1, progress);
    ink(ctx, [[lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)], [lerp(a[0], b[0], uu1), lerp(a[1], b[1], uu1)]],
      { w: opts.w ?? 3.2, color: opts.color, seed: (opts.seed ?? 1) + i, boil: 0.8, perSeg: 2, taper: [0.6, 0.6], alpha: opts.alpha });
  }
}

// Dashed hand-inked line along a smooth spline through pts (open or closed)
function dashedPath(ctx, pts, opts = {}) {
  const src = opts.closed ? [...pts, pts[0], pts[1], pts[2]] : pts;
  let path = sampleSpline(src, 16);
  if (opts.closed) path = path.slice(0, Math.round(path.length * (pts.length / (pts.length + 2))) + 1);
  const lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = lens[lens.length - 1];
  const dash = opts.dash ?? 14, gap = opts.gap ?? 10;
  const limit = total * clamp(opts.progress ?? 1);
  const at = (d) => {
    let i = 1;
    while (i < lens.length - 1 && lens[i] < d) i++;
    const k = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    return [lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)];
  };
  let n = 0;
  for (let d = 0; d < limit; d += dash + gap, n++) {
    const e = Math.min(d + dash, limit);
    ink(ctx, [at(d), at((d + e) / 2), at(e)], { w: opts.w ?? 3.2, color: opts.color, seed: (opts.seed ?? 1) + n, boil: 0.8, perSeg: 3, taper: [0.6, 0.6], alpha: opts.alpha });
  }
}
