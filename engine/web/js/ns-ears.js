// "Why Your Ears Pop on a Plane" (shorts/ear-pop): the Eustachian tube, nutshell style.
// hook (cute plane + a head with a glowing secret tube) -> pocket (ear cross-section: canal, eardrum, air pocket, closed
// tube) -> climb (plane climbs, cabin air thins out) -> bulge (pocket air stays packed, eardrum bulges out, sound muffled)
// -> swallow (tube opens, air rushes out, POP, eardrum flat, EVEN) -> end (back to the hook)
'use strict';

const EP_AIR = '#bfe9ff', EP_DRUM = '#ff9fb2', EP_TUBE = '#ffbe4d';

function epText(ctx, str, x, y, size, col, t, at) {
  const k = pop(t, at, 0.35); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${size}px 'Inter'`; ctx.letterSpacing = '-2px';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5; ctx.fillStyle = col; ctx.fillText(str, 0, 0); ctx.restore();
}
function epLabel(ctx, str, x, y, t, at, col = NS.amber) {
  const k = pop(t, at, 0.3); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = "800 34px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 50; rrect(ctx, -w / 2, -30, w, 60, 30, 'rgba(12,10,40,0.78)'); ctx.fillStyle = col; ctx.fillText(str, 0, 2); ctx.restore();
}
function epPlane(ctx, x, y, s, t, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.fillStyle = NS.violetS; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(80, -150); ctx.lineTo(130, -150); ctx.lineTo(70, 10); ctx.fill();      // wing
  ctx.beginPath(); ctx.moveTo(-230, -10); ctx.lineTo(-290, -110); ctx.lineTo(-250, -110); ctx.lineTo(-190, -20); ctx.fill();                      // tail
  rrect(ctx, -290, -50, 560, 110, 55, '#e9e6ff'); rrect(ctx, -290, -50, 560, 60, 50, '#ffffff');
  for (let i = 0; i < 7; i++) rrect(ctx, -170 + i * 52, -24, 30, 30, 10, '#5d6ad6');
  ctx.fillStyle = NS.violet; ctx.beginPath(); ctx.moveTo(-20, 30); ctx.lineTo(120, 150); ctx.lineTo(160, 150); ctx.lineTo(60, 30); ctx.fill();
  ctx.restore();
}
// side-on head with the tube highlighted (glow 0-1)
function epHead(ctx, x, y, s, t, glow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadedBall(ctx, 0, 0, 220, NS.peach, NS.peachS);
  rrect(ctx, -60, 160, 140, 220, 60, NS.peachS);
  ctx.fillStyle = NS.peachS; ctx.beginPath(); ctx.ellipse(-20, -10, 46, 70, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d97a5c'; ctx.beginPath(); ctx.ellipse(-16, -6, 22, 38, 0, 0, TAU); ctx.fill();
  face(ctx, 120, -40, 120, t, 4, 'happy');
  if (glow > 0) { ctx.save(); ctx.globalAlpha = glow; ctx.shadowColor = EP_TUBE; ctx.shadowBlur = 40; ctx.strokeStyle = EP_TUBE; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(80, 90, 140, 140); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
// the ear cross-section; bulge (-1 in .. 1 out), open 0-1 (tube), inside / outside = air density 0-1
const EP_DRUM_X = 470, EP_TOP = 600, EP_BOT = 1000;
function epSection(ctx, t, o = {}) {
  const bulge = o.bulge || 0, open = o.open || 0, ins = o.inside ?? 1, out = o.outside ?? 1;
  rrect(ctx, -40, 470, W + 80, 680, 0, '#e7907a'); rrect(ctx, -40, 470, W + 80, 30, 0, NS.peachS);         // head tissue
  rrect(ctx, -40, 720, EP_DRUM_X + 40, 160, 80, '#2a2160');                                                 // ear canal
  ctx.fillStyle = '#2a2160'; ctx.beginPath(); ctx.ellipse(780, 800, 300, 210, 0, 0, TAU); ctx.fill();       // middle ear pocket
  // the tube to the throat: a curve down and right, its width opens
  ctx.strokeStyle = '#2a2160'; ctx.lineCap = 'round'; ctx.lineWidth = lerp(10, 70, open); ctx.beginPath(); ctx.moveTo(880, 990); ctx.quadraticCurveTo(960, 1180, 1100, 1240); ctx.stroke();
  ctx.strokeStyle = EP_TUBE; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(880, 990); ctx.quadraticCurveTo(960, 1180, 1100, 1240); ctx.stroke(); ctx.setLineDash([]);
  // air particles: outside (canal) and inside (pocket)
  const f = t * 2;
  for (let i = 0; i < Math.round(16 * out); i++) { const x = 20 + hash(i * 3.3) * (EP_DRUM_X - 60) + Math.sin(f + i) * 10, y = 740 + hash(i * 7.1) * 120 + Math.cos(f * 1.3 + i) * 8; shadedBall(ctx, x, y, 12, EP_AIR, '#7cc4e8'); }
  for (let i = 0; i < Math.round(28 * ins); i++) {
    let x = 560 + hash(i * 5.3) * 450 + Math.sin(f * 1.2 + i) * 12, y = 640 + hash(i * 2.9) * 320 + Math.cos(f + i) * 10;
    if (o.escape) { const k = clamp(o.escape * 1.4 - hash(i * 4.1) * 0.4); x = lerp(x, 1120, k); y = lerp(y, 1260, k * k); }
    shadedBall(ctx, x, y, 12, EP_AIR, '#7cc4e8');
  }
  // eardrum: a membrane that bows left (out toward the canal) when bulge > 0
  ctx.strokeStyle = EP_DRUM; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(EP_DRUM_X, EP_TOP + 90); ctx.quadraticCurveTo(EP_DRUM_X - bulge * 110, 800, EP_DRUM_X, EP_BOT - 90); ctx.stroke();
}

// ---------------------------------------------------------------- scenes

function epHookFrame(ctx, t, T) {
  nsBackground(ctx, t, 0.2);
  epPlane(ctx, 540 + Math.sin(t * 1.2) * 20, 330 + Math.sin(t * 2) * 10, 0.9, t, -0.08);
  epHead(ctx, 500, 1020, 1.25, t, prog(t, T.tube - 0.1, T.tube + 0.4));
  epText(ctx, 'POP!', 330, 760, 120, NS.amber, t, T.pop);
  epLabel(ctx, 'SECRET TUBE', 720, 1390, t, T.tube, EP_TUBE);
}
NSCN.hook = {
  prep(sc) { Object.assign(sc.T, { pop: cue('pop'), tube: cue('secret tube') }); sfx('whoosh', 0.05, { gain: -14 }); sfx('stamp', sc.T.pop, { gain: -9 }); sfx('pin', sc.T.tube, { gain: -10 }); },
  draw(ctx, sc, t) { epHookFrame(ctx, t, sc.T); },
};

NSCN.pocket = {
  prep(sc) { Object.assign(sc.T, { drum: cue('your eardrum'), pocket: cue('pocket of air') }); sfx('pin', sc.T.drum, { gain: -12 }); sfx('pin', sc.T.pocket, { gain: -11 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.4);
    epSection(ctx, t, {});
    epLabel(ctx, 'EARDRUM', EP_DRUM_X, 540, t, T.drum, EP_DRUM);
    epLabel(ctx, 'AIR POCKET', 790, 1080, t, T.pocket, EP_AIR);
    epLabel(ctx, 'OUTSIDE AIR', 220, 660, t, T.at + 0.2, NS.cream);
    epLabel(ctx, 'TUBE: SHUT', 860, 1320, t, T.pocket + 0.4, EP_TUBE);
  },
};

NSCN.climb = {
  prep(sc) { Object.assign(sc.T, { climbs: cue('climbs'), thin: cue('thinner') }); sfx('riser', sc.T.climbs, { dur: sc.T.thin - sc.T.climbs + 0.4, gain: -14 }); sfx('whoosh', sc.T.thin, { gain: -11 }); },
  draw(ctx, sc, t) {
    const T = sc.T, k = ease.inOut(prog(t, T.at, T.end));
    nsBackground(ctx, t, 0.1);
    epPlane(ctx, lerp(260, 760, k), lerp(1300, 520, k), 0.9, t, -0.35);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 10; ctx.setLineDash([30, 20]); ctx.beginPath(); ctx.moveTo(60, 1500); ctx.lineTo(lerp(260, 760, k) - 200, lerp(1300, 520, k) + 80); ctx.stroke(); ctx.restore();
    // cabin air density panel
    const n = Math.round(lerp(26, 9, prog(t, T.thin - 0.2, T.thin + 0.6)));
    rrect(ctx, 90, 260, 380, 300, 40, 'rgba(12,10,40,0.6)');
    for (let i = 0; i < n; i++) shadedBall(ctx, 130 + hash(i * 3.7) * 300, 300 + hash(i * 6.1) * 220, 12, EP_AIR, '#7cc4e8');
    epLabel(ctx, 'CABIN AIR', 280, 600, t, T.at + 0.2, EP_AIR);
    const alt = Math.round(lerp(0, 8000, k)); epText(ctx, alt.toLocaleString('en-US') + ' ft', 780, 330, 90, NS.cream, t, T.climbs);
    epLabel(ctx, 'THINNER', 280, 690, t, T.thin, NS.coral);
  },
};

NSCN.bulge = {
  prep(sc) { Object.assign(sc.T, { change: cue("doesn't change"), pushes: cue('pushes'), muffled: cue('muffled') }); sfx('pin', sc.T.change, { gain: -12 }); sfx('riser', sc.T.pushes, { dur: 0.7, gain: -14 }); sfx('whooshDown', sc.T.muffled, { gain: -10 }); const out = cue('outward'), ev = cue('Everything'); sfx('stamp', out, { gain: -11 }); sfx('pin', ev, { gain: -13 }); mark(out, 0.3); mark(ev, 0.3); },
  draw(ctx, sc, t) {
    const T = sc.T, b = ease.out(prog(t, T.pushes, T.pushes + 0.7));
    nsBackground(ctx, t, 0.5);
    epSection(ctx, t, { bulge: b, outside: 0.4 });
    epLabel(ctx, 'STILL PACKED', 790, 1080, t, T.change, EP_AIR);
    if (t >= T.pushes) { for (let i = 0; i < 3; i++) { const y = 730 + i * 70; ctx.strokeStyle = NS.coral; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(620, y); ctx.lineTo(540, y); ctx.moveTo(560, y - 22); ctx.lineTo(536, y); ctx.lineTo(560, y + 22); ctx.stroke(); } epLabel(ctx, 'PUSHED OUT', EP_DRUM_X - 60, 540, t, T.pushes, EP_DRUM); }
    if (t >= T.muffled) { ctx.save(); ctx.globalAlpha = 0.85; ctx.font = "800 120px 'Inter'"; ctx.textAlign = 'center'; ctx.filter = 'blur(6px)'; ctx.fillStyle = NS.cream; ctx.fillText('muffled…', 540, 330); ctx.restore(); }
  },
};

NSCN.swallow = {
  prep(sc) {
    Object.assign(sc.T, { swallow: cue('swallow'), yawn: cue('yawn'), opens: cue('opens'), rush: cue('rushes'), pop: cue('pop#2'), even: cue('even again') });
    sfx('zip', sc.T.swallow + 0.1, { gain: -12 }); sfx('pin', sc.T.yawn, { gain: -13 }); sfx('whoosh', sc.T.rush, { gain: -9 }); sfx('boom', sc.T.pop, { gain: -8 }); sfx('stamp', sc.T.pop + 0.05, { gain: -11 }); sfx('pin', sc.T.even + 0.2, { gain: -11 }); const tt = cue('tiny tube'); sfx('pin', tt, { gain: -12 }); sfx('zip', sc.T.opens, { gain: -11 }); mark(tt, 0.3); mark(sc.T.opens, 0.3);
  },
  draw(ctx, sc, t) {
    const T = sc.T, open = ease.out(prog(t, T.opens - 0.1, T.opens + 0.4)), esc = prog(t, T.rush, T.pop + 0.2), flat = ease.out(prog(t, T.pop, T.pop + 0.25));
    nsBackground(ctx, t, 0.3);
    epSection(ctx, t, { bulge: 1 - flat, open: open * (1 - prog(t, T.even, T.even + 0.5) * 0.7), inside: lerp(1, 0.45, esc), escape: esc < 1 ? esc : 0, outside: 0.4 });
    epText(ctx, 'Swallow', 300, 260, 84, NS.cream, t, T.swallow);
    epText(ctx, 'or yawn', 760, 260, 84, NS.cream, t, T.yawn);
    epLabel(ctx, 'TUBE OPENS', 860, 1320, t, T.opens, EP_TUBE);
    if (t >= T.pop) { epText(ctx, 'POP!', 540, 420, 160, NS.amber, t, T.pop); }
    epLabel(ctx, 'EVEN AGAIN', EP_DRUM_X, 540, t, T.even, NS.teal);
  },
};

NSCN.end = {
  prep(sc) { Object.assign(sc.T, { pop: cue('pop#3'), tube: 1e9 }); sfx('stamp', sc.T.pop, { gain: -9 }); },
  draw(ctx, sc, t) { epHookFrame(ctx, t, sc.T); },
};
