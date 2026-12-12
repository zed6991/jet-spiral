// Siberia plague-scare kit for the mograph style (short.json "kit": "plague"): the Irkutsk lab death, Oct 2026.
// Scene types (every extra field is a narration cue):
//   plHook       {dead, two, hospital, question, plague}     push into Siberia, biohazard, 1 dead / ~200 isolated, glitch title
//   plWho        {age, irkutsk, dangerous}                    case-file card, flight to Irkutsk, Lake Baikal, lab callout
//   plTube       {sept, broke, five, fell, october, died}     test tube shatters, timeline, heart monitor flatlines
//   plQuarantine {watch, hospitals, quarantine}               197 people grid, map of Irkutsk + Shelekhov, 5 hospitals, tape
//   plDenial     {watchdog, noplague, pneumonia, kremlin, rumours, who, answers, white}   reports vs official, arcs
//   plGerm       {nervous, germ, fleas, rats, siberia}        microscope Y. pestis, flea -> rodent chain, wild plague zones
//   plBlack      {black, seven, third, half, europe}          1346 -> 1353, the Black Death spreading over Europe, 1 in 3 / 1 in 2
//   plForms      {pneumonic, lungs, coughs, person, next, single}   three forms, lungs, cough chain, 24-hour clock
//   plCure       {antibiotics, fast, who, low}                capsule, WHO risk meter
//   plOutro      {results, question, what}                    back to Irkutsk, the open question
'use strict';

MGKIT.highlights = [
  { names: ['Russia'], color: [1.0, 0.12, 0.2] },
  { names: ['France', 'Germany', 'Italy', 'Spain', 'Portugal', 'United Kingdom', 'Ireland', 'Belgium', 'Netherlands', 'Luxembourg',
    'Switzerland', 'Austria', 'Czechia', 'Slovakia', 'Poland', 'Hungary', 'Slovenia', 'Croatia', 'Bosnia and Herz.', 'Serbia',
    'Montenegro', 'Albania', 'Macedonia', 'Greece', 'Bulgaria', 'Romania', 'Moldova', 'Ukraine', 'Belarus', 'Lithuania', 'Latvia',
    'Estonia', 'Denmark', 'Norway', 'Sweden', 'Finland', 'Kosovo'], color: [1.0, 0.28, 0.08] },
];
MGKIT.cam0 = { lon: 62, lat: 28, dist: 9, cx: 540, cy: 900, roll: 0, dim: 1 };

const IRK = [104.28, 52.29], SHE = [103.87, 52.21], MOW = [37.62, 55.75], GVA = [6.14, 46.2], CAFFA = [35.38, 45.03];
const RED = C.red, AMB = C.amber, CY = C.cyan, GRN = C.green, BIO = '#c6ff3d';
const BAIKAL = spline([[103.72, 51.73], [104.35, 51.84], [104.87, 51.86], [105.35, 52.02], [105.9, 52.38], [106.35, 52.72], [106.8, 53.0],
  [107.15, 53.25], [107.45, 53.5], [107.8, 53.8], [108.2, 54.2], [108.6, 54.65], [108.95, 55.1], [109.2, 55.5], [109.45, 55.82], [109.75, 55.72],
  [109.78, 55.3], [109.62, 54.8], [109.5, 54.25], [109.25, 53.8], [108.95, 53.5], [108.6, 53.32], [108.25, 53.1], [107.75, 52.8], [107.2, 52.5],
  [106.6, 52.22], [106.1, 51.95], [105.5, 51.68], [104.9, 51.5], [104.3, 51.46], [103.9, 51.5], [103.72, 51.73]], 6);
const ANGARA = spline([[104.87, 51.86], [104.62, 52.06], [104.3, 52.27], [104.05, 52.42], [103.85, 52.6], [103.6, 52.85], [103.3, 53.15], [102.9, 53.5]], 6);
// approximate known natural plague areas in southern Siberia (Altai, Tuva, Transbaikal)
const FOCI = [[88.3, 49.9, 1.8], [92.5, 50.6, 2.0], [117.0, 50.2, 2.2]];
const PL = {};  // shared cue times
const hf = (x) => hash(Math.round(x * 997) + 17);  // core hash() takes integers; this one takes any number

// ---------------------------------------------------------------- helpers

const fadeOut = (t, at, d = 0.35) => 1 - prog(t, at, at + d, ease.in);
function panelBox(c, x, y, w, h, k, o = {}) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 1.6);
  const e = (1 - ease.outQuint(clamp(k))) * 40;
  c.beginPath(); c.roundRect(x, y + e, w, h, o.r ?? 24);
  c.fillStyle = o.bg || 'rgba(4,8,22,0.8)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = o.line || 'rgba(120,170,255,0.22)'; c.stroke();
  c.restore();
  if (o.brackets !== false) brackets(c, x, y + e, w, h, k, o.accent || CY, 28, 4);
}
function kick2(c, str, x, y, t, at, col = CY, align = 'center', size = 26) {
  if (t < at) return;
  const k = prog(t, at, at + 0.4, ease.outQuint);
  c.save(); c.globalAlpha *= k;
  const w = measure(c, str, { size, weight: 800, ls: 6 });
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  c.fillStyle = col; c.fillRect(x0 - 28, y - 4, 14 * k, 8);
  tx(c, str, x0, y, { size, weight: 800, ls: 6, color: col, align: 'left' });
  c.restore();
}
function stamp(c, str, x, y, t, at, o = {}) {
  if (t < at) return;
  const p = pop(t, at, 0.3), col = o.color || RED, size = o.size || 80;
  const w = measure(c, str, { size, face: 'Archivo Black', weight: 400 }) + size * 0.8, h = size * 1.4;
  c.save(); c.translate(x, y); c.rotate(o.rot ?? -0.06); const s = lerp(1.8, 1, Math.min(1, p)); c.scale(s, s);
  c.globalAlpha *= Math.min(1, p * 2) * (o.alpha ?? 1);
  c.strokeStyle = col; c.lineWidth = size * 0.08; c.shadowColor = col; c.shadowBlur = 28;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 14); c.stroke();
  tx(c, str, 0, size * 0.05, { size, face: 'Archivo Black', weight: 400, color: col, glow: o.glow || 'rgba(255,46,77,0.7)' });
  c.restore();
}
// glitch type: horizontal slices jump sideways with RGB split for `dur` after `at`, then settle
function glitchText(c, str, x, y, t, at, o = {}) {
  if (t < at) return;
  const size = o.size || 150, dur = o.dur ?? 0.6, face = o.face || 'Archivo Black';
  const g = 1 - prog(t, at, at + dur, ease.out), step = Math.floor(t * 24);
  const k = prog(t, at, at + 0.12) * (o.out != null ? fadeOut(t, o.out) : 1);
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  let fs = size; const w0 = measure(c, str, { size, face, weight: 400 });
  if (o.maxW && w0 > o.maxW) fs = size * (o.maxW / w0);
  const n = 7, top = y - fs * 0.6, hh = (fs * 1.2) / n;
  for (let i = 0; i < n; i++) {
    const r = hf(step * 13 + i * 7 + 1), off = g > 0.02 && r > 0.45 ? (hf(step * 31 + i) - 0.5) * 120 * g : 0;
    c.save(); c.beginPath(); c.rect(0, top + i * hh, W, hh + 1); c.clip();
    if (g > 0.05) {
      c.globalCompositeOperation = 'lighter';
      tx(c, str, x + off - 10 * g, y, { size: fs, face, weight: 400, color: 'rgba(255,0,60,0.9)' });
      tx(c, str, x + off + 10 * g, y, { size: fs, face, weight: 400, color: 'rgba(0,220,255,0.9)' });
      c.globalCompositeOperation = 'source-over';
    }
    tx(c, str, x + off, y, { size: fs, face, weight: 400, color: o.color || C.ink, glow: o.glow });
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------- icons

// the biohazard trefoil as a cached sprite (white on transparent), drawn tinted
let BIO_SPRITE = null;
function bioSprite() {
  if (BIO_SPRITE) return BIO_SPRITE;
  const S = 600, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); g.translate(S / 2, S / 2 + 18);
  const R = 100, arms = [0, 1, 2].map((i) => -Math.PI / 2 + i * TAU / 3);
  g.fillStyle = '#fff';
  for (const a of arms) { g.beginPath(); g.arc(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, R * 1.38, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'destination-out';
  for (const a of arms) { g.beginPath(); g.arc(Math.cos(a) * R * 1.42, Math.sin(a) * R * 1.42, R * 1.0, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, 0, R * 0.42, 0, TAU); g.fill();
  // ring band around the centre, cut where it meets the arms
  g.globalCompositeOperation = 'source-over';
  g.lineWidth = R * 0.24; g.strokeStyle = '#fff';
  g.beginPath(); g.arc(0, 0, R * 1.02, 0, TAU); g.stroke();
  g.globalCompositeOperation = 'destination-out';
  for (const a of arms) { g.save(); g.rotate(a + Math.PI); g.fillRect(-R * 0.09, 0, R * 0.18, R * 1.6); g.restore(); }
  g.beginPath(); g.arc(0, 0, R * 0.42, 0, TAU); g.fill();
  for (const a of arms) { g.beginPath(); g.arc(Math.cos(a) * R * 1.42, Math.sin(a) * R * 1.42, R * 1.0, 0, TAU); g.fill(); }
  BIO_SPRITE = cv;
  return cv;
}
function biohazard(c, x, y, s, col, rot = 0, glow = 40) {
  const sp = bioSprite();
  bioSprite.cache = bioSprite.cache || {};  // tinted copies, one per colour
  let tc = bioSprite.cache[col];
  if (!tc) {
    tc = document.createElement('canvas'); tc.width = sp.width; tc.height = sp.height;
    const g = tc.getContext('2d'); g.drawImage(sp, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, tc.width, tc.height);
    bioSprite.cache[col] = tc;
  }
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  if (glow) { c.shadowColor = col; c.shadowBlur = glow; }
  c.drawImage(tc, -tc.width / 2, -tc.height / 2);
  c.restore();
}
// head-and-shoulders figure, unit ~ 100px tall
function person(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col;
  c.beginPath(); c.arc(0, -30, 18, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-34, 40); c.quadraticCurveTo(-34, -4, 0, -6); c.quadraticCurveTo(34, -4, 34, 40); c.closePath(); c.fill();
  c.restore();
}
// rod-shaped bacterium with the dark "safety pin" ends of Y. pestis
function bacterium(c, x, y, s, a, col, dark = 'rgba(40,0,20,0.75)') {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.beginPath(); c.roundRect(-34, -14, 68, 28, 14); c.fillStyle = col; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
  c.fillStyle = dark; c.beginPath(); c.ellipse(-18, 0, 9, 8, 0, 0, TAU); c.ellipse(18, 0, 9, 8, 0, 0, TAU); c.fill();
  c.restore();
}
function rat(c, x, y, s, col) {  // side view, facing right, unit ~ 260px long incl. tail
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col;
  c.beginPath(); c.moveTo(-60, 20); c.bezierCurveTo(-70, -40, 10, -58, 50, -30); c.bezierCurveTo(70, -22, 90, -8, 104, 4);
  c.quadraticCurveTo(108, 10, 100, 12); c.bezierCurveTo(80, 18, 60, 26, 30, 28); c.lineTo(-50, 28); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(52, -36, 14, 18, -0.3, 0, TAU); c.fill();                                          // ear
  c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-58, 18); c.bezierCurveTo(-110, 30, -130, -10, -170, 6); c.stroke();               // tail
  c.lineWidth = 7; for (const fx of [-36, 30]) { c.beginPath(); c.moveTo(fx, 26); c.lineTo(fx + 6, 38); c.stroke(); }
  c.fillStyle = '#05070f'; c.beginPath(); c.arc(80, -8, 4.5, 0, TAU); c.fill();
  c.restore();
}
function flea(c, x, y, s, col, t = 0) {  // side view, unit ~ 100px
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, 0, 44, 30, -0.25, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(46, -16, 16, 13, -0.4, 0, TAU); c.fill();
  c.lineWidth = 4; c.beginPath(); c.moveTo(58, -10); c.lineTo(70, 6); c.stroke();                             // mouthparts
  c.lineWidth = 5;
  const kick = Math.sin(t * 9) * 0.15;
  c.beginPath(); c.moveTo(20, 18); c.lineTo(34, 40); c.lineTo(28, 54);
  c.moveTo(0, 24); c.lineTo(4, 46); c.lineTo(-6, 58);
  c.moveTo(-26, 16); c.lineTo(-58, 30 + kick * 60); c.lineTo(-42, 60); c.stroke();                            // jumping leg
  c.lineWidth = 2; c.strokeStyle = 'rgba(5,7,15,0.5)'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 13, -26); c.lineTo(i * 13 + 6, 26); c.stroke(); }
  c.restore();
}
function hospital(c, x, y, s, col, lock = 0) {  // building with a cross, unit ~ 120px
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(8,14,32,0.9)'; c.strokeStyle = col; c.lineWidth = 4;
  c.beginPath(); c.roundRect(-56, -50, 112, 100, 8); c.fill(); c.stroke();
  c.fillStyle = col; c.fillRect(-10, -36, 20, 52); c.fillRect(-26, -20, 52, 20);
  for (let i = 0; i < 4; i++) c.fillRect(-44 + i * 26, 30, 12, 12);
  if (lock > 0) {  // quarantine X
    c.globalAlpha *= lock; c.strokeStyle = RED; c.lineWidth = 10; c.shadowColor = RED; c.shadowBlur = 24; c.lineCap = 'round';
    const k = lock * 74;
    c.beginPath(); c.moveTo(-k, -k); c.lineTo(k, k); c.moveTo(k, -k); c.lineTo(-k, k); c.stroke();
  }
  c.restore();
}
function lungs(c, x, y, s, t, inf, col = CY) {  // front view, unit ~ 400px tall; inf 0-1 = infection spreading
  c.save(); c.translate(x, y); c.scale(s, s);
  const lobe = (sx) => {
    c.save(); c.scale(sx, 1);
    c.beginPath();
    c.moveTo(30, -120); c.bezierCurveTo(70, -170, 150, -120, 170, -10); c.bezierCurveTo(186, 80, 180, 160, 130, 180);
    c.bezierCurveTo(90, 196, 50, 170, 34, 120); c.bezierCurveTo(24, 60, 24, -40, 30, -120); c.closePath();
    c.restore();
  };
  for (const sx of [-1, 1]) {
    lobe(sx);
    const g = c.createRadialGradient(sx * 100, 20, 10, sx * 100, 40, 200);
    g.addColorStop(0, `rgba(${Math.round(lerp(51, 255, inf))},${Math.round(lerp(140, 46, inf))},${Math.round(lerp(255, 77, inf))},0.42)`);
    g.addColorStop(1, 'rgba(10,20,50,0.25)');
    c.fillStyle = g; c.fill();
    c.lineWidth = 5; c.strokeStyle = inf > 0.3 ? RED : col; c.shadowColor = c.strokeStyle; c.shadowBlur = 22; c.stroke(); c.shadowBlur = 0;
  }
  // trachea + bronchi tree
  c.strokeStyle = inf > 0.5 ? '#ff8a9a' : 'rgba(200,230,255,0.9)'; c.lineCap = 'round';
  c.lineWidth = 16; c.beginPath(); c.moveTo(0, -230); c.lineTo(0, -80); c.stroke();
  const branch = (x0, y0, a, len, w, d) => {
    if (d === 0) return;
    const x1 = x0 + Math.sin(a) * len, y1 = y0 + Math.cos(a) * len;
    c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    branch(x1, y1, a - 0.45, len * 0.68, w * 0.66, d - 1); branch(x1, y1, a + 0.45, len * 0.68, w * 0.66, d - 1);
  };
  branch(0, -80, -0.95, 70, 12, 4); branch(0, -80, 0.95, 70, 12, 4);
  // infection blooms
  if (inf > 0) {
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, r = hf(i * 7.3), a = hf(i * 3.1) * TAU;
      const px = side * (60 + r * 90), py = -60 + hf(i * 5.7) * 220;
      const k = prog(inf, i / 30, i / 30 + 0.25);
      if (k <= 0) continue;
      c.beginPath(); c.arc(px + Math.cos(a + t) * 3, py + Math.sin(a + t) * 3, (8 + 10 * r) * k, 0, TAU);
      c.fillStyle = `rgba(255,46,77,${0.55 * k})`; c.shadowColor = RED; c.shadowBlur = 20; c.fill();
    }
  }
  c.restore();
}
function capsule(c, x, y, s, a, split, col1 = GRN, col2 = '#e8fff3') {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  const d = split * 40;
  c.shadowColor = col1; c.shadowBlur = 30;
  c.beginPath(); c.roundRect(-110 - d, -45, 110, 90, [45, 0, 0, 45]); c.fillStyle = col1; c.fill();
  c.beginPath(); c.roundRect(d, -45, 110, 90, [0, 45, 45, 0]); c.fillStyle = col2; c.fill();
  c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.roundRect(-90 - d, -32, 70, 14, 7); c.fill();
  c.restore();
}

