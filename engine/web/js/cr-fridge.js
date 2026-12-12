// "Your Fridge Doesn't Make Cold" (shorts/fridge-heat): how a fridge moves heat, paper-craft stop-motion.
// hook (fridge in a robber mask with a HEAT sack) -> pipes (liquid loops through the walls) -> evap (food heat soaks
// into the pipe, liquid boils to gas, sweat inset) -> pump (piston squeezes the gas, thermometer up) -> out (hot coils
// at the back, heat waves into the room) -> loop (cycle wheel) -> warm (hand on the warm side) -> end (back to the thief)
'use strict';

const frBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const frPop = (t, at, dur = 0.33) => { const k = clamp((stopT(t) - at) / dur); return k <= 0 ? 0 : k >= 1 ? 1 : frBack(k); };
const FR = { body: '#fbf8f1', edge: '#d9d2c3', cold: '#6cc3e0', hot: '#e76f51', pipe: '#8a96a8' };

function frStrip(c, t, at, x, y, str, o = {}) {
  const k = frPop(t, at); if (k <= 0) return;
  place(c, x, y, o.rot ?? -0.03, k, strSeed(str), t, (c) => strip(c, str, { size: o.size || 72, bg: o.bg || PAL.ink, fg: o.fg || PAL.white, depth: 2, torn: o.torn }));
}
function frFridge(c, t, o = {}) {      // centred at 0,0, ~420 x 900
  piece(c, P.rrect(440, 920, 40), FR.edge, { seed: 601, depth: 2.6, torn: 5 });
  piece(c, P.rrect(410, 260, 30).map(([x, y]) => [x, y - 310]), FR.body, { seed: 602, depth: 1.2 });
  piece(c, P.rrect(410, 600, 30).map(([x, y]) => [x, y + 150]), FR.body, { seed: 603, depth: 1.2 });
  piece(c, P.rrect(24, 140, 12).map(([x, y]) => [x + 160, y - 310]), '#9aa3ad', { seed: 604, depth: 1.5 });
  piece(c, P.rrect(24, 220, 12).map(([x, y]) => [x + 160, y + 20]), '#9aa3ad', { seed: 605, depth: 1.5 });
  if (o.mask) {
    piece(c, [[-230, -360], [230, -360], [230, -280], [-230, -280]], PAL.ink, { seed: 606, depth: 2 });
    for (const s of [-1, 1]) piece(c, P.ellipse(46, 26).map(([x, y]) => [x + s * 90, y - 320]), PAL.white, { seed: 607 + s, depth: 0.3 });
    for (const s of [-1, 1]) piece(c, P.circle(14).map(([x, y]) => [x + s * 90 + 8, y - 318]), PAL.ink, { seed: 609 + s, depth: 0.2 });
    c.strokeStyle = PAL.ink; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(0, -210, 50, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  }
}
function frSack(c, t, label = 'HEAT') {
  piece(c, [[-110, -60], [-70, -110], [70, -110], [110, -60], [130, 120], [-130, 120]], PAL.kraft, { seed: 620, depth: 2.4, torn: 4 });
  piece(c, P.rect(160, 20).map(([x, y]) => [x, y - 100]), '#8a6a49', { seed: 621, depth: 1 });
  c.font = `400 70px ${FONTS.block}`; c.fillStyle = PAL.red; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 0, 30);
  for (let i = 0; i < 3; i++) { const f = Math.floor(t * STOP), ph = ((f / STOP) * 1.2 + i / 3) % 1; c.save(); c.translate(-50 + i * 50, -130 - ph * 120); c.globalAlpha *= 1 - ph; frWave(c, 80, FR.hot, 700 + i); c.restore(); }
}
function frWave(c, h, col, seed) {   // a little wavy heat line
  const pts = []; for (let i = 0; i <= 8; i++) pts.push([Math.sin(i * 1.1) * 12 - 5, -i * h / 8]); for (let i = 8; i >= 0; i--) pts.push([Math.sin(i * 1.1) * 12 + 5, -i * h / 8]);
  piece(c, pts, col, { seed, depth: 0.6, amp: 0.4 });
}
// the refrigerant loop inside the walls: a rounded rectangle path (fridge local coords)
const FR_LOOP = [[-170, -400], [170, -400], [170, 420], [-170, 420]];
function frLoopPt(s) {
  const L = FR_LOOP, segs = L.map((p, i) => Math.hypot(L[(i + 1) % 4][0] - p[0], L[(i + 1) % 4][1] - p[1])), tot = segs.reduce((a, b) => a + b, 0);
  let d = (((s % 1) + 1) % 1) * tot;
  for (let i = 0; i < 4; i++) { if (d <= segs[i]) { const a = L[i], b = L[(i + 1) % 4], k = d / segs[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } d -= segs[i]; }
  return L[0];
}
function frPipes(c, t, o = {}) {
  c.strokeStyle = FR.pipe; c.lineWidth = 26; c.lineJoin = 'round'; c.beginPath(); FR_LOOP.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
  c.strokeStyle = '#c3cbd6'; c.lineWidth = 8; c.stroke();
  const f = Math.floor(t * STOP);
  for (let i = 0; i < 22; i++) {
    const s = i / 22 + (f / STOP) * 0.12, [x, y] = frLoopPt(s), gas = o.gas ? o.gas(s % 1) : 0;
    c.save(); c.translate(x, y); piece(c, P.circle(gas ? 12 : 10), gas ? (o.hotGas ? FR.hot : '#d6eef7') : FR.cold, { seed: 640 + i, depth: 0.6, amp: gas ? 2 : 0.6 }); c.restore();
  }
}
function frFood(c, t, hot) {
  piece(c, P.rrect(120, 70, 20).map(([x, y]) => [x - 80, y + 60]), PAL.coral, { seed: 650, depth: 1.5 });          // cake slice
  piece(c, P.rrect(70, 150, 14).map(([x, y]) => [x + 80, y + 20]), PAL.green, { seed: 651, depth: 1.5 });         // bottle
  piece(c, P.circle(46).map(([x, y]) => [x - 60, y + 230]), PAL.red, { seed: 652, depth: 1.5 });                  // apple
  piece(c, P.rrect(120, 90, 14).map(([x, y]) => [x + 60, y + 240]), PAL.mustard, { seed: 653, depth: 1.5 });     // cheese
  if (hot > 0) for (let i = 0; i < 4; i++) { c.save(); c.translate(-90 + i * 60, 0); c.globalAlpha *= hot; frWave(c, 70, FR.hot, 660 + i); c.restore(); }
}
function frThermo(c, k) {
  piece(c, P.rrect(60, 380, 30), PAL.white, { seed: 670, depth: 2 });
  piece(c, P.rrect(22, 330 * clamp(k) + 10, 11).map(([x, y]) => [x, y + 170 - (330 * clamp(k)) / 2]), PAL.red, { seed: 671, depth: 0.4 });
  piece(c, P.circle(46).map(([x, y]) => [x, y + 200]), PAL.red, { seed: 672, depth: 2 });
}

// ---------------------------------------------------------------- scenes

function frHookFrame(c, t, T, end) {
  place(c, 470, 960, -0.04 + Math.sin(stopT(t) * 4) * 0.02, 1, 1, t, (c) => frFridge(c, t, { mask: true }));
  if (stopT(t) >= T.steals - 0.05) place(c, 790, 1180, 0.08, frPop(t, T.steals), 2, t, (c) => frSack(c, t));
  frStrip(c, t, end ? T.at + 0.05 : 0, 540, 220, "YOUR FRIDGE DOESN'T", { size: 64, bg: PAL.white, fg: PAL.ink });
  frStrip(c, t, end ? T.at + 0.15 : 0.05, 540, 350, 'MAKE COLD', { size: 90, bg: FR.cold, fg: PAL.ink });
  frStrip(c, t, T.steals, 540, 1500, 'IT STEALS HEAT!', { size: 80, bg: PAL.red, torn: 5 });
}
CRKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { steals: cue('steals heat') }); },
  sfx(sc, S) { const T = sc.T; S('pin', 0.05, { gain: -14 }); S('stamp', T.steals, { gain: -9 }); S('whoosh', T.steals - 0.15, { gain: -12 }); },
  review: (sc) => [0.1, sc.T.steals + 0.4],
  draw(c, sc, t) { frHookFrame(c, t, sc.T, false); },
};

