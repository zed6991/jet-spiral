// Flow-field painting test style: every shape is built from thousands of tapered brush strokes that follow a vector
// field and never cross (Van Gogh swirls in the sky, laminar strokes on the ice, molecule vortices up close).
// Strokes are traced once per scene in PROTO.init; renderFrame only draws them, growing each stroke in as a scene opens.
'use strict';

PROTO.fonts.push("italic 400 80px 'Playfair Display'", "400 80px 'Playfair Display'", "400 80px 'DM Serif Display'", "300 40px 'Inter'");

// ---------------------------------------------------------------- field helpers

function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const d = (gx, gy) => { const a = hash(((ix + gx) * 73856093) ^ ((iy + gy) * 19349663) ^ (seed * 83492791)) * TAU; return Math.cos(a) * (fx - gx) + Math.sin(a) * (fy - gy); };
  return lerp(lerp(d(0, 0), d(1, 0), u), lerp(d(0, 1), d(1, 1), u), v) * 1.4;
}
// white-on-transparent mask -> fast inside test
function makeMask(draw) {
  const c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw(g);
  const d = g.getImageData(0, 0, W, H).data;
  return (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? false : d[((y | 0) * W + (x | 0)) * 4 + 3] > 127);
}
// angle of the closest segment in a list of [x1, y1, x2, y2, tag]
function nearestSeg(segs, x, y) {
  let best = segs[0], bd = 1e9;
  for (const s of segs) {
    const dx = s[2] - s[0], dy = s[3] - s[1], k = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1));
    const d = Math.hypot(x - s[0] - dx * k, y - s[1] - dy * k); if (d < bd) { bd = d; best = s; }
  }
  return best;
}
const segAngle = (s) => Math.atan2(s[3] - s[1], s[2] - s[0]);
const polySegs = (pts, w, tag) => pts.slice(1).map((p, i) => [pts[i][0], pts[i][1], p[0], p[1], tag, w]);
// sum of vortex tangents over a base direction
function swirl(x, y, base, vortices) {
  let vx = Math.cos(base), vy = Math.sin(base);
  for (const [cx, cy, R, s] of vortices) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, w = Math.exp(-(d * d) / (R * R)) * 3;
    vx += (-dy / d) * s * w; vy += (dx / d) * s * w;
  }
  return Math.atan2(vy, vx);
}
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

// ---------------------------------------------------------------- streamlines

// evenly spaced, non-crossing streamlines: a grid cell (sep px) holds at most one stroke; strokes stop at region edges
function buildLines({ field, region, style, sep = 8, step = 2.5, maxSteps = 360, tries = 16000, seed = 1, minPts = 10 }) {
  const gw = Math.ceil(W / sep), gh = Math.ceil(H / sep), occ = new Int32Array(gw * gh).fill(-1), r = rng(seed), lines = [];
  const cellOf = (x, y) => ((y / sep) | 0) * gw + ((x / sep) | 0);
  for (let s = 0; s < tries; s++) {
    const x0 = r() * W, y0 = r() * H, c0 = cellOf(x0, y0);
    if (occ[c0] >= 0) continue;
    const reg = region(x0, y0), id = lines.length, cells = [c0];
    occ[c0] = id;
    const trace = (dir) => {
      const pts = []; let x = x0, y = y0;
      for (let i = 0; i < maxSteps; i++) {
        const a = field(x, y, reg); x += Math.cos(a) * step * dir; y += Math.sin(a) * step * dir;
        if (x < 0 || y < 0 || x >= W || y >= H || region(x, y) !== reg) break;
        const c = cellOf(x, y);
        if (occ[c] >= 0 && occ[c] !== id) break;
        if (occ[c] < 0) { occ[c] = id; cells.push(c); }
        pts.push([x, y]);
      }
      return pts;
    };
    const f = trace(1), b = trace(-1), pts = [...b.reverse(), [x0, y0], ...f];
    if (pts.length < minPts) { cells.forEach((c) => (occ[c] = -1)); continue; }
    lines.push({ pts, delay: r(), ...style(x0, y0, reg, r) });
  }
  return lines;
}
// tapered ribbon (brush stroke), drawn up to fraction g of its length, with a lighter sheen down one side
function drawStroke(ctx, L, g) {
  const N = L.pts.length, n = Math.min(N, Math.floor(N * g)); if (n < 3) return;
  const left = [], right = [];
  for (let i = 0; i < n; i += 2) {
    const p = L.pts[i], q = L.pts[Math.min(i + 2, n - 1)], o = L.pts[Math.max(i - 2, 0)];
    let dx = q[0] - o[0], dy = q[1] - o[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const w = L.w * 0.5 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * (i / (N - 1)))), 0.45);
    left.push([p[0] - dy * w, p[1] + dx * w]); right.push([p[0] + dy * w, p[1] - dx * w]);
  }
  ctx.beginPath(); left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fillStyle = L.color; ctx.fill();
  ctx.beginPath(); left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = L.sheen || 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4; ctx.stroke();
}

