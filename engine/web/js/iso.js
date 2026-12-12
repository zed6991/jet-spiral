// Isometric diorama test style: a floating snow island with an ice rink, a skater and a molecule zoom bubble.
'use strict';

const ISO = { s: 92, cx: 540, cy: 1060 };
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
const P = (x, y, z) => [ISO.cx + (x - y) * C30 * ISO.s, ISO.cy + (x + y) * S30 * ISO.s - z * ISO.s];

function poly(ctx, pts, fill, stroke) {
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
// box with visible top, +x (right) and +y (left) faces
function box(ctx, x0, y0, z0, dx, dy, dz, top, left, right) {
  const x1 = x0 + dx, y1 = y0 + dy, z1 = z0 + dz;
  poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], right);
  poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], left);
  poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
}
function pine(ctx, x, y, h) {
  const [bx, by] = P(x, y, 0.3), s = ISO.s;
  ctx.fillStyle = 'rgba(70,60,120,0.18)'; ctx.beginPath(); ctx.ellipse(bx + 10, by + 4, 0.5 * s, 0.25 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a5a6e'; ctx.fillRect(bx - 7, by - 0.4 * s, 14, 0.4 * s);
  for (let i = 0; i < 3; i++) {
    const yb = by - 0.3 * s - i * h * 0.26 * s, w = (0.55 - i * 0.12) * s, th = h * 0.42 * s;
    ctx.fillStyle = '#3f8f86'; ctx.beginPath(); ctx.moveTo(bx - w, yb); ctx.lineTo(bx, yb - th); ctx.lineTo(bx, yb); ctx.fill();
    ctx.fillStyle = '#2f7570'; ctx.beginPath(); ctx.moveTo(bx + w, yb); ctx.lineTo(bx, yb - th); ctx.lineTo(bx, yb); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx - w * 0.35, yb - th * 0.65); ctx.lineTo(bx, yb - th); ctx.lineTo(bx + w * 0.35, yb - th * 0.65);
    ctx.quadraticCurveTo(bx, yb - th * 0.55, bx - w * 0.35, yb - th * 0.65); ctx.fill();
  }
}
function skater(ctx, x, y, z) {
  const [bx, by] = P(x, y, z);
  ctx.save(); ctx.translate(bx, by);
  ctx.fillStyle = 'rgba(40,60,130,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 30, 0, 0, TAU); ctx.fill();
  ctx.lineCap = 'round';
  // legs + skates
  ctx.strokeStyle = '#2b3a67'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(-14, -120); ctx.lineTo(-30, -18); ctx.moveTo(16, -120); ctx.lineTo(34, -26); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b3a67'; ctx.lineWidth = 4;
  [[-30, -12], [36, -20]].forEach(([fx, fy]) => { ctx.beginPath(); ctx.roundRect(fx - 22, fy - 18, 44, 22, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#9aa7c7'; ctx.beginPath(); ctx.moveTo(fx - 26, fy + 10); ctx.lineTo(fx + 28, fy + 10); ctx.stroke(); ctx.strokeStyle = '#2b3a67'; });
  // body
  ctx.fillStyle = '#ff7a59'; ctx.beginPath(); ctx.roundRect(-48, -250, 96, 145, 44); ctx.fill();
  ctx.fillStyle = '#e8603f'; ctx.beginPath(); ctx.roundRect(4, -250, 44, 145, [0, 44, 44, 0]); ctx.fill();
  // arms out for balance
  ctx.strokeStyle = '#ff7a59'; ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(-40, -215); ctx.lineTo(-108, -168); ctx.moveTo(40, -215); ctx.lineTo(112, -236); ctx.stroke();
  ctx.fillStyle = '#ffd9c2'; ctx.beginPath(); ctx.arc(-110, -166, 14, 0, TAU); ctx.arc(116, -238, 14, 0, TAU); ctx.fill();
  // scarf
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.roundRect(-46, -256, 92, 26, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, -240); ctx.quadraticCurveTo(-90, -230, -120, -262); ctx.lineTo(-104, -276); ctx.quadraticCurveTo(-74, -252, -24, -256); ctx.fill();
  // head + beanie
  ctx.fillStyle = '#ffd9c2'; ctx.beginPath(); ctx.arc(0, -300, 46, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2b3a67'; ctx.beginPath(); ctx.arc(-14, -298, 5, 0, TAU); ctx.arc(16, -298, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff9b8a'; ctx.beginPath(); ctx.arc(-26, -284, 7, 0, TAU); ctx.arc(28, -284, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4b6bd8'; ctx.beginPath(); ctx.arc(0, -312, 48, Math.PI, 0); ctx.fill(); ctx.fillRect(-50, -318, 100, 16);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -364, 14, 0, TAU); ctx.fill();
  ctx.restore();
}
function molecules(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = '#eaf6ff'; ctx.fill(); ctx.clip();
  const step = 54;
  for (let row = 0; row < 9; row++) for (let col = -1; col < 9; col++) {
    const loose = row < 2, j = loose ? 1 : 0.12;
    const x = cx - r + col * step + (row % 2) * step / 2 + (hash(row * 31 + col) - 0.5) * 22 * j;
    const y = cy - r * 0.55 + row * step * 0.86 + (hash(row * 17 + col * 3) - 0.5) * 22 * j;
    const g = ctx.createRadialGradient(x - 7, y - 7, 2, x, y, 20);
    g.addColorStop(0, loose ? '#bfe9ff' : '#9fd2ff'); g.addColorStop(1, loose ? '#5fb8ef' : '#3c7fd9');
    ctx.fillStyle = g; ctx.globalAlpha = loose ? 0.85 : 1; ctx.beginPath(); ctx.arc(x, y, 19, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(cx - r, cy - r, 2 * r, r * 0.42);
  ctx.restore();
  ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#2b3a67'; ctx.font = "800 30px 'Inter'"; ctx.textAlign = 'center';
  ctx.beginPath(); ctx.roundRect(cx - 120, cy + r - 22, 240, 48, 24); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText('ZOOM ×10⁹', cx, cy + r + 13);
}

PROTO.draw = (ctx, t) => {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffd7c4'); bg.addColorStop(0.55, '#e7d3f7'); bg.addColorStop(1, '#c8dafc');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  [[160, 560, 70], [250, 540, 90], [880, 640, 60], [960, 620, 80]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
  // island: earth, snow, rink
  ctx.fillStyle = 'rgba(80,60,140,0.16)'; ctx.beginPath(); ctx.ellipse(540, 1560, 360, 46, 0, 0, TAU); ctx.fill();
  box(ctx, -3, -3, -1.5, 6, 6, 1.5, '#b78f8f', '#8f6b86', '#76577a');
  box(ctx, -3, -3, 0, 6, 6, 0.3, '#ffffff', '#d9e3f6', '#bccbec');
  box(ctx, -2.1, -2.1, 0.3, 4.2, 4.2, 0.14, '#a6e1ff', '#74c3ee', '#5aaee0');
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  [[-1.6, 1.2, 1.4, -0.6], [-1.2, 1.7, 1.6, 0.2]].forEach(([a, b, c, d]) => { const p = P(a, b, 0.44), q = P(c, d, 0.44), m = P(0, 0, 0.44);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(m[0], m[1] + 60, q[0], q[1]); ctx.stroke(); });
  ctx.restore();
  pine(ctx, -2.6, -2.5, 1.3); pine(ctx, 2.55, -2.6, 1.6); pine(ctx, -2.6, 0.8, 1.1); pine(ctx, -2.5, 2.5, 1.5);
  skater(ctx, 0.5, 0.4, 0.44);
  // zoom bubble pointing at the ice under the skate
  const tip = P(0.9, 0.6, 0.44);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.setLineDash([2, 14]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tip[0] + 20, tip[1] - 10); ctx.lineTo(815, 790); ctx.stroke(); ctx.setLineDash([]);
  molecules(ctx, 830, 640, 175);
  // title
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = "400 112px 'Archivo Black'"; ctx.fillStyle = '#2b3a67';
  ctx.fillText('WHY IS ICE', 540, 270); ctx.fillStyle = '#4b6bd8'; ctx.fillText('SLIPPERY?', 540, 390);
  // caption
  ctx.font = "400 54px 'Archivo Black'";
  const cap = ['YOUR WEIGHT', 'SQUEEZES…'];
  ctx.fillStyle = '#2b3a67'; ctx.beginPath(); ctx.roundRect(110, 1690, 860, 110, 55); ctx.fill();
  ctx.textAlign = 'left'; const w0 = ctx.measureText(cap[0] + ' ').width, x0 = 540 - (w0 + ctx.measureText(cap[1]).width) / 2;
  ctx.fillStyle = '#fff'; ctx.fillText(cap[0] + ' ', x0, 1768); ctx.fillStyle = '#ffd23f'; ctx.fillText(cap[1], x0 + w0, 1768);
};
