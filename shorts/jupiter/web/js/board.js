// Evidence-board props: pins, red string, exhibits, typed slips, rubber stamps, sticky notes.
'use strict';

function pushPin(ctx, x, y, color = '#d8342c', s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20, 10, 5, 0.35)';
  ctx.beginPath(); ctx.ellipse(7, 9, 13, 9, 0.4, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(-4, -5, 1, 0, 0, 14);
  g.addColorStop(0, '#fff5ee');
  g.addColorStop(0.25, color);
  g.addColorStop(1, shade(color, -0.45));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-4, -5, 4, 2.5, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(clamp(k < 0 ? c * (1 + k) : c + (255 - c) * k, 0, 255));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

// Red yarn between two pins, sagging slightly; progress draws it from a to b.
function redString(ctx, a, b, progress = 1, sag = 40, seed = 1) {
  if (progress <= 0) return;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
  const pts = [];
  const n = 40;
  const m = Math.max(1, Math.round(n * clamp(progress)));
  for (let i = 0; i <= m; i++) {
    const u = i / n;
    const x = (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mid[0] + u * u * b[0];
    const y = (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * mid[1] + u * u * b[1];
    pts.push([x, y]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // shadow on the cork
  ctx.strokeStyle = 'rgba(20, 8, 4, 0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + 5, y + 9) : ctx.moveTo(x + 5, y + 9)));
  ctx.stroke();
  ctx.strokeStyle = '#b3171a';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 140, 130, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x - 0.8, y - 1) : ctx.moveTo(x - 0.8, y - 1)));
  ctx.stroke();
  ctx.restore();
  return pts[pts.length - 1];
}

// Photo "exhibit" with white border, pin and evidence tag
function exhibitPhoto(ctx, x, y, w, rot, img, caption, tag, k = 1, opts = {}) {
  if (k <= 0) return;
  const h = w + 70;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.25);
  ctx.scale(lerp(1.35, 1, k), lerp(1.35, 1, k));
  ctx.globalAlpha *= clamp(k * 3);
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.5, strSeed(caption), 20), { paper: 'white', depth: 1.5 });
  const pw = w - 32;
  ctx.save();
  ctx.beginPath(); ctx.rect(-pw / 2, -h / 2 + 16, pw, pw); ctx.clip();
  const sc = pw / Math.min(img.width, img.height);
  ctx.drawImage(img, -img.width * sc / 2, -h / 2 + 16 + pw / 2 - img.height * sc / 2, img.width * sc, img.height * sc);
  const g = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 + pw);
  g.addColorStop(0, 'rgba(255, 245, 225, 0.12)'); g.addColorStop(1, 'rgba(40, 20, 0, 0.18)');
  ctx.fillStyle = g; ctx.fillRect(-pw / 2, -h / 2 + 16, pw, pw);
  ctx.restore();
  writeText(ctx, caption, 0, h / 2 - 20, { size: opts.capSize ?? 40, align: 'center', font: 'Caveat', weight: 700, boil: 0.5 });
  if (tag) evidenceTag(ctx, w / 2 - 60, -h / 2 + 50, tag, 0.12);
  pushPin(ctx, 0, -h / 2 + 8, opts.pin || '#d8342c');
  ctx.restore();
}

function evidenceTag(ctx, x, y, letter, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  cut(ctx, [[-44, -26], [44, -26], [58, 0], [44, 26], [-44, 26]], { paper: 'yellow', depth: 0.8 });
  ctx.fillStyle = PAL.ink;
  ctx.font = "400 22px 'Archivo Black'";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`EXHIBIT ${letter}`, 4, 1);
  ctx.beginPath(); ctx.arc(46, 0, 5, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  ctx.restore();
}

// Typewriter text: characters appear one by one (no boil - it's typed)
function typed(ctx, text, x, y, size, progress = 1, opts = {}) {
  const n = Math.floor(text.length * clamp(progress) + 1e-6);
  if (n <= 0) return;
  ctx.save();
  ctx.font = `400 ${size}px '${opts.font || 'Special Elite'}'`;
  ctx.fillStyle = opts.color || 'rgba(30, 26, 24, 0.9)';
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = 'alphabetic';
  const shown = text.slice(0, n);
  if (opts.align === 'center') {
    // keep centring stable while typing
    const full = ctx.measureText(text).width;
    ctx.textAlign = 'left';
    ctx.fillText(shown, x - full / 2, y);
  } else ctx.fillText(shown, x, y);
  ctx.restore();
}