CRKIT.scenes.pipes = {
  prep(sc) { sc.sheet = '#dcebf2'; Object.assign(sc.T, { liquid: cue('special liquid'), walls: cue('in the walls') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.liquid, { gain: -12 }); S('type', T.liquid + 0.1, { dur: T.end - T.liquid, gain: -17 }); S('stamp', T.walls, { gain: -11 }); },
  review: (sc) => [sc.T.liquid + 0.4, sc.T.walls + 0.4],
  draw(c, sc, t) {
    const T = sc.T;
    place(c, 540, 930, 0, 1, 3, t, (c) => { frFridge(c, t); if (stopT(t) >= T.liquid - 0.05) frPipes(c, t); });
    frStrip(c, t, T.liquid, 540, 230, 'A SPECIAL LIQUID', { size: 70, bg: FR.cold, fg: PAL.ink });
    frStrip(c, t, T.walls, 540, 1500, 'HIDDEN IN THE WALLS', { size: 60, bg: PAL.navy });
  },
};

CRKIT.scenes.evap = {
  prep(sc) { sc.sheet = '#dcebf2'; Object.assign(sc.T, { gas: cue('into a gas'), soaks: cue('soaks up'), sweat: cue('sweat') }); },
  sfx(sc, S) { const T = sc.T; S('zip', T.gas, { gain: -11 }); S('whoosh', T.soaks, { gain: -11 }); S('pin', T.sweat, { gain: -11 }); },
  review: (sc) => [sc.T.gas + 0.4, sc.T.soaks + 0.5, sc.T.sweat + 0.4],
  draw(c, sc, t) {
    const T = sc.T, g = clamp((stopT(t) - T.gas) / 0.5), soak = clamp((stopT(t) - T.soaks) / 0.8);
    place(c, 540, 930, 0, 1, 3, t, (c) => {
      frFridge(c, t);
      c.save(); c.translate(0, 100); frFood(c, t, 1 - soak); c.restore();
      frPipes(c, t, { gas: (s) => (s < g ? 1 : 0) });
      if (soak > 0 && soak < 1) for (let i = 0; i < 4; i++) { c.save(); c.translate(lerp(-90 + i * 60, i < 2 ? -170 : 170, soak), 100 - soak * 60); c.rotate(i < 2 ? -1.2 : 1.2); frWave(c, 60, FR.hot, 680 + i); c.restore(); }
    });
    frStrip(c, t, T.gas, 540, 230, 'LIQUID TO GAS', { size: 70, bg: PAL.teal });
    frStrip(c, t, T.soaks, 540, 360, 'SOAKS UP HEAT', { size: 64, bg: PAL.coral, rot: 0.03 });
    if (stopT(t) >= T.sweat - 0.05) place(c, 850, 1440, 0.05, frPop(t, T.sweat), 9, t, (c) => {
      piece(c, P.circle(150), PAL.white, { seed: 690, depth: 2.5, torn: 6 });
      piece(c, [[-120, 40], [120, -20], [130, 40], [-110, 100]], PAL.peach, { seed: 691, depth: 1 });
      piece(c, [[0, -40], [22, 0], [14, 22], [0, 28], [-14, 22], [-22, 0]].map(([x, y]) => [x, y - 20]), PAL.sky, { seed: 692, depth: 1 });
      c.font = `400 34px ${FONTS.block}`; c.fillStyle = PAL.ink; c.textAlign = 'center'; c.fillText('LIKE SWEAT', 0, -90);
    });
  },
};

CRKIT.scenes.pump = {
  prep(sc) { sc.sheet = '#f4e1d6'; Object.assign(sc.T, { pump: cue('a pump'), sq: cue('squeezes'), hot: cue('really hot') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.sq, { gain: -10 }); S('slap', T.sq + 0.3, { gain: -11 }); S('riser', T.sq, { dur: T.hot - T.sq + 0.2, gain: -14 }); S('stamp', T.hot, { gain: -9 }); },
  review: (sc) => [sc.T.pump + 0.4, sc.T.sq + 0.4, sc.T.hot + 0.4],
  draw(c, sc, t) {
    const T = sc.T, sq = ease.inOut(clamp((stopT(t) - T.sq) / 0.6)), hot = clamp((stopT(t) - T.sq) / (T.hot - T.sq + 0.3));
    place(c, 460, 900, 0, 1, 4, t, (c) => {
      piece(c, P.rrect(420, 620, 30), '#5c6b7a', { seed: 700, depth: 2.4, torn: 5 });          // cylinder
      const top = lerp(-260, 40, sq);
      piece(c, P.rrect(380, Math.max(40, 280 - top), 20).map(([x, y]) => [x, y + (top + 280) / 2]), mixCol(hot), { seed: 701, depth: 0.5 });
      for (let i = 0; i < 18; i++) { const f = Math.floor(t * STOP), x = -150 + hash(i * 3.3) * 300 + Math.sin(f + i) * 8, y = lerp(top + 30, 270, hash(i * 5.1)) + Math.cos(f * 1.3 + i) * 6; c.save(); c.translate(x, y); piece(c, P.circle(16), hot > 0.6 ? FR.hot : '#d6eef7', { seed: 710 + i, depth: 0.6 }); c.restore(); }
      piece(c, P.rect(400, 40).map(([x, y]) => [x, y + top - 20]), '#3d4552', { seed: 702, depth: 2 });
      piece(c, P.rect(50, 400).map(([x, y]) => [x, y + top - 240]), '#3d4552', { seed: 703, depth: 2 });
    });
    place(c, 870, 900, 0, 1, 5, t, (c) => frThermo(c, 0.15 + 0.85 * hot));
    frStrip(c, t, T.pump, 540, 220, 'THE PUMP', { size: 84, bg: PAL.ink });
    frStrip(c, t, T.sq, 540, 1380, 'SQUEEZE!', { size: 96, bg: PAL.mustard, fg: PAL.ink });
    frStrip(c, t, T.hot, 540, 1520, 'REALLY HOT!', { size: 84, bg: PAL.red, torn: 5, rot: 0.04 });
  },
};
function mixCol(k) { const a = [214, 238, 247], b = [231, 111, 81]; return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], clamp(k)))).join(',')})`; }

CRKIT.scenes.out = {
  prep(sc) { sc.sheet = '#f4e1d6'; Object.assign(sc.T, { back: cue('out the back') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.back, { gain: -10 }); S('type', T.at + 0.2, { dur: T.end - T.at - 0.2, gain: -18 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.back + 0.4],
  draw(c, sc, t) {
    const T = sc.T;
    // the back of the fridge: a zig-zag of hot coils, heat waves rising off it
    place(c, 540, 930, 0, 1, 6, t, (c) => {
      piece(c, P.rrect(440, 920, 40), '#9aa3ad', { seed: 720, depth: 2.4, torn: 5 });
      c.strokeStyle = FR.hot; c.lineWidth = 22; c.lineJoin = 'round'; c.beginPath();
      for (let i = 0; i <= 10; i++) { const y = -360 + i * 72; c.lineTo(i % 2 ? 150 : -150, y); } c.stroke();
      c.strokeStyle = '#ffb199'; c.lineWidth = 7; c.stroke();
      for (let i = 0; i < 8; i++) { const f = Math.floor(t * STOP), ph = ((f / STOP) * 0.9 + i / 8) % 1; c.save(); c.translate(-180 + (i % 4) * 120 + (i > 3 ? 60 : 0), -440 - ph * 320); c.globalAlpha *= 1 - ph; frWave(c, 110, FR.hot, 730 + i); c.restore(); }
    });
    frStrip(c, t, T.at + 0.05, 540, 220, 'THE BACK OF YOUR FRIDGE', { size: 56, bg: PAL.white, fg: PAL.ink });
    frStrip(c, t, T.back, 540, 1500, 'HEAT ESCAPES!', { size: 84, bg: PAL.red });
  },
};

const FR_ST = [['PUMP', PAL.ink], ['HOT COILS', FR.hot], ['LIQUID', '#3d8eb0'], ['COLD GAS', FR.cold]];
CRKIT.scenes.loop = {
  prep(sc) { sc.sheet = '#e6ecd9'; Object.assign(sc.T, { cools: cue('gas cools'), liquid: cue('back to liquid'), round: cue('round again') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.cools, { gain: -12 }); S('pin', T.liquid, { gain: -11 }); S('whoosh', T.round, { gain: -11 }); S('stamp', T.round + 0.3, { gain: -12 }); },
  review: (sc) => [sc.T.cools + 0.4, sc.T.liquid + 0.4, sc.T.round + 0.5],
  draw(c, sc, t) {
    const T = sc.T, spin = stopT(t) >= T.round ? (stopT(t) - T.round) * 3 : 0;
    place(c, 540, 900, 0, 1, 7, t, (c) => {
      piece(c, P.circle(330), PAL.white, { seed: 740, depth: 2, torn: 6 });
      c.strokeStyle = PAL.ink; c.lineWidth = 14; c.beginPath(); c.arc(0, 0, 250, 0, TAU); c.stroke();
      FR_ST.forEach(([lab, col], i) => { const a = -Math.PI / 2 + (i / 4) * TAU; c.save(); c.translate(Math.cos(a) * 250, Math.sin(a) * 250); piece(c, P.circle(70), col, { seed: 741 + i, depth: 2 }); c.font = `400 28px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; lab.split(' ').forEach((w, j, a2) => c.fillText(w, 0, (j - (a2.length - 1) / 2) * 30)); c.restore(); });
      const s = (stopT(t) - T.at) * 0.35 + spin * 0.4, a = -Math.PI / 2 + (s % 1) * TAU;
      c.save(); c.translate(Math.cos(a) * 250, Math.sin(a) * 250); piece(c, P.circle(30), PAL.mustard, { seed: 750, depth: 2.5 }); c.restore();
    });
    frStrip(c, t, T.cools, 540, 220, 'IT COOLS DOWN', { size: 70, bg: PAL.teal });
    frStrip(c, t, T.liquid, 540, 350, 'BACK TO LIQUID', { size: 64, bg: '#3d8eb0', rot: 0.03 });
    frStrip(c, t, T.round, 540, 1500, 'ROUND AND ROUND', { size: 76, bg: PAL.ink });
  },
};

