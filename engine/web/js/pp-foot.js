// Pop kit: "Your Foot Doesn't Fall Asleep" (shorts/foot-asleep).
'use strict';

const T = (s) => cue(s);
PPKIT.accent = C.yellow;
const SKINF = '#ffcfb3';

function foot(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.f ?? 1), s); ctx.rotate(o.rot ?? 0);
  const col = o.col ?? SKINF;
  flat(ctx, (c) => { c.moveTo(-90, -320); c.lineTo(-90, 40); c.quadraticCurveTo(-110, 150, 10, 150); c.lineTo(250, 150); c.quadraticCurveTo(300, 150, 300, 100); c.quadraticCurveTo(300, 40, 200, 30); c.lineTo(80, 10); c.lineTo(80, -320); c.closePath(); }, col);
  [[290, 60, 30], [245, 40, 26], [205, 30, 22], [170, 24, 19], [138, 20, 17]].forEach(([a, b, r]) => flat(ctx, circ(a, b, r), shade(col.startsWith('#') ? col : SKINF, -0.06), { shadow: false }));
  if (o.mask) { flat(ctx, rect(150, 70, 180, 50, 25), C.navy, { shadow: false }); }
  ctx.restore();
}
function brainIcon(ctx, x, y, s, col = C.pink) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  flat(ctx, (c) => { [[-60, -20, 80], [40, -40, 85], [80, 30, 70], [-30, 40, 75]].forEach(([a, b, r]) => { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); }); }, col);
  ctx.strokeStyle = shade(C.pink, -0.25); ctx.lineWidth = 9; ctx.lineCap = 'round';
  [[[-90, -20], [-40, -50], [0, -10]], [[20, -60], [60, -20], [100, -40]], [[-50, 40], [0, 20], [40, 60]]].forEach((p) => { ctx.beginPath(); ctx.moveTo(...p[0]); ctx.quadraticCurveTo(...p[1], ...p[2]); ctx.stroke(); });
  ctx.restore();
}
// nerve cable from a to b (quadratic through c); pinch at u0 squeezes it
function nervePath(a, c, b) { return (u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]; }
function cable(ctx, f, k, t, o = {}) {
  const pts = sample(f, 80);
  drawOn(ctx, pts, k, o.w ?? 34, o.col ?? C.yellow);
  if (o.pinch != null) { const p = f(o.pinch); flat(ctx, rect(p[0], p[1], 120, 34 * (1 - (o.squeeze ?? 0) * 0.8) + 4, 12), C.yellow, { shadow: false }); }
}
// message dots travelling along the cable; stop before u stop when blocked
function messages(ctx, f, t, o = {}) {
  for (let i = 0; i < (o.n ?? 8); i++) {
    let u = ((t * (o.speed ?? 0.35) + i / (o.n ?? 8)) % 1); if (o.dir === -1) u = 1 - u;
    if (o.stop != null && (o.dir === -1 ? u < o.stop : u > o.stop)) u = o.stop + (o.dir === -1 ? 1 : -1) * (i * 0.012);
    const p = f(u); flat(ctx, circ(p[0], p[1], 16), o.col ?? C.white, { shadow: false });
  }
}

const NERVE = nervePath([660, 1330], [430, 900], [560, 560]);

PPKIT.scenes.hook = {
  bg: C.blue,
  sfx(sc, S) { S('pop', 0.05); S('buzz', T("doesn't") - 0.05); S('zap', T('disconnected') - 0.1); S('stamp', T('disconnected')); },
  cam: (sc, t) => ({ s: 1.2 - 0.2 * ease.out(clamp(t / 0.8)) }),
  draw(ctx, sc, t) {
    const td = T('disconnected') - 0.1, unplug = ease.out(prog(t, td, td + 0.35));
    foot(ctx, 470, 1150, 1.15, { rot: Math.sin(t * 2) * 0.03, mask: t < td });
    brainIcon(ctx, 540, 520, 1.0);
    const plugY = 760 + unplug * 140;
    drawOn(ctx, [[480, 860 + unplug * 130], [480, plugY + 60]], 1, 30, C.yellow);
    drawOn(ctx, [[480, 860], [480, 650]], 1, 30, C.yellow);
    flat(ctx, rect(480, plugY + 60, 90, 70, 16), C.ink);
    flat(ctx, rect(480, 830, 110, 60, 16), C.navy);
    sparks(ctx, t, td + 0.05, 480, 860, C.yellow, { n: 10, r0: 30, r1: 140 });
    if (t < td) for (let i = 0; i < 3; i++) { const u = ((t * 0.6 + i / 3) % 1); txt(ctx, 'Z', 760 + u * 90, 1000 - u * 240, 60 + i * 16, C.white, { shadow: 'rgba(0,0,0,0.2)' }); }
  },
  ui(ctx, sc, t) { slam(ctx, t, 0.06, 'ASLEEP?', 540, 290, 140, C.white, { t1: T("doesn't") - 0.1 }); slam(ctx, t, T("doesn't") - 0.1, 'NOPE.', 540, 290, 160, C.yellow, { t1: T('disconnected') - 0.15, rot: -0.05 }); slam(ctx, t, T('disconnected') - 0.08, 'DISCONNECTED', 540, 300, 120, C.yellow, { rot: -0.04, stroke: 16 }); },
  review: () => [0.3, 1.0, 2.2],
};