// ---------------------------------------------------------------- map overlay (Lake Baikal, the Angara, towns)

function baikal(c, t, k, o = {}) {
  if (k <= 0) return;
  const pts = BAIKAL.map(([lo, la]) => gproj(lo, la));
  c.save(); c.globalAlpha *= k * (pts[0].vis);
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath();
  c.fillStyle = 'rgba(6,30,70,0.85)'; c.fill();
  c.lineWidth = 3; c.strokeStyle = 'rgba(80,190,255,0.85)'; c.shadowColor = CY; c.shadowBlur = 16; c.stroke(); c.shadowBlur = 0;
  const ang = ANGARA.map(([lo, la]) => gproj(lo, la));
  c.lineWidth = 3.5; c.strokeStyle = 'rgba(80,190,255,0.7)'; c.beginPath(); ang.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
  if (o.label !== false) {
    const lp = gproj(107.6, 53.95);
    tx(c, 'LAKE BAIKAL', lp.x + 40, lp.y, { size: 22, weight: 800, ls: 5, color: 'rgba(140,210,255,0.85)', align: 'left', stroke: 'rgba(2,4,12,0.8)', strokeW: 6 });
  }
  c.restore();
}
function town(c, ll, name, t, at, o = {}) {
  if (t < at) return;
  const p = gproj(ll[0], ll[1]), k = prog(t, at, at + 0.4, ease.outQuint) * (o.out != null ? fadeOut(t, o.out) : 1);
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k * p.vis;
  const col = o.color || C.ink;
  c.beginPath(); c.arc(p.x, p.y, o.r || 9, 0, TAU); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18; c.fill(); c.shadowBlur = 0;
  const al = o.dx < 0 ? 'right' : 'left';
  tx(c, name, p.x + (o.dx ?? 22), p.y + (o.dy ?? 0), { size: o.size || 30, weight: 800, ls: 4, align: al, color: col, stroke: 'rgba(2,4,12,0.85)', strokeW: 8 });
  c.restore();
}
function arc3d(c, a, b, t, t0, t1, col, h = 0.12) {  // great-circle arc lifted off the globe
  const n = 48, pts = [];
  const A = localDir(a[0], a[1]), B = localDir(b[0], b[1]);
  const om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
  for (let i = 0; i <= n; i++) {
    const f = i / n, s1 = Math.sin((1 - f) * om) / Math.sin(om), s2 = Math.sin(f * om) / Math.sin(om);
    const v = [A[0] * s1 + B[0] * s2, A[1] * s1 + B[1] * s2, A[2] * s1 + B[2] * s2];
    const lat = Math.asin(clamp(v[1], -1, 1)) / D2R, lon = Math.atan2(v[0], v[2]) / D2R;
    pts.push(gproj(lon, lat, MG.cam, Math.sin(f * Math.PI) * h));
  }
  const end = trace(c, pts, t, t0, t1, { color: col, w: 4, glow: col, glowR: 16 });
  if (end && t < t1 + 0.1) { c.save(); c.beginPath(); c.arc(end.x, end.y, 8, 0, TAU); c.fillStyle = '#fff'; c.shadowColor = col; c.shadowBlur = 20; c.fill(); c.restore(); }
  return pts;
}

// ---------------------------------------------------------------- Black Death: points over Europe, revealed outward from Caffa

let EU_PTS = null;
function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function euPoints() {
  if (EU_PTS) return EU_PTS;
  const names = new Set([...MGKIT.highlights[1].names, 'Russia', 'Turkey']);
  const cs = MG.countries.filter((c) => names.has(c.name));
  const out = [], r = rng(1347);
  for (let tries = 0; out.length < 900 && tries < 40000; tries++) {
    const lon = -10 + r() * 55, lat = 36 + r() * 28;
    if (lon > 44 || (lat > 60 && lon > 32)) continue;
    let hit = false;
    for (const c of cs) { for (const poly of c.polys) if (inRing(lon, lat, poly[0])) { hit = true; break; } if (hit) break; }
    if (!hit) continue;
    // reach time: distance from Caffa (Crimea), bent so the Mediterranean ports go first (ships), the north last
    const d = Math.hypot((lon - CAFFA[0]) * Math.cos(lat * D2R), lat - CAFFA[1]);
    const north = Math.max(0, lat - 46) * 0.06;
    out.push({ lon, lat, f: clamp(d / 48 + north + (r() - 0.5) * 0.12, 0, 1), s: 0.6 + r() * 0.8 });
  }
  EU_PTS = out;
  return out;
}

// ---------------------------------------------------------------- scenes

