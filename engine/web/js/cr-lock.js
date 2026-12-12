// "Your Key Is a Secret Code Cut Into Metal" (shorts/key-code): pin-tumbler lock, paper-craft stop-motion.
// hook (big paper key, its bumps become numbers) -> pins (cutaway: split pins + springs) -> jam (plug tries to turn, jams)
// -> lift (key slides in, pins ride the bumps) -> right (every split on the line, plug turns, CLICK) -> wrong (one pin off,
// STUCK) -> end (back to the key)
'use strict';

const lkBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const lkPop = (t, at, dur = 0.33) => { const k = clamp((stopT(t) - at) / dur); return k <= 0 ? 0 : k >= 1 ? 1 : lkBack(k); };
const LK = { brass: '#e0b04a', brassS: '#b8862b', steel: '#aab3c2', steelS: '#7d8696', body: '#6c7a89', plug: '#c9d1dc', green: '#57a773' };
// cutaway geometry (sheet coords)
const LK_X = [270, 405, 540, 675, 810], LK_LEN = [120, 70, 150, 90, 130], LK_SHEAR = 820, LK_REST = 1010, LK_TOP = 520, LK_DRV = 110;
const LK_RIGHT = LK_LEN.map((l) => LK_SHEAR + l);              // where each key pin's bottom must sit
const LK_WRONG = LK_RIGHT.map((y, i) => (i === 2 ? y - 46 : y)); // one cut too shallow

