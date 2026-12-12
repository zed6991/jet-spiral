// Pop kit: "Guinness Bubbles Don't Sink" (shorts/guinness-bubbles).
'use strict';

const T = (s) => cue(s);
PPKIT.accent = C.yellow;
const BEER = '#2a160e', HEAD = '#f2e2c4', GY0 = 560, GY1 = 1380;

// half-width of the glass at height y; flip 0 = wider at top (pint), 1 = narrower at top
const halfW = (y, flip = 0) => { const u = (GY1 - y) / (GY1 - GY0); return mix(150 + u * 75, 225 - u * 75, flip); };
function glass(ctx, x, flip = 0, o = {}) {
  ctx.save(); ctx.translate(x - 540, 0);
  const path = (c, pad = 0) => { c.moveTo(540 - halfW(GY0, flip) - pad, GY0 - 20 - pad); c.lineTo(540 - halfW(GY1, flip) - pad, GY1 + pad); c.quadraticCurveTo(540, GY1 + 30 + pad, 540 + halfW(GY1, flip) + pad, GY1 + pad); c.lineTo(540 + halfW(GY0, flip) + pad, GY0 - 20 - pad); c.closePath(); };
  flat(ctx, (c) => path(c, 18), alpha(C.white, 0.55), { sy: 18 });
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  ctx.fillStyle = BEER; ctx.fillRect(0, GY0 - 40, W, GY1 - GY0 + 100);
  if (o.inside) o.inside(ctx);
  ctx.fillStyle = HEAD; ctx.fillRect(0, GY0 - 40, W, 110 + Math.sin(o.t * 2) * 4);
  ctx.restore();
  ctx.strokeStyle = alpha(C.white, 0.85); ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(540 - halfW(GY0, flip) + 30, GY0 + 120); ctx.lineTo(540 - halfW(GY1, flip) + 34, GY1 - 120); ctx.stroke();
  ctx.restore();
}
// deterministic bubble flow: middle rises, near-wall sinks (or rises when flipped)
function bubbles(ctx, t, o = {}) {
  const flip = o.flip ?? 0, n = o.n ?? 140, cx = o.x ?? 540;
  for (let i = 0; i < n; i++) {
    const f = hash(i) * 2 - 1, af = Math.abs(f), ph = hash(i + 77), r = 3.5 + hash(i + 5) * 3.5;
    const wall = af > 0.72, up = !wall || flip > 0.5;
    const sp = (wall ? 0.16 : 0.22) * (0.8 + hash(i + 9) * 0.4);
    const u = (t * sp + ph) % 1, y = up ? GY1 - 20 - u * (GY1 - GY0 - 40) : GY0 + 80 + u * (GY1 - GY0 - 100);
    const x = cx + f * (halfW(y, flip) - 18) + Math.sin(t * 3 + i) * 3;
    ctx.fillStyle = o.col ? o.col(wall, up) : alpha(HEAD, 0.85); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

PPKIT.scenes.hook = {
  bg: C.blue,
  sfx(sc, S) { S('pour', 0.0); S('fizzB', 0.4); S('pop', T('rise') - 0.05); S('stamp', T('sink') - 0.05); },
  cam: (sc, t) => ({ y: 980, s: 1.25 - 0.25 * ease.out(clamp(t / 1.2)) }),
  draw(ctx, sc, t) {
    glass(ctx, 540, 0, { t, inside: (c) => bubbles(c, t) });
    const kr = prog(t, T('rise') - 0.15, T('rise') + 0.35, ease.out), ks = prog(t, T('sink') - 0.25, T('sink') + 0.3, ease.out);
    arrowOn(ctx, 540, 1250, 540, 760, kr, C.yellow, 20);
    arrowOn(ctx, 310, 760, 330, 1250, ks, C.red, 20); arrowOn(ctx, 770, 760, 750, 1250, ks, C.red, 20);
  },
  ui(ctx, sc, t) { slam(ctx, t, 0.06, 'BUBBLES RISE…', 540, 290, 110, C.white, { t1: T('sink') - 0.2 }); slam(ctx, t, T('sink') - 0.15, 'SO WHY DO THESE', 540, 270, 90, C.white); slam(ctx, t, T('sink') - 0.05, 'SINK?', 540, 400, 170, C.yellow, { rot: -0.05 }); },
  review: () => [0.3, 1.0, 2.2],
};

PPKIT.scenes.dont = {
  bg: C.yellow,
  from: () => [330, 1000],
  sfx(sc, S) { S('buzz', sc.T.at + 0.05); S('pop', T('still')); S('stamp', T('2012')); S('pop', T('Ireland')); },
  cam: (sc, t, lt) => ({ x: mix(450, 540, ease.inOut(prog(t, T('2012') - 0.3, T('2012') + 0.3))), y: mix(1000, 980, ease.inOut(prog(t, T('2012') - 0.3, T('2012') + 0.3))), s: mix(1.7, 1, ease.inOut(prog(t, T('2012') - 0.3, T('2012') + 0.3))) }),
  draw(ctx, sc, t, lt) {
    glass(ctx, 540, 0, { t, inside: (c) => {
      bubbles(c, t);
      // the beer around the wall flows down; one bubble is held up against it
      for (let i = 0; i < 6; i++) { const y = 700 + ((t * 160 + i * 110) % 600), x = 540 - halfW(y) + 50; drawOn(c, [[x, y], [x - 4, y + 60]], 1, 10, alpha('#c08552', 0.95), { head: 16 }); }
      flat(c, circ(425, 1000 + Math.sin(t * 3) * 4, 34), HEAD, { shadow: false });
      drawOn(c, [[425, 950], [425, 840]], popIn(t, T('still') - 0.1), 12, C.yellow, { head: 22 });
    } });
  },
  ui(ctx, sc, t) {
    slam(ctx, t, sc.T.at + 0.03, "THEY DON'T.", 540, 300, 140, C.white, { stroke: 18, t1: T('2012') - 0.2 });
    label(ctx, t, T('still') - 0.05, T('2012') - 0.2, 'STILL RISING ↑', 540, 1430, { size: 56, bg: C.ink, fg: C.yellow });
    slam(ctx, t, T('2012') - 0.05, '2012', 540, 290, 150, C.white, { stroke: 16 });
    label(ctx, t, T('Ireland') - 0.05, sc.T.end, 'IRELAND · MATHS', 540, 420, { size: 52 });
  },
  review: (sc) => [T('still') + 0.3, T('Ireland') + 0.4],
};

PPKIT.scenes.loop = {
  bg: C.blue,
  from: () => [540, 1000],
  sfx(sc, S) { S('draw', T('rise#2') - 0.2); S('pop', T('drag')); S('draw', T('down') - 0.3); S('pop', T('sides')); },
  draw(ctx, sc, t, lt) {
    glass(ctx, 540, 0, { t, inside: (c) => bubbles(c, t) });
    const ku = prog(t, T('rise#2') - 0.3, T('drag') + 0.3, ease.out), kd = prog(t, T('down') - 0.4, T('sides') + 0.2, ease.out);
    arrowOn(ctx, 540, 1280, 540, 720, ku, C.yellow, 22);
    drawOn(ctx, sample((u) => [540 - Math.sin(u * Math.PI / 2) * 190, 700 - Math.sin(u * Math.PI) * 60 * 0 + u * 60], 20), kd, 16, C.white, { head: 0 });
    drawOn(ctx, sample((u) => [540 + Math.sin(u * Math.PI / 2) * 190, 700 + u * 60], 20), kd, 16, C.white, { head: 0 });
    arrowOn(ctx, 350, 780, 320, 1260, clamp(kd * 1.5 - 0.3), C.white, 18); arrowOn(ctx, 730, 780, 760, 1260, clamp(kd * 1.5 - 0.3), C.white, 18);
  },
  ui(ctx, sc, t) { label(ctx, t, T('drag') - 0.05, sc.T.end, 'UP THE MIDDLE', 540, 300, { size: 58, bg: C.yellow }); label(ctx, t, T('sides') - 0.05, sc.T.end, 'DOWN THE SIDES', 540, 420, { size: 58 }); },
  review: (sc) => [T('drag') + 0.3, T('sides') + 0.4],
};

PPKIT.scenes.wall = {
  bg: C.mint,
  from: () => [540, 1000],
  sfx(sc, S) { S('pop', T('wider')); S('draw', T('wall') - 0.1); S('pop', T('fewer')); S('stamp', T('heavier') - 0.05); },
  cam: (sc, t, lt) => ({ x: mix(540, 420, ease.inOut(prog(t, T('wall') - 0.3, T('wall') + 0.3))), y: 960, s: mix(1, 1.45, ease.inOut(prog(t, T('wall') - 0.3, T('wall') + 0.3))) }),
  draw(ctx, sc, t, lt) {
    const kh = prog(t, T('fewer') - 0.2, T('fewer') + 0.4);
    glass(ctx, 540, 0, { t, inside: (c) => {
      bubbles(c, t, { col: (wall) => (wall && kh > 0 ? alpha(HEAD, 0.25) : alpha(HEAD, 0.85)) });
      if (kh > 0) { c.save(); c.globalAlpha = 0.55 * kh; c.fillStyle = '#120804'; c.beginPath(); c.moveTo(540 - halfW(GY0), GY0); c.lineTo(540 - halfW(GY1), GY1); c.lineTo(540 - halfW(GY1) + 70, GY1); c.lineTo(540 - halfW(GY0) + 40, GY0); c.fill(); c.restore(); }
    } });
    const kw = prog(t, T('wider') - 0.2, T('wider') + 0.4, ease.out);
    drawOn(ctx, [[540 - halfW(GY1) - 40, GY1], [540 - halfW(GY0) - 40, GY0]], kw, 12, C.yellow, { dash: [24, 18] });
    drawOn(ctx, [[540 + halfW(GY1) + 40, GY1], [540 + halfW(GY0) + 40, GY0]], kw, 12, C.yellow, { dash: [24, 18] });
    const kd = prog(t, T('heavier') - 0.2, T('heavier') + 0.4, ease.out);
    arrowOn(ctx, 360, 800, 330, 1200, kd, C.red, 20);
  },
  ui(ctx, sc, t) { label(ctx, t, T('wider') - 0.05, T('fewer') - 0.15, 'WIDER AT THE TOP', 540, 300, { size: 56 }); label(ctx, t, T('fewer') - 0.05, sc.T.end, 'FEWER BUBBLES BY THE WALL', 540, 300, { size: 46, bg: C.ink, fg: C.white }); slam(ctx, t, T('heavier') - 0.08, 'HEAVIER → SINKS', 540, 1440, 90, C.white, { stroke: 14, rot: -0.03 }); },
  review: (sc) => [T('wider') + 0.3, T('fewer') + 0.4, T('heavier') + 0.5],
};

PPKIT.scenes.tiny = {
  bg: C.orange,
  from: () => [330, 1000],
  sfx(sc, S) { S('pop', T('tiny') - 0.05); S('fizzB', T('swept') - 0.1); S('whooshDown', T('swept')); },
  draw(ctx, sc, t, lt) {
    flat(ctx, rect(540, 960, 860, 900, 60), BEER);
    for (let i = 0; i < 10; i++) { const y = 560 + ((t * 260 + i * 90) % 860); drawOn(ctx, [[180 + i * 76, y], [180 + i * 76, y + 70]], 1, 10, alpha('#8a5a3b', 0.9), { head: 16 }); }
    const yb = 1250 - ((t - sc.T.at) * 160) % 620; flat(ctx, circ(330, yb, 95), alpha(HEAD, 0.95), { shadow: false }); txt(ctx, 'BIG', 330, yb, 44, BEER);
    const ts = T('swept') - 0.2, yt = 700 + Math.max(0, t - ts) * 420; flat(ctx, circ(760, Math.min(1320, yt), 26), HEAD, { shadow: false });
    if (t < ts + 1.2) drawOn(ctx, [[760, Math.min(1320, yt) - 40], [760, Math.min(1320, yt) - 110]], 1, 8, C.yellow, { head: 14 });
  },
  ui(ctx, sc, t) { slam(ctx, t, T('tiny') - 0.1, 'TINY BUBBLES', 540, 290, 110, C.white); label(ctx, t, T('tiny'), sc.T.end, 'LAGER: PUSHES THROUGH', 330, 430, { size: 38 }); label(ctx, t, T('swept') - 0.1, sc.T.end, 'GUINNESS: SWEPT DOWN', 760, 1460, { size: 40, bg: C.yellow }); },
  review: (sc) => [T('tiny') + 0.3, T('swept') + 0.6],
};

PPKIT.scenes.end = {
  bg: C.violet,
  from: () => [540, 1000],
  sfx(sc, S) { S('whoosh', T('glass#2') - 0.1); S('clink', T('shape')); S('fizzB', T('go') - 0.2); S('stamp', T('up#2') - 0.05); },
  draw(ctx, sc, t, lt) {
    const fk = ease.inOut(prog(t, T('glass#2') - 0.2, T('shape') + 0.2));
    glass(ctx, 540, fk, { t, inside: (c) => bubbles(c, t, { flip: fk }) });
    const ku = prog(t, T('go') - 0.3, T('up#2') + 0.2, ease.out);
    arrowOn(ctx, 540 - halfW(GY1, 1) + 30, 1260, 540 - halfW(GY0, 1) + 30, 760, ku, C.yellow, 18); arrowOn(ctx, 540 + halfW(GY1, 1) - 30, 1260, 540 + halfW(GY0, 1) - 30, 760, ku, C.yellow, 18);
  },
  ui(ctx, sc, t) { slam(ctx, t, T('glass#2') - 0.1, 'FLIP THE GLASS', 540, 290, 110, C.white, { t1: T('go') - 0.15 }); slam(ctx, t, T('go') - 0.1, "THEY'D GO", 540, 270, 110, C.white); slam(ctx, t, T('up#2') - 0.05, 'UP ↑', 540, 410, 170, C.yellow, { rot: -0.04 }); },
  review: (sc) => [T('shape') + 0.3, END_HIT + 0.4],
};
