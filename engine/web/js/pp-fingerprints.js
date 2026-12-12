// Pop kit: "Fingerprints Aren't for Grip" (shorts/fingerprints).
'use strict';

const T = (s) => cue(s);
PPKIT.accent = C.yellow;
const SKINC = '#ffcfb3', RIDGE = '#e89a78';

// giant fingertip seen from the pad side, ridges drawn on to fraction k (whorl)
function fingertip(ctx, x, y, s, k, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? 0);
  flat(ctx, (c) => { c.moveTo(-230, 520); c.lineTo(-230, -60); c.arc(0, -60, 230, Math.PI, 0); c.lineTo(230, 520); c.closePath(); }, o.col ?? SKINC);
  ctx.save(); ctx.beginPath(); ctx.moveTo(-220, 520); ctx.lineTo(-220, -60); ctx.arc(0, -60, 220, Math.PI, 0); ctx.lineTo(220, 520); ctx.clip();
  const vib = o.vib ?? 0;
  for (let i = 0; i < 13; i++) {
    const r = 30 + i * 22, kk = clamp(k * 1.6 - i * 0.05);
    const pts = sample((u) => { const a = -Math.PI * 0.05 + u * Math.PI * 2.1, j = vib * Math.sin(t * 60 + i) * 3; return [Math.cos(a) * r * 0.85 + j, 40 + Math.sin(a) * r * 1.15]; }, 70);
    drawOn(ctx, pts, kk, 9, o.ridge ?? RIDGE);
  }
  ctx.restore();
  flat(ctx, rect(0, -190, 200, 80, 40), '#ffe4d4', { shadow: false }); // nail hint
  ctx.restore();
}
// side profile of skin on a surface: ridged or smooth; contact points glow
function profile(ctx, x, y, w, ridged, k, col = SKINC) {
  const n = 9, pts = sample((u) => [x - w / 2 + u * w, y - (ridged ? Math.abs(Math.sin(u * n * Math.PI)) * 34 : 0)], 160);
  ctx.save(); ctx.beginPath(); ctx.moveTo(x - w / 2, y - 160); pts.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.lineTo(x + w / 2, y - 160); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  flat(ctx, rect(x, y + 30, w + 60, 50, 14), C.sky, { sy: 8 });
  if (k > 0) { ctx.fillStyle = C.yellow; if (ridged) for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + (i / n) * w, y + 4, 12 * k, 0, TAU); ctx.fill(); } else { ctx.fillRect(x - w / 2, y - 2, w * k, 12); } }
}
function bars(ctx, t, t0, x, y, vals, cols, labels) {
  vals.forEach((v, i) => { const k = ease.out(prog(t, t0 + i * 0.2, t0 + i * 0.2 + 0.6)), h = 360 * v * k, bx = x + (i - (vals.length - 1) / 2) * 230;
    flat(ctx, rect(bx, y - h / 2, 150, Math.max(1, h), 20), cols[i]); txt(ctx, labels[i], bx, y + 50, 40, C.white, { shadow: 'rgba(0,0,0,0.2)' }); });
}

PPKIT.scenes.hook = {
  bg: C.orange,
  sfx(sc, S) { S('draw', 0.02); S('pop', 0.1); S('buzz', T('grip') - 0.05); S('stamp', T('grip')); },
  cam: (sc, t) => ({ y: 980, s: 1.15 - 0.15 * ease.out(clamp(t / 1.2)) }),
  draw(ctx, sc, t) {
    fingertip(ctx, 540, 1000, 1.25, prog(t, 0, 1.0, ease.out), t, { rot: Math.sin(t * 2) * 0.03 });
    const kx = prog(t, T('grip') - 0.1, T('grip') + 0.3);
    if (kx > 0) { drawOn(ctx, [[260, 640], [820, 1200]], clamp(kx * 2), 40, C.red); drawOn(ctx, [[820, 640], [260, 1200]], clamp(kx * 2 - 1), 40, C.red); }
  },
  ui(ctx, sc, t) { slam(ctx, t, 0.08, 'FINGERPRINTS', 540, 270, 130, C.white); slam(ctx, t, 0.25, "AREN'T FOR", 540, 400, 100, C.ink, { shadow: 'rgba(0,0,0,0.12)' }); slam(ctx, t, T('grip') - 0.1, 'GRIP?', 820, 540, 120, C.yellow, { rot: 0.1 }); },
  review: () => [0.3, 1.0, 2.2],
};

