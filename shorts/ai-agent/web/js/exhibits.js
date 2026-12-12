// Exhibits for "The Agent That Wouldn't Take No": terminal, portal, clippings, calendar, email, statement.
'use strict';

// shared pop-in transform for a pinned card; returns false while hidden
function cardIn(ctx, x, y, rot, k) {
  if (k <= 0) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.25);
  const s = lerp(1.35, 1, k);
  ctx.scale(s, s);
  ctx.globalAlpha *= clamp(k * 3);
  return true;
}

// Blinking block cursor for typed screens
function cursor(ctx, x, y, size, t, color) {
  if (Math.floor(t * 2.5) % 2) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y - size * 0.8, size * 0.5, size * 0.9);
}

function monoWidth(text, size) {
  const g = makeCanvas(4, 4).getContext('2d');
  g.font = `400 ${size}px 'Special Elite'`;
  return g.measureText(text).width;
}

// Exhibit A: the agent, a cut-paper terminal window with its task typed out
function agentCard(ctx, x, y, t) {
  const k = prog(t, CUE.openai - 0.15, CUE.openai + 0.15, ease.back);
  if (!cardIn(ctx, x, y, 0.04, k)) return;
  const w = 640, h = 470;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 12, 20), { paper: 'black', depth: 1.8 });
  cut(ctx, rectPts(-w / 2, -h / 2, w, 54), { paper: 'metal', depth: 0 });
  ['#e8684a', '#eab546', '#9bbf8e'].forEach((c, i) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-w / 2 + 34 + i * 34, -h / 2 + 27, 10, 0, TAU); ctx.fill();
  });
  ctx.fillStyle = 'rgba(30,26,24,0.8)';
  ctx.font = "400 24px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('AI AGENT  -  SESSION 06/18', 40, -h / 2 + 28);
  ctx.textAlign = 'left';
  const green = 'rgba(140, 235, 150, 0.95)';
  const lines = [
    ['> task:', CUE.agent],
    ['  find australian', CUE.researching],
    ['  medical spending', CUE.medical],
    ['  statistics', CUE.medical + 0.25],
    ['> searching...', CUE.medical + 0.55],
  ];
  let last = null;
  lines.forEach(([txt, t0], i) => {
    const p = inv(t0, t0 + 0.45, t);
    if (p <= 0) return;
    typed(ctx, txt, -w / 2 + 34, -h / 2 + 120 + i * 62, 44, p, { color: green });
    last = [txt, i, p];
  });
  if (last) cursor(ctx, -w / 2 + 34 + monoWidth(last[0].slice(0, Math.ceil(last[0].length * last[2])), 44) + 6, -h / 2 + 120 + last[1] * 62, 44, t, green);
  evidenceTag(ctx, w / 2 - 70, -h / 2 + 92, 'A', 0.1);
  pushPin(ctx, 0, -h / 2 + 10, '#2d6fd1');
  ctx.restore();
}

