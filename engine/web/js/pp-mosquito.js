// Pop kit: "Mosquitoes Really Do Pick You" (shorts/mosquito-magnet).
'use strict';

const T = (s) => cue(s);
PPKIT.accent = C.yellow;

function mozzie(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.f ?? 1), s); ctx.rotate(o.rot ?? 0);
  const flap = Math.sin(t * 80) * 0.5;
  ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = C.white;
  [[-1, 0], [1, 0.3]].forEach(([d, p]) => { ctx.save(); ctx.translate(10, -20); ctx.rotate(-0.6 - flap * d); ctx.beginPath(); ctx.ellipse(0, -60, 26, 70, 0, 0, TAU); ctx.fill(); ctx.restore(); });
  ctx.restore();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 25, 10); ctx.lineTo(-40 + i * 35, 80); ctx.lineTo(-60 + i * 40, 110); ctx.stroke(); }
  flat(ctx, (c) => c.ellipse(-50, 0, 80, 26, -0.15, 0, TAU), C.ink, { sy: 8 });
  flat(ctx, circ(45, -10, 30), C.ink, { sy: 8 });
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(55, -18, 9, 0, TAU); ctx.fill();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(70, -2); ctx.lineTo(150, 30); ctx.stroke();
  if (o.sniff) { ctx.lineWidth = 5; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(60, -30); ctx.quadraticCurveTo(100 + i * 10, -80 - Math.sin(t * 20 + i) * 10, 120 + i * 20, -60); ctx.stroke(); } }
  ctx.restore();
}
function arm(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? 0);
  flat(ctx, rect(0, 0, 640, 170, 85), o.col ?? '#ffcfb3');
  if (o.stocking) { ctx.save(); ctx.beginPath(); ctx.roundRect(-320 + o.stocking * 0, -85, 420 * o.sk, 170, 85); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-320, -85, 640, 170); ctx.strokeStyle = C.grey; ctx.lineWidth = 4; for (let i = -12; i < 16; i++) { ctx.beginPath(); ctx.moveTo(-320 + i * 40, -85); ctx.lineTo(-320 + i * 40 + 170, 85); ctx.stroke(); } ctx.restore(); }
  flat(ctx, circ(330, 0, 110), o.col ?? '#ffcfb3');
  ctx.restore();
}
function microbe(ctx, x, y, r, t, col) {
  flat(ctx, (c) => { for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, rr = r * (1 + 0.08 * Math.sin(a * 5 + t * 4)); i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + rr, y); } c.closePath(); }, col);
  ctx.fillStyle = C.ink; [[-0.3, -0.15], [0.3, -0.15]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(x + a * r, y + b * r, r * 0.11, 0, TAU); ctx.fill(); });
  ctx.strokeStyle = C.ink; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.25, 0.3, Math.PI - 0.3); ctx.stroke();
}
function stink(ctx, x, y, t, k, col = C.yellow) { for (let i = 0; i < 3; i++) { const u = ((t * 0.7 + i / 3) % 1); const pts = sample((v) => [x + (i - 1) * 40 + Math.sin(v * 8 + t * 4 + i) * 16, y - v * 220 * u], 24); ctx.save(); ctx.globalAlpha = k * (1 - u); drawOn(ctx, pts, 1, 12, col); ctx.restore(); } }

