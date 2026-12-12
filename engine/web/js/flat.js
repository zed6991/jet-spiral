// "Flat" test style: polished flat-vector explainer (soft gradients, rounded shapes, spring motion, parallax, smooth
// transitions). This is a 5 s prototype for the ice-slippery narration (0-5 s): lake -> textbook -> crystal lattice.
'use strict';

const FC = {
  night0: '#0c1640', night1: '#22408f', night2: '#5d93d6', ice0: '#a9e1f8', ice1: '#5aa6dd', snow: '#eef5ff',
  coral: '#ff7a59', coralD: '#d9533c', navy: '#1f2a5c', yellow: '#ffd45e', blue: '#3b5bdb', teal: '#0e3a4c', pink: '#ff5c8a',
};
const STARS = Array.from({ length: 70 }, (_, i) => [hash(i * 3 + 1) * W, hash(i * 3 + 2) * 900, 1 + hash(i * 3 + 3) * 2.6]);

function blob(ctx, pts, fill) {  // smooth closed shape through points (quadratic midpoints)
  ctx.beginPath();
  const n = pts.length, m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  ctx.moveTo(...m(0));
  for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(pts[i % n][0], pts[i % n][1], ...m(i));
  ctx.fillStyle = fill; ctx.fill();
}
function pill(ctx, x, y, str, o = {}) {
  const size = o.size || 44, k = o.k ?? 1; if (k <= 0.001) return;
  ctx.save(); ctx.font = `400 ${size}px 'Archivo Black'`;
  const w = ctx.measureText(str).width + size * 1.3, h = size * 1.7;
  ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = clamp(k * 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 8, w, h, h / 2); ctx.fill();
  ctx.fillStyle = o.bg || FC.yellow; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = o.fg || FC.navy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, size * 0.04);
  ctx.restore();
}

