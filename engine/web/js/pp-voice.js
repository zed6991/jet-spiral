// Pop kit: "Your Recorded Voice Is the Real You" (shorts/voice-real).
'use strict';

const T = (s) => cue(s);
PPKIT.accent = C.yellow;

function phone(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? 0);
  flat(ctx, rect(0, 0, 360, 700, 60), C.ink);
  flat(ctx, rect(0, 0, 320, 640, 44), o.screen ?? C.white, { shadow: false });
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(0, -200, 34 + 6 * Math.sin(t * 6), 0, TAU); ctx.fill();
  txt(ctx, o.label ?? 'REC', 0, -120, 40, C.ink);
  for (let i = 0; i < 9; i++) { const h = (o.flat ? 18 : 30 + 110 * Math.abs(Math.sin(t * 9 + i * 1.7)) * (0.5 + 0.5 * Math.sin(i))) * (o.bass && i < 3 ? o.bass : 1);
    ctx.fillStyle = o.barCol?.(i) ?? C.blue; ctx.beginPath(); ctx.roundRect(-128 + i * 32 - 10, 80 - h / 2, 20, h, 10); ctx.fill(); }
  ctx.restore();
}
function ear(ctx, x, y, s, col = '#f4b393') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); flat(ctx, (c) => c.ellipse(0, 0, 40, 62, 0, 0, TAU), col, { sy: 6 }); ctx.lineWidth = 9; ctx.strokeStyle = shade('#f4b393', -0.25); ctx.beginPath(); ctx.arc(2, -4, 22, -1.2, 2.2); ctx.stroke(); ctx.restore(); }
function skull(ctx, x, y, s, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = k;
  flat(ctx, (c) => { c.ellipse(0, -40, 150, 140, 0, 0, TAU); }, C.cream, { shadow: false });
  flat(ctx, rect(40, 95, 150, 70, 30), C.cream, { shadow: false });
  ctx.fillStyle = C.ink; [[-10, -40], [80, -40]].forEach(([a, b]) => { ctx.beginPath(); ctx.ellipse(a + 20, b, 34, 40, 0, 0, TAU); ctx.fill(); });
  ctx.restore();
}
function cochlea(ctx, x, y, r, t, k, col = C.yellow) {
  if (k <= 0) return;
  const pts = sample((u) => { const a = u * TAU * 2.4, rr = r * (1 - u * 0.85); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }, 80);
  drawOn(ctx, pts, k, 16, col);
}
function micIcon(ctx, x, y, s, col = C.white) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  flat(ctx, rect(0, -60, 120, 200, 60), col);
  ctx.lineWidth = 18; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -40, 100, 0.15 * Math.PI, 0.85 * Math.PI); ctx.moveTo(0, 60); ctx.lineTo(0, 140); ctx.moveTo(-60, 140); ctx.lineTo(60, 140); ctx.stroke();
  ctx.restore();
}
function cross(ctx, x, y, r, k, col = C.red) { if (k <= 0) return; drawOn(ctx, [[x - r, y - r], [x + r, y + r]], clamp(k * 2), 26, col); drawOn(ctx, [[x + r, y - r], [x - r, y + r]], clamp(k * 2 - 1), 26, col); }

PPKIT.scenes.hook = {
  bg: C.red,
  sfx(sc, S) { S('pop', 0.05); S('buzz', T('recording') - 0.05); S('stamp', T('real') - 0.05); S('ding', T('you') + 0.2); },
  cam: (sc, t) => ({ s: 1 + 0.25 * (1 - ease.out(clamp(t / 0.6))) }),
  draw(ctx, sc, t) {
    const cringe = t > T('recording') - 0.1 && t < T("That's") + 0.1;
    phone(ctx, 330, 900, 0.9 + 0.03 * Math.sin(t * 8), t, { rot: -0.08 + wobble(t, 0.05, 4, 3) * 0.1 });
    for (let i = 0; i < 3; i++) ring(ctx, (t + i * 0.25) % 0.75, 0, 520, 760, C.white, { r0: 60, r1: 260, life: 0.75, w: 10 });
    bust(ctx, 780, 1080, 1.05, C.blue, '#ffd2b8', { f: -1, hair: '#5a3b2b', open: cringe ? 0 : 0.6, mouth: !cringe });
    if (cringe) { ctx.save(); ctx.lineWidth = 12; ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(700, 1010); ctx.lineTo(735, 1025); ctx.lineTo(700, 1040); ctx.moveTo(705, 1090); for (let i = 0; i < 5; i++) ctx.lineTo(715 - i * 14, 1090 + (i % 2 ? -10 : 10)); ctx.stroke(); ctx.restore(); }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, 0.08, 'UGH, MY VOICE?', 540, 300, 96, C.white, { t1: T("That's") - 0.05 });
    slam(ctx, t, T("That's") - 0.1, "THAT'S THE", 540, 260, 110, C.white);
    slam(ctx, t, T('real') + 0.05, 'REAL YOU', 540, 390, 150, C.yellow, { rot: -0.04 });
  },
  review: () => [0.3, 1.0, 2.0],
};