PPKIT.scenes.cable = {
  cam: () => ({ y: 930, s: 1.12 }),
  bg: C.yellow,
  from: () => [480, 830],
  sfx(sc, S) { S('squish', T('squash')); S('draw', T('nerve') - 0.2); S('pop', T('cable')); S('blip', T('foot#2')); S('blip', T('brain')); },
  draw(ctx, sc, t, lt) {
    foot(ctx, 600, 1300, 0.7, { col: SKINF });
    brainIcon(ctx, 560, 470, 0.85);
    const kn = prog(t, T('nerve') - 0.3, T('cable') + 0.2, ease.out);
    cable(ctx, NERVE, kn, t);
    if (kn >= 1) { messages(ctx, NERVE, t, { dir: -1, col: C.white }); messages(ctx, NERVE, t + 0.13, { dir: 1, col: C.violet }); }
    const sq = popIn(t, T('squash') - 0.15, 2.6, 0.5);
    if (sq > 0) { const p = NERVE(0.42); ctx.save(); ctx.translate(p[0] - 180, p[1] - 40); ctx.scale(sq, sq); flat(ctx, rect(0, 0, 220, 160, 30), C.ink); txt(ctx, 'YOU', 0, 4, 54, C.yellow); ctx.restore(); }
  },
  ui(ctx, sc, t) { label(ctx, t, T('nerve') - 0.05, sc.T.end, 'NERVE = CABLE', 820, 900, { size: 54, bg: C.ink, fg: C.yellow }); label(ctx, t, T('squash') - 0.05, T('nerve') - 0.1, 'SQUASH!', 300, 760, { size: 60, bg: C.red, fg: C.white }); },
  review: (sc) => [T('squash') + 0.2, T('cable') + 0.4, T('brain') + 0.3],
};

PPKIT.scenes.block = {
  cam: () => ({ y: 930, s: 1.12 }),
  bg: C.violet,
  from: () => [430, 900],
  sfx(sc, S) { S('squish', sc.T.at + 0.1); S('buzz', T('through') - 0.05); S('pop', T('numb')); S('blip', T('loses') - 0.05); },
  draw(ctx, sc, t, lt) {
    const numb = prog(t, T('numb') - 0.2, T('numb') + 0.4);
    foot(ctx, 600, 1300, 0.7, { col: numb > 0 ? `rgb(${Math.round(mix(255, 190, numb))},${Math.round(mix(207, 196, numb))},${Math.round(mix(179, 214, numb))})` : SKINF });
    brainIcon(ctx, 560, 470, 0.85);
    const sq = ease.out(prog(t, sc.T.at, sc.T.at + 0.3));
    cable(ctx, NERVE, 1, t, { pinch: 0.42, squeeze: sq });
    messages(ctx, NERVE, t, { dir: -1, col: C.white, stop: 0.44 });
    const p = NERVE(0.42); ctx.save(); ctx.translate(p[0] - 180, p[1] - 40 + Math.sin(t * 20) * 3); flat(ctx, rect(0, 0, 220, 160, 30), C.ink); txt(ctx, 'YOU', 0, 4, 54, C.yellow); ctx.restore();
    // the brain's body map loses the foot
    const lose = prog(t, T('loses') - 0.2, T('loses') + 0.5);
    if (lose > 0) { ctx.save(); ctx.globalAlpha = 1 - lose * 0.85; foot(ctx, 820, 520, 0.28); ctx.restore(); txt(ctx, '?', 880, 470, 120 * clamp(lose * 2), C.yellow, { shadow: 'rgba(0,0,0,0.2)' }); }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('through') - 0.1, 'SIGNAL BLOCKED', 540, 300, 110, C.white, { rot: -0.03, t1: T('numb') - 0.1 });
    slam(ctx, t, T('numb') - 0.1, 'NUMB', 540, 300, 170, C.sky, { rot: -0.04, t1: T('loses') - 0.1 });
    label(ctx, t, T('loses') - 0.05, sc.T.end, 'FOOT? WHAT FOOT?', 540, 300, { size: 64, bg: C.yellow });
  },
  review: (sc) => [T('through') + 0.3, T('numb') + 0.3, T('loses') + 0.5],
};