PPKIT.scenes.hook = {
  bg: C.violet,
  sfx(sc, S) { S('buzzM', 0.02); S('pop', T('you') ); S('stamp', T('imagining') - 0.05); S('slap', T('imagining') + 0.3); },
  draw(ctx, sc, t) {
    bust(ctx, 270, 1150, 0.95, C.mint, '#ffd2b8', { mouth: false });
    bust(ctx, 810, 1150, 0.95, C.orange, '#ffd2b8', { f: -1, open: 0.5 });
    const tt = Math.min(t, 2.0) / 2.0, x = mix(540, 790, ease.inOut(tt)) + Math.sin(t * 9) * 60 * (1 - tt), y = mix(500, 930, ease.inOut(tt)) + Math.cos(t * 7) * 50 * (1 - tt);
    mozzie(ctx, x, y, 0.9, t, { f: -1, rot: Math.sin(t * 5) * 0.2 });
    ring(ctx, t, T('imagining') - 0.05, 810, 1000, C.yellow, { r0: 100, r1: 360 });
  },
  ui(ctx, sc, t) { slam(ctx, t, 0.06, 'ALWAYS YOU?', 540, 290, 130, C.white, { t1: T('imagining') - 0.15 }); slam(ctx, t, T('imagining') - 0.1, "YOU'RE NOT", 540, 260, 110, C.white); slam(ctx, t, T('imagining'), 'IMAGINING IT', 540, 390, 120, C.yellow, { rot: -0.04 }); label(ctx, t, T('you') - 0.1, 1e9, 'YOU', 810, 820, { size: 54, bg: C.yellow }); },
  review: () => [0.3, 1.2, 2.2],
};

PPKIT.scenes.test = {
  bg: C.blue,
  from: () => [790, 930],
  sfx(sc, S) { S('stamp', T('2022')); S('pop', T('Rockefeller')); S('pop', T('nylon')); S('tick', T('hours')); S('buzzM', T('mosquitoes#2') - 0.1); S('sniff', T('smells')); },
  draw(ctx, sc, t, lt) {
    const tc = T('choose') - 0.3;
    if (t < tc) { arm(ctx, 540, 900, 1.15, { stocking: 1, sk: ease.out(prog(t, T('nylon') - 0.2, T('nylon') + 0.4)) }); return; }
    const k = popIn(t, tc, 2.4, 0.6);
    ctx.save(); ctx.translate(540, 980); ctx.scale(k, k); ctx.translate(-540, -980);
    flat(ctx, rect(540, 1250, 700, 160, 40), C.white); txt(ctx, 'START', 540, 1252, 48, C.blue);
    drawOn(ctx, [[540, 1170], [540, 1000], [300, 760]], 1, 90, alpha(C.white, 0.85));
    drawOn(ctx, [[540, 1000], [780, 760]], 1, 90, alpha(C.white, 0.85));
    [[250, 680, C.mint, 'A'], [830, 680, C.orange, 'B']].forEach(([x, y, c, L]) => { flat(ctx, circ(x, y, 110), c); txt(ctx, L, x, y + 4, 90, C.white); });
    for (let i = 0; i < 5; i++) { const u = clamp((t - tc - i * 0.18) / 1.2), p = u < 0.5 ? [540, mix(1180, 1000, u * 2)] : [mix(540, 800, (u - 0.5) * 2), mix(1000, 760, (u - 0.5) * 2)]; if (u > 0) mozzie(ctx, p[0] + Math.sin(t * 10 + i) * 20, p[1], 0.35, t + i); }
    ctx.restore();
  },
  ui(ctx, sc, t) { slam(ctx, t, T('2022') - 0.05, '2022', 540, 290, 150, C.yellow, { t1: T('choose') - 0.3 }); label(ctx, t, T('Rockefeller') - 0.05, T('choose') - 0.3, 'ROCKEFELLER UNIVERSITY', 540, 420, { size: 46 }); label(ctx, t, T('nylon') - 0.05, T('choose') - 0.3, 'NYLON STOCKINGS', 540, 1180, { size: 50, bg: C.yellow }); label(ctx, t, T('choose') - 0.2, sc.T.end, 'WHICH SMELL?', 540, 330, { size: 64, bg: C.ink, fg: C.white }); },
  review: (sc) => [T('2022') + 0.3, T('nylon') + 0.5, T('choose') + 0.6],
};