PPKIT.scenes.two = {
  bg: C.blue,
  from: () => [330, 900],
  sfx(sc, S) { S('pop', T('two') - 0.05); S('draw', T('air') - 0.2); S('pop', T('everyone')); },
  draw(ctx, sc, t, lt) {
    bust(ctx, 420, 1100, 1.45, C.orange, '#ffd2b8', { hair: '#5a3b2b', open: 0.5 + 0.5 * Math.abs(Math.sin(t * 10)) });
    ear(ctx, 290, 1020, 1.3);
    const ka = prog(t, T('air') - 0.3, T('air') + 0.4, ease.out), P0 = [560, 1000], P1 = [760, 420], P2 = [280, 940];
    drawOn(ctx, sample((u) => [(1 - u) * (1 - u) * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0], (1 - u) * (1 - u) * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1]], 60), ka, 14, C.white, { head: 30, dash: [2, 26] });
    const ke = env(t, T('everyone') - 0.1);
    for (let i = 0; i < 2; i++) { ctx.save(); ctx.globalAlpha = clamp(ke); bust(ctx, 830 + i * 120, 1290 + i * 50, 0.5 * ke, [C.mint, C.yellow][i], '#ffd2b8', { f: -1, mouth: false }); ctx.restore(); }
    if (ke > 0) waveLine(ctx, 570, 1020, 770, 1200, t, { amp: 16, cycles: 4, col: C.white, w: 8, k: clamp(ke) });
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('two') - 0.05, '2 WAYS', 540, 330, 170, C.yellow);
    label(ctx, t, T('air'), sc.T.end, '1. THROUGH THE AIR', 540, 500, { size: 52 });
  },
  review: (sc) => [T('two') + 0.3, T('everyone') + 0.4],
};

PPKIT.scenes.bone = {
  bg: C.violet,
  from: () => [340, 990],
  sfx(sc, S) { S('hum', sc.T.at + 0.1); S('pop', T('bones')); S('ding', T('inner')); S('hum', T('deeper') - 0.1); S('stamp', T('richer')); },
  cam: (sc, t, lt) => ({ x: 470, y: 980, s: 1.25 }),
  draw(ctx, sc, t, lt) {
    bust(ctx, 470, 1060, 1.35, C.orange, '#ffd2b8', { hair: '#5a3b2b', open: 0.5 + 0.5 * Math.abs(Math.sin(t * 10)) });
    skull(ctx, 470, 980, 1.25, clamp(prog(t, sc.T.at, sc.T.at + 0.4)) * 0.92);
    const tb = T('bones') - 0.1;
    for (let i = 0; i < 4; i++) ring(ctx, (t - tb + i * 0.2) % 0.8, 0, 600, 1100, C.yellow, { r0: 20, r1: 230, life: 0.8, w: 12 });
    cochlea(ctx, 330, 980, 70, t, prog(t, T('inner') - 0.2, T('inner') + 0.4, ease.out));
  },
  ui(ctx, sc, t) {
    label(ctx, t, sc.T.at + 0.1, sc.T.end, '2. THROUGH YOUR SKULL', 540, 330, { size: 52, bg: C.yellow });
    label(ctx, t, T('inner'), T('deeper') - 0.1, 'INNER EAR', 300, 760, { size: 44 });
    slam(ctx, t, T('deeper') - 0.05, 'DEEPER', 540, 1330, 120, C.white, { rot: -0.04 });
    slam(ctx, t, T('richer') - 0.05, '+ RICHER', 560, 1450, 96, C.yellow, { rot: -0.04 });
  },
  review: (sc) => [T('bones') + 0.3, T('inner') + 0.3, T('richer') + 0.3],
};