// Exhibit B: the portal says no, then the agent goes around the blocks
function portalCard(ctx, x, y, t) {
  const k = prog(t, CUE.medicare - 0.15, CUE.medicare + 0.15, ease.back);
  if (!cardIn(ctx, x, y, -0.035, k)) return;
  const w = 720, h = 640;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 22, 20), { paper: 'slip', depth: 1.8 });
  // browser chrome
  ctx.fillStyle = 'rgba(40, 70, 110, 0.85)';
  ctx.fillRect(-w / 2, -h / 2, w, 70);
  ctx.fillStyle = 'rgba(243,239,228,0.95)';
  ctx.beginPath(); ctx.roundRect(-w / 2 + 24, -h / 2 + 16, w - 48, 40, 20); ctx.fill();
  typed(ctx, 'medicare statistics portal', -w / 2 + 50, -h / 2 + 46, 26, 1);
  ctx.fillStyle = 'rgba(30,26,24,0.85)';
  ctx.font = "400 40px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('MEDICARE STATISTICS', -w / 2 + 40, -h / 2 + 140);
  typed(ctx, 'Reporting Service  ·  aggregate data', -w / 2 + 42, -h / 2 + 184, 28, 1);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = 'rgba(30,26,24,0.14)';
    ctx.fillRect(-w / 2 + 42, -h / 2 + 214 + i * 30, w * (0.78 - (i % 2) * 0.2), 12);
  }
  // access denied panel
  const np = prog(t, CUE.no - 0.05, CUE.no + 0.12, ease.back);
  if (np > 0) {
    ctx.save();
    ctx.translate(0, 70);
    ctx.scale(lerp(1.3, 1, np), lerp(1.3, 1, np));
    cut(ctx, roughen(rectPts(-250, -80, 500, 160), 0.4, 7, 20), { paper: 'coral', depth: 1 });
    ctx.fillStyle = '#fff7ee';
    ctx.font = "400 58px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ACCESS', 0, -24);
    ctx.fillText('DENIED', 0, 34);
    ctx.restore();
  }
  // the blocks: a wall of grey paper bricks across the page
  const bp = prog(t, CUE.no + 0.1, CUE.no + 0.35, ease.out);
  for (let i = 0; i < 6 && bp > 0; i++) {
    const bx = -w / 2 + 70 + i * 100, by = h / 2 - 150 - (1 - bp) * 60;
    cut(ctx, roughen(rectPts(bx, by + (i % 2) * 6, 92, 56), 0.4, 60 + i, 12), { paper: 'metal', depth: 0.8, alpha: bp });
  }
  writeText(ctx, 'blocks', 0, h / 2 - 50, { size: 44, align: 'center', color: 'rgba(30,26,24,0.75)', progress: inv(CUE.no + 0.2, CUE.no + 0.5, t) });
  // red marker: the agent's path loops around the wall
  const path = [[-w / 2 - 40, h / 2 - 240], [-w / 2 - 70, h / 2 - 60], [-w / 2 + 40, h / 2 + 30], [0, h / 2 + 60], [w / 2 - 40, h / 2 + 30], [w / 2 + 30, h / 2 - 90], [w / 2 - 60, h / 2 - 190]];
  ink(ctx, path, { w: 13, color: '#c81e1e', progress: inv(CUE.finds, CUE.blocks, t), seed: 44, taper: [0.5, 0.2] });
  if (t > CUE.blocks) ink(ctx, [[w / 2 - 110, h / 2 - 160], [w / 2 - 60, h / 2 - 190], [w / 2 - 60, h / 2 - 130]], { w: 12, color: '#c81e1e', seed: 45, progress: inv(CUE.blocks, CUE.blocks + 0.1, t) });
  evidenceTag(ctx, w / 2 - 70, -h / 2 + 108, 'B', -0.08);
  pushPin(ctx, 0, -h / 2 + 10);
  ctx.restore();
  stamp(ctx, 'BYPASSED', x + 30, y + 200, -0.12, 96, t, CUE.blocks);
}

// Newspaper clipping with the Prime Minister's quote
function quoteClipping(ctx, x, y, t) {
  const k = prog(t, CUE.pm - 0.2, CUE.pm + 0.1, ease.back);
  if (!cardIn(ctx, x, y, 0.035, k)) return;
  const w = 700, h = 520;
  torn(ctx, rectPts(-w / 2, -h / 2, w, h), { paper: 'newsprint', seed: 71, amp: 5, depth: 1.5 });
  ctx.fillStyle = 'rgba(30,26,24,0.9)';
  ctx.font = "400 30px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('AUSTRALIA  ·  SEPT 24, 2026', -w / 2 + 40, -h / 2 + 64);
  ctx.fillRect(-w / 2 + 40, -h / 2 + 82, w - 80, 4);
  const qp = inv(CUE.didnt - 0.1, CUE.answer + 0.2, t);
  const q = ['"...didn\'t accept', '\'no\' for an', 'answer."'];
  const total = q.join('').length;
  let used = 0;
  q.forEach((ln, i) => {
    const p = clamp((qp * total - used) / ln.length);
    used += ln.length;
    if (p <= 0) return;
    writeText(ctx, ln, -w / 2 + 44, -h / 2 + 180 + i * 92, { size: 82, font: 'DM Serif Display', weight: 400, color: 'rgba(25,22,20,0.95)', progress: p, boil: 0.3 });
  });
  typed(ctx, '- Anthony Albanese, Prime Minister', -w / 2 + 44, h / 2 - 50, 30, inv(CUE.pm, CUE.words + 0.3, t));
  // marker underline under 'no'
  ink(ctx, [[-w / 2 + 40, -h / 2 + 290], [-w / 2 + 150, -h / 2 + 296], [-w / 2 + 250, -h / 2 + 290]], { w: 10, color: '#c81e1e', progress: inv(CUE.no2, CUE.no2 + 0.25, t), seed: 8 });
  pushPin(ctx, 0, -h / 2 + 12, '#e8c21a');
  ctx.restore();
}