PPKIT.scenes.result = {
  bg: C.yellow,
  from: () => [830, 680],
  sfx(sc, S) { S('riser', sc.T.at); S('stamp', T('hundred')); S('buzzM', T('attractive')); S('pop', T('least')); },
  draw(ctx, sc, t, lt) {
    const k = ease.out(prog(t, sc.T.at + 0.1, T('hundred') + 0.2));
    flat(ctx, rect(330, 1350 - 400 * 0.02, 220, 16, 8), C.ink);
    flat(ctx, rect(330, 1350 - 8, 220, 16, 8), C.blue);
    const h = 900 * k; flat(ctx, rect(750, 1350 - h / 2, 220, Math.max(1, h), 24), C.red);
    bust(ctx, 330, 1530, 0.45, C.blue, '#ffd2b8', { mouth: false }); bust(ctx, 750, 1530, 0.45, C.red, '#ffd2b8', { f: -1, open: 0.5 });
    for (let i = 0; i < 9; i++) { const a = t * (1.5 + i * 0.1) + i, p = [750 + Math.cos(a) * (120 + i * 12), 1350 - h + 80 + Math.sin(a * 1.3) * 120]; if (k > 0.5) mozzie(ctx, p[0], p[1], 0.3, t + i, { f: Math.cos(a) > 0 ? -1 : 1 }); }
  },
  ui(ctx, sc, t) { counter(ctx, t, sc.T.at + 0.1, T('hundred') + 0.2, 1, 100, 540, 300, 190, C.white, { fmt: (n) => `${Math.round(n)}×`, stroke: 20 }); label(ctx, t, T('attractive') - 0.1, sc.T.end, 'MORE ATTRACTIVE', 540, 450, { size: 56, bg: C.ink, fg: C.yellow }); label(ctx, t, T('least') - 0.05, sc.T.end, 'LEAST POPULAR', 330, 1250, { size: 36 }); },
  review: (sc) => [T('hundred') + 0.4, T('popular') + 0.2],
};

PPKIT.scenes.years = {
  bg: C.mint,
  from: () => [750, 800],
  sfx(sc, S) { S('tick', T('lasted') ); for (let i = 0; i < 3; i++) S('tick', T('Three') + i * 0.18); S('stamp', T('magnets') - 0.05); },
  draw(ctx, sc, t, lt) {
    const tf = T('Three') - 0.1, flips = Math.floor(clamp((t - tf) / 0.6) * 2.999);
    ctx.save(); ctx.translate(540, 850);
    flat(ctx, rect(0, 0, 480, 520, 40), C.white); flat(ctx, rect(0, -200, 480, 120, [40, 40, 0, 0]), C.red, { shadow: false });
    txt(ctx, 'YEAR', 0, -200, 56, C.white); txt(ctx, `${1 + flips}`, 0, 60, 300, C.ink);
    ctx.restore();
    const km = env(t, T('magnets') - 0.2);
    if (km > 0) { ctx.save(); ctx.translate(540, 1330); ctx.scale(km, km); ctx.lineWidth = 70; ctx.strokeStyle = C.red; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(0, 0, 150, Math.PI, 0); ctx.stroke(); ctx.fillStyle = C.grey; ctx.fillRect(-185, -4, 70, 60); ctx.fillRect(115, -4, 70, 60); ctx.restore();
      for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.3; mozzie(ctx, 540 + Math.cos(a) * 260, 1300 + Math.sin(a) * 90 - 150, 0.3, t + i, { f: Math.sin(a) > 0 ? 1 : -1 }); } }
  },
  ui(ctx, sc, t) { slam(ctx, t, T('lasted') - 0.1, 'AND IT LASTED', 540, 300, 110, C.white, { t1: T('Three') - 0.15 }); slam(ctx, t, T('Three') - 0.1, '3 YEARS LATER', 540, 300, 110, C.ink, { shadow: 'rgba(0,0,0,0.12)' }); slam(ctx, t, T('magnets') - 0.1, 'STILL MAGNETS', 540, 1560 - 160, 100, C.white, { rot: -0.04, stroke: 16 }); },
  review: (sc) => [T('Three') + 0.6, T('magnets') + 0.3],
};

