// The film. All cue times are in seconds and come from the narration's word timings.
'use strict';

const CUE = {
  rip1: [0.45, 1.0],
  starsIn: [1.7, 3.25],
  tiny: 4.24,
  enormous: 4.82,
  title: { What: 6.96, is: 7.14, the: 7.46, purpose: 7.66, of: 8.04, life: 8.3 },
  rip2: [9.02, 9.5],
  booksIn: [9.5, 10.55],
  askSky: 11.18,
  slide3: [12.5, 12.88],
  universe: 12.9,
  noNote: 14.17,
  chirp: 15.25,
  point: 15.84,
  zoomCard: [16.35, 17.45],
  find: 17.51,
  findWord: 18.74,
  strike: 19.05,
  make: 20.42,
  makeLead: 19.77,
  regroup: [20.95, 21.45],
  kind: 21.54,
  garden: 22.8,
  people: 23.96,
  rip4: [25.3, 25.82],
  so: 25.85,
  whatMake: 26.8,
  newStar: 27.5,
  fadeOut: [29.25, 30],
};

const SCN = {};

// ---------- helpers ----------

function withCam(ctx, cam, depth, fn) {
  const z = Math.pow(cam.z, depth);
  const cx = lerp(W / 2, cam.x, depth);
  const cy = lerp(H / 2, cam.y, depth);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  if (cam.r) ctx.rotate(cam.r);
  ctx.scale(z, z);
  ctx.translate(-cx, -cy);
  fn();
  ctx.restore();
}

function lerpCam(a, b, p) {
  return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)), r: lerp(a.r || 0, b.r || 0, p) };
}

// piecewise camera keys: [[t, cam, easeFn], ...]
function camAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, c0] = keys[i - 1];
      const [t1, c1, fn] = keys[i];
      return lerpCam(c0, c1, (fn || ease.inOut)(inv(t0, t1, t)));
    }
  }
  return keys[keys.length - 1][1];
}

// small hand-held shake for impacts
function shake(t, cues, amp = 6, dur = 0.25) {
  let x = 0, y = 0;
  for (const c of cues) {
    const d = t - c;
    if (d >= 0 && d < dur) {
      const k = (1 - d / dur) * amp;
      const s = Math.floor(d * 30);
      x += (hash(s + c * 100) - 0.5) * 2 * k;
      y += (hash(s + c * 100 + 7) - 0.5) * 2 * k;
    }
  }
  return [x, y];
}

function buffer() {
  const c = makeCanvas(Math.round(W * RS), Math.round(H * RS));
  return { c, g: c.getContext('2d') };
}

function renderTo(buf, fn) {
  buf.g.setTransform(RS, 0, 0, RS, 0, 0);
  buf.g.globalAlpha = 1;
  buf.g.globalCompositeOperation = 'source-over';
  buf.g.clearRect(0, 0, W, H);
  fn(buf.g);
}

// Rip the outgoing frame in two and pull the halves apart to reveal the incoming frame.
function ripReveal(ctx, drawOut, drawIn, p, seed = 5) {
  drawIn(ctx);
  if (p >= 1) return;
  renderTo(SCN.bufA, drawOut);
  const pp = clamp(p);
  const q = pp < 0.4 ? 0.12 * ease.out(pp / 0.4) : 0.12 + 0.88 * ease.in((pp - 0.4) / 0.6);
  const pts = [];
  for (let y = -60; y <= H + 60; y += 18) {
    const x = W * 0.5 + (y - H / 2) * 0.28 + 44 * fbm1(y * 0.012, seed, 3) + 10 * noise1(y * 0.15, seed + 4);
    pts.push([x, y]);
  }
  const halves = [
    { poly: [[-80, -60], ...pts, [-80, H + 60]], dx: -1, rot: -0.12, core: 1 },
    { poly: [[W + 80, -60], ...pts, [W + 80, H + 60]], dx: 1, rot: 0.1, core: -1 },
  ];
  for (const hf of halves) {
    ctx.save();
    const off = q * (W * 0.62) * hf.dx;
    ctx.translate(W / 2 + off, H / 2 + q * 120);
    ctx.rotate(hf.rot * q);
    ctx.translate(-W / 2, -H / 2);
    // white torn core along the rip
    const corePoly = hf.poly.map(([x, y], i) => (i === 0 || i === hf.poly.length - 1 ? [x, y] : [x + hf.core * (5 + 4 * hash(i + seed)), y]));
    ctx.beginPath(); tracePoly(ctx, corePoly);
    setShadow(ctx, 2.2);
    ctx.fillStyle = PAPERS.core;
    ctx.fill();
    clearShadow(ctx);
    ctx.beginPath(); tracePoly(ctx, hf.poly);
    ctx.clip();
    ctx.drawImage(SCN.bufA.c, 0, 0, W, H);
    ctx.restore();
  }
}

// New sheet slides over the old one (stop-motion stepped)
function slideOver(ctx, drawOut, drawIn, p) {
  drawOut(ctx);
  if (p <= 0) return;
  renderTo(SCN.bufB, drawIn);
  const q = ease.outQuint(clamp(p));
  const x = (1 - q) * (W + 120);
  ctx.save();
  ctx.translate(x, (1 - q) * -40);
  ctx.rotate((1 - q) * 0.06);
  setShadow(ctx, 3);
  ctx.fillStyle = PAPERS.core;
  ctx.fillRect(0, 0, W, H);
  clearShadow(ctx);
  ctx.drawImage(SCN.bufB.c, 0, 0, W, H);
  ctx.restore();
}

// ---------- scene: cover sheet ----------

function drawCover(ctx) {
  ctx.fillStyle = PAPERS.kraft;
  ctx.fillRect(0, 0, W, H);
  writeText(ctx, 'a little film about', W / 2, H / 2 - 30, { size: 56, align: 'center', weight: 500, color: 'rgba(42,34,32,0.8)' });
  writeText(ctx, 'a big question', W / 2, H / 2 + 50, { size: 76, align: 'center', color: PAL.ink });
  tape(ctx, W / 2 - 300, H / 2 - 150, 150, 40, -0.2, 11);
  tape(ctx, W / 2 + 310, H / 2 + 140, 150, 40, 0.15, 12);
}

// ---------- scene: night sky (opening + finale) ----------

const Q_STARS = [[985, 300], [1010, 205], [1100, 150], [1205, 165], [1270, 240], [1255, 330], [1185, 395], [1150, 470], [1150, 545]];
const Q_DOT = [1150, 650];

function heartTargets() {
  // points on a heart outline (notch at i=0, tip at i=n/2), one per Q star + dot
  const out = [];
  const n = Q_STARS.length + 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = 16 * Math.pow(Math.sin(a), 3);
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    out.push([1150 + x * 17, 390 + y * 17]);
  }
  return out;
}

// scattered start positions for the question-mark stars (they assemble on "enormous")
function qScatter(i) {
  return [Q_STARS.concat([Q_DOT])[i][0] + (hash(i * 7 + 1) - 0.5) * 420, Q_STARS.concat([Q_DOT])[i][1] + (hash(i * 7 + 2) - 0.5) * 300];
}

