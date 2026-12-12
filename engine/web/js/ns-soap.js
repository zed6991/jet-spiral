// "Soap Doesn't Wash Germs Off. It Rips Them Apart" (shorts/soap-germs): soap vs an enveloped virus, nutshell style.
// hook (soap bar + virus, the virus splits in two) -> coat (virus with a glowing FAT COAT) -> tadpole (soap molecule:
// head loves water, tail loves fat) -> stab (tails stab in, pry the coat open, virus falls to pieces) -> rinse (water carries
// the bits away) -> scrub (soapy hands, 20 s timer) -> end (back to the hook)
'use strict';

const SP_FAT = '#ffd36b', SP_FATS = '#e0a43a', SP_WATER = '#5ec8ff';

function spText(ctx, str, x, y, size, col, t, at, o = {}) {
  const k = pop(t, at, 0.35); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${size}px 'Inter'`; ctx.letterSpacing = '-2px';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5; ctx.fillStyle = col; ctx.fillText(str, 0, 0); ctx.restore();
}
function spLabel(ctx, str, x, y, t, at, col = NS.amber) {
  const k = pop(t, at, 0.3); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = "800 36px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 50; rrect(ctx, -w / 2, -32, w, 64, 32, 'rgba(12,10,40,0.78)'); ctx.fillStyle = col; ctx.fillText(str, 0, 2); ctx.restore();
}
// the virus: spiky violet ball inside a fat coat; o.open 0-1 tears the coat, o.split separates two halves
function spVirus(ctx, x, y, r, t, o = {}) {
  const open = o.open || 0, split = o.split || 0;
  ctx.save(); ctx.translate(x, y);
  for (const side of split > 0 ? [-1, 1] : [0]) {
    ctx.save();
    if (side) { ctx.translate(side * split * r * 0.9, split * r * 0.2); ctx.rotate(side * split * 0.5); ctx.beginPath(); ctx.rect(side < 0 ? -r * 2 : 0, -r * 2, r * 2, r * 4); ctx.clip(); }
    for (let i = 0; i < 14; i++) {                    // spikes
      const a = (i / 14) * TAU + t * 0.2; if (open > 0 && Math.abs(Math.sin(a * 0.5)) < open * 0.5) continue;
      ctx.save(); ctx.rotate(a); rrect(ctx, r * 0.95, -6, r * 0.28, 12, 6, NS.violetS); shadedBall(ctx, r * 1.25, 0, r * 0.09, NS.coral, NS.coralS); ctx.restore();
    }
    ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';      // fat coat ring
    const gap = open * 1.6;
    ctx.strokeStyle = SP_FATS; ctx.beginPath(); ctx.arc(0, 0, r, gap / 2 + 0.05, TAU - gap / 2 - 0.05); ctx.stroke();
    ctx.strokeStyle = SP_FAT; ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.arc(0, 0, r, gap / 2 + 0.05, TAU - gap / 2 - 0.05); ctx.stroke();
    shadedBall(ctx, 0, 0, r * 0.88, NS.violet, NS.violetS);
    ctx.strokeStyle = 'rgba(255,190,77,0.8)'; ctx.lineWidth = 6; ctx.beginPath();     // RNA squiggle
    for (let k = 0; k <= 30; k++) { const a = k / 30 * TAU * 1.5, rr = r * 0.25 + Math.sin(k * 1.3) * r * 0.12; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + r * 0.25); } ctx.stroke();
    ctx.restore();
  }
  if (r > 40 && !split) face(ctx, 0, -r * 0.15, r * 0.8, t, 4, o.mood || 'happy');
  ctx.restore();
}
// soap molecule: round head + wiggly tail; a = direction the tail points
function spTad(ctx, x, y, s, a, t, seed = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.strokeStyle = o.tailCol || NS.amberS; ctx.lineWidth = 10 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0);
  for (let k = 1; k <= 10; k++) ctx.lineTo(k * 9 * s, Math.sin(k * 0.9 + t * 8 + seed) * 7 * s); ctx.stroke();
  shadedBall(ctx, 0, 0, 22 * s, o.headCol || NS.teal, NS.tealS, { glow: 'rgba(63,214,198,0.45)' });
  if (s > 1.6) face(ctx, 0, 0, 22 * s, t, seed, 'happy');
  ctx.restore();
}
function spSoapBar(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 8); ctx.scale(s, s);
  rrect(ctx, -170, -100, 340, 200, 70, '#e98aa8'); rrect(ctx, -160, -100, 320, 170, 64, '#ffb3c8');
  face(ctx, 0, -10, 110, t, 6, 'happy');
  for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i / 6) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-140 + i * 56, -120 - ph * 220, 14 + i % 3 * 8, 0, TAU); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes

function spHookFrame(ctx, sc, t, T, l1) {
  nsBackground(ctx, t, 0.3);
  const split = ease.out(prog(t, T.rips, T.rips + 0.6));
  spSoapBar(ctx, 300, 1180, 0.9, t);
  spVirus(ctx, 690, 820, 150, t, { split, mood: split ? 'x' : 'happy' });
  ctx.save(); ctx.textAlign = 'center'; ctx.font = "800 70px 'Inter'"; ctx.letterSpacing = '-2px'; ctx.fillStyle = NS.cream; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20;
  ctx.fillText(l1, 540, 220); ctx.fillText('wash germs off.', 540, 305); ctx.restore();
  spText(ctx, 'It rips them apart.', 540, 430, 92, NS.coral, t, T.rips);
}
NSCN.hook = {
  prep(sc) { sc.T.rips = cue('rips them'); sfx('pin', 0.05, { gain: -15 }); sfx('rip', sc.T.rips, { gain: -9 }); sfx('boom', sc.T.rips + 0.05, { gain: -13 }); },
  draw(ctx, sc, t) { spHookFrame(ctx, sc, t, sc.T, "Soap doesn't just"); },
};

NSCN.coat = {
  prep(sc) { Object.assign(sc.T, { flu: cue('flu viruses'), coat: cue('thin coat'), fat: cue('of fat') }); sfx('pin', sc.T.flu, { gain: -13 }); sfx('stamp', sc.T.fat, { gain: -11 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.5);
    const z = 1 + 0.08 * ease.out(prog(t, T.at, T.end));
    ctx.save(); ctx.translate(540, 820); ctx.scale(z, z);
    if (t >= T.coat) { const g = ctx.createRadialGradient(0, 0, 200, 0, 0, 380); g.addColorStop(0, 'rgba(255,211,107,0.35)'); g.addColorStop(1, 'rgba(255,211,107,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, 800, 800); }
    spVirus(ctx, 0, 0, 260, t);
    ctx.restore();
    spLabel(ctx, 'FLU VIRUS', 540, 300, t, T.flu, NS.violet);
    spLabel(ctx, 'FAT COAT', 540, 1260, t, T.fat, SP_FAT);
  },
};

NSCN.tadpole = {
  prep(sc) { Object.assign(sc.T, { tad: cue('tiny tadpoles'), heads: cue('heads love'), tails: cue('tails love') }); sfx('zip', sc.T.tad, { gain: -12 }); sfx('pin', sc.T.heads + 0.3, { gain: -12 }); sfx('pin', sc.T.tails + 0.3, { gain: -11 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.2);
    for (let i = 0; i < 10; i++) { const k = pop(t, T.at + 0.1 + i * 0.04); if (k <= 0) continue; spTad(ctx, 120 + (i % 5) * 200, 360 + Math.floor(i / 5) * 1040 + Math.sin(t * 2 + i) * 20, 0.7 * k, hash(i) * TAU + t * 0.3, t, i); }
    const k = pop(t, T.at + 0.2, 0.45);
    if (k > 0) spTad(ctx, 360, 830, 3.2 * k, 0, t, 3);
    spText(ctx, 'Soap = tiny tadpoles', 540, 260, 70, NS.cream, t, T.tad);
    if (t >= T.heads) { for (let i = 0; i < 5; i++) { const a = Math.PI * 0.6 + i * 0.35, d = 140 + Math.sin(t * 3 + i) * 10; ctx.save(); ctx.translate(360 + Math.cos(a) * d, 830 + Math.sin(a) * d); ctx.scale(pop(t, T.heads + i * 0.05), pop(t, T.heads + i * 0.05)); shadedBall(ctx, 0, 0, 26, SP_WATER, '#2b8fd1'); ctx.restore(); }
      spLabel(ctx, 'HEAD ♥ WATER', 300, 1130, t, T.heads, SP_WATER); }
    if (t >= T.tails) { ctx.save(); ctx.translate(900, 830); const kk = pop(t, T.tails); ctx.scale(kk, kk); shadedBall(ctx, 0, 0, 90, SP_FAT, SP_FATS, { glow: 'rgba(255,211,107,0.5)' }); face(ctx, 0, 0, 90, t, 8, 'happy'); ctx.restore();
      spLabel(ctx, 'TAIL ♥ FAT', 780, 600, t, T.tails, SP_FAT); }
  },
};

const SP_RING = Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * TAU + 0.1, d: hash(i * 2.7) * 0.5 }));
NSCN.stab = {
  prep(sc) { Object.assign(sc.T, { stab: cue('tails stab'), pry: cue('pry it'), pieces: cue('falls to pieces') }); sfx('whoosh', sc.T.stab, { gain: -12 }); SP_RING.forEach((s, i) => i % 3 || sfx('slap', sc.T.stab + 0.2 + s.d * 0.6, { gain: -15 })); sfx('rip', sc.T.pry, { gain: -9 }); sfx('boom', sc.T.pieces, { gain: -9 }); },
  draw(ctx, sc, t) {
    const T = sc.T, open = ease.inOut(prog(t, T.pry, T.pry + 0.6)), burst = ease.out(prog(t, T.pieces, T.pieces + 0.9));
    nsBackground(ctx, t, 0.4);
    const cx = 540, cy = 840, r = 220;
    if (burst <= 0) spVirus(ctx, cx, cy, r, t, { open, mood: open > 0.3 ? 'x' : 'sad' });
    else for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d = burst * 360; ctx.save(); ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); ctx.rotate(a + burst * 2); ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.strokeStyle = SP_FAT; ctx.beginPath(); ctx.arc(0, 0, 70, -0.4, 0.4); ctx.stroke(); shadedBall(ctx, -40, 0, 34, NS.violet, NS.violetS); ctx.restore(); }
    SP_RING.forEach((s, i) => {
      const k = ease.out(prog(t, T.stab + s.d * 0.6, T.stab + s.d * 0.6 + 0.35)), d = lerp(560, r + 75, k) + burst * 300;
      const a = s.a + (open > 0 ? Math.sin(s.a) * 0.1 * open : 0);
      spTad(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.3, a + Math.PI, t, i);
    });
    spText(ctx, 'STAB!', 540, 330, 120, NS.amber, t, T.stab);
    if (t >= T.pry) spText(ctx, 'PRY!', 540, 470, 110, NS.coral, t, T.pry);
    spLabel(ctx, 'VIRUS DESTROYED', 540, 1360, t, T.pieces, NS.coral);
  },
};

NSCN.rinse = {
  prep(sc) { Object.assign(sc.T, { water: cue('water grabs'), rinse: cue('rinses') }); sfx('whoosh', sc.T.water, { gain: -11 }); sfx('type', sc.T.water, { dur: sc.T.end - sc.T.water, gain: -16 }); sfx('pin', sc.T.rinse + 0.3, { gain: -12 }); },
  draw(ctx, sc, t) {
    const T = sc.T, flow = prog(t, T.water - 0.2, T.end);
    nsBackground(ctx, t, 0.1);
    // a river of water sweeping soap balls (bits of virus wrapped in tadpoles) off screen
    for (let i = 0; i < 6; i++) { const y = 200 + i * 230 + Math.sin(t * 3 + i) * 20; ctx.fillStyle = `rgba(94,200,255,${0.12 + 0.05 * (i % 2)})`; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / 90 + t * 4 + i) * 22); ctx.lineTo(W, y + 120); ctx.lineTo(0, y + 120); ctx.fill(); }
    for (let m = 0; m < 4; m++) {
      const mx = 220 + (m % 2) * 520 + flow * 1400 * (0.6 + m * 0.15) - (m > 1 ? 200 : 0), my = 600 + Math.floor(m / 2) * 520 + Math.sin(t * 2 + m) * 30;
      shadedBall(ctx, mx, my, 50, NS.violet, NS.violetS);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 0.6; spTad(ctx, mx + Math.cos(a) * 110, my + Math.sin(a) * 110, 0.85, a + Math.PI, t, i + m * 10); }
    }
    spText(ctx, 'Water grabs the heads', 540, 230, 64, SP_WATER, t, T.water);
    spLabel(ctx, 'RINSED AWAY', 540, 1380, t, T.rinse, NS.cream);
  },
};

NSCN.scrub = {
  prep(sc) { Object.assign(sc.T, { scrub: cue('scrub'), twenty: cue('twenty seconds') }); sfx('type', sc.T.scrub, { dur: sc.T.end - sc.T.scrub, gain: -14 }); sfx('stamp', sc.T.twenty, { gain: -10 }); },
  draw(ctx, sc, t) {
    const T = sc.T;
    nsBackground(ctx, t, 0.2);
    const rub = Math.sin(t * 14) * 30;
    ctx.save(); ctx.translate(540 + rub, 900); ctx.rotate(0.2); rrect(ctx, -260, -110, 520, 220, 110, NS.peach); rrect(ctx, -260, -110, 520, 120, 100, '#ffd8c0'); ctx.restore();
    ctx.save(); ctx.translate(540 - rub, 960); ctx.rotate(-0.2); rrect(ctx, -260, -110, 520, 220, 110, NS.peachS); rrect(ctx, -250, -100, 500, 120, 100, NS.peach); ctx.restore();
    for (let i = 0; i < 14; i++) { const ph = (t * 0.5 + i / 14) % 1, x = 300 + hash(i * 3) * 480, y = 900 - ph * 500; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 18 + hash(i) * 26, 0, TAU); ctx.stroke(); ctx.restore(); }
    const n = Math.min(20, Math.floor(20 * prog(t, T.scrub, T.twenty + 0.3)));
    bigNumber(ctx, n + 's', 'SCRUB TIME', 380, t, T.scrub, { color: n >= 20 ? NS.teal : NS.cream });
  },
};

NSCN.end = {
  prep(sc) { sc.T.rips = cue('rips them#2'); sfx('rip', sc.T.rips, { gain: -9 }); sfx('boom', sc.T.rips + 0.05, { gain: -13 }); },
  draw(ctx, sc, t) { spHookFrame(ctx, sc, t, sc.T, "Soap doesn't just"); },
};