PPKIT.scenes.acid = {
  bg: C.orange,
  from: () => [540, 1330],
  sfx(sc, S) { S('pop', sc.T.at + 0.1); S('stamp', T('carboxylic') - 0.05); S('pop', T('microbes') - 0.1); S('sniff', T('smells#2') + 0.1); },
  cam: (sc, t, lt) => ({ s: 1 }),
  draw(ctx, sc, t, lt) {
    flat(ctx, (c) => { c.moveTo(0, 1180); for (let i = 0; i <= 12; i++) c.quadraticCurveTo(i * 90 + 45, 1150 + Math.sin(i) * 20, i * 90 + 90, 1180); c.lineTo(1080, 1500); c.lineTo(0, 1500); c.closePath(); }, '#ffcfb3');
    const tm = T('microbes') - 0.2;
    [[200, 1120, 70, C.mint], [470, 1100, 85, C.violet], [760, 1120, 70, C.sky], [960, 1130, 55, C.pink]].forEach(([x, y, r, c], i) => { const k = popIn(t, (i < 2 ? sc.T.at + 0.1 : tm) + i * 0.08); if (k > 0) microbe(ctx, x, y - Math.abs(Math.sin(t * 4 + i)) * 10, r * k, t, c); });
    stink(ctx, 470, 1000, t, prog(t, T('carboxylic') - 0.2, T('carboxylic') + 0.2), C.yellow);
    stink(ctx, 760, 1020, t + 0.3, prog(t, T('smells#2') - 0.3, T('smells#2')), C.yellow);
    mozzie(ctx, 640 + Math.sin(t * 2) * 40, 560, 0.9, t, { sniff: true, rot: 0.3, f: -1 });
  },
  ui(ctx, sc, t) { slam(ctx, t, sc.T.at + 0.05, 'THE SECRET:', 540, 270, 110, C.white); label(ctx, t, T('carboxylic') - 0.05, sc.T.end, 'CARBOXYLIC ACIDS', 540, 400, { size: 62, bg: C.ink, fg: C.yellow }); label(ctx, t, T('microbes') - 0.05, sc.T.end, 'SKIN MICROBES', 540, 1380, { size: 48 }); },
  review: (sc) => [T('carboxylic') + 0.4, T('microbes') + 0.4],
};

PPKIT.scenes.end = {
  bg: C.red,
  from: () => [640, 560],
  sfx(sc, S) { S('buzz', T('type') - 0.05); S('buzz', T('sweet') + 0.1); S('sniff', T('smelling') - 0.1); S('stamp', T('smelling')); },
  draw(ctx, sc, t, lt) {
    const tt = T('tasting') - 0.15, k1 = 1 - prog(t, tt - 0.1, tt + 0.1);
    if (k1 > 0) {
      ctx.save(); ctx.globalAlpha = k1;
      [[330, 880, 'A B O', T('type')], [750, 880, 'SWEET', T('sweet')]].forEach(([x, y, s, t0], i) => { const k = popIn(t, (i ? T('sweet') : sc.T.at) - 0.1, 2.6, 0.5);
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k); flat(ctx, (c) => { c.moveTo(0, -150); c.quadraticCurveTo(120, 20, 120, 60); c.arc(0, 60, 120, 0, Math.PI); c.quadraticCurveTo(-120, 20, 0, -150); }, C.white); ctx.restore(); label(ctx, t, (i ? T('sweet') : sc.T.at) - 0.05, tt, i ? 'SWEET BLOOD' : 'BLOOD TYPE', x, y + 260, { size: 46 });
        const kx = prog(t, t0 + 0.05, t0 + 0.35); if (kx > 0) { drawOn(ctx, [[x - 150, y - 160], [x + 150, y + 200]], clamp(kx * 2), 26, C.ink); drawOn(ctx, [[x + 150, y - 160], [x - 150, y + 200]], clamp(kx * 2 - 1), 26, C.ink); } });
      ctx.restore();
    }
    if (t > tt) { mozzie(ctx, 540, 900, 1.7 * popIn(t, tt, 2.2, 0.6), t, { sniff: t > T('smelling') - 0.2, f: -1 }); }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('tasting') - 0.1, "NOT TASTING YOU", 540, 300, 96, C.white, { t1: T('smelling') - 0.1 });
    slam(ctx, t, T('smelling') - 0.08, "THEY'RE", 540, 260, 110, C.white); slam(ctx, t, T('smelling'), 'SMELLING YOU', 540, 390, 120, C.yellow, { rot: -0.04 });
  },
  review: (sc) => [T('type') + 0.3, T('sweet') + 0.4, T('smelling') + 0.5],
};