// ---------------------------------------------------------------- palettes

const PAL = {
  sky: ['#1d3b8f', '#2a56b8', '#3f7fd6', '#2a56b8', '#6fb0e8', '#1a2f78'],
  skyHi: ['#9fd4f0', '#cfeaf7', '#6fb0e8', '#f2dc8c'],
  skyDark: ['#0f1d58', '#162b78', '#13235f', '#1d3b8f'],
  star: ['#ffe58a', '#fff3c4', '#f6c94c'],
  moon: ['#ffe08a', '#ffd05a', '#fff3c4', '#f6b73c', '#ffeaa8'],
  hills: ['#141838', '#1a1f4a', '#22285e'],
  ice: ['#bfe3f7', '#8cc4e8', '#e7f6ff', '#a9d6f2', '#6fa9dc'],
  iceDark: ['#1b3a7a', '#24509a', '#173068', '#2c63b0'],
  gold: ['#ffcf5a', '#fff0b8', '#ffdd85', '#f6b73c'],
  coat: ['#ff5a36', '#ff7b3d', '#e8402a', '#ff6a3a'],
  legs: ['#2b1d5c', '#3a2a78', '#22174d'],
  skin: ['#ffe2c4', '#ffd2ad'],
  water: ['#e9fbff', '#c8f1ff', '#ffffff', '#a6e4ff'],
};
const BG = '#0a1238';

// ---------------------------------------------------------------- scenes

const SCENES = [];
const MOON = [820, 560];