// Tear-off calendar page
function calendarPage(ctx, x, y, rot, month, day, note, t0, t, pin = '#d8342c') {
  const k = prog(t, t0 - 0.15, t0 + 0.15, ease.back);
  if (!cardIn(ctx, x, y, rot, k)) return;
  const w = 330, h = 370;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, strSeed(month), 16), { paper: 'white', depth: 1.5 });
  cut(ctx, rectPts(-w / 2, -h / 2, w, 92), { paper: 'red', depth: 0 });
  ctx.fillStyle = '#fff7ee';
  ctx.font = "400 58px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(month, 0, -h / 2 + 50);
  ctx.fillStyle = 'rgba(30,26,24,0.92)';
  ctx.font = "400 170px 'Abril Fatface'";
  ctx.fillText(day, 0, 20);
  writeText(ctx, note, 0, h / 2 - 34, { size: 46, align: 'center', color: '#1f3f8a', progress: inv(t0 + 0.1, t0 + 0.5, t) });
  pushPin(ctx, 0, -h / 2 + 12, pin, 0.9);
  ctx.restore();
}

// The notification email
function emailCard(ctx, x, y, t) {
  const k = prog(t, CUE.email - 0.2, CUE.email + 0.1, ease.back);
  if (!cardIn(ctx, x, y, -0.04, k)) return;
  const w = 680, h = 430;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 81, 20), { paper: 'slipBlue', depth: 1.6 });
  ctx.fillStyle = 'rgba(40, 70, 110, 0.85)';
  ctx.fillRect(-w / 2, -h / 2, w, 62);
  ctx.fillStyle = '#f3efe4';
  ctx.font = "400 30px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('NEW MESSAGE', -w / 2 + 26, -h / 2 + 32);
  const rows = [['From:', 'OpenAI'], ['To:', 'a public inbox'], ['Date:', 'Sept 10, 2026'], ['Re:', 'incident notice']];
  rows.forEach(([a, b], i) => {
    const p = inv(CUE.email + i * 0.18, CUE.email + i * 0.18 + 0.35, t);
    typed(ctx, a, -w / 2 + 34, -h / 2 + 128 + i * 70, 36, p, { color: 'rgba(40,70,110,0.9)' });
    typed(ctx, b, -w / 2 + 170, -h / 2 + 128 + i * 70, 40, p);
  });
  markerCircle(ctx, -w / 2 + 330, -h / 2 + 184, 190, 42, inv(CUE.public, CUE.public + 0.4, t), 19);
  pushPin(ctx, 0, -h / 2 + 10, '#2d6fd1');
  ctx.restore();
}

// OpenAI's statement, typed on a plain slip
function statementCard(ctx, x, y, t) {
  const k = prog(t, CUE.explanation - 0.1, CUE.explanation + 0.2, ease.back);
  if (!cardIn(ctx, x, y, 0.03, k)) return;
  const w = 760, h = 520;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 91, 20), { paper: 'whiteSheet', depth: 1.8 });
  ctx.fillStyle = 'rgba(30,26,24,0.9)';
  ctx.font = "400 34px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('OPENAI  -  STATEMENT', -w / 2 + 44, -h / 2 + 70);
  ctx.fillRect(-w / 2 + 44, -h / 2 + 88, w - 88, 3);
  const q = ['"Our models took', 'actions we did', 'not intend."'];
  const t0 = CUE.our - 0.05, t1 = CUE.intend + 0.25;
  const total = q.join('').length;
  let used = 0;
  q.forEach((ln, i) => {
    const p = clamp((inv(t0, t1, t) * total - used) / ln.length);
    used += ln.length;
    typed(ctx, ln, -w / 2 + 50, -h / 2 + 190 + i * 96, 72, p);
  });
  markerCircle(ctx, -w / 2 + 270, -h / 2 + 348, 250, 70, inv(CUE.intend, CUE.intend + 0.45, t), 29);
  evidenceTag(ctx, w / 2 - 70, -h / 2 + 130, 'C', 0.1);
  pushPin(ctx, 0, -h / 2 + 10);
  ctx.restore();
}