function nightBgStars() {
  const r = rng(404);
  const stars = [];
  while (stars.length < 26) {
    const x = -150 + r() * (W + 300), y = -250 + r() * 820;
    if (Math.hypot(x - 1130, y - 400) < 330) continue;
    if (Math.hypot(x - 1640, y - 170) < 170) continue;
    stars.push({ x, y, r: 9 + r() * 14, paper: r() < 0.7 ? 'mustard' : 'cream', rot: r() * TAU, delay: r() });
  }
  return stars;
}

function drawNight(ctx, t, finale) {
  const cam = finale
    ? camAt([[25.3, { x: 960, y: 480, z: 0.92 }], [30, { x: 960, y: 470, z: 0.98 }, ease.inOutSine]], t)
    : camAt([
      [0, { x: 760, y: 760, z: 1.32 }],
      [3.3, { x: 900, y: 560, z: 1.06 }, ease.inOutSine],
      [4.75, { x: 930, y: 520, z: 1.0 }, ease.inOutSine],
      [6.1, { x: 960, y: 480, z: 0.9 }, ease.inOut],
      [9.5, { x: 960, y: 470, z: 0.93 }, ease.lin],
    ], t);
  const [sx, sy] = finale ? [0, 0] : shake(t, Object.values(CUE.title), 5);
  cam.x += sx; cam.y += sy;

  // sky
  withCam(ctx, cam, 0.25, () => {
    ctx.fillStyle = PAPERS.nightSky;
    ctx.fillRect(-800, -800, W + 1600, H + 1600);
    const g = ctx.createLinearGradient(0, -300, 0, H);
    g.addColorStop(0, 'rgba(10, 14, 40, 0.35)');
    g.addColorStop(0.65, 'rgba(67, 80, 138, 0.0)');
    g.addColorStop(1, 'rgba(150, 110, 160, 0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(-800, -800, W + 1600, H + 1600);
    // crayon specks
    const r = rng(9);
    for (let i = 0; i < 70; i++) {
      const x = -300 + r() * (W + 600), y = -300 + r() * 1000;
      ctx.globalAlpha = 0.25 + 0.5 * r() * (0.6 + 0.4 * Math.sin(Frame.st * 3 + i));
      ctx.fillStyle = PAL.cream;
      ctx.beginPath(); ctx.arc(x, y, 1 + r() * 1.8, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  // moon + far clouds
  withCam(ctx, cam, 0.45, () => {
    paperMoon(ctx, 1640, 170, 92, -0.3 + 0.03 * Math.sin(Frame.st * 0.8));
    const cd = Frame.st * 5;
    torn(ctx, roughen(circlePts(620 + cd, 470, 170, 30, 24), 6, 21, 14), { paper: 'dusk', seed: 21, amp: 4, depth: 0.5, alpha: 0.85 });
    torn(ctx, roughen(circlePts(1640 - cd, 560, 200, 34, 24), 6, 22, 14), { paper: 'lavender', seed: 22, amp: 4, depth: 0.5, alpha: 0.55 });
    torn(ctx, roughen(circlePts(80 + cd * 0.6, 600, 130, 24, 20), 6, 23, 14), { paper: 'lavender', seed: 23, amp: 4, depth: 0.5, alpha: 0.45 });
  });

  // stars
  withCam(ctx, cam, 0.6, () => drawNightStars(ctx, t, finale));

  // hills
  withCam(ctx, cam, 0.8, () => {
    hillLayer(ctx, { y: 800, amp: 70, freq: 0.0022, seed: 31, paper: 'dusk', depth: 0.8 });
    paperHouse(ctx, 1480, 790, 0.9, 7, 1);
    paperHouse(ctx, 1590, 810, 0.7, 8, 0.8);
    paperHouse(ctx, 290, 830, 0.65, 9, 0.9);
  });
  withCam(ctx, cam, 0.9, () => {
    hillLayer(ctx, { y: 880, amp: 60, freq: 0.0028, seed: 33, paper: 'teal', depth: 1 });
    paperTree(ctx, 1260, 890, 1.1, 5);
  });
  withCam(ctx, cam, 1, () => {
    hillLayer(ctx, { y: 950, amp: 40, freq: 0.002, seed: 35, paper: 'hill', depth: 1.3, bump: (x) => -90 * Math.exp(-Math.pow((x - 640) / 260, 2)) });
    drawNightPip(ctx, t, finale);
  });

  if (!finale) drawTitle(ctx, t);
  else drawFinaleText(ctx, t);
}

function drawNightStars(ctx, t, finale) {
  const [a, b] = CUE.starsIn;
  SCN.bgStars.forEach((s, i) => {
    const appear = finale ? 1 : pop(t, lerp(a, b, s.delay), 0.3);
    if (appear <= 0) return;
    paperStar(ctx, s.x, s.y, s.r, { paper: s.paper, rot: s.rot, s: appear, seed: i + 3 });
  });

  // constellation lines
  const drawP = finale ? 1 : prog(t, CUE.enormous, CUE.enormous + 1.1, ease.inOut);
  const morph = finale ? prog(t, CUE.so + 0.1, CUE.so + 1.4, ease.inOut) : 0;
  const hearts = SCN.heartT;
  const pos = [...Q_STARS, Q_DOT].map((q, i) => {
    const h = hearts[i];
    // stagger the morph a little per star, stepped for stop-motion
    const m = ease.inOut(clamp(stepT(morph * 1.25 - i * 0.025, 15)));
    const arc = Math.sin(m * Math.PI) * 60 * (i % 2 ? 1 : -1);
    const asm = finale ? 1 : ease.inOut(clamp(stepT(inv(CUE.enormous - 0.15, CUE.enormous + 0.55, t), 15)));
    const sc = qScatter(i);
    const qx = lerp(sc[0], q[0], asm), qy = lerp(sc[1], q[1], asm);
    return [lerp(qx, h[0], m) + arc * 0.3, lerp(qy, h[1], m) + arc];
  });
  const lineAlpha = finale ? 0.85 : 0.85;
  if (!finale && drawP > 0) {
    dashedPath(ctx, pos.slice(0, Q_STARS.length), { progress: drawP, color: PAL.cream, w: 3.4, dash: 14, gap: 11, alpha: lineAlpha, seed: 5 });
  }
  if (finale) {
    // fading question-mark lines, then the heart outline inks itself on
    const qa = 1 - prog(t, CUE.so, CUE.so + 0.35, ease.lin);
    if (qa > 0) dashedPath(ctx, pos.slice(0, Q_STARS.length), { color: PAL.cream, w: 3.4, dash: 14, gap: 11, alpha: 0.85 * qa, seed: 5 });
    const hp = prog(t, CUE.so + 1.25, CUE.whatMake + 0.9, ease.inOut);
    if (hp > 0) dashedPath(ctx, SCN.heartCurve, { progress: hp, color: PAL.cream, w: 3.6, dash: 14, gap: 11, alpha: 0.9, seed: 9 });
  }

  const titleFlash = finale ? 0 : Math.exp(-Math.max(0, t - CUE.title.life) * 3) * (t >= CUE.title.life ? 1 : 0);
  pos.forEach((p, i) => {
    const isDot = i === pos.length - 1;
    const appear = finale ? 1 : pop(t, lerp(a, b, 0.1 + i * 0.07), 0.3);
    if (appear <= 0) return;
    const grow = finale ? 1 : 1 + 0.25 * prog(t, CUE.enormous + i * 0.08, CUE.enormous + 0.3 + i * 0.08, ease.back);
    const r = (isDot ? 30 : 22) * grow;
    const glow = finale ? 0.55 + 0.3 * morph : 0.2 + 0.45 * drawP + titleFlash * 1.2;
    paperStar(ctx, p[0], p[1], r, { paper: isDot ? 'cream' : 'mustard', s: appear * (1 + titleFlash * 0.25), seed: 50 + i, glow, rot: i * 0.4 });
  });

  if (finale) {
    // the star Pip makes
    const k = inv(CUE.newStar, CUE.newStar + 0.42, t);
    if (k > 0) {
      const from = SCN.finaleHand || [700, 740];
      const to = [1150, 385];
      const e = ease.inOut(stepT(k, 15));
      const x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e) - Math.sin(e * Math.PI) * 180;
      const burst = inv(CUE.newStar + 0.42, CUE.newStar + 1.2, t);
      paperStar(ctx, x, y, 26 + 10 * ease.back(burst), { paper: 'coral', seed: 99, glow: 1 + burst * 1.5, rot: e * 4 });
      if (burst > 0 && burst < 1) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          const d = 40 + 140 * ease.out(burst);
          sparkle(ctx, to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d, 10 * (1 - burst), i + 7, 1 - burst, PAL.mustard);
        }
      }
    }
  }
}

function drawNightPip(ctx, t, finale) {
  if (!finale) {
    const leanBack = prog(t, CUE.enormous, CUE.enormous + 0.4, ease.back) * -0.12;
    const blink = [2.1, 5.2, 8.7].some((b) => t > b && t < b + 0.12);
    const pose = {
      x: 600, y: 858, s: 1.15, sit: true, look: [4, -5], headTilt: -0.12 + leanBack * 0.5, lean: leanBack,
      armL: 1.15, armR: 0.95, blink, mouth: t > CUE.enormous + 0.1 && t < 6.6 ? 'o' : 'smile', seed: 1, wind: 0.3,
    };
    drawPip(ctx, pose);
    // tiny question mark over Pip's head
    const qp = pop(t, CUE.tiny, 0.3);
    if (qp > 0) {
      const wob = Math.sin(Frame.st * 10) * 0.08 * (t > CUE.enormous ? 1 : 0.3);
      const shrink = 1 - prog(t, 6.55, 6.9, ease.inOut);
      ctx.save(); ctx.translate(640, 628); ctx.rotate(0.15 + wob); ctx.scale(qp * shrink, qp * shrink);
      inkQuestion(ctx, 0, 0, 0.95, 1, 8, PAL.cream);
      ctx.restore();
    }
    return;
  }
  // finale: Pip stands, then lifts a paper star up to the sky
  const stand = prog(t, 25.95, 26.3, ease.back);
  const raise = prog(t, CUE.newStar - 0.45, CUE.newStar, ease.back);
  const throwArm = prog(t, CUE.newStar, CUE.newStar + 0.2, ease.out);
  const pose = {
    x: 610, y: stand > 0.5 ? 866 : 858, s: 1.15, sit: stand < 0.5, look: [4, -4], headTilt: -0.15,
    armL: lerp(0.3, 2.7, raise) + throwArm * 0.3, armR: lerp(-0.3, -0.5, raise), mouth: t > CUE.newStar ? 'grin' : 'smile',
    blink: t > 28.4 && t < 28.52, seed: 1, wind: 0.4, legL: 0.1, legR: -0.1,
  };
  const hands = drawPip(ctx, pose);
  SCN.finaleHand = hands.handF;
  if (t > CUE.whatMake - 0.2 && t < CUE.newStar) {
    const k = pop(t, CUE.whatMake - 0.2, 0.3);
    paperStar(ctx, hands.handF[0], hands.handF[1] - 16, 20 * k, { paper: 'coral', seed: 99, glow: 0.6 });
  }
}

function drawTitle(ctx, t) {
  const T = CUE.title;
  if (t < T.What - 0.05) return;
  const fade = 1 - prog(t, 8.9, 9.05, ease.lin);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = fade;
  // subtle dark wash behind the title for legibility
  const g = ctx.createRadialGradient(560, 480, 50, 560, 480, 760);
  g.addColorStop(0, `rgba(12, 14, 34, ${0.35 * prog(t, T.What, T.What + 0.4)})`);
  g.addColorStop(1, 'rgba(12, 14, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const L = SCN.title;
  const x0 = 150;
  drawWord(ctx, L.what, x0, 290, t - T.What, { align: 'left' });
  drawWord(ctx, L.is, x0 + wordWidth(L.what) + 34, 290, t - T.is, { align: 'left' });
  drawWord(ctx, L.the, x0 + wordWidth(L.what) + wordWidth(L.is) + 68, 290, t - T.the, { align: 'left' });
  drawWord(ctx, L.purpose, x0 + 10, 480, t - T.purpose, { align: 'left', stagger: 0.025 });
  drawWord(ctx, L.of, x0 + 40, 650, t - T.of, { align: 'left' });
  drawWord(ctx, L.life, x0 + 40 + wordWidth(L.of) + 40, 650, t - T.life, { align: 'left' });
  ctx.restore();
}

function drawFinaleText(ctx, t) {
  const p1 = inv(CUE.so - 0.05, CUE.so + 0.4, t);
  const p2 = inv(CUE.whatMake - 0.05, CUE.whatMake + 0.75, t);
  if (p1 <= 0) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14 * RS;
  ctx.shadowOffsetY = 3 * RS;
  const size = 112, y = 1012;
  ctx.font = `400 ${size}px 'Caveat Brush'`;
  const parts = ['so... ', 'what will you ', 'make?'];
  const ws = parts.map((s) => ctx.measureText(s).width);
  let x = (W - ws.reduce((a, b) => a + b, 0)) / 2;
  writeText(ctx, parts[0], x, y, { size, progress: p1, color: PAL.cream, font: 'Caveat Brush', weight: 400 });
  x += ws[0];
  writeText(ctx, parts[1], x, y, { size, progress: p2 * 1.5, color: PAL.cream, font: 'Caveat Brush', weight: 400 });
  const mx = x + ws[1];
  writeText(ctx, parts[2], mx, y, { size, progress: p2 * 1.5 - 0.5, color: PAL.mustard, font: 'Caveat Brush', weight: 400 });
  ctx.restore();
  const u = inv(CUE.newStar + 0.3, CUE.newStar + 0.9, t);
  if (u > 0) ink(ctx, [[mx, y + 22], [mx + 90, y + 28], [mx + 200, y + 18], [mx + 250, y + 24]], { w: 7, progress: ease.out(u), color: PAL.coral, seed: 77 });
  SCN.makeWordX = mx;
}

// ---------- scene: books ----------

const BOOKS = [
  { title: 'Philosophy', paper: 'teal', w: 420, h: 84, dx: 0, rot: 0 },
  { title: 'Big Questions', paper: 'coral', w: 380, h: 78, dx: 22, rot: -0.015 },
  { title: 'MEANING', paper: 'night2', w: 400, h: 90, dx: -14, rot: 0.01 },
  { title: 'Why?', paper: 'mustard', w: 330, h: 70, dx: 18, rot: 0.02 },
  { title: 'Vol. 42', paper: 'plum', w: 360, h: 76, dx: -20, rot: -0.02 },
  { title: 'The Answer (maybe)', paper: 'red', w: 430, h: 82, dx: 8, rot: 0.012 },
  { title: 'Life, Explained', paper: 'forest', w: 390, h: 80, dx: -6, rot: -0.01 },
];
const FLOOR_Y = 1000;
const STACK_X = 860;

function stackState(t) {
  // books 0,1 present; the rest slide in underneath one by one (stop-motion)
  const [a, b] = CUE.booksIn;
  const out = [];
  BOOKS.forEach((bk, i) => {
    const tin = i < 2 ? -1 : lerp(a, b, (i - 2) / (BOOKS.length - 2));
    const k = i < 2 ? 1 : clamp(stepT(t - tin, 15) / 0.2);
    out.push({ ...bk, k, tin });
  });
  // order: later books go underneath -> reverse insertion order from the floor
  const order = [...out].reverse();
  let y = FLOOR_Y;
  const placed = [];
  for (const bk of order) {
    if (bk.k <= 0) continue;
    const hh = bk.h * ease.back(bk.k, 1.8);
    const slideX = (1 - ease.outQuint(bk.k)) * -900;
    placed.push({ ...bk, y, x: STACK_X + bk.dx + slideX });
    y -= hh;
  }
  return { placed, top: y };
}

function drawBooks(ctx, t) {
  const { placed, top } = stackState(t);
  const cam = camAt([
    [9.3, { x: 900, y: top + 60, z: 1.12 }],
    [10.7, { x: 900, y: top + 120, z: 1.08 }, ease.inOut],
    [11.05, { x: 900, y: top + 120, z: 1.08 }],
    [11.9, { x: 1060, y: 370, z: 0.86 }, ease.inOut],
    [12.9, { x: 1070, y: 350, z: 0.84 }, ease.lin],
  ], t);
  const camFollow = t < 10.7 ? { ...cam, y: lerp(cam.y, top + 60, 1) } : cam;

  withCam(ctx, camFollow, 0.5, () => {
    // sky paper above, wallpaper below, meeting at a torn edge
    ctx.fillStyle = PAPERS.sky;
    ctx.fillRect(-1000, -1400, W + 2000, 1800);
    torn(ctx, [[-1000, 120], [W + 1000, 90], [W + 1000, 2400], [-1000, 2400]], { paper: 'ochreDots', seed: 81, amp: 6, depth: 1.4 });
    // wallpaper motif
    ctx.save();
    ctx.globalAlpha = 0.18;
    for (let x = -600; x < W + 600; x += 160) for (let y = 220; y < 1600; y += 160) {
      sparkle(ctx, x + ((y / 160) % 2) * 80, y, 12, x + y, 1, PAL.coral);
    }
    ctx.restore();
    // clouds
    const drift = Frame.st * 6;
    torn(ctx, roughen(circlePts(420 + drift, -120, 150, 46, 20), 8, 83, 14), { paper: 'white', seed: 84, amp: 5, depth: 0.8 });
    torn(ctx, roughen(circlePts(1640 - drift, 10, 120, 38, 20), 8, 85, 14), { paper: 'white', seed: 86, amp: 5, depth: 0.8 });
  });

  withCam(ctx, camFollow, 0.75, () => {
    // Flammarion engraving pinned in the sky
    const k = pop(t, CUE.askSky + 0.1, 0.45);
    if (k > 0) {
      ctx.save();
      ctx.translate(1470, 40);
      ctx.rotate(0.05 + (1 - k) * 0.3);
      ctx.scale(k, k);
      const w = 480, h = w * (1356 / 1656);
      cut(ctx, roughen(rectPts(-w / 2 - 18, -h / 2 - 18, w + 36, h + 36), 0.8, 91, 20), { paper: 'cream', depth: 1.6 });
      ctx.globalAlpha = 0.92;
      ctx.drawImage(TEX.flam, -w / 2, -h / 2, w, h);
      ctx.globalAlpha = 1;
      tape(ctx, -w / 2 + 10, -h / 2 - 6, 120, 34, -0.6, 92);
      tape(ctx, w / 2 - 10, -h / 2 - 6, 120, 34, 0.6, 93);
      ctx.restore();
    }
  });

  withCam(ctx, camFollow, 0.85, () => drawStudyDecor(ctx, t));

  withCam(ctx, camFollow, 1, () => {
    // floor / table strip
    torn(ctx, [[-1000, FLOOR_Y - 6], [W + 1000, FLOOR_Y - 14], [W + 1000, FLOOR_Y + 600], [-1000, FLOOR_Y + 600]], { paper: 'kraftDark', seed: 87, amp: 3, depth: 1.2 });
    for (const bk of placed) book(ctx, bk.x, bk.y, bk.w, bk.h, bk.paper, bk.title, strSeed(bk.title) % 1000, bk.rot);

    const asking = prog(t, CUE.askSky - 0.1, CUE.askSky + 0.25, ease.back);
    const reading = 1 - asking;
    const hop = Math.abs(Math.sin(stepT(t, 15) * 9)) * 6 * reading * (t < CUE.booksIn[1] ? 1 : 0);
    const pip = {
      x: STACK_X + 30, y: top - hop, s: 1.05, look: asking > 0.5 ? [5, -6] : [4, 6], headTilt: asking > 0.5 ? -0.25 : 0.12,
      armL: lerp(1.2, 2.9, asking), armR: lerp(1.0, 2.6, asking), mouth: asking > 0.5 ? 'o' : 'flat',
      blink: t > 10.9 && t < 11.02, seed: 1, wind: 0.2, legL: 0.1, legR: -0.1,
    };
    const hands = drawPip(ctx, pip);
    if (reading > 0.05) drawOpenBook(ctx, (hands.handF[0] + hands.handB[0]) / 2 + 6, hands.handF[1] - 8, t, reading);
    drawFlyingPages(ctx, t, STACK_X + 60, top - 120);
    // "hello?" to the sky
    const bp = pop(t, CUE.askSky + 0.15, 0.35);
    if (bp > 0) bubble(ctx, STACK_X + 190, top - 300, 220, 116, [-80, 70], 'hello?', { pop: bp, size: 58, progress: 1, seed: 94, rot: -0.05 });
    const bp2 = pop(t, CUE.askSky + 0.75, 0.3);
    if (bp2 > 0) bubble(ctx, STACK_X - 250, top - 380, 250, 116, [80, 60], 'anyone?', { pop: bp2, size: 54, progress: 1, seed: 95, rot: 0.06 });
  });
}

function drawStudyDecor(ctx, t) {
  // wall clock spinning fast: a long, long search
  ctx.save(); ctx.translate(1480, 560);
  cut(ctx, roughen(circlePts(0, 0, 78, 78, 32), 1, 701, 10), { paper: 'cream', depth: 1.2, shade: true });
  inkLoop(ctx, circlePts(0, 0, 70, 70, 20), { w: 4, seed: 702 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ink(ctx, [[Math.cos(a) * 56, Math.sin(a) * 56], [Math.cos(a) * 64, Math.sin(a) * 64]], { w: 3, seed: 703 + i, perSeg: 2 });
  }
  const ha = stepT(t, 15) * 9, ma = stepT(t, 15) * 34;
  ink(ctx, [[0, 0], [Math.sin(ha) * 34, -Math.cos(ha) * 34]], { w: 6, seed: 720, perSeg: 2 });
  ink(ctx, [[0, 0], [Math.sin(ma) * 52, -Math.cos(ma) * 52]], { w: 4, seed: 721, perSeg: 2, color: PAL.red });
  ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
  ctx.restore();
  // framed doodle
  ctx.save(); ctx.translate(360, 520); ctx.rotate(-0.04);
  cut(ctx, roughen(rectPts(-90, -110, 180, 220), 0.8, 730, 20), { paper: 'brown', depth: 1.3 });
  cut(ctx, rectPts(-72, -92, 144, 184), { paper: 'white', depth: 0 });
  inkQuestion(ctx, 0, 60, 1.2, 1, 731, PAL.teal);
  ctx.restore();
  // potted plant + side pile with a mug
  ctx.save(); ctx.translate(300, FLOOR_Y);
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6;
    ctx.save(); ctx.translate(0, -90); ctx.rotate(a + Math.sin(stepT(t, 15) * 2 + i) * 0.03);
    cut(ctx, [[0, 0], [16, -60], [0, -130], [-16, -60]], { paper: i % 2 ? 'forest' : 'sage', depth: 0.8, smooth: true });
    ctx.restore();
  }
  cut(ctx, roughen([[-60, -100], [60, -100], [44, 0], [-44, 0]], 0.8, 740, 10), { paper: 'coralDots', depth: 1.2, shade: true });
  ctx.restore();
  book(ctx, 1380, FLOOR_Y, 300, 60, 'lavender', 'Ideas', 750, 0.01);
  book(ctx, 1370, FLOOR_Y - 60, 260, 56, 'teal2', 'Wonder', 751, -0.02);
  ctx.save(); ctx.translate(1400, FLOOR_Y - 116);
  cut(ctx, roughen([[-34, -70], [34, -70], [30, 0], [-30, 0]], 0.8, 752, 10), { paper: 'white', depth: 1, shade: true });
  ink(ctx, [[34, -54], [54, -44], [52, -22], [32, -16]], { w: 6, seed: 753 });
  for (let i = 0; i < 2; i++) {
    const ph = stepT(t, 12) * 2 + i;
    ink(ctx, [[-10 + i * 18, -80], [-4 + i * 18 + Math.sin(ph) * 6, -110], [-12 + i * 18 + Math.sin(ph + 1) * 6, -140]], { w: 3, color: '#fff', alpha: 0.7, seed: 754 + i });
  }
  ctx.restore();
}

function drawOpenBook(ctx, x, y, t, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(-0.05);
  cut(ctx, [[-92, -58], [0, -50], [0, 10], [-92, 2]], { paper: 'coral', depth: 1 });
  cut(ctx, [[92, -58], [0, -50], [0, 10], [92, 2]], { paper: 'coral', depth: 1 });
  cut(ctx, [[-84, -60], [0, -46], [0, 4], [-84, -6]], { paper: 'white', depth: 0.3 });
  cut(ctx, [[84, -60], [0, -46], [0, 4], [84, -6]], { paper: 'white', depth: 0.3 });
  for (let i = 0; i < 4; i++) {
    ink(ctx, [[-72, -44 + i * 11], [-12, -36 + i * 11]], { w: 1.8, alpha: 0.45, seed: 200 + i, boil: 0.4 });
    ink(ctx, [[12, -36 + i * 11], [72, -44 + i * 11]], { w: 1.8, alpha: 0.45, seed: 210 + i, boil: 0.4 });
  }
  // flipping page
  const ph = (stepT(t, 15) * 3.2) % 1;
  const sx = Math.cos(ph * Math.PI);
  ctx.save();
  ctx.scale(sx, 1);
  cut(ctx, [[0, -46], [84, -60], [84, -6], [0, 4]], { paper: 'cream', depth: 0.5 });
  ctx.restore();
  ctx.restore();
}

function drawFlyingPages(ctx, t, x0, y0) {
  for (let i = 0; i < 4; i++) {
    const t0 = 9.8 + i * 0.35;
    const u = (t - t0) / 1.6;
    if (u <= 0 || u > 1) continue;
    const q = stepT(u, 15 / 1.6);
    const x = x0 + q * (380 + i * 90), y = y0 - q * (420 + i * 60) + Math.sin(q * 8 + i) * 20;
    const flap = Math.sin(stepT(t, 15) * 22 + i) * 0.9;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4 + i * 0.2);
    ctx.save(); ctx.rotate(-flap * 0.6); cut(ctx, [[0, 0], [-34, -16], [-30, 10]], { paper: 'white', depth: 0.6 }); ctx.restore();
    ctx.save(); ctx.rotate(flap * 0.6); cut(ctx, [[0, 0], [34, -16], [30, 10]], { paper: 'cream', depth: 0.6 }); ctx.restore();
    ctx.restore();
  }
}

// ---------- scene: space mailbox ----------

const CARD = { w: 256, h: 144 };

function spaceLayout(t) {
  const bob = Math.sin(stepT(t, 15) * 1.6) * 8;
  const box = [1080, 640 + bob];
  const pipIn = prog(t, CUE.universe - 0.2, CUE.universe + 0.9, ease.out);
  const pip = [lerp(250, 760, pipIn), 700 + Math.sin(stepT(t, 15) * 2.1) * 10 - (1 - pipIn) * 60];
  return { box, pip };
}

function drawSpace(ctx, t) {
  const L = spaceLayout(t);
  const zp = inv(CUE.zoomCard[0], CUE.zoomCard[1], t);
  const cardPos = cardWorld(t, L);
  const zoomEase = ease.inOut(zp);
  const base = camAt([[12.7, { x: 900, y: 580, z: 1.22 }], [16.3, { x: 930, y: 570, z: 1.32 }, ease.lin]], t);
  const target = { x: cardPos[0], y: cardPos[1], z: W / CARD.w };
  const cam = zp > 0 ? lerpCam(base, target, zoomEase) : base;

  withCam(ctx, cam, 1, () => {
    ctx.fillStyle = PAPERS.night2;
    ctx.fillRect(-600, -600, W + 1200, H + 1200);
    const r = rng(12);
    for (let i = 0; i < 90; i++) {
      const x = -300 + r() * (W + 600), y = -300 + r() * (H + 600);
      ctx.globalAlpha = 0.3 + 0.5 * r();
      ctx.fillStyle = PAL.cream;
      ctx.beginPath(); ctx.arc(x, y, 1 + r() * 2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) sparkle(ctx, 150 + i * 260 + (i % 2) * 60, 120 + (i * 137) % 380, 9, i * 3 + 1, 0.8);
    planet(ctx, 1560, 240, 88, 'mustardDots', 14, 'coral');
    planet(ctx, 250, 880, 60, 'red', 15);
    planet(ctx, 420, 180, 34, 'sage', 16);
    // comet
    const cx = 1900 - ((t - 12.5) * 260) % 2600, cy = 80 + ((t - 12.5) * 60) % 400;
    ink(ctx, [[cx, cy], [cx + 90, cy - 20], [cx + 180, cy - 34]], { w: 5, color: PAL.cream, alpha: 0.6, seed: 17, taper: [1, 0.1] });
    paperStar(ctx, cx, cy, 12, { paper: 'cream', seed: 18 });

    const lid = prog(t, CUE.noNote + 0.02, CUE.noNote + 0.25, ease.back);
    const flagDown = t > CUE.noNote + 0.9;
    ctx.save();
    ctx.translate(L.box[0], L.box[1]);
    ctx.rotate(0.04 * Math.sin(stepT(t, 15) * 1.3));
    mailbox(ctx, 0, 0, 1, lid, !flagDown);
    ctx.restore();

    // Pip floats in, reaches into the mailbox... nothing. Just a moth.
    const reach = prog(t, CUE.noNote + 0.05, CUE.noNote + 0.3, ease.back) * (1 - prog(t, 14.6, 14.9, ease.inOut));
    const peek = prog(t, CUE.noNote, CUE.noNote + 0.3, ease.inOut) * (1 - prog(t, 15.1, 15.35, ease.inOut));
    const cardUp = prog(t, 15.95, 16.25, ease.back);
    const smile = t > CUE.point + 0.12;
    const ws = stepT(t, 15);
    const pip = {
      x: L.pip[0] + peek * 30, y: L.pip[1], s: 1.25, lean: 0.08 * Math.sin(ws * 1.7) + peek * 0.18,
      look: peek > 0.5 ? [7, 2] : smile ? [2, -1] : [0, 1],
      armL: lerp(lerp(0.5 + 0.15 * Math.sin(ws * 2.4), 1.75, reach), 2.5, cardUp), armR: -0.5 + Math.sin(ws * 3) * 0.25,
      legL: 0.3 + 0.28 * Math.sin(ws * 2.2), legR: -0.1 + 0.28 * Math.sin(ws * 2.2 + 1.3),
      mouth: smile ? 'grin' : t > CUE.chirp - 0.3 ? 'wobble' : peek > 0.5 ? 'o' : 'smile',
      blink: [15.45, 15.75].some((bt) => t > bt && t < bt + 0.1), seed: 1, wind: 0.8, headTilt: t > 15.2 && !smile ? 0.12 : 0,
    };
    const hands = drawPip(ctx, pip);
    SCN.spaceHand = hands.handF;
    SCN.spacePocket = pipToWorld({ ...PIP_DEFAULT, ...pip }, 18, -54);
    drawMoth(ctx, t, [L.box[0] - 66, L.box[1] - 70]);
    // Pip's own blank card, from his pocket
    if (t > 15.95) drawHeldCard(ctx, t, cardPos, cardUp);
    // chirp marks
    if (t > CUE.chirp && t < CUE.point + 0.2) {
      const k = Math.floor((t - CUE.chirp) * 6) % 2;
      if (k === 0) {
        const n = Math.floor((t - CUE.chirp) * 3);
        writeText(ctx, 'chirp', L.box[0] + 120 + (n % 2) * 90, L.box[1] - 230 - (n % 2) * 40, { size: 50, color: PAL.cream, rot: -0.2 + (n % 2) * 0.3, font: 'Patrick Hand', weight: 400 });
      }
    }
  });
}

function cardWorld(t, L) {
  const hand = SCN.spaceHand || [L.pip[0] + 50, L.pip[1] - 90];
  const pocket = SCN.spacePocket || hand;
  const up = prog(t, 15.95, 16.25, ease.out);
  const lift = prog(t, CUE.point + 0.45, CUE.zoomCard[0] + 0.25, ease.inOut);
  const held = [hand[0] + 80, hand[1] - 105];
  const base = [lerp(pocket[0], held[0], up), lerp(pocket[1], held[1], up)];
  return [lerp(base[0], 930, lift * 0.6), lerp(base[1], 420, lift)];
}

function drawMoth(ctx, t, from) {
  const u = inv(CUE.noNote + 0.15, CUE.noNote + 1.6, t);
  if (u <= 0 || u >= 1) return;
  const q = stepT(u, 15 / 1.45);
  const x = from[0] - q * 160 + Math.sin(q * 14) * 40, y = from[1] - q * 420 + Math.sin(q * 9) * 30;
  const flap = Math.abs(Math.sin(stepT(t, 15) * 20));
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3 + Math.sin(q * 10) * 0.3); ctx.scale(1.3, 1.3);
  ctx.save(); ctx.scale(1, 0.35 + flap * 0.65);
  cut(ctx, [[0, 0], [-26, -20], [-22, 10]], { paper: 'cream', depth: 0.5 });
  cut(ctx, [[0, 0], [26, -20], [22, 10]], { paper: 'cream', depth: 0.5 });
  ctx.restore();
  ink(ctx, [[0, -8], [0, 10]], { w: 4, seed: 801, perSeg: 2 });
  ink(ctx, [[0, -8], [-6, -18]], { w: 1.5, seed: 802, perSeg: 2 });
  ink(ctx, [[0, -8], [6, -18]], { w: 1.5, seed: 803, perSeg: 2 });
  ctx.restore();
}

function drawHeldCard(ctx, t, pos, up) {
  const lift = prog(t, CUE.point + 0.45, CUE.zoomCard[0] + 0.25, ease.inOut);
  const sc = lerp(0.18, 0.62, up) * lerp(1, 1 / 0.62, lift);
  ctx.save();
  ctx.translate(pos[0], pos[1]);
  ctx.rotate(lerp(-0.12, 0, lift) + (1 - up) * 0.5);
  ctx.scale(sc, sc);
  noteCard(ctx, 0, 0, CARD.w, CARD.h, 0, 5, 1.2, 'whiteSheet');
  ctx.restore();
  // warm glow: the blank page is the point
  if (lift > 0) {
    const g = ctx.createRadialGradient(pos[0], pos[1], 20, pos[0], pos[1], 260);
    g.addColorStop(0, `rgba(255, 240, 200, ${0.3 * lift})`);
    g.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(pos[0] - 300, pos[1] - 300, 600, 600);
  }
}

// ---------- scene: the page (find -> make -> vignettes) ----------

function drawPage(ctx, t) {
  const drift = camAt([[17.3, { x: 960, y: 540, z: 1.0 }], [21.2, { x: 960, y: 540, z: 1.02 }, ease.lin], [25.5, { x: 960, y: 548, z: 1.045 }, ease.lin]], t);
  const [sx, sy] = shake(t, [CUE.make, CUE.kind, CUE.garden, CUE.people], 4, 0.2);
  drift.x += sx; drift.y += sy;
  withCam(ctx, drift, 1, () => {
    ctx.fillStyle = PAPERS.whiteSheet;
    ctx.fillRect(-300, -300, W + 600, H + 600);
    drawPageText(ctx, t);
    drawConfetti(ctx, t);
    drawVignettes(ctx, t);
  });
}

function drawPageText(ctx, t) {
  const rg = prog(t, CUE.regroup[0], CUE.regroup[1], ease.inOut);
  ctx.save();
  // group transform: centered big -> small header at top
  ctx.translate(lerp(0, W / 2 - W / 2 * 0.62, rg), lerp(0, -140, rg));
  ctx.scale(lerp(1, 0.62, rg), lerp(1, 0.62, rg));
  const y1 = 400;
  const lead = "purpose isn't something you";
  ctx.font = "700 104px 'Caveat'";
  const w1 = ctx.measureText(lead).width;
  const x1 = (W - (w1 + 30 + 200)) / 2;
  writeText(ctx, lead, x1, y1, { size: 104, progress: inv(CUE.find, CUE.find + 1.0, t) });
  const fx = x1 + w1 + 30;
  writeText(ctx, 'find.', fx, y1, { size: 104, progress: inv(CUE.findWord - 0.05, CUE.findWord + 0.3, t) });
  drawSearch(ctx, t, fx + 90, y1 - 30);
  scribbleOut(ctx, fx - 6, fx + 190, y1 - 30, prog(t, CUE.strike, CUE.strike + 0.35, ease.inOut), 4);
  // arrow down to MAKE
  const ap = prog(t, CUE.makeLead, CUE.makeLead + 0.35, ease.out);
  if (ap > 0) ink(ctx, [[fx + 90, y1 + 30], [fx + 60, y1 + 110], [fx - 40, y1 + 170]], { w: 6, progress: ap, seed: 301, color: PAL.red });
  if (ap > 0.9) ink(ctx, [[fx - 10, y1 + 140], [fx - 44, y1 + 172], [fx - 4, y1 + 186]], { w: 6, seed: 302, color: PAL.red, perSeg: 4 });
  // MAKE in ransom letters
  const mx = fx - 520;
  drawWord(ctx, SCN.make, mx, 700, t - CUE.make, { align: 'left', stagger: 0.035 });
  ctx.restore();

  // Pip pops up with a giant pencil (before the regroup)
  const up = prog(t, CUE.makeLead - 0.1, CUE.makeLead + 0.25, ease.back) * (1 - rg);
  if (up > 0.01) {
    const y = lerp(1300, 1010, up);
    const hands = drawPip(ctx, { x: 1560, y, s: 1.35, flip: true, look: [6, -3], armL: 1.9, armR: 0.6, mouth: 'grin', seed: 1, wind: 0.3 });
    pencil(ctx, hands.handF[0] - 4, hands.handF[1] + 6, 0.8, -1.95 + Math.sin(stepT(t, 15) * 18) * 0.1);
  }
}

// magnifying glass hunting across the page, settling on "find"
function drawSearch(ctx, t, fx, fy) {
  const a = CUE.find + 0.05, b = CUE.strike + 0.1;
  const p = inv(a, b, t);
  if (p <= 0 || t > CUE.strike + 0.55) return;
  const out = prog(t, CUE.strike + 0.1, CUE.strike + 0.5, ease.in);
  const q = stepT(p, 15 / (b - a));
  const wander = [760 + Math.sin(q * 7.5) * 520, 700 + Math.sin(q * 11 + 1) * 170];
  const settle = ease.inOut(clamp((q - 0.6) / 0.35));
  const x = lerp(wander[0], fx, settle) + out * 900, y = lerp(wander[1], fy + 20, settle) + out * 300;
  magnifier(ctx, x, y, 1.1, -0.2 + Math.sin(q * 9) * 0.15);
}

function drawConfetti(ctx, t) {
  const d = t - CUE.make;
  if (d < 0 || d > 1.6) return;
  const q = stepT(d, 15);
  const shapes = ['mustard', 'coral', 'teal2', 'pink', 'sky', 'red', 'sage', 'lavender'];
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 3 + 1) * TAU;
    const sp = 380 + hash(i * 3 + 2) * 520;
    const x = 1000 + Math.cos(a) * sp * q, y = 600 + Math.sin(a) * sp * q + 420 * q * q;
    const s = (1 - clamp((q - 1.1) / 0.5)) * (10 + hash(i) * 14);
    if (s <= 0) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(q * 6 + i);
    const kind = i % 3;
    if (kind === 0) cut(ctx, starPts(0, 0, s, s * 0.45), { paper: shapes[i % 8], depth: 0.6 });
    else if (kind === 1) cut(ctx, heartPts(0, 0, s / 16), { paper: shapes[i % 8], depth: 0.6 });
    else cut(ctx, rectPts(-s, -s * 0.5, s * 2, s), { paper: shapes[i % 8], depth: 0.6 });
    ctx.restore();
  }
}