// the character: a round bean in a beanie and scarf, feet at (0, 0). o: { lean, phase, push, armL, armR, blink, look, squash }
function bean(ctx, o = {}) {
  const ph = o.phase || 0, push = o.push ?? 1, sq = o.squash || 0;
  ctx.save(); ctx.rotate(o.lean || 0);
  // legs + skates
  for (const s of [-1, 1]) {
    const kick = Math.max(0, Math.sin(ph + (s > 0 ? Math.PI : 0))) * push;
    const fx = s * 30 + kick * -s * 10 - kick * 38, fy = -kick * 16;
    ctx.strokeStyle = FC.navy; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 30, -62); ctx.lineTo(fx, fy - 14); ctx.stroke();
    ctx.fillStyle = '#e8eef9'; ctx.beginPath(); ctx.roundRect(fx - 26, fy - 22, 54, 18, 9); ctx.fill();
    ctx.strokeStyle = '#9fb0c8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(fx - 30, fy); ctx.lineTo(fx + 32, fy); ctx.stroke();
  }
  ctx.translate(0, -60); ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
  // arms behind the body
  const arm = (s, a) => {
    ctx.save(); ctx.translate(s * 66, -150); ctx.rotate(a);
    ctx.strokeStyle = FC.coralD; ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 40, 20, s * 78, 44); ctx.stroke();
    ctx.fillStyle = FC.yellow; ctx.beginPath(); ctx.arc(s * 80, 46, 18, 0, TAU); ctx.fill();
    ctx.restore();
  };
  arm(-1, o.armL || 0); arm(1, o.armR || 0);
  // body with soft side shading
  const g = ctx.createLinearGradient(-80, 0, 80, 0); g.addColorStop(0, '#ff9a7c'); g.addColorStop(0.55, FC.coral); g.addColorStop(1, FC.coralD);
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-78, -250, 156, 250, 78); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-36, -190, 16, 40, 0.3, 0, TAU); ctx.fill();
  // scarf
  ctx.fillStyle = FC.yellow; ctx.beginPath(); ctx.roundRect(-80, -132, 160, 34, 17); ctx.fill();
  ctx.save(); ctx.translate(40, -110); ctx.rotate(0.25 + Math.sin(ph * 0.5) * 0.18);
  ctx.beginPath(); ctx.roundRect(0, 0, 30, 78, 12); ctx.fill(); ctx.restore();
  // face
  const bl = o.blink ?? 1, lk = o.look || 0;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * 30 + 6, -182, 20, 25 * bl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1f3d'; ctx.beginPath(); ctx.ellipse(s * 30 + 10 + lk * 6, -178, 10, 13 * bl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 30 + 14 + lk * 6, -184, 3.5 * bl, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#7a2a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(10, -150, 14, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  // beanie
  ctx.fillStyle = FC.blue; ctx.beginPath(); ctx.ellipse(0, -232, 80, 56, 0, Math.PI, TAU); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-82, -240, 164, 30, 15); ctx.fill();
  ctx.fillStyle = '#5c7cfa'; ctx.beginPath(); ctx.roundRect(-82, -240, 164, 12, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -292, 20, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- scene 1: night lake (0 - 2.7 s)

function lake(ctx, t) {
  const camK = tweenKeys(t, [[0, 1], [2.7, 1.13]], ease.inOutSine), skX = tweenKeys(t, [[0, 230], [2.55, 700]], ease.inOutSine);
  ctx.save();
  ctx.translate(540, 1150); ctx.scale(camK, camK); ctx.translate(-540 - (skX - 470) * 0.25, -1150);
  const sky = ctx.createLinearGradient(0, -200, 0, 1080); sky.addColorStop(0, FC.night0); sky.addColorStop(0.62, FC.night1); sky.addColorStop(1, FC.night2);
  ctx.fillStyle = sky; ctx.fillRect(-300, -300, W + 600, 1400);
  for (const [x, y, r] of STARS) { ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2.2 + x); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  const mg = ctx.createRadialGradient(870, 600, 40, 870, 600, 260); mg.addColorStop(0, 'rgba(255,244,214,0.35)'); mg.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = mg; ctx.fillRect(560, 300, 700, 600);
  ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(870, 600, 70, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(232,214,170,0.5)'; ctx.beginPath(); ctx.arc(846, 584, 15, 0, TAU); ctx.arc(896, 626, 9, 0, TAU); ctx.fill();
  // mountains (parallax: far ones move less)
  ctx.save(); ctx.translate((skX - 470) * 0.08, 0);
  blob(ctx, [[-300, 1080], [-100, 760], [120, 880], [330, 690], [560, 900], [760, 720], [1000, 870], [1300, 760], [1400, 1080]], '#2b4a9a');
  ctx.restore();
  ctx.save(); ctx.translate((skX - 470) * 0.16, 0);
  blob(ctx, [[-300, 1090], [-60, 880], [200, 960], [420, 830], [640, 980], [880, 850], [1150, 990], [1400, 1090]], '#1d3577');
  ctx.fillStyle = FC.snow; ctx.globalAlpha = 0.85;
  for (const [x, y] of [[420, 830], [880, 850], [-60, 880]]) { ctx.beginPath(); ctx.moveTo(x - 46, y + 40); ctx.quadraticCurveTo(x, y - 14, x + 46, y + 40); ctx.quadraticCurveTo(x, y + 28, x - 46, y + 40); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.restore();
  // ice
  const ice = ctx.createLinearGradient(0, 1060, 0, 1920); ice.addColorStop(0, FC.ice0); ice.addColorStop(1, FC.ice1);
  ctx.fillStyle = ice; ctx.fillRect(-300, 1060, W + 600, 1100);
  ctx.save(); ctx.beginPath(); ctx.rect(-300, 1060, W + 600, 1100); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const x = ((i * 173 + t * 40) % 1500) - 300, y = 1120 + i * 75; ctx.lineWidth = 6 + (i % 3) * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120 + (i % 4) * 50, y - 14); ctx.stroke(); }
  // reflection of the skater
  ctx.save(); ctx.globalAlpha = 0.18; ctx.translate(skX, 1400); ctx.scale(1.55, -1.55); skater(ctx, t); ctx.restore();
  ctx.restore();
  // trees
  for (const [x, y, s] of [[60, 1100, 1.1], [150, 1080, 0.8], [990, 1095, 1.0]]) tree(ctx, x, y, s);
  // puddle + ripples at "melts"
  const tm = cue('melts'), pk = spring(t, tm - 0.05, 1.6, 0.7), px = tweenKeys(tm, [[0, 230], [2.55, 700]], ease.inOutSine);
  if (pk > 0) {
    ctx.save(); ctx.translate(px, 1405);
    ctx.fillStyle = 'rgba(40,110,200,0.55)'; ctx.beginPath(); ctx.ellipse(0, 0, 150 * pk, 34 * pk, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-40 * pk, -8 * pk, 50 * pk, 7 * pk, 0, 0, TAU); ctx.fill();
    for (let r = 0; r < 3; r++) { const q = clamp((t - tm - r * 0.22) / 0.9); if (q <= 0 || q >= 1) continue; ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 150 + q * 160, 34 + q * 36, 0, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  // shadow + skater
  ctx.fillStyle = 'rgba(20,50,110,0.28)'; ctx.beginPath(); ctx.ellipse(skX, 1402, 140, 24, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(skX, 1400); ctx.scale(1.55, 1.55); skater(ctx, t); ctx.restore();
  pill(ctx, skX, 770, 'MELTING?', { k: spring(t, tm, 2.6, 0.5) * (1 - prog(t, 2.45, 2.65)), bg: '#fff', fg: FC.navy, size: 46 });
  // snow bank in front
  blob(ctx, [[-300, 1990], [-300, 1700], [80, 1650], [360, 1720], [640, 1660], [900, 1720], [1380, 1660], [1380, 1990]], FC.snow);
  blob(ctx, [[-300, 1990], [-300, 1790], [200, 1750], [520, 1800], [860, 1760], [1380, 1800], [1380, 1990]], '#d3e2f7');
  ctx.restore();
  // title
  const a = spring(t, 0.05, 2.0, 0.65), out = prog(t, 2.4, 2.7);
  ctx.save(); ctx.globalAlpha = clamp(a * 1.3) * (1 - out); ctx.translate(540, 330 - (1 - a) * 60 - out * 40);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  pill(ctx, 0, -120, 'THE ICE MYTH', { size: 34, k: spring(t, 0.0, 2.6, 0.55) });
  ctx.font = "400 104px 'Archivo Black'"; ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillText('WHY IS ICE', 4, 14); ctx.fillText('SLIPPERY?', 4, 134);
  ctx.fillStyle = '#fff'; ctx.fillText('WHY IS ICE', 0, 6); ctx.fillStyle = FC.ice0; ctx.fillText('SLIPPERY?', 0, 126);
  ctx.restore();
}
function skater(ctx, t) {
  const sp = tweenKeys(t, [[0, 0], [0.3, 1], [2.3, 1], [2.6, 0.2]], ease.inOut);
  const ph = t * 7.2, lean = 0.1 * sp + Math.sin(ph) * 0.05 * sp;
  bean(ctx, { phase: ph, push: sp, lean, armL: -0.5 + Math.sin(ph + 1) * 0.35, armR: 0.5 - Math.sin(ph) * 0.35, blink: 1 - Math.max(0, 1 - Math.abs(t - 1.1) * 14), look: 0.6, squash: Math.sin(ph * 2) * 0.12 * sp });
}
function tree(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#3a2a2a'; ctx.fillRect(-10, -40, 20, 44);
  for (let i = 0; i < 3; i++) {
    const yy = -40 - i * 70, w = 110 - i * 26;
    ctx.fillStyle = i % 2 ? '#17514d' : '#13423f';
    ctx.beginPath(); ctx.moveTo(-w, yy); ctx.quadraticCurveTo(0, yy - 150, w, yy); ctx.quadraticCurveTo(0, yy + 16, -w, yy); ctx.fill();
    ctx.fillStyle = FC.snow; ctx.beginPath(); ctx.moveTo(-w * 0.45, yy - 62); ctx.quadraticCurveTo(0, yy - 150, w * 0.45, yy - 62); ctx.quadraticCurveTo(0, yy - 50, -w * 0.45, yy - 62); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scene 2: the textbook (2.6 - 4.2 s)

function textbook(ctx, t) {
  const bg = ctx.createRadialGradient(540, 900, 50, 540, 960, 1300); bg.addColorStop(0, '#1b5a6e'); bg.addColorStop(1, FC.teal);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 14; i++) { const r = 30 + hash(i) * 70, x = hash(i + 9) * W, y = (hash(i + 3) * H - t * 30 * (0.5 + hash(i + 5))) % H; ctx.beginPath(); ctx.arc(x, (y + H) % H, r, 0, TAU); ctx.fill(); }
  const t0 = 2.62, rise = spring(t, t0, 1.8, 0.62), open = prog(t, t0 + 0.2, t0 + 0.62, ease.inOutSine);
  pill(ctx, 540, 440, 'THE TEXTBOOK ANSWER', { k: spring(t, t0 + 0.08, 2.6, 0.55), size: 40, bg: FC.yellow });
  ctx.save(); ctx.translate(540, 1000 + (1 - rise) * 700); ctx.rotate((1 - rise) * 0.3 - 0.04 + Math.sin(t * 1.3) * 0.01);
  const BW = 400, BH = 520;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, BH / 2 + 40, BW * (0.7 + open * 0.5), 34, 0, 0, TAU); ctx.fill();
  // back cover + pages
  ctx.fillStyle = FC.navy; ctx.beginPath(); ctx.roundRect(-BW * open - 16, -BH / 2 - 14, BW * (1 + open) + 32, BH + 28, 22); ctx.fill();
  for (const s of [-1, 1]) {
    if (s < 0 && open <= 0) continue;
    const pw = s < 0 ? BW * open : BW;
    const pg = ctx.createLinearGradient(0, 0, s * pw, 0); pg.addColorStop(0, '#d9d2c4'); pg.addColorStop(0.08, '#fbf7ee'); pg.addColorStop(1, '#f2ecdf');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(s < 0 ? -pw : 0, -BH / 2, pw, BH, 12); ctx.fill();
  }
  // diagram on the pages: three steps in a row
  const steps = [['PRESSURE', 'were'], ['MELT', 'all'], ['SLIDE', 'taught']];
  steps.forEach(([lab, w], i) => {
    const k = spring(t, cue(w) - 0.05, 2.8, 0.5) * open; if (k <= 0) return;
    const x = (i - 1) * 250 + (i - 1) * open * 10, y = -40;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = ['#ffe0d6', '#d7efff', '#fff1c7'][i]; ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.fill();
    icon(ctx, i, t);
    ctx.font = "400 40px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillStyle = FC.navy; ctx.fillText(lab, 0, 160);
    ctx.restore();
    if (i < 2) {
      const ka = spring(t, cue(steps[i + 1][1]) - 0.12, 3, 0.7) * open;
      if (ka > 0) { ctx.strokeStyle = FC.navy; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 110, y); ctx.lineTo(x + 110 + 30 * ka, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 128 * ka + 10, y - 12); ctx.lineTo(x + 140 * ka, y); ctx.lineTo(x + 128 * ka + 10, y + 12); ctx.stroke(); }
    }
  });
  // front cover swinging open (squashes in x around the spine)
  if (open < 1) {
    const cx = Math.cos(open * Math.PI);
    ctx.save(); ctx.scale(cx, 1);
    ctx.fillStyle = cx > 0 ? '#2b3a80' : FC.navy; ctx.beginPath(); ctx.roundRect(0, -BH / 2 - 14, BW + 16, BH + 28, 22); ctx.fill();
    if (cx > 0) {
      ctx.fillStyle = FC.yellow; ctx.font = "400 64px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillText('PHYSICS', BW / 2, -40);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = "800 30px 'Inter'"; ctx.fillText('THE BASICS', BW / 2, 14);
      ctx.strokeStyle = FC.yellow; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(BW / 2, 140, 60, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
function icon(ctx, i, t) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (i === 0) {  // arrow pressing a block
    ctx.fillStyle = '#9fd3f2'; ctx.beginPath(); ctx.roundRect(-50, 18, 100, 40, 8); ctx.fill();
    const b = Math.sin(t * 9) * 5; ctx.fillStyle = FC.coral;
    ctx.beginPath(); ctx.moveTo(-14, -62 + b); ctx.lineTo(14, -62 + b); ctx.lineTo(14, -22 + b); ctx.lineTo(32, -22 + b); ctx.lineTo(0, 10 + b); ctx.lineTo(-32, -22 + b); ctx.lineTo(-14, -22 + b); ctx.fill();
  } else if (i === 1) {  // droplet
    ctx.fillStyle = '#3d8fd6'; ctx.beginPath(); ctx.moveTo(0, -62); ctx.bezierCurveTo(30, -20, 50, 4, 50, 22); ctx.arc(0, 22, 50, 0, Math.PI); ctx.bezierCurveTo(-50, 4, -30, -20, 0, -62); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-18, 14, 9, 16, 0.4, 0, TAU); ctx.fill();
  } else {  // swoosh
    ctx.strokeStyle = '#e0a400'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(-60, 30); ctx.quadraticCurveTo(0, 50, 60, -30); ctx.stroke();
    ctx.lineWidth = 8; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-20, 4); ctx.moveTo(-50, -24); ctx.lineTo(-14, -20); ctx.stroke(); ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- scene 3: a shoe squeezing the crystal (3.95 s ->)

function crystal(ctx, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a1233'); bg.addColorStop(1, '#13286a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const land = cue('squeezes') + 0.02, drop = prog(t, cue('weight') - 0.2, land, ease.in);
  const hit = t > land ? spring(t, land, 3.2, 0.32) : 0, dent = (t > land ? 1 : 0) * (0.34 - 0.34 * (1 - hit));  // squeeze amount
  const shake = t > land ? Math.exp(-(t - land) * 9) * 10 : 0;
  ctx.save(); ctx.translate(Math.sin(t * 60) * shake, Math.cos(t * 50) * shake * 0.6);
  // lattice: hexagonal ice molecules; rows near the top squeeze down most
  const top = 900, cols = 8, rows = 6, dx = 136, dy = 108;
  const pos = (c, r) => {
    const depth = r / (rows - 1), sq = dent * Math.exp(-depth * 1.6) * Math.exp(-(((c - 3.5) / 3.2) ** 2));
    const y = top + r * dy * (1 - dent * 0.55 * Math.exp(-depth * 1.2)) + sq * 120;
    return [64 + c * dx + (r % 2) * dx / 2 + noise1(t * 3 + c * 7 + r, 3) * 6 * hit, y];
  };
  ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x, y] = pos(c, r);
    for (const [c2, r2] of [[c + 1, r], [c + (r % 2), r + 1], [c - 1 + (r % 2), r + 1]]) { if (c2 < 0 || c2 >= cols || r2 >= rows) continue; const [x2, y2] = pos(c2, r2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x, y] = pos(c, r), k = spring(t, 3.95 + (r * cols + c) * 0.006, 2.4, 0.6);
    const g = ctx.createRadialGradient(x - 12, y - 14, 4, x, y, 40); g.addColorStop(0, '#e6f7ff'); g.addColorStop(1, '#58b4ea');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34 * k, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; for (const a of [0.6, 2.5]) { ctx.beginPath(); ctx.arc(x + Math.cos(a) * 34 * k, y + Math.sin(a) * 34 * k, 13 * k, 0, TAU); ctx.fill(); }
  }
  // an ice skate coming down, blade first
  const sy = mix(-560, top - 56 + dent * 110, drop);
  ctx.save(); ctx.translate(540, sy); ctx.scale(0.74, 0.74);
  ctx.fillStyle = '#b8c4d6'; ctx.beginPath(); ctx.roundRect(-330, -30, 660, 34, 17); ctx.fill();               // blade
  ctx.fillStyle = '#8796ad'; for (const x of [-210, 190]) { ctx.beginPath(); ctx.roundRect(x - 26, -90, 52, 70, 10); ctx.fill(); }
  const bg2 = ctx.createLinearGradient(-300, 0, 300, 0); bg2.addColorStop(0, '#ffffff'); bg2.addColorStop(1, '#cdd8ea');
  ctx.fillStyle = bg2; ctx.beginPath();                                                                          // boot
  ctx.moveTo(-300, -90); ctx.lineTo(300, -90); ctx.quadraticCurveTo(320, -200, 160, -250); ctx.lineTo(60, -280);
  ctx.lineTo(60, -760); ctx.lineTo(-250, -760); ctx.lineTo(-250, -260); ctx.quadraticCurveTo(-310, -200, -300, -90); ctx.fill();
  ctx.fillStyle = FC.navy; ctx.beginPath(); ctx.roundRect(-312, -110, 624, 40, 20); ctx.fill();                 // sole
  ctx.strokeStyle = FC.coral; ctx.lineWidth = 12; ctx.lineCap = 'round';                                          // laces
  for (let i = 0; i < 6; i++) { const y = -320 - i * 72; ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(40, y - 40); ctx.moveTo(-40, y - 40); ctx.lineTo(40, y); ctx.stroke(); }
  ctx.fillStyle = FC.blue; ctx.beginPath(); ctx.roundRect(-262, -800, 334, 70, 35); ctx.fill();                  // cuff
  ctx.restore();
  pill(ctx, 540, sy - 680, 'YOUR WEIGHT ↓', { k: spring(t, cue('weight') - 0.1, 2.6, 0.55), bg: FC.yellow, size: 50 });
  // impact rings
  if (t > land) for (let i = 0; i < 2; i++) { const q = clamp((t - land - i * 0.12) / 0.6); if (q >= 1) continue; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - q)})`; ctx.lineWidth = 10 * (1 - q); ctx.beginPath(); ctx.ellipse(540, top - 50 + dent * 110, 420 + q * 240, 40 + q * 40, 0, 0, TAU); ctx.stroke(); }
  ctx.restore();
  pill(ctx, 540, 1830 - 30, 'SQUEEZE!', { k: spring(t, land + 0.05, 2.8, 0.45), bg: FC.pink, fg: '#fff', size: 44 });
}

// ---------------------------------------------------------------- compositing + transitions

PROTO.draw = (ctx, t) => {
  const T1 = 2.62, T2 = 3.9;
  if (t < T1 + 0.45) lake(ctx, t);
  if (t >= T1 && t < T2 + 0.4) {  // iris open from the skater's puddle
    const r = tweenKeys(t, [[T1, 0], [T1 + 0.45, 1300]], ease.inOutSine);
    ctx.save(); ctx.beginPath(); ctx.arc(700, 1100, r, 0, TAU); ctx.clip();
    if (t >= T2) { const z = prog(t, T2, T2 + 0.4, ease.in); ctx.translate(540, 1000); ctx.scale(1 + z * 2.2, 1 + z * 2.2); ctx.translate(-540, -1000); ctx.globalAlpha = 1; }
    textbook(ctx, t); ctx.restore();
  }
  if (t >= T2) {  // zoom-through into the crystal
    const z = prog(t, T2, T2 + 0.4, ease.out);
    ctx.save(); ctx.globalAlpha = z; ctx.translate(540, 1100); ctx.scale(0.75 + z * 0.25, 0.75 + z * 0.25); ctx.translate(-540, -1100); crystal(ctx, t); ctx.restore();
  }
  const v = ctx.createRadialGradient(540, 960, 600, 540, 960, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  softCaption(ctx, t, { y: 1640, size: 84, hot: FC.yellow, box: 'rgba(12,22,64,0.72)' });
};