MGKIT.scenes.plHook = {
  cues: ['dead', 'two', 'hospital', 'question', 'plague'],
  cam: (sc) => [
    { at: 0, dur: 4.2, lon: 101, lat: 51, dist: 2.3, cy: 900, roll: -6, ease: ease.inOutSine },
    { at: sc.T.question - 0.2, dur: 1.4, dist: 1.6, roll: 2, dim: 0.5, ease: ease.inOutSine },
    { at: sc.T.plague - 0.05, dur: 0.5, dist: 1.25, dim: 0.25, ease: ease.out },
  ],
  fx(f, sc, t) {
    f.expo *= prog(t, 0, 0.7);
    const k = prog(t, 0.8, 2.6);
    f.hiW = [0.55 * k * (1 - prog(t, sc.T.plague, sc.T.plague + 0.4)), 0, 0, 0];
    if (t > sc.T.dead - 0.1) f.pulse = { lon: IRK[0], lat: IRK[1], r: ((t - sc.T.dead) * 0.06) % 0.09, w: 0.008, a: 0.9 * (1 - prog(t, sc.T.question - 0.2, sc.T.question + 0.4)), col: [1, 0.15, 0.25] };
    const p = kick(t, sc.T.plague, 1.2);
    f.shake += 14 * p; f.ca += 0.012 * p; f.zoom += 0.14 * p; f.zoomC = [0.5, 0.5];
    f.flash += 0.3 * kick(t, sc.T.plague, 0.45); f.flashCol = [1, 0.15, 0.2];
    f.ca += 0.004 * kick(t, sc.T.dead, 0.6);
    const red = prog(t, sc.T.plague, sc.T.plague + 0.3);
    f.tint = [lerp(0.08, 0.42, red), lerp(0.12, 0.03, red), lerp(0.36, 0.1, red)];
  },
  sfx(sc, S) {
    S('riser', 0, { dur: 2.2, gain: -26 });
    S('sample', 0.1, { name: 'spaceEngineLow', gain: -22 });
    S('sample', sc.T.dead, { name: 'impactBell_heavy', gain: -18, rate: 0.7 });
    S('slap', sc.T.dead + 0.02);
    S('type', sc.T.two - 0.05, { dur: 1.2, gain: -26 });
    S('sample', sc.T.hospital, { name: 'forceField', gain: -20 });
    S('riser', sc.T.question - 0.9, { dur: 1.9, gain: -20 });
    S('glitch', sc.T.plague - 0.02);
    S('boom', sc.T.plague);
  },
  review: (sc) => [1.4, sc.T.two + 1.0, sc.T.question + 0.5, sc.T.plague + 0.45],
  draw(c, sc, t) {
    const pl = sc.T.plague, clear = pl - 0.12, fa = fadeOut(t, clear, 0.18);
    // location chip
    kick2(c, 'IRKUTSK REGION  ·  SIBERIA  ·  RUSSIA', W / 2, 300, t, 0.5, AMB, 'center', 24);
    // biohazard core over the city, assembling then spinning slowly
    const bk = prog(t, 0.6, 1.6, ease.outQuint) * fa;
    if (bk > 0) {
      const p = gproj(IRK[0], IRK[1]);
      c.save(); c.globalAlpha *= bk * 0.95;
      biohazard(c, p.x, p.y, lerp(0.15, 0.38, bk), RED, t * 0.25, 50);
      c.restore();
      c.save(); c.globalAlpha *= bk;
      c.strokeStyle = 'rgba(255,46,77,0.6)'; c.lineWidth = 2; c.setLineDash([4, 10]); c.lineDashOffset = -t * 20;
      c.beginPath(); c.arc(p.x, p.y, 150 + 6 * Math.sin(t * 2), 0, TAU); c.stroke(); c.setLineDash([]);
      c.restore();
    }
    // 1 DEAD
    if (t > sc.T.dead - 0.1) {
      c.save(); c.globalAlpha *= fa;
      riseText(c, '1 DEAD', 90, 470, t, sc.T.dead - 0.08, { size: 130, align: 'left', color: C.ink });
      tx(c, 'LAB WORKER  ·  28', 96, 560, { size: 28, weight: 800, ls: 6, align: 'left', color: RED, alpha: prog(t, sc.T.dead + 0.2, sc.T.dead + 0.5) });
      c.restore();
    }
    // ~200 isolated: counter + grid of tiny people
    if (t > sc.T.two - 0.15) {
      c.save(); c.globalAlpha *= fa;
      const t0 = sc.T.two - 0.1;
      countText(c, 0, 197, 990, 1100, t, t0, t0 + 1.4, (v) => `${Math.round(v)}`, { size: 150, align: 'right', color: AMB, glow: 'rgba(255,179,31,0.45)' });
      tx(c, 'UNDER OBSERVATION', 990, 1196, { size: 28, weight: 800, ls: 6, align: 'right', color: C.ink, alpha: prog(t, sc.T.hospital - 0.2, sc.T.hospital + 0.2) });
      // dot band under the counter
      for (let i = 0; i < 197; i++) {
        const a = t0 + (i / 197) * 1.4; if (t < a) break;
        const col = i % 25, row = Math.floor(i / 25), x = 470 + col * 21, y = 1250 + row * 21;
        const k = prog(t, a, a + 0.15);
        c.beginPath(); c.arc(x, y, 6.5 * k, 0, TAU); c.fillStyle = AMB; c.globalAlpha = fa * (0.55 + 0.45 * k); c.fill();
      }
      c.restore();
    }
    // the question
    if (t > sc.T.question - 0.1) {
      const k = prog(t, sc.T.question - 0.1, sc.T.question + 0.3) * fa;
      c.save(); c.globalAlpha *= k;
      tx(c, 'ONE QUESTION', W / 2, 760, { size: 34, weight: 800, ls: 12, color: 'rgba(220,230,255,0.85)' });
      c.restore();
    }
    if (t > pl - 0.1) {
      riseText(c, 'WAS IT', W / 2, 640, t, pl - 0.1, { size: 90, color: C.ink, stagger: 0.03 });
      glitchText(c, 'THE PLAGUE?', W / 2, 800, t, pl, { size: 170, maxW: 980, color: RED, glow: 'rgba(255,46,77,0.85)', dur: 0.7, out: sc.T.end - 0.2 });
      c.save(); c.globalAlpha *= prog(t, pl + 0.1, pl + 0.6) * fadeOut(t, sc.T.end - 0.2);
      biohazard(c, W / 2, 1110, 0.42, RED, -t * 0.4, 60);
      c.restore();
    }
  },
};

MGKIT.scenes.plWho = {
  pre: 0.3,
  cues: ['age', 'irkutsk', 'dangerous', 'earth'],
  cam: (sc) => [
    { at: sc.T.at - 0.2, dur: 0.9, dim: 0.18, dist: 1.6, ease: ease.inOutSine },
    { at: sc.T.irkutsk - 0.3, dur: 2.0, lon: 105.4, lat: 52.6, dist: 1.2, cy: 1000, roll: 0, dim: 1, ease: ease.inOutSine },
    { at: sc.T.dangerous - 0.2, dur: 2.4, lon: 105.2, lat: 52.5, dist: 1.15, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    const k = kick(t, sc.T.at - 0.1, 0.8); f.zoom += 0.14 * k; f.ca += 0.008 * k; f.zoomC = [0.5, 0.4];
    f.tint = [0.06, 0.12, 0.34];
    f.hiW = [0.3 * prog(t, sc.T.irkutsk, sc.T.irkutsk + 1), 0, 0, 0];
    if (t > sc.T.irkutsk + 0.6) f.pulse = { lon: IRK[0], lat: IRK[1], r: ((t - sc.T.irkutsk) * 0.006) % 0.012, w: 0.0012, a: 0.8, col: [1, 0.2, 0.25] };
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.35, { gain: -20 });
    S('sample', sc.T.at + 0.1, { name: 'impactMetal_light', rate: 0.8, gain: -20 });
    S('type', sc.T.at + 0.4, { dur: 1.0, gain: -26 });
    S('sample', sc.T.age, { name: 'select', gain: -18 });
    S('whoosh', sc.T.irkutsk - 0.3, { gain: -22 });
    S('sample', sc.T.irkutsk + 0.6, { name: 'forceField', gain: -20 });
    S('sample', sc.T.dangerous, { name: 'error', gain: -20, rate: 0.8 });
  },
  review: (sc) => [sc.T.age + 0.6, sc.T.irkutsk + 1.8, sc.T.dangerous + 0.8],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out);
    const a = at - 0.25, p = inv(a, a + 0.75, t);
    if (p > 0 && p < 1) barWipe(c, p, [RED, C.ink, AMB, '#060a18']);
    // case card: big at first, then slides up and shrinks when we fly to Irkutsk
    const mv = prog(t, sc.T.irkutsk - 0.3, sc.T.irkutsk + 0.6, ease.inOutSine);
    const k = prog(t, at + 0.1, at + 0.6, ease.outQuint) * fa;
    if (k > 0) {
      c.save();
      c.translate(lerp(0, 0, mv), lerp(0, -170, mv));
      const x = 80, y = lerp(420, 300 + 170, mv), w = 920, h = lerp(560, 300, mv);
      panelBox(c, x, y, w, h, k, { accent: RED });
      c.save(); c.globalAlpha *= k;
      c.fillStyle = RED; c.fillRect(x, y + 24, 10, h - 48);
      tx(c, 'CASE FILE', x + 50, y + 56, { size: 24, weight: 800, ls: 8, align: 'left', color: RED });
      tx(c, 'IRKUTSK · OCT 2026', x + w - 44, y + 56, { size: 22, weight: 800, ls: 4, align: 'right', color: C.dim });
      // avatar: generic silhouette in a ring (no photo)
      const ax = x + 150, ay = y + lerp(250, 175, mv), ar = lerp(92, 72, mv);
      c.beginPath(); c.arc(ax, ay, ar, 0, TAU); c.fillStyle = 'rgba(255,46,77,0.08)'; c.fill();
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,46,77,0.7)'; c.stroke();
      c.save(); c.beginPath(); c.arc(ax, ay, ar - 4, 0, TAU); c.clip(); person(c, ax, ay + ar * 0.45, ar / 52, 'rgba(220,230,255,0.55)'); c.restore();
      const tx0 = x + 290;
      riseText(c, 'DARYA', tx0, y + lerp(190, 140, mv), t, at + 0.35, { size: lerp(84, 64, mv), align: 'left', color: C.ink, stagger: 0.02 });
      riseText(c, 'SHIPILOVA', tx0, y + lerp(280, 210, mv), t, at + 0.5, { size: lerp(84, 64, mv), align: 'left', color: C.ink, stagger: 0.02 });
      // fields
      const rows = [['AGE', '28', sc.T.age - 0.1], ['JOB', 'LAB TECHNICIAN', sc.T.age + 0.5]];
      rows.forEach(([lab, val, a2], i) => {
        if (t < a2) return;
        const kk = prog(t, a2, a2 + 0.35, ease.outQuint);
        const ry = y + lerp(400, 0, mv) + i * 70;
        if (mv > 0.98) return;
        c.save(); c.globalAlpha *= kk * (1 - mv);
        c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 50, ry - 34, w - 100, 2);
        tx(c, lab, x + 60, ry + 4, { size: 24, weight: 800, ls: 6, align: 'left', color: C.dim });
        if (i === 0) slotText(c, val, x + 290, ry + 4, t, a2, { size: 56, align: 'left', lock: a2 + 0.35, color: AMB });
        else tx(c, val, x + 290, ry + 4, { size: 40, face: 'Archivo Black', weight: 400, align: 'left', color: C.ink });
        c.restore();
      });
      if (mv > 0) tx(c, '28  ·  LAB TECHNICIAN', tx0 + 2, y + 262, { size: 24, weight: 800, ls: 4, align: 'left', color: AMB, alpha: mv });
      c.restore();
      c.restore();
    }
    // map: Baikal, Irkutsk, the institute
    const mk = prog(t, sc.T.irkutsk + 0.2, sc.T.irkutsk + 1.2) * fa;
    baikal(c, t, mk);
    town(c, IRK, 'IRKUTSK', t, sc.T.irkutsk + 0.7, { size: 40, dx: -26, dy: 30, color: C.ink, out });
    callout(c, IRK[0] + 0.05, IRK[1] + 0.02, t, sc.T.irkutsk + 1.0, 'ANTI-PLAGUE INSTITUTE', 'STUDIES DANGEROUS GERMS', { color: RED, dx: 60, dy: -150, size: 40, out });
    // danger pill
    if (t > sc.T.dangerous - 0.1) {
      const kk = prog(t, sc.T.dangerous - 0.1, sc.T.dangerous + 0.3, ease.outQuint) * fa;
      c.save(); c.globalAlpha *= kk;
      biohazard(c, 160, 1340, 0.22, BIO, t * 0.6, 30);
      tx(c, 'PLAGUE RESEARCH LAB', 230, 1318, { size: 40, face: 'Archivo Black', weight: 400, align: 'left', color: C.ink });
      tx(c, 'ONE OF RUSSIA\'S ANTI-PLAGUE INSTITUTES', 232, 1366, { size: 22, weight: 700, ls: 3, align: 'left', color: BIO });
      c.restore();
    }
  },
};

