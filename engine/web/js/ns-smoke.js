// "Why Is Your Smoke Alarm Radioactive?" (shorts/smoke-alarm): the ionisation smoke alarm in the nutshell style.
// ceiling (a cute alarm, radioactive hook) -> inside (americium speck, made in reactors, < a millionth of a gram)
// -> ions (alpha particles knock electrons off air, current flows between plates) -> steady (day and night)
// -> smoke (smoke grabs the ions, current drops, alarm screams) -> safe (paper stops alpha) -> end (listening for silence)
'use strict';

const SM_GREEN = '#7dff8a', SM_GREENS = '#2fae5a', SM_GREY = '#9a95b8', SM_GREYS = '#6c6790';

function smText(ctx, str, x, y, size, col, t, at, o = {}) {
  const k = pop(t, at, 0.35); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px 'Inter'`; ctx.letterSpacing = o.ls || '-2px';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = col; ctx.fillText(str, 0, 0); ctx.restore();
}
function smLabel(ctx, str, x, y, t, at, col = NS.amber) {
  const k = pop(t, at, 0.3); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = "800 34px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 50;
  rrect(ctx, -w / 2, -30, w, 60, 30, 'rgba(12,10,40,0.75)'); ctx.fillStyle = col; ctx.fillText(str, 0, 2); ctx.restore();
}
// the hero: a round ceiling smoke alarm with a face; scream 0..1 opens its mouth and flashes the LED
function smAlarm(ctx, x, y, r, t, o = {}) {
  const sh = o.scream ? Math.sin(t * 70) * 10 * o.scream : 0;
  ctx.save(); ctx.translate(x + sh, y);
  if (o.scream) for (let i = 0; i < 3; i++) {
    const ph = (t * 2.2 + i / 3) % 1; ctx.strokeStyle = `rgba(255,93,115,${(1 - ph) * o.scream})`; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(0, 0, r * (1.1 + ph * 1.2), 0, TAU); ctx.stroke();
  }
  shadedBall(ctx, 0, 0, r, NS.cream, '#cdbfae', { glow: 'rgba(255,240,220,0.25)' });
  ctx.strokeStyle = '#d8c9b7'; ctx.lineWidth = r * 0.03;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, r * (0.86 - k * 0.08), 0.2, Math.PI - 0.2); ctx.stroke(); }
  const led = o.scream ? (Math.floor(t * 8) % 2 ? NS.coral : '#ffd0d6') : (t % 2 < 0.15 ? NS.coral : NS.coralS);
  shadedBall(ctx, r * 0.5, -r * 0.45, r * 0.07, led, NS.coralS, { glow: led });
  if (o.scream) {
    face(ctx, 0, -r * 0.08, r, t, 5, 'happy');
    ctx.fillStyle = NS.ink; ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.16, r * 0.2 * o.scream, 0, 0, TAU); ctx.fill();
  } else face(ctx, 0, -r * 0.08, r, t, 5, o.mood || 'happy');
  ctx.restore();
}
function smSpeck(ctx, x, y, r, t) {   // americium: a glowing green speck with a face
  const p = 1 + Math.sin(t * 5) * 0.06;
  shadedBall(ctx, x, y, r * p, SM_GREEN, SM_GREENS, { glow: 'rgba(125,255,138,0.9)' });
  if (r > 26) face(ctx, x, y, r * p, t, 9, 'happy');
}
function smTrefoil(ctx, x, y, r, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.fillStyle = NS.amber; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = NS.ink;
  for (let k = 0; k < 3; k++) { const a0 = -Math.PI / 2 + k * TAU / 3 - 0.52; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.85, a0, a0 + 1.04); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = NS.amber; ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, TAU); ctx.fill();
  ctx.fillStyle = NS.ink; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, TAU); ctx.fill();
  ctx.restore();
}
// the ionisation chamber: two plates, a wire loop with a meter; i = current 0..1
function smChamber(ctx, t, i, o = {}) {
  const top = 560, bot = 1200, L = 150, R = 930;
  rrect(ctx, L, top - 50, R - L, 50, 20, NS.coral); rrect(ctx, L, bot, R - L, 50, 20, NS.teal);
  ctx.font = "800 44px 'Inter'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = NS.ink;
  ctx.fillText('+', L + 40, top - 25); ctx.fillText('−', L + 40, bot + 25);
  // wire loop on the right
  ctx.strokeStyle = '#5c5590'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(R, top - 25); ctx.lineTo(1010, top - 25); ctx.lineTo(1010, bot + 25); ctx.lineTo(R, bot + 25); ctx.stroke();
  for (let k = 0; k < 10 && i > 0.02; k++) {
    const ph = (t * (0.3 + i * 0.9) + k / 10) % 1, yy = lerp(top - 25, bot + 25, ph);
    ctx.globalAlpha = i; shadedBall(ctx, 1010, yy, 10, NS.amber, NS.amberS, { glow: NS.amber }); ctx.globalAlpha = 1;
  }
  // meter
  const mx = 1010, my = (top + bot) / 2;
  shadedBall(ctx, mx - 40, my, 70, NS.cream, '#cdbfae');
  const a = lerp(-1.2, 1.2, i);
  ctx.strokeStyle = i < 0.3 ? NS.coral : NS.tealS; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx - 40, my + 30); ctx.lineTo(mx - 40 + Math.sin(a) * 52, my + 30 - Math.cos(a) * 52); ctx.stroke();
  ctx.save(); ctx.translate(mx - 40, my - 92); ctx.font = "800 26px 'Inter'"; ctx.letterSpacing = '3px'; ctx.fillStyle = NS.cream; ctx.textAlign = 'center'; ctx.fillText('CURRENT', 0, 0); ctx.restore();
  return { top, bot, L, R };
}
// air molecules drifting in the chamber; ion = 0..1 how many are charged; drift moves charges toward the plates
function smAir(ctx, t, sc, ion, drift, grab = 0) {
  for (const m of sc.air) {
    const charged = m.k < ion, x = m.x + Math.sin(t * 0.8 + m.s) * 16;
    const y = m.y + Math.cos(t * 0.7 + m.s * 2) * 12;
    let stuck = null;
    if (grab > 0 && charged && m.g < grab) stuck = sc.smoke[m.s % sc.smoke.length];
    if (stuck) { const sx = stuck.x + Math.sin(t + stuck.s) * 30 + Math.cos(m.s) * stuck.r * 0.9, sy = stuck.y + Math.sin(t * 0.6 + stuck.s) * 20 + Math.sin(m.s) * stuck.r * 0.9; shadedBall(ctx, sx, sy, 18, NS.coral, NS.coralS); continue; }
    if (charged && drift > 0) {   // ions flow: positive ions drift down to the − plate, electrons up to the + plate
      const ph = (t * 0.35 * m.v + m.k) % 1;
      shadedBall(ctx, x, lerp(600, 1180, ph), 22, NS.coral, NS.coralS, { glow: 'rgba(255,93,115,0.5)' });
      shadedBall(ctx, x + 40, lerp(1160, 580, ph), 9, NS.teal, NS.tealS, { glow: NS.teal });
    } else shadedBall(ctx, x, y, 22, charged ? NS.coral : NS.violet, charged ? NS.coralS : NS.violetS);
  }
}

// ---------------------------------------------------------------- scenes

NSCN.ceiling = {
  prep(sc) { sc.T.radio = cue('radioactive'); sc.T.ceil = cue('ceiling'); sfx('type', sc.T.radio - 0.1, { dur: 2.2, gain: -20 }); sfx('pin', sc.T.ceil, { gain: -14 }); },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.3);
    const { lt } = local(sc, t), z = 1 + 0.18 * ease.out(clamp(lt / 3.5));
    ctx.save(); ctx.translate(W / 2, 700); ctx.scale(z, z); ctx.translate(-W / 2, -700);
    rrect(ctx, -40, 0, W + 80, 520, 0, '#2a2460'); rrect(ctx, -40, 500, W + 80, 30, 0, '#3a3378');     // ceiling
    const g = ctx.createRadialGradient(540, 640, 20, 540, 640, 420); g.addColorStop(0, 'rgba(125,255,138,0.18)'); g.addColorStop(1, 'rgba(125,255,138,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 300, W, 800);
    smAlarm(ctx, 540, 700, 160, t);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.4, rr = 240 + Math.sin(t * 3 + i) * 12; smTrefoil(ctx, 540 + Math.cos(a) * rr, 700 + Math.sin(a) * rr * 0.6, 18, 0.25 + 0.75 * prog(t, sc.T.radio, sc.T.radio + 0.6)); }
    human(ctx, 540, 1560, 0.55, t, { seed: 3 });
    ctx.restore();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = "800 84px 'Inter'"; ctx.letterSpacing = '-3px';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20; ctx.fillStyle = NS.cream; ctx.fillText('Something on your', 540, 170);
    ctx.fillText('ceiling is', 540, 265); ctx.fillStyle = SM_GREEN; ctx.font = "800 110px 'Inter'"; ctx.fillText('radioactive.', 540, 380); ctx.restore();
  },
};

NSCN.inside = {
  prep(sc) {
    Object.assign(sc.T, { speck: cue('tiny speck'), am: cue('americium'), metal: cue('a metal'), react: cue('nuclear reactors'), mill: cue('millionth') });
    sfx('zip', sc.T.speck, { gain: -14 }); sfx('pin', sc.T.am + 0.1, { gain: -12 }); sfx('stamp', sc.T.react, { gain: -12 }); sfx('pin', sc.T.mill, { gain: -12 });
  },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.5);
    const T = sc.T, open = ease.inOut(prog(t, sc.T.at + 0.1, T.speck));
    // the alarm opens like a lid to show a small chamber with the speck
    ctx.save(); ctx.translate(540, 820);
    shadedBall(ctx, 0, 0, 330, '#3a3378', '#2a2460');
    rrect(ctx, -150, -110, 300, 220, 40, '#5c5590'); rrect(ctx, -130, -90, 260, 180, 30, '#211b4f');
    smSpeck(ctx, 0, 0, lerp(8, 46, ease.out(prog(t, T.speck, T.speck + 0.6))), t);
    ctx.restore();
    if (open < 1) { ctx.save(); ctx.translate(540, 820 - open * 900); smAlarm(ctx, 0, 0, 330, t); ctx.restore(); }
    smLabel(ctx, 'AMERICIUM-241', 540, 1040, t, T.am, SM_GREEN);
    if (t >= T.metal) {
      const k = pop(t, T.metal, 0.4);
      ctx.save(); ctx.translate(250, 1250); ctx.scale(k, k);
      rrect(ctx, -70, -60, 140, 160, 30, '#cdbfae'); rrect(ctx, -54, -60, 108, 160, 24, NS.cream);   // cooling tower
      for (let i = 0; i < 4; i++) { const ph = (t * 0.6 + i / 4) % 1; ctx.globalAlpha = 1 - ph; shadedBall(ctx, Math.sin(i * 2) * 20, -80 - ph * 140, 30 + ph * 30, '#ffffff', '#d8d4ea'); ctx.globalAlpha = 1; }
      ctx.restore();
      smLabel(ctx, 'MADE IN REACTORS', 250, 1390, t, T.react - 0.1, NS.cream);
      ctx.strokeStyle = NS.cream; ctx.lineWidth = 6; ctx.setLineDash([14, 14]); ctx.lineDashOffset = -t * 60;
      ctx.beginPath(); ctx.moveTo(330, 1200); ctx.quadraticCurveTo(450, 1100, 500, 880); ctx.stroke(); ctx.setLineDash([]);
    }
    bigNumber(ctx, '< 0.000001 g', 'LESS THAN A MILLIONTH OF A GRAM', 260, t, T.mill - 0.1, { size: 104, color: SM_GREEN });
  },
};

NSCN.ions = {
  prep(sc) {
    Object.assign(sc.T, { fires: cue('fires out'), knock: cue('knock electrons'), cur: cue('electric current'), plates: cue('metal plates') });
    const r = rng(11); sc.air = Array.from({ length: 16 }, (_, i) => ({ x: 230 + r() * 600, y: 640 + r() * 500, k: r(), g: r(), v: 0.7 + r() * 0.6, s: i }));
    sc.smoke = [];
    for (let k = 0; k < 8; k++) sfx('stamp', sc.T.knock + k * 0.14, { gain: -20, rate: 1 + k * 0.05 });
    sfx('zip', sc.T.fires, { gain: -14 }); sfx('vibrate', sc.T.cur, { dur: sc.T.end - sc.T.cur, gain: -24 }); sfx('pin', sc.T.plates + 0.2, { gain: -13 });
  },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.6);
    const T = sc.T, ion = prog(t, T.knock, T.knock + 1.3, ease.lin), drift = prog(t, T.cur, T.cur + 0.8);
    smChamber(ctx, t, drift);
    smAir(ctx, t, sc, ion, drift);
    smSpeck(ctx, 190, 880, 40, t);
    if (t >= T.fires - 0.1) for (let i = 0; i < 6; i++) {        // alpha particles streaking out
      const ph = (t * 1.3 + i / 6) % 1, a = -0.6 + i * 0.24;
      shadedBall(ctx, 190 + Math.cos(a) * ph * 700, 880 + Math.sin(a) * ph * 520, 12, NS.amber, NS.amberS, { glow: NS.amber });
    }
    smLabel(ctx, 'ALPHA PARTICLES', 540, 420, t, T.fires, NS.amber);
    smText(ctx, 'So why is it there?', 540, 250, 76, NS.cream, t, sc.T.at);
    if (t >= T.knock) smLabel(ctx, 'AIR → CHARGED', 540, 1360, t, T.knock + 0.2, NS.coral);
    if (t >= T.cur) smLabel(ctx, 'A TINY CURRENT FLOWS', 540, 1460, t, T.cur, NS.teal);
  },
};

NSCN.steady = {
  prep(sc) { sc.T.never = cue('never stops'); sfx('pin', sc.T.never + 0.1, { gain: -12 }); },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.2);
    const { lt } = local(sc, t), a = lt * 2.2;
    // sun and moon trade places over the alarm
    shadedBall(ctx, 540 + Math.cos(a + Math.PI) * 380, 760 + Math.sin(a + Math.PI) * 300, 80, NS.amber, NS.amberS, { glow: 'rgba(255,190,77,0.6)' });
    shadedBall(ctx, 540 + Math.cos(a) * 380, 760 + Math.sin(a) * 300, 64, '#e8e4ff', '#a49ccc', { glow: 'rgba(220,220,255,0.4)' });
    smAlarm(ctx, 540, 820, 190, t);
    // steady current line
    ctx.strokeStyle = NS.teal; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140, 1230); ctx.lineTo(940, 1230); ctx.stroke();
    for (let k = 0; k < 12; k++) { const x = 140 + ((t * 220 + k * 70) % 800); shadedBall(ctx, x, 1230, 12, NS.amber, NS.amberS, { glow: NS.amber }); }
    smText(ctx, 'Day and night...', 540, 260, 88, NS.cream, t, sc.T.at);
    smLabel(ctx, 'CURRENT: ALWAYS ON', 540, 1340, t, sc.T.never - 0.1, NS.teal);
  },
};

NSCN.smoke = {
  prep(sc) {
    Object.assign(sc.T, { drifts: cue('drifts in'), grab: cue('grab'), drops: cue('current drops'), screams: cue('alarm screams') });
    const r = rng(23); sc.air = Array.from({ length: 16 }, (_, i) => ({ x: 230 + r() * 600, y: 640 + r() * 500, k: r() * 0.95, g: r(), v: 0.7 + r() * 0.6, s: i }));
    sc.smoke = Array.from({ length: 5 }, (_, i) => ({ x: 260 + i * 140 + r() * 40, y: 700 + r() * 380, r: 60 + r() * 30, s: i * 1.7 }));
    sfx('whoosh', sc.T.drifts - 0.2, { gain: -14 }); sfx('riser', sc.T.grab, { dur: sc.T.screams - sc.T.grab, gain: -16 });
    sfx('boom', sc.T.drops + 0.1, { gain: -10 }); sfx('buzz', sc.T.screams, { gain: -9 });
  },
  draw(ctx, sc, t) {
    const T = sc.T, scream = prog(t, T.screams - 0.05, T.screams + 0.15);
    if (scream > 0) {
      nsBackground(ctx, t, 0.9);
      ctx.fillStyle = `rgba(255,93,115,${0.18 * (Math.floor(t * 8) % 2)})`; ctx.fillRect(0, 0, W, H);
      smAlarm(ctx, 540, 860, 300, t, { scream });
      smText(ctx, 'BEEP! BEEP! BEEP!', 540, 330, 100, NS.coral, t, T.screams);
      return;
    }
    nsBackground(ctx, t, 0.7);
    const grab = prog(t, T.grab, T.drops + 0.2, ease.lin), cur = 1 - 0.9 * prog(t, T.grab + 0.2, T.drops + 0.4);
    smChamber(ctx, t, cur);
    const inK = ease.out(prog(t, sc.T.at, T.drifts + 0.6));
    smAir(ctx, t, sc, 0.95, 1, grab);
    for (const s of sc.smoke) {
      const x = lerp(-200, s.x, inK) + Math.sin(t + s.s) * 30, y = s.y + Math.sin(t * 0.6 + s.s) * 20;
      ctx.globalAlpha = 0.9; shadedBall(ctx, x, y, s.r, SM_GREY, SM_GREYS); shadedBall(ctx, x + s.r * 0.6, y - s.r * 0.3, s.r * 0.7, SM_GREY, SM_GREYS); ctx.globalAlpha = 1;
    }
    smText(ctx, 'Until smoke drifts in...', 540, 250, 76, NS.cream, t, sc.T.at);
    smLabel(ctx, 'SMOKE GRABS THE CHARGES', 540, 1360, t, T.grab, SM_GREY);
    smLabel(ctx, 'CURRENT DROPS', 540, 1460, t, T.drops, NS.coral);
  },
};

NSCN.safe = {
  prep(sc) { Object.assign(sc.T, { paper: cue('paper'), sealed: cue('sealed') }); sfx('pin', sc.T.at + 0.3, { gain: -14 }); sfx('whoosh', cue('Those particles'), { gain: -15 }); sfx('stamp', sc.T.paper + 0.2, { gain: -11 }); sfx('pin', sc.T.sealed, { gain: -12 }); },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.1);
    const T = sc.T;
    smText(ctx, "Don't worry.", 540, 260, 96, NS.teal, t, sc.T.at);
    // a sheet of paper; alpha particles bounce off it
    const pk = pop(t, T.paper - 0.3, 0.4);
    if (pk > 0) {
      ctx.save(); ctx.translate(640, 820); ctx.rotate(0.05); ctx.scale(pk, pk);
      rrect(ctx, -30, -300, 60, 600, 10, '#cdbfae'); rrect(ctx, -30, -300, 44, 600, 10, NS.cream);
      ctx.restore();
      smLabel(ctx, 'PAPER', 640, 1180, t, T.paper - 0.2, NS.cream);
    }
    smSpeck(ctx, 200, 820, 50, t);
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.9 + i / 5) % 1, yy = 700 + i * 60;
      const x = ph < 0.6 || pk <= 0 ? lerp(250, 610, ph / 0.6) : lerp(610, 470, (ph - 0.6) / 0.4);
      shadedBall(ctx, Math.min(x, pk > 0 ? 610 : 1200), yy, 14, NS.amber, NS.amberS, { glow: NS.amber });
    }
    smLabel(ctx, 'ALPHA: STOPPED', 540, 1300, t, T.paper + 0.2, NS.amber);
    smLabel(ctx, 'SEALED INSIDE', 540, 1420, t, T.sealed, NS.teal);
  },
};

NSCN.end = {
  prep(sc) { Object.assign(sc.T, { smelling: cue('smelling'), listening: cue('listening'), silence: cue('silence') }); sfx('pin', sc.T.smelling, { gain: -13 }); sfx('pin', sc.T.listening, { gain: -12 }); },
  draw(ctx, sc, t) {
    nsBackground(ctx, t, 0.25);
    const T = sc.T;
    smAlarm(ctx, 540, 860, 230, t);
    // a flat, quiet current line under it: the "silence" it listens to
    const k = prog(t, T.listening, T.silence + 0.4);
    ctx.strokeStyle = NS.teal; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath();
    for (let x = 140; x <= 940; x += 10) { const y = 1230 + Math.sin(x * 0.05 + t * 6) * 40 * (1 - k); x === 140 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
    if (t >= T.smelling - 0.1 && t < T.listening - 0.1) {
      smText(ctx, 'Not smelling for smoke...', 540, 300, 72, NS.cream, t, T.smelling - 0.1);
      ctx.strokeStyle = NS.coral; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(140, 300); ctx.lineTo(940, 300); ctx.stroke();
    }
    if (t >= T.listening - 0.1) {
      smText(ctx, "It's listening for", 540, 250, 80, NS.cream, t, T.listening - 0.1);
      smText(ctx, 'silence.', 540, 370, 130, NS.teal, t, T.silence);
    }
  },
};