function drawVignettes(ctx, t) {
  const cards = [
    { t0: CUE.kind, x: 420, y: 680, rot: -0.07, cap: 'a kindness', seed: 3, inner: innerKindness },
    { t0: CUE.garden, x: 960, y: 700, rot: 0.045, cap: 'a garden', seed: 4, inner: innerGarden },
    { t0: CUE.people, x: 1500, y: 675, rot: -0.035, cap: 'people you hold close', capSize: 40, seed: 5, inner: innerPeople },
  ];
  for (const c of cards) {
    const d = t - c.t0 + 0.18; // land exactly on the word
    if (d < 0) continue;
    const q = stepT(d, 15);
    const k = clamp(q / 0.22);
    const s = lerp(1.45, 1, ease.back(k, 2.4));
    const y = c.y - (1 - ease.out(k)) * 260;
    ctx.save();
    ctx.globalAlpha = clamp(q / 0.06);
    polaroid(ctx, c.x, y, 440, 520, c.rot + (1 - k) * 0.3, c.cap, (g, w, h) => c.inner(g, w, h, t - c.t0), {
      s, seed: c.seed, capProgress: inv(0.25, 0.8, d), capSize: c.capSize,
    });
    ctx.restore();
  }
}

function innerKindness(ctx, w, h, lt) {
  ctx.fillStyle = PAPERS.sky; ctx.fillRect(0, 0, w, h);
  // rain
  for (let i = 0; i < 26; i++) {
    const x = (hash(i) * w * 1.2 + stepT(lt, 15) * 60) % (w + 40) - 20;
    const y = (hash(i + 50) * h + stepT(lt, 15) * 520) % (h + 60) - 30;
    ink(ctx, [[x, y], [x - 6, y + 22]], { w: 2.4, color: '#fff', alpha: 0.75, seed: i, perSeg: 2, boil: 0.3 });
  }
  torn(ctx, [[-20, h - 60], [w + 20, h - 70], [w + 20, h + 20], [-20, h + 20]], { paper: 'sage', seed: 401, amp: 3, depth: 0.8 });
  drawPip(ctx, { x: w * 0.7, y: h - 40, s: 0.95, flip: true, coat: 'teal2', hat: 'pink', pom: 'mustard', hatStyle: 'bow', look: [-4, -2], armL: 0.2, armR: -0.2, seed: 2, mouth: lt > 0.6 ? 'grin' : 'smile' });
  const hands = drawPip(ctx, { x: w * 0.3, y: h - 40, s: 1.0, look: [5, 0], armL: 2.6, armR: 0.3, seed: 1, mouth: 'smile' });
  umbrella(ctx, hands.handF[0] + 70, hands.handF[1] - 88, 0.95, 0.72);
  const hp = pop(lt, 0.55, 0.35);
  if (hp > 0) paperHeart(ctx, w * 0.18, 60 - (lt - 0.55) * 8, 2.2 * hp, "red", 0.8, 402);
}