PPKIT.scenes.radio = {
  bg: C.yellow,
  from: () => [540, 1000],
  sfx(sc, S) { S('radio', T('radio') - 0.3); S('pop', T('head') - 0.05); },
  draw(ctx, sc, t, lt) {
    const on = popIn(t, T('radio') - 0.2, 2.6, 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(on, on); ctx.rotate(-0.05);
    flat(ctx, rect(0, 0, 520, 170, 30), on > 0.5 && Math.sin(t * 8) > -0.6 ? C.red : shade(C.red, -0.3)); txt(ctx, 'ON AIR', 0, 6, 100, C.white); ctx.restore();
    bust(ctx, 460, 1150, 1.15, C.navy, '#ffd2b8', { hair: '#5a3b2b', open: 0.4 + 0.4 * Math.abs(Math.sin(t * 9)) });
    ctx.save(); ctx.translate(720, 1060); ctx.rotate(0.35); micIcon(ctx, 0, 0, 0.8, C.ink); ctx.restore();
    for (let i = 0; i < 3; i++) waveLine(ctx, 160, 820 + i * 50, 920, 820 + i * 50, t + i * 0.3, { amp: 26, cycles: 2.2, w: 12, col: shade(C.yellow, -0.3), speed: 6 });
  },
  ui(ctx, sc, t) { slam(ctx, t, T('head') - 0.1, 'IN YOUR HEAD:', 540, 300, 100, C.ink, { shadow: 'rgba(0,0,0,0.12)' }); label(ctx, t, T('radio'), sc.T.end, 'RADIO HOST', 540, 1430, { size: 60, bg: C.ink, fg: C.yellow }); },
  review: (sc) => [T('radio') + 0.4],
};

PPKIT.scenes.rec = {
  bg: C.mint,
  from: () => [540, 900],
  sfx(sc, S) { S('mic', T('recording#2') - 0.1); S('pop', T('air#2')); S('buzz', T('No bone') - 0.05); S('buzz', T('No bass') - 0.05); },
  draw(ctx, sc, t, lt) {
    const nb = T('No bass') - 0.1, drop = ease.out(prog(t, nb, nb + 0.5));
    phone(ctx, 540, 900, 1.0, t, { bass: 1 - drop * 0.92, label: 'REC', barCol: (i) => (i < 3 ? (drop > 0.5 ? C.grey : C.violet) : C.blue) });
    const ka = prog(t, T('air#2') - 0.2, T('air#2') + 0.3, ease.out);
    waveLine(ctx, 120, 580, 400, 700, t, { amp: 22, cycles: 3, col: C.white, w: 12, k: ka });
    label(ctx, t, T('air#2'), sc.T.end, 'AIR ✓', 220, 520, { size: 52 });
    const kb = env(t, T('No bone') - 0.15);
    if (kb > 0) { ctx.save(); ctx.translate(880, 600); ctx.scale(kb, kb); flat(ctx, (c) => { c.roundRect(-110, -26, 220, 52, 26); c.arc(-110, -26, 34, 0, TAU); c.arc(-110, 26, 34, 0, TAU); c.moveTo(110, -26); c.arc(110, -26, 34, 0, TAU); c.moveTo(110, 26); c.arc(110, 26, 34, 0, TAU); }, C.cream); cross(ctx, 0, 0, 120, prog(t, T('No bone'), T('No bone') + 0.3)); ctx.restore(); }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, sc.T.at + 0.1, 'A RECORDING HEARS', 540, 240, 80, C.ink, { shadow: 'rgba(0,0,0,0.12)' });
    slam(ctx, t, sc.T.at + 0.3, 'ONLY THE AIR', 540, 370, 104, C.white);
    slam(ctx, t, T('No bass') - 0.05, 'NO BASS', 540, 1400, 140, C.red, { rot: -0.05, stroke: 18, strokeCol: C.white });
  },
  review: (sc) => [T('air#2') + 0.3, T('No bone') + 0.3, T('No bass') + 0.5],
};

PPKIT.scenes.end = {
  bg: C.red,
  from: () => [540, 900],
  sfx(sc, S) { S('mic', sc.T.at + 0.05); S('buzz', T('microphone') - 0.05); S('riser', T('first') - 0.3); S('stamp', T('everyone#2') - 0.05); },
  draw(ctx, sc, t, lt) {
    const tm = T('microphone'), k1 = 1 - prog(t, T('first') - 0.3, T('first'));
    if (k1 > 0) { ctx.save(); ctx.globalAlpha = k1; micIcon(ctx, 540, 900, 1.6 * popIn(t, sc.T.at), C.white); cross(ctx, 540, 860, 220, prog(t, tm - 0.1, tm + 0.3)); ctx.restore(); }
    const k2 = popIn(t, T('first') - 0.2, 2.2, 0.6);
    if (k2 > 0) {
      ctx.save(); ctx.globalAlpha = clamp(k2 * 1.4);
      phone(ctx, 540, 1000, 0.75 * k2, t);
      [[200, 760, C.blue], [880, 760, C.mint], [200, 1250, C.yellow], [880, 1250, C.violet]].forEach(([x, y, c], i) => { bust(ctx, x, y, 0.42 * clamp(popIn(t, T('first') + i * 0.12)), c, '#ffd2b8', { f: x < 540 ? 1 : -1, mouth: false }); });
      ctx.restore();
    }
  },
  ui(ctx, sc, t) {
    slam(ctx, t, T('microphone') - 0.05, "IT'S NOT THE MIC", 540, 330, 100, C.white, { t1: T('first') - 0.1 });
    slam(ctx, t, T('first') - 0.05, "THAT'S HOW", 540, 280, 110, C.white);
    slam(ctx, t, T('everyone#2') - 0.1, 'EVERYONE HEARS YOU', 540, 400, 92, C.yellow, { rot: -0.03 });
  },
  review: (sc) => [T('microphone') + 0.3, T('everyone#2') + 0.5, END_HIT + 0.4],
};
