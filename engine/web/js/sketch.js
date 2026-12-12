// Sketchbook test style: marker drawings on graph paper, highlighter, sticky note, hand lettering.
'use strict';

PROTO.fonts.push("400 60px 'Caveat Brush'", "400 60px 'Patrick Hand'", "700 60px 'Caveat'");
const INK = '#1d1f2b';

// Catmull-Rom through pts, densely sampled, with marker wobble; drawn twice slightly offset like a real pen
function marker(ctx, pts, { closed = false, w = 7, color = INK, seed = 1, wob = 3 } = {}) {
  const src = closed ? [...pts, pts[0], pts[1], pts[2]] : [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < src.length - 2; i++) {
    const [p0, p1, p2, p3] = [src[i - 1], src[i], src[i + 1], src[i + 2]];
    for (let s = 0; s < 1; s += 0.08) {
      const s2 = s * s, s3 = s2 * s, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = pass ? w * 0.55 : w; ctx.globalAlpha = pass ? 0.5 : 0.95;
    ctx.beginPath();
    out.forEach(([x, y], i) => { const n = i * 0.15 + pass * 9, X = x + noise1(n, seed) * wob, Y = y + noise1(n, seed + 5) * wob; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.stroke();
  }
  ctx.restore();
}
function arrow(ctx, x1, y1, x2, y2, color, seed) {
  marker(ctx, [[x1, y1], [(x1 + x2) / 2 + 14, (y1 + y2) / 2], [x2, y2]], { color, seed, w: 8 });
  const a = Math.atan2(y2 - y1, x2 - x1);
  marker(ctx, [[x2 - Math.cos(a - 0.5) * 40, y2 - Math.sin(a - 0.5) * 40], [x2, y2], [x2 - Math.cos(a + 0.5) * 40, y2 - Math.sin(a + 0.5) * 40]], { color, seed: seed + 2, w: 8, wob: 1 });
}
function highlight(ctx, x, y, w, h, color) {
  ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = color; ctx.globalCompositeOperation = 'multiply';
  ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + h); ctx.lineTo(x + 8, y + h + 4); ctx.fill(); ctx.restore();
}

PROTO.draw = (ctx, t) => {
  ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(70,130,200,0.16)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(230,80,80,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(92, 0); ctx.lineTo(92, H); ctx.stroke();
  // title
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = "400 118px 'Caveat Brush'";
  ctx.fillText('Why is ice', 140, 290);
  highlight(ctx, 132, 330, 520, 96, '#ffe24a');
  ctx.fillText('slippery??', 140, 410);
  // the skate
  const k = 1.25, ox = 470, oy = 1130, S = (pts) => pts.map(([x, y]) => [ox + x * k, oy + y * k]);
  marker(ctx, S([[-140, 0], [130, 0], [172, -36], [100, -92], [-30, -150], [-50, -300], [-160, -300], [-152, -120], [-150, -30]]), { closed: true, w: 9, seed: 11 });
  marker(ctx, S([[-110, 0], [-110, 32]]), { w: 8, seed: 3 }); marker(ctx, S([[100, 0], [100, 32]]), { w: 8, seed: 5 });
  marker(ctx, S([[-170, 34], [60, 34], [180, 32], [205, 6]]), { w: 9, seed: 6, color: '#555a70' });
  for (let i = 0; i < 4; i++) marker(ctx, S([[-40 - i * 4, -136 - i * 38], [-130, -138 - i * 38]]), { w: 5, seed: 20 + i, wob: 2 });
  // ice: blue hatching under the blade
  marker(ctx, [[110, 1186], [400, 1180], [700, 1192], [990, 1182]], { w: 8, seed: 30, color: '#2f7fd8' });
  for (let x = 140; x < 980; x += 46) marker(ctx, [[x, 1210], [x - 34, 1262]], { w: 4, seed: x, color: '#6aa9ec', wob: 1.5 });
  // weight arrow + label
  arrow(ctx, 470, 640, 470, 760, '#e8483b', 40);
  ctx.fillStyle = '#e8483b'; ctx.font = "700 64px 'Caveat'"; ctx.textAlign = 'center'; ctx.fillText('your weight', 470, 610);
  // crossed-out myth
  ctx.save(); ctx.translate(800, 1350); ctx.rotate(-0.06);
  ctx.fillStyle = INK; ctx.font = "400 76px 'Caveat Brush'"; ctx.fillText('it melts?', 0, 0);
  marker(ctx, [[-150, -24], [-40, -30], [60, -18], [150, -28]], { w: 10, seed: 50, color: '#e8483b' });
  ctx.fillStyle = '#e8483b'; ctx.font = "400 64px 'Caveat Brush'"; ctx.fillText('NOPE.', 40, 82);
  ctx.restore();
  // zoom circle with molecules
  marker(ctx, Array.from({ length: 10 }, (_, i) => [300 + Math.cos(i * TAU / 10) * 150, 1480 + Math.sin(i * TAU / 10) * 150]), { closed: true, w: 7, seed: 60 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x = 200 + c * 52 + (r % 2) * 26, y = 1400 + r * 50;
    if (Math.hypot(x - 300, y - 1480) < 120) marker(ctx, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * TAU / 6) * 17, y + Math.sin(i * TAU / 6) * 17]), { closed: true, w: 4, seed: r * 9 + c, color: '#2f7fd8', wob: 1.2 });
  }
  marker(ctx, [[400, 1360], [440, 1230]], { w: 5, seed: 70, color: '#888' });
  // sticky note
  ctx.save(); ctx.translate(820, 640); ctx.rotate(0.07);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-140, -120, 290, 260);
  ctx.fillStyle = '#ffe873'; ctx.fillRect(-150, -130, 290, 260);
  ctx.fillStyle = INK; ctx.font = "400 46px 'Patrick Hand'"; ctx.textAlign = 'center';
  ['MYTH #1', 'pressure', 'melting'].forEach((s, i) => ctx.fillText(s, -5, -50 + i * 64));
  ctx.restore();
  // doodles
  [[180, 820], [960, 1000]].forEach(([x, y], i) => marker(ctx, Array.from({ length: 10 }, (_, j) => [x + Math.cos(j * TAU / 10 - TAU / 4) * (j % 2 ? 14 : 34), y + Math.sin(j * TAU / 10 - TAU / 4) * (j % 2 ? 14 : 34)]), { closed: true, w: 4, seed: 80 + i, wob: 1 }));
  // caption: hand-lettered with a highlighted active word
  ctx.textAlign = 'left'; ctx.font = "400 86px 'Caveat Brush'";
  const a = 'Your weight ', b = 'squeezes...', wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, x0 = 540 - (wa + wb) / 2;
  highlight(ctx, x0 + wa - 8, 1712, wb + 16, 80, '#7ee0a3');
  ctx.fillStyle = INK; ctx.fillText(a + b, x0, 1780);
};
