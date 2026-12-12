// Ledger test style: institutional research note. Ivory paper, black type, hairline rules, one orange accent,
// numbered exhibits; charts draw on, numbers count up, panels slide in on springs. No real firm names or marks.
'use strict';

PROTO.fonts.push("400 60px 'DM Serif Display'");
const INKL = '#111111', GREY = '#6b6b6b', RULE = '#cfcac0', PAPERL = '#f6f3ec', ACCENT = '#ff5a1f';
const ML = 80, MR = W - 80;

function txt(ctx, s, x, y, { size = 32, weight = 600, color = INKL, align = 'left', font = 'Inter', track = 0, alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${weight} ${size}px '${font}'`; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.letterSpacing = `${track}px`; ctx.fillText(s, x, y); ctx.restore();
}
function hair(ctx, x1, y1, x2, y2, color = RULE, w = 2, k = 1) {
  if (k <= 0) return;
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, k), lerp(y1, y2, k)); ctx.stroke();
}
// text that rises out of a mask line on a spring
function rise(ctx, t, t0, s, x, y, o) {
  const a = spring(t, t0, 2.4, 0.8); if (a <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, y - (o.size || 32) * 1.1, W, (o.size || 32) * 1.45); ctx.clip();
  txt(ctx, s, x, y + (1 - a) * (o.size || 32) * 1.2, o); ctx.restore();
}
const fmt = (v, d) => v.toFixed(d).replace('-', '−');

// ---------------------------------------------------------------- page chrome

function chrome(ctx, t, page, label) {
  ctx.fillStyle = PAPERL; ctx.fillRect(0, 0, W, H);
  hair(ctx, ML, 128, MR, 128, INKL, 3, prog(t, 0, 0.5, ease.out));
  txt(ctx, 'PHYSICS RESEARCH', ML, 104, { size: 24, weight: 800, track: 4 });
  txt(ctx, '31 OCT 2026', MR, 104, { size: 24, weight: 300, align: 'right', track: 2, color: GREY });
  txt(ctx, `Ice & Friction  |  Note 01  |  ${label}`, ML, 176, { size: 26, weight: 300, color: GREY });
  hair(ctx, ML, 1830, MR, 1830, RULE, 2);
  txt(ctx, 'Source: illustrative figures for explanation. Not investment advice.', ML, 1872, { size: 20, weight: 300, color: GREY });
  txt(ctx, `${page} / 3`, MR, 1872, { size: 20, weight: 600, align: 'right' });
}
function exhibit(ctx, t, t0, n, title, y) {
  rise(ctx, t, t0, `EXHIBIT ${n}`, ML, y, { size: 22, weight: 800, track: 3, color: ACCENT });
  rise(ctx, t, t0 + 0.06, title, ML, y + 44, { size: 32, weight: 600 });
  hair(ctx, ML, y + 72, MR, y + 72, INKL, 2, prog(t, t0, t0 + 0.6, ease.inOut));
}

// ---------------------------------------------------------------- scenes

function cover(ctx, t) {
  chrome(ctx, t, 1, 'Summary');
  ctx.fillStyle = ACCENT; const sq = spring(t, 0.05, 3, 0.7); ctx.fillRect(ML, 268 - 24 * sq, 24 * sq, 24 * sq);
  rise(ctx, t, 0.1, 'Why is ice', ML - 6, 420, { size: 150, weight: 800, track: -5 });
  rise(ctx, t, 0.2, 'slippery?', ML - 6, 570, { size: 150, weight: 800, track: -5 });
  rise(ctx, t, 0.45, 'Key takeaway: the textbook answer', ML, 680, { size: 40, weight: 300, color: GREY });
  rise(ctx, t, 0.52, 'does not survive the maths.', ML, 732, { size: 40, weight: 300, color: GREY });

  exhibit(ctx, t, 0.35, 1, 'Ice friction vs. temperature', 860);
  const x0 = ML + 70, x1 = MR - 10, y0 = 1010, y1 = 1530;            // plot box
  const X = (c) => lerp(x0, x1, (c + 30) / 30), Y = (mu) => lerp(y1, y0, mu / 0.06);
  for (let k = 0; k <= 3; k++) { const mu = k * 0.02, y = Y(mu); hair(ctx, x0, y, x1, y, k ? '#e3ded3' : INKL, k ? 1.5 : 2.5, prog(t, 0.4 + k * 0.05, 1.0, ease.inOut));
    txt(ctx, mu.toFixed(2), x0 - 14, y + 8, { size: 22, weight: 300, color: GREY, align: 'right', alpha: prog(t, 0.5, 0.8) }); }
  [-30, -20, -10, 0].forEach((c, i) => txt(ctx, `${c ? fmt(c, 0) : '0'} °C`, X(c), y1 + 40, { size: 22, weight: 300, color: GREY, align: 'center', alpha: prog(t, 0.55 + i * 0.04, 0.85) }));
  txt(ctx, 'μ', x0 - 50, y0 - 18, { size: 26, weight: 600, color: GREY });
  // friction curve: lowest a few degrees below zero (illustrative)
  const mu = (c) => 0.012 + 0.00004 * (c + 7) * (c + 7) + (c > -3 ? 0.004 * (c + 3) : 0);
  const k = prog(t, 0.6, 1.4, ease.inOut), N = 120;
  ctx.save(); ctx.beginPath();
  for (let i = 0; i <= N * k; i++) { const c = -30 + (30 * i) / N; ctx.lineTo(X(c), Y(mu(c))); }
  ctx.strokeStyle = INKL; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  // area under the curve
  ctx.save(); ctx.globalAlpha = 0.08 * k; ctx.beginPath(); ctx.moveTo(x0, y1);
  for (let i = 0; i <= N * k; i++) { const c = -30 + (30 * i) / N; ctx.lineTo(X(c), Y(mu(c))); }
  ctx.lineTo(X(-30 + 30 * Math.floor(N * k) / N), y1); ctx.fillStyle = INKL; ctx.fill(); ctx.restore();
  // callout at the minimum
  const p = spring(t, 1.25, 2.6, 0.6), cx = X(-7), cy = Y(mu(-7));
  if (p > 0) {
    ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(cx, cy, 13 * p, 0, TAU); ctx.fill();
    hair(ctx, cx, cy - 20, cx, cy - 150, INKL, 2, clamp(p));
    txt(ctx, 'Lowest friction', cx, cy - 200, { size: 28, weight: 800, align: 'center', alpha: clamp(p) });
    txt(ctx, `≈ ${fmt(-7, 0)} °C, well below melting`, cx, cy - 166, { size: 24, weight: 300, align: 'center', color: GREY, alpha: clamp(p) });
  }
}

function rating(ctx, t, t0) {
  chrome(ctx, t - t0, 2, 'Consensus view');
  exhibit(ctx, t, t0 + 0.05, 2, 'The theory everyone was taught', 270);
  ctx.save(); ctx.globalAlpha = prog(t, t0 + 0.15, t0 + 0.5);
  txt(ctx, '“Pressure melts the ice', ML, 470, { size: 74, font: 'DM Serif Display', weight: 400 });
  txt(ctx, 'under your feet.”', ML, 560, { size: 74, font: 'DM Serif Display', weight: 400 });
  ctx.restore();
  // scorecard table
  const rows = [['Taught in school', '✓', INKL], ['Explains skating at −30 °C', '✕', ACCENT], ['Matches the pressure maths', '✕', ACCENT]];
  const ty = 680;
  txt(ctx, 'TEST', ML, ty, { size: 22, weight: 800, track: 3, color: GREY, alpha: prog(t, t0 + 0.3, t0 + 0.6) });
  txt(ctx, 'RESULT', MR, ty, { size: 22, weight: 800, track: 3, color: GREY, align: 'right', alpha: prog(t, t0 + 0.3, t0 + 0.6) });
  rows.forEach(([a, b, c], i) => {
    const ti = t0 + 0.4 + i * 0.22, y = ty + 90 + i * 100;
    hair(ctx, ML, y - 62, MR, y - 62, RULE, 2, prog(t, ti - 0.1, ti + 0.3, ease.inOut));
    rise(ctx, t, ti, a, ML, y, { size: 38, weight: 600 });
    const s = spring(t, ti + 0.15, 3, 0.5);
    if (s > 0) { ctx.save(); ctx.translate(MR - 22, y - 13); ctx.scale(s, s); txt(ctx, b, 0, 14, { size: 44, weight: 800, color: c, align: 'center' }); ctx.restore(); }
  });
  // rating card
  const cy = 1090, s = spring(t, t0 + 1.2, 2.2, 0.75);
  ctx.save(); ctx.globalAlpha = clamp(s * 1.5); ctx.translate(0, (1 - s) * 80);
  ctx.fillStyle = INKL; ctx.fillRect(ML, cy, MR - ML, 420);
  txt(ctx, 'PRESSURE-MELTING THEORY', ML + 50, cy + 80, { size: 26, weight: 800, track: 4, color: '#bdbdbd' });
  txt(ctx, 'Consensus', ML + 50, cy + 170, { size: 30, weight: 300, color: '#bdbdbd' });
  txt(ctx, 'BUY', ML + 50, cy + 270, { size: 96, weight: 800, color: '#fff', track: -2 });
  const cut = prog(t, t0 + 1.6, t0 + 1.9, ease.out);
  hair(ctx, ML + 40, cy + 238, ML + 270, cy + 238, ACCENT, 8, cut);
  txt(ctx, 'Our view', ML + 470, cy + 170, { size: 30, weight: 300, color: '#bdbdbd' });
  const sv = spring(t, t0 + 1.85, 2.6, 0.55);
  ctx.save(); ctx.globalAlpha *= clamp(sv); ctx.translate(ML + 470, cy + 270 + (1 - sv) * 40);
  txt(ctx, 'SELL', 0, 0, { size: 96, weight: 800, color: ACCENT, track: -2 });
  ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.moveTo(275, -70); ctx.lineTo(335, -70); ctx.lineTo(305, -20); ctx.fill();
  ctx.restore();
  txt(ctx, 'Ice stays slippery far below the point pressure could melt it.', ML + 50, cy + 360, { size: 25, weight: 300, color: '#d9d9d9', alpha: prog(t, t0 + 2.0, t0 + 2.3) });
  ctx.restore();
}

function maths(ctx, t, t0) {
  chrome(ctx, t - t0, 3, 'The pressure maths');
  exhibit(ctx, t, t0 + 0.05, 3, 'What one skate blade actually does', 270);
  const cards = [['LOAD', 70, 0, 'kg', 'one adult'], ['CONTACT AREA', 3, 0, 'cm²', 'blade edge, approx.'],
    ['PRESSURE', 2.3, 1, 'MPa', 'load ÷ area'], ['MELTING POINT SHIFT', -0.2, 1, '°C', 'from that pressure']];
  const cw = (MR - ML - 30) / 2, ch = 250;
  cards.forEach(([lab, v, d, unit, note], i) => {
    const ti = t0 + 0.2 + i * 0.16, s = spring(t, ti, 2.4, 0.8); if (s <= 0) return;
    const x = ML + (i % 2) * (cw + 30), y = 400 + Math.floor(i / 2) * (ch + 30) + (1 - s) * 60, hot = i === 3;
    ctx.save(); ctx.globalAlpha = clamp(s * 1.6);
    ctx.fillStyle = hot ? INKL : '#fff'; ctx.fillRect(x, y, cw, ch);
    if (!hot) { ctx.strokeStyle = RULE; ctx.lineWidth = 2; ctx.strokeRect(x, y, cw, ch); }
    ctx.fillStyle = ACCENT; ctx.fillRect(x, y, 10, ch);
    txt(ctx, lab, x + 40, y + 58, { size: 21, weight: 800, track: 3, color: hot ? '#bdbdbd' : GREY });
    const cnt = v * ease.out(prog(t, ti + 0.1, ti + 0.9));
    txt(ctx, fmt(cnt, d), x + 38, y + 165, { size: 96, weight: 800, track: -3, color: hot ? ACCENT : INKL });
    ctx.font = "800 96px 'Inter'"; ctx.letterSpacing = '-3px'; const nw = ctx.measureText(fmt(v, d)).width; ctx.letterSpacing = '0px';
    txt(ctx, unit, x + 52 + nw, y + 165, { size: 36, weight: 600, color: hot ? '#fff' : INKL });
    txt(ctx, note, x + 40, y + 215, { size: 22, weight: 300, color: hot ? '#bdbdbd' : GREY });
    ctx.restore();
  });
  // gap chart: pressure you make vs pressure needed
  const gy = 1040, k = prog(t, t0 + 0.9, t0 + 1.6, ease.out), full = MR - ML;
  rise(ctx, t, t0 + 0.8, 'Pressure needed to melt ice at −10 °C', ML, gy, { size: 28, weight: 600 });
  ctx.fillStyle = INKL; ctx.fillRect(ML, gy + 30, full * k, 64);
  txt(ctx, '≈ 130 MPa', ML + full * k - 20, gy + 75, { size: 30, weight: 800, color: '#fff', align: 'right', alpha: prog(t, t0 + 1.4, t0 + 1.7) });
  rise(ctx, t, t0 + 1.0, 'Pressure under your blade', ML, gy + 170, { size: 28, weight: 600 });
  ctx.fillStyle = ACCENT; ctx.fillRect(ML, gy + 200, full * (2.3 / 130) * Math.max(k, 0.0001) + 2, 64);
  txt(ctx, '≈ 2.3 MPa', ML + 40, gy + 245, { size: 30, weight: 800, color: ACCENT, alpha: prog(t, t0 + 1.4, t0 + 1.7) });
  const g = spring(t, t0 + 1.5, 2.2, 0.7);
  if (g > 0) {
    ctx.save(); ctx.globalAlpha = clamp(g);
    txt(ctx, '~56×', MR, gy + 390, { size: 110, weight: 800, align: 'right', track: -4 });
    txt(ctx, 'shortfall', MR, gy + 440, { size: 28, weight: 300, align: 'right', color: GREY });
    txt(ctx, 'Your weight alone can', ML, gy + 370, { size: 30, weight: 300, color: GREY });
    txt(ctx, 'barely melt anything.', ML, gy + 412, { size: 30, weight: 300, color: GREY });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- frame

let T_MYTH = 1.45, T_MATHS = 3.9;
PROTO.init = async () => { T_MYTH = cue('melts-0.05'); T_MATHS = cue('your weight-0.1'); };
PROTO.draw = (ctx, t) => {
  // scenes slide up over each other: the new page pushes in from below on a spring
  const push = (prev, prevT0, fn, t0) => {
    const s = spring(t, t0, 1.8, 0.85);
    if (s < 0.999) { ctx.save(); ctx.translate(0, -s * H * 0.3); prev(ctx, t, prevT0); ctx.restore(); }
    ctx.save(); ctx.translate(0, (1 - s) * H); fn(ctx, t, t0); ctx.restore();
  };
  if (t < T_MYTH) cover(ctx, t);
  else if (t < T_MATHS) push(cover, 0, rating, T_MYTH);
  else push(rating, T_MYTH, maths, T_MATHS);
  // caption: lower-third, black type, orange underline on the spoken word
  ctx.save(); ctx.fillStyle = 'rgba(246,243,236,0.94)'; ctx.fillRect(0, 1640, W, 160); hair(ctx, ML, 1640, MR, 1640, INKL, 2); ctx.restore();
  softCaption(ctx, t, { y: 1722, size: 64, font: 'Inter', weight: 800, upper: false, fill: INKL, hot: ACCENT });
};