// Rubber stamp, grungy, slams in at t0
const STAMP_CACHE = new Map();
function stampCanvas(text, size, color, border) {
  const key = text + size + color + border;
  if (STAMP_CACHE.has(key)) return STAMP_CACHE.get(key);
  const probe = makeCanvas(4, 4).getContext('2d');
  probe.font = `400 ${size}px 'Archivo Black'`;
  const tw = probe.measureText(text).width;
  const w = tw + size * 0.9, h = size * 1.55;
  const c = makeCanvas(Math.ceil(w * RS), Math.ceil(h * RS));
  const g = c.getContext('2d');
  g.scale(RS, RS);
  g.strokeStyle = color; g.fillStyle = color;
  if (border) {
    g.lineWidth = size * 0.09;
    const r = size * 0.18, bx = size * 0.12, by = size * 0.12, bw = w - bx * 2, bh = h - by * 2;
    g.beginPath(); g.roundRect(bx, by, bw, bh, r); g.stroke();
  }
  g.font = `400 ${size}px 'Archivo Black'`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + size * 0.04);
  // ink grunge: knock out speckles and a dry streak
  g.globalCompositeOperation = 'destination-out';
  const r = rng(strSeed(text));
  for (let i = 0; i < (w * h) / 55; i++) {
    g.globalAlpha = 0.25 + r() * 0.6;
    g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, TAU); g.fill();
  }
  g.globalAlpha = 0.35;
  g.fillRect(0, h * (0.2 + r() * 0.5), w, size * 0.06);
  const card = { c, w, h };
  STAMP_CACHE.set(key, card);
  return card;
}

function stamp(ctx, text, x, y, rot, size, t, t0, opts = {}) {
  const d = t - t0;
  if (d < 0) return;
  const st = stepT(d, 30);
  const k = clamp(st / 0.1);
  const sc = lerp(1.9, 1, ease.out(k));
  const card = stampCanvas(text, size, opts.color || 'rgba(200, 30, 28, 0.88)', opts.border !== false);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
  ctx.globalAlpha *= clamp(st / 0.04) * (opts.alpha ?? 1);
  ctx.globalCompositeOperation = opts.comp || 'multiply';
  ctx.drawImage(card.c, -card.w / 2, -card.h / 2, card.w, card.h);
  ctx.restore();
}

function stickyNote(ctx, x, y, w, rot, paper, lines, k = 1, opts = {}) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.3);
  ctx.scale(lerp(1.3, 1, k), lerp(1.3, 1, k));
  // curled bottom corner via shadow offset
  cut(ctx, roughen([[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2 - 10], [w / 2 - 14, w / 2], [-w / 2, w / 2]], 0.4, 3, 20), { paper, depth: 1.2, shade: true });
  const size = opts.size ?? 64;
  lines.forEach((ln, i) => {
    writeText(ctx, ln, 0, -((lines.length - 1) * size * 0.95) / 2 + i * size * 0.95 + size * 0.3, {
      size, align: 'center', font: opts.font || 'Caveat', weight: 700, color: opts.color || PAL.ink, progress: opts.progress ?? 1, boil: 0.6,
    });
  });
  if (opts.pin !== false) pushPin(ctx, 0, -w / 2 + 18, opts.pinColor || '#2d6fd1', 0.9);
  ctx.restore();
}

// A SWIFT-style payment slip; lines: [{text, size, bold}]
function paymentSlip(ctx, x, y, w, h, rot, lines, progress = 1, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, opts.seed ?? 5, 20), { paper: opts.paper || 'slip', depth: opts.depth ?? 1 });
  // header band
  ctx.fillStyle = 'rgba(40, 70, 110, 0.85)';
  ctx.fillRect(-w / 2, -h / 2, w, h * 0.16);
  ctx.fillStyle = '#f3efe4';
  ctx.font = `400 ${h * 0.085}px 'Archivo Black'`;
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.header || 'SWIFT  MT103', -w / 2 + 18, -h / 2 + h * 0.085);
  // ruled fields
  ctx.strokeStyle = 'rgba(40, 70, 110, 0.25)';
  ctx.lineWidth = 1.2;
  const rows = lines.length;
  const top = -h / 2 + h * 0.24;
  const rowH = (h * 0.72) / rows;
  for (let i = 0; i < rows; i++) {
    ctx.beginPath(); ctx.moveTo(-w / 2 + 14, top + (i + 1) * rowH - 8); ctx.lineTo(w / 2 - 14, top + (i + 1) * rowH - 8); ctx.stroke();
  }
  const total = lines.reduce((a, l) => a + l.text.length, 0);
  let used = 0;
  lines.forEach((l, i) => {
    const p = clamp((progress * total - used) / l.text.length);
    typed(ctx, l.text, -w / 2 + 22, top + (i + 1) * rowH - 16, l.size || h * 0.075, p);
    used += l.text.length;
  });
  ctx.restore();
}

