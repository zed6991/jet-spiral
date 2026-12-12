// "Collage" style: cut-out collage motion graphics (vertical Shorts), Canvas 2D.
// Photo cut-outs (AI-painted subjects cut out by tools/cutout.py, or public-domain prints) get a white scissor-cut
// sticker border and a soft drop shadow, and can be shown in colour, black and white, halftone or duotone. Around them:
// coloured paper with grain, torn strips with fibrous white rims, newsprint scraps, halftone dots, masking tape,
// ransom-note letters, label-maker tape, marker doodles that draw themselves, comic bursts.
// Everything that moves is animated "on twos" (12 fps) with a per-frame boil, like hand-placed stop motion; the camera
// (push-ins, shakes) runs at the full frame rate. A film is a kit: js/cl-<kit>.js -> CLKIT.scenes.
'use strict';

const CL = { c: null, scenes: [], img: {}, tex: {}, cache: {}, shakes: [], flashes: [] };
const CLKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;
const STOPF = 12;
const st = (t) => Math.floor(t * STOPF + 1e-6) / STOPF;
const INK = '#171513', PAPER = '#f6f1e6', STICKER = '#fbf9f3';
const FONT = { bebas: "'Bebas Neue'", block: "'Archivo Black'", abril: "'Abril Fatface'", serif: "'DM Serif Display'",
  play: "'Playfair Display'", mono: "'Rubik Mono One'", type: "'Special Elite'", brush: "'Caveat Brush'", hand: "'Patrick Hand'", sans: "'Inter'" };

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

// ---------------------------------------------------------------- timing helpers (stepped)

const lin = (t, a, b) => clamp((st(t) - a) / (b - a));
const ez = (t, a, b, fn = ease.inOut) => fn(lin(t, a, b));
// 0 -> 1 with a springy overshoot, stepped
function ap(t, at, dur = 0.25) { const p = lin(t, at, at + dur); return p <= 0 ? 0 : p >= 1 ? 1 : ease.back(p, 2.6); }
// entrance transform for a piece: kinds pop | slap | up | down | left | right | none
function enter(t, at, kind = 'pop', dur) {
  if (t < at - 1e-6 && kind !== 'none') return null;
  const k = kind === 'slap' ? lin(t, at, at + (dur || 0.17)) : ap(t, at, dur || 0.25);
  switch (kind) {
    case 'slap': return { s: lerp(1.35, 1, ease.out(k)), r: (1 - k) * 0.06, dx: 0, dy: 0 };
    case 'up': return { s: 1, r: (1 - k) * 0.12, dx: 0, dy: (1 - k) * 1300 };
    case 'down': return { s: 1, r: (1 - k) * -0.12, dx: 0, dy: (k - 1) * 1300 };
    case 'left': return { s: 1, r: (1 - k) * -0.15, dx: (k - 1) * 1200, dy: 0 };
    case 'right': return { s: 1, r: (1 - k) * 0.15, dx: (1 - k) * 1200, dy: 0 };
    case 'none': return { s: 1, r: 0, dx: 0, dy: 0 };
    default: return { s: Math.max(0.001, k), r: (1 - k) * 0.25, dx: 0, dy: 0 };
  }
}
// leave: 0..1 scale-out after `at`
function gone(t, at, dur = 0.17) { return 1 - lin(t, at, at + dur); }
function wig(t, seed, amp = 1) { return noise1(st(t) * 3.1, seed) * amp; }
function shake(at, amp = 18, dur = 0.3) { CL.shakes.push([at, amp, dur]); }
function flash(at, col = '#fff', dur = 0.08) { CL.flashes.push([at, col, dur]); }

// ---------------------------------------------------------------- textures