function lkStrip(c, t, at, x, y, str, o = {}) {
  const k = lkPop(t, at); if (k <= 0) return;
  place(c, x, y, o.rot ?? -0.03, k, strSeed(str), t, (c) => strip(c, str, { size: o.size || 72, bg: o.bg || PAL.ink, fg: o.fg || PAL.white, depth: 2, torn: o.torn }));
}
// key blade top edge at local x, for a cut list ys (bottom y of each pin when fully inserted)
function lkProfile(xl, ys) {
  if (xl < LK_X[0] - 60) return 900;
  if (xl > 920) return LK_REST;                       // past the tip of the key: nothing under the pin
  for (let i = 0; i < ys.length; i++) { if (Math.abs(xl - LK_X[i]) <= 22) return ys[i]; }
  for (let i = 0; i < ys.length - 1; i++) if (xl > LK_X[i] && xl < LK_X[i + 1]) { const m = (LK_X[i] + LK_X[i + 1]) / 2, k = Math.abs(xl - m) / (m - LK_X[i] - 22); return lerp(Math.min(ys[i], ys[i + 1]) - 30, ys[xl < m ? i : i + 1], clamp(k)); }
  return lerp(ys[ys.length - 1], 1000, clamp((xl - LK_X[ys.length - 1] - 22) / 60));
}
// key in the cutaway, shifted by kx (0 = fully in)
function lkKeyCut(c, ys, kx, col = LK.brass) {
  const pts = [[-400 + kx, 900]];
  for (let x = LK_X[0] - 80; x <= 900; x += 10) pts.push([x + kx, lkProfile(x, ys)]);
  pts.push([920 + kx, 1060], [-400 + kx, 1060]);
  piece(c, pts, col, { seed: 401, depth: 2, amp: 0.6 });
  piece(c, P.rrect(260, 300, 60).map(([x, y]) => [x - 470 + kx, y + 980]), col, { seed: 402, depth: 2.5, torn: 4 });
  piece(c, P.circle(46).map(([x, y]) => [x - 500 + kx, y + 980]), '#f6efe2', { seed: 403, depth: 0.4 });
}
function lkSpring(c, x, y0, y1, seed) {
  c.strokeStyle = '#3d4552'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath();
  const n = 9; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); c.lineTo(x + (i % 2 ? 20 : -20), y); } c.stroke();
}
// the cutaway lock; bottoms[i] = key-pin bottom y; o.shear = colour of the shear line; o.jam = shove of the plug (px)
function lkCutaway(c, t, bottoms, o = {}) {
  piece(c, P.rrect(860, 620, 30).map(([x, y]) => [x + 540, y + 790]), LK.body, { seed: 410, depth: 2, torn: 5 });
  const jx = o.jam || 0;
  piece(c, P.rect(800, 240).map(([x, y]) => [x + 540 + jx, y + LK_SHEAR + 120]), LK.plug, { seed: 411, depth: 1 });
  piece(c, P.rect(800, 70).map(([x, y]) => [x + 540 + jx, y + 1025]), '#3d4552', { seed: 412, depth: 0.3, amp: 0.4 });   // keyway
  for (let i = 0; i < LK_X.length; i++) piece(c, P.rect(66, LK_REST - LK_TOP + 10).map(([x, y]) => [x + LK_X[i], y + (LK_TOP + LK_REST) / 2]), '#4a5563', { seed: 420 + i, depth: 0.2, amp: 0.3 });
  if (o.key) o.key();
  for (let i = 0; i < LK_X.length; i++) {
    const x = LK_X[i], yb = bottoms[i], kt = yb - LK_LEN[i], dt = kt - LK_DRV;
    lkSpring(c, x, LK_TOP + 8, dt - 4, 430 + i);
    piece(c, P.rrect(54, LK_DRV - 6, 10).map(([a, b]) => [a + x, b + dt + LK_DRV / 2]), LK.steel, { seed: 440 + i, depth: 1.2 });
    piece(c, [[-27, -LK_LEN[i] + 4], [27, -LK_LEN[i] + 4], [27, -22], [0, 0], [-27, -22]].map(([a, b]) => [a + x, b + yb]), LK.brass, { seed: 450 + i, depth: 1.2 });
    if (o.splits) { const hot = Math.abs(kt - LK_SHEAR) < 4; c.fillStyle = hot ? LK.green : PAL.red; c.fillRect(x - 40, kt - 3, 80, 6); }
  }
  if (o.shear) { c.strokeStyle = o.shear; c.lineWidth = 7; c.setLineDash([28, 16]); c.beginPath(); c.moveTo(120, LK_SHEAR); c.lineTo(960, LK_SHEAR); c.stroke(); c.setLineDash([]); }
}
// front view of the lock face: a circle plug with a keyway, rotated by a
function lkFace(c, a, ok) {
  piece(c, P.circle(150), LK.body, { seed: 460, depth: 2, torn: 4 });
  c.save(); c.rotate(a); piece(c, P.circle(105), ok ? '#cfe6d3' : LK.plug, { seed: 461, depth: 1 });
  piece(c, [[-14, -70], [14, -70], [14, -10], [26, 0], [14, 10], [14, 70], [-14, 70]], '#3d4552', { seed: 462, depth: 0.3 }); c.restore();
}
// the big hook key (side on, bumps up); n = how many numbers shown
function lkBigKey(c, t, nums) {
  piece(c, P.rrect(300, 340, 80).map(([x, y]) => [x - 360, y]), LK.brass, { seed: 470, depth: 2.6, torn: 6 });
  piece(c, P.circle(60).map(([x, y]) => [x - 400, y]), PAL.cream, { seed: 471, depth: 0.4 });
  const top = [[-220, -60]], cuts = [40, 90, 10, 70, 30];
  cuts.forEach((d, i) => { const x = -160 + i * 90; top.push([x - 20, -60], [x, -60 + d], [x + 20, -60 + d], [x + 40, -60]); });
  top.push([330, -60], [390, 0], [330, 70], [-220, 70]);
  piece(c, top, LK.brass, { seed: 472, depth: 2.6 });
  piece(c, P.rect(500, 10).map(([x, y]) => [x + 80, y + 30]), LK.brassS, { seed: 473, depth: 0.2, amp: 0.3 });
  nums.forEach((n, i) => { if (n <= 0) return; const x = -150 + i * 90; c.save(); c.translate(x, -150); c.scale(n, n); piece(c, P.circle(34), PAL.ink, { seed: 480 + i, depth: 1 }); c.font = `400 44px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String([3, 1, 5, 2, 4][i]), 0, 3); c.restore(); });
}

// ---------------------------------------------------------------- scenes

function lkHookFrame(c, t, T, end) {
  const nums = [0, 1, 2, 3, 4].map((i) => lkPop(t, T.code + i * 0.09));
  place(c, 590, 900, -0.08, 1.35, 1, t, (c) => lkBigKey(c, t, nums));
  lkStrip(c, t, end ? T.at + 0.05 : 0, 540, 230, end ? "THAT'S WHY YOUR KEY IS" : 'YOUR KEY IS JUST', { size: 56, bg: PAL.white, fg: PAL.ink });
  lkStrip(c, t, T.code, 540, 380, 'A SECRET CODE', { size: 96, bg: PAL.red, rot: 0.03, torn: 5 });
  lkStrip(c, t, T.metal, 540, 1300, 'CUT INTO METAL', { size: 72, bg: PAL.navy, rot: -0.04 });
}
CRKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { code: cue('secret code'), metal: cue('into metal') }); },
  sfx(sc, S) { const T = sc.T; S('pin', 0.05, { gain: -14 }); for (let i = 0; i < 5; i++) S('stamp', T.code + i * 0.09, { gain: -14 }); S('slap', T.metal, { gain: -10 }); },
  review: (sc) => [0.1, sc.T.code + 0.6, sc.T.metal + 0.4],
  draw(c, sc, t) { lkHookFrame(c, t, sc.T, false); },
};

CRKIT.scenes.pins = {
  prep(sc) { sc.sheet = '#f1e4cf'; Object.assign(sc.T, { pins: cue('little pins'), split: cue('split in two'), springs: cue('springs') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.pins, { gain: -12 }); S('stamp', T.split, { gain: -11 }); S('zip', T.springs, { gain: -11 }); S('slap', T.springs + 0.3, { gain: -13 }); },
  review: (sc) => [sc.T.pins + 0.4, sc.T.split + 0.4, sc.T.springs + 0.5],
  draw(c, sc, t) {
    const T = sc.T, bounce = stopT(t) >= T.springs ? Math.round(Math.sin(stopT(t) * 14) * 10 * Math.max(0, 1 - (stopT(t) - T.springs))) : 0;
    lkCutaway(c, t, LK_LEN.map(() => LK_REST + bounce), { splits: stopT(t) >= T.split });
    lkStrip(c, t, T.at, 540, 230, 'INSIDE THE LOCK', { size: 70 });
    lkStrip(c, t, T.split, 540, 1260, 'PINS SPLIT IN TWO', { size: 64, bg: PAL.red });
    lkStrip(c, t, T.springs, 540, 1400, 'SPRINGS PUSH DOWN', { size: 60, bg: PAL.teal, rot: 0.03 });
  },
};

CRKIT.scenes.jam = {
  prep(sc) { sc.sheet = '#f1e4cf'; Object.assign(sc.T, { jam: cue('jam'), turn: cue("can't turn") }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.jam, { gain: -10 }); S('buzz', T.turn, { gain: -10 }); S('slap', T.turn + 0.25, { gain: -12 }); },
  review: (sc) => [sc.T.jam + 0.3, sc.T.turn + 0.4],
  draw(c, sc, t) {
    const T = sc.T, tries = stopT(t) >= T.jam ? Math.abs(Math.sin((stopT(t) - T.jam) * 9)) * 12 : 0;
    lkCutaway(c, t, LK_LEN.map(() => LK_REST), { jam: tries, shear: PAL.red });
    if (stopT(t) >= T.jam) LK_X.forEach((x, i) => { place(c, x, LK_SHEAR, 0.785, lkPop(t, T.jam + i * 0.05), 500 + i, t, (c) => { piece(c, P.rect(70, 14), PAL.red, { seed: 510 + i, depth: 1.5 }); piece(c, P.rect(14, 70), PAL.red, { seed: 515 + i, depth: 1.5 }); }); });
    lkStrip(c, t, T.at, 540, 230, 'PINS CROSS THE LINE', { size: 60 });
    lkStrip(c, t, T.turn, 540, 1330, 'JAMMED!', { size: 110, bg: PAL.red, torn: 5 });
  },
};

CRKIT.scenes.lift = {
  prep(sc) { sc.sheet = '#e9eef3'; Object.assign(sc.T, { bump: cue('Every bump'), lifts: cue('lifts'), height: cue('different height') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.at + 0.1, { dur: T.lifts - T.at + 0.4, gain: -14 }); S('pin', T.lifts + 0.2, { gain: -12 }); S('stamp', T.height, { gain: -11 }); },
  review: (sc) => [sc.T.bump + 0.3, sc.T.lifts + 0.4, sc.T.height + 0.4],
  draw(c, sc, t) {
    const T = sc.T, kx = lerp(-760, -150, ease.inOut(clamp((stopT(t) - T.at) / (T.lifts + 0.5 - T.at))));
    const bottoms = LK_X.map((x) => Math.min(LK_REST, lkProfile(x - kx, LK_RIGHT)));
    lkCutaway(c, t, bottoms, { key: () => lkKeyCut(c, LK_RIGHT, kx) });
    lkStrip(c, t, T.bump, 540, 230, 'BUMPS LIFT THE PINS', { size: 60 });
    lkStrip(c, t, T.height, 540, 1330, 'EACH TO ITS OWN HEIGHT', { size: 56, bg: PAL.mustard, fg: PAL.ink });
  },
};

CRKIT.scenes.right = {
  prep(sc) { sc.sheet = '#e1efe2'; Object.assign(sc.T, { right: cue('right key'), perf: cue('perfectly'), turns: cue('lock turns') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at, { gain: -12 }); S('pin', T.perf, { gain: -10 }); S('slap', T.turns, { gain: -9 }); S('riser', T.perf + 0.1, { dur: T.turns - T.perf, gain: -16 }); },
  review: (sc) => [sc.T.right + 0.4, sc.T.perf + 0.3, sc.T.turns + 0.5],
  draw(c, sc, t) {
    const T = sc.T, kx = lerp(-150, 0, ease.out(clamp((stopT(t) - T.at) / 0.6))), aligned = stopT(t) >= T.perf - 0.05;
    const bottoms = LK_X.map((x) => Math.min(LK_REST, lkProfile(x - kx, LK_RIGHT)));
    lkCutaway(c, t, bottoms, { key: () => lkKeyCut(c, LK_RIGHT, kx), splits: aligned, shear: aligned ? LK.green : null });
    const turn = ease.inOut(clamp((stopT(t) - T.turns) / 0.5));
    if (stopT(t) >= T.turns - 0.3) place(c, 830, 1330, 0, lkPop(t, T.turns - 0.3), 7, t, (c) => lkFace(c, turn * Math.PI / 2, true));
    lkStrip(c, t, T.perf, 540, 230, 'ALL ON THE LINE', { size: 70, bg: LK.green });
    lkStrip(c, t, T.turns, 330, 1330, 'CLICK!', { size: 110, bg: PAL.ink, torn: 5 });
  },
};

CRKIT.scenes.wrong = {
  prep(sc) { sc.sheet = '#f3dede'; Object.assign(sc.T, { wrong: cue('wrong key'), off: cue('One pin'), stuck: cue('stuck') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at, { gain: -12 }); S('buzz', T.off + 0.2, { gain: -10 }); S('slap', T.stuck, { gain: -9 }); S('slap', T.stuck + 0.25, { gain: -12 }); },
  review: (sc) => [sc.T.wrong + 0.4, sc.T.off + 0.5, sc.T.stuck + 0.4],
  draw(c, sc, t) {
    const T = sc.T, kx = lerp(-600, 0, ease.out(clamp((stopT(t) - T.at) / 0.6)));
    const bottoms = LK_X.map((x) => Math.min(LK_REST, lkProfile(x - kx, LK_WRONG)));
    const tries = stopT(t) >= T.stuck ? Math.abs(Math.sin((stopT(t) - T.stuck) * 9)) * 10 : 0;
    lkCutaway(c, t, bottoms, { key: () => lkKeyCut(c, LK_WRONG, kx, '#c9a27a'), splits: stopT(t) >= T.off, shear: stopT(t) >= T.off ? PAL.red : null, jam: tries });
    if (stopT(t) >= T.off) place(c, LK_X[2], LK_SHEAR - 140, 0, lkPop(t, T.off + 0.1), 9, t, (c) => strip(c, 'TOO HIGH', { size: 44, bg: PAL.red }));
    lkStrip(c, t, T.wrong - 0.05, 540, 230, 'THE WRONG KEY?', { size: 70, bg: PAL.coral });
    lkStrip(c, t, T.stuck, 540, 1330, 'STUCK!', { size: 110, bg: PAL.red, torn: 5 });
  },
};

CRKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { code: cue('secret code#2'), metal: cue('into metal#2') }); },
  sfx(sc, S) { const T = sc.T; for (let i = 0; i < 5; i++) S('stamp', T.code + i * 0.09, { gain: -14 }); S('slap', T.metal, { gain: -10 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.code + 0.6, DURATION - 0.1],
  draw(c, sc, t) { lkHookFrame(c, t, sc.T, true); },
};