function innerGarden(ctx, w, h, lt) {
  ctx.fillStyle = PAPERS.cream; ctx.fillRect(0, 0, w, h);
  // sun (engraving) on a mustard disc
  ctx.save(); ctx.translate(w - 80, 80); ctx.rotate(stepT(lt, 15) * 0.4);
  cut(ctx, roughen(circlePts(0, 0, 62, 62, 28), 1.5, 501, 8), { paper: 'mustard', depth: 0.7 });
  ctx.drawImage(TEX.sun, -58, -58, 116, 116);
  ctx.restore();
  torn(ctx, [[-20, h - 80], [w + 20, h - 90], [w + 20, h + 20], [-20, h + 20]], { paper: 'kraftDark', seed: 502, amp: 4, depth: 0.8 });
  const g1 = clamp(stepT(lt, 15) / 1.0);
  flower(ctx, w * 0.42, h - 84, g1, 503, 'coral');
  flower(ctx, w * 0.2, h - 84, clamp(g1 * 1.2 - 0.35) * 0.8, 504, 'lavender');
  flower(ctx, w * 0.66, h - 84, clamp(g1 * 1.3 - 0.5), 505, 'pink');
  // watering can
  ctx.save(); ctx.translate(w * 0.78, h - 190); ctx.rotate(-0.5 - 0.08 * Math.sin(stepT(lt, 15) * 6));
  cut(ctx, roughen(rectPts(-40, -30, 80, 60), 0.8, 506, 10), { paper: 'teal2', depth: 0.8, shade: true });
  cut(ctx, [[-40, -10], [-100, -40], [-104, -30], [-40, 4]], { paper: 'teal2', depth: 0.6 });
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const u = ((stepT(lt, 15) * 2.4 + i / 5) % 1);
    ink(ctx, [[w * 0.62 - u * 30, h - 250 + u * 150], [w * 0.62 - u * 30 - 3, h - 238 + u * 150]], { w: 3, color: '#6fa8c9', seed: 520 + i, perSeg: 2 });
  }
}