PPKIT.scenes.reboot = {
  cam: () => ({ y: 930, s: 1.12 }),
  bg: C.red,
  from: () => [430, 900],
  sfx(sc, S) { S('whooshDown', T('pressure') - 0.05); S('boot', T('reboots') - 0.1); S('zap', T('firing')); S('fizz', T('random')); S('fizz', T('static')); S('stamp', T('pins') - 0.05); },
  draw(ctx, sc, t, lt) {
    foot(ctx, 600, 1300, 0.7, { rot: t > T('pins') - 0.1 ? Math.sin(t * 40) * 0.03 : 0 });
    brainIcon(ctx, 560, 470, 0.85);
    cable(ctx, NERVE, 1, t);
    const lift = ease.in(prog(t, T('pressure') - 0.1, T('pressure') + 0.4)), p = NERVE(0.42);
    if (lift < 1) { ctx.save(); ctx.translate(p[0] - 180 - lift * 200, p[1] - 40 - lift * 900); ctx.rotate(-lift); flat(ctx, rect(0, 0, 220, 160, 30), C.ink); txt(ctx, 'YOU', 0, 4, 54, C.yellow); ctx.restore(); }
    const tr = T('reboots') - 0.1;
    if (t > tr) for (let i = 0; i < 14; i++) { const u = hash(i * 7 + Math.floor(t * 12)) , q = NERVE(u); sparks(ctx, (t * 12) % 1, 0, q[0], q[1], i % 2 ? C.white : C.yellow, { n: 6, r0: 6, r1: 40, len: 18, w: 6, life: 1 }); }
    // brain TV static
    const ts = T('static') - 0.2;
    if (t > ts) { const k = popIn(t, ts, 2.6, 0.6); ctx.save(); ctx.translate(820, 640); ctx.scale(k, k); flat(ctx, rect(0, 0, 260, 200, 26), C.ink);
      for (let i = 0; i < 120; i++) { ctx.fillStyle = hash(i + Math.floor(t * 30) * 131) > 0.5 ? C.white : C.grey; ctx.fillRect(-110 + (i % 12) * 18.5, -80 + Math.floor(i / 12) * 16, 16, 14); } ctx.restore(); }
    const tp = T('pins') - 0.1;
    if (t > tp) for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.25, d = 220 + 30 * Math.sin(t * 30 + i), x = 700 + Math.cos(a) * d, y = 1260 + Math.sin(a) * d * 0.5 - 60; drawOn(ctx, [[x, y], [x - Math.cos(a) * 70, y - Math.sin(a) * 35]], popIn(t, tp + i * 0.04), 10, C.white, { head: 20 }); }
  },
  ui(ctx, sc, t) {
    label(ctx, t, T('reboots') - 0.05, T('static') - 0.15, 'REBOOTING…', 540, 300, { size: 64, bg: C.ink, fg: C.white });
    slam(ctx, t, T('pins') - 0.1, 'PINS', 380, 300, 140, C.white, { rot: -0.06 });
    slam(ctx, t, T('needles') - 0.1, '& NEEDLES', 600, 420, 110, C.yellow, { rot: -0.04 });
  },
  review: (sc) => [T('pressure') + 0.2, T('reboots') + 0.4, T('static') + 0.3, T('needles') + 0.3],
};

PPKIT.scenes.end = {
  bg: C.mint,
  from: () => [600, 1300],
  sfx(sc, S) { S('fizz', sc.T.at + 0.05); S('ding', T('damage')); S('boot', T('logging') - 0.1); S('stamp', T('in') ); },
  draw(ctx, sc, t, lt) {
    foot(ctx, 470, 1050, 1.0, { rot: Math.sin(t * 3) * 0.04 });
    const k = prog(t, T('logging') - 0.3, T('in') + 0.2, ease.inOut);
    flat(ctx, rect(540, 1420, 760, 70, 35), shade(C.mint, -0.3));
    flat(ctx, rect(540 - 380 + 380 * Math.max(0.02, k), 1420, 760 * Math.max(0.02, k), 70, 35), C.white, { shadow: false });
    txt(ctx, `${Math.round(k * 100)}%`, 540, 1420, 44, C.ink);
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('damage') - 0.1, 'NOT DAMAGE ✓', 540, 300, 110, C.white, { t1: T('logging') - 0.15 });
    slam(ctx, t, T('logging') - 0.1, 'LOGGING', 540, 270, 130, C.white); slam(ctx, t, T('back') - 0.05, 'BACK IN', 540, 400, 140, C.yellow, { rot: -0.04 });
  },
  review: (sc) => [T('damage') + 0.3, END_HIT + 0.4],
};