MGKIT.scenes.plTube = {
  cues: ['sept', 'broke', 'five', 'fell', 'october', 'died'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.0, dim: 0.12, dist: 1.5, ease: ease.inOutSine },
    { at: sc.T.broke + 1.0, dur: 1.6, dist: 1.42, ease: ease.inOutSine }],
  fx(f, sc, t) {
    const b = kick(t, sc.T.broke, 0.9);
    f.zoom += 0.02 * prog(t, sc.T.broke + 0.9, sc.T.broke + 1.3) * (1 - prog(t, sc.T.five - 0.4, sc.T.five));
    f.shake += 10 * b; f.ca += 0.012 * b; f.zoom += 0.06 * b; f.zoomC = [0.5, 0.33]; f.flash += 0.12 * kick(t, sc.T.broke, 0.4); f.flashCol = [0.8, 1, 0.4];
    const d = kick(t, sc.T.died, 1.4);
    f.flash += 0.1 * kick(t, sc.T.died, 0.6); f.flashCol = t > sc.T.died ? [1, 0.1, 0.15] : f.flashCol;
    const red = prog(t, sc.T.died, sc.T.died + 0.5);
    f.tint = [lerp(0.05, 0.3, red), lerp(0.16, 0.03, red), lerp(0.3, 0.08, red)];
    f.zoom += 0.04 * d;
    f.grid = 0.3;
  },
  sfx(sc, S) {
    PL.died = sc.T.died;
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    S('sample', sc.T.sept, { name: 'select', gain: -18 });
    S('sample', sc.T.broke + 0.03, { name: 'impactGlass_heavy', gain: -10 });
    S('sample', sc.T.broke + 0.12, { name: 'impactGlass_light', gain: -16, v: 2 });
    S('sample', sc.T.broke + 1.3, { name: 'forceField', gain: -18 });
    S('sample', sc.T.broke + 1.35, { name: 'error', gain: -22, rate: 0.7 });
    S('sample', sc.T.five, { name: 'tick', gain: -16 });
    for (let i = 1; i < 5; i++) S('sample', sc.T.five + i * 0.16, { name: 'tick', gain: -18, rate: 1 + i * 0.05 });
    S('sample', sc.T.fell, { name: 'error', gain: -20 });
    S('sample', sc.T.october, { name: 'select', gain: -18, rate: 0.9 });
    S('buzz', sc.T.died + 0.05, { gain: -24 });
    S('boom', sc.T.died, { gain: -18 });
  },
  review: (sc) => [sc.T.sept + 0.8, sc.T.broke + 0.35, sc.T.fell + 0.5, sc.T.died + 0.6],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out), br = sc.T.broke;
    pill(c, 'AS REPORTED BY RUSSIAN MEDIA', W / 2, 290, t, at - 0.05, { bg: 'rgba(255,255,255,0.08)', color: C.ink, line: 'rgba(255,255,255,0.3)', size: 24 });
    // the test tube (shrinks up out of the way once the timeline takes over)
    const shrink = prog(t, sc.T.five - 0.3, sc.T.five + 0.4, ease.inOutSine);
    const tk = prog(t, at, at + 0.5, ease.outQuint) * fa;
    if (tk > 0) {
      c.save(); c.globalAlpha *= tk;
      const cx = lerp(W / 2, 250, shrink), cy = lerp(700, 560, shrink), s = lerp(1, 0.55, shrink);
      c.translate(cx, cy); c.scale(s, s);
      const broken = t >= br, bp = prog(t, br, br + 0.9, ease.out);
      const tilt = broken ? 0 : Math.sin(t * 1.4) * 0.05 - 0.12 * prog(t, br - 0.6, br, ease.in);
      // glass + liquid with swimming bacteria
      const tubeW = 120, tubeH = 380;
      const drawTube = (clipBottom) => {
        c.save(); c.rotate(tilt);
        c.beginPath(); c.moveTo(-tubeW / 2, -tubeH / 2); c.lineTo(-tubeW / 2, clipBottom); c.arc(0, clipBottom, tubeW / 2, Math.PI, 0, true); c.lineTo(tubeW / 2, -tubeH / 2);
        c.save(); c.clip();
        if (!broken || bp < 0.2) {
          const lt = -tubeH / 2 + 130;
          const g = c.createLinearGradient(0, lt, 0, tubeH / 2); g.addColorStop(0, 'rgba(198,255,61,0.55)'); g.addColorStop(1, 'rgba(90,160,20,0.75)');
          c.fillStyle = g; c.beginPath(); c.moveTo(-80, tubeH);
          for (let x = -64; x <= 64; x += 8) c.lineTo(x, lt + Math.sin(x * 0.08 + t * 5) * 4);
          c.lineTo(80, tubeH); c.closePath(); c.fill();
          for (let i = 0; i < 9; i++) {
            const bx = noise1(t * 0.4 + i * 3, i) * 38, by = lt + 40 + hf(i * 3.3) * 170 + noise1(t * 0.3, i + 9) * 16;
            bacterium(c, bx, by, 0.42, noise1(t * 0.5, i + 4) * 2, 'rgba(255,90,120,0.85)');
          }
        }
        c.restore();
        c.lineWidth = 6; c.strokeStyle = 'rgba(220,240,255,0.85)'; c.shadowColor = CY; c.shadowBlur = 20; c.stroke(); c.shadowBlur = 0;
        c.fillStyle = 'rgba(220,240,255,0.18)'; c.fillRect(-tubeW / 2 + 14, -tubeH / 2 + 20, 10, tubeH - 80);
        c.fillStyle = '#c9d6ee'; c.beginPath(); c.roundRect(-tubeW / 2 - 10, -tubeH / 2 - 44, tubeW + 20, 50, 10); c.fill();  // cap
        tx(c, 'Y. PESTIS', 0, -tubeH / 2 + 62, { size: 22, weight: 800, ls: 3, color: '#05070f', alpha: 0 });
        c.restore();
      };
      if (!broken) drawTube(tubeH / 2 - tubeW / 2);
      else {
        // upper half stays, lower half becomes shards; splash of liquid + bacteria flying out
        c.save(); c.beginPath(); c.rect(-200, -400, 400, 400 + 20); c.clip(); drawTube(tubeH / 2 - tubeW / 2); c.restore();
        // crack line
        c.save(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4; c.beginPath();
        c.moveTo(-60, 18); c.lineTo(-30, 2); c.lineTo(-8, 26); c.lineTo(18, 4); c.lineTo(40, 22); c.lineTo(60, 10); c.stroke(); c.restore();
        for (let i = 0; i < 16; i++) {  // glass shards
          const a = -Math.PI / 2 + (hf(i * 4.1) - 0.5) * 3.4, sp = 300 + hf(i * 9.7) * 500;
          const tt = (t - br);
          const x = Math.cos(a) * sp * tt * 0.9, y = 60 + Math.sin(a) * sp * tt * 0.6 + 900 * tt * tt;
          c.save(); c.translate(x, y); c.rotate(tt * (hf(i) - 0.5) * 14); c.globalAlpha *= 1 - prog(t, br + 0.6, br + 1.2);
          c.beginPath(); c.moveTo(0, -16 - hf(i * 2) * 14); c.lineTo(10, 8); c.lineTo(-9, 12); c.closePath();
          c.fillStyle = 'rgba(220,240,255,0.55)'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.fill(); c.stroke(); c.restore();
        }
        for (let i = 0; i < 26; i++) {  // splash droplets + bacteria drifting outward (airborne)
          const a = (hf(i * 7.7) - 0.5) * TAU, sp = 120 + hf(i * 1.9) * 420;
          const e = ease.out(clamp((t - br) / 1.4));
          const x = Math.cos(a) * sp * e, y = 80 + Math.sin(a) * sp * e * 0.8 - 40 * e;
          const fade = 1 - prog(t, br + 1.2, br + 2.6);
          c.save(); c.globalAlpha *= fade;
          if (i % 2) { c.beginPath(); c.arc(x, y, 6 + hf(i) * 10, 0, TAU); c.fillStyle = 'rgba(198,255,61,0.7)'; c.shadowColor = BIO; c.shadowBlur = 16; c.fill(); }
          else bacterium(c, x, y, 0.38, t * (hf(i) - 0.5) * 3 + i, 'rgba(255,90,120,0.9)');
          c.restore();
        }
        // biohazard warning flash
        const wk = prog(t, br + 0.1, br + 0.4) * (1 - prog(t, sc.T.five - 0.3, sc.T.five));
        if (wk > 0) {
          c.save(); c.globalAlpha *= wk;
          biohazard(c, 0, 360, 0.3, BIO, t * 0.5, 40);
          c.restore();
        }
      }
      c.restore();
    }
    // tube labels
    if (t > sc.T.sept - 0.1 && t < sc.T.five) {
      const k = prog(t, sc.T.sept - 0.1, sc.T.sept + 0.3, ease.outQuint) * (1 - prog(t, sc.T.five - 0.3, sc.T.five));
      c.save(); c.globalAlpha *= k * fa;
      tx(c, 'SEP 25', 140, 520, { size: 64, face: 'Archivo Black', weight: 400, align: 'left', color: AMB });
      tx(c, 'TEST TUBE', 940, 520, { size: 26, weight: 800, ls: 5, align: 'right', color: C.dim });
      tx(c, 'PLAGUE BACTERIA', 940, 560, { size: 26, weight: 800, ls: 5, align: 'right', color: BIO });
      c.restore();
    }
    if (t > br) {
      const k = (1 - prog(t, sc.T.five - 0.3, sc.T.five)) * fa;
      stamp(c, 'BROKEN', W / 2, 1180, t, br + 0.05, { size: 84, color: RED, alpha: k });
    }
    // timeline: SEP 25 -> SEP 30 -> OCT 2
    const tl = prog(t, sc.T.five - 0.25, sc.T.five + 0.4, ease.outQuint) * fa;
    if (tl > 0) {
      c.save(); c.globalAlpha *= tl;
      const x0 = 120, x1 = 960, y = 940;
      const X = (d) => lerp(x0, x1, d / 7);  // days from Sep 25
      const fill = lerp(0, 5, prog(t, sc.T.five - 0.1, sc.T.five + 0.9, ease.inOutSine)) + lerp(0, 2, prog(t, sc.T.october - 0.1, sc.T.died, ease.inOutSine));
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x0, y - 3, x1 - x0, 6);
      for (let d = 0; d <= 7; d++) { c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(X(d) - 1.5, y - 14, 3, 28); }
      const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, AMB); g.addColorStop(0.7, RED); g.addColorStop(1, RED);
      c.fillStyle = g; c.shadowColor = RED; c.shadowBlur = 16; c.fillRect(x0, y - 4, X(fill) - x0, 8); c.shadowBlur = 0;
      const node = (d, top, bot, a2, col) => {
        if (t < a2) return;
        const k = pop(t, a2, 0.35);
        c.save(); c.translate(X(d), y); c.scale(Math.min(1.2, k), Math.min(1.2, k));
        c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 24; c.fill();
        c.restore();
        tx(c, top, X(d), y - 64, { size: 40, face: 'Archivo Black', weight: 400, color: C.ink, alpha: prog(t, a2, a2 + 0.3) });
        tx(c, bot, X(d), y + 60, { size: 24, weight: 800, ls: 4, color: col, alpha: prog(t, a2 + 0.1, a2 + 0.4) });
      };
      node(0, 'SEP 25', 'TUBE BREAKS', sc.T.five - 0.25, AMB);
      node(5, 'SEP 30', 'FALLS ILL', sc.T.fell - 0.05, '#ff8a3d');
      node(7, 'OCT 2', 'DIES', sc.T.died - 0.05, RED);
      if (t > sc.T.five - 0.1) {
        const kk = prog(t, sc.T.five - 0.1, sc.T.five + 0.3) * (1 - prog(t, sc.T.october - 0.2, sc.T.october));
        tx(c, `+${Math.min(5, Math.floor(fill + 0.001))} DAYS`, lerp(x0, X(5), 0.5) + 20, y - 130, { size: 30, weight: 800, ls: 4, color: AMB, alpha: kk });
      }
      c.restore();
    }
    // heart monitor: beats, then flatlines on "died"
    const mk = prog(t, sc.T.fell - 0.2, sc.T.fell + 0.3) * fa;
    if (mk > 0) {
      c.save(); c.globalAlpha *= mk;
      const x0 = 90, x1 = 990, yc = 1250, d0 = sc.T.died;
      c.beginPath(); c.roundRect(x0 - 10, yc - 110, x1 - x0 + 20, 200, 18); c.fillStyle = 'rgba(4,8,22,0.75)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2; c.stroke();
      const head = (t * 300) % (x1 - x0);
      const ecg = (u) => {  // u in px from left, returns y offset; the trace at x was drawn at time tt
        const tt = t - ((head - u + (x1 - x0)) % (x1 - x0)) / 300;
        if (tt > d0) return 0;
        const ph = ((tt * 1.6) % 1);
        return ph < 0.06 ? -Math.sin(ph / 0.06 * Math.PI) * 14 : ph < 0.12 ? 0 : ph < 0.14 ? 18 * ((ph - 0.12) / 0.02) : ph < 0.17 ? lerp(18, -85, (ph - 0.14) / 0.03) : ph < 0.2 ? lerp(-85, 26, (ph - 0.17) / 0.03) : ph < 0.23 ? lerp(26, 0, (ph - 0.2) / 0.03) : ph > 0.35 && ph < 0.5 ? -Math.sin((ph - 0.35) / 0.15 * Math.PI) * 18 : 0;
      };
      const flat = t > d0;
      c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = flat ? RED : GRN; c.shadowColor = c.strokeStyle; c.shadowBlur = 18;
      c.beginPath();
      for (let u = 0; u <= x1 - x0; u += 3) {
        const gap = ((head - u + (x1 - x0)) % (x1 - x0));
        if (gap < 30 && gap >= 0) { c.stroke(); c.beginPath(); continue; }
        const yy = yc + ecg(u); if (u === 0) c.moveTo(x0 + u, yy); else c.lineTo(x0 + u, yy);
      }
      c.stroke(); c.shadowBlur = 0;
      c.beginPath(); c.arc(x0 + head, yc + ecg(head), 7, 0, TAU); c.fillStyle = '#fff'; c.fill();
      tx(c, flat ? '0' : `${Math.round(118 + 8 * Math.sin(t * 2))}`, x1 - 20, yc - 70, { size: 40, face: 'Archivo Black', weight: 400, align: 'right', color: flat ? RED : GRN });
      tx(c, 'BPM', x1 - 20, yc - 34, { size: 18, weight: 800, ls: 4, align: 'right', color: C.dim });
      tx(c, 'ILLUSTRATIVE', x0 + 14, yc - 80, { size: 16, weight: 700, ls: 3, align: 'left', color: C.dim });
      c.restore();
    }
  },
};