function innerPeople(ctx, w, h, lt) {
  ctx.fillStyle = PAPERS.pink; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) sparkle(ctx, 30 + i * 70, 40 + (i % 2) * 30, 8, 600 + i, 0.6, PAL.white);
  torn(ctx, [[-20, h - 50], [w + 20, h - 58], [w + 20, h + 20], [-20, h + 20]], { paper: 'coral', seed: 601, amp: 3, depth: 0.8 });
  const sway = Math.sin(stepT(lt, 15) * 5) * 0.06;
  const hug = prog(lt, 0.05, 0.4, ease.back);
  drawPip(ctx, { x: w * 0.2, y: h - 30, s: 0.92, coat: 'lavender', hat: 'mustard', hatStyle: 'tuft', lean: sway + 0.1, armL: lerp(0.2, 1.9, hug), armR: 1.4, look: [4, 0], seed: 3, blink: true, mouth: 'smile' });
  drawPip(ctx, { x: w * 0.8, y: h - 30, s: 0.92, flip: true, coat: 'teal2', hat: 'pink', pom: 'mustard', hatStyle: 'bow', lean: -sway - 0.1, armL: lerp(0.2, 1.9, hug), armR: 1.4, look: [-4, 0], seed: 2, blink: true, mouth: 'smile' });
  drawPip(ctx, { x: w * 0.5, y: h - 24, s: 1.0, lean: sway * 0.5, armL: lerp(0.3, 1.7, hug), armR: lerp(-0.3, -1.7, hug), look: [0, 0], seed: 1, blink: lt > 0.3, mouth: 'grin' });
  const hp = pop(lt, 0.45, 0.35);
  if (hp > 0) {
    const y = 90 - Math.max(0, lt - 0.45) * 20;
    paperHeart(ctx, w * 0.5, y, 2.6 * hp, 'red', 0.8, 602);
  }
}

