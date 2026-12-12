// Schematic (blueprint-look) test style: technical drawing of a skate blade with dimension lines, callouts and a title block.
'use strict';

PROTO.fonts.push("400 40px 'Special Elite'");
const LINE = 'rgba(235,245,255,0.95)', DIM = 'rgba(190,220,255,0.75)', HOT = '#ffd34d';

function L(ctx, pts, w = 3, color = LINE, dash) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
}
function label(ctx, s, x, y, size = 30, color = DIM, align = 'center') {
  ctx.font = `400 ${size}px 'Special Elite'`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
}
// horizontal dimension with ticks, extension lines and centred text
function dimH(ctx, x1, x2, y, text) {
  L(ctx, [[x1, y], [x2, y]], 2, DIM);
  [x1, x2].forEach((x) => { L(ctx, [[x - 9, y + 9], [x + 9, y - 9]], 2, DIM); L(ctx, [[x, y - 24], [x, y + 24]], 1.5, DIM); });
  ctx.fillStyle = '#123f78'; ctx.fillRect((x1 + x2) / 2 - 90, y - 22, 180, 44);
  label(ctx, text, (x1 + x2) / 2, y + 10);
}
function skate(ctx, ox, oy, k) {
  const m = (x, y) => [ox + x * k, oy + y * k];
  ctx.save(); ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath();
  const pt = (f, x, y) => { const p = m(x, y); f.call(ctx, p[0], p[1]); };
  const q = (a, b, c, d) => { const p = m(a, b), r = m(c, d); ctx.quadraticCurveTo(p[0], p[1], r[0], r[1]); };
  pt(ctx.moveTo, -140, 0); pt(ctx.lineTo, 130, 0); q(178, 0, 170, -40); q(160, -84, 60, -96); pt(ctx.lineTo, -30, -150);
  pt(ctx.lineTo, -50, -300); pt(ctx.lineTo, -160, -300); pt(ctx.lineTo, -152, -120); q(-165, -30, -140, 0);
  ctx.stroke();
  // holders + blade
  ctx.beginPath(); pt(ctx.moveTo, -125, 0); pt(ctx.lineTo, -110, 30); pt(ctx.lineTo, 95, 30); pt(ctx.lineTo, 115, 0); ctx.stroke();
  ctx.beginPath(); pt(ctx.moveTo, -165, 30); pt(ctx.lineTo, 175, 30); q(205, 30, 200, 4); pt(ctx.lineTo, 186, 4); q(188, 42, 160, 44); pt(ctx.lineTo, -150, 44); q(-168, 44, -165, 30); ctx.stroke();
  ctx.restore();
  // hidden lines: foot inside the boot
  L(ctx, [m(-130, -20), m(90, -20), m(110, -60), m(-20, -110), m(-60, -280)], 2, DIM, [12, 10]);
  // laces
  for (let i = 0; i < 4; i++) L(ctx, [m(-40 - i * 4, -140 - i * 38), m(-130, -140 - i * 38)], 2, DIM);
}

PROTO.draw = (ctx, t) => {
  const bg = ctx.createRadialGradient(540, 900, 100, 540, 900, 1300);
  bg.addColorStop(0, '#1a5296'); bg.addColorStop(1, '#0c2f5e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x <= W; x += 30) { ctx.fillStyle = x % 150 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 1.5, H); }
  for (let y = 0; y <= H; y += 30) { ctx.fillStyle = y % 150 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.12)'; ctx.fillRect(0, y, W, 1.5); }
  L(ctx, [[40, 40], [1040, 40], [1040, 1880], [40, 1880], [40, 40]], 3, DIM);
  // header
  label(ctx, 'FIG. 01', 80, 120, 30, DIM, 'left');
  ctx.font = "400 120px 'Bebas Neue'"; ctx.fillStyle = LINE; ctx.textAlign = 'left'; ctx.fillText('WHY IS ICE', 80, 250);
  ctx.fillStyle = HOT; ctx.fillText('SLIPPERY?', 80, 360);
  L(ctx, [[80, 390], [620, 390]], 3, DIM);
  // main drawing
  const ox = 520, oy = 1000, k = 1.75;
  skate(ctx, ox, oy, k);
  // ice surface with section hatching
  const iy = oy + 44 * k;
  L(ctx, [[90, iy], [990, iy]], 4);
  ctx.save(); ctx.beginPath(); ctx.rect(90, iy, 900, 70); ctx.clip();
  for (let x = 60; x < 1000; x += 22) L(ctx, [[x, iy + 70], [x + 70, iy]], 1.5, DIM);
  ctx.restore();
  label(ctx, 'ICE', 120, iy + 115, 30, DIM, 'left');
  dimH(ctx, ox - 165 * k, ox + 200 * k, iy + 170, '≈ 300 mm');
  // load arrow
  const lx = ox - 60 * k;
  L(ctx, [[lx, 470], [lx, 640]], 5, HOT); L(ctx, [[lx - 22, 610], [lx, 646], [lx + 22, 610]], 5, HOT);
  label(ctx, 'LOAD: BODY WEIGHT', lx + 40, 520, 34, HOT, 'left');
  // detail bubble: blade cross-section
  const dx = 820, dy = 1420, r = 140;
  L(ctx, [[ox + 60 * k, iy], [dx - r * 0.8, dy - r * 0.6]], 2, DIM, [10, 8]);
  ctx.save(); ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.fillStyle = '#0f3a70'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(dx - 40, dy - 170); ctx.lineTo(dx - 40, dy + 20); ctx.quadraticCurveTo(dx, dy - 10, dx + 40, dy + 20); ctx.lineTo(dx + 40, dy - 170); ctx.stroke();
  L(ctx, [[dx - r, dy + 24], [dx + r, dy + 24]], 4);
  for (let x = dx - r - 40; x < dx + r; x += 20) L(ctx, [[x, dy + 120], [x + 96, dy + 24]], 1.5, DIM);
  ctx.restore();
  L(ctx, [[dx, dy - r], [dx, dy - r]], 1);
  ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.stroke();
  label(ctx, 'DETAIL A — BLADE EDGE', dx - 20, dy + r + 44, 24, DIM);
  L(ctx, [[dx - 40, dy - 60], [dx - 110, dy - 60]], 2, DIM); L(ctx, [[dx + 40, dy - 60], [dx + 110, dy - 60]], 2, DIM);
  label(ctx, '◄ ~4 mm ►', dx, dy - 72, 24, DIM);
  // notes
  label(ctx, 'NOTE 1: MYTH — PRESSURE', 80, 1400, 26, DIM, 'left');
  label(ctx, '        MELTS THE ICE.', 80, 1440, 26, DIM, 'left');
  label(ctx, 'NOTE 2: TO BE TESTED.', 80, 1500, 26, DIM, 'left');
  // title block + caption
  L(ctx, [[60, 1640], [1020, 1640], [1020, 1860], [60, 1860], [60, 1640]], 3, LINE);
  L(ctx, [[720, 1640], [720, 1860]], 2, DIM);
  ctx.font = "400 76px 'Bebas Neue'"; ctx.textAlign = 'left';
  ctx.fillStyle = LINE; ctx.fillText('YOUR WEIGHT', 100, 1730); ctx.fillStyle = HOT; ctx.fillText('SQUEEZES…', 100, 1810);
  label(ctx, 'SHEET 01 / 06', 870, 1720, 26); label(ctx, 'SCALE 1:2', 870, 1770, 26); label(ctx, 'REV. A', 870, 1820, 26);
};
