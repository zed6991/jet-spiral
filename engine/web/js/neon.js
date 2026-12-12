// Neon / synthwave test style: glowing line art over a reflective grid floor.
'use strict';

const CYAN = '#38f6ff', PINK = '#ff3df2', VIOLET = '#9b5cff';

// glowing stroke: wide soft pass, then a bright core
function glow(ctx, color, width, drawPath) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
  [[width * 5, 0.10, 40], [width * 2.2, 0.35, 18], [width, 1, 6]].forEach(([w, a, b]) => {
    ctx.strokeStyle = color; ctx.globalAlpha = a; ctx.lineWidth = w; ctx.shadowColor = color; ctx.shadowBlur = b;
    ctx.beginPath(); drawPath(); ctx.stroke();
  });
  ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.85; ctx.lineWidth = width * 0.35; ctx.shadowBlur = 0; ctx.beginPath(); drawPath(); ctx.stroke();
  ctx.restore();
}
function glowText(ctx, s, x, y, font, color) {
  ctx.save(); ctx.font = font; ctx.textAlign = 'center'; ctx.globalCompositeOperation = 'lighter';
  [[40, 0.5], [16, 0.8]].forEach(([b, a]) => { ctx.shadowColor = color; ctx.shadowBlur = b; ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.strokeText(s, x, y); });
  ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeText(s, x, y);
  ctx.restore();
}
function skatePath(ctx, x, y, k) {
  const m = (px, py) => ctx.moveTo(x + px * k, y + py * k), l = (px, py) => ctx.lineTo(x + px * k, y + py * k);
  const q = (a, b, c, d) => ctx.quadraticCurveTo(x + a * k, y + b * k, x + c * k, y + d * k);
  m(-140, 0); l(130, 0); q(178, 0, 170, -40); q(160, -84, 60, -96); l(-30, -150); l(-50, -300); l(-160, -300); l(-152, -120); q(-165, -30, -140, 0);
  m(-110, 0); l(-110, 30); m(100, 0); l(100, 30); m(-160, 32); l(170, 32); q(205, 30, 200, 0);
  for (let i = 0; i < 4; i++) { m(-40 - i * 4, -140 - i * 38); l(-130, -140 - i * 38); }
}
function flake(ctx, cx, cy, r) {
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, ca = Math.cos(a), sa = Math.sin(a), P = (d, o) => [cx + ca * d - sa * o, cy + sa * d + ca * o];
    let p = P(0, 0); ctx.moveTo(p[0], p[1]); p = P(r, 0); ctx.lineTo(p[0], p[1]);
    [0.42, 0.7].forEach((d) => { const b = P(r * d, 0), e1 = P(r * (d + 0.18), r * 0.16), e2 = P(r * (d + 0.18), -r * 0.16);
      ctx.moveTo(e1[0], e1[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(e2[0], e2[1]); });
  }
  for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + TAU / 12, p = [cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3]; i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
}

PROTO.draw = (ctx, t) => {
  const HZ = 1230;
  const sky = ctx.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#05021a'); sky.addColorStop(0.7, '#1b0840'); sky.addColorStop(1, '#3a0b55');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HZ);
  const fl = ctx.createLinearGradient(0, HZ, 0, H); fl.addColorStop(0, '#22063a'); fl.addColorStop(1, '#05021a');
  ctx.fillStyle = fl; ctx.fillRect(0, HZ, W, H - HZ);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + hash(i * 7) * 0.6})`; ctx.fillRect(hash(i) * W, hash(i * 3 + 1) * HZ * 0.8, 2.5, 2.5); }
  // mountains on the horizon
  glow(ctx, VIOLET, 3, () => { ctx.moveTo(0, HZ - 40); [[120, HZ - 160], [230, HZ - 70], [360, HZ - 230], [470, HZ - 90], [600, HZ - 190], [720, HZ - 60], [860, HZ - 210], [980, HZ - 90], [1080, HZ - 140]].forEach(([x, y]) => ctx.lineTo(x, y)); });
  glow(ctx, PINK, 3, () => { ctx.moveTo(0, HZ); ctx.lineTo(W, HZ); });
  // perspective grid floor (the ice)
  ctx.save(); ctx.beginPath(); ctx.rect(0, HZ, W, H - HZ); ctx.clip();
  glow(ctx, CYAN, 1.6, () => {
    for (let i = -14; i <= 14; i++) { ctx.moveTo(540 + i * 22, HZ); ctx.lineTo(540 + i * 260, H); }
    for (let k = 1; k < 14; k++) { const y = HZ + Math.pow(k / 13, 2.2) * (H - HZ); ctx.moveTo(0, y); ctx.lineTo(W, y); }
  });
  ctx.restore();
  // big crystal + molecules on its nodes
  glow(ctx, CYAN, 5, () => flake(ctx, 540, 840, 250));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.fillStyle = PINK; ctx.shadowColor = PINK; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(540 + Math.cos(a) * 250, 840 + Math.sin(a) * 250, 14, 0, TAU); ctx.fill(); }
  ctx.restore();
  // skate gliding on the grid, with speed lines and a reflection
  glow(ctx, PINK, 5, () => skatePath(ctx, 600, 1490, 0.8));
  glow(ctx, CYAN, 3, () => { [[1430, 300], [1470, 220], [1395, 240]].forEach(([y, len], i) => { ctx.moveTo(420 - i * 30, y); ctx.lineTo(420 - i * 30 - len, y); }); });
  glow(ctx, '#fff', 4, () => { ctx.moveTo(490, 1522); ctx.lineTo(780, 1522); });
  const sc = ctx.createLinearGradient(0, 1650, 0, H); sc.addColorStop(0, 'rgba(5,2,26,0)'); sc.addColorStop(0.35, 'rgba(5,2,26,0.85)'); sc.addColorStop(1, 'rgba(5,2,26,0.95)');
  ctx.fillStyle = sc; ctx.fillRect(0, 1650, W, H - 1650);
  // title + caption
  glowText(ctx, 'ICE', 540, 380, "400 250px 'Archivo Black'", CYAN);
  glowText(ctx, 'WHY IS IT SLIPPERY?', 540, 500, "400 84px 'Bebas Neue'", PINK);
  ctx.font = "400 72px 'Bebas Neue'"; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.shadowColor = CYAN; ctx.shadowBlur = 20; ctx.fillText('YOUR WEIGHT', 440, 1790);
  ctx.fillStyle = '#ffe14d'; ctx.shadowColor = '#ffb800'; ctx.fillText('SQUEEZES', 700, 1790); ctx.shadowBlur = 0;
};