MGKIT.scenes.plQuarantine = {
  cues: ['watch', 'hospitals', 'quarantine'],
  cam: (sc) => [
    { at: sc.T.at - 0.3, dur: 0.8, dim: 0.15, ease: ease.inOutSine },
    { at: sc.T.hospitals - 0.5, dur: 1.4, lon: 104.9, lat: 52.05, dist: 1.13, cy: 640, dim: 1, roll: -4, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    f.tint = [0.24, 0.12, 0.06];
    f.shake += 6 * kick(t, sc.T.quarantine, 0.6); f.flash += 0.08 * kick(t, sc.T.quarantine, 0.4); f.flashCol = [1, 0.75, 0.1];
    f.grid = 0.4;
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    S('type', sc.T.at, { dur: 2.0, gain: -26 });
    S('sample', sc.T.watch, { name: 'confirmation', gain: -20 });
    S('whoosh', sc.T.hospitals - 0.5, { gain: -22 });
    for (let i = 0; i < 5; i++) S('sample', sc.T.hospitals + 0.1 + i * 0.14, { name: 'impactMetal_light', gain: -20, rate: 1 + i * 0.06 });
    S('stamp', sc.T.quarantine);
  },
  review: (sc) => [sc.T.watch, sc.T.quarantine + 0.25],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.25, fa = fadeOut(t, out), h0 = sc.T.hospitals - 0.4;
    // part 1: 197 people
    const pk = prog(t, at - 0.1, at + 0.4, ease.outQuint) * fadeOut(t, h0, 0.3);
    if (pk > 0) {
      c.save(); c.globalAlpha *= pk;
      countText(c, 0, 197, W / 2, 400, t, at, at + 1.6, (v) => `${Math.round(v)}`, { size: 200, color: C.ink, glow: 'rgba(255,179,31,0.4)' });
      tx(c, 'PEOPLE UNDER OBSERVATION', W / 2, 520, { size: 30, weight: 800, ls: 6, color: AMB });
      const cols = 15;
      for (let i = 0; i < 197; i++) {
        const a = at + (i / 197) * 1.6, k = prog(t, a, a + 0.25, ease.outQuint);
        const x = 145 + (i % cols) * 56, y = 640 + Math.floor(i / cols) * 54;
        const hot = t > sc.T.watch && hf(i * 1.37) < 0.07;
        person(c, x, y + (1 - k) * 20, 0.42, hot ? `rgba(255,179,31,${0.6 + 0.4 * Math.sin(t * 6 + i)})` : `rgba(220,230,255,${0.25 + 0.6 * k})`);
      }
      c.restore();
    }
    // part 2: the map with 5 hospitals
    const mk = prog(t, h0, h0 + 0.9) * fa;
    if (mk > 0) {
      baikal(c, t, mk);
      town(c, IRK, 'IRKUTSK', t, h0 + 0.3, { size: 36, dx: 26, dy: -6, out });
      town(c, SHE, 'SHELEKHOV', t, h0 + 0.5, { size: 26, dx: -24, dy: 0, color: AMB, out });
      c.save(); c.globalAlpha *= mk;
      // 5 quarantined hospitals as a row of icons
      for (let i = 0; i < 5; i++) {
        const a = sc.T.hospitals + 0.1 + i * 0.14, k = pop(t, a, 0.35);
        if (k <= 0) continue;
        const lock = prog(t, sc.T.quarantine + i * 0.05, sc.T.quarantine + 0.25 + i * 0.05, ease.outQuint);
        c.save(); c.translate(140 + i * 200, 1150); c.scale(Math.min(1.1, k), Math.min(1.1, k));
        hospital(c, 0, 0, 1.15, lock > 0 ? RED : C.ink, lock);
        c.restore();
      }
      tx(c, '5 HOSPITALS', 90, 990, { size: 60, face: 'Archivo Black', weight: 400, align: 'left', color: C.ink, alpha: prog(t, sc.T.hospitals, sc.T.hospitals + 0.3) });
      c.restore();
    }
    // hazard tape slamming across
    if (t > sc.T.quarantine - 0.05) {
      const p = prog(t, sc.T.quarantine - 0.05, sc.T.quarantine + 0.25, ease.outQuint);
      c.save(); c.globalAlpha *= fa; c.translate(W / 2, 1310); c.rotate(-0.08);
      const w = 1500 * p, hh = 90;
      c.beginPath(); c.rect(-750, -hh / 2, w, hh); c.clip();
      c.fillStyle = '#ffcc00'; c.fillRect(-750, -hh / 2, 1500, hh);
      c.fillStyle = '#111'; for (let x = -800; x < 800; x += 70) { c.beginPath(); c.moveTo(x, -hh / 2); c.lineTo(x + 35, -hh / 2); c.lineTo(x - 5, hh / 2); c.lineTo(x - 40, hh / 2); c.fill(); }
      c.fillStyle = '#ffcc00'; c.fillRect(-300, -30, 600, 60);
      tx(c, 'QUARANTINE', 0, 3, { size: 52, face: 'Archivo Black', weight: 400, color: '#111', ls: 6 });
      c.restore();
    }
  },
};

MGKIT.scenes.plDenial = {
  pre: 0.2,
  cues: ['watchdog', 'noplague', 'pneumonia', 'unknown', 'kremlin', 'rumours', 'who', 'answers', 'white'],
  cam: (sc) => [
    { at: sc.T.at - 0.3, dur: 1.6, lon: 62, lat: 50, dist: 5.2, cy: 820, dim: 0.75, roll: 0, ease: ease.inOutSine },
    { at: sc.T.kremlin - 0.4, dur: 5.5, lon: 56, lat: 50, dist: 5.4, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    f.tint = [0.06, 0.12, 0.36];
    f.hiW = [0.35, 0, 0, 0];
    f.shake += 4 * kick(t, sc.T.noplague, 0.5);
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -20 });
    S('sample', sc.T.watchdog, { name: 'select', gain: -18 });
    S('stamp', sc.T.noplague + 0.05);
    S('type', sc.T.pneumonia - 0.1, { dur: 1.4, gain: -26 });
    S('whoosh', sc.T.kremlin - 0.15, { gain: -24 }); S('sample', sc.T.kremlin, { name: 'impactMetal_light', gain: -20 });
    S('slap', sc.T.rumours);
    S('whoosh', sc.T.who - 0.15, { gain: -24 }); S('sample', sc.T.who, { name: 'impactMetal_light', gain: -20, rate: 1.1 });
    S('sample', sc.T.answers, { name: 'question', gain: -20 });
    S('whoosh', sc.T.white - 0.15, { gain: -24 }); S('sample', sc.T.white, { name: 'impactMetal_light', gain: -20, rate: 1.2 });
    S('sample', sc.T.white + 0.6, { name: 'computerNoise', gain: -26 });
  },
  review: (sc) => [sc.T.pneumonia + 0.8, sc.T.rumours + 0.5, sc.T.white + 0.9],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out);
    // split: reports vs official
    const k = prog(t, at, at + 0.5, ease.outQuint) * fa;
    if (k > 0) {
      c.save(); c.globalAlpha *= k;
      const y = 280, h = 330;
      c.beginPath(); c.roundRect(60, y, 470, h, 22); c.fillStyle = 'rgba(40,24,4,0.82)'; c.fill(); c.strokeStyle = 'rgba(255,179,31,0.55)'; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.roundRect(550, y, 470, h, 22); c.fillStyle = 'rgba(4,14,34,0.85)'; c.fill(); c.strokeStyle = 'rgba(51,224,255,0.55)'; c.stroke();
      tx(c, 'MEDIA REPORTS', 295, y + 50, { size: 24, weight: 800, ls: 6, color: AMB });
      tx(c, 'RUSSIAN OFFICIALS', 785, y + 50, { size: 24, weight: 800, ls: 6, color: CY });
      tx(c, 'SUSPECTED', 295, y + 140, { size: 50, face: 'Archivo Black', weight: 400, color: C.ink });
      tx(c, 'PLAGUE', 295, y + 210, { size: 70, face: 'Archivo Black', weight: 400, color: AMB, glow: 'rgba(255,179,31,0.5)' });
      tx(c, 'VS', W / 2 + 10, y + h / 2, { size: 40, face: 'Archivo Black', weight: 400, color: C.ink, stroke: '#03060f', strokeW: 14 });
      if (t > sc.T.watchdog - 0.1) tx(c, 'HEALTH WATCHDOG', 785, y + 95, { size: 20, weight: 700, ls: 4, color: C.dim, alpha: prog(t, sc.T.watchdog - 0.1, sc.T.watchdog + 0.3) });
      if (t > sc.T.noplague - 0.05) {
        riseText(c, 'NO PLAGUE', 785, y + 165, t, sc.T.noplague - 0.05, { size: 62, color: C.ink, stagger: 0.02 });
        tx(c, 'FOUND IN TESTS', 785, y + 220, { size: 24, weight: 800, ls: 5, color: CY, alpha: prog(t, sc.T.noplague + 0.3, sc.T.noplague + 0.6) });
      }
      if (t > sc.T.pneumonia - 0.1) {
        const pk = prog(t, sc.T.pneumonia - 0.1, sc.T.pneumonia + 0.3, ease.outQuint);
        c.save(); c.globalAlpha *= pk;
        c.beginPath(); c.roundRect(580, y + 250, 410, 56, 28); c.fillStyle = 'rgba(51,224,255,0.14)'; c.fill();
        tx(c, t > sc.T.unknown - 0.1 ? '"PNEUMONIA, CAUSE UNKNOWN"' : '"PNEUMONIA"', 785, y + 279, { size: 22, weight: 800, ls: 2, color: C.ink });
        c.restore();
      }
      c.restore();
    }
    // arcs on the globe: Irkutsk -> Moscow (Kremlin), -> Geneva (WHO)
    c.save(); c.globalAlpha *= fa;
    if (t > sc.T.kremlin - 0.2) { arc3d(c, IRK, MOW, t, sc.T.kremlin - 0.2, sc.T.kremlin + 0.6, RED, 0.08); town(c, MOW, 'MOSCOW', t, sc.T.kremlin + 0.4, { size: 26, dx: -22, dy: 28, color: '#ff8a9a' }); }
    if (t > sc.T.who - 0.2) { arc3d(c, IRK, GVA, t, sc.T.who - 0.2, sc.T.who + 0.8, CY, 0.12); town(c, GVA, 'GENEVA · WHO', t, sc.T.who + 0.6, { size: 26, dx: -20, dy: -30, color: CY }); }
    town(c, IRK, 'IRKUTSK', t, at + 0.6, { size: 26, dx: 0, dy: 40, color: C.ink });
    c.restore();
    // three response rows
    const row = (i, who, what, a, col, wordAt) => {
      if (t < a) return;
      const kk = prog(t, a, a + 0.4, ease.outQuint) * fa, y = 1080 + i * 106;
      c.save(); c.globalAlpha *= kk; c.translate((1 - kk) * -60, 0);
      c.beginPath(); c.roundRect(60, y - 44, 960, 88, 18); c.fillStyle = 'rgba(4,8,22,0.86)'; c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = col; c.fillRect(60, y - 44, 10, 88);
      tx(c, who, 100, y + 2, { size: 30, face: 'Archivo Black', weight: 400, align: 'left', color: C.ink });
      tx(c, what, 990, y + 2, { size: 26, weight: 800, ls: 4, align: 'right', color: col, alpha: wordAt ? prog(t, wordAt - 0.1, wordAt + 0.25) : 1 });
      c.restore();
    };
    row(0, 'THE KREMLIN', '"RUMOURS"', sc.T.kremlin - 0.1, RED, sc.T.rumours);
    row(1, 'WORLD HEALTH ORG.', 'AWAITING ANSWERS', sc.T.who - 0.1, CY, sc.T.answers - 0.3);
    row(2, 'THE WHITE HOUSE', 'MONITORING', sc.T.white - 0.1, AMB, sc.T.white + 0.5);
  },
};