function sceneHook() {
  const SK = (x, y) => [500 + (x - 500) * 1.3, 1334 + (y - 1334) * 1.3];   // pose drawn small, scaled up around the blade
  const skel = [
    ...polySegs([[585, 915], [520, 1090]], 84, 'coat'),
    ...polySegs([[530, 1090], [590, 1210], [578, 1322]], 46, 'legs'),
    ...polySegs([[510, 1090], [380, 1150], [236, 1188]], 40, 'legs'),
    ...polySegs([[578, 940], [680, 962], [790, 930]], 28, 'coat'),
    ...polySegs([[566, 945], [470, 1000], [378, 1010]], 28, 'coat'),
    ...polySegs([[572, 918], [470, 880], [370, 902], [290, 868]], 22, 'gold'),
    [600, 862, 601, 860, 'skin', 92],
  ].map(([x1, y1, x2, y2, tag, w]) => [...SK(x1, y1), ...SK(x2, y2), tag, w * 1.5]);
  const trail = Array.from({ length: 40 }, (_, i) => { const u = i / 39, a = 1 - u;
    return [a * a * a * 600 + 3 * a * a * u * 380 + 3 * a * u * u * 180 + u * u * u * -60, a * a * a * 1334 + 3 * a * a * u * 1342 + 3 * a * u * u * 1430 + u * u * u * 1590]; });
  const trailSegs = polySegs(trail, 0, 'gold');
  const skater = makeMask((g) => { skel.forEach((s) => { g.lineWidth = s[5]; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); });
    g.lineWidth = 9; g.beginPath(); [[520, 1334, 660, 1334], [196, 1200, 290, 1180]].forEach(([a, b, c, d]) => { g.moveTo(...SK(a, b)); g.lineTo(...SK(c, d)); }); g.stroke(); });
  const trailM = makeMask((g) => { g.lineWidth = 22; g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
  const hill = (x) => 1150 + 55 * noise2(x / 260, 0.5, 9) + 30 * Math.sin(x / 170);
  const vort = [[MOON[0], MOON[1], 300, 0.9], [380, 820, 230, -1], [230, 640, 80, 1], [430, 560, 64, 1], [130, 980, 70, -1], [960, 930, 90, 1], [700, 1010, 60, -1]];
  const region = (x, y) => (skater(x, y) ? 2 : trailM(x, y) ? 4 : Math.hypot(x - MOON[0], y - MOON[1]) < 112 ? 3 : y > 1250 ? 1 : y > hill(x) ? 5 : 0);
  const field = (x, y, reg) => {
    if (reg === 0) return swirl(x, y, 0.12 + noise2(x / 380, y / 380, 3) * 1.6, vort);
    if (reg === 3) return Math.atan2(y - MOON[1], x - MOON[0]) + Math.PI / 2;
    if (reg === 5) return noise2(x / 300, y / 120, 5) * 0.3;
    if (reg === 2) return segAngle(nearestSeg(skel, x, y)) + noise2(x / 60, y / 60, 2) * 0.15;
    if (reg === 4) return segAngle(nearestSeg(trailSegs, x, y));
    const s = nearestSeg(trailSegs, x, y), d = Math.hypot(x - s[0], y - s[1]);       // ice: laminar, pulled along the trail
    return lerp(segAngle(s), noise2(x / 600, y / 200, 7) * 0.22, clamp(d / 160));
  };
  const style = (x, y, reg, r) => {
    const v = r();
    if (reg === 2) { const tag = nearestSeg(skel, x, y)[4]; return { color: pick(PAL[tag], v), w: 6.5, sheen: 'rgba(255,255,255,0.35)' }; }
    if (reg === 3) return { color: pick(PAL.moon, v), w: 7, sheen: 'rgba(255,255,255,0.45)' };
    if (reg === 4) return { color: pick(PAL.gold, v), w: 5 };
    if (reg === 5) return { color: pick(PAL.hills, v), w: 6, sheen: 'rgba(255,255,255,0.08)' };
    if (reg === 1) {
      if (y > 1640) return { color: pick(PAL.iceDark, v), w: 5, sheen: 'rgba(255,255,255,0.12)' };
      const refl = Math.abs(x - MOON[0] + noise2(y / 40, 1, 4) * 40) < 70 * (1 - (y - 1250) / 500);
      return { color: refl && r() < 0.8 ? pick(PAL.gold, v) : pick(PAL.ice, v), w: 5 };
    }
    if (y < 470) return { color: pick(PAL.skyDark, v), w: 6.5, sheen: 'rgba(255,255,255,0.1)' };
    const dm = Math.hypot(x - MOON[0], y - MOON[1]);
    if (vort.slice(2).some(([cx, cy, R]) => Math.hypot(x - cx, y - cy) < R * 0.55)) return { color: pick(PAL.star, v), w: 6 };
    return { color: dm < 230 && r() < 0.7 ? pick(PAL.skyHi, v) : pick(PAL.sky, v), w: 6.5 };
  };
  return { lines: buildLines({ field, region, style, seed: 11 }), glow: [[MOON[0], MOON[1], 380, 'rgba(255,214,110,0.22)']] };
}

function sceneMelt() {
  const k = 2.3, ox = 560, oy = 960;
  const boot = makeMask((g) => { g.save(); g.translate(ox, oy); g.scale(k, k); g.beginPath();
    g.moveTo(-140, 0); g.lineTo(130, 0); g.quadraticCurveTo(178, 0, 170, -40); g.quadraticCurveTo(160, -84, 60, -96); g.lineTo(-30, -150);
    g.lineTo(-50, -300); g.lineTo(-160, -300); g.lineTo(-152, -120); g.quadraticCurveTo(-165, -30, -140, 0); g.fill(); g.restore(); });
  const blade = makeMask((g) => { g.save(); g.translate(ox, oy); g.scale(k, k); g.fillRect(-120, 0, 14, 30); g.fillRect(92, 0, 14, 30);
    g.beginPath(); g.moveTo(-165, 30); g.lineTo(175, 30); g.quadraticCurveTo(205, 30, 200, 4); g.lineTo(186, 4); g.quadraticCurveTo(188, 42, 160, 44); g.lineTo(-150, 44); g.quadraticCurveTo(-168, 44, -165, 30); g.fill(); g.restore(); });
  const iceTop = oy + 44 * k;
  const melt = (x, y) => y > iceTop && y < iceTop + 330 - Math.abs(x - 560) * 0.5 + noise2(x / 50, 0, 6) * 60 && Math.abs(x - 560) < 420;
  const region = (x, y) => (boot(x, y) ? 2 : blade(x, y) ? 4 : melt(x, y) ? 6 : y > iceTop ? 1 : 0);
  const field = (x, y, reg) => {
    if (reg === 0) return swirl(x, y, noise2(x / 300, y / 300, 21) * 2.4, [[250, 420, 170, 1], [870, 560, 200, -1]]);
    if (reg === 2) return -Math.PI / 2 + 0.25 * Math.sin(y / 90) + noise2(x / 80, y / 80, 3) * 0.2;
    if (reg === 4) return 0.01;
    if (reg === 6) return Math.PI / 2 + noise2(x / 70, y / 140, 8) * 0.7;          // drips run down from the blade
    return noise2(x / 500, y / 160, 9) * 0.18;
  };
  const style = (x, y, reg, r) => {
    const v = r();
    if (reg === 2) return { color: pick(y < oy - 230 ? PAL.gold : PAL.coat, v), w: 6.5 };
    if (reg === 4) return { color: pick(PAL.gold, v), w: 5, sheen: 'rgba(255,255,255,0.5)' };
    if (reg === 6) return { color: pick(PAL.water, v), w: 5.5, sheen: 'rgba(120,200,255,0.5)' };
    if (reg === 1) return { color: pick(y > 1640 ? PAL.iceDark : PAL.ice, v), w: 5 };
    return { color: pick(PAL.skyDark.concat(PAL.sky), v), w: 6.5, sheen: 'rgba(255,255,255,0.1)' };
  };
  return { lines: buildLines({ field, region, style, seed: 23 }), glow: [[560, iceTop + 60, 360, 'rgba(200,240,255,0.18)']] };
}

function sceneSqueeze() {
  const atoms = [];
  for (let row = 0; row < 7; row++) for (let col = -1; col < 8; col++) {
    const loose = row < 1, x = 70 + col * 160 + (row % 2) * 80 + (loose ? (hash(col * 7 + 1) - 0.5) * 70 : 0);
    const y = 820 + row * 140 + (loose ? (hash(col * 13 + 5) - 0.5) * 60 : 0);
    atoms.push([x, y, 86, (loose ? 0.6 + hash(col) * 0.8 : 1) * (hash(row * 9 + col) < (loose ? 0.5 : 0) ? -1 : 1), loose]);
  }
  const bladeM = makeMask((g) => { g.beginPath(); g.roundRect(150, 600, 780, 46, 23); g.fill(); g.fillRect(320, 470, 40, 140); g.fillRect(720, 470, 40, 140); });
  const region = (x, y) => (bladeM(x, y) ? 4 : y < 600 ? 7 : y < 720 ? 8 : 1);
  const field = (x, y, reg) => {
    if (reg === 7) return Math.PI / 2 + noise2(x / 200, y / 200, 31) * 0.25;
    if (reg === 4) return 0;
    if (reg === 8) return noise2(x / 90, y / 90, 33) * TAU;                          // the loose, wobbly top layer
    return swirl(x, y, 0, atoms);
  };
  const near = (x, y) => atoms.reduce((b, a) => { const d = Math.hypot(x - a[0], y - a[1]); return d < b[0] ? [d, a] : b; }, [1e9, null]);
  const style = (x, y, reg, r) => {
    const v = r();
    if (reg === 7) return { color: pick(x > 300 && x < 780 ? PAL.coat : PAL.skyDark, v), w: 6, sheen: 'rgba(255,255,255,0.12)' };
    if (reg === 4) return { color: pick(PAL.gold, v), w: 5, sheen: 'rgba(255,255,255,0.5)' };
    if (reg === 8) return { color: pick(PAL.water, v), w: 5 };
    if (y > 1640) return { color: pick(PAL.iceDark, v), w: 5, sheen: 'rgba(255,255,255,0.12)' };
    const [d, a] = near(x, y);
    if (d < 34) return { color: pick(a[4] ? ['#ffb3a0', '#ffd2c2'] : PAL.moon, v), w: 6, sheen: 'rgba(255,255,255,0.5)' };
    if (d < 70) return { color: pick(a[4] ? PAL.water : PAL.skyHi, v), w: 5.5 };
    return { color: pick(PAL.sky, v), w: 5.5 };
  };
  return { lines: buildLines({ field, region, style, seed: 37, sep: 7.5 }), glow: [[540, 640, 420, 'rgba(255,190,90,0.16)']] };
}

// ---------------------------------------------------------------- frame

let CANVAS_GRAIN = null;
PROTO.init = async () => {
  SCENES.push({ t0: 0, label: null, ...sceneHook() });
  SCENES.push({ t0: cue('melts-0.05'), label: 'I.  THE MYTH', ...sceneMelt() });
  SCENES.push({ t0: cue('your weight-0.1'), label: 'II.  THE SQUEEZE', ...sceneSqueeze() });
  CANVAS_GRAIN = makeCanvas(540, 960); const g = CANVAS_GRAIN.getContext('2d'), id = g.createImageData(540, 960);
  for (let i = 0; i < id.data.length; i += 4) { const v = 110 + hash(i) * 40; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0);
};

PROTO.draw = (ctx, t) => {
  const sc = [...SCENES].reverse().find((s) => t >= s.t0) || SCENES[0], age = t - sc.t0;
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = 'round';
  sc.lines.forEach((L) => drawStroke(ctx, L, clamp((age - L.delay * 0.35) / 0.45)));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  sc.glow.forEach(([x, y, r, c]) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); });
  ctx.restore();
  // canvas grain + vignette
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.35; ctx.drawImage(CANVAS_GRAIN, 0, 0, W, H); ctx.restore();
  const vg = ctx.createRadialGradient(540, 960, 500, 540, 960, 1250); vg.addColorStop(0, 'rgba(5,8,30,0)'); vg.addColorStop(1, 'rgba(5,8,30,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // editorial type
  const ta = clamp(age / 0.5);
  ctx.save(); ctx.globalAlpha = ta; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3dc'; ctx.shadowColor = 'rgba(5,10,40,0.8)'; ctx.shadowBlur = 18;
  if (!sc.label) {
    ctx.font = "300 30px 'Inter'"; ctx.letterSpacing = '10px'; ctx.fillText('A STUDY IN FRICTION', 545, 160); ctx.letterSpacing = '0px';
    ctx.font = "italic 400 132px 'Playfair Display'"; ctx.fillText('Why is ice', 540, 310);
    ctx.fillStyle = '#ffd772'; ctx.fillText('slippery?', 540, 440);
  } else {
    ctx.font = "300 30px 'Inter'"; ctx.letterSpacing = '10px'; ctx.fillText(sc.label, 545, 160); ctx.letterSpacing = '0px';
  }
  ctx.restore();
  softCaption(ctx, t, { y: 1770, size: 80, font: 'DM Serif Display', upper: false, fill: '#fff3dc', hot: '#ffd772', shadow: 'rgba(5,10,40,0.75)' });
};