// Hand-drawn marker ellipse around something
function markerCircle(ctx, cx, cy, rx, ry, progress, seed = 3, color = '#c81e1e', w = 7) {
  if (progress <= 0) return;
  const pts = [];
  const turns = 1.12;
  for (let i = 0; i <= 40; i++) {
    const a = -2.2 + (i / 40) * TAU * turns;
    const wob = 1 + 0.05 * noise1(i * 0.5, seed);
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  ink(ctx, pts, { w, color, progress, seed, perSeg: 4, taper: [0.4, 0.3], boil: 0.6 });
}

function printerDrawing(ctx, w, h, t, t0) {
  // background
  ctx.fillStyle = PAPERS.slipBlue; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.58;
  // paper tray + jammed page
  const jam = clamp((t - t0) / 0.5);
  cut(ctx, rectPts(cx - 120, cy - 120, 240, 60), { paper: 'white', depth: 0.6 });
  // body
  cut(ctx, roughen(rectPts(cx - 170, cy - 70, 340, 140), 0.6, 21, 20), { paper: 'metal', depth: 1.2, shade: true });
  cut(ctx, rectPts(cx - 170, cy + 40, 340, 30), { paper: 'black', depth: 0.3 });
  // LCD
  const blink = Math.floor(t * 4) % 2 === 0 && t > t0;
  cut(ctx, rectPts(cx + 40, cy - 45, 110, 40), { paper: blink ? 'red' : 'black', depth: 0 });
  if (t > t0) {
    ctx.fillStyle = blink ? '#fff' : '#ff5a4f';
    ctx.font = "400 22px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ERROR', cx + 95, cy - 24);
  }
  // crumpled page stuck in the output slot
  if (jam > 0) {
    ctx.save(); ctx.translate(cx - 40, cy + 55); ctx.scale(jam, jam);
    cut(ctx, roughen([[-70, 0], [60, -6], [80, 40], [30, 70], [-60, 60], [-90, 30]], 7, 22, 10), { paper: 'white', depth: 0.8, shade: true });
    ink(ctx, [[-50, 20], [-10, 40], [30, 16]], { w: 2, alpha: 0.35, seed: 23 });
    ink(ctx, [[-30, 50], [10, 30], [50, 50]], { w: 2, alpha: 0.35, seed: 24 });
    ctx.restore();
  }
  // malware bug sticker
  const bk = pop(t, t0, 0.3);
  if (bk > 0) {
    ctx.save(); ctx.translate(cx - 110, cy - 140); ctx.scale(bk, bk); ctx.rotate(-0.2);
    cut(ctx, circlePts(0, 0, 44, 44, 24), { paper: 'black', depth: 1 });
    ctx.fillStyle = '#7cff6b';
    ctx.beginPath(); ctx.ellipse(0, 6, 16, 20, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -16, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7cff6b'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(sgn * 14, -2 + i * 10); ctx.lineTo(sgn * 28, -8 + i * 13); ctx.stroke();
    }
    ctx.restore();
  }
}

function jupiterSign(ctx, x, y, rot, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.3);
  ctx.scale(lerp(1.35, 1, k), lerp(1.35, 1, k));
  const w = 560, h = 170;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 31, 20), { paper: 'signGreen', depth: 1.6, shade: true });
  ctx.strokeStyle = '#f3f3ee'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 14); ctx.stroke();
  ctx.fillStyle = '#f7f7f2';
  ctx.font = "400 92px 'Bebas Neue'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('JUPITER ST.', 0, 8);
  ctx.font = "400 22px 'Archivo Black'";
  ctx.fillText('MAKATI CITY', 0, -h / 2 + 34);
  pushPin(ctx, -w / 2 + 34, -h / 2 + 30, '#e8c21a', 0.9);
  pushPin(ctx, w / 2 - 34, -h / 2 + 30, '#e8c21a', 0.9);
  ctx.restore();
}

function manilaFolder(ctx, x, y, w, h, rot, k, t, stampT) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.2);
  ctx.translate(0, (1 - ease.out(k)) * 300);
  cut(ctx, [[-w / 2, -h / 2 - 50], [-w / 2 + 240, -h / 2 - 50], [-w / 2 + 280, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { paper: 'manilaDark', depth: 1.8 });
  cut(ctx, roughen(rectPts(-w / 2, -h / 2 + 10, w, h - 10), 0.5, 41, 20), { paper: 'manila', depth: 0.6, shade: true });
  typed(ctx, 'CASE FILE  No. 2016-0204', -w / 2 + 26, -h / 2 - 16, 28, 1);
  ctx.fillStyle = 'rgba(30,26,24,0.85)';
  ctx.font = "400 58px 'Archivo Black'";
  ctx.fillText('BANGLADESH', -w / 2 + 40, -h / 2 + 110);
  ctx.fillText('BANK HEIST', -w / 2 + 40, -h / 2 + 178);
  typed(ctx, 'Dhaka  ·  SWIFT network  ·  USD', -w / 2 + 42, -h / 2 + 230, 28, 1);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(30,26,24,0.18)';
    ctx.fillRect(-w / 2 + 42, -h / 2 + 270 + i * 34, w * (0.7 - (i % 2) * 0.15), 14);
  }
  stamp(ctx, 'FEB 04 2016', w / 2 - 190, h / 2 - 90, -0.12, 58, t, stampT);
  ctx.restore();
}