MGKIT.scenes.plGerm = {
  cues: ['nervous', 'germ', 'fleas', 'rats', 'siberia'],
  cam: (sc) => [
    { at: sc.T.at - 0.3, dur: 0.9, dim: 0.12, ease: ease.inOutSine },
    { at: sc.T.siberia - 0.6, dur: 1.8, lon: 101, lat: 54, dist: 1.8, cy: 760, dim: 1, roll: 0, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    const s = prog(t, sc.T.siberia - 0.4, sc.T.siberia + 0.6);
    f.tint = [lerp(0.08, 0.22, s), lerp(0.18, 0.06, s), lerp(0.12, 0.1, s)];
    f.hiW = [0.3 * s, 0, 0, 0];
    const k = kick(t, sc.T.at - 0.05, 0.7); f.zoom += 0.12 * k; f.ca += 0.008 * k;
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.35, { gain: -20 });
    S('riser', sc.T.at, { dur: 1.0, gain: -26 });
    S('sample', sc.T.germ, { name: 'slime', gain: -16 });
    S('sample', sc.T.germ + 0.2, { name: 'maximize', gain: -22 });
    S('sample', sc.T.fleas, { name: 'pluck', gain: -16 }); S('sample', sc.T.fleas + 0.25, { name: 'pluck', gain: -18, rate: 1.3 });
    S('sample', sc.T.rats, { name: 'scratch', gain: -16 });
    S('whoosh', sc.T.siberia - 0.6, { gain: -22 });
    S('sample', sc.T.siberia + 0.3, { name: 'forceField', gain: -18 });
  },
  review: (sc) => [sc.T.germ + 0.6, sc.T.rats + 0.6, sc.T.siberia + 1.4],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out), sib = sc.T.siberia;
    const lab = fadeOut(t, sib - 0.5, 0.4);
    if (t < sib + 0.2) {
      glitchText(c, 'WHY THE WORLD', W / 2, 300, t, at, { size: 64, color: C.ink, dur: 0.35, out: sib - 0.5 });
      glitchText(c, 'IS NERVOUS', W / 2, 375, t, sc.T.nervous - 0.25, { size: 64, color: RED, glow: 'rgba(255,46,77,0.7)', dur: 0.35, out: sib - 0.5 });
    }
    // microscope view of Y. pestis
    const mk = prog(t, sc.T.germ - 0.4, sc.T.germ + 0.2, ease.outQuint) * lab;
    if (mk > 0) {
      const cx = W / 2, cy = 770, r = lerp(40, 300, mk);
      c.save(); c.globalAlpha *= clamp(mk * 1.5);
      c.beginPath(); c.arc(cx, cy, r, 0, TAU);
      const g = c.createRadialGradient(cx, cy, 10, cx, cy, r); g.addColorStop(0, 'rgba(60,20,50,0.95)'); g.addColorStop(1, 'rgba(14,4,16,0.95)');
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      for (let i = 0; i < 34; i++) {
        const bx = cx + (hf(i * 3.7) - 0.5) * 560 + noise1(t * 0.3, i) * 26, by = cy + (hf(i * 8.1) - 0.5) * 560 + noise1(t * 0.25, i + 30) * 26;
        bacterium(c, bx, by, 0.9 + hf(i) * 0.4, hf(i * 5.3) * TAU + noise1(t * 0.2, i + 60) * 0.6, `rgba(255,${Math.round(80 + hf(i * 2) * 60)},${Math.round(130 + hf(i * 9) * 60)},0.9)`);
      }
      c.restore();
      c.lineWidth = 10; c.strokeStyle = 'rgba(220,235,255,0.9)'; c.shadowColor = CY; c.shadowBlur = 24; c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(220,235,255,0.35)'; c.lineWidth = 2;   // reticle
      c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.stroke();
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(cx + i * 50, cy - 10); c.lineTo(cx + i * 50, cy + 10); c.stroke(); }
      c.restore();
      c.save(); c.globalAlpha *= mk;
      tx(c, 'YERSINIA PESTIS', W / 2, 1110, { size: 54, face: 'Archivo Black', weight: 400, color: C.ink, alpha: prog(t, sc.T.germ, sc.T.germ + 0.3) });
      tx(c, 'THE PLAGUE BACTERIUM · MAGNIFIED', W / 2, 1165, { size: 22, weight: 800, ls: 4, color: '#ff8ab0', alpha: prog(t, sc.T.germ + 0.2, sc.T.germ + 0.5) });
      c.restore();
    }
    // chain: germ -> flea -> rodent (bottom band)
    if (t > sc.T.fleas - 0.2 && t < sib + 0.3) {
      c.save(); c.globalAlpha *= lab;
      const y = 1300;
      const fk = pop(t, sc.T.fleas - 0.1, 0.4);
      if (fk > 0) {
        c.save(); c.translate(330, y - Math.abs(Math.sin((t - sc.T.fleas) * 5)) * 26 * (1 - prog(t, sc.T.fleas, sc.T.fleas + 1.5))); c.scale(Math.min(1.1, fk), Math.min(1.1, fk));
        c.shadowColor = AMB; c.shadowBlur = 20; flea(c, 0, 0, 0.95, '#ffcf7a', t); c.restore();
        tx(c, 'FLEA', 330, y + 86, { size: 26, weight: 800, ls: 6, color: AMB, alpha: prog(t, sc.T.fleas, sc.T.fleas + 0.3) });
      }
      // arrow germ -> flea
      const ar = (x0, x1, a) => { const p = prog(t, a, a + 0.35, ease.outQuint); if (p <= 0) return; c.save(); c.strokeStyle = 'rgba(220,235,255,0.7)'; c.lineWidth = 4; c.setLineDash([8, 8]); c.lineDashOffset = -t * 30; c.beginPath(); c.moveTo(x0, y); c.lineTo(lerp(x0, x1, p), y); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(220,235,255,0.9)'; c.beginPath(); c.moveTo(lerp(x0, x1, p) + 12, y); c.lineTo(lerp(x0, x1, p) - 6, y - 12); c.lineTo(lerp(x0, x1, p) - 6, y + 12); c.fill(); c.restore(); };
      if (fk > 0) { c.save(); bacterium(c, 140, y, 0.9, 0.2, 'rgba(255,90,140,0.95)'); c.restore(); tx(c, 'GERM', 140, y + 86, { size: 26, weight: 800, ls: 6, color: '#ff8ab0' }); ar(200, 250, sc.T.fleas); }
      const rk = pop(t, sc.T.rats - 0.1, 0.4);
      if (rk > 0) {
        ar(420, 560, sc.T.rats - 0.15);
        c.save(); c.translate(770, y + 6); c.scale(Math.min(1.1, rk), Math.min(1.1, rk)); c.shadowColor = '#bfc8e0'; c.shadowBlur = 16; rat(c, 0, 0, 0.95, '#c5cee6'); c.restore();
        tx(c, 'RATS & WILD RODENTS', 770, y + 86, { size: 26, weight: 800, ls: 4, color: C.ink, alpha: prog(t, sc.T.rats, sc.T.rats + 0.3) });
      }
      c.restore();
    }
    // Siberia: wild plague areas (approximate)
    if (t > sib - 0.2) {
      const k = prog(t, sib + 0.1, sib + 0.8) * fa;
      c.save(); c.globalAlpha *= k;
      FOCI.forEach(([lo, la, rad], i) => {
        const pts = [];
        for (let a = 0; a <= 24; a++) { const an = (a / 24) * TAU, rr = rad * (0.75 + 0.35 * hf(i * 31 + (a % 24))); pts.push(gproj(lo + Math.cos(an) * rr * 1.5, la + Math.sin(an) * rr * 0.7)); }
        c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath();
        c.fillStyle = `rgba(255,46,77,${0.22 + 0.1 * Math.sin(t * 3 + i)})`; c.fill();
        c.lineWidth = 3; c.strokeStyle = RED; c.shadowColor = RED; c.shadowBlur = 18; c.stroke(); c.shadowBlur = 0;
        for (let j = 0; j < 4; j++) {  // tiny rodent dots scurrying inside
          const q = gproj(lo + noise1(t * 0.5 + j * 4, i * 9 + j) * rad, la + noise1(t * 0.5 + j * 4, i * 9 + j + 50) * rad * 0.4);
          c.beginPath(); c.arc(q.x, q.y, 4, 0, TAU); c.fillStyle = '#ffd0d8'; c.fill();
        }
      });
      town(c, IRK, 'IRKUTSK', t, sib + 0.3, { size: 26, dx: 20, dy: -18, color: C.ink, r: 7 });
      c.restore();
      panelBox(c, 90, 1030, 900, 250, prog(t, sib + 0.3, sib + 0.8, ease.outQuint) * fa, { accent: RED, bg: 'rgba(8,4,12,0.82)' });
      riseText(c, 'PLAGUE STILL LIVES', W / 2, 1100, t, sib + 0.4, { size: 66, color: C.ink, out });
      riseText(c, 'IN THE WILD HERE', W / 2, 1180, t, sib + 0.55, { size: 66, color: RED, out, glow: 'rgba(255,46,77,0.6)' });
      tx(c, 'known natural plague areas, approximate', W / 2, 1250, { size: 22, weight: 600, ls: 1, color: C.dim, alpha: prog(t, sib + 0.9, sib + 1.3) * fa });
    }
  },
};