PPKIT.scenes.test = {
  bg: C.blue,
  from: () => [540, 1000],
  sfx(sc, S) { S('stamp', T('2009')); S('pop', T('Manchester')); S('squeak', T('pressed')); S('pop', T('ridges')); S('buzz', T('worse')); S('ding', T('less')); },
  draw(ctx, sc, t, lt) {
    const tr = T('ridges') - 0.2, side = t > tr;
    if (!side) {
      const press = ease.inOut(prog(t, T('pressed') - 0.2, T('pressed') + 0.4));
      fingertip(ctx, 540, mix(700, 860, press), 0.75, 1, t, { rot: Math.PI });
      flat(ctx, rect(540, 1250, 760, 80, 20), C.sky); txt(ctx, 'SMOOTH PLASTIC', 540, 1252, 40, C.navy);
    } else {
      const k = popIn(t, tr, 2.4, 0.6);
      ctx.save(); ctx.translate(540, 760); ctx.scale(k, k); ctx.translate(-540, -760);
      profile(ctx, 540, 700, 760, false, prog(t, T('less') - 0.1, T('less') + 0.4)); txt(ctx, 'SMOOTH SKIN', 540, 500, 48, C.white, { shadow: 'rgba(0,0,0,0.2)' });
      profile(ctx, 540, 1060, 760, true, prog(t, T('less') - 0.1, T('less') + 0.4)); txt(ctx, 'RIDGES', 540, 860, 48, C.white, { shadow: 'rgba(0,0,0,0.2)' });
      ctx.restore();
      label(ctx, t, T('less'), sc.T.end, 'LESS SKIN TOUCHING', 540, 1300, { size: 52, bg: C.yellow });
    }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('2009') - 0.05, '2009', 540, 290, 150, C.yellow, { t1: T('ridges') - 0.2 });
    label(ctx, t, T('Manchester') - 0.05, T('ridges') - 0.2, 'MANCHESTER', 540, 420, { size: 52 });
    slam(ctx, t, T('worse') - 0.1, 'GRIP: WORSE', 540, 330, 120, C.white, { rot: -0.04, stroke: 16, strokeCol: C.red });
  },
  review: (sc) => [T('2009') + 0.3, T('pressed') + 0.4, T('worse') + 0.3, T('less') + 0.5],
};

PPKIT.scenes.why = {
  bg: C.violet,
  from: () => [540, 900],
  sfx(sc, S) { S('pop', sc.T.at + 0.1); S('stamp', T('Feeling') - 0.05); },
  draw(ctx, sc, t, lt) {
    const tf = T('Feeling') - 0.1, q = 1 - prog(t, tf - 0.1, tf + 0.1);
    if (q > 0) slam(ctx, t, sc.T.at + 0.05, '?', 540, 900, 520 * q, C.yellow);
    if (t > tf) { fingertip(ctx, 540, 1000, 0.9 * popIn(t, tf, 2.4, 0.5), 1, t, { vib: 1 }); sparks(ctx, t, tf + 0.05, 540, 860, C.yellow, { r0: 260, r1: 420, len: 70, n: 12 }); }
  },
  ui(ctx, sc, t) { slam(ctx, t, sc.T.at + 0.05, 'SO WHAT ARE THEY FOR?', 540, 300, 76, C.white, { t1: T('Feeling') - 0.1 }); slam(ctx, t, T('Feeling') - 0.08, 'FEELING.', 540, 330, 170, C.yellow, { rot: -0.04 }); },
  review: (sc) => [T('Feeling') + 0.3],
};