// ---------- composition ----------

function initScenes() {
  SCN.bufA = buffer();
  SCN.bufB = buffer();
  SCN.bgStars = nightBgStars();
  SCN.heartT = heartTargets();
  SCN.heartCurve = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    SCN.heartCurve.push([1150 + 16 * Math.pow(Math.sin(a), 3) * 17, 390 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 17]);
  }
  SCN.title = {
    what: buildWord('WHAT', 100, 96), is: buildWord('IS', 200, 96), the: buildWord('THE', 300, 96),
    purpose: buildWord('PURPOSE', 400, 132), of: buildWord('OF', 500, 104), life: buildWord('LIFE', 600, 118),
  };
  SCN.make = buildWord('MAKE!', 700, 190);
}

function drawComposition(ctx, t) {
  const night = (c) => drawNight(c, t, false);
  if (t < CUE.rip1[1]) {
    ripReveal(ctx, drawCover, night, inv(CUE.rip1[0], CUE.rip1[1], t), 3);
  } else if (t < CUE.rip2[0]) {
    night(ctx);
  } else if (t < CUE.rip2[1]) {
    ripReveal(ctx, night, (c) => drawBooks(c, t), inv(CUE.rip2[0], CUE.rip2[1], t), 8);
  } else if (t < CUE.slide3[1]) {
    const p = inv(CUE.slide3[0], CUE.slide3[1], t);
    slideOver(ctx, (c) => drawBooks(c, t), (c) => drawSpace(c, t), stepT(p, 30));
  } else if (t < CUE.zoomCard[1]) {
    drawSpace(ctx, t);
    // hand-off to the page: crossfade the magnified card into the real sheet
    const f = inv(CUE.zoomCard[1] - 0.18, CUE.zoomCard[1], t);
    if (f > 0) { ctx.save(); ctx.globalAlpha = f; drawPage(ctx, t); ctx.restore(); }
  } else if (t < CUE.rip4[0]) {
    drawPage(ctx, t);
  } else if (t < CUE.rip4[1]) {
    ripReveal(ctx, (c) => drawPage(c, t), (c) => drawNight(c, t, true), inv(CUE.rip4[0], CUE.rip4[1], t), 13);
  } else {
    drawNight(ctx, t, true);
  }
  const fo = inv(CUE.fadeOut[0], CUE.fadeOut[1], t);
  if (fo > 0) {
    ctx.save();
    ctx.setTransform(RS, 0, 0, RS, 0, 0);
    ctx.fillStyle = `rgba(14, 10, 8, ${ease.inOut(fo)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