MGKIT.scenes.plBlack = {
  pre: 0.3,
  cues: ['black', 'seven', 'third', 'half', 'europe'],
  cam: (sc) => [
    { at: sc.T.at - 0.35, dur: 1.9, lon: 16, lat: 49, dist: 2.05, cy: 800, dim: 0.9, roll: 0, ease: ease.inOutSine },
    { at: sc.T.seven, dur: 3.2, lon: 14, lat: 50, dist: 1.9, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    const k = kick(t, sc.T.at - 0.05, 0.8); f.zoom += 0.16 * k; f.ca += 0.01 * k; f.zoomC = [0.5, 0.42];
    const b = prog(t, sc.T.black - 0.1, sc.T.black + 0.6);
    f.tint = [lerp(0.12, 0.34, b), lerp(0.1, 0.03, b), lerp(0.24, 0.06, b)];
    f.hiW = [0, 0.06 + 0.1 * prog(t, sc.T.seven, sc.T.europe), 0, 0];
    f.flash += 0.12 * kick(t, sc.T.black, 0.5); f.flashCol = [0.6, 0.05, 0.05];
    f.shake += 6 * kick(t, sc.T.black, 0.7);
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.4, { gain: -18 });
    S('sample', sc.T.at - 0.1, { name: 'impactBell_heavy', gain: -18, rate: 0.6 });
    S('boom', sc.T.black, { gain: -14 });
    S('type', sc.T.seven - 0.2, { dur: 1.6, gain: -28 });
    for (let i = 0; i < 8; i++) S('sample', sc.T.seven + i * 0.2, { name: 'tick', gain: -20, rate: 0.9 + i * 0.03 });
    S('sample', sc.T.third, { name: 'impactPunch_medium', gain: -18 });
    S('sample', sc.T.half, { name: 'impactPunch_heavy', gain: -16 });
  },
  review: (sc) => [sc.T.black + 0.5, sc.T.seven + 1.2, sc.T.half + 0.6],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.25, fa = fadeOut(t, out);
    // top scrim so the title reads over the bright borders
    { const g = c.createLinearGradient(0, 120, 0, 640); g.addColorStop(0, 'rgba(2,3,8,0.85)'); g.addColorStop(0.75, 'rgba(2,3,8,0.6)'); g.addColorStop(1, 'rgba(2,3,8,0)');
      c.save(); c.globalAlpha *= prog(t, at - 0.2, at + 0.3) * fa; c.fillStyle = g; c.fillRect(0, 120, W, 520); c.restore(); }
    // year counter
    const yk = prog(t, at - 0.1, at + 0.3, ease.outQuint) * fa;
    if (yk > 0) {
      c.save(); c.globalAlpha *= yk;
      const yr = t < sc.T.seven ? 1346 : Math.round(lerp(1346, 1353, prog(t, sc.T.seven, sc.T.third - 0.1, ease.inOutSine)));
      tx(c, `${yr}`, W / 2, 330, { size: 150, face: 'Bebas Neue', weight: 400, color: C.ink, ls: 6, glow: 'rgba(255,60,40,0.4)' });
      tx(c, t < sc.T.seven ? '~700 YEARS AGO' : `YEAR ${Math.min(7, Math.max(0, yr - 1346))} OF 7`, W / 2, 420, { size: 26, weight: 800, ls: 8, color: C.dim });
      c.restore();
    }
    if (t > sc.T.black - 0.1) {
      riseText(c, 'THE BLACK DEATH', W / 2, 510, t, sc.T.black - 0.08, { size: 100, maxW: 900, color: RED, glow: 'rgba(255,30,40,0.75)', out });
    }
    // spread over Europe
    if (t > sc.T.black) {
      const pts = euPoints(), f = prog(t, sc.T.seven - 0.4, sc.T.third + 0.2, ease.lin);
      c.save(); c.globalAlpha *= fa; c.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        if (p.f > f) continue;
        const q = gproj(p.lon, p.lat); if (q.vis <= 0) continue;
        const age = (f - p.f) * 6;
        const k = clamp(age * 3);
        c.beginPath(); c.arc(q.x, q.y, (6 + 14 * Math.exp(-age * 2)) * p.s * k + 1, 0, TAU);
        c.fillStyle = `rgba(255,${Math.round(30 + 150 * Math.exp(-age * 2))},40,${(0.5 + 0.4 * Math.exp(-age)) * q.vis})`; c.fill();
      }
      c.restore();
      if (f > 0) {
        const p = gproj(CAFFA[0], CAFFA[1]);
        tx(c, 'CRIMEA, 1346', p.x + 16, p.y + 30, { size: 22, weight: 800, ls: 3, align: 'left', color: '#ffb3a0', alpha: prog(t, sc.T.seven - 0.3, sc.T.seven) * fadeOut(t, sc.T.third - 0.3) * fa, stroke: 'rgba(2,4,12,0.85)', strokeW: 6 });
      }
    }
    // one in three ... one in two
    if (t > sc.T.third - 0.3) {
      const k = prog(t, sc.T.third - 0.3, sc.T.third + 0.1, ease.outQuint) * fa;
      c.save(); c.globalAlpha *= k;
      c.beginPath(); c.roundRect(60, 1060, 960, 330, 26); c.fillStyle = 'rgba(14,4,6,0.88)'; c.fill(); c.strokeStyle = 'rgba(255,46,77,0.45)'; c.lineWidth = 2.5; c.stroke();
      const nRed = t < sc.T.half ? 2 : 3;
      // 6 figures: 2 red = a third, then 3 red = half
      for (let i = 0; i < 6; i++) {
        const red = i < nRed, x = 170 + i * 148, y = 1165;
        const rk = red ? prog(t, i < 2 ? sc.T.third : sc.T.half, (i < 2 ? sc.T.third : sc.T.half) + 0.25) : 0;
        person(c, x, y, 1.25, rk > 0 ? `rgba(255,${Math.round(lerp(230, 46, rk))},${Math.round(lerp(240, 77, rk))},1)` : 'rgba(220,230,255,0.85)');
        if (rk > 0) { c.save(); c.globalAlpha *= rk; c.strokeStyle = RED; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 36, y - 60); c.lineTo(x + 36, y + 30); c.stroke(); c.restore(); }
      }
      const label = t < sc.T.half ? '1 IN 3' : '1 IN 2';
      tx(c, `UP TO ${label} EUROPEANS DIED`, W / 2, 1300, { size: 40, face: 'Archivo Black', weight: 400, color: C.ink });
      tx(c, 'estimates range from 30% to 60%', W / 2, 1350, { size: 22, weight: 600, ls: 1, color: C.dim });
      c.restore();
    }
  },
};

MGKIT.scenes.plForms = {
  cues: ['pneumonic', 'lungs', 'coughs', 'person', 'next', 'single'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.0, dim: 0.12, dist: 1.6, ease: ease.inOutSine }],
  fx(f, sc, t) {
    f.tint = [0.24, 0.05, 0.1]; f.grid = 0.2;
    const k = kick(t, sc.T.pneumonic, 0.6); f.ca += 0.006 * k; f.shake += 4 * k;
    f.flash += 0.1 * kick(t, sc.T.single + 0.2, 0.6); f.flashCol = [1, 0.1, 0.15];
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -20 });
    for (let i = 0; i < 3; i++) S('sample', sc.T.at + 0.2 + i * 0.18, { name: 'select', gain: -20, rate: 1 + i * 0.1 });
    S('stamp', sc.T.pneumonic);
    S('sample', sc.T.lungs, { name: 'spaceEngineLow', gain: -20, rate: 0.7 });
    S('whoosh', sc.T.coughs - 0.05, { gain: -18 }); S('sample', sc.T.coughs + 0.05, { name: 'impactSoft_medium', gain: -18 });
    S('sample', sc.T.next, { name: 'error', gain: -20 });
    S('sample', sc.T.single - 0.4, { name: 'tick', gain: -16 }); for (let i = 1; i < 6; i++) S('sample', sc.T.single - 0.4 + i * 0.18, { name: 'tick', gain: -18 });
    S('boom', sc.T.single + 0.2, { gain: -18 });
  },
  review: (sc) => [sc.T.pneumonic + 0.6, sc.T.lungs + 0.8, sc.T.next + 0.4, sc.T.single + 0.8],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out);
    // three forms
    const forms = [['BUBONIC', 'LYMPH NODES'], ['SEPTICEMIC', 'BLOOD'], ['PNEUMONIC', 'LUNGS']];
    forms.forEach(([n, where], i) => {
      const a = at + 0.15 + i * 0.18, k = prog(t, a, a + 0.35, ease.outQuint) * fa;
      if (k <= 0) return;
      const hot = i === 2 && t > sc.T.pneumonic, dim = i < 2 && t > sc.T.pneumonic ? 0.35 : 1;
      const x = 60 + i * 330, y = 270, w = 300, h = 120;
      c.save(); c.globalAlpha *= k * dim; c.translate(0, (1 - k) * 30);
      c.beginPath(); c.roundRect(x, y, w, h, 20); c.fillStyle = hot ? 'rgba(80,6,18,0.92)' : 'rgba(4,8,22,0.82)'; c.fill();
      c.strokeStyle = hot ? RED : 'rgba(120,170,255,0.3)'; c.lineWidth = hot ? 4 : 2; if (hot) { c.shadowColor = RED; c.shadowBlur = 26; } c.stroke(); c.shadowBlur = 0;
      tx(c, n, x + w / 2, y + 48, { size: 34, face: 'Archivo Black', weight: 400, color: hot ? '#fff' : C.ink });
      tx(c, where, x + w / 2, y + 90, { size: 20, weight: 800, ls: 4, color: hot ? '#ff8a9a' : C.dim });
      c.restore();
    });
    if (t > sc.T.pneumonic) tx(c, 'THE DEADLIEST', 60 + 2 * 330 + 150, 420, { size: 22, weight: 800, ls: 5, color: RED, alpha: prog(t, sc.T.pneumonic + 0.1, sc.T.pneumonic + 0.4) * fa });
    // lungs
    const lk = prog(t, sc.T.pneumonic - 0.2, sc.T.pneumonic + 0.4, ease.outQuint) * fadeOut(t, sc.T.coughs - 0.25, 0.3);
    if (lk > 0) {
      c.save(); c.globalAlpha *= lk;
      lungs(c, W / 2, 800, 1.15, t, prog(t, sc.T.lungs - 0.2, sc.T.lungs + 1.0, ease.inOutSine));
      if (t > sc.T.lungs) tx(c, 'INFECTS THE LUNGS', W / 2, 1110, { size: 44, face: 'Archivo Black', weight: 400, color: C.ink, alpha: prog(t, sc.T.lungs, sc.T.lungs + 0.3) });
      c.restore();
    }
    // cough chain: person -> person -> person
    const ck = prog(t, sc.T.coughs - 0.2, sc.T.coughs + 0.2, ease.outQuint) * fadeOut(t, sc.T.single - 0.9, 0.3);
    if (ck > 0) {
      c.save(); c.globalAlpha *= ck;
      const xs = [190, 540, 890], y = 840;
      const inf = [t > sc.T.coughs - 0.2 ? 1 : 0, prog(t, sc.T.next - 0.1, sc.T.next + 0.2), prog(t, sc.T.next + 0.7, sc.T.next + 1.0)];
      xs.forEach((x, i) => {
        const col = inf[i] > 0.5 ? RED : 'rgba(220,230,255,0.9)';
        c.save(); if (inf[i] > 0.5) { c.shadowColor = RED; c.shadowBlur = 30; } person(c, x, y, 2.2, col); c.restore();
      });
      // droplet sprays
      const spray = (x0, x1, a) => {
        if (t < a) return;
        for (let i = 0; i < 26; i++) {
          const d = ((t - a) * 1.1 + hf(i * 3.3) * 0.6) % 1.2, f = clamp(d / 1.0);
          const x = lerp(x0, x1, f), yy = y - 70 + (hf(i * 7.1) - 0.5) * 120 * f - Math.sin(f * Math.PI) * 40;
          c.beginPath(); c.arc(x, yy, (2 + 4 * hf(i)) * (1 - f * 0.4), 0, TAU); c.fillStyle = `rgba(255,${Math.round(120 - 80 * f)},120,${0.85 * (1 - f)})`; c.fill();
        }
      };
      spray(xs[0] + 60, xs[1] - 50, sc.T.coughs);
      spray(xs[1] + 60, xs[2] - 50, sc.T.next + 0.4);
      tx(c, 'SPREADS THROUGH COUGHS', W / 2, 1110, { size: 44, face: 'Archivo Black', weight: 400, color: C.ink, alpha: prog(t, sc.T.coughs, sc.T.coughs + 0.3) });
      tx(c, 'PERSON TO PERSON', W / 2, 1170, { size: 26, weight: 800, ls: 6, color: RED, alpha: prog(t, sc.T.person, sc.T.person + 0.3) });
      c.restore();
    }
    // 24-hour clock
    const tk = prog(t, sc.T.single - 0.9, sc.T.single - 0.4, ease.outQuint) * fa;
    if (tk > 0) {
      c.save(); c.globalAlpha *= tk;
      const cx = W / 2, cy = 800, r = 250;
      const run = prog(t, sc.T.single - 0.5, sc.T.single + 0.6, ease.inOutSine);
      c.lineWidth = 26; c.strokeStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      c.strokeStyle = RED; c.shadowColor = RED; c.shadowBlur = 30; c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, run)); c.stroke(); c.shadowBlur = 0;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.fillStyle = 'rgba(220,230,255,0.5)'; c.fillRect(cx + Math.sin(a) * (r - 46) - 2, cy - Math.cos(a) * (r - 46) - 8, 4, 16); }
      countText(c, 0, 24, cx, cy - 10, t, sc.T.single - 0.5, sc.T.single + 0.6, (v) => `${Math.round(v)}`, { size: 170, color: C.ink, early: true, ease: ease.inOutSine });
      tx(c, 'HOURS', cx, cy + 100, { size: 34, weight: 800, ls: 10, color: RED });
      c.restore();
      riseText(c, 'CAN KILL IN A DAY', W / 2, 1150, t, sc.T.single - 0.1, { size: 66, color: C.ink, out });
      tx(c, 'if untreated · WHO', W / 2, 1222, { size: 22, weight: 600, ls: 2, color: C.dim, alpha: prog(t, sc.T.single + 0.3, sc.T.single + 0.6) * fa });
    }
  },
};