function makeTextures() {
  // fine paper grain + fibres (overlay)
  const g = mkCanvas(512, 512), x = g.getContext('2d'), R = rng(77);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  const img = x.getImageData(0, 0, 512, 512), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (R() - 0.5) * 30; d[i] = d[i + 1] = d[i + 2] = v; }
  x.putImageData(img, 0, 0);
  x.globalAlpha = 0.16; x.lineWidth = 1;
  for (let i = 0; i < 1100; i++) {
    const px = R() * 512, py = R() * 512, a = R() * TAU, l = 5 + R() * 20;
    x.strokeStyle = R() < 0.5 ? '#ffffff' : '#333333';
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  CL.tex.grain = g;
  // big soft mottling (multiply over the frame: uneven paper and print density)
  const m = mkCanvas(540, 960), mx = m.getContext('2d');
  mx.fillStyle = '#fff'; mx.fillRect(0, 0, 540, 960);
  for (let i = 0; i < 70; i++) {
    const px = R() * 540, py = R() * 960, r = 40 + R() * 160, gr = mx.createRadialGradient(px, py, 0, px, py, r);
    const v = 225 + Math.floor(R() * 25);
    gr.addColorStop(0, `rgba(${v},${v - 6},${v - 16},0.5)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    mx.fillStyle = gr; mx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) { mx.fillStyle = `rgba(60,45,30,${0.05 + R() * 0.12})`; mx.beginPath(); mx.arc(R() * 540, R() * 960, R() * 1.3, 0, TAU); mx.fill(); }  // dust
  CL.tex.mottle = m;
  // newsprint: columns of grey "text" lines with the odd headline bar
  const n = mkCanvas(600, 800), nx = n.getContext('2d'), RN = rng(19);
  nx.fillStyle = '#ebe5d6'; nx.fillRect(0, 0, 600, 800);
  for (let col = 0; col < 4; col++) {
    const x0 = 14 + col * 146;
    let y = 16;
    while (y < 790) {
      if (RN() < 0.07) { nx.fillStyle = 'rgba(30,28,25,0.8)'; nx.fillRect(x0, y, 120 + RN() * 12, 16); y += 26; continue; }
      if (RN() < 0.05) { nx.fillStyle = 'rgba(40,38,34,0.25)'; nx.fillRect(x0, y, 132, 60); y += 70; continue; }
      const L = RN() < 0.12 ? 40 + RN() * 70 : 128 + RN() * 6;
      nx.fillStyle = `rgba(40,38,34,${0.3 + RN() * 0.25})`;
      let xx = x0;
      while (xx < x0 + L) { const ww = 6 + RN() * 22; nx.fillRect(xx, y, Math.min(ww, x0 + L - xx), 3.2); xx += ww + 3; }
      y += 8.5;
    }
  }
  CL.tex.news = n;
  // graph paper
  const gp = mkCanvas(240, 240), gx = gp.getContext('2d');
  gx.fillStyle = '#f3f1ea'; gx.fillRect(0, 0, 240, 240);
  gx.strokeStyle = 'rgba(70,130,180,0.28)'; gx.lineWidth = 1;
  for (let i = 0; i <= 240; i += 24) { gx.beginPath(); gx.moveTo(i + 0.5, 0); gx.lineTo(i + 0.5, 240); gx.moveTo(0, i + 0.5); gx.lineTo(240, i + 0.5); gx.stroke(); }
  gx.strokeStyle = 'rgba(70,130,180,0.5)'; gx.strokeRect(0.5, 0.5, 240, 240);
  CL.tex.graph = gp;
}
function pat(c, name, ox = 0, oy = 0, s = 1) {
  const key = 'pat_' + name;
  if (!CL.cache[key]) CL.cache[key] = c.createPattern(CL.tex[name], 'repeat');
  const p = CL.cache[key]; p.setTransform(new DOMMatrix([s, 0, 0, s, ox, oy])); return p;
}
// halftone dot pattern (rotated 45 deg), cached per colour/size
function dots(c, color, spacing = 14, r = 4) {
  const key = `dots_${color}_${spacing}_${r}`;
  if (!CL.cache[key]) {
    const t = mkCanvas(spacing, spacing), x = t.getContext('2d');
    x.fillStyle = color;
    for (const [px, py] of [[0, 0], [spacing, 0], [0, spacing], [spacing, spacing], [spacing / 2, spacing / 2]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    CL.cache[key] = c.createPattern(t, 'repeat');
  }
  return CL.cache[key];
}
function grainOver(c, ox, oy, a = 0.5) {
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha *= a; c.fillStyle = pat(c, 'grain', ox, oy); c.fill(); c.restore();
}

// ---------------------------------------------------------------- photo cut-outs

function luminance(d, i) { return (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; }
function halftoneCanvas(src, ink, paper, cells, gamma = 1) {
  const w = src.width, h = src.height, s = Math.max(4, w / cells);
  const sw = Math.ceil((w / s) * 2), sh = Math.ceil((h / s) * 2), sm = mkCanvas(sw, sh), sx = sm.getContext('2d');
  sx.drawImage(src, 0, 0, sw, sh);
  const d = sx.getImageData(0, 0, sw, sh).data;
  const out = mkCanvas(w, h), o = out.getContext('2d');
  o.fillStyle = paper; o.fillRect(0, 0, w, h); o.fillStyle = ink; o.beginPath();
  const ca = Math.cos(Math.PI / 4), sa = Math.sin(Math.PI / 4), Rr = Math.hypot(w, h) / 2 + s;
  for (let v = -Rr; v < Rr; v += s) for (let u = -Rr; u < Rr; u += s) {
    const x = w / 2 + u * ca - v * sa, y = h / 2 + u * sa + v * ca;
    if (x < -s || y < -s || x > w + s || y > h + s) continue;
    const ix = clamp(Math.floor((x / w) * sw), 0, sw - 1), iy = clamp(Math.floor((y / h) * sh), 0, sh - 1), i = (iy * sw + ix) * 4;
    if (d[i + 3] < 25) continue;
    const L = Math.pow(clamp((luminance(d, i) - 0.06) / 0.86), gamma), r = s * 0.74 * Math.sqrt(1 - L);
    if (r > 0.35) { o.moveTo(x + r, y); o.arc(x, y, r, 0, TAU); }
  }
  o.fill();
  o.globalCompositeOperation = 'destination-in'; o.drawImage(src, 0, 0);
  return out;
}
function duoCanvas(src, dark, light) {
  const out = mkCanvas(src.width, src.height), o = out.getContext('2d');
  o.filter = 'grayscale(1) contrast(1.25)'; o.drawImage(src, 0, 0); o.filter = 'none';
  const id = o.getImageData(0, 0, out.width, out.height), d = id.data;
  const A = hexRgb(dark), B = hexRgb(light);
  for (let i = 0; i < d.length; i += 4) { const L = d[i] / 255; d[i] = A[0] + (B[0] - A[0]) * L; d[i + 1] = A[1] + (B[1] - A[1]) * L; d[i + 2] = A[2] + (B[2] - A[2]) * L; }
  o.putImageData(id, 0, 0);
  return out;
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// mode: color | bw | ht | ht:<ink>:<paper> | duo:<dark>:<light> | red (red ink halftone) ...; border in source px (0 = none)
function treated(id, mode = 'color', border) {
  const key = `${id}|${mode}|${border}`;
  if (CL.cache[key]) return CL.cache[key];
  const src = CL.img[id];
  if (!src) throw new Error(`collage: no image "${id}"`);
  const w = src.width, h = src.height, base = mkCanvas(w, h), b = base.getContext('2d');
  const [m, a1, a2] = mode.split(':');
  if (m === 'color') { b.filter = 'saturate(1.18) contrast(1.08)'; b.drawImage(src, 0, 0); }
  else if (m === 'bw') { b.filter = 'grayscale(1) contrast(1.35) brightness(1.06)'; b.drawImage(src, 0, 0); }
  else if (m === 'sepia') { b.filter = 'sepia(0.75) contrast(1.15)'; b.drawImage(src, 0, 0); }
  else if (m === 'ht') b.drawImage(halftoneCanvas(src, a1 || INK, a2 || STICKER, w > 700 ? 120 : 95), 0, 0);
  else if (m === 'duo') b.drawImage(duoCanvas(src, a1, a2), 0, 0);
  else throw new Error(`collage: unknown mode ${mode}`);
  b.filter = 'none';
  const bd = border ?? Math.round(Math.max(w, h) * 0.022), p = bd + 24;
  const cv = mkCanvas(w + p * 2, h + p * 2), x = cv.getContext('2d');
  if (bd > 0) {  // scissor-cut white sticker: the silhouette stamped around a circle, then filled
    for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; x.drawImage(base, p + Math.cos(a) * bd, p + Math.sin(a) * bd); }
    x.globalCompositeOperation = 'source-in'; x.fillStyle = STICKER; x.fillRect(0, 0, cv.width, cv.height);
    x.globalCompositeOperation = 'source-over';
  }
  x.drawImage(base, p, p);
  const mask = mkCanvas(cv.width, cv.height), mk = mask.getContext('2d');
  mk.drawImage(cv, 0, 0);
  // paper grain on the whole sticker (a grain layer masked to the sticker, overlaid)
  const gl = mkCanvas(cv.width, cv.height), gx = gl.getContext('2d');
  gx.fillStyle = gx.createPattern(CL.tex.grain, 'repeat'); gx.fillRect(0, 0, gl.width, gl.height);
  gx.globalCompositeOperation = 'destination-in'; gx.drawImage(mask, 0, 0);
  x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.4; x.drawImage(gl, 0, 0); x.restore();
  // soft shadow silhouette
  const sh = mkCanvas(cv.width, cv.height), sx = sh.getContext('2d');
  sx.filter = `blur(${Math.max(4, Math.round(Math.max(w, h) * 0.008))}px)`; sx.drawImage(mask, 0, 0); sx.filter = 'none';
  sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#1a0f05'; sx.fillRect(0, 0, sh.width, sh.height);
  return (CL.cache[key] = { cv, sh, w, h, p });
}

// draw a cut-out. o: h | w (size in stage px of the subject), rot, mode, border, flip, alpha, sh (shadow 0..3), ax/ay anchor
// (0..1 of the subject), seed, boil (px), e (an enter() result), sx/sy squash, clip(c, w, h) to clip in subject coords
function cut(c, id, x, y, o = {}) {
  const e = o.e === undefined ? { s: 1, r: 0, dx: 0, dy: 0 } : o.e;
  if (!e) return;
  const T = treated(id, o.mode || 'color', o.border);
  const s = (o.h ? o.h / T.h : o.w ? o.w / T.w : o.s || 1) * e.s;
  const f = Math.floor(st(o.t ?? CL.t) * STOPF), R = rng((o.seed ?? strSeed(id)) * 131 + f * 7), bo = o.boil ?? 1.6;
  c.save();
  c.translate(x + e.dx + (R() - 0.5) * 2 * bo, y + e.dy + (R() - 0.5) * 2 * bo);
  c.rotate((o.rot || 0) + e.r + (R() - 0.5) * 0.006 * bo);
  c.scale(s * (o.flip ? -1 : 1) * (o.sx || 1), s * (o.sy || 1));
  c.translate(-T.w * (o.ax ?? 0.5) - T.p, -T.h * (o.ay ?? 0.5) - T.p);
  if (o.clip) { c.beginPath(); o.clip(c, T.w, T.h, T.p); c.clip(); }
  const a = o.alpha ?? 1, shd = o.sh ?? 1.2;
  if (shd > 0) {
    const off = (5 + shd * 7) / s;
    c.globalAlpha = a * (0.3 + shd * 0.06); c.drawImage(T.sh, off * 0.6, off);
  }
  c.globalAlpha = a; c.drawImage(T.cv, 0, 0);
  c.restore();
}
const imgW = (id) => CL.img[id].width, imgH = (id) => CL.img[id].height;

// ---------------------------------------------------------------- paper pieces

function jag(pts, seed, amp = 1.4, step = 16) {
  const R = rng(seed), out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / step)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let k = 0; k < n; k++) { const f = k / n, j = k === 0 ? 0 : (R() - 0.5) * 2 * amp; out.push([lerp(a[0], b[0], f) + nx * j, lerp(a[1], b[1], f) + ny * j]); }
  }
  return out;
}
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function shadowOn(c, depth = 1) {
  c.shadowColor = `rgba(25,14,4,${0.2 + 0.07 * depth})`; c.shadowBlur = (4 + depth * 6) * RS; c.shadowOffsetX = (1 + depth * 2.5) * RS; c.shadowOffsetY = (2 + depth * 4) * RS;
}
// cut paper shape. fill: colour string | 'news' | 'graph' | CanvasPattern. o: depth, seed, amp, torn (rim px), rimCol, grain
function paper(c, pts, fill, o = {}) {
  const seed = o.seed ?? 1, cutp = jag(pts, seed, o.amp ?? 1.3);
  const fs = fill === 'news' || fill === 'graph' ? pat(c, fill, seed * 13 % 300, seed * 29 % 400) : fill;
  if (o.torn) {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const rim = jag(pts.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + (dx / l) * o.torn, y + (dy / l) * o.torn]; }), seed + 9, (o.amp ?? 1.3) + o.torn * 0.6, 6);
    c.save(); if (o.depth !== 0) shadowOn(c, o.depth ?? 1); poly(c, rim); c.fillStyle = o.rimCol || STICKER; c.fill(); c.restore();
    poly(c, cutp); c.fillStyle = fs; c.fill();
  } else {
    c.save(); if (o.depth !== 0) shadowOn(c, o.depth ?? 1); poly(c, cutp); c.fillStyle = fs; c.fill(); c.restore();
    poly(c, cutp);
  }
  if (o.grain !== false) grainOver(c, seed * 37, seed * 53, 0.55);
}
const SH = {
  rect: (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]],
  crect: (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
  circle: (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r]),
  ellipse: (cx, cy, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry]),
  star: (cx, cy, r1, r2, n = 12, seed = 1) => { const R = rng(seed); return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU - Math.PI / 2, r = (i % 2 ? r2 : r1) * (0.85 + R() * 0.3); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); },
};
// torn-edged strip: a rectangle whose top/bottom (or all) edges are ragged, with the white fibre rim showing
function tornStrip(c, x, y, w, h, fill, o = {}) {
  const R = rng(o.seed ?? 3), top = [], bot = [], n = Math.max(6, Math.round(w / 22)), A = o.rough ?? 9;
  for (let i = 0; i <= n; i++) top.push([x + (w * i) / n, y + (R() - 0.5) * A]);
  for (let i = n; i >= 0; i--) bot.push([x + (w * i) / n, y + h + (R() - 0.5) * A]);
  const pts = top.concat(bot);
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(o.rot || 0); c.translate(-x - w / 2, -y - h / 2);
  paper(c, pts, fill, { seed: o.seed ?? 3, torn: o.torn ?? 5, depth: o.depth ?? 1, amp: 1.5 });
  c.restore();
}
// full-frame background sheet
function sheet(c, fill, o = {}) {
  c.fillStyle = fill === 'news' || fill === 'graph' ? pat(c, fill, 0, 0, o.scale || 1.6) : fill;
  c.fillRect(-60, -60, W + 120, H + 120);
  c.beginPath(); c.rect(-60, -60, W + 120, H + 120); grainOver(c, 0, 0, 0.6);
  if (o.ht) {  // halftone falloff from a corner: dots grow toward (hx, hy)
    const [hx, hy, col, rad, sp = 26] = o.ht;
    c.save(); c.fillStyle = col; c.beginPath();
    const ca = Math.cos(Math.PI / 4), sa = Math.sin(Math.PI / 4);
    for (let v = -rad; v <= rad; v += sp) for (let u = -rad; u <= rad; u += sp) {
      const x = hx + u * ca - v * sa, y = hy + u * sa + v * ca, d = Math.hypot(x - hx, y - hy) / rad;
      if (d >= 1 || x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const r = sp * 0.5 * Math.pow(1 - d, 0.8);
      if (r > 0.6) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
    }
    c.fill(); c.restore();
  }
}

// masking tape
function tape(c, x, y, w, rot = 0, seed = 1, col = 'rgba(236,224,186,0.86)') {
  const h = 46, R = rng(seed), pts = [];
  const n = 5;
  for (let i = 0; i <= n; i++) pts.push([-w / 2 + (R() - 0.5) * 5, -h / 2 + (h * i) / n]);
  for (let i = n; i >= 0; i--) pts.push([w / 2 + (R() - 0.5) * 5, -h / 2 + (h * i) / n]);
  c.save(); c.translate(x, y); c.rotate(rot);
  c.save(); c.shadowColor = 'rgba(30,20,8,0.18)'; c.shadowBlur = 3 * RS; c.shadowOffsetY = 1.5 * RS;
  poly(c, pts); c.fillStyle = col; c.fill(); c.restore();
  poly(c, pts); grainOver(c, seed * 11, seed * 7, 0.8);
  c.restore();
}

// ---------------------------------------------------------------- marker doodles (draw on, boil at 12 fps)

function smoothPts(pts, seed, amp, t) {
  const f = Math.floor(st(t ?? CL.t) * STOPF), R = rng(seed * 977 + f * 13);
  return pts.map(([x, y]) => [x + (R() - 0.5) * amp, y + (R() - 0.5) * amp]);
}
// polyline drawn on to fraction k
function marker(c, pts, k, o = {}) {
  if (k <= 0) return;
  const P = smoothPts(pts, o.seed ?? 5, o.boil ?? 2.2);
  let L = 0; const seg = [];
  for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
  let rem = L * clamp(k);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = o.color || INK; c.lineWidth = o.w || 10;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 0; }
  c.beginPath(); c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length && rem > 0; i++) {
    const f = Math.min(1, rem / seg[i - 1]);
    c.lineTo(lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)); rem -= seg[i - 1];
  }
  c.stroke();
  c.globalAlpha = 0.35; c.lineWidth = (o.w || 10) * 0.45; c.translate(1.5, -1.2); c.stroke();  // dry-brush streak
  c.restore();
}
function mCircle(c, cx, cy, rx, ry, k, o = {}) {
  const n = 46, pts = [];
  for (let i = 0; i <= n * 1.12; i++) { const a = -2.2 + (i / n) * TAU, wob = 1 + 0.04 * Math.sin(i * 0.7 + (o.seed || 1)); pts.push([cx + Math.cos(a) * rx * wob * (1 + i / n * 0.05), cy + Math.sin(a) * ry * wob]); }
  marker(c, pts, k, o);
}
function mArrow(c, x1, y1, x2, y2, k, o = {}) {
  const bend = o.bend ?? 0.15, mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend, pts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([(1 - u) * (1 - u) * x1 + 2 * u * (1 - u) * mx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * my + u * u * y2]); }
  marker(c, pts, clamp(k * 1.25), o);
  if (k > 0.8) {
    const a = Math.atan2(y2 - my, x2 - mx), hl = o.head || 38;
    marker(c, [[x2 + Math.cos(a + 2.6) * hl, y2 + Math.sin(a + 2.6) * hl], [x2, y2], [x2 + Math.cos(a - 2.6) * hl, y2 + Math.sin(a - 2.6) * hl]], clamp((k - 0.8) / 0.2), o);
  }
}
function mX(c, cx, cy, r, k, o = {}) {
  marker(c, [[cx - r, cy - r], [cx + r, cy + r]], clamp(k * 2), o);
  marker(c, [[cx + r, cy - r * 0.9], [cx - r * 0.95, cy + r]], clamp(k * 2 - 1), { ...o, seed: (o.seed || 5) + 1 });
}
function mCheck(c, cx, cy, r, k, o = {}) { marker(c, [[cx - r, cy], [cx - r * 0.3, cy + r * 0.7], [cx + r, cy - r * 0.9]], k, o); }
function mUnder(c, x1, x2, y, k, o = {}) { marker(c, [[x1, y + 4], [lerp(x1, x2, 0.5), y - 3], [x2, y + 2]], k, o); }
function mZig(c, x1, y1, x2, y2, n, k, o = {}) {
  const pts = [], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, A = o.amp || 22;
  for (let i = 0; i <= n; i++) { const u = i / n, s = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1); pts.push([x1 + dx * u + nx * A * s, y1 + dy * u + ny * A * s]); }
  marker(c, pts, k, o);
}
// emphasis ticks radiating from a point
function mTicks(c, cx, cy, r, n, k, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (o.a0 ?? -Math.PI / 2) + (i - (n - 1) / 2) * (o.spread ?? 0.45);
    marker(c, [[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a) * (r + (o.len || 40)), cy + Math.sin(a) * (r + (o.len || 40))]], k, { ...o, seed: (o.seed || 3) + i });
  }
}
// hand-lettered word
function scrawl(c, str, x, y, o = {}) {
  const f = Math.floor(st(CL.t) * STOPF), R = rng((o.seed ?? 3) * 31 + f);
  c.save(); c.translate(x + (R() - 0.5) * 2, y + (R() - 0.5) * 2); c.rotate((o.rot || 0) + (R() - 0.5) * 0.01);
  c.font = `${o.size || 64}px ${o.font || FONT.brush}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.k !== undefined && o.k < 1) { const wd = c.measureText(str).width; c.beginPath(); const x0 = o.align === 'left' ? 0 : -wd / 2; c.rect(x0 - 10, -200, (wd + 20) * clamp(o.k), 400); c.clip(); }
  c.fillStyle = o.color || INK; c.fillText(str, 0, 0);
  c.restore();
}

// ---------------------------------------------------------------- type

const RANSOM = [
  (acc) => ({ bg: STICKER, fg: INK, font: FONT.abril }),
  (acc) => ({ bg: INK, fg: STICKER, font: FONT.bebas, up: 1.15 }),
  (acc) => ({ bg: acc, fg: INK, font: FONT.block }),
  (acc) => ({ bg: 'news', fg: INK, font: FONT.serif }),
  (acc) => ({ bg: STICKER, fg: acc, font: FONT.play, weight: 900 }),
  (acc) => ({ bg: '#f1c94b', fg: INK, font: FONT.bebas, up: 1.15 }),
  (acc) => ({ bg: acc, fg: STICKER, font: FONT.abril }),
];
// ransom-note word(s): each letter on its own scrap. o: at (first letter time), stagger, seed, acc (accent), styles, maxW
function ransom(c, str, x, y, size, o = {}) {
  const R = rng(o.seed ?? strSeed(str)), acc = o.acc || '#e63946', st0 = o.at ?? -9, stag = o.stagger ?? 0.045;
  const L = [...str].map((ch, i) => {
    const sty = (o.styles || RANSOM)[Math.floor(R() * (o.styles || RANSOM).length)](acc), k = 0.86 + R() * 0.3;
    return { ch, sty, k, rot: (R() - 0.5) * 0.22, dy: (R() - 0.5) * size * 0.14, seed: Math.floor(R() * 1e6), i };
  });
  c.save();
  const ws = L.map((l) => { if (l.ch === ' ') return size * 0.35; c.font = `${l.sty.weight || 400} ${size * l.k * (l.sty.up || 1)}px ${l.sty.font}`; return c.measureText(l.ch).width + size * 0.3 * l.k; });
  const tot = ws.reduce((a, b) => a + b, 0), sc = Math.min(1, (o.maxW || 980) / tot);
  c.translate(x, y); c.scale(sc, sc);
  let cx = -tot / 2, n = 0;
  L.forEach((l, i) => {
    const w = ws[i];
    if (l.ch !== ' ') {
      const e = enter(CL.t, st0 + n * stag, o.kind || 'slap', 0.12);
      n++;
      if (e) {
        const hh = size * l.k * 1.12, fs = size * l.k * (l.sty.up || 1);
        c.save(); c.translate(cx + w / 2, l.dy); c.rotate(l.rot + e.r); c.scale(e.s, e.s);
        paper(c, SH.crect(w - size * 0.06, hh), l.sty.bg, { seed: l.seed, depth: o.depth ?? 1.2, amp: 1.6 });
        c.font = `${l.sty.weight || 400} ${fs}px ${l.sty.font}`; c.fillStyle = l.sty.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(l.ch, 0, fs * 0.06);
        c.restore();
      }
    }
    cx += w;
  });
  c.restore();
  return tot * sc;
}
// label-maker tape: embossed white capitals on a coloured plastic strip
function label(c, str, x, y, size = 44, o = {}) {
  const e = o.e === undefined ? { s: 1, r: 0, dx: 0, dy: 0 } : o.e;
  if (!e) return;
  c.save(); c.font = `400 ${size}px ${FONT.mono}`; c.letterSpacing = `${size * 0.08}px`;
  const w = c.measureText(str).width + size * 1.1, h = size * 1.6;
  c.translate(x + e.dx, y + e.dy); c.rotate((o.rot || 0) + e.r); c.scale(e.s, e.s);
  c.save(); shadowOn(c, 1); c.fillStyle = o.bg || INK; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 6); c.fill(); c.restore();
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.2)');
  c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 6); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillText(str, 1.5, 3);
  c.fillStyle = o.fg || '#f4f1ea'; c.fillText(str, 0, 1);
  c.restore();
}
// big headline type with an offset halftone shadow, optionally on a torn strip
function headline(c, str, x, y, size, o = {}) {
  const e = o.e === undefined ? { s: 1, r: 0, dx: 0, dy: 0 } : o.e;
  if (!e) return;
  c.save(); c.font = `400 ${size}px ${o.font || FONT.bebas}`; c.letterSpacing = `${o.ls ?? size * 0.02}px`;
  const w = c.measureText(str).width;
  const sc = Math.min(1, (o.maxW || 1000) / w);
  c.translate(x + e.dx, y + e.dy); c.rotate((o.rot || 0) + e.r); c.scale(e.s * sc, e.s * sc);
  if (o.strip) tornStrip(c, -w / 2 - size * 0.25, -size * 0.55, w + size * 0.5, size * 1.08, o.strip, { seed: o.seed ?? 4, torn: 6 });
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (o.shadow !== false) { c.fillStyle = dots(c, o.shadowCol || INK, 9, 2.6); c.fillText(str, size * 0.06, size * 0.08); }
  c.fillStyle = o.color || INK; c.fillText(str, 0, size * 0.03);
  c.restore();
  return w * sc;
}
// comic burst with text
function burst(c, x, y, r, o = {}) {
  const e = o.e === undefined ? { s: 1, r: 0, dx: 0, dy: 0 } : o.e;
  if (!e) return;
  c.save(); c.translate(x + e.dx, y + e.dy); c.rotate((o.rot || 0) + e.r); c.scale(e.s, e.s);
  const pts = SH.star(0, 0, r, r * (o.inner ?? 0.68), o.n ?? 13, o.seed ?? 9);
  paper(c, pts, o.fill || '#f7d046', { seed: o.seed ?? 9, torn: 7, depth: 1.6, amp: 2 });
  c.save(); poly(c, pts); c.clip(); c.fillStyle = dots(c, o.dotCol || 'rgba(230,57,70,0.55)', 16, 4); c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  if (o.text) {
    c.font = `400 ${o.size || r * 0.5}px ${o.font || FONT.bebas}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(o.text).width, k = Math.min(1, (r * 1.35) / tw); c.scale(k, k);
    c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText(o.text, 0, 4);
    c.fillStyle = o.textCol || STICKER; c.fillText(o.text, 0, 4);
  }
  c.restore();
}
// typewriter text on a card (Special Elite), typed up to fraction k
function typed(c, lines, x, y, size, k = 1, o = {}) {
  c.save(); c.font = `${size}px ${FONT.type}`; c.fillStyle = o.color || INK; c.textBaseline = 'top';
  const total = lines.reduce((a, l) => a + l.length, 0); let left = Math.floor(total * clamp(k));
  lines.forEach((l, i) => { if (left <= 0) return; c.fillText(l.slice(0, left), x, y + i * size * 1.35); left -= l.length; });
  c.restore();
}

// speed / motion lines behind a moving piece
function motionLines(c, x, y, dx, dy, n, len, o = {}) {
  const R = rng((o.seed || 7) * 13 + Math.floor(st(CL.t) * STOPF)), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  c.save(); c.strokeStyle = o.color || INK; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const off = (R() - 0.5) * (o.spread || 200), ll = len * (0.5 + R() * 0.7), sx = x - uy * off - ux * R() * 40, sy = y + ux * off - uy * R() * 40;
    c.lineWidth = o.w || 6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - ux * ll, sy - uy * ll); c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- captions: black torn strip, white type, accent keyword

function clCaption(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const size = SPEC.captionSize || 84, keys = new Set((SPEC.keywords || []).map(normTok)), acc = CLKIT.accent || '#f1c94b';
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  c.save(); c.font = `400 ${size}px ${FONT.bebas}`; c.letterSpacing = '1px';
  const ws = toks.map((q) => c.measureText(q).width), sp = size * 0.26, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, 920 / tot), y = SPEC.captionY || 1560;
  const f = Math.floor(st(t) * STOPF), R = rng(Math.round(ch.s * 100) + f * 3);
  c.translate(W / 2 + (R() - 0.5) * 1.5, y + (R() - 0.5) * 1.5); c.scale(k, k);
  const e = ap(t, ch.s - 0.04, 0.16);
  c.rotate(((Math.round(ch.s * 10) % 3) - 1) * 0.012);
  c.scale(lerp(0.8, 1, e), lerp(0.8, 1, e));
  tornStrip(c, -tot / 2 - 34, -size * 0.62, tot + 68, size * 1.18, INK, { seed: Math.round(ch.s * 10), torn: 0.01, rough: 7, depth: 1.4 });
  c.textBaseline = 'middle';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, hot = keys.has(normTok(w.w));
    if (hot && on) {
      c.save(); c.translate(x + ws[i] / 2, 0); c.rotate(-0.03 + (i % 2) * 0.05);
      paper(c, SH.crect(ws[i] + 22, size * 0.98), acc, { seed: i + 7, depth: 0.8 }); c.restore();
    }
    c.fillStyle = hot && on ? INK : on ? STICKER : 'rgba(246,241,230,0.38)';
    c.fillText(q, x, size * 0.05);
    x += ws[i] + sp;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

function renderFrame(t) {
  const c = CL.c;
  CL.t = t;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  const i = CL.scenes.findIndex((s, k) => t >= s.T.at && (k === CL.scenes.length - 1 || t < CL.scenes[k + 1].T.at));
  const cur = CL.scenes[Math.max(0, i)], prev = CL.scenes[i - 1];
  // camera shake (stepped) for the whole stage
  let sx = 0, sy = 0, sr = 0;
  for (const [at, amp, dur] of CL.shakes) {
    if (t >= at && t < at + dur) {
      const k = 1 - (t - at) / dur, R = rng(Math.floor(t * 24) * 7 + Math.round(at * 100));
      sx += (R() - 0.5) * 2 * amp * k; sy += (R() - 0.5) * 2 * amp * k; sr += (R() - 0.5) * 0.02 * k;
    }
  }
  c.save();
  c.translate(W / 2 + sx, H / 2 + sy); c.rotate(sr); c.translate(-W / 2, -H / 2);
  const tr = cur.tr || 'tear', TD = 0.34, k = prev ? lin(t, cur.T.at, cur.T.at + TD) : 1;
  if (prev && k < 1 && tr !== 'cut') {
    drawScene(c, prev, t);
    c.save();
    if (tr === 'slide') { c.translate(0, (1 - ease.out(k)) * H); drawScene(c, cur, t); }
    else {  // tear: the new sheet comes in from the right with a ragged, white-rimmed edge
      const R = rng(strSeed(cur.type) + 5), edge = [], ex = lerp(W + 80, -160, ease.inOut(k));
      for (let yy = -40; yy <= H + 40; yy += 28) edge.push([ex + (R() - 0.5) * 34 + Math.sin(yy * 0.004) * 60, yy]);
      const shape = [[W + 100, -40], ...edge, [W + 100, H + 40]];
      c.save(); shadowOn(c, 3); poly(c, shape.map(([x, y], j) => (j === 0 || j === shape.length - 1 ? [x, y] : [x - 12, y]))); c.fillStyle = STICKER; c.fill(); c.restore();
      poly(c, shape); c.clip(); drawScene(c, cur, t);
    }
    c.restore();
  } else drawScene(c, cur, t);
  c.restore();
  clCaption(c, t);
  if (CLKIT.over) CLKIT.over(c, t);
  // print finish: paper mottling, grain, vignette
  c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.5; c.drawImage(CL.tex.mottle, 0, 0, W, H); c.restore();
  c.beginPath(); c.rect(0, 0, W, H); grainOver(c, Math.floor(t * 12) * 37 % 512, Math.floor(t * 12) * 91 % 512, 0.35);
  const g = c.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, 'rgba(40,20,0,0)'); g.addColorStop(1, 'rgba(30,15,0,0.3)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [at, col, dur] of CL.flashes) if (t >= at && t < at + dur) { c.globalAlpha = 0.85 * (1 - (t - at) / dur); c.fillStyle = col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function drawScene(c, sc, t) {
  const def = CLKIT.scenes[sc.type];
  c.save();
  // camera: optional push-in {z, x, y, r} around the frame centre (smooth, full frame rate)
  // default: a slow push-in across the scene so no shot is ever dead still
  const cam = def.cam ? def.cam(sc, t, t - sc.T.at) : sc.push === 0 ? null : { z: 1 + (sc.push ?? 0.035) * ease.inOutSine(inv(sc.T.at, sc.T.end, t)) };
  if (cam) { c.translate(W / 2 + (cam.x || 0), H / 2 + (cam.y || 0)); c.rotate(cam.r || 0); c.scale(cam.z || 1, cam.z || 1); c.translate(-W / 2, -H / 2); }
  def.draw(c, sc, t, t - sc.T.at);
  c.restore();
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  CL.scenes = sceneList(spec.scenes);
  for (const sc of CL.scenes) {
    const def = CLKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown collage scene type "${sc.type}"`);
    sc.T = sc.T || {};
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.34);
    if (sc !== CL.scenes[0]) {
      const tr = sc.tr || 'tear';
      if (tr === 'tear') sfx('rip', sc.T.at, { gain: -9 });
      else if (tr === 'slide') sfx('whoosh', sc.T.at, { gain: -12 });
    }
  }
  SCN.chunks = captionChunks(SPEC.captionWords || 3, SPEC.captionChars || 16);
  SCN.start = CL.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => CL.scenes.flatMap((s) => (CLKIT.scenes[s.type].review ? CLKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

function loadImage(src) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error(`image ${src} failed to load`)); im.src = src; });
}
async function loadAssets(spec) {
  const jobs = Object.keys(spec.cutouts || {}).map(async (id) => {
    try { CL.img[id] = await loadImage(`short/cutouts/${id}.png`); } catch (e) {
      if (params.has('render') && !params.has('draft')) throw e;
      const ph = mkCanvas(600, 600), x = ph.getContext('2d');  // not generated yet: a labelled placeholder for drafts
      x.fillStyle = '#bbb'; x.beginPath(); x.arc(300, 300, 280, 0, TAU); x.fill(); x.fillStyle = '#333'; x.font = '60px sans-serif'; x.textAlign = 'center'; x.fillText(id, 300, 320);
      CL.img[id] = ph; console.warn(`placeholder for ${id}`);
    }
  });
  // prints: {id: {src, crop: [x, y, w, h] as fractions}} -> a photo print (rectangle)
  for (const [id, p] of Object.entries(spec.prints || {})) jobs.push((async () => {
    const im = await loadImage(`short/${p.src}`), [cx, cy, cw, ch] = p.crop || [0, 0, 1, 1], mw = p.max || 1400;
    const sw = im.width * cw, sh = im.height * ch, k = Math.min(1, mw / Math.max(sw, sh)), cv = mkCanvas(sw * k, sh * k);
    cv.getContext('2d').drawImage(im, im.width * cx, im.height * cy, sw, sh, 0, 0, cv.width, cv.height);
    CL.img[id] = cv;
  })());
  await Promise.all(jobs);
}

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  CL.c = canvas.getContext('2d');
  makeTextures();
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/cl-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  await Promise.all(["40px 'Archivo Black'", "40px 'Bebas Neue'", "40px 'Abril Fatface'", "40px 'DM Serif Display'", "900 40px 'Playfair Display'",
    "40px 'Rubik Mono One'", "40px 'Special Elite'", "40px 'Caveat Brush'", "40px 'Patrick Hand'", "800 40px 'Inter'"].map((f) => document.fonts.load(f, 'AaBb09')));
  await loadAssets(spec);
  initShort(spec, words);
  if (CLKIT.warm) CLKIT.warm();  // pre-build treated cut-outs so the first frames don't stall
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