CRKIT.scenes.warm = {
  prep(sc) { sc.sheet = '#f4e1d6'; Object.assign(sc.T, { outside: cue('outside'), warm: cue('feels warm') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.outside + 0.1, { gain: -11 }); S('pin', T.warm, { gain: -10 }); },
  review: (sc) => [sc.T.outside + 0.4, sc.T.warm + 0.4],
  draw(c, sc, t) {
    const T = sc.T, touch = ease.out(clamp((stopT(t) - T.outside) / 0.4));
    place(c, 380, 960, 0, 1, 8, t, (c) => frFridge(c, t));
    place(c, lerp(1100, 740, touch), 900, -0.2, 1, 9, t, (c) => {
      piece(c, P.rrect(260, 120, 50), PAL.peach, { seed: 760, depth: 2.4 });
      for (let i = 0; i < 4; i++) piece(c, P.rrect(110, 34, 17).map(([x, y]) => [x - 150, y - 45 + i * 30]), PAL.peach, { seed: 761 + i, depth: 2.2 });
      piece(c, P.rect(200, 120).map(([x, y]) => [x + 200, y]), PAL.navy, { seed: 766, depth: 2 });
    });
    if (stopT(t) >= T.warm) for (let i = 0; i < 3; i++) { const f = Math.floor(t * STOP), ph = ((f / STOP) + i / 3) % 1; c.save(); c.translate(640 + i * 40, 800 - ph * 200); c.globalAlpha *= 1 - ph; frWave(c, 80, FR.hot, 770 + i); c.restore(); }
    frStrip(c, t, T.outside, 540, 230, 'TOUCH THE SIDE', { size: 70, bg: PAL.ink });
    frStrip(c, t, T.warm, 640, 1450, 'WARM!', { size: 120, bg: PAL.coral, torn: 6 });
  },
};

CRKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { steals: cue('steals heat#2') }); },
  sfx(sc, S) { S('stamp', sc.T.steals, { gain: -9 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.steals + 0.4, DURATION - 0.1],
  draw(c, sc, t) { frHookFrame(c, t, sc.T, true); },
};