MGKIT.scenes.plCure = {
  cues: ['antibiotics', 'fast', 'who', 'low'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.4, lon: 60, lat: 40, dist: 3.4, cy: 1000, dim: 0.35, roll: 0, ease: ease.inOutSine }],
  fx(f, sc, t) {
    const g = prog(t, sc.T.at - 0.2, sc.T.at + 0.6);
    f.tint = [lerp(0.24, 0.02, g), lerp(0.05, 0.22, g), lerp(0.1, 0.16, g)];
    f.flash += 0.1 * kick(t, sc.T.antibiotics, 0.5); f.flashCol = [0.4, 1, 0.6];
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -20 });
    S('sample', sc.T.at, { name: 'confirmation', gain: -20 });
    S('sample', sc.T.antibiotics, { name: 'open', gain: -16 }); S('sample', sc.T.antibiotics + 0.1, { name: 'maximize', gain: -20 });
    S('sample', sc.T.fast, { name: 'tick', gain: -16 });
    S('type', sc.T.who - 0.1, { dur: 1.0, gain: -26 });
    for (let i = 0; i < 3; i++) S('sample', sc.T.who + 0.4 + i * 0.35, { name: 'select', gain: -20, rate: 1 - i * 0.08 });
    S('sample', sc.T.low, { name: 'confirmation', gain: -18 });
  },
  review: (sc) => [sc.T.antibiotics + 0.6, sc.T.low + 0.4],
  draw(c, sc, t) {
    const at = sc.T.at, out = sc.T.end - 0.3, fa = fadeOut(t, out);
    kick2(c, 'THE GOOD NEWS', W / 2, 290, t, at, GRN);
    // capsule cracking open, particles killing bacteria
    const ck = prog(t, sc.T.antibiotics - 0.4, sc.T.antibiotics, ease.outQuint) * fa;
    if (ck > 0) {
      c.save(); c.globalAlpha *= ck;
      const split = prog(t, sc.T.antibiotics + 0.1, sc.T.antibiotics + 0.6, ease.outQuint);
      for (let i = 0; i < 10; i++) {  // bacteria fading/dying around it
        const a = (i / 10) * TAU + 0.3, rr = 260 + 30 * hf(i);
        const dead = prog(t, sc.T.antibiotics + 0.3 + i * 0.06, sc.T.antibiotics + 0.8 + i * 0.06);
        c.save(); c.globalAlpha *= 1 - dead * 0.85;
        bacterium(c, W / 2 + Math.cos(a) * rr, 560 + Math.sin(a) * rr * 0.5, 0.7 * (1 - dead * 0.3), a + noise1(t, i), dead > 0.5 ? 'rgba(120,130,150,0.6)' : 'rgba(255,90,130,0.9)');
        c.restore();
      }
      for (let i = 0; i < 30 && split > 0; i++) {
        const a = hf(i * 2.2) * TAU, d = split * (60 + hf(i * 5.1) * 260);
        c.beginPath(); c.arc(W / 2 + Math.cos(a) * d, 560 + Math.sin(a) * d * 0.6, 4 + 3 * hf(i), 0, TAU); c.fillStyle = `rgba(43,255,154,${0.8 * (1 - split * 0.6)})`; c.fill();
      }
      capsule(c, W / 2, 560, 1.1, -0.35, split);
      c.restore();
      tx(c, 'CURABLE WITH ANTIBIOTICS', W / 2, 800, { size: 50, face: 'Archivo Black', weight: 400, color: C.ink, alpha: prog(t, sc.T.antibiotics + 0.1, sc.T.antibiotics + 0.4) * fa });
      if (t > sc.T.fast - 0.1) pill(c, 'IF GIVEN EARLY', W / 2, 875, t, sc.T.fast - 0.1, { bg: GRN, color: '#03130b', size: 30 });
    }
    // WHO risk meter
    if (t > sc.T.who - 0.1) {
      const k = prog(t, sc.T.who - 0.1, sc.T.who + 0.3, ease.outQuint) * fa;
      c.save(); c.globalAlpha *= k;
      c.beginPath(); c.roundRect(60, 960, 960, 430, 26); c.fillStyle = 'rgba(4,12,18,0.88)'; c.fill(); c.strokeStyle = 'rgba(43,255,154,0.4)'; c.lineWidth = 2; c.stroke();
      tx(c, 'WHO RISK ASSESSMENT', 100, 1010, { size: 24, weight: 800, ls: 6, align: 'left', color: GRN });
      const rows = [['IRKUTSK', 'MODERATE TO LOW', 0.45, AMB], ['RUSSIA', 'LOW', 0.25, '#d6ff5a'], ['EUROPE', 'VERY LOW', 0.08, GRN]];
      rows.forEach(([n, lvl, v, col], i) => {
        const a = sc.T.who + 0.4 + i * 0.35, kk = prog(t, a, a + 0.5, ease.outQuint), y = 1090 + i * 100;
        tx(c, n, 100, y, { size: 32, face: 'Archivo Black', weight: 400, align: 'left', color: C.ink, alpha: prog(t, a - 0.1, a + 0.2) });
        c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.roundRect(360, y - 16, 420, 32, 16); c.fill();
        c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 16; c.beginPath(); c.roundRect(360, y - 16, Math.max(32, 420 * v * kk), 32, 16); c.fill(); c.shadowBlur = 0;
        tx(c, lvl, 990, y + 2, { size: 22, weight: 800, ls: 2, align: 'right', color: col, alpha: kk });
      });
      c.restore();
    }
  },
};

MGKIT.scenes.plOutro = {
  cues: ['results', 'question', 'what'],
  cam: (sc) => [
    { at: sc.T.at - 0.3, dur: 2.6, lon: 104.5, lat: 52.6, dist: 1.5, cy: 820, dim: 0.9, roll: -3, ease: ease.inOutSine },
    { at: sc.T.what - 0.2, dur: 3.5, dist: 1.9, dim: 0.35, roll: 0, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    f.tint = [0.2, 0.05, 0.12]; f.hiW = [0.35, 0, 0.2, 0];
    f.pulse = { lon: IRK[0], lat: IRK[1], r: ((t - sc.T.at) * 0.02) % 0.04, w: 0.003, a: 0.9, col: [1, 0.15, 0.25] };
    f.zoom += 0.05 * kick(t, END_HIT, 1.0);
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    S('sample', sc.T.results, { name: 'computerNoise', gain: -24 });
    S('sample', sc.T.question + 0.2, { name: 'question', gain: -20, rate: 0.8 });
    S('riser', sc.T.what - 1.2, { dur: 1.3, gain: -22 });
  },
  review: (sc) => [sc.T.results + 0.8, sc.T.what + 0.8, END_HIT + 0.8],
  draw(c, sc, t) {
    const at = sc.T.at;
    baikal(c, t, prog(t, at, at + 1.2) * (1 - 0.6 * prog(t, sc.T.what - 0.2, sc.T.what + 0.6)), { label: false });
    town(c, IRK, 'IRKUTSK', t, at + 0.5, { size: 30, dx: -22, dy: 0, color: C.ink });
    // locked test result file
    const k = prog(t, sc.T.results - 0.2, sc.T.results + 0.3, ease.outQuint) * fadeOut(t, sc.T.what - 0.3);
    if (k > 0) {
      c.save(); c.globalAlpha *= k;
      c.beginPath(); c.roundRect(170, 300, 740, 250, 22); c.fillStyle = 'rgba(4,8,22,0.86)'; c.fill(); c.strokeStyle = 'rgba(255,46,77,0.5)'; c.lineWidth = 2.5; c.stroke();
      tx(c, 'TEST RESULTS', 210, 350, { size: 26, weight: 800, ls: 6, align: 'left', color: C.dim });
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(210, 395 + i * 34, 420 - i * 60, 16); }
      // redaction bars sliding over
      for (let i = 0; i < 4; i++) { const p = prog(t, sc.T.results + 0.1 + i * 0.1, sc.T.results + 0.4 + i * 0.1, ease.outQuint); c.fillStyle = '#000'; c.fillRect(206, 391 + i * 34, (428 - i * 60) * p, 24); }
      stamp(c, 'DATA NOT SHOWN', 700, 480, t, sc.T.results + 0.5, { size: 34, color: RED, rot: -0.1 });
      c.restore();
    }
    if (t > sc.T.what - 0.15) {
      riseText(c, 'WHAT REALLY', W / 2, 1060, t, sc.T.what - 0.15, { size: 96, color: C.ink });
      riseText(c, 'KILLED DARYA?', W / 2, 1180, t, sc.T.what + 0.25, { size: 110, maxW: 980, color: RED, glow: 'rgba(255,46,77,0.75)' });
      kick2(c, 'DEVELOPING STORY  ·  AS OF 8 OCT 2026', W / 2, 1290, t, sc.T.what + 0.9, C.dim, 'center', 22);
    }
  },
};

// ---------------------------------------------------------------- persistent news HUD

MGKIT.hud = (c, t) => {
  const s0 = MG.scenes.find((s) => s.type === 'plWho')?.T.at ?? 0;
  const outAt = MG.scenes.find((s) => s.type === 'plOutro')?.T.at ?? END_HIT;
  const k = prog(t, s0 + 0.4, s0 + 1.0, ease.outQuint) * (1 - prog(t, outAt + 4.0, outAt + 4.6));
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  const g = c.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, 'rgba(2,3,8,0.75)'); g.addColorStop(1, 'rgba(2,3,8,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 280);
  const y = 165;
  const blink = 0.55 + 0.45 * Math.sin(t * 5);
  c.beginPath(); c.arc(100, y, 9, 0, TAU); c.fillStyle = `rgba(255,46,77,${blink})`; c.shadowColor = RED; c.shadowBlur = 16; c.fill(); c.shadowBlur = 0;
  tx(c, 'DEVELOPING', 122, y + 1, { size: 24, weight: 800, ls: 5, align: 'left', color: RED });
  tx(c, 'SIBERIA PLAGUE SCARE', 990, y + 1, { size: 24, weight: 800, ls: 4, align: 'right', color: C.ink });
  c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(90, y + 28, 900, 2);
  c.restore();
};