PPKIT.scenes.robot = {
  bg: C.mint,
  from: () => [540, 900],
  sfx(sc, S) { S('pop', T('Paris')); S('robot', T('robot') - 0.1); S('rumble', T('sliding')); S('riser', T('hundred') - 0.4); S('stamp', T('hundred')); S('ding', T('sensors')); },
  draw(ctx, sc, t, lt) {
    const sx = 540 + Math.sin((t - sc.T.at) * 2.2) * 160;
    // bumpy surface
    flat(ctx, (c) => { c.moveTo(80, 900); for (let i = 0; i <= 40; i++) c.lineTo(80 + i * 23, 870 - (i % 2) * 22); c.lineTo(1000, 960); c.lineTo(80, 960); c.closePath(); }, C.navy);
    // robot finger (metal) with ridges
    ctx.save(); ctx.translate(sx, 700); flat(ctx, (c) => { c.moveTo(-130, -260); c.lineTo(-130, 120); c.arc(0, 120, 130, Math.PI, 0, true); c.lineTo(130, -260); c.closePath(); }, '#b8c2cc');
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = '#7d8a97'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 120, 30 + i * 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    ctx.fillStyle = C.ink; [[-45, -140], [45, -140]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 18, 0, TAU); ctx.fill(); }); ctx.restore();
    // vibration graph: smooth vs ridged
    const gy = 1210, kk = prog(t, T('sliding') - 0.2, T('sliding') + 0.6), big = ease.out(prog(t, T('hundred') - 0.4, T('hundred') + 0.2));
    flat(ctx, rect(540, gy, 900, 300, 30), C.white);
    waveLine(ctx, 130, gy - 60, 950, gy - 60, t, { amp: 8, cycles: 10, col: C.grey, w: 8, k: kk, speed: 20 });
    waveLine(ctx, 130, gy + 50, 950, gy + 50, t, { amp: mix(10, 80, big), cycles: 10, col: C.red, w: 10, k: kk, speed: 20 });
    txt(ctx, 'SMOOTH', 220, gy - 120, 30, C.grey); txt(ctx, 'RIDGES', 220, gy + 130, 30, C.red);
  },
  ui(ctx, sc, t) {
    label(ctx, t, T('Paris') - 0.05, sc.T.end, 'PARIS · 2009', 540, 220, { size: 52 });
    label(ctx, t, T('robot') - 0.05, T('hundred') - 0.3, 'ROBOT FINGERTIP', 540, 340, { size: 48, bg: C.ink, fg: C.white });
    counter(ctx, t, T('hundred') - 0.3, T('hundred') + 0.3, 1, 100, 540, 350, 160, C.yellow, { fmt: (n) => `×${Math.round(n)}`, stroke: 18 });
    label(ctx, t, T('sensors') - 0.05, sc.T.end, 'TOUCH SENSORS LOVE THIS BUZZ', 540, 1440, { size: 44, bg: C.yellow });
  },
  review: (sc) => [T('robot') + 0.3, T('sliding') + 0.6, T('hundred') + 0.5, T('sensors') + 0.4],
};

PPKIT.scenes.amp = {
  bg: C.orange,
  from: () => [540, 1000],
  sfx(sc, S) { S('stamp', T('amplifiers') - 0.05); S('rumble', T('vibrations') - 0.1); S('ding', T('feel#2')); },
  draw(ctx, sc, t, lt) {
    fingertip(ctx, 400, 1020, 0.95, 1, t, { vib: 0.6 });
    const k = env(t, T('amplifiers') - 0.15);
    ctx.save(); ctx.translate(790, 820); ctx.scale(k, k);
    flat(ctx, (c) => { c.moveTo(-60, -50); c.lineTo(0, -50); c.lineTo(80, -120); c.lineTo(80, 120); c.lineTo(0, 50); c.lineTo(-60, 50); c.closePath(); }, C.ink);
    ctx.restore();
    for (let i = 0; i < 3; i++) if (k > 0.5) { ctx.save(); ctx.strokeStyle = C.white; ctx.lineWidth = 14; ctx.lineCap = 'round'; const r = 60 + i * 50 + ((t * 120) % 50); ctx.globalAlpha = 1 - ((t * 120) % 50) / 50 * (i === 2 ? 1 : 0); ctx.beginPath(); ctx.arc(870, 820, r, -0.6, 0.6); ctx.stroke(); ctx.restore(); }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('amplifiers') - 0.1, 'TINY', 540, 270, 120, C.white); slam(ctx, t, T('amplifiers'), 'AMPLIFIERS', 540, 400, 130, C.yellow, { rot: -0.03 });
    label(ctx, t, T('vibrations') - 0.05, 1e9, 'WORLD → VIBRATIONS → FEELING', 540, 1440, { size: 42, bg: C.ink, fg: C.white });
  },
  review: (sc) => [T('amplifiers') + 0.4, END_HIT + 0.4],
};
