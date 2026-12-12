// "Your Phone Can't Feel Your Finger" (shorts/touch-glove): capacitive touchscreens, nutshell style.
// hook (cute phone, a finger reaches in, sparks jump) -> grid (glowing see-through wires full of charge) -> body (a person
// full of salty water, charge flows through) -> touch (finger pulls charge away, crosshair finds the spot) -> glove (wool
// mitten: nothing happens) -> sausage (a sausage taps: it works!) -> end (back to the hook)
'use strict';

const TC_GLASS = '#253a6b', TC_WIRE = '#3fd6c6', TC_Q = '#ffbe4d';

function tcText(ctx, str, x, y, size, col, t, at) {
  const k = pop(t, at, 0.35); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${size}px 'Inter'`; ctx.letterSpacing = '-2px';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5; ctx.fillStyle = col; ctx.fillText(str, 0, 0); ctx.restore();
}
function tcLabel(ctx, str, x, y, t, at, col = NS.amber) {
  const k = pop(t, at, 0.3); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = "800 36px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 50; rrect(ctx, -w / 2, -32, w, 64, 32, 'rgba(12,10,40,0.78)'); ctx.fillStyle = col; ctx.fillText(str, 0, 2); ctx.restore();
}
// a cute phone, centred; o.grid 0-1 shows wires, o.pull = {x, y, k} drains charge toward a point
function tcPhone(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -250, -470, 500, 940, 80, '#14112e'); rrect(ctx, -228, -448, 456, 896, 64, TC_GLASS);
  rrect(ctx, -60, -430, 120, 30, 15, '#14112e');
  if (o.grid) {
    ctx.save(); ctx.globalAlpha *= o.grid;
    for (let i = 0; i < 7; i++) { const gx = -195 + i * 65; ctx.strokeStyle = 'rgba(63,214,198,0.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(gx, -420); ctx.lineTo(gx, 420); ctx.stroke(); }
    for (let j = 0; j < 13; j++) { const gy = -390 + j * 65; ctx.strokeStyle = 'rgba(138,107,255,0.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-215, gy); ctx.lineTo(215, gy); ctx.stroke(); }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 13; j++) {
      let px0 = -195 + i * 65, py0 = -390 + j * 65;
      if (o.pull) { const dx = o.pull.x - px0, dy = o.pull.y - py0, d = Math.hypot(dx, dy), k = o.pull.k * clamp(1 - d / 230); px0 += dx * k * 0.85; py0 += dy * k * 0.85; }
      const pulse = 0.7 + 0.3 * Math.sin(t * 6 + i + j);
      ctx.fillStyle = TC_Q; ctx.globalAlpha = o.grid * pulse; ctx.beginPath(); ctx.arc(px0, py0, 9, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  if (o.face) face(ctx, 0, -60, 200, t, 12, o.face);
  ctx.restore();
}
function tcFinger(ctx, x, y, s, t, o = {}) {   // a finger pointing down; tip at (x, y)
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  const col = o.col || NS.peach, sh = o.shade || NS.peachS;
  rrect(ctx, -60, -560, 120, 560, 60, sh); rrect(ctx, -60, -560, 100, 550, 55, col);
  if (o.glove) { rrect(ctx, -68, -560, 136, 570, 66, NS.coral); for (let k = 0; k < 8; k++) rrect(ctx, -68, -540 + k * 64, 136, 18, 9, NS.coralS); }
  else { rrect(ctx, -34, -120, 64, 80, 30, '#ffe0cf'); }
  ctx.restore();
}
function tcSpark(ctx, x, y, t, n = 6, col = TC_Q) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.floor(t * 12) * 0.7, l = 40 + hash(i + Math.floor(t * 12)) * 50; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); ctx.lineTo(x + Math.cos(a + 0.2) * l * 0.6, y + Math.sin(a + 0.2) * l * 0.6); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
}
function tcSausage(ctx, x, y, s, t) {   // a cute sausage, tip at (x, y), pointing down
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.15);
  rrect(ctx, -75, -520, 150, 520, 75, '#b5523b'); rrect(ctx, -75, -520, 120, 510, 70, '#d9714f');
  ctx.strokeStyle = '#8f3a28'; ctx.lineWidth = 8; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-40, -400 + k * 110); ctx.lineTo(30, -430 + k * 110); ctx.stroke(); }
  face(ctx, -5, -300, 90, t, 14, 'happy');
  ctx.restore();
}

// ---------------------------------------------------------------- scenes

function tcHookFrame(ctx, t, T, l1) {
  nsBackground(ctx, t, 0.3);
  tcPhone(ctx, 540, 1010, 0.95, t, { face: 'happy', grid: prog(t, T.elec - 0.1, T.elec + 0.4) * 0.6 });
  const reach = ease.out(prog(t, T.at0 ?? 0, (T.at0 ?? 0) + 0.8));
  tcFinger(ctx, lerp(1000, 700, reach), lerp(450, 760, reach), 1, t, { rot: 0.8 });
  if (t >= T.elec) tcSpark(ctx, 700, 770, t);
  ctx.save(); ctx.textAlign = 'center'; ctx.font = "800 66px 'Inter'"; ctx.letterSpacing = '-2px'; ctx.fillStyle = NS.cream; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20;
  ctx.fillText(l1, 540, 170); ctx.fillText("can't feel your finger.", 540, 250); ctx.restore();
  tcText(ctx, 'It feels your electricity.', 540, 360, 70, NS.amber, t, T.elec);
}
NSCN.hook = {
  prep(sc) { sc.T.elec = cue('your electricity'); sc.T.cant = cue("can't feel"); sfx('whoosh', 0.05, { gain: -14 }); sfx('slap', 0.75, { gain: -12 }); sfx('pin', sc.T.cant, { gain: -12 }); mark(0.8, 0.3); mark(sc.T.cant, 0.3); sfx('zip', sc.T.elec, { gain: -9 }); sfx('vibrate', sc.T.elec, { dur: 1.2, gain: -16 }); },
  draw(ctx, sc, t) { tcHookFrame(ctx, t, sc.T, 'Your phone screen'); },
};

NSCN.grid = {
  prep(sc) { Object.assign(sc.T, { grid: cue('grid'), wires: cue('wires'), charge: cue('electric charge') }); sfx('pin', sc.T.grid, { gain: -12 }); sfx('zip', sc.T.wires, { gain: -13 }); sfx('pin', cue('holding'), { gain: -13 }); mark(sc.T.wires, 0.3); mark(cue('holding'), 0.3); sfx('vibrate', sc.T.charge, { dur: sc.T.end - sc.T.charge, gain: -17 }); sfx('zip', sc.T.charge, { gain: -11 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.5);
    const z = 1.25 + 0.1 * prog(t, T.at, T.end);
    tcPhone(ctx, 540, 900, z, t, { grid: ease.out(prog(t, T.grid - 0.1, T.wires + 0.4)) });
    tcLabel(ctx, 'INVISIBLE WIRE GRID', 540, 230, t, T.wires, TC_WIRE);
    tcLabel(ctx, 'TINY CHARGE', 540, 1450, t, T.charge, TC_Q);
  },
};

NSCN.body = {
  prep(sc) { Object.assign(sc.T, { salty: cue('salty water'), flows: cue('flows through') }); sfx('whoosh', sc.T.salty, { gain: -13 }); sfx('zip', sc.T.flows, { gain: -10 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.2);
    human(ctx, 540, 1420, 1.0, t, { seed: 5, cloth: NS.teal, clothS: NS.tealS });
    // water level inside the body + salt crystals
    const lvl = ease.out(prog(t, T.salty - 0.1, T.salty + 0.8));
    if (lvl > 0) { ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#5ec8ff'; rrect(ctx, 390, 1180 - lvl * 560, 300, lvl * 560, 60, '#5ec8ff'); ctx.restore();
      for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(420 + hash(i * 3) * 240, 1150 - hash(i * 5) * 480 * lvl); ctx.rotate(0.6); ctx.fillStyle = '#ffffff'; ctx.fillRect(-9, -9, 18, 18); ctx.restore(); } }
    if (t >= T.flows) for (let i = 0; i < 10; i++) { const ph = ((t - T.flows) * 1.2 + i / 10) % 1; const y = lerp(1300, 380, ph); shadedBall(ctx, 540 + Math.sin(ph * 12 + i) * 60, y, 14, TC_Q, NS.amberS, { glow: TC_Q }); }
    tcLabel(ctx, 'SALTY WATER', 540, 250, t, T.salty, '#5ec8ff');
    tcLabel(ctx, 'ELECTRICITY FLOWS', 540, 1500, t, T.flows, TC_Q);
  },
};

NSCN.touch = {
  prep(sc) { Object.assign(sc.T, { close: cue('gets close'), pulls: cue('pulls'), where: cue('exactly where') }); sfx('whoosh', sc.T.close, { gain: -12 }); sfx('zip', sc.T.pulls, { gain: -9 }); sfx('pin', sc.T.where, { gain: -9 }); },
  draw(ctx, sc, t) {
    const T = sc.T, reach = ease.out(prog(t, T.at, T.pulls)), k = ease.out(prog(t, T.pulls, T.pulls + 0.5));
    nsBackground(ctx, t, 0.5);
    tcPhone(ctx, 540, 950, 1.25, t, { grid: 1, pull: { x: 40, y: -60, k } });
    tcFinger(ctx, 590, lerp(300, 855, reach), 1.2, t);
    if (k > 0) tcSpark(ctx, 590, 870, t, 5);
    if (t >= T.where) { const kk = pop(t, T.where, 0.35); ctx.save(); ctx.translate(590, 875); ctx.scale(kk, kk); ctx.strokeStyle = NS.coral; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 90, 0, TAU); ctx.moveTo(-130, 0); ctx.lineTo(130, 0); ctx.moveTo(0, -130); ctx.lineTo(0, 130); ctx.stroke(); ctx.restore(); tcLabel(ctx, 'TOUCH AT X 412, Y 880', 540, 1530, t, T.where, NS.coral); }
    tcLabel(ctx, 'CHARGE PULLED AWAY', 540, 230, t, T.pulls, TC_Q);
  },
};

NSCN.glove = {
  prep(sc) { Object.assign(sc.T, { glove: cue('wool glove'), nothing: cue('nothing happens') }); sfx('slap', sc.T.glove + 0.4, { gain: -11 }); sfx('buzz', sc.T.nothing, { gain: -10 }); },
  draw(ctx, sc, t) {
    const T = sc.T, reach = ease.out(prog(t, T.at, T.glove + 0.4));
    nsBackground(ctx, t, 0.1);
    tcPhone(ctx, 540, 950, 1.25, t, { grid: 1, face: t >= T.nothing ? 'sad' : null });
    tcFinger(ctx, 590, lerp(300, 855, reach), 1.2, t, { glove: true });
    tcLabel(ctx, 'WOOL BLOCKS IT', 540, 230, t, T.glove, NS.coral);
    tcText(ctx, 'Nothing.', 540, 360, 110, NS.cream, t, T.nothing);
  },
};

NSCN.sausage = {
  prep(sc) { Object.assign(sc.T, { saus: cue('sausage'), works: cue('That works') }); sfx('pin', sc.T.saus, { gain: -11 }); sfx('slap', sc.T.saus + 0.4, { gain: -11 }); sfx('zip', sc.T.works, { gain: -9 }); sfx('stamp', sc.T.works + 0.1, { gain: -10 }); },
  draw(ctx, sc, t) {
    const T = sc.T, reach = ease.out(prog(t, T.at, T.works));
    nsBackground(ctx, t, 0.6);
    const k = ease.out(prog(t, T.works, T.works + 0.4));
    tcPhone(ctx, 540, 950, 1.25, t, { grid: 1, pull: { x: 40, y: -60, k }, face: t >= T.works ? 'happy' : null });
    tcSausage(ctx, 590, lerp(300, 860, reach), 1.15, t);
    if (k > 0) tcSpark(ctx, 590, 875, t, 6);
    tcText(ctx, 'A sausage?', 540, 230, 100, NS.coral, t, T.saus);
    tcText(ctx, 'It works!', 540, 360, 110, NS.teal, t, T.works);
  },
};

NSCN.end = {
  prep(sc) { Object.assign(sc.T, { at0: sc.T.at, elec: cue('your electricity#2') }); sfx('zip', sc.T.elec, { gain: -9 }); sfx('whoosh', sc.T.at + 0.05, { gain: -14 }); sfx('slap', sc.T.at + 0.75, { gain: -12 }); sfx('pin', cue("can't feel#2"), { gain: -12 }); mark(cue("can't feel#2"), 0.3); mark(cue('feels#2'), 0.3); },
  draw(ctx, sc, t) { tcHookFrame(ctx, t, sc.T, 'Your phone screen'); },
};
